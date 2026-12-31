# Changing and testing a graph

[AI guide](README.md) · [CLI](../users/cli.md) · [Commands and types](reference.md)

## Isolate an output

```sh
node cli.mjs slice examples/upload.kern.json mode
```

The `mode` output depends on four nodes, `valid`, `chunked`, `singleMode` and `mode`. The slice omits `partCount`, which also uses `chunked`. That hidden dependency matters when reviewing a proposed change.

## Replace an existing node

Give the model the slice and this task.

> Rewrite the comparison with the constant on the left. Keep direct transfer at exactly 50 MB. Return only a JSON list of objects with id, was and set. Include the complete original expression in was. Change only chunked.

A valid answer is

```json
[{"id":"chunked","was":["gt","$sizeMB",50],"set":["lt",50,"$sizeMB"]}]
```

Run each step only after checking the previous result. Use a **new output file** and a UTF-8 shell. Redirection can truncate an existing file even if the command fails.

```sh
node cli.mjs preview examples/upload.kern.json examples/upload.patch.json
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json > proposed.kern.json
node cli.mjs test proposed.kern.json
node cli.mjs run proposed.kern.json examples/upload.input.json --trace
```

Inspect `outputs`, `functions`, `next` and `tests.failed` in the preview. Exit code 0 means the report is available. If it says `NO_TESTS`, supply independent cases for each affected path before accepting the change.

The 127 MB case gives `chunked` and 13 parts. Also check 50, 50.1 and 51 MB. Replacing `gt` with `ge` would break the test for exactly 50 MB. For a node inside a function include the function name in `fn`.

## Respond to failures

| Signal | Response |
| --- | --- |
| `STALE` | Read the current node and its consumers again. Discard the stale assumption. |
| `PATCH` | Use unique targets and a nonempty change list. |
| `TYPE`, `REF`, `CYCLE` | Inspect the expression at the reported path and its immediate dependencies. |
| `TEST` | Compare against an independent expectation. Keep boundary tests. Confirm any intended requirement change before editing an expectation. |
| `SERVICE` or `PATH` | Check the shape of the mock. Never silently switch to a real service. |
| Zero tests | Ask for expected behavior or propose verifiable cases. Report missing coverage. |

## Larger changes

`patch` replaces existing nodes. For new inputs, extra outputs or a change to the state layout, prepare a complete program. A slice reads the required state fields and writes their previous values back. Check the full program's next state. Run again with the state saved from the first run. Include an empty response and a value exactly at the threshold.

## Tool integration

Read `docs/ai/context.json` from the source checkout. Check `format` and `language` before relying on `operations`, `limits` and `types`. Use the measured outputs in `examples` only where relevant. Construct commands from an allowlist with separate arguments. Never interpolate unchecked Markdown or model output into a shell.
