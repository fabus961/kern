# Run programs in the terminal

[Manual](README.md) · [Services and State](services.md) · [Ledger](ledger.md) · [Vault](vault.md) · [Debugging](troubleshooting.md)

After `npm install kern-graph`, you can replace `node cli.mjs` with `npx kern`. The example files used here are located in the [Project](../../examples/upload.kern.json). Commands run on Node.js version 20 or later. Examples with filenames also work in PowerShell. For direct JSON and redirections, examples use Bash and Zsh syntax.

## Check, test, run

```sh
node cli.mjs check examples/latency.kern.json
node cli.mjs test examples/latency.kern.json
node cli.mjs run examples/latency.kern.json examples/latency.input.json --trace
```

`check` validates names, types, bindings, and test structure. `test` compares each embedded case against its expected values. `run` executes the requested inputs. A `run` call may succeed even if another case fails in `test`; therefore, check changes with `test` before using them.

Latency checks remove `-1` from the five measurements and compare the average of 43.5 ms against a budget of 40 ms. The result is `"out":{"count":4,"average":43.5,"over":true}`. The log contains the evaluated main nodes. `steps` also counts function calls and local computations.

## Command overview

| Call via `node cli.mjs` | Result |
| --- | --- |
| `--help`, `-h`, or no argument | Help as text |
| `--version` | Version number |
| `ops` | Types, signatures of all operations and limits as JSON |
| `ops NAME` | Executable example program with embedded tests for an operation |
| `module-digest MODULE` | SHA-256 hash of the checked module |
| `link BUNDLE` | Independent source after checking all imports and tests |
| `plan PROGRAM --services CONFIG` | [Service preview](services.md#service-preview) without JSON or bytecode request |
| `check PROGRAM` | Structure, derived types, bindings, and test count |
| `test SOURCE` | Report with `passed`, `failed`, and `results`. Both counters are 0 if there are no tests. |
| `state-check PROGRAM FILE --instance ID` | [Dry run](services.md#check-instance-and-state) without write access |
| `state-migrate PROGRAM FILE NEW --instance ID` | Save state as a new bound file |
| `run PROGRAM [INPUTS]` | Current result, step count, and optionally the next state |
| `slice SOURCE OUTPUT` | Standalone executable JSON for a named output |
| `preview SOURCE CHANGES` | Affected outputs and test counts before applying the patch |
| `patch SOURCE CHANGES` | Complete changed program after successful check |
| `compile SOURCE NEW.kbc` | New binary file and report with filename, byte size, and passed test count |
| `disasm FILE.kbc` | Constants, registers, functions, instructions, and output addresses as JSON |
| `decompile FILE.kbc` | Reconstructed source text without embedded tests |

`SOURCE` refers to a Kern program as JSON. `PROGRAM` additionally accepts a file with `.kbc` extension. For JSON arguments, you can use a file path, a direct object or array, or `-` once per call for standard input. Without `INPUTS`, Kern uses `{}`. Open an editor session in the [Editor](editor.md) and save it as a program before passing it to the CLI.

```sh
node cli.mjs run examples/upload.kern.json '{"sizeMB":50}'
printf '%s\n' '{"sizeMB":51}' | node cli.mjs run examples/upload.kern.json -
```

At 50 MB you get `direct` and one part; at 51 MB you get `chunked` and six parts.

## Try an operation

`ops` shows all names and signatures. With a name, you receive the associated [Example](../../examples/operations.json) as a Kern program. Under `in` are the expected fields and types; under `tests` are concrete inputs and expected values.

```sh
node cli.mjs ops round
node cli.mjs ops round | node cli.mjs test -
node cli.mjs ops round | node cli.mjs run - '{"x":-1.5}'
node cli.mjs ops fold | node cli.mjs run - '{"costs":[20,35],"budget":100}'
```

The three rounding tests pass. `round` chooses the larger integer between two, here −1. The example for `fold` first subtracts 20 and then 35 from the budget. A total of 45 remains. Replace the list with `[]`, then the budget stays at 100.

Write the name exactly as in the catalog. For an unknown name, `ops` returns the error `E_USAGE` with exit code 2.

## Options for run

| Option | Effect |
| --- | --- |
| `--trace` | Adds `trace` with node ID, operation, and value. In state or API, `sources` contains the previous state and values selected from responses. |
| `--mock RESPONSES` | Provides per API-ID the complete raw JSON response from a file, directly from JSON, or via stdin. |
| `--services CONFIG` | Binds declared APIs to real HTTP services via a separate host configuration. |
| `--instance ID` | Binds the state file to instance and field types. Requires `--state`. |
| `--state FILE` | Loads and saves the state. Requires a program with state fields and a file path. `-` is not allowed here. |
| `--timeout MS` | Sets the common time limit for service calls to 1 to 60,000 ms. The default is 60,000 ms. Additionally, each service's specific time limit applies. |

Specify each option at most once. Values are in a separate argument after the option. Use either `--mock` or `--services`. Service wait time is independent of the step budget of the computation. A protocol may contain private values. Check the output before passing it on.

```sh
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json --trace
```

The monitor reports an alarm for an average of 240 ms. Without `--state`, the next call starts again with initial values. For two consecutive runs and a real HTTP request, see [Services and State](services.md).

## Compile and reuse

```sh
node cli.mjs compile examples/upload.kern.json planer.kbc
node cli.mjs check planer.kbc
node cli.mjs run planer.kbc examples/upload.input.json
node cli.mjs disasm planer.kbc
node cli.mjs decompile planer.kbc
```

`compile` runs existing tests and only recreates the target file. Choose a free name on another attempt. `check planer.kbc` reports zero tests because tests remain in the source program. Keys and initial values are preserved in bytecode. Anyone with the file can inspect calculations with `decompile`. The [Format specification](../../BYTECODE.md) explains addresses.

## Isolate an output

```sh
node cli.mjs slice examples/sync.kern.json canContinue > weiter.kern.json
node cli.mjs test weiter.kern.json
node cli.mjs run weiter.kern.json '{"jobStarted":true,"nasOnline":true,"internet":true}'
```

The excerpt contains two main nodes and three inputs. `pcOn` and `browserOpen` are removed. Therefore, the complete original input file would now contain additional fields. Equivalent test cases are summarized after reduction. Here, four cases remain.

`slice` follows dependencies through both branches of conditions and functions. Required state fields retain their previous values. Use reduced test data for an excerpt with APIs. A previous HTTP configuration may still require fields missing in the excerpt.

## Review and apply a patch

```sh
node cli.mjs preview examples/upload.kern.json examples/upload.patch.json
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json > geaendert.kern.json
node cli.mjs test geaendert.kern.json
```

`preview` checks both graphs. `outputs` and `next` name possible effects on outputs and next states of this step. `functions` includes changed functions and direct call targets of affected nodes. The analysis considers all branches. Even an equivalent swap may appear. `tests.failed` reports failed cases in the report, `warning` is for missing tests `NO_TESTS`. A valid report also has exit code 0 even with test failures. For application, `patch` is decisive.

The [Change log](../../examples/upload.patch.json) replaces exactly one node.

```json
[{"id":"chunked","was":["gt","$sizeMB",50],"set":["lt",50,"$sizeMB"]}]
```

`was` must match the previous operation including argument order. `set` provides the new operation. Both comparisons are equivalent here. A local function node additionally receives the function name in `fn`. Exactly one change is allowed per target in a list.

Kern checks all changes together on the complete program and runs its tests. On an error, you receive no replacement program. The comparison with `was` only protects addressed nodes. For new nodes, new inputs, or changed domain requirements, process the complete program and its tests.

**Always use a new filename for `>`**. The shell can already empty an existing file before Kern starts. Choose UTF-8 for output and check the exit code before reusing the result.

On rejection with `TEST`, the diagnosis names the count and the first affected test path. The [Export Routes Overview](exports.md) shows where user data can appear.

## Automation and Exit Codes

| Code | Meaning | Output |
| --- | --- | --- |
| `0` | Success | Results as JSON on stdout, help and version as text |
| `1` | Program, file, or runtime error | Error object on stderr |
| `1` on failed test cases from `test` | At least one expected value was missed or a case could not be executed | Test report on stdout |
| `2` | Invalid CLI call | Error with `E_USAGE` on stderr |

Errors may additionally contain [source position and node ID](troubleshooting.md#source-positions). Result indices in `results` start at 0. A report with `passed = 0` and `failed = 0` is possible. If your build requires at least one test, additionally check the counter. The [Error Search](troubleshooting.md) maps error codes to specific corrections.

## Link local modules

The [Batch Package](../../examples/batch.bundle.json) contains the source, a versioned copy of the [Block Module](../../examples/batch.module.json), and imports. `link` reads exclusively this single JSON document. The standard output is again a normal Kern program. None of the commands contact a service.

```sh
node cli.mjs module-digest examples/batch.module.json
node cli.mjs link examples/batch.bundle.json | node cli.mjs test -
node cli.mjs link examples/batch.bundle.json | node cli.mjs run - examples/batch.input.json
```

Check the origin of a module before adoption. Compare the calculated value with the separately released `sha256`. A package where content and checksum are exchanged together offers no origin proof. Let every version and its checksum be checked together with the change.

Format 1 expects `program`, `modules`, and a non-empty list `imports`. Each import names `module`, `version`, `as`, and `sha256`. The checksum refers to the compact UTF-8-JSON of `[version, fn]` in unchanged key order. Unused modules, extra fields, incorrect checksums, missing tests, and every test error stop the output. The [Module Rules](../decisions/ADR-006-modules.md) also apply to `linkBundle(text)` from `kern-graph/modules`.
