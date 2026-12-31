# KERN 01

The compiler translates identifiers to local register addresses and stores reusable literals in a shared pool. The VM reads numerical instructions directly. The loader first validates the binary structure and addresses, reconstructs the executable graph for common type checking, and verifies if its re-elevation produces the same instruction structure. A loaded instance can run multiple times with new inputs and states.

## File Structure

The first five bytes are `4B 45 52 4E 01`. This is followed by exactly one list of seven entries in this order.

| Index | Content | Format per Entry |
| ---: | --- | --- |
| 0 | Constants | Number, Text, or Boolean value |
| 1 | Inputs | `[id,type]` |
| 2 | State | `[id,type,init,nextAddress]` |
| 3 | API | `[id,type,path]` |
| 4 | Functions | `[id,parameters,instructions,resultAddress]` |
| 5 | Main Program | `[id,opcode,...operands]` |
| 6 | Outputs | `[id,address]` |

Type codes 0 to 5 denote num, bool, str, num[], bool[] and str[] respectively. The main program assigns register numbers to inputs, state and API values in that order. Each group follows declaration order. Instructions follow in source object order. Each function has local registers, starting with its parameters at register 0. Parameters use the same format as inputs. A negative address a refers to the constant at index −1−a. All other addresses refer to registers.

| Opcode | Operations in ascending order |
| --- | --- |
| 0–10 | add, sub, mul, div, mod, min, max, abs, floor, ceil, round |
| 11–16 | gt, ge, lt, le, eq, ne |
| 17–21 | and, or, not, if, concat |
| 22–25 | len, at, sum, range |
| 26–29 | call, map, filter, fold |

For the last four operations, the first operand is a zero-based function index. All other operands are addresses. The VM starts at outputs and next states, resolves dependencies on demand and caches computed registers per call. It skips unused branches of if, and and or. Tests and external configurations are excluded from compilation.

## Binary Values

| Hex | Representation |
| --- | --- |
| 00–7F | Integer from 0 to 127 |
| 80–BF | UTF-8 text with length in bytes equal to Tag minus 80 hex |
| C0–DF | List with Tag minus C0 hex elements |
| E0–EF | Object with Tag minus E0 hex key-value pairs |
| F0, F1, F2 | null, false, true |
| F3 | 128 plus unsigned LEB128 number |
| F4 | −1 minus unsigned LEB128 number |
| F5 | Finite IEEE-754 number with 64 bits, Little Endian |
| F6, F7, F8 | Long text, list, object with preceding LEB128 length |
| F9 | Text with isolated surrogates, count of UTF-16 code units as LEB128 and payload data in UTF-16LE |
| FA–FF | Reserved |

Object keys are texts. The length of UTF-8 texts counts bytes. Lists count elements, objects count pairs. Integers in the safe JavaScript range are stored with integer tags, except for negative zero. The decoder checks limits such as 4 MiB, 160 container levels, one million values including object keys, and 32,768 UTF-16 code units per text.

## Fixed References for Version 1

The [compatibility tests](test/compatibility.test.mjs) include two manually coded files. The first calculates `round(x)`. The second reads the state `s` (initially 10) and the answer `a.data[0]`. Function `f` subtracts the measurement from the state. Register 2 provides the difference, register 3 adds the constant 1 for the next state. For measurements 3 and 5, the outputs are 7 and 3, and the states are 8 and 4 respectively.

These vectors remain unchanged for readers of version 1. An incompatible change requires a new version and documented migration.

## Compatibility in 1.1

The [original compiler](https://github.com/fabus961/kern/tree/944815bd593eee48ad8aeba1ec58cfe347cdd5b4) generated the five [historical images](test/fixtures/kern-1.0.json) from the examples at that time. The VM at that time provided inputs, monitor mock outputs, step counts, and the next state for the associated data. The compatibility check for 1.1 loads these bytes directly into JavaScript and Python to verify the stored values. A retranslation with recompilation must produce the same bytes. Do not regenerate the historical images when changing the compiler.

No bytecode migration is required for an update from 1.0 to 1.1. Preserve the sources with tests and the original binary files for the return path. Execution rejects a foreign version identifier. Never change the version byte manually. Further format generations and their support duration are not yet defined.

## Reproduction

~~~sh
node cli.mjs compile examples/monitor.kern.json monitor.kbc
node cli.mjs disasm monitor.kbc
node cli.mjs decompile monitor.kbc
~~~

For the five included programs, the following sizes result. Comparison is made against compact JSON without tests. File size does not allow a statement about the token consumption of a language model.

| Example | JSON in Byte | KBC in Byte |
| --- | ---: | ---: |
| NAS-Sync | 354 | 149 |
| Upload | 386 | 175 |
| Dateistapel | 300 | 111 |
| Latenz | 460 | 170 |
| Monitor | 629 | 227 |

## Python Check for KERN 01

The [Python reader](src/kern_vm.py) validates the complete typed structure before execution. `validate(bytes)` returns the counts of the seven tables. Invalid inputs result in `Fault` with code `BYTECODE`. The [comparison tests](test/python.test.mjs) verify for 365 images whether Python and Node make the same loading decision. They contain all operation examples, generated graphs, and damaged images.

```sh
node cli.mjs compile examples/batch.kern.json batch.kbc
python3 -B -c "from pathlib import Path; from src.kern_vm import validate; print(validate(Path('batch.kbc').read_bytes()))"
```

The library requires Python 3.10 or higher. It expects a complete KERN-01 image with a maximum size of 4 MiB. Objects and null have no valid position in the typed program image and are rejected directly. The binary version does not change due to this reader.

## Execute Bytecode in Python

Compile the file `batch.kbc` in advance as shown above and start a Python session in the project folder. You can call the same loaded function arbitrarily many times. Node is not needed for execution.

```python
from pathlib import Path
from src.kern_vm import load, Fault

run = load(Path("batch.kbc").read_bytes())
first = run({"sizes": [9, 10, 11]}, trace=True)
assert first["out"] == {"parts": [1, 1, 2], "total": 4}
assert run({"sizes": []})["out"]["total"] == 0
```

`load(blob)` validates the entire program. Each call receives new registers and its own step and data budget. With `trace=True`, the response contains the executed main nodes and optionally `sources`. Pass the last next state explicitly with `state=antwort["state"]`. A program with API bindings receives synthetic answers as `mock`. Python opens no services and stores no state. Take over a next state only after successful return.

Errors have `Fault.code` and `Fault.path`. For invalid bytecode, the path remains empty. The [tests](test/python.test.mjs) verify all 30 operations, Unicode, delayed branches, calls, loops over lists, state sequences, and edge cases. Numbers are calculated as IEEE-754 doubles. Callers limit the input file size before reading and pass only JSON-compatible values. For foreign programs, an outer execution limit is additionally required.
