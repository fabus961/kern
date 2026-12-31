# ADR-001 · A Typed Graph as Source Program

**Status** — Implemented in Kern 1. [Decisions](README.md) · [Roadmap](../../ROADMAP.md)

## Problem Statement

How can a tool identify which data an output requires and which location is specifically modifiable? In the [Upload Example](../../examples/upload.kern.json), the decision for multiple blocks depends on the condition in the node `chunked`. The direct variant should still apply exactly at 50 MB.

## Decision

A JSON object describes the graph. Each local ID denotes a value. A `let` entry is a flat operation with typed operands. Local functions have their own names for parameters and nodes. The review also covers unused branches. The VM evaluates only required operands for `if`, `and`, and `or`.

Consequently, a division may exist in an inactive branch. An unknown reference within the same branch is already an error before execution. State transitions connect separate runs. Within a run, cyclic dependencies and recursion are excluded.

## Guarantees of a targeted change

1. `slice` traces possible dependencies of an output, including functions and both alternatives of a branch. The projection assumes relevant tests for the output. Required state fields retain their values. Assertions about other outputs or later runs may be omitted.
2. `patch` addresses an existing node via `id` and optionally `fn`. `was` describes the expected previous operation. `set` provides the new operation. The runtime checks all changes on a copy of the complete program and executes embedded tests.
3. A deviating `was` triggers `STALE`. An independent change in another node may be overlooked by the local comparison. Even a program without tests can pass type checking. Therefore, check the overall status and domain-specific edge cases.

### Reproducible Example

~~~sh
node cli.mjs slice examples/upload.kern.json mode
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json
node --test test/properties.test.mjs test/runtime.test.mjs
~~~

The example patch swaps operands and reverses the comparison direction. It preserves the rule. A change from `gt` to `ge` would produce a different output at the boundary case 50. The example also illustrates why a good requirement specifies a boundary case.

## Balanced Alternatives

| Alternative | Benefit | Cost for this Application Case |
| --- | --- | --- |
| Free JavaScript Source Text | Many libraries, familiar syntax, and broad tools | Dynamic names and side effects complicate deriving a complete dependency list. |
| Nested Expression Trees | Short expressions stand compactly together | Subtrees without their own ID are harder to address stably during restructuring. |
| Named, flat nodes | Check the type, uses and target of a change separately. | Small rules need more names. JSON adds structural characters. |

## Consequences and Re-evaluation

Domain correctness requires independent expectations. A potential context advantage is reviewed in [ADR-004](ADR-004-evaluation.md). If recurring tasks can only be expressed with significant detours due to missing composite types or modules, K-14 should collect such cases and investigate the consequences for testing and slicing.

**Read More** — [Runtime](../../src/kern.mjs), [Schema](../../kern.schema.json), [State Fragments](../../test/vm.test.mjs).
