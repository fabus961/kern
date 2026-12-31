# Users

[All Roles](../README.md) · [Getting Started](../../users/README.md) · [Local Editor](../../../Kern.html)

You formulate a rule, determine its expected results, and verify whether the program fits your task. Pay special attention to assumptions about external systems. The [NAS Example](../../../examples/sync.kern.json) computes two statements from given values. It does not access any device.

## Assignment after 1.2.0

**[R-04, R-08](../../../ROADMAP.md#work-plan-after-120) · Explain a decision to accept or reject a change**

Describe the product role's current process including a case that ran well without new tools. In the test, check only the provided artificial changes. Decide yourself whether you would adopt the change and state the decisive observation.

**Handoff** · Give Design your decision, reason and missing information for each case. Flag unclear rules and instructions. Do not read the solution key or submit real programs.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## Example for Your Own Review

Select **NAS-Sync** in the editor. Change inputs in the data flow and check both outputs. For all three cases, `jobStarted` and `nasOnline` remain true.

| Internet | PC | Browser | `canContinue` | `canView` |
| --- | --- | --- | --- | --- |
| on | off | closed | true | false |
| on | on | open | true | true |
| off | on | open | false | true |

In the terminal, you can reproduce the first case with the [Input File](../../../examples/sync.input.json).

```sh
node cli.mjs run examples/sync.kern.json examples/sync.input.json --trace
```

Compare `out` with the table. The log shows the actually computed nodes. If your domain rule changes, first add an example with the new expected value.

For deviations, provide the [Community](../community/README.md) with the used version, cleaned inputs, and the expected result. If an assumption from the guide is unclear, tell the [Documentation](../documentation/README.md) the step and your concrete test case.

## Current responsibilities

**R-04, R-08** · Describe the last rule change. Try the baseline and the proposed workflow. Report the observed result, time, blockers and counterexample to Product. Stop if real data would be needed.
