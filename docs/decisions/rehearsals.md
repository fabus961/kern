# Exercises for the Further Work Plan

[Roadmap](../../ROADMAP.md#work-plan-after-120) · [Test Plan](research-plan.md) · [Requirements](needs.md)

**Boundary** · All tasks and observations here are fictional. There is no conversation data, decisions from test subjects, or new model responses. These public examples do not qualify as hidden tasks. The selection of workflows for actual deployment remains open until R-04.

## R-07 · Comparison without a model

The [three variants](../../tools/study/alternatives.mjs) receive the same synthetic inputs and the same local service simulation. The [target values](../../test/alternatives.test.mjs) are stored separately from the program. The tasks are intentionally delimited from existing example rules.

```sh
node tools/study/compare.mjs
node tools/study/compare.mjs --trace
node --test test/alternatives.test.mjs
```

| Changed Requirement in Exercise | Inputs and Expected Behavior |
| --- | --- |
| A different upload rate sets the limit to 60 MB. In the public upload planner, it remains at 50 MB. | Reject −1 and 0 MB. Directly transfer 50, 50.25, and 60 MB. 60.25 MB results in seven parts; 120 MB results in twelve. No service calls. |
| The display warns already at equality. The counter continues to capture only strict exceedances. | The five means 240, 200, 0 with an empty list, 180 and 200.25 result in three visible warnings and two counted alarms. From seven runs and two alarms become twelve runs and four alarms. Exactly one call of `samples` per step with the threshold 200. |

**Observation** · JavaScript, parameterized configuration, and Kern fulfill both exercise tasks. An abort before saving receives the last state copy in all three variants. The subsequent run reaches the target. The incorrect configuration `count: "ge"` makes the display appear correct but still counts one alarm too many. The local return path affects the state in memory. Already executed service calls are not undone by this.

| Path | Who maintains the rule? | Effort and Return Path |
| --- | --- | --- |
| JavaScript | Development | Change comparison in existing code, test, and reload previous state if needed. |
| Configuration | Subject matter managers with validated settings | For upload, one parameter suffices. For the monitor, the host must already support two separate comparisons. Restore old settings and matching state. |
| Kern | Rule maintenance and host development | Change an expression on upload. Separate the common comparison for display on the monitor. A complete graph is required for the additional nodes. Keep previous source and state copy. |

**R07-2** · The [comparison](../../tools/study/compare.mjs) first checks the current rule with 50 MB and strict warning threshold, then the change, and finally the restored rule with the old initial state. Output should only change for 50.25 and 60 MB and at monitor equality. Before each save, it aborts once and repeats with the last valid state. Per method, this is 36 saved steps and 36 aborts. The output with `--trace` contains every access and next state. Additional accesses, a falsely reloaded version, and the incorrect counter break the comparison. The check does not include restoration of an external service.

**Effort** · The technical budget is five seconds per combination of method and workflow, checked after each step. `prepareMs` measures loading and preparation of the respective rule, including file access and compilation for Kern. `replayMs` contains the entire replay including the check. Values depend on the computer and order. Human setup time `humanSetupMinutes` remains unknown.

**Recommendation** · For both tasks, first use existing, tested settings. If the monitor has only a common threshold, changing the comparison sign once is insufficient. Then check for separate display in the existing code. For the two exercises, model comparison is omitted. Setting up such a host requires effort. The trial does not incur lower costs nor provide better usability. The actual initial solution, setup, maintenance, and team transition must be collected separately later.

## R-08 · Simulate review sessions

The [workflow](../../tools/study/reviews.mjs) generates two exercise packages with four tasks each for eight fictional seats. Per package, two changes are correct: one confuses the tie condition, another modifies the protected counter. The second error type is marked as critical for this exercise. Each proposal is presented four times per method. Task sheets lack expected decision and error class.

```sh
node tools/study/reviews.mjs sheets
node tools/study/reviews.mjs
node --test test/reviews.test.mjs
```

The first command generates worksheets for random start 1931. The second simulates 64 artificial decisions. **Times are fixed.** 100 and 80 seconds test the 20% threshold exactly. The computational result is not an observed time gain. The [tests](../../test/reviews.test.mjs) modify individual decisions, break blocks, and verify handling of missing or invalid times.

`assess(seed, observations)` expects per plan line `choice` with `accept`, `reject`, or `abort`, actual `seconds` up to 300, and two boolean values for moderation help and sufficient justification. Persons, packages, and order come from `schedule(seed)`. An abort, incorrect judgment, or insufficient justification yields 300 seconds for the time score. Upon expiration of 300 seconds, the line counts as an abort. Actual time is listed separately in the report.

`acceptedFaults` refers to all faulty proposals in `faults`. `rejectedCorrect` refers to all correct proposals in `correct`. The denominator for aborts is their sum. The evaluation shows counters per person, order, and method. For time savings, it counts the median of the eight relative differences. A missing observation disables the decision. A critical false approval with Kern disables continuation even with shorter review time.

**Evaluation R08-2** · `position` is the slot within a block, from 1 to 4. The evaluator rejects swapped assignments. `rates` gives proportions from 0 to 1 and mean times in seconds. Each `difference` is Kern minus the current method. A positive `saving` means less time with Kern. Inspect raw counts by participant, then `byOrder`, `byBlock` and `byTask`. Each method covers 32 decisions, including 16 faulty proposals. One false approval out of 16 is 6.25%. One interruption out of 32 is 3.125%. Use `critical` to locate the synthetic participant, task and position of a critical error. No rehearsal result authorizes field work.

### Browser review exercise

Open the [review exercise](https://kern-artificial.dev/review.html) in German or [English](https://kern-artificial.dev/review.html?lang=en), or generate the same file from the desired Git state. The [generator](../../tools/study/review-page.mjs) calculates the preview from the respective comparison expression. JavaScript is limited to two fixed operators. For Kern, the expression runs through the Kern runtime. The download uses an unchanged text file with the save name `Kern-Review.html`. The browser accepts in the page only the script with the checksum attached during generation. The interface shows two pre-calculated tests and three selectable values including tie. It compares two representations of a rule in a shared review interface. It is not a test of two complete development environments.

```sh
node tools/study/review-page.mjs > ../review.html
node tools/browser/review.mjs
node tools/study/reviews.mjs check ../R08-{1,2,3,4,5,6,7,8}.json
```

The [Browser test](../../tools/browser/review.mjs) uses [local browser packages](../users/editor.md#accessibility-testing) and simulates all places including time expiration. The last command for Bash or Zsh assumes eight separate, locally stored exercise files. A missing file, duplicate place number, or incorrect order prevents full evaluation. Only for these samples is the starting value fixed at 1931. For real sessions, fresh tasks, a new hidden allocation, and a dedicated data protection concept would be necessary.

1. Select an exercise place. Both blocks begin with the same introduction and a task without time pressure. Prior experience is indicated in three stages. `training` leads the onboarding time separately per representation.
2. Start the block. Check the input value, reset, output including counter, and test result with the Tab key. Provide received help in case of technical issues. Moderation reveals no solution. Upon expiration, only the current task stops. The next timer waits for display.
On the first native test, Orca read only the status bar role for the result field. A focusable paragraph led to double announcements in the next test. In two separate groups, the second announcement was missing in the test. Output and tests now form a common focus point. Both visible texts provide the accessible name. The output announces changes. The [Orca test](../../tools/browser/orca.mjs) checks in the first task for warning announcement, follow counter, and test result. It recognizes repetitions within the same sentence.

3. Select a reason and decide or abort the task. Reason verification occurs via fixed answer categories. Required decisions remain in the local evaluator. This does not replace professional assessment of a freely formulated reason.
4. After both blocks, you can save the eight observations as JSON. The Tab sends no answers and does not save them permanently. Delete exercise files after the sample. Keep them outside repositories.

The output remains explicitly synthetic. For R-08, the practical selection from R-04 and R-07, eight voluntary persons, task difficulty assessment, and actual observations after the [Moderation plan](research-plan.md#human-review) are missing. This tool does not accept personal data or reason text via the website.

## R-09 · Rehearse six variants

The [Probe R09-2](../../tools/study/arms.mjs) uses two public change tasks and twelve prepared answers. After [Installation of Isolation](study-s2.md#plan-control-before-reporting), everything runs locally. There is no model call. The 288 requests from R-10 are a later planning proposal.

```sh
node tools/study/arms.mjs prompts
node tools/study/arms.mjs
node tools/study/arms.mjs report
node --test test/arms.test.mjs
node tools/study/verify.mjs
```

The first command generates the instructions. The second interrupts the test after five results and resumes it from the test stand in memory. The last command also checks for an abort **after** starting a single trial. In this case, there is no second submission. A missing answer counts as `REQUEST`. A changed intermediate state is rejected. The checksum recognizes accidental changes. The [Process switch](#resume-after-process-termination) checks the separate local run with saved start markers.

| Arm | What actually takes place |
| --- | --- |
| A | The complete JavaScript function replaces the source function. |
| B | A local symbol search selects declarations and dependencies. Only one uniquely existing old line may be replaced; the entire function is executed. |
| C | The complete Kern graph is loaded and executed as a new solution. |
| D | The instruction contains the complete graph; the patch is verified against the original. |
| E | The professionally selected excerpt replaces the graph in the instruction; verification covers the complete program. |
| F | The search determines the excerpt from the task and visible nodes; the return specification is the same as for E. |

The search compares words with parts of symbol names; it receives neither target ID nor reference cases. Per search arm there is one search run, and if no unique selection exists, at most one fallback to the full text occurs. JavaScript is limited to single-line declarations of the exercise format. Kern requires a direct mapping of the selected computation to an output here; this is not general source code analysis.

The test limits input and output each to 4,096 UTF-8 bytes. The report lists search time, used bytes, hits at the relevant location, and fallbacks per attempt. Token counts remain `null`. The [Tests](../../test/arms.test.mjs) also check ambiguous selection and outdated changes. Artificial answers are predetermined independently of the selection. That all twelve expected solutions pass the [S2-Inspector](study-s2.md) verifies technical comparability; it says nothing about whether a model would generate these solutions from the provided context.

### Search Costs and Counterexamples

**Question** · Does the automatically selected Kern change F save context compared to a targeted JavaScript change B while achieving at least equally good solutions? For this technical test, the actual UTF-8 bytes passed to the interface count. More bytes or worse solutions argue against this assumption. The primary comparison is F against B; the order within each task is shuffled with a starting value of 42. The plan binds inputs, formatting aids, selection, order, and exercise answers to a checksum. The old test [R09-1](https://github.com/fabus961/kern/tree/7ed2990/tools/study) remains in the Git history.

| Arm | Source text in context | Total input | Given answer |
| --- | ---: | ---: | ---: |
| A | 313 | 992 | 457 |
| B | 146 | 821 | 172 |
| C | 471 | 1,066 | 479 |
| D | 471 | 1,098 | 153 |
| E | 243 | 870 | 153 |
| F | 243 | 870 | 153 |

All values are sums in bytes over the two public tasks. The source text is already included in the input. Both search paths find both prepared locations on the first attempt. F requires 49 more bytes in the input than B; with fixed answers combined, this totals 1,023 versus 993 bytes. For these two examples, there is thus no savings compared to B. The example names favor word search. The separately stored list of locations to hit comes from the exercise and has no independent approval. There is no measurement of real model costs, quality, or significance.

`report` checks all twelve lines, pairs, group assignments, and answer formats before aggregation. For each variant and family, correct answers, missing answers, invalid formats, target/output/state/declaration/access errors are provided separately. Multiple reasons per error are possible. `runnable` is the denominator for regressions; `potentialHarms` also includes unknown consequences. For the search, hits, wrong selections, reloads, and times are available separately. On fallback, the entire text is counted once. `searchMs` measures selection; `judgeMs` measures isolated evaluation. Token counts, costs, and model/interaction times remain open. The [Checks](../../test/arms.test.mjs) also verify a wrong symbol, equivalent search hits, outdated changes, and the removal of all reference values from the prompt.

### Resume after process termination

The [local protocol](../../tools/study/queue.mjs) is limited to the two public tasks. Use a Git clone with installed [isolation packages](study-s2.md#plan-control-before-reporting) and a new directory on a local filesystem with hard links. The trial run does not start any models.

```sh
node tools/study/queue.mjs init ../probe-r09
node tools/study/queue.mjs pause ../probe-r09 5
node tools/study/queue.mjs run ../probe-r09
node tools/study/queue.mjs report ../probe-r09
node tools/study/queue-verify.mjs
```

- `init` fixes commit, source checksum, node, platform, processor, QuickJS, starting value 42, twelve test parameters, prompt checksums, and limits. Model, model digest, tokenizer, and model parameters are empty. The model budget is null. For isolated execution, 16 MiB guest memory, 800 ms internal deadline, and 2.000 ms for the worker apply. No further trial begins after one hour including pauses.
- `pause` terminates the process after the specified total number of completed trials. `run` checks the saved sequence before resuming. An already finished run remains unchanged. A changed state requires a new directory.
- For the abort test, add `node tools/study/queue.mjs interrupt ../probe-r09 6` after the pause. The sixth start marker remains uncompleted. The next process evaluates it once as a missing response and continues at number seven. In this counterexample, `run` ends with status 1. The report lists eleven passed tests and one failure. The output costs of the affected arm remain unknown.
- The [process check](../../tools/study/queue-verify.mjs) covers two concurrent starts, an alive process ID, changed entries, a missing line, the time limit, and version change. A new line is only visible after exclusive writing. Operation is limited to one machine. Resuming with a reused process ID may be preemptively blocked. Checksums protect against accidental changes. Reliable continuation is not guaranteed for deleted ends, manipulated files, or disk damage.
- The directory contains the technical environment, local process IDs, checksums, and evaluation results. It contains no response texts or reference cases. Publish only verified checksums and remove the local trial run after control. Automatic tests remove their temporary data themselves.

**Before a Real Measurement** · R-04 and R-07 must carry the choice of application case. Search, templates, and budget must be newly defined for the selected environment. An independent review, new tasks, and a separate decision on model operation are missing.

## R-10 and R-11 · Capacity and operating cost

The [calculator](../../tools/study/scenarios.mjs) generates a plan and three cost scenarios without model or service calls. All inputs of the example calculation are assumptions. The [controls](../../test/scenarios.test.mjs) also check the case of higher running costs and missing inputs.

```sh
node tools/study/scenarios.mjs
node tools/study/feasibility.mjs
node --test test/scenarios.test.mjs test/feasibility.test.mjs
```

**R-10** · Twelve independent groups, two tasks per group, six variants, and two models result in 288 planned initial trials. With 1,024 output tokens and 90 seconds per trial, there are a maximum of 294,912 output tokens and 7.2 hours of pure serial request time plus setup and checking. None of these model requests was started. The conservative half-width of the difference across all twelve groups is approximately 78 percentage points before limiting. Additional variants do not increase the number of independent groups.

**Accounting control** · The [synthetic schedule](../../tools/study/feasibility.mjs) shuffles the twelve combinations of two placeholders and six arms within each task using seed 1931. Each of four families contains three groups with two related identifiers per group. Both program sizes occur in every family. The 24 identifiers are placeholders. No generated answers, reference cases or people enter this check.

The fixture injects 58 failures, including 11 timeouts. [Tests](../../test/feasibility.test.mjs) reject replayed, missing, reordered or unstarted slots. The simulator reserves 90 seconds and 8,192 tokens including up to 1,024 output tokens before each slot. Exhaustion leaves a partial schedule that cannot be scored. A started timeout counts as a failure. Costs include failures. A missing count or zero successes leaves cost per success undefined. B and F are compared only within the same model and family. None of the injected rates or costs estimates model performance.

Before any actual run, independently review new tasks, assess coverage and freeze the two models, tokenizers, real time and cost caps, and a separate comparison against the simplest working solution under the [study plan](research-plan.md).

**R-11** · Example setup costs 12 hours at 60 cost units per hour, totaling 720 units. Additional monthly maintenance costs 60 units. Each correctly completed change requires 15 minutes in the example previously, with Kern requiring 10 minutes. The hypothetical difference of five units per change must first offset the monthly fixed costs.

| Assumption | Changes per Month | Monthly Net Effect | Amortization |
| --- | ---: | ---: | ---: |
| Half Frequency | 12 | 0 | None |
| Baseline Value | 24 | 60 | 12 Months |
| Double Frequency | 48 | 180 | 4 Months |

`scenarios` accepts `monthly` as frequency, `hourly` as common hourly rate, `setupHours` and `setupOther` for one-time effort, `extraFixed` for additional monthly costs. `current` and `kern` each contain `minutes` including failures, review, and rework plus `other` for further costs per successful change, such as model operation. All monetary values must be in the same unit. If net effect is non-positive, `months` remains empty. For later field exercises, actual sizes per team must be recorded separately. The example calculation evaluates no error risks and justifies no investment.

## R-11 and R-12 · Paired work and decision rehearsal

After installing the isolation dependencies as described in [Interim findings](research-status.md#repeat-technical-samples), run the local controls.

```sh
node --test test/adoption.test.mjs
node tools/study/decision.mjs
```

The [paired example](../../tools/study/operations.mjs) assigns one completed change to each of ten working days in two fictional weeks. It uses no clock measurements. The current workflow totals 160 minutes including review and ten minutes of corrections. Kern totals 120 minutes including review, four minutes for questions, ten for corrections and six for rollback. Its first unaided repeat takes ten minutes. Missing pairs, unfinished changes or unknown time block the projection. No one has performed a two-week comparison.

For this **separate example**, assume 60 units per hour, 12 hours of setup, 60 extra units of maintenance per month and a 12-month payback limit. The assumed monthly volume is independent of the number of sample rows. The difference is four units per completed change.

| Assumed changes per month | Monthly net units | Months to recover setup | Within 12 months |
| ---: | ---: | ---: | --- |
| 10 | −20 | Never | No |
| 20 | 20 | 36 | No |
| 40 | 100 | 7.2 | Yes |

The [decision rehearsal](../../tools/study/decision.mjs) runs the R-04 cross-team and single-team examples, R-07 alternatives, R-08 review controls, R-09 fixed responses and R-10 accounting. Critical errors stop the example. Existing settings lead to maintenance. Removing eight decisions leaves the review unresolved. A review signal alone points to a preview experiment in the existing tool. Even with assumed model savings, the first two volumes above fail the payment horizon. Only the high-volume example with all other conditions assumed favorable reaches consideration of a reversible trial.

The command accepts no input. It leaves observed need and the owner decision unset and field approval false. The [decision template](research-plan.md#decision) requires evidence and human judgment.

## R-13 · Precision simulation

The [simulation](../../tools/study/precision.mjs) exercises the unchanged [S1 estimator](study.md#paired-evaluation-and-sample-size) before any choice of new tasks or models. Run it locally with Node.js. The full command runs 500 synthetic studies. The [automated check](../../test/precision.test.mjs) uses three replicates per design.

```sh
node tools/study/precision.mjs
node --test test/precision.test.mjs
```

**Design** · One hypothetical model, one family and one paired task per independent group. Even the small example places all twelve groups in one family. R-10 would have only three per family. No model is called. Each design starts the same pseudorandom stream at 314159. In half of the groups on average the two arms share a uniform draw for success. Otherwise they use separate draws. Both arms share task size. JavaScript consumes 800 or 1,200 tokens with equal probability. Kern consumes the stated fraction of that total multiplied by either 0.9 or 1.1 with equal probability. Failed attempts also consume tokens. Under these assumptions the population saving per success is one minus the cost fraction times the ratio of JavaScript to Kern success probabilities.

**Results from 31 December 2026** · Each row contains 100 replicates. The cost column gives Kern tokens per attempt as a percentage of JavaScript tokens. Width is the average full width of defined 95% saving intervals in percentage points. Undefined intervals count against the joint pass rate. Counts for quality and savings use the lower bounds of −5 percentage points and +20% respectively.

| Design | Groups | JS / Kern hit probabilities | Cost | Undefined | Width | Quality passes | Saving passes | Both |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sparse | 12 | 10% / 10% | 70% | 100 | — | 0 | 0 | 0 |
| Small | 12 | 75% / 75% | 70% | 8 | 48.12 | 0 | 34 | 0 |
| No saving | 2,952 | 75% / 75% | 100% | 0 | 4.22 | 50 | 0 | 0 |
| Equal quality | 2,952 | 75% / 75% | 70% | 0 | 2.95 | 50 | 100 | 50 |
| Higher quality | 2,952 | 75% / 78% | 70% | 0 | 2.83 | 100 | 100 | 100 |

The conservative quality half-width at 2,952 groups is almost five points. At equal underlying quality, even a small negative observed difference can miss the threshold. In the equal-quality example, all 100 cost intervals passed and only 50 quality intervals passed. A budget for that many groups alone cannot establish a high probability of a joint pass. With 100 replicates the Monte Carlo standard error of a 50% pass estimate is about five percentage points. A count of 0 or 100 does not establish impossibility or certainty.

These are planning examples under assumed effects. No study population, actual model quality, cost advantage or independent replication follows. Before any main study, justify the distributions and dependence using separate evidence, agree on absolute quality and critical-error limits, plan error control for multiple claims and repeat the simulation with the proposed design and budget. Keep any underpowered comparison exploratory.
