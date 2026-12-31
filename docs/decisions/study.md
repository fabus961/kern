# S1 · Preparation of the Independent Main Study

**Status** · The process has been tested with synthetic controls. There are no new results from an independent model study. [P1](pilot.md) and the public [S1 test data](../../tools/study/fixtures.mjs) are excluded as hidden tasks.

[S2](study-s2.md) introduces its own scoring and plan control for changes. Before a main study, [open review tasks from the research review](research-review.md#to-clarify-before-a-main-study) must be clarified. S1 captures only protected outputs during regression; deviations in the final state affect success. Access sequences are not yet evaluated by S1. A [synthetic sample](research-plan.md#comparison-of-tools) exists for the [six variants of a future experiment](rehearsals.md#r-09--rehearse-six-variants). The following commands and comparisons continue to apply to S1.

## Roles and Data

One person designs the requirements, while another verifies technical specifications without Kern knowledge or awareness of the solutions. Independent verification and full coverage of all families must be documented before dataset release. Various identifiers in the manifest serve as a technical plausibility test and do not prove identity.

The input document resides outside the Git directory. Adopt the structure from [synthetic.mjs](../../tools/study/synthetic.mjs) and use exclusively artificial data. [Validation](../../tools/study/protocol.mjs) checks the following fields upon reading.

| Field | Content |
| --- | --- |
| `protocol`, `kind` | `S1` and `independent`. The test type `synthetic` cannot start a model call. |
| `author`, `reviewer` | Various pseudonymous identifiers |
| `model`, `digest` | Existing local Ollama model and its 64-character digest |
| `seed`, `repeats` | Non-negative integer under 2³¹ and 1 to 20 repetitions |
| `tasks` | Tasks with unique `id`, `family`, and `group`. Variants of the same template share a group. |
| `goal`, `inputs`, `initial` | Publicly visible task, input types, and initial state. Use empty objects for missing values. |
| `cases` | Ordered sequence of at least two and up to 128 cases with `input`, `mock`, `out`, and `next`. The result of the previous run provides the state for the next. |
| `base`, `target` | For changes only. `base.program` contains Kern without tests, and `base.js` an equivalent function string. `target` names the output to be changed; other outputs count as protected. |
| `sliceApproved` | Enable after technical confirmation that the pre-selected excerpt contains all required information. |

For each change, the reviewer executes both starting programs in isolation. Results must match, the intended change must be discernible, and all protected outputs must initially agree. The synthetic sample covers numbers, lists, shared functions, state sequences, and typed responses.

## Prepare Independent Verification

Describe all technical rules including protected outputs and final states in `goal` so completely that someone can evaluate them without existing code. Create an empty inspection sheet in a private directory outside the project.

```sh
node tools/study/cohort.mjs packet ../studie.json ../pruefblatt.jsonl
```

Provide only the inspection sheet to the second person. It contains the task, inputs, initial values, and simulated responses. Verify these free-text entries and data beforehand. Solutions, model, variants, and expected values remain hidden. The second person calculates `out` and `next` for each case in the specified order and enters both objects instead of `null`. Empty states are `{}`. Secure the return as `geprueft.jsonl`. In case of deviations, clarify the technical cause between both persons before starting measurement.

For larger datasets, the tool also accepts studies as `.jsonl`. The first line contains header data without `tasks`; every subsequent line is a complete task. The one-million-character limit applies per line. Each file is read entirely. Plan storage for dataset, requests, and evaluation.

## Preflight without model call

Install the [local testing environment](ADR-007-isolation.md) for isolated output programs. After receiving the test sheet, check with `node tools/study/cohort.mjs plan ../studie.json ../geprueft.jsonl` whether the status matches the experiment plan. `plan` writes no files and sends neither model requests nor data to the website. It validates inputs against the Kern runtime. State field names must remain consistent across all steps, and output values within each task must match. A missing test sheet stops planning an independent study.

The plan specifies per family and comparison the number of pairs and groups, the theoretical half-width before truncation to the value range, and the number of groups still missing for five percent points. `count` totals all planned model requests. Repetitions increase the request count while the group count remains unchanged. Compare `digest` before the first call with the value from `prepare`. The report includes family names but neither case values nor order or response texts.

Validation recognizes already published tasks based on identical text or complete ordered case sequences from P1 and [S1 controls](../../tools/study/fixtures.mjs). Revised variants must still undergo technical review. Comparisons cannot determine either person independence or task novelty.

## Execution

Install [Isolation](ADR-007-isolation.md) and run `node tools/study/verify.mjs`. This is the local test without a model. It simulates 28 submissions including incorrect results, lost state sequences, invalid responses, and an interrupted transmission. Measurement data is discarded. A test run must not inherit hidden reference values from prompts or reports.

For real measurements, submit a fresh, independently verified dataset to the [study workflow](../../tools/study/cohort.mjs). The following commands use a private directory next to the project. Document commit, model version, Ollama version, hardware, help text, number of independent groups, and the fingerprint output by `prepare` in the release protocol. Set `DIGEST` to this released value.

```sh
node tools/study/cohort.mjs prepare ../studie.json ../lauf-s1 ../geprueft.jsonl
node tools/study/cohort.mjs generate ../lauf-s1 "$DIGEST"
node tools/study/cohort.mjs evaluate ../lauf-s1 "$DIGEST"
```

`prepare` requires an identical test sheet for independent data; its fingerprint feeds into planning. Directories created before introducing the test sheet have a different fingerprint. Preserve them with the code from that time.

`prepare` jointly establishes fixed requirements, variants, model parameters, order, and reference cases. The fingerprint protects against accidental deviations. References remain in the private testing area. The generator sends a new chat per variant only to `127.0.0.1:11434`. Temperature 0, 8192 context tokens, max 1024 output tokens, 90 seconds, no tools, and no repairs. Order switches based on the seed. The model digest is verified before start.

Each trial receives a neutral ID and a start marker before generation. After interruption, a new call to `generate` only continues unstarted tasks. A missing response with a start marker counts as a failure. Always execute only one step per directory. `evaluate` uses the full graph for both patch variants. Each case starts in its own VM for both languages. Only the returned state is continued. The solution has no access to later inputs. Measured test time includes these starts. Technical comparison receives only reference and actual outputs. An incorrect state sequence counts as an error even with correct outputs. For a technically invalid submission, regression remains undefined. `metrics.json` is generated once. Keep responses and directories private; verify identifiers and metadata before sharing.

## Paired evaluation and sample size

`evaluate` additionally writes `report.json`. The [Evaluation](../../tools/study/analysis.mjs) asks three questions per task family: How do complete programs in Kern and JavaScript differ? What changes occur with a full context patch? How does the pre-selected excerpt affect results with identical patch specifications? The last pair contains only tasks with professionally reviewed excerpts. Grouping, random start, and interval method are incorporated into the specified fingerprint.

`difference` is the difference between left and right first-hit rates. Within a group, all related tasks and repetitions are counted together. Each independent group then receives exactly one vote. The two-sided 95% Hoeffding interval uses the half-width `sqrt(2 log(40) / Gruppen)` and remains bounded between -1 and +1. Intervals apply per comparison. Establish a primary comparison before beginning. Separate error plans are required for simultaneous statements regarding multiple comparisons.

For 5 percentage point half-widths at 95%, this conservative planning requires a minimum of 2,952 independent groups per primarily considered family. Repetitions do not replace groups. For a smaller study, document the achievable width in advance. The minimum size does not guarantee a demonstrable cost difference.

`tokenSaving` is one minus the ratio of total tokens per success, including failed attempts. The percentile interval draws with replacement entire groups 5,000 times for Seed 1931. Both sides always use the same draw. If token counts are missing, fewer than two groups exist, or a draw yields no success on one side, the cost interval remains undefined. `null` is not evaluated as zero cost or advantage. `modelMs` and `judgeMs` sum separately recorded times. The dataset contains no separate entries for cache hits.

The quality thresholds from P1 are at most 5 percentage points of quality loss and at least 20% savings. Compare both lower interval bounds against these thresholds. The software does not grant automatic approval and draws no conclusions from synthetic controls.
