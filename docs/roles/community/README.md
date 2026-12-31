# Community

[All Roles](../README.md) · [Code of Conduct](../../../CODE_OF_CONDUCT.md) · [Contribution Guide](../../../CONTRIBUTING.md)

You help others narrow down an observation so that it can be explained or reproduced. Check the [confidential reporting path](../../../SECURITY.md) first for potential security issues. Please ask for a minimal example with fictional data for ordinary questions. A complete session may contain inputs, outputs, and state.

## Assignment after 1.2.0

**[R-04](../../../ROADMAP.md#work-plan-after-120) · Selection and Counterexamples**

After approval for contact, also consider people who are satisfied with a table or function today. Use the same open questions. Ask for voluntary participation, explain usage and deletion date, and do not collect team files.

**Handover** · Hand over the product only the necessary summarized information for selection and counterexamples. Mark a one-sided selection. If consent is missing, recording and use of the information are void.

[Checklists and Decision Rules](../../decisions/research-plan.md) · [Further Assignments](../README.md#responsibilities-and-handoffs)

## Example for a Follow-up Question

"Why does the counter reset to one after every start?" Clarify whether the person uses the editor or CLI and if state is saved between runs. For the CLI, the expected behavior can be demonstrated without a real service.

```sh
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json
npm run demo
```

The first call starts with values fixed in the program. The [Demo](../../../tools/demo.mjs) uses the same temporary state file for two runs. Consequently, `runs` increases from 1 to 2.

For expected functionality, refer to the [Guide](../../users/README.md). In case of deviation, provide version, environment, command, expected value, and cleaned result to [QA](../qa/README.md). Recurring misunderstandings are a reason to add an example for debugging to the [Documentation](../documentation/README.md).

## Current responsibilities

**R-04, R-16** · Recruit only after authorization. Include satisfied users and collect voluntary feedback. Give Product anonymized counts, objections and selection limits. Direct withdrawal requests privately to Operations.
