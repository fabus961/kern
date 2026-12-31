# R-02 · Crop and Patch in Pilot P1

With the appropriate crop, three out of four changes succeeded. The complete graph failed, neither as a patch nor as a complete Kern response. The three successful patches passed the test of the entire original program, including protected output. This warrants further attempts. The differences are too uncertain to recommend a model choice.

## Same Modification Task, Different Format

[Experiment Plan](pilot.md), Tasks E through H. Innovations from [R-01](pilot-results.md) are excluded here. JS serves as an additional comparison baseline. All time figures include failed attempts. A trial with full patch context reached the limit of 512 output tokens. This explains a large part of the time difference.

| Variant | First Hit Numbers / Lists | Invalid | Regressions / Executable Changes | Tokens in / out | Tokens per Success | Model / Test / Total ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| JS complete | 2/2 and 1/2 | 0 | 1/4 | 339 / 70 | 136,3 | 1658 / 119 / 1779 |
| Kern complete | 0/2 and 0/2 | 1 | 3/3 | 778 / 147 | undefined | 3344 / 174 / 3521 |
| Kern complete → Patch | 0/2 and 0/2 | 4 | undefined | 902 / 711 | undefined | 11972 / 164 / 12137 |
| Kern crop → Patch | 2/2 and 1/2 | 1 | 0/3 | 833 / 150 | 327,7 | 3500 / 160 / 3663 |

Input dropped by 69 tokens across four tasks when switching from full patch context to crop. The larger difference lies in the response. With three successes each, the crop consumed 983 tokens total, exceeding the complete JavaScript variant at 409. A context advantage over JS is thus not demonstrated here.

## Uncertainty

Swapping output formats with full context yields a success rate difference of zero percentage points across both families and combined, conservative 95% interval each −100 to +100. Comparing slice minus full context with the same patch specification shows a difference of +100 points for numbers (−92.1 to +100), +50 for lists (−100 to +100), and +75 combined (−60.9 to +100). The target output was predefined. Search costs and wrong choices are unmeasured. All four tasks have only one instruction to change.

[Patch Measurements](pilot-patches.json) and [Full Programs](pilot-full.json) contain times, token counts, and error classes per trial. `node tools/study/report.mjs --patch` calculates the [Group Values](../../tools/study/report.mjs) and intervals. Columns after Variant and Family represent count, successes, invalid answers, regressions, executable contracts, input tokens, output tokens, tokens per success, and three times in milliseconds.
