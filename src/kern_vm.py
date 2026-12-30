"""KERN 01 bytecode reader and reusable, local Python interpreter (Python 3.10+)."""
import math
import re
import struct
from functools import reduce

OPS = ("add sub mul div mod min max abs floor ceil round gt ge lt le eq ne "
       "and or not if concat len at sum range call map filter fold").split()
SAFE = 2**53 - 1
NUM, BOOL, STR = range(3)


class Fault(ValueError):
    def __init__(self, code, path=""):
        self.code, self.path = code, path
        super().__init__(code)


def require(ok, code="BYTECODE", path=""):
    if not ok:
        raise Fault(code, path)


def units(text):
    return len(text.encode("utf-16-le", "surrogatepass")) // 2


def scalar(value):
    if type(value) in (float, int):
        if type(value) is int and value.bit_length() > 1024:
            return -1
        return NUM if math.isfinite(value) else -1
    if type(value) is bool:
        return BOOL
    if type(value) is str and len(value) <= 32768 and units(value) <= 32768:
        return STR
    return -1


def fits(value, kind):
    if kind < 3:
        return scalar(value) == kind
    return (type(value) is list and len(value) <= 8192
            and all(scalar(item) == kind-3 for item in value))


def normalize(value, kind):
    if kind == NUM:
        return float(value)
    if kind >= 3:
        return [normalize(x, kind-3) for x in value]
    return value


def decode(blob):
    require(type(blob) in (bytes, bytearray) and len(blob) <= 4194304 and blob[:5] == b"KERN\x01")
    offset, remaining = 5, 1000000

    def take(count):
        nonlocal offset
        offset += count
        require(offset <= len(blob))
        return blob[offset-count:offset]

    def uint():
        value = 0
        for shift in range(0, 56, 7):
            part = take(1)[0]
            value |= (part & 127) << shift
            if part < 128:
                require((shift == 0 or part != 0) and value <= SAFE)
                return value
        raise Fault("BYTECODE")

    def read(depth=0):
        nonlocal remaining
        remaining -= 1
        require(remaining >= 0)
        tag = take(1)[0]
        if tag < 128:
            return tag
        if tag < 192 or tag == 246:
            n = tag-128 if tag < 192 else uint()
            require((tag != 246 or n >= 64) and n <= 98304)
            text = take(n).decode("utf-8")
            require(units(text) <= 32768)
            return text
        if tag < 224 or tag == 247:
            n = tag-192 if tag < 224 else uint()
            require(depth < 160 and (tag != 247 or n >= 32) and n <= min(remaining, len(blob)-offset))
            return [read(depth+1) for _ in range(n)]
        # No object or null is a legal value in the typed seven-row image.
        if tag in (241, 242):
            return tag == 242
        if tag in (243, 244):
            value = 128+uint() if tag == 243 else -1-uint()
            require(abs(value) <= SAFE)
            return value
        if tag == 245:
            value = struct.unpack("<d", take(8))[0]
            negative_zero = value == 0 and math.copysign(1, value) < 0
            require(math.isfinite(value) and (not value.is_integer() or abs(value) > SAFE or negative_zero))
            return value
        if tag == 249:
            n = uint()
            require(n <= 32768)
            value = take(2*n).decode("utf-16-le", "surrogatepass")
            require(any(0xD800 <= ord(c) <= 0xDFFF for c in value))
            return value
        raise Fault("BYTECODE")

    image = read()
    require(offset == len(blob) and type(image) is list and len(image) == 7)
    return image


def rows(table, width, limit=128):
    require(type(table) is list and len(table) <= limit)
    known = set()
    for entry in table:
        require(type(entry) is list and (len(entry) == width if width else 2 <= len(entry) <= 131))
        key = entry[0]
        require(type(key) is str and re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_]{0,63}", key))
        require(key not in known and key not in ("prototype", "constructor"))
        known.add(key)
    return known


