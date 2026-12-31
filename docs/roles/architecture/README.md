# Architecture

[All Roles](../README.md) · [Decisions](../../decisions/README.md) · [Binary Format](../../../BYTECODE.md)

You determine where a function belongs and which contracts it touches. The [Core Language](../../../src/kern.mjs) checks programs and executes instructions. The [Codec](../../../src/codec.mjs) serializes values. The [Node-Host](../../../src/host.mjs) manages HTTP and files. The [Browser Build](../../../tools/build.mjs) binds Kern and Codec together.

## Assignment after 1.2.0

**[R-07](../../../ROADMAP.md#work-plan-after-120) · Compare Three Solution Paths**

Describe the current code with tests for the same two workflows, a parameterized configuration, and the Kern graph. For each solution, specify who maintains the source, how changes are reviewed, and how the team switches back.

**Handover** · Hand over a product decision table with domain coverage, maintenance effort, and return path. Use the simpler solution as a benchmark once it covers all required cases. Avoid two permanently manually maintained sources.

[Checklists and Decision Rules](../../decisions/research-plan.md) · [Further Assignments](../README.md#responsibilities-and-handoffs)

## Example Decision for a New Data Source

An application needs measurement values from another service. First check if an existing `api` declaration with type and path suffices. Determine what data the program sees, who grants access to the target, and which errors reach the surface. Compare the proposal with [ADR-003](../../decisions/ADR-003-host.md). Record alternatives, compatibility, and implications for offline operation and tests in the decision protocol.

**Acceptance.** The same program runs with a simulated response in the editor and an authorized service in Node. Outputs and final state match given identical data and initial state. The binary program contains no service configuration.

```sh
node --test test/vm.test.mjs test/integration.test.mjs
npm run demo
```

Clarify new permissions with [Security](../security/README.md) and [Integrations](../integrations/README.md). If display or instruction interpretation changes, update the format specification together with the [Runtime](../runtime/README.md) and describe handling of existing files.

## Current responsibilities

**R-07** · Compare the current solution, configuration and a graph under the same constraints. Give Integrations a decision record with compatibility, rights and rollback. Prefer the simpler solution when sufficient.
