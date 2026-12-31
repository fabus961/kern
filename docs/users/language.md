# Kern 1 language and Node.js library

[Manual](README.md) · [CLI](cli.md) · [Services and State](services.md) · [JSON Schema](../../kern.schema.json)

Kern is a typed dataflow language. A JSON graph describes how results are derived from named values. You declare the input types. Kern infers the type of each calculation and checks that connected values fit the operations before execution. The runtime starts with outputs and next states, calculating the necessary nodes. The order of entries under `let` does not define execution order.

## Your First Program

How many 10 MB blocks does a file need? In this example, empty files and negative sizes count as zero blocks. Save the following text in the project folder as `bloecke.kern.json` or [open the example with 127 MB in the editor](https://kern-artificial.dev/editor.html?lang=en&example=blocks).

```kern
{
  "kern": 1,
  "in": {"mb": "num"},
  "let": {
    "size": ["max", "$mb", 0],
    "ratio": ["div", "$size", 10],
    "blocks": ["ceil", "$ratio"]
  },
  "out": {"count": "$blocks"},
  "tests": [
    {"in": {"mb": -1}, "out": {"count": 0}},
    {"in": {"mb": 0}, "out": {"count": 0}},
    {"in": {"mb": 10}, "out": {"count": 1}},
    {"in": {"mb": 11}, "out": {"count": 2}}
  ]
}
```

```sh
node cli.mjs test bloecke.kern.json
node cli.mjs run bloecke.kern.json '{"mb":127}' --trace
```

The three nodes yield `127`, `12.7`, and `13` respectively. `out` outputs the last value under the name `count`. To apply the same calculation to a list, the example [Batch processing](../../examples/batch.kern.json) shows the definition as a function.

## Structure and Names

| Field | Content |
| --- | --- |
| `kern` | The number `1` indicates the language version. |
| `in` | Object with input IDs and their types. Use `{}` if there are no inputs. |
| `let` | A flat list of operations and operands per node. `{}` is allowed for direct output. |
| `out` | At least one named output. The type is derived from the value. |
| `fn` | Optional object with local functions |
| `state` | Optional state fields with `type`, `init`, and `next` |
| `api` | Optional external sources with `type` and `path` |
| `tests` | Optional list of independent test cases |

Use valid JSON with double quotes. Comments, extra fields, and duplicate keys are errors. The [Schema](../../kern.schema.json) checks the structure. `check` additionally validates references, types, and cycles.

An ID starts with an ASCII letter. It is followed by up to 63 ASCII letters, digits, or underscores. Case sensitivity matters. `constructor` and `prototype` are reserved. Every ID under `in`, `state`, `api`, and `let` must be unique in the main program. An output name may share a name with a node.

| Graph Notation | Meaning |
| --- | --- |
| `"$size"` | Reference to the value with ID `size` |
| `"size"` | The text `size` |
| `"$$size"` | The text `$size` |
| `10`, `false` | Number or boolean value |
| `["add","$a",1]` | Definition of a node under `let` |

Scalars and literals are allowed as operands, for `out`, `return`, and `next`. Use a separate node for each sub-calculation. In input data, test values, and `init`, strings are direct values; a leading dollar sign does not require doubling there.

## Types and Test Cases

| Type | Valid Data | Note |
| --- | --- | --- |
| `num` | `42`, `-2.5`, `1e3` | Finite JavaScript number in double precision |
| `bool` | `true`, `false` | `"false"` is a string |
| `str` | `"Text"`, `""` | Unicode text |
| `num[]` | `[0,2.5]` | List of numbers |
| `bool[]` | `[true,false]` | List of boolean values |
| `str[]` | `["a","b"]` | List of strings |

Every list type accepts `[]`. There are no mixed or nested lists, objects, or `null` as computed values. An API response may be more complex if the chosen path yields a valid value.

All declared inputs are required; additional fields are invalid. Test cases contain the complete expected objects under `in` and `out`. For programs with APIs, you add `mock` per case. You can check initial and next states using `state` and `next`. See [Services and State](services.md).

Kern compares numbers exactly. For binary floating-point numbers, `0.1 + 0.2` may deviate from the value `0.3`. For magnitudes with a fixed number of decimal places, you can compute in integer sub-units. Keep intermediate values within the safe integer range of ±9.007.199.254.740.991.

## All 30 Operations

Open the [interactive reference](https://kern-artificial.dev/en/operations/) and select an operation. Change the values and take over the complete program with **Continue working in the editor**. As a starting point, [`fold` with a time budget](https://kern-artificial.dev/editor.html?operation=fold) is suitable.

`T` denotes a matching type. Multiple `T`s in a signature refer to the same type. In `T[]`, `T` is a scalar element type. You obtain the machine-readable list with `node cli.mjs ops`.

Attach a name to invoke a [sample program with tests](cli.md#try-an-operation). With `node cli.mjs ops round | node cli.mjs test -` you check, among other things, the rounding of −1.5 to −1 and 1.5 to 2.

| Operations | Arguments → Result | Behavior |
| --- | --- | --- |
| `add`, `sub`, `mul` | `num num → num` | Addition, Subtraction, Multiplication |
| `div`, `mod` | `num num → num` | Quotient and Remainder. A divisor of 0 triggers `ZERO`. The remainder has the sign of the dividend. |
| `min`, `max` | `num num → num` | Smaller or larger value |
| `abs` | `num → num` | Magnitude |
| `floor`, `ceil`, `round` | `num → num` | Round down, round up, round to the nearest integer. `round` rounds exactly half values upwards, e.g., −1.5 to −1. |
| `gt`, `ge`, `lt`, `le` | `num num → bool` | Greater, greater or equal, smaller, smaller or equal |
| `eq`, `ne` | `T T → bool` | Equality and inequality. Lists are compared by length and elements in order. |
| `and`, `or` | `bool bool → bool` | The second operand is discarded at the first unique result. |
| `not` | `bool → bool` | Negation |
| `if` | `bool T T → T` | If `true`, the second operand is selected; otherwise, the third. |
| `concat` | `str str → str` | Concatenate two texts |
| `len` | `T[] → num` | Number of list elements |
| `at` | `T[] num → T` | Element at a valid integer index starting from 0 |
| `sum` | `num[] → num` | Sum, 0 for an empty list |
| `range` | `num → num[]` | Integers from 0 up to but not including `n`. `n` must be an integer between 0 and 8192. |
| `call` | Function, Arguments → Return type | Call a function once |
| `map` | Function `T → U`, `T[] → U[]` | Transform each element. The return value per element is scalar. |
| `filter` | Function `T → bool`, `T[] → T[]` | Keep elements with a true result in order |
| `fold` | Function `(U,T) → U`, `T[]`, Start value `U → U` | Process from left to right. For an empty list, the start value remains. |

Both branches of `if` are statically checked. At runtime, only the selected branch is evaluated. The following fragment protects division by an empty list. If you additionally output `$quotient` directly, this output requests the division again.

```json
{
  "let": {
    "n": ["len", "$values"],
    "total": ["sum", "$values"],
    "hasData": ["gt", "$n", 0],
    "quotient": ["div", "$total", "$n"],
    "average": ["if", "$hasData", "$quotient", 0]
  }
}
```

## Functions and Order

A function has ordered pairs of parameter name and type in `params`, its own nodes in `let`, and a return value in `return`. It accesses inputs or state values of the main program via explicitly passed arguments. Function names appear at the second position without a dollar sign when called. Recursion and cyclic dependencies are not allowed.

This example rule deducts processing times from a time budget. The accumulator is the first parameter. Order matters for `sub`. [Try out the time budget in the editor](https://kern-artificial.dev/editor.html?lang=en&example=budget).

```kern
{
  "kern": 1,
  "in": {"budget": "num", "times": "num[]"},
  "fn": {
    "spend": {
      "params": [["remaining","num"],["time","num"]],
      "let": {"after": ["sub","$remaining","$time"]},
      "return": "$after"
    }
  },
  "let": {"balance": ["fold","spend","$times","$budget"]},
  "out": {"remaining": "$balance"},
  "tests": [
    {"in":{"budget":100,"times":[20,35]},"out":{"remaining":45}},
    {"in":{"budget":50,"times":[]},"out":{"remaining":50}},
    {"in":{"budget":50,"times":[60]},"out":{"remaining":-10}}
  ]
}
```

The node `["call","spend",100,20]` yields the value `80`. The examples [Batch processing](../../examples/batch.kern.json) and [Latency Check](../../examples/latency.kern.json) demonstrate `map` and `filter`.

## Use Kern as a Node.js library

Save the block in the project folder as `pruefung.mjs` and run `node pruefung.mjs`. The module loads the compiled graph once and uses it with two different inputs.

```js
import { readFileSync } from 'node:fs'
import { parse, test, compile, load } from './src/kern.mjs'

const p = parse(readFileSync('examples/upload.kern.json', 'utf8'))
const report = test(p)
if (report.failed || !report.passed) throw new Error('Check tests')
const vm = load(compile(p))
for (const sizeMB of [50, 51]) {
  const { out, steps } = vm.run({ sizeMB })
  console.log(sizeMB, out.mode, out.partCount, steps)
}
```

| Export from `src/kern.mjs` | Task |
| --- | --- |
| `parse(text)` | Read JSON and detect duplicate keys while the original text is available |
| `check(p)`, `catalog()` | Programmatically check the program statically or query types, operations, and limits |
| `test(p)` | Evaluate embedded cases. Check `failed` and optionally `passed`. |
| `run(p, input, options)` | Synchronous execution. Options are `trace`, `state`, and `mock`. |
| `runAsync(p, input, options)` | Asynchronous execution. In addition to `mock`, `services` as well as `signal` and `timeoutMs` are available. |
| `slice(p, output)`, `patch(p, changes)` | Generate a subprogram or replace existing nodes with test checks |
| `compile(p)` | Generate validated bytecode as `Uint8Array`. Execute separately in the library using `test(p)`. |
| `load(bytes)` | Create a verified VM with `check()`, `run(input, options)`, and `runAsync(input, options)` |
| `decompile(bytes)`, `disassemble(bytes)` | Return executable graph structure or registers and operations |

For a run without inputs you can pass `{}`. Each result contains `out` and `steps`. A loaded VM does not automatically save state between calls. Pass the last `result.state` as `options.state` for the next run. [Services and State](services.md) shows `createServices` and `withState` from `src/host.mjs`.

## Limits

| Scope | Upper Limit |
| --- | ---: |
| Read JSON Text | 1,000,000 UTF-16 code units |
| Text Value | 32,768 UTF-16 code units |
| List Elements | 8,192 per list |
| Inputs including State and API | 128 total |
| Outputs and Function Parameters | 128 outputs, 128 parameters per function |
| Nodes in Main Program and Functions | 2,048 total |
| Functions, APIs, and Tests | 64 functions, 16 APIs, 128 tests |
| Nesting or Call Depth | 160 |
| Runtime Budget | 100,000 steps and 2,000,000 internal data units |
| Binary Program | 4 MiB |
| HTTP Response and Stored State | Each 1,000,000 bytes |

A node is calculated at most once per call. Function calls and their local nodes count as steps. The data budget includes calculated texts, lists, and outputs among other things. All cases of a `test` call share a budget. These limits do not replace separate execution with its own memory and time limits for foreign programs on a server.
