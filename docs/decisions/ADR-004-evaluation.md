# ADR-004 · Blind comparison for AI-assisted program changes

**Status** — The [technical pilot](pilot.md) contains measurements for [full programs](pilot-results.md) and [excerpts](pilot-patches.md). The independent main study remains open. [Decisions](README.md) · [Roadmap](../../ROADMAP.md)

## The statement to be tested

Kern is intended to help an AI generate correct programs and modify existing rules with little context. Three questions must be answered separately.

1. **Correctness** — How often does the first attempt satisfy all hidden requirements?
2. **Change safety** — How often does a requested change unintentionally alter other outputs, API requirements, or later states?
3. **Effort** — How many tokens, tool calls, and how much time does a correctly completed task, including failed attempts, cost?

A smaller binary program answers none of these questions. The [latency rule](../../test/generation.test.mjs) proves that a single generated program passes its reference cases. Your 1,024 datasets are not 1,024 independent generations.

## Which comparisons are fair

| Comparison | Constant conditions | Changed condition |
| --- | --- | --- |
| R-01 · New development | Same specification, input and output data, visible examples, model version, tool rights, and time budget | Executable Kern JSON or a JavaScript function with the same data contract |
| R-01 · Change existing rule | Semantically equivalent output programs, unchanged reference cases, identical change instruction, and return format | Language of the complete solution |
| R-02 · Context selection | Identical Kern program, same task, same patch contract | Full graph or the relevant excerpt with the same semantic requirements |
| R-02 · Change format | Complete Kern program and identical task | Return of the full program or a targeted patch |

For R-02, the excerpt must contain the required information. If the selection itself is to be evaluated, the model does not receive the output goal in advance. Then search, any wrong choice, and reloading count toward effort. An excerpt correctly selected in advance measures only the subsequent processing.

An additional variant with a realistic JavaScript development environment can show whether an advantage also holds against existing tools. Measurement results for language alone and the entire toolchain are listed separately.

## Procedure before the first evaluation run

1. **Separate tasks.** [Product](../roles/product/README.md) and [QA](../roles/qa/README.md) create new tasks for thresholds, lists, frequently used functions, state sequences, and typed answers. Public repository examples are practice cases. Variations of the same template remain assigned to the same task group.
2. **Freeze reference.** An independent person implements expected results and hidden tests without the Kern runtime. Each task names edge cases, allowed side effects, and optionally numerical tolerance. Control errors such as `>` versus `>=`, a swapped accumulator, or a lost sequence state must be detected by the tests.
3. **Write protocol.** Document the model and exact version, prompts, tokenizer, temperature, random control where available, budget, tools, main metric, and evaluation rules. Plan the number of independent tasks based on desired precision and a separate pilot. Pre-determine which error rate and which effort savings would be practically relevant.
4. **Prepare paired runs.** Every task appears in every condition. The order is randomly distributed per task. Each generation starts with an empty history without access to other solutions, hidden tests, or their results. Assistance is versioned. Tokens for an additionally required language reference count towards costs.

## Execution and Blinding

The generating AI inevitably knows the required language. Reference cases are blinded against the AI, and results are blinded against people evaluating technical success. A neutral run ID replaces the variant name in their view. If manual code inspection reveals the language, it is marked as a separate qualitative check.

- The first submitted solution is stored unchanged before every repair attempt. Unreadable output, time limit exceeded, and an erroneous patch count as the first attempt according to pre-defined rules.
- Verification occurs on a fresh copy of the complete program. The verifier's tests are write-protected. A model must not alter the evaluation via provided or removed tests. Later runs also count for states. External services are simulated with the same synthetic answers and an invocation log.
- Execute generated code only in an isolated environment without access credentials, network, or external files, with limited compute time and memory. Until this environment is ready, the team may check tasks and references. No foreign code should be started in the normal project process.
- A second pass with repairs is separately analyzable. Both variants receive equal feedback from public tests and the same limits. Hidden test outputs remain confidential until completion.

## Evaluation

| Metric | Calculation and Typical Misinterpretation |
| --- | --- |
| First Hit | Fully successful first solutions divided by all evaluated first attempts. A syntactically valid solution can be technically incorrect. |
| Regressions | Proportion of changed tasks with at least one violation of the unchanged contract. Regressions also count even if a new requirement is met. Technically unexecutable solutions are listed separately and counted as failures in First Hit. |
| Token Requirement | Capture input, response, and tool contents after the actual counting method of the target model. Do not double-count contained tool tokens. Mark missing measurements as unknown. List cache hits and additionally billed token types separately. |
| Effort per Success | Divide total measured tokens of all attempts including repairs and failures by the number of solved tasks. If there are zero successes, the quotient remains undefined. Additionally show the distribution per attempt. |
| Runtime | Specify time from start to evaluation, model time, and local check time separately. List warm and cold runs and interruptions. |
| File Size | Compare UTF-8 bytes and binary size only for identical functional scope. Include or exclude tests on both sides. These numbers are not token measurements. |

Log at least task ID, group, variant, pass, model version, prompt version, tool budget, counted tokens, duration, error class, success, and regression. Remove personally identifiable or secret data before archiving and publication.

Report absolute counters and paired differences per task family with uncertainty intervals. For repeated generations of the same task, the evaluation must account for this dependency, for example by drawing entire task groups together for a bootstrap interval. Otherwise, a single template with many random values may falsely suggest precision.

A cost advantage is only verifiable if the predefined quality threshold is met and the agreed savings are observed with sufficient precision. With unclear results, hypotheses remain open. Document also disadvantages, excluded cases, and deviations from the experimental plan. After publication of the hidden cases, a new blind comparison requires a fresh task set.

## Why this evaluation?

A simple length measurement would be easily reproducible. However, it leaves the largest cost factor of an incorrect solution, its correction. A mere comparison of the provided tests would also be inexpensive. Models and self-designed tests may share the same thinking error. The proposed experiment costs more but allows separate assessment of representation, tool support, and actual reliability.
