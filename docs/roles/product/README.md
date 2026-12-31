# Product

[All Roles](../README.md) · [Roadmap](../../../ROADMAP.md) · [User Guide](../../users/README.md)

You translate a requirement into an observable result. Describe who needs the function, where, what data is available, and how to recognize the solution. Separate proposed changes from behavior already delivered.

## Assignment after 1.2.0

**[R-04, R-11](../../../ROADMAP.md#work-plan-after-120) · Recurring needs and cost per team**

Request a description of the last actual change before the first demo. Separate frequency, observed minutes, estimated savings, and consequences of an error. Agree on an acceptable error rate and payback period before the trial.

**Handoff** · Give Architecture two synthetic workflows and the current baseline. Show Maintainers the cost at half, typical and double the expected frequency. If no recurring problem emerges, document why work stopped.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## Example of a Requirement

"I want to see an alarm only when the mean exceeds the threshold." Record for the [API Monitor](../../../examples/monitor.kern.json) how ties and missing values are handled. All following cases use a threshold of 200 ms.

| Values in ms | Mean | Alarm | Counter Change |
| --- | ---: | --- | --- |
| 180, 240, 300 | 240 | yes | one run, one alarm |
| 150, 250 | 200 | no | one run |
| empty list | 0 | no | one run |

```sh
node cli.mjs test examples/monitor.kern.json
```

Compare expected fields `out` and `next` in the test cases with the table. A deviating rule, such as an alarm at tie, requires an explicitly described behavior change.

Provide edge cases to [Quality Assurance](../qa/README.md) and visible feedback to [Design](../design/README.md). Once a new rule applies, update the example, guide, and potentially the entry in the Roadmap.

## Current responsibilities

**R-04, R-11, R-14** · Define a recurring problem, a baseline and the adoption threshold. Deliver a use case and cost assumptions to Research and the owner. Stop expansion if the evidence misses the threshold.
