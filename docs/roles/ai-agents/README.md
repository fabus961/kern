# AI agents

[All Roles](../README.md) · [Instructions](../../../AGENTS.md) · [Documentation](../../ai/README.md) · [Template](../../../AI.md)

For a new Kern program, you need the contract for inputs, outputs, and possible state transitions. Formulate independent examples including an edge case. When modifying existing programs, first identify the goal and all outputs that depend on it.

## Assignment after 1.2.0

**[R-09](../../../ROADMAP.md#work-plan-after-120) · Versioned Instructions and Search Logs**

First check the [six exercise variants](../../decisions/rehearsals.md#r-09--rehearse-six-variants) with `node tools/study/arms.mjs prompts`. Create a traceable template for each arm with the same technical task. Use only open exercise cases. For search variants, neither goal ID nor solution pattern may be included. Count help text, search results, wrong choice, and reloads.

**Handover** · Submit research on an artificial example per arm and the complete cost breakdown. No repair on the first attempt and no changes to test cases. Do not take over independent technical review or participation in user testing.

[Checklists and Decision Rules](../../decisions/research-plan.md) · [Further Assignments](../README.md#responsibilities-and-handoffs)

## Example for a Local Change

Formulate the comparison in the [Upload planner](../../../examples/upload.kern.json) without changing its meaning. The excerpt for `mode` contains the node `chunked`. This same node also influences `partCount` in the complete program.

```sh
node cli.mjs slice examples/upload.kern.json mode
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json
```

The [Example Patch](../../../examples/upload.patch.json) replaces `gt` with `lt` with swapped operands. `patch` compares the expected output node, checks the complete program, and runs its embedded tests. The result is on stdout. The source file remains unchanged.

Check mode and part count for 50 and 51 MB respectively. For `STALE`, read the current node again. If new nodes are needed, work on the complete program. Before splitting an excerpt, also check contained test data and API responses.

Describe for [QA](../qa/README.md) the changed node, affected outputs, and remaining uncertainties. When changing language rules or patch format, review with [Language Development](../language/README.md) as well as the model instruction and the task description generated in the [Editor](../../../web/app.js).

## Current responsibilities

**R-09** · Maintain generation and patch instructions. Record selection costs and failed attempts. Give Research sanitized task identifiers and results. An agent cannot certify independent review.
