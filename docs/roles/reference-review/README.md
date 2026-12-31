# Independent domain review

[All Roles](../README.md) · [Research Review](../../decisions/research-review.md) · [S1](../../decisions/study.md)

You represent the expectation of technical independence from the program. The role must be assigned to a person other than the author or authors of the task. A second model call or another identifier is insufficient for this purpose.

## Assignment after 1.2.0

**[R-10, R-13](../../../ROADMAP.md#work-plan-after-120) · Calculate expected outcomes independently**

Calculate as a second person all outputs and next states from the task sheet without knowledge of the solutions. Check allowed accesses and note unclear requirements before speaking with the task creator.

**Handoff** · Return the original worksheet privately to Research with only the expected values filled in. Unresolved discrepancies, prior knowledge of the answers or authorship of the tasks disqualify an independent sign-off.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## How to review the sheet

1. Accept only the [empty test sheet](../../decisions/study.md#prepare-independent-verification) for S1. You need neither source code nor model answers, variants, values from the first person, nor access to execution. If any of these is visible, report the case before processing.
2. Read the technical instruction. Calculate boundary values, equality states, empty lists, and the sequence of states yourself. Use paper or a calculation independent of Kern. Start with the given initial state. For each subsequent case, use the previously calculated next state.
3. Enter exactly `out` and `next` in each line. Leave empty states as `{}`. Keep IDs, order, and inputs intact. Record assumptions and required accesses separately in a private review protocol. S1 has no dedicated answer fields for this purpose.
4. Submit the result before comparison and keep the first version privately according to the deletion plan. In case of a deviation, clarify the wording first, document the cause and decision, and recalculate the affected consequences. Changed requirements need a new version and a re-review.

**Submission** · Identifier of the sheet, reviewed families, number of cases, deviations before and after clarification, excluded cases, confirmation of independent calculation, and date. Document any insight into solutions that occurred. Affected cases may not count as blind review. [Research](../research/README.md) will then technically verify completeness. Project responsibility decides on deployment.

## Current responsibilities

**R-10, R-13, R-24** · Calculate expected results blind to proposed solutions. Exclude authors of those tasks. Give Research a private signed-off worksheet, discrepancies and exclusions. Unresolved cases block use.
