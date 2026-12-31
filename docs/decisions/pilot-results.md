# R-01 · Complete Solutions in Pilot P1

In the [predefined trial](pilot.md), the local model solved three out of eight tasks in JavaScript and none in Kern completely. This provides no evidence of an advantage of Kern for complete answers. No statement about other models or representative success rates can be derived from this.

## Initial Attempts

| Family | JavaScript | Kern | Difference Kern minus JS in percentage points | Conservative 95%-Interval |
| --- | ---: | ---: | ---: | ---: |
| Numbers | 2/4 | 0/4 | −50 | −100 to +85.9 |
| Lists | 1/4 | 0/4 | −25 | −100 to +100 |
| Total | 3/8 | 0/8 | −37.5 | −100 to +58.6 |

All new developments failed the contract. The four JS answers provided individual values instead of the agreed result object. Three new Kern programs were technically invalid. One calculated the wrong condition. Among changes, JS violated protected output once out of four executable answers, while Kern did so three times out of three executable answers. Another Kern change was technically invalid. This qualitative review of answer texts occurred after automatic scoring and without blinding.

## Effort

| Format / Family | Tokens in / out | Tokens per Success | Model / Check / Total in ms |
| --- | ---: | ---: | ---: |
| JS Numbers | 284 / 55 | 169.5 | 3294 / 133 / 3429 |
| JS Lists | 295 / 59 | 354 | 1414 / 121 / 1536 |
| JS Total | 579 / 114 | 231 | 4708 / 254 / 4965 |
| Kern Numbers | 662 / 151 | undefined | 3235 / 174 / 3413 |
| Kern Lists | 676 / 154 | undefined | 3368 / 173 / 3543 |
| Kern Total | 1338 / 305 | undefined | 6603 / 347 / 6956 |

Sums of all associated initial attempts including failed attempts. Only the first JS run started cold, with 1799 ms model load time. Subsequent calls ran warm in the same local service. Therefore, runtimes are only descriptive. No request was aborted. Including help text, token counts per trial ranged between 65 and 108 for JS and between 172 and 250 for Kern.

[Single measurements](pilot-full.json) and [evaluation](../../tools/study/report.mjs) using `node tools/study/report.mjs`. The intervals are too broad for the quality threshold of five percentage points. A new trial requires independent references and new tasks. The next pilot should explain the return contract with a professionally separated example in both languages.
