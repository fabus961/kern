# Frontend and website

[All Roles](../README.md) · [Editor Logic](../../../web/app.js) · [HTML Template](../../../web/index.html) · [Styles](../../../web/style.css)

You connect the Editor, Graph, Protocol, and Runtime. Edit sources in `web/`. The [Build](../../../tools/build.mjs) generates a standalone HTML file from these sources, integrating examples and model instructions.

## Assignment after 1.2.0

**[R-08](../../../ROADMAP.md#work-plan-after-120) · Reproduce the review exercise**

Check the [isolated test exercise](../../decisions/rehearsals.md#browser-review-exercise) offline with `node tools/browser/review.mjs` and online with the website URL as an argument. Provide a fixed Editor version with identical tasks for both online and offline environments. Verify that affected outputs, state transitions, test results, and reset functionality are accessible via keyboard and screen reader. Remove hints about hidden errors from the tasks.

**Handoff** · Give Design the revision, sequence of actions and known barriers. Do not collect programs or background usage logs. Mark affected sessions and correct lost input, content mismatches or focus failures before continuing.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## Preview and Execute are Distinct

Check the API Monitor to see when `execute` modifies values in `texts.context`. An automatic preview must not send further counters. A click on **Execute** assumes exactly one state transition upon successful calculation and passed tests.

```sh
npm run build
node --test test/editor.test.mjs
```

Then open [Kern.html](../../../Kern.html) locally. In the Monitor under **Runtime**, verify that `runs` is 0 before the first click and 1 afterwards. Switch between Data Flow and Protocol. The value must remain 1. Test **Initial Values** and control reloading a previously exported session exclusively with sample data.

The [Editor Tests](../../../test/editor.test.mjs) simulate UI elements. Check focus, scrolling, and rendering in the browser with [Design](../design/README.md). If buttons, file formats, or timestamps change, update the [User Guide](../../users/README.md) and extend the sequence in the test.

## Current responsibilities

**R-08, R-17, R-24, R-29** · Maintain editor, website, local exercises and language parity. Give Design and QA reproducible browser steps, widths and revision IDs. Keep exercises local.
