# R-03 · Cost of Loading Path

**After six to seven iterations**, the one-time compilation and loading in a warm node process amortized for the three examined examples. This estimate compares medians with re-execution of the already-read source object. A single cold start has a different cost profile.

## Measurement

`node tools/benchmark.mjs` on Apple M4 Pro, arm64, macOS 27.2.1, Darwin 27.2.0, and Node 26.15.0. [Measurement values](load-cost.json) as lower quartile, median, and upper quartile. [Benchmark program](../../tools/benchmark.mjs) with example inputs, compact JSON without tests, and local mock response for monitor. Each run starts from the initial state. The check also compares state and step count.

| Warm, Median in µs | Parse | Check | Compile | Load | Execute Source Object | Execute Loaded | Per Run |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Sync | 3,95 | 3,81 | 17,27 | 7,73 | 4,78 | 0,76 | 7 |
| Batch | 4,51 | 4,64 | 19,11 | 9,36 | 7,08 | 1,69 | 6 |
| Monitor | 7,94 | 6,44 | 31,89 | 15,06 | 10,80 | 1,55 | 6 |

Each with 200 warm-up runs and 25 blocks of 200 calls each. API times include the internally required check already; do not add them again. The threshold is the first integer above `(compile + load) / (source − prepared)`. For existing bytecode compared to one-time JSON parsing, replace `load − parse` with the counter. The point estimate then lies at one run per case. The difference is small and partly within variance. The numbers do not allow a general threshold.

| Cold, nine processes each | JSON / Bytecode in Bytes | JSON in ms (Q1–Q3) | Bytecode in ms (Q1–Q3) | Max. RSS, Median in KiB, JSON / Bytecode |
| --- | ---: | ---: | ---: | ---: |
| Sync | 354 / 149 | 24,82 (24,29–24,86) | 25,93 (25,26–26,74) | 55840 / 55968 |
| Batch | 300 / 111 | 25,08 (24,72–25,62) | 25,22 (24,91–25,98) | 55952 / 55936 |
| Monitor | 629 / 227 | 24,78 (24,55–25,00) | 25,78 (25,73–25,91) | 56032 / 56176 |

The order switches per pair. Cold includes process start, module import, reading via stdin, execution, and return. The OS cache remains active. RSS includes the node runtime time. Network transfer and persistent services are unmeasured.

## Implication for K-16

A process start for a task in the microsecond range dominates the cost. Therefore, for an already running Python host, the concrete question is whether it can execute small KERN-01 programs directly without starting node for each task. Check a narrowly limited second implementation against fixed reference vectors and a already warm node process. For larger programs, persistent services, and general porting, these data are insufficient.
