# S2 · Review Rule Changes

[R-06](../../ROADMAP.md#weeks-1-to-2) · [Gaps in the Previous Procedure](research-review.md#to-clarify-before-a-main-study) · [Archived Procedure S1](study.md) · [Test Plan](research-plan.md#comparison-of-tools)

**Status** · The [Scoring and Plan Control](../../tools/study/s2.mjs) have been tested with synthetic observations. The [isolated execution](../../tools/study/s2-runner.mjs) captures every read access to simulated services outside the program. S2 accepts only `kind: "synthetic"` and contains no model binding. S1 commands, identifiers, and the historical significance of regressions remain unchanged.

## What Counts as a Change

S2 uses [S1 fields](study.md#roles-and-data) for change tasks and supplements the contract from [public controls](../../tools/study/s2-fixtures.mjs). Each task includes both equivalent output programs, a named output target, `api`, and `changeState`. Each case has, besides `out`, `next`, and `mock`, an ordered list `reads`. Explicitly specify empty lists and objects.

References must match input and output types, state fields, API paths, and response types. Both starting solutions must deliver the same sequence of results, states, and accesses. In at least one case, the **target output** must deviate from the new requirement. A fault solely in the state is never sufficient. Deviations at protected locations make a task unusable for measurement.

| Identifier | Positive Control | Counterexample and Scoring |
| --- | --- | --- |
| `target` | All new target values are correct. | An incorrect or missing target value prevents success. |
| `output` | All other outputs remain intact. | Missing, additional, or changed protected output counts as a regression. |
| `state` | Every state sequence matches up to the last step. | A lost field or deviation outside `changeState` counts as a regression. The list allows only one semantic change of the value. Even with an allowed change, an incorrect result is a failure. |
| `declaration` | Service name, type, and path match `api`. | Changed or additional rights count as a regression regardless of the result. |
| `access` | Every declared binding is read once per step in the specified order. | Swapped, missing, or duplicate read operations count as a regression. |

Multiple error reasons may occur per test case. Their sum can exceed the number of failures. `INVALID` denotes technically unparseable solutions, `REQUEST` a missing response to an initiated attempt. Both count as a failure. The regression value then remains undefined. A structural requirement like "use function X" would require another control and does not belong to this procedure.

## Execution and Rights

The [Test Run](../../tools/study/s2-verify.mjs) first takes the two starting programs and then the prepared responses. Each step receives a fresh QuickJS environment. Only the state sequence passes to the next step. A missing field or incorrect state type is recognized as a regression before passing.

- JavaScript provides a JSON object with `source` and `api`. The function receives input, current state, and `read(name)`. A call returns only the value at the agreed path. Raw data, subsequent inputs, and target values remain outside the JavaScript guest.
A complete Kern response contains the graph without its own tests. The patch variants provide exclusively a diff list for the complete output program. The Kern runtime reads every bound simulated answer and independently verifies the path and type.
The [Worker](../../tools/isolation/worker.mjs) executes the access protocol. Additional or duplicate read attempts yield no data and are also detected if the program catches the error. Unread or swapped bindings fail during sequence comparison. The standard runner lacks this read function.
Local reads at the mock are captured. There are no network calls and no statement regarding the order of real HTTP requests. Protocol and public controls are excluded for new hidden tasks.

## Plan Control Before Reporting

`manifest(study)` binds the plan to protocol and complete dataset. Exactly one identifier belongs to each combination of task, repetition, and variant. Complete JavaScript, complete Kern JSON, and full-context Kern patch are always provided. The excerpt is added only upon confirmed `sliceApproved`. Therefore, the two control tasks encompass four and three variants respectively. Automatic search and JavaScript diff are tested in the separate [R-09-Probe](rehearsals.md#r-09--rehearse-six-variants) with the same checker.

`report(study, batch)` recreates the expected plan. If there is a different fingerprint, missing, duplicate, unexpected, or incorrectly assigned lines, no report exists. This applies even to a completely missing group. Missing token measurements are explicitly `null`. The [paired evaluation](study.md#paired-evaluation-and-sample-size) adopts the previous calculation rules. The report includes counters, attempt count, and comparisons per family. `potentialHarms` counts all regressions and all technically unparseable submissions. Use neutral family identifiers. Task contents, raw answers, and individual input values remain outside the report.

```sh
node --test test/study-s2.test.mjs
npm ci --prefix tools/isolation --ignore-scripts --no-audit --no-fund
node tools/study/s2-verify.mjs
```

The optional installation requires network access. The subsequent probe runs locally. It verifies seven expected correct submissions across two tasks and specifically incorrect solutions. Additional controls distinguish missing answers with start markers from missing attempt lines. Token costs remain unknown.

The [Test](../../test/study-s2.test.mjs) also validates a plan with two repetitions, one reordered input, and incomplete submissions. Results are technical control values. An independent expert review or approval for model runs remains pending.
