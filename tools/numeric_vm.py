"""Independent, experimental KERN 01 reader for small numeric fixtures only."""
import json
import math
import re
import struct
import sys
import timeit


class Fault(Exception):
    pass


def require(ok, code="BYTECODE"):
    if not ok:
        raise Fault(code)


def number(x):
    return type(x) in (float, int) and math.isfinite(x)


def decode(blob):
    require(len(blob) <= 65536 and blob[:5] == b"KERN\x01")
    offset = 5

    def take(n):
        nonlocal offset
        offset += n
        require(offset <= len(blob))
        return blob[offset - n:offset]

    def uint():
        value = 0
        for shift in range(0, 56, 7):
            part = take(1)[0]
            value |= (part & 127) << shift
            if part < 128:
                require((shift == 0 or part != 0) and value < 2**53)
                return value
        raise Fault("BYTECODE")

    def read(depth=0):
        require(depth < 32)
        tag = take(1)[0]
        if tag < 128:
            return tag
        if tag < 192:
            return take(tag-128).decode("utf-8")
        if tag < 224:
            return [read(depth+1) for _ in range(tag-192)]
        if tag == 243:
            return 128 + uint()
        if tag == 244:
            return -1 - uint()
        if tag == 245:
            return struct.unpack("<d", take(8))[0]
        raise Fault("BYTECODE")

    image = read()
    require(offset == len(blob) and type(image) is list and len(image) == 7)
    return image


def names(items, width):
    require(type(items) is list)
    seen = set()
    for entry in items:
        require(type(entry) is list and len(entry) == width)
        key = entry[0]
        require(type(key) is str and re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_]{0,63}", key))
        require(key not in seen and key not in ("prototype", "constructor"))
        seen.add(key)
    return seen


def load(blob):
    pool, inputs, states, apis, funcs, main, outputs = decode(blob)
    require(type(pool) is list and all(number(x) for x in pool))
    names(inputs, 2)
    names(states, 4)
    names(apis, 3)
    names(funcs, 4)
    require(names(outputs, 2))
    sources = inputs + states + apis
    require(all(t == 0 for _, t, *_ in sources))
    require(all(number(v) for _, _, v, _ in states))
    for _, _, path in apis:
        require(type(path) is list and len(path) <= 16)
        require(all(type(k) is str or type(k) is int and 0 <= k < 8192 for k in path))

    def address(r, size):
        require(type(r) is int and -len(pool) <= r < size)

    def verify(params, code, function=False):
        known = {p[0] for p in params}
        require(len(known) == len(params) and type(code) is list)
        for row in code:
            require(type(row) is list and len(row) >= 3)
            key, op, *args = row
            names([[key]], 1)
            require(key not in known and type(op) is int)
            if op == 26:
                index = args.pop(0)
                require(not function and type(index) is int and 0 <= index < len(funcs))
                arity = len(funcs[index][1])
            else:
                require(0 <= op <= 10)
                arity = 2 if op < 7 else 1
            require(len(args) == arity)
            for r in args:
                address(r, len(known))
            known.add(key)
        return len(known)

    for _, params, body, result in funcs:
        names(params, 2)
        require(all(t == 0 for _, t in params))
        address(result, verify(params, body, True))
    size = verify(sources, main)
    for item in outputs + states:
        address(item[-1], size)

    def run(values, state=None, mock=None):
        def read_fields(fields, obj):
            require(type(obj) is dict, "SHAPE")
            require(all(k in obj for k, *_ in fields), "MISSING")
            require(len(obj) == len(fields), "FIELD")
            return [obj[k] for k, *_ in fields]

        args = read_fields(inputs, values)
        args += [i[2] for i in states] if state is None else read_fields(states, state)
        require(not apis or mock is not None, "SERVICE")
        for (_, _, path), value in zip(apis, read_fields(apis, {} if mock is None else mock)):
            for key in path:
                require((type(key) is str and type(value) is dict and key in value) or
                        (type(key) is int and type(value) is list and key < len(value)), "PATH")
                value = value[key]
            args.append(value)
        require(all(number(x) for x in args), "TYPE")
        steps = 0

        def frame(code, registers):
            cache = dict(enumerate(registers))

            def get(r):
                nonlocal steps
                if r < 0:
                    return float(pool[-1-r])
                if r in cache:
                    return cache[r]
                steps += 1
                _, op, *raw = code[r-len(registers)]
                if op == 26:
                    steps += 1
                    _, _, body, ret = funcs[raw[0]]
                    value = frame(body, [get(a) for a in raw[1:]])(ret)
                else:
                    a = get(raw[0])
                    b = get(raw[1]) if len(raw) == 2 else None
                    require(op not in (3, 4) or b != 0, "ZERO")
                    if op == 0: value = a + b
                    elif op == 1: value = a - b
                    elif op == 2: value = a * b
                    elif op == 3: value = a / b
                    elif op == 4: value = math.fmod(a, b)
                    elif op == 5: value = min(a, b)
                    elif op == 6: value = max(a, b)
                    elif op == 7: value = abs(a)
                    elif op == 8: value = math.floor(a)
                    elif op == 9: value = math.ceil(a)
                    else:
                        lower = math.floor(a)
                        value = lower + (a - lower >= 0.5)
                require(number(value), "VALUE")
                cache[r] = float(value)
                return cache[r]
            return get

        read = frame(main, list(map(float, args)))
        result = {"out": {k: read(r) for k, r in outputs}}
        if states:
            result["state"] = {k: read(r) for k, _, _, r in states}
        result["steps"] = steps
        return result
    return run


def request(job):
    try:
        blob = bytes.fromhex(job["hex"])
        execute = load(blob)
        def run():
            return execute(job["input"], **job.get("options", {}))
        result = run()
        if job.get("measure"):
            def measure(action):
                return sorted(timeit.repeat(action, repeat=9, number=1000))[4]*1000
            return dict(result=result, loadUs=measure(lambda: load(blob)), runUs=measure(run))
        return result
    except Fault as error:
        return {"error": str(error)}
    except (ValueError, OverflowError):
        return {"error": "BYTECODE"}


if __name__ == "__main__":
    print(json.dumps([request(job) for job in json.load(sys.stdin)], allow_nan=False))
