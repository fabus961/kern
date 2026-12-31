# Quality assurance

[All Roles](../README.md) · [Property Tests](../../../test/properties.test.mjs) · [VM Tests](../../../test/vm.test.mjs)

Make observed behavior reproducible. Isolate the error to a small program, minimal required inputs, and an independently determined expectation. For external data, include the previous state and an anonymized response.

## Assignment after 1.2.0

**[R-05, R-06](../../../ROADMAP.md#work-plan-after-120) · Reference cases and expected failures**

Run `node tools/study/review-p1.mjs`. Obtain the [independent controls](../../../test/upload.test.mjs) for both outputs, even if a model removes all its own tests. Check the difference between `gt` and `ge` at exactly 50 MB, then the incorrect boundary value 50.5 and an equivalent reformulation. Repeat the check on source and bytecode.

**Handoff** · Give Research a table of deliberate faults and expected diagnostics. Catch incorrect state despite an unchanged target, unexpected outputs and unauthorized mock access separately. Stop measurement if any fault passes undetected.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## Example for a Regression Test

For the [Upload planner](../../../examples/upload.kern.json), splitting begins only above 50 MB. Verify that 50 MB is transferred directly and 51 MB results in six parts. In a working copy, change the comparison `gt` to `ge`. The test for 50 MB must detect this change. This example calculates only the plan.

```sh
node cli.mjs test examples/upload.kern.json
node --test test/properties.test.mjs test/vm.test.mjs
npm run verify
```

Verify that cases are actually executed. A test run without cases can also end successfully. For CLI errors, additionally compare exit code and output channel. For a UI change, add a test in the browser, as editor tests do not check layout.

Provide an unclear technical expectation to [Product](../product/README.md) and discrepancies between source and binary program to the [Runtime](../runtime/README.md). If the intended behavior changes, update test data and associated [Guide](../../users/README.md) together.

## Current responsibilities

**R-05, R-06, R-22** · Design regression tests from an independent expectation. Exercise negative cases. Give Maintainers a minimal reproduction, failing and passing results, and remaining gaps.

## L-12 · Ledger regression checks

Run the [Ledger control suite](../../decisions/ledger-assurance.md) and compare at least one signed history from the previous release. Include a segment boundary, a failed operation, restore, a private replay fixture and a normal tab with Autosave enabled. Confirm unchanged state on cancellation. Check both website languages after embedding and compare the editor download with the release artifact.
