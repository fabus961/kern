# Verify data before sharing

Check the visible preview and use synthetic data in examples. A result may contain unchanged inputs or fields from a service response.

| Path | Contained Data | Before Sharing |
| --- | --- | --- |
| CLI `run` | `out`, step count, and possibly final state | Verify derived and directly outputted data |
| CLI `run --trace`, Editor logs | Additionally executed main nodes, previous state, and selected API values | Also verify intermediate values |
| CLI `check`, `disasm`, `decompile` | Structure, paths, start values, and depending on command constants and instructions | Do not embed secrets in the program |
| CLI `test`, Editor **Tests** | On errors also expected, actual, and possibly state comparison, in the editor additionally test inputs | Shorten logs before sharing |
| CLI `patch`, Editor **Program** | Complete source text including tests, states, and unshortened test responses | Verify mock data including unused fields |
| CLI `slice`, Editor **Subprogram**, **Copy AI Prompt** | Reduced graph with start values and tests. Every required test API retains its full raw response. The prompt supplements instructions and signatures. | Optionally deselect editor tests. The preview shows the remaining graph. |
| **Copy AI Instructions** | Static instructions from AI.md | Verify own additions |
| Copy icon in Editor | Text of selected tab or current outputs | Runtime also includes complete mock responses |
| **Patch · Text** | Unverified draft in the Patch tab, including old and new literals | Check for confidential values |
| **Session** | Program with tests, inputs, runtime data including state and raw responses | Treat as private working copy |
| **Bytecode** and CLI `compile` | Constants, names, API paths, and start values. Tests and current session are excluded. | Verify literals and start values |
| CLI `--state` | Successfully adopted follow state | Keep file locally |
| HTTP | Released input fields and possibly Bearer header | Check recipient and logging |

The [integration tests](../../test/integration.test.mjs) follow synthetic markers. The test token reaches the loopback service, and the unused response field is missing from the trace. An invalid response provides a general diagnosis. The [editor tests](../../test/editor.test.mjs) compare the copied excerpt before and after removing tests.

A service could return data in a deliberately selected response field. The runtime does not recognize the significance of such a value. File names, field names, and parser messages may also contain information.

The [automatic local backup](editor.md#automatically-save-locally) includes upon activation all open tabs, including incomplete inputs, states, patches, and mock data. It remains available until deletion in the browser profile.