def signature(op, args, fn):
    if op < 15:
        require(args == [NUM] * (1 if 7 <= op <= 10 else 2))
        return BOOL if op >= 11 else NUM
    if op in (15, 16):
        require(len(args) == 2 and args[0] == args[1])
        return BOOL
    if op in (17, 18, 19):
        require(args == [BOOL] * (1 if op == 19 else 2))
        return BOOL
    if op == 20:
        require(len(args) == 3 and args[0] == BOOL and args[1] == args[2])
        return args[1]
    if op == 21:
        require(args == [STR, STR])
        return STR
    if op in (22, 23):
        require(args and args[0] >= 3 and args[1:] == ([] if op == 22 else [NUM]))
        return NUM if op == 22 else args[0]-3
    if op in (24, 25):
        require(args == ([3] if op == 24 else [NUM]))
        return NUM if op == 24 else 3
    params, result = fn
    if op == 26:
        require(args == params)
        return result
    require(args and args[0] >= 3)
    if op == 29:
        require(len(args) == 2 and params == [args[1], args[0]-3] and result == args[1])
        return result
    require(len(args) == 1 and params == [args[0]-3] and result < 3)
    if op == 28:
        require(result == BOOL)
        return args[0]
    return 3+result


def verify(image):
    pool, inputs, states, apis, funcs, main, outputs = image
    require(type(pool) is list and all(scalar(x) >= 0 for x in pool))
    rows(inputs, 2)
    rows(states, 4)
    rows(apis, 3, 16)
    rows(funcs, 4, 64)
    require(rows(outputs, 2))
    sources = inputs + states + apis
    require(len(sources) <= 128 and len({row[0] for row in sources}) == len(sources))
    for _, _, path in apis:
        require(type(path) is list and len(path) <= 16)
        require(all((type(k) is str and units(k) <= 128) or
                    (type(k) is int and 0 <= k < 8192) for k in path))

    constants, blocks = {}, []
    nodes, chars = 0, 0
    for _, params, _, _ in funcs:
        rows(params, 2)
    for params, code, roots in [(f[1], f[2], [f[3]]) for f in funcs] + [
            (sources, main, [r[-1] for r in states + outputs])]:
        require(all(type(row[1]) is int and 0 <= row[1] < 6 for row in params))
        names = rows(code, 0, 2048)
        nodes += len(code)
        require(nodes <= 2048 and not names.intersection(row[0] for row in params))
        regs = [row[0] for row in params+code]
        addresses = []
        for _, op, *args in code:
            require(type(op) is int and 0 <= op < len(OPS))
            if op >= 26:
                require(args and type(args[0]) is int and 0 <= args[0] < len(funcs))
                args = args[1:]
            addresses.extend(args)
        # Match the constant interning order of lower(), including signed zero.
        for r in addresses+roots:
            require(type(r) is int and -len(pool) <= r < len(regs))
            if r < 0:
                value = pool[-1-r]
                key = (scalar(value), value, type(value) is float and value == 0)
                require(constants.setdefault(key, len(constants)) == -1-r)
                chars += units(value) if type(value) is str else 1
            else:
                chars += 1+len(regs[r])
            require(chars <= 1000000)
        blocks.append(([p[1] for p in params], code, roots))
    require(len(constants) == len(pool))
    for _, kind, init, _ in states:
        require(fits(init, kind))

    types, visited, pending = {}, {}, set()

    def infer(block, depth):
        require(depth <= 160)
        if block in visited:
            return visited[block]
        require(block not in pending)
        pending.add(block)
        params, code, roots = blocks[block]
        cache = dict(enumerate(params))
        stack = set()

        def kind(r, level):
            if r < 0:
                return scalar(pool[-1-r])
            require(level <= 160 or r < len(params))
            if r in cache:
                return cache[r]
            require(r not in stack)
            stack.add(r)
            _, op, *args = code[r-len(params)]
            idx = args.pop(0) if op >= 26 else None
            argtypes = []
            for address in args:
                argtypes.append(kind(address, level+1))
            fn = infer(idx, level+1) if idx is not None else None
            cache[r] = signature(op, argtypes, fn)
            stack.remove(r)
            return cache[r]

        for r in range(len(params), len(params)+len(code)):
            kind(r, depth)
        results = [kind(r, depth) for r in roots]
        if block == len(funcs):
            require(results[:len(states)] == [row[1] for row in states])
        pending.remove(block)
        visited[block] = (params, results[0])
        types[block] = cache
        return visited[block]

    infer(len(funcs), 0)
    for index in range(len(funcs)):
        infer(index, 0)
    return types

def _checked(blob):
    try:
        image = decode(blob)
        return image, verify(image)
    except (ValueError, OverflowError, RecursionError) as error:
        raise Fault("BYTECODE") from error


def validate(blob):
    """Raise Fault('BYTECODE') on an invalid image. Return header counts otherwise."""
    image, _ = _checked(blob)
    return dict(zip(("constants", "inputs", "states", "apis", "functions", "instructions", "outputs"),
                    map(len, image)))
