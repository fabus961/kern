# Finding and Fixing Errors

[Manual](README.md) · [Editor](editor.md) · [CLI](cli.md) · [Services and State](services.md)

## Narrowing Down the First Error

First perform a static check, then run the tests, and finally execute a single run with logging. For an API program, start with a known local response. Omit the state file for this attempt to keep the saved state unchanged.

```sh
node cli.mjs check examples/monitor.kern.json
node cli.mjs test examples/monitor.kern.json
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json --trace
```

The four tests pass with the provided values. In the trace, `count = 3`, `total = 720`, and `averageMs = 240`. If these values match and only the real call fails, check the service configuration and the actual response structure.

When handling errors programmatically, use the code and path. Here are the relevant fields from a typical CLI error.

```json
{"error":{"code":"TYPE","path":"/in/sizeMB"}}
```

The Upload planner expects a number here. `{"sizeMB":"51"}` contains text; use `{"sizeMB":51}` instead. A path like `/let/ratio/2` refers to the third element of the `ratio` list. At `["div","$mb",10]`, that is the divisor. `/tests/2` refers to the third test.

## Source Positions

For `check` and program validation, `error` provides a `node` ID and a `location` in addition to the stable code and path when possible. Line `line` and column `column` start at 1. `offset` and `byteOffset` start at 0. Column and `offset` count UTF-16 code units, while `byteOffset` counts UTF-8 bytes. All positions refer to the unmodified text including BOM. CRLF counts as a single line break. For duplicate keys, the position points to the second opening quote. An editor can normalize line endings during insertion.

For incorrect input to `run`, the location refers to the input object. For missing values, bytecode, and syntax errors without a known position, this field may be omitted. Node-Clients receive the same mapping via `diagnose(text, error)` from the runtime after a failed `check(parse(text))`.

## Browsers and Files

| Observation | Next Step |
| --- | --- |
| The Editor shows old output. | Run changes with **Ctrl+Enter** or **⌘+Enter**. For a program with state, this also takes over the next successful state. |
| After inserting a program, inputs are missing. | Select **Inputs → Load Test Values**. Without tests, you must manually enter all fields from `in`. Check under **Runtime** if old values remain. |
| The display stays on **Preview**. | Click **Run** and check **Tests**. A failed test prevents state takeover. |
| Clicking a source opens **Runtime**. | The value comes from `state` or `mock`. Change it there. For `mock`, the complete response is required. |
| After opening a `.kbc`, test data is missing. | Bytecode contains no tests and no running session values. Load the source program or a saved session. |
| A session cannot start in the CLI. | Open it in the Editor and export **Program · JSON**. Pass inputs and optionally mock data separately. |
| The Graph view is empty or refers to the list. | Constant outputs do not need nodes. For more than 150 inputs, sources, and main nodes combined, use **List**. Search by ID or operation and select a node for a jump to the source text. |

## Source Text and Calculation

| Code | Check and Correct |
| --- | --- |
| `JSON`, `NUMBER`, `DUPLICATE` | Use valid JSON, finite numbers and unique keys. Check whether a name already exists in `in`, `state`, `api` or `let`. |
| `VERSION`, `SHAPE`, `MISSING`, `FIELD` | Check `kern` for the numeric value 1. Compare required fields and unexpected keys with the [Language Reference](language.md). |
| `ID`, `REF`, `FUNCTION` | Check spelling and validity range. Values need a leading `$`, function names in `call`, `map`, `filter`, and `fold` do not have `$`. |
| `OP`, `ARITY`, `OPERAND`, `TYPE` | Run `node cli.mjs ops`. Check the number and types of arguments. Move nested expressions into their own nodes. |
| `CYCLE` | Trace dependencies back to the first repeated ID. For values from a previous run, use `state`. Recursive functions are not allowed. |
| `ZERO` | Check the divisor before `div` or `mod`. Choose an alternative value via `if` when 0 is encountered. No further output or state change should then request the invalid expression. |
| `INDEX`, `RANGE` | An index starts at 0 and must be less than the list length. `range` accepts integers from 0 to 8192. |
| `VALUE`, `LIMIT` | Check overflows, text and list lengths, as well as the shared [Runtime Budget](language.md) of all tests. Large lists in nested calls can exhaust it early. |

## Tests, Changes and Bytecode

| Code or Message | Next Step |
| --- | --- |
| `failed` is greater than 0. | Read `results` from stdout. Compare `expected` with `actual` and optionally `expectedState` with `actualState`. If an execution error occurs, the case contains `error`. |
| `OUTPUT` | Use a name from `slice` for `out`. The node name in `let` may differ. |
| `STALE` | Read the current node again. Check if the intended change still applies and create the patch on this state anew. |
| `PATCH`, `TEST` | Use a non-empty list with exactly one change per target. Check the first failed case before applying the patch again or compiling. |
| `BYTECODE` | Check the origin and completeness of the binary file. Regenerate it from the checked source program. |
| `E_USAGE`, `ENOENT`, `EEXIST` | Check `node cli.mjs --help`, working directory, and path. `compile` requires a free filename with the extension `.kbc`. |

## HTTP and Stored State

| Code | Next Step |
| --- | --- |
| `SERVICE` | Check if all API IDs exist in a single source. Use `--mock` or `--services`. In Node, a custom service function may also fail. |
| `PATH`, `TYPE` for API Value | Compare the path with the full response. Use numbers for list indices and text for object keys. Check the type of the selected value. |
| `SERVICE_CONFIG`, `SERVICE_INPUT` | Check URL, method, allowed config fields, and `fields`. After `slice`, a previously released input field may be missing. |
| `SERVICE_AUTH` | Check if the variable named in `tokenEnv` is available in the Node process and contains a valid token without spaces. Do not output the value in the protocol. |
| `SERVICE_NETWORK`, `SERVICE_HTTP` | Check reachability, port, and HTTP status. Start the local demo with `node tools/demo-server.mjs`. Redirects are not followed. |
| `SERVICE_JSON`, `SERVICE_LIMIT` | The service must provide valid UTF-8 JSON with at most 1,000,000 bytes. An empty body or duplicate keys also lead to errors. |
| `SERVICE_TIMEOUT`, `TIMEOUT` | Check the single limit `timeoutMs` and the shared limit `--timeout`. The shorter remaining time is decisive. |
| `SERVICE_ABORT`, `ABORT` | Check the abort signal. Before retrying, verify whether a POST has already been processed by the receiver. |
| `STATE_LOCKED` | Wait for the ongoing write operation. Remove a lingering `.lock` only if no process is confirmed to be working on that path. |
| `STATE_FORMAT`, `STATE_LIMIT` | Check a regular file with `kernState = 1` and the object `value`. The complete file must occupy at most 1,000,000 bytes. |
| `STATE_CHANGED` | Another process has modified the file during computation. Check the current status before another run. |
| `STATE_CONFIG`, `STATE_IO`, `STATE_OPERATION` | Check file path, directory, permissions, and the function passed to `withState`. Use a free path for a clean restart. |

If you forward an error, often the code, path, and a small example with fabricated test data suffice. Logs, sessions, and mock responses may contain private values.
