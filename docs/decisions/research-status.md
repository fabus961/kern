# Interim findings on practical value

**R-12 · Decision Draft** · [Technical Status 32e5b96](https://github.com/fabus961/kern/tree/32e5b96e752a0f420e7b9bfbf3cc1d348da1bb1a) · [Roadmap](../../ROADMAP.md#work-plan-after-120) · [Test Plan](research-plan.md#decision)

**Supplement R-07 to R-09** · [Framework and Repetition Path](rehearsals.md). The two artificial workflows require separate configurations. Testing runs both offline and online. The [Process Test](rehearsals.md#resume-after-process-termination) counts an interrupted attempt as a failure and prevents a second start. The technical status above refers to the original interim report.

**Recommendation** · Continue maintaining the local version and offer testing of rule changes against concrete examples. A migration justified by expected AI savings cannot yet be substantiated. There is no decision on implementation, model budget, or release of a new version.

The [Research Area Plan](research-service.md) describes which data applies to which question. The [Preview](https://kern-artificial.dev/forschung/) processes the examples in the table. In the separate local test, intentionally approving all 64 previews resulted in eight critical false approvals with Kern. This confirms the negative control case. Data collection is closed.

## What we observed

| Subject | Observation | Limitation |
| --- | --- | --- |
| [P1](research-review.md#what-the-24-model-experiments-show) | With four changes, the same model solved three tasks each. JavaScript required 409 tokens, while Kern with a predefined excerpt required 983. | Four tasks, different hits, no search costs. The comparison does not justify a general advantage. |
| [R-05](../../test/upload.test.mjs) | 50.25 MB results in six parts. The threshold of 50.5 fails against the embedded test. Both the second output and equivalent changes are checked. | Protection applies to the tested rule. Old copies retain the original five cases. |
| [R-06](study-s2.md) | Seven correct control submissions pass two tasks. Targeted errors in states, service access, and pairing detection are caught. | Synthetic testing, no new model responses, and no real services. |
| [R-07 to R-09](rehearsals.md) | Three implementations satisfy two sample tasks including abort and rollback. Existing settings suffice here. The [review exercise](rehearsals.md#browser-review-exercise) separates practice from timed work. We scored 64 simulated decisions and twelve fixed responses in six variants locally. | [Variant F](rehearsals.md#search-costs-and-counterexamples) required 870 input bytes compared with 821 for B. These are synthetic inputs. We observed neither people nor model behavior. Search was tailored to the exercise formats. |
| [R-10 and R-11](rehearsals.md#r-10-and-r-11--capacity-and-operating-cost) | The 288-slot accounting control caught incomplete schedules. In the [paired cost example](rehearsals.md#r-11-and-r-12--paired-work-and-decision-rehearsal), 20 changes per month would require 36 months to recover setup, beyond the assumed 12-month limit. | Amounts and frequencies are assumptions. There is no field measurement. |

## What Would Change the Next Decision

1. **Teams with Adjustable Rules** · First clarify what a tested configuration already covers. For [R-04](needs.md), all five conversations are missing. Fewer than three matching observations across at least two teams in a complete survey argue for a pause in this application scenario. Missing data alone says nothing about demand.
2. **People reviewing changes** · Only compare the real baseline against Kern when there is recurring need. Eight people should test both procedures under comparable conditions; until then, the impact on false positives, onboarding, and rework remains open. If only the preview helps, a separate trial in the existing tool may be worthwhile.
3. **Research and Operations** · The predefined answers must not replace results from a generative AI. For R-10, there is a lack of independent reference testing, fresh tasks, and a budget decision. The two-week operational exercise in R-11 follows only after a positive signal from R-08.
4. **Project owner** · After observations or upon justified termination, apply the [Decision Rules](research-plan.md#decision) and document the decision along with counterarguments. A second person must independently calculate the references. Replication is performed by one person who did not create the original evaluation.

## R-13 · Prerequisites of the Main Study

No main study has been started. The next verifiable step is the independent assessment of a new task family following a justified R-12 decision. Check beforehand the additional benefit compared to the simplest alternative, absolute minimum quality, allowable critical errors, achievable precision, and available budget. Document the primary comparison and grouping before insight into results.

The [conservative planning](study.md#paired-evaluation-and-sample-size) would require 2,952 independent groups per primarily considered family for five percentage points half-width. The twelve proposed groups of the feasibility check are insufficient for this. The [synthetic precision exercise](rehearsals.md#r-13--precision-simulation) tested five assumptions. At equal 75% hit probabilities and 30% lower assumed token use, only 50 of 100 replicates at 2,952 groups met both thresholds. At twelve groups none did. These simulated frequencies cannot establish a real model effect. Without a viable sample size, any later measurement remains exploratory.

## Repeat Technical Samples

```sh
npm ci --prefix tools/isolation --ignore-scripts --no-audit --no-fund
npm run verify:research
node tools/study/decision.mjs
```

Installation requires network access. Testing subsequently uses only public synthetic cases and local mocks. It does not conduct surveys, call models, or send anything to the website. [Data Sheet](needs.md), [S2](study-s2.md), and [Exercises](rehearsals.md) describe the individual commands.
