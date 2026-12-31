# Documentation

[All Roles](../README.md) · [Project Start](../../../README.md) · [Guides](../../users/README.md) · [AI Documentation](../../ai/README.md)

You execute examples and show where a statement can be verified. Assign each change first to the appropriate source. Automatically generated sections are rewritten from their sources on the next run.

| What changes? | Where to check first? | What to follow up? |
| --- | --- | --- |
| CLI option or error code | [CLI](../../../cli.mjs) and [Tests](../../../test/cli.test.mjs) | Help, command example, debugging |
| Language rule | [Language Core](../../../src/kern.mjs) and [Schema](../../../kern.schema.json) | Language reference, [Template of the instruction guide](../../ai/prompt.md), examples |
| Representation of an instruction | [Codec](../../../src/codec.mjs) and [VM Tests](../../../test/vm.test.mjs) | [Binary format](../../../BYTECODE.md), affected decisions |
| Label or keyboard shortcut | [Editor](../../../web/app.js) | Usage path in the manual, notes on exports |

## Assignment after 1.2.0

**[R-12](../../../ROADMAP.md#work-plan-after-120) · Support each public claim with evidence**

For each statement regarding time, cost, or quality, create a line with target audience, baseline solution, model, numerator, denominator, bounds, and source. Separate the observed effect from the next hypothesis. Always specify who selected excerpts when applicable.

**Handoff** · Reconcile the README, interim findings, roadmap, both website languages and `llms.txt`. Give Maintainers verified links and both commit IDs. Remove unsupported generalizations before publication.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## Example for a correction

For a new option for API monitoring, execute the described command in a fresh working copy with test data. Compare output, newly created files, and behavior on subsequent calls. Name prerequisites so the process can be repeated.

```sh
npm run docs:sync
npm run docs:check
npm run verify
```

Then check the changes to the generated files and read the affected section in context. A working link only establishes that its target exists. Ask [QA](../qa/README.md) to verify expected behavior and [Build and infrastructure](../devops/README.md) to check automation.

## Current responsibilities

**R-12, R-24, R-27, R-29** · Maintain public English documentation, generated references and both site languages. Give Maintainers links to evidence, versions and known limitations. Remove unsupported claims.
