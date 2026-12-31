# Methods and replication

[All Roles](../README.md) · [Research Review](../../decisions/research-review.md) · [S1](../../decisions/study.md)

You verify whether the data collection and analysis support the proposed claim. An independent replication is performed by a person who did not create the original analysis. Document overlaps and potential conflicts of interest.

## Assignment after 1.2.0

**[R-06, R-09, R-10, R-13](../../../ROADMAP.md#work-plan-after-120) · Independent analysis and findings**

Before viewing results, check the comparison, statistical unit, sample size, error margins, interruptions, and total costs. Then calculate from the test rows without calling the original analysis function itself.

Use the [precision rehearsal](../../decisions/rehearsals.md#r-13--precision-simulation) to identify assumptions to challenge. Verify interval widths, undefined estimates and joint passes independently before accepting a proposed sample size.

**Handoff** · Give Research and Maintainers a list of discrepancies and a conclusion limited to the evidence. Withhold confirmation for incomplete pairs, costs that cannot be estimated or a primary comparison selected after examining results.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## Pre-Collection Review

- Demand the completed [Pre-definition](../../decisions/research-plan.md#hold-beforehand). Separate utility for the person, solution quality, and token costs. Determine the event leading to interruption.
- Verify group, model, variant, and repetition for every planned task. In draft R-10, there are 288 requests and twelve independent task groups. Check if variants of a template truly remain in the same group. For R-08, multiple decisions come from the same person.
- Calculate on artificial data for a missing left and right variant, a duplicate, a group without successes, a missing cost value, and groups of different sizes. The report must detect errors and leave unknown costs open.

## Replication

Independently check the assignment of all test IDs at a private, frozen state. For each model and family in the first step, count common hits, one-sided hits, and common misses. Calculate the difference of success rates within each group and then the mean across groups. Check costs including failed attempts and draw the same whole groups for both sides. Also calculate interval bounds and the resulting decision. Document numerical tolerances before comparison.

**Public Trial** · From [P1 complete](../../decisions/pilot-full.json) and [P1 Patches](../../decisions/pilot-patches.json), two common hits, one hit per side alone, and no common miss must follow for JavaScript and Kern with excerpt under four changes. The token sums are 409 and 983. Compare only after that with `node tools/study/review-p1.mjs`. This trial does not prove independent references nor a new collection.

**Submission** · Version of data and own calculation, deviation per metric, cause or open question, decision with defensible statement, and review reason. A recalculation of the same data and a repetition with new tasks are separate proofs.

## Current responsibilities

**R-01, R-02, R-06, R-09, R-10, R-13, R-14, R-18, R-20** · Verify randomization, missing attempts and precision. Reproduce analysis independently. Give the owner a discrepancy report and an appropriately bounded conclusion. A primary analyst cannot certify replication.
