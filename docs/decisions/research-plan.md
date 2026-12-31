# Study sheets for the next research cycle

[Review of 1.2.0](research-review.md) · [Work plan](../../ROADMAP.md#work-plan-after-120) · [Responsibilities](../roles/README.md#responsibilities-and-handoffs)

**Draft for R-04 to R-13.** No participants, models, costs, or dates are confirmed. The numbers below are proposed limits for planning. Decide and version them before the respective observation. A change after reviewing results makes the affected comparison exploratory.

## Needs and Alternatives

**R-04** · [Guide, input fields, and synthetic trial run](needs.md). Start without presenting Kern. Request the last concrete change of a rule. What triggered it? Who recognized which consequences? How was it checked, what went wrong, what did the correction cost? How often did this happen in the last four weeks? What does an adjustment or normal test do today? Record also a successfully changed instance.

**Sheet per conversation** · Voluntary participation; clarify agreed usage and deletion date beforehand. Record only necessary details outside the repository. No transcript as default. Public reports must contain summarized results and fabricated tasks. Do not copy names, business rules, production data, or verbatim quotes.

| Case code | Activity and current tool | Changes in four weeks | Minutes for review and follow-up | concrete error sequence | simpler remedy | observed or estimated |
| --- | --- | ---: | ---: | --- | --- | --- |
| … | … | … | … | … | … | … |

Recurring means at least twice in four weeks for this selection. At least three out of five people from a combined minimum of two teams must describe the same avoidable effort. This is a selection rule for a small trial. It does not provide an estimate of market size.

**R-07** · The [technical trial](rehearsals.md) compares three variants without a model. Describe per workflow inputs, target change, protected values, allowed side effects, time limit, and return path. Use a simple change and a change with shared dependency. First build the cheapest alternative with existing means. Record per method which tasks it covers, how much setup it requires, and whether independent tests deliver the same results. Mark unsuitable methods with reason. If a tested table suffices, omit a model comparison for this task.

## Human review

**R-08** · The first question is whether people approve a faulty proposal. The second concerns time needed until the correct decision. Testing involves reviewing a prepared proposal. Creating the proposal and introduction costs are added in R-11.

1. Select eight people with practical experience in the task. Record prior experience per method. Provide both interfaces with the same introduction, an exercise, and the same professional target rules. Measure onboarding separately.
2. Create two comparable packages X and Y with four different tasks each. Each contains two correct changes, one boundary error, and one unauthorized side effect. Pre-mark critical consequences, such as an unauthorized service access. Show neither the error distribution nor the target decision to the person.
3. Two people each receive one of the sequences `bisher X → Kern Y`, `Kern Y → bisher X`, `bisher Y → Kern X`, `Kern X → bisher Y`. Let the people decide. Use the same proposals across both representations over the people. Visible tests, help, and time limits are identical. Provide feedback only after both blocks.
4. Start the clock when displaying the task. End upon approval or rejection with a specific reason. After five minutes per task, a missing decision counts as an abort. Moderation only assists with technical disruptions and marks them. Collect data locally without website telemetry.
5. For each person and method, record false approvals divided by all faulty suggestions, false rejections divided by all correct suggestions, and aborts divided by all tasks. Separate out the correct decisions with reasons. Show raw numbers and differences per person. 64 decisions came from eight people and eight tasks.

| Person Code | Package and Position | Method | Case | Expected | Decision and Reason | Seconds | Help or Abort |
| --- | --- | --- | --- | --- | --- | ---: | --- |
| … | … | … | … | … | … | … | … |

**Suggestion for a continuation** · No critical false approval with Kern. In total, no increase in false approvals, false rejections, or aborts. Additionally either at least two avoided false approvals overall or at least 20% shorter typical test time. For the [Time Rating R08-2](rehearsals.md#r-08--simulate-review-sessions), count incorrect, insufficiently reasoned, and missing decisions each with the full limit. At 300 seconds the task ends as an abort. Compare per person the means of both blocks and report the median of relative savings, alongside the actual times. For incomplete blocks or non-calculable ratios, the time question remains open. Show order effects. These boundaries control another test and carry no statement about general superiority.

## Comparison of Tools

**R-06 and R-09** · Build a new protocol version alongside [S1](study.md). The [first S2 checks](study-s2.md) are available. All six variants are implemented as [synthetic trial run](rehearsals.md#r-09--rehearse-six-variants). In the [practice comparison F against B](rehearsals.md#search-costs-and-counterexamples), input from F is greater. The choice of practical environment remains open. Separate the utility of the language from the utility of the tools. Decide on the practical question beforehand F against B. The remaining comparisons serve error hunting.

| Arm | Visible Context and Output | Which Question Is Reachable With That? |
| --- | --- | --- |
| A | Complete JavaScript Function → Complete Function | Comparison Basis for C |
| B | Automatic Search in JavaScript Repository → Small Diff with Old Value Check | Practice Comparison with Existing Tests and Targeted Changes |
| C | Complete Kern Graph → Complete Graph | C against A compares the two languages plus necessary formatting help |
| D | Complete Kern Graph → Patch | D against C varies the requested answer |
| E | Technically Specified Kern Excerpt → Patch | E against D varies the selection and amount of provided context |
| F | Automatic Search in Kern Graph → Patch | F against E measures the cost of selection, F against B the two complete flows |

For E and F, patch format and help text remain identical. For B and F, the same technical instruction applies without node ID, path, or hidden hint about the correct location. Version one local deterministic search each, such as symbol search with dependencies and graph search. Give both the same search budget and the same fallback to more context. A wrong selection counts. No additional model calls for the search. Determine search time, context length, hits of relevant places against an independent list, and the proportion of fully loaded program. A tool comparison permits no causal claim about syntax.

**R-10** · Create a limited trial run with twelve independent task groups, each containing two related tasks. Form three groups for simple changes, shared logic, state sequences, and typed responses. Distribute small and large programs across the groups. Use two pre-named local models from different families. Use groups that are technically solvable in both languages. If a change is fundamentally impossible with the allowed patch format, flag it separately as missing coverage. Set this before each generation. For each model, process every task exactly once per arm, resulting in 12 × 2 × 6 × 2 = 288 requests. No repairs. The simple solution without a model from R-07 obtains the same cases separately. It requires no generation and is compared over time and correctness.

**Example of a maximum budget** · With 8,192 context tokens including a maximum of 1,024 output tokens per call, up to 294,912 output tokens are possible. With 90 seconds per request, this amounts to up to 7.2 hours of pure request time in serial execution. Planning, search, verification, and recovery add overhead. Pre-define total runtime and cost limits additionally. Upon reaching the limit, stop measurement. Incomplete pairs must not appear as complete attempts.

## Hold beforehand

Copy this sheet into your private workspace before each run. Publish a cleaned, dated plan with version identification before evaluation. Record target values separately. Personnel assignments remain private.

- [ ] **Question** · Target audience, current solution, primary task, unit, comparison, expected direction, practically relevant minimum effect, and refuting observation.
- [ ] **Data** · Source of artificial specifications, separation of practice and exam based on template, group keys, new tasks, answer sheet without solutions, independent calculation, deviations, and clarified final version.
- [ ] **Contract** · Intended change, immutable outputs, types, allowed state fields and accesses, order, tolerances, expected initial deviation at the goal, and targeted control errors. Even a correct variant must pass.
- [ ] **Environment** · Commit, protocol version, model names and digests, quantization, tokenizer, prompts with examples, tool states, hardware, parameters, random start, random order per task, time, context, memory, and cost limits.
- [ ] **Evaluation** · All expected test IDs, error classes, handling of timeouts and missing measurements, groups and weights, case count justification, interval methods, exclusions, multiple comparisons, and stopping rules.
- [ ] **Protection and Release** · Private storage, restricted execution, only local mocks, reviewers without variant identification, responsible persons, allowed sharing, deletion deadline, and documented decision before start.

**Scoring** · A first hit satisfies all hidden cases on the complete program including final state and allowed accesses. An unparsable patch is a failure. Report regressions under executable changes with denominator and show all invalid submissions beside it. Count all invalid changes as potential damages for a conservative view. Treat timeouts marked with start time as failed attempts. Missing planned test rows block the report. Record syntax errors, domain errors, search errors, and contract violations separately for each arm.

**Cost** · Sum the measured input and output tokens across all trials per procedure, including help text, tool contents, and failures. Divide by successful tasks. Avoid double-counting tool contents already present in the prompt. If numbers are missing or zero hits occur, the quotient remains undefined. Additionally report latency, model time, check time, and human time. Compare tokens only within the same model. Record paid prices and local operating costs separately.

**Precision** · [S1](study.md#paired-evaluation-and-sample-size) weights each group equally for hit rate. For token costs, it uses sums of all trials per success and subtracts whole groups together. Even across all twelve groups, the conservative half-width of the difference in hit rates would be around 78 percentage points before limiting. Per family, there are only three groups. Therefore, R-10 allows a feasibility check. A ranking would be misleading.

**R-13** · Select a primary comparison, model, and family in advance. For the previous Hoeffding planning with 95% confidence and 5 percentage point half-width, the bound requires 2,952 independent groups per primarily considered family. This is a property of this bound, not a universal minimum sample size. Check beforehand via simulation also the precision of the cost interval, the frequency of undefined results, and the chance of a correct decision at plausible effects. Plan multiple confirming statements with own error control. If no viable sample size is financially feasible, limit the statement to exploratory results. An alternative method requires a justified new definition before new data.

For the previously proposed savings, the lower interval bounds must **together** reach at least -5 percentage points for first hit and +20% for relative token saving per success. The latter is one minus the cost quotient of Kern and comparison. For undefined intervals, the question remains open. Additionally determine with the affected parties an absolute minimum quality and an upper bound for critical errors. Procedures similarly poor do not meet practical needs.

## Decision

**R-11** · The [local computer](rehearsals.md#r-10-and-r-11--capacity-and-operating-cost) contains an explicitly hypothetical sensitivity analysis. Use exclusively a parallel exercise with artificial cases for two weeks. Log, besides the first setup, the next independently completed change, follow-up questions, corrections, and restoration. Calculate the [amortization](research-review.md#when-adoption-pays-off) at half, typical, and double observed frequency. Agree beforehand on the maximum tolerable duration. Record hypothesized savings and observed times separately.

**R-12** · Project responsibility decides based on this order. A technical approval or publication still requires the respective own procedure.

| Observation | Recommendation | What triggers a re-review |
| --- | --- | --- |
| Unclear critical consequence, missing reference, or erroneous evaluation | Stop affected trial or deployment. Document errors and missing proof. | Corrected control case and new independent review |
| No recurring problem or simpler solution suffices | Maintain local status. Do not recommend further migration for this case. | New documented need in multiple teams |
| The review succeeds better, but model advantages remain absent or unclear | Preview and counterexamples on the same existing rule without introducing a new language | Measurable additional benefit compared to the existing editor |
| The model saves tokens, humans take longer, or the introduction is not worthwhile | Report research results with narrow scope. No recommendation for introduction. | Proven change in effort or frequency |
| Need, human review, and net benefits are present; risks are controlled | Test limited reversible use. R-13 only for independent research question and budget. | Independent replication before broader assertion |

| **Copy template for the decision** · Date and commit · R-ID and target audience · Baseline solution · Predefined limit · Actually reviewed cases and groups · Measurements including denominators and uncertainty · Deviations and counterexamples · Follow-up costs · Decision with justification · Responsible party and next review occasion · References to test, handbook, and both website languages |
