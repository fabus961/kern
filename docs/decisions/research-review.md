# What does Kern bring to a rule change?

**Research review for Kern 1.2.0** · [Investigated status 6dba7d8](https://github.com/fabus961/kern/tree/6dba7d893ac8fd27017e83664b296cae910c5879) · [Roadmap](../../ROADMAP.md) · [Test plan](ADR-004-evaluation.md)

**Recommendation** · Obtain the local Kern and check next whether humans can detect faulty rule changes faster with it. For teams with rarely changed thresholds, I would today choose a tested configuration in an existing project. A migration solely due to expected AI savings cannot be justified with the available data.

The most plausible use case is the recurring inspection of a small change with far-reaching consequences. For example, when a group uses the same limit for a display and an alarm counter but only wants to change the display. Whoever is responsible for the change must recognize which further results are affected and be able to restore the correct version. The value is created only if this process reduces errors or effort compared to current practice.

## What works today

| Area | Observable Benefit | Cost and Open Question |
| --- | --- | --- |
| [Graph and Language](../users/language.md) | Names, types, and explicit dependencies allow following an output back to the input. | New syntax, migration, reference text in the prompt, and ID maintenance. How much does a pre-existing typed function with tests contribute? |
| [Slices and patches](../../src/kern.mjs) | Each patch identifies the node and its previous expression. A stale expression fails. The preview lists potentially affected outputs and state transitions. | `was` checks the target only. An incorrect change or a concurrent edit elsewhere may still pass. Static dependencies cannot predict the value of a particular run. |
| [Editor](../users/editor.md), Learning page, and CLI | Investigate locally, modify examples, view logs and test results without model access. | Usability checks show reachability. Time to correct decision, false approvals, reuse, and onboarding remain open. |
| [Compiler, Bytecode, and Python](../../BYTECODE.md) | Reusable execution with verifiable format, even in a second runtime. | Two implementations and compatibility tests consume maintenance time. Python receives simulated answers and stores no state. There is no proven need for a third VM. |
| [Host](ADR-003-host.md), Modules, Client, and [Isolation](ADR-007-isolation.md) | Host rights, data transfers, and stored state can be checked separately. | Operations, migration, privacy, and error handling remain integration tasks. The single-session trial does not guarantee public multi-tenant service. |
| [Website](https://kern-artificial.dev/) and [AI Handbook](../ai/README.md) | A reviewple is directly tryable. Language rules are available for follow-up attempts. | "Code that AI understands" is a design goal. Downloads, passed tests, and operation counts measure neither understanding nor saved work. |

The [Load measurement R-03](load-cost.md) yields a calculated amortization after six to seven executions against repeated startup from the source object for three examples in a warm node process. Cold was slightly higher for the bytecode median across all three examples. This is a finding about two execution paths of Kern. A comparison with the team's existing system including ingestion, host, and operation is missing.

## What the 24 Model Experiments Show

[P1](pilot.md) includes eight tasks and a local model `qwen3.5:4b`. For each variant, there was an initial attempt without tools or repair. The references were created in the project. None of the four [new developments](pilot-results.md) succeeded in both languages. In JavaScript, all four answers failed to meet the required output format. In Kern, three were invalid and one was factually incorrect. A format error alone does not allow diagnosis of the ability to understand the rule.

For the **four changes E through H**, this balance results from reassigning the [full programs](pilot-full.json) and [patches](pilot-patches.json) by task. Costs here include all attempts, including failures.

| Answer and Context | Hits | Invalid | Violated protected output / executable | Input + Answer | Tokens per Hit | Total Time |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| JavaScript full | E, F, G | 0 | 1/4 | 339 + 70 = 409 | 136.3 | 1.779 s |
| Kern full | none | 1 | 3/3 | 778 + 147 = 925 | undefined | 3.521 s |
| Kern-Patch, whole graph | none | 4 | uncheckable | 902 + 711 = 1,613 | undefined | 12,137 s |
| Kern-Patch, excerpt given | E, F, H | 1 | 0/3 | 833 + 150 = 983 | 327.7 | 3.663 s |

- **Two common and one unique hit each.** For G, the sum succeeds only in JavaScript. For H, the length with protected second calculation succeeds only in the Kern excerpt. The comparison of 3/4 against 3/4 does not prove equivalence. 0/3 excludes the technically invalid answer.
- **2.4 times as many tokens per hit** with a given excerpt as for full JavaScript. The selection of the correct location was freely given. A JavaScript diff was missing. This ratio precisely describes these two work methods in P1. It is not a price ratio and isolates no language effect.
- **Where the difference arises.** Compared to the patch with the whole graph, the excerpt saves 69 of 902 input tokens, about 7.6%. For the answers, it is 561 tokens. A single attempt at the 512-token limit strongly influences the comparison. The [95%-interval](pilot-patches.md) for the hit difference of +75 percentage points ranges from −60.9 to +100. The direction remains open.
- **The tasks are particularly small.** The [four orders](../../tools/study/tasks.mjs) each change one expression. For E and F, an operator swap suffices. G and H swap closely related list operations. Other naming conventions, shared functions, multiple changes, real search, and state sequences are missing. The subsequent comparison is exploratory.

## A Counterexample to Trust in Green Tests

In the [Upload planner](../../examples/upload.kern.json), above 50 MB, splitting into blocks applies. The input type `num` allows fractions. Replace the threshold 50 with 50.5 in a copy. In the examined state, the preview correctly names both outputs `mode` and `partCount`. All five embedded tests pass and the patch is accepted. At **50.25 MB**, the output switches from six blocks to a direct transfer with one part. This violates the described rule.

**Addendum R-05** · In the current program, the additional test for 50.25 MB detects this shift. The [separate control cases](../../test/upload.test.mjs) also check the next larger representable value after 50 and an incorrect part count. The observation above refers to the linked starting state. For other rules, coverage must be checked individually.

The [test run](../../tools/study/review-p1.mjs) calculates the table of hits and tokens from the published data and then attempts the threshold change in memory. It outputs the actual decision of the respective checkout. This case does not belong to any study.

```sh
node tools/study/review-p1.mjs
node tools/study/report.mjs --patch
```

The preview names the correct location for a review. The test selection decides whether the wrong rule becomes apparent. This is a reason to measure **false approval by humans** and use independent counterexamples. [EvalPlus](https://arxiv.org/abs/2305.01210) shows in another code benchmark how additional tests can change the evaluation. Those effect sizes cannot be transferred to Kern.

## To clarify before a main study

The [S1 run](study.md) separates test sheet, generation, and evaluation. The 28 synthetic controls check the run. The following points come from a review of the current code and local single samples. They concern the planning of future measurements.

| Finding | Risk | Required Counterexample |
| --- | --- | --- |
| [`blindScore` and `controls`](../../tools/study/protocol.mjs) check for success the entire result. As regression, only other named outputs count. | With correct output and `n=1` instead of `n=2`, a change results in `success=false` and `regression=false`. This currently suffices as difference from target for the baseline version. | Extend a difference at the target output. Define which states are allowed to change. Check loss, type change, and an error visible later. |
| The comparison sees `out` and `state`. Simulated services provide data. | Two solutions can deliver the same result but require different accesses. Even a desired solution path like using a function is not recognizable from values alone. | Compare declared rights and logged mock accesses separately. Treat unmeasurable structure specifications as unchecked or remove them from the task. |
| The [evaluation](../../tools/study/analysis.mjs) forms pairs of existing left variants. An isolated dataset only with `js` yields no comparisons. | An incomplete import may be missing without becoming apparent. The regular [run](../../tools/study/cohort.mjs) already iterates over the plan and counts aborted requests with start marker as error. | Check all expected IDs against the plan before every report, including optional excerpts. Test missing left and right lines, entire lost groups, duplicates, and empty data. |
| `sliceApproved` marks a pre-checked selection. S1 sees neither a searching variant nor a JavaScript patch. | A difference can come from help text, context, answer format, or the anticipated search. | Obtain S1 as documented attempt. Version the additional comparisons, budgets, and evaluation rules before the next experiment. |

**Addendum R-06** · The [S2 controls](study-s2.md) check the target change, state sequences, declared API, actual read accesses at simulated services, and plan completeness. S1 remains unchanged. Supplementing the given selection via automatic search remains task of R-09.

A second identifier and a complete test sheet do not replace independent professional calculation. The public cases from P1, S1, and this review remain exercise material. The actual independent reference check is pending.

## Baselines for comparison

| Alternative | Feasible Task | Justification for a Separate Kern |
| --- | --- | --- |
| Configuration or table with ordinary tests, without model | Change a number or a choice of allowed operators. | Even after deducting simple parameter changes, there are often coupled changes that are hard to verify there. |
| Existing JavaScript or TypeScript with tests, search, and small diff | Same change in the existing project with same information, time, and tool permissions. [Aiders Repository Map](https://aider.chat/docs/repomap.html) illustrates context-free navigation even in ordinary code. | The graph helps find affected places more completely and recognize follow-up damages. |
| [CEL](https://cel.dev/overview/cel-overview) for embedded expressions | Pure decision against the same inputs and edge cases. Treat host and state separately. | Explicit common dependencies or follow-up states facilitate an actually used verification. |
| [JSON Patch per RFC 6902](https://www.rfc-editor.org/rfc/rfc6902.html) with `test` and `replace` | Same JSON rule on a copy with precondition changed. Same checks before adoption. | A value-added feature must show estimated consequences and domain-specific review. The precondition alone already exists. |

These comparisons are suggestions. [SWE-agent](https://arxiv.org/abs/2405.15793) provides a reason to check the tool interface as its own influence. Foreign tasks do not imply a ranking for Kern. A claim about scientific novelty would additionally require a systematic search for related works.

## When adoption pays off

Capture one-time hours per team for transfer, references, training, and return trip. Capture alongside monthly maintenance of both formats, integration, runtime operation, and support. Each method belongs to the effort: search, editing, model, human review, discarded attempts, and rework. Compare only with a pre-accepted error margin.

**Monthly Net Benefit** = Changes per Month × (Previous Cost per Correctly Closed Change − Cost with Kern) − Additional Monthly Fixed Costs. Use the same currency and calculate time with an openly stated rate. Divide one-time costs by the positive net benefit for months until amortization. Under these assumptions, there is no amortization if the benefit is zero or negative. Separate unvalued error risks.

**Calculation Example with Invented Numbers** · 12 hours introduction, 1 hour additional maintenance per month, 5 minutes time gain per change and same other costs. With 12 changes per month, there is no time gain. With 36 changes, two hours remain monthly, the effort would be covered after six months. Precisely the frequency and actual time gain are missing today.

**Priority** · First clarify need, verification quality, and the cheapest functioning alternative. Then test the complete flow against a familiar team tool. If only preview and counterexamples help, verify them as standalone tools on existing code. The [Roadmap](../../ROADMAP.md) separates this decision from a general AI statement and product release.
