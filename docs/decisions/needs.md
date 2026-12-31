# R-04 · Investigate the Last Rule Change

[Roadmap](../../ROADMAP.md#work-plan-after-120) · [Test Plan](research-plan.md#needs-and-alternatives) · [Local Evaluation](../../tools/study/needs.mjs)

**Status R04-1** · Data collection prepared, no interviews evaluated. Needs remain open. The synthetic trial run does not initiate model calls and writes no conversation data.

## Before the Interview

Product and Community define a concrete workflow and exactly one recognizable error sequence per issue code. Keep criteria private before the first interview. Search for approval to contact five volunteers from at least two teams, including satisfied users of the current solution. Do not demonstrate Kern before asking questions.

Explain the use of aggregated data, the possibility of aborting, handling a withdrawal, and the agreed deletion date. No collection without consent. Use only neutral numbers unrelated to names or employers. No recording, confidential rules, files, or quotes. Upon withdrawal, remove the line and recalculate the summary.

## Guide for 15 Minutes

1. **Last Reason** · Which rule was last changed? What should stay the same? What tool did you actually use for that?
2. **Verification** · How could it be recognized which further results were affected? How was an error spotted, who had to redo work? How many minutes did verification and redo take respectively? Were times measured or estimated?
3. **Frequency** · How many rule changes occurred in the last four weeks? In how many did this avoidable effort arise exactly? Ask for a counterexample where the previous path worked well.
4. **Simpler Solution** · What would a setting, an additional test, or a second verification have changed? What would remain open thereby? Read the factual summary for correction aloud.

Formulate new, completely invented examples only if permitted by answers. Keep question formulation, desired result, protected values, and cheapest remedy fixed. Do not assign these examples to specific persons.

## Local Capture

```sh
node tools/study/needs.mjs demo
node --test test/needs.test.mjs
```

For a later actual survey use a private folder outside all Git working copies. `init` creates once an empty sheet with five slots. `check` writes only the summary to the console. Remove unused lines before verification.

```sh
node tools/study/needs.mjs init ../bedarf.json
node tools/study/needs.mjs check ../bedarf.json
```

| Field | Entry |
| --- | --- |
| `kind`, `deleteOn` | `interviews` for approved conversations, `synthetic` for exercises. Delete date as YYYY-MM-DD. Evaluation is locked from 00 UTC on the reference date. Delete the file itself according to agreement. |
| `person`, `team`, `consent` | Positive numbers, each person once, same team number for members of the same team. Only after consent `true`. |
| `tool` | `code`, `config`, `table`, `manual` or `other` |
| `problem` | A main problem. `dependencies` for a missed further output, `boundary` for an incorrect limit value, `state` for an undesirable follow state, `access` for an unexpected service access. `none` if no problem. `other` for divergent causes that cannot be aggregated. |
| `changes`, `occurrences` | Total number of changes and number with this problem within four weeks. For `none` the second number is zero. |
| `reviewMinutes`, `reworkMinutes`, `source` | Total minutes for the last change for review and rework. If fully observed times, use `observed`; otherwise, use `estimated`. |
| `consequence` | `none`, `delay`, `wrong-result`, `lost-state`, `access`, or `other` |
| `alternative` | `tests`, `config`, `review`, `none`, or `other` |

## Evaluation and Decision

- **`incomplete`** · Fewer than five people or only one team. Do not make a selection.
- **`review`** · At least three of five people report the same problem code at least twice within four weeks. The three or more affected individuals belong to at least two teams. Kern checks whether there is indeed the same avoidable effort based on predefined criteria. A reference case proves neither identity nor consent.
- **`pause`** · Complete sample without this agreement. Document working alternatives and pause expansion for this case.
- **`synthetic`** · Training data, independent of the computational result. The report only shows counters and qualifying problem groups. No automatic Kern product decision.

**Reproduced Control** · The demo simulates five people, two teams, a rare observation, and a case without a problem. Three matching cases in two teams reach the threshold computationally. Moving only the third affected person to the first team causes the group to fail, even though the entire sample still covers two teams. Both outputs carry `synthetic`.

**Handover** · Only after technical confirmation derive two artificial workflows for [R-07](research-plan.md#needs-and-alternatives). Describe in each case the cause, current path, error sequence, simple alternative, and return path. Publish only verified aggregates without inferring individuals. Until then, R-04 remains open.
