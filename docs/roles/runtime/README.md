# Runtime and VM

[All Roles](../README.md) · [KERN 01](../../../BYTECODE.md) · [Language Development](../language/README.md)

You oversee the translation to registers, the verification of loaded binary data, and execution. In [kern.mjs](../../../src/kern.mjs), run `lower`, `verifyImage`, and `machine` through these steps. The [Codec](../../../src/codec.mjs) processes the binary representation. Define the expected impact on evaluation order and resource consumption when making changes.

## Assignment after 1.2.0

**[R-05, R-11](../../../ROADMAP.md#work-plan-after-120) · Runtime comparison for the same task**

Check outputs and final states of the boundary case via source and loaded program. Then measure cold start, loading, repeated execution, and host time separately using the same hardware and input sequence as the existing solution.

**Handoff** · Report medians, spread, run counts and setup costs to Product. Resolve disagreements with QA before measuring performance. The six or seven runs in R-03 concerned specific inputs and do not predict the break-even point for a different workload.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## Example of an Optimization

A node is read by two outputs. Compare outputs, step counts, and logs before and after the change. A shared node should be computed only once per call. A second execution with different inputs must provide fresh values.

```sh
node --test test/runtime.test.mjs test/vm.test.mjs test/codec.test.mjs
node --test test/integration.test.mjs
```

The [Integration Tests](../../../test/integration.test.mjs) verify, among other things, that decompiling and recompiling in the monitor yields identical bytes. Add a fixed binary example and an erroneous input case when introducing a new representation. Also compare the final state of source and bytecode.

For new opcodes or changed boundaries, update the format description and clarify compatibility with [Architecture](../architecture/README.md). After changes to Kern or Codec, the [Editor](../frontend/README.md) requires a new build.

## Current responsibilities

**R-03, R-05, R-11** · Check source and bytecode equivalence, load costs and state transitions. Give QA reference vectors and Product the measured costs. Stop on compatibility drift.
