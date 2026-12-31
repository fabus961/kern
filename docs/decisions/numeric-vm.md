# K-16 · Second VM for Python

**Current Status** · [Python Runtime](../../src/kern_vm.py) for all 30 operations and six types. The [User Manual](../../BYTECODE.md#execute-bytecode-in-python) describes inputs, state, mocks, and errors. The new implementation handles 495 execution comparisons and 365 load decisions in the [Test Run](../../test/python.test.mjs). Embedded tests are still verified by the compiler. The following sections document the original partial test and its costs at the time.

## Historical Partial Test

**Question** · At [R-03](load-cost.md), starting a Node with a program cost approximately 25 ms. An existing Python process can directly read the two [fixed KERN-01 vectors](../../tools/vectors.mjs) and execute without a second process. The test verifies this tight portability question.

## Scope

The contemporary Python prototype used only the standard library, implemented its own decoder, address check, and demand-driven register evaluation. It supports numerical operations 0 to 10, direct function calls from the main program, numerical inputs, states, and mock paths. Register order must follow dependencies. Lists and text in binary format can only be short structure descriptions here. The image is limited to 64 KiB.

The prototype is restricted to known test data. Notably missing are complete canonical validation, general graph ordering, nested function calls, further types, remaining operations, host services, precise error paths, and resource accounting. JSON normalizes the sign of zero. The comparison does not check for bitwise equality for this purpose.

## Comparison

`node --test test/compatibility.test.mjs test/numeric.test.mjs` with Python 3 on the search path. The [76 comparison cases](../../test/numeric.test.mjs) agree in JSON output, next state, steps, or error code. This includes the fixed vectors, two consecutive states, all rounding vector truncations, the three damaged ledger images, missing mock values, rounding at half-values, division by zero, and overflow. If Python is missing, the additional test is reported as skipped.

`node tools/numeric-benchmark.mjs` in the project folder. Apple M4 Pro, macOS 27.2.1, Python 3.14.1, Node 26.15.0. Median over nine blocks with 1,000 calls each in Python and 10,000 in Node. The [Measurement Path](../../tools/numeric-benchmark.mjs) compares answers before timing.

| Vector | Load Python, µs | Run Python, µs | Run Node, µs |
| --- | ---: | ---: | ---: |
| round | 7,10 | 2,08 | 0,49 |
| ledger | 18,13 | 3,68 | 0,89 |

A fresh Python process for the pair needed a median of 18.47 ms including transport. JSON with hex representation and inputs required 281 bytes, while the compact response required 70 bytes. Serializing and re-reading orders in Node alone took 0.74 µs per pair. The time of OS pipes was not measured separately. Comparing with R-03 uses different programs and allows no direct comparison of cold-start speeds.

## Decision

For an already running Python host, the process limit is eliminated. In the warm comparison, Node was faster. A second productive VM would require independent maintenance of decoder, validation, semantics, and limits for each version. Therefore, Python remains an independent testing tool here. Replacing the Kern VM is not justified by the results.

## Follow-up measurement with the complete runtime

On the same hardware and vectors, median load times for the extended reader were 12.27 and 31.04 µs. Warm Python runs took 2.82 and 6.52 µs, compared with 0.50 and 0.95 µs in Node. Cold start including transport took 25.90 ms for both tasks. Python can run the program in an existing process. The [benchmark](../../tools/numeric-benchmark.mjs) and [test adapter](../../tools/numeric_vm.py) now use the library. See `2334105` for the earlier measurements.
