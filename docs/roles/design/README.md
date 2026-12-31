# Design and brand

[All Roles](../README.md) · [Interface](../../../web/index.html) · [Design](../../../web/style.css) · [Frontend](../frontend/README.md)

Ensure that data flow, outputs, error messages, and saved state are distinguishable from the first attempt. Describe a change to a specific workflow and the affected data.

## Assignment after 1.2.0

**[R-08](../../../ROADMAP.md#work-plan-after-120) · Observation Form for False Release**

Try [Allocation and Time Valuation](../../decisions/rehearsals.md#r-08--simulate-review-sessions) with exercise data. Create two equally heavy packages with matching correct and incorrect changes. Distribute the four sequences evenly. Explain both tools of equal length. Avoid hints to the solution and record help or abort status.

**Handover** · Provide the method check with decisions per person and sequence. Distinguish false approval, false rejection, and missing decision. Hand over the frontend the first observed hurdle with a backtraceable artificial case.

[Check Sheets and Decision Rules](../../decisions/research-plan.md) · [Further Assignments](../README.md#responsibilities-and-handoffs)

## Kern in Media and on GitHub

Find common guidelines and vector files in the [Brand Book](https://github.com/fabus961/kern-website/tree/main/docs/brand) and on the [Brand Page](https://kern-artificial.dev/marke/). Edit the banner draft in the Website repository. Then take over the exported file `dist/assets/brand/repository.jpg` unchanged as the [README Banner](../../assets/kern-banner.jpg). The [Demo Graphic](../../assets/kern.svg) contains the data flow from the terminal demo. Check numbers and labels with `npm run demo` if you change the demo.

## Example for an Acceptance on Narrow Screens

Check the API monitor in the built [Editor](../../../Kern.html) at 390 and 1280 pixel window width. Then use the keyboard and enlarge the browser view to 200 percent.

| Action | Observable Goal |
| --- | --- |
| Switch Program | The selection remains readable and focus is visible. |
| **Runtime** open and execute | Preview and assumed value can be distinguished even without color perception. |
| Make JSON incomplete and choose **Execute** | The message names the error area and can be read completely. |
| Correct JSON, open and close dialog **Bytecode** | Actions are accessible via keyboard. Focus returns to the interface. |

Generate a current file after changes to templates with `npm run build`. Record browser, window width, zoom, and affected step. Use only sample data in screenshots.

Hand over deviations with these details to [Frontend](../frontend/README.md). New labels or changed workflows also belong in the [User Manual](../../users/README.md) and in the manual acceptance of the [Quality Assurance](../qa/README.md).

## Current responsibilities

**R-08, R-17** · Show input, decision and effect together. Test the wording and visual hierarchy. Give Frontend annotated cases, localization notes and observed mistakes. Escalate barriers to Accessibility.
