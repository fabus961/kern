# ADR-002 · Source Program, Registers and Binary Format

**Status** — Implemented in Kern 1. [Decisions](README.md) · [Roadmap](../../ROADMAP.md)

## Initial Question

What parts of a program do authors, models, and execution require respectively? Tests and readable IDs facilitate domain-specific review. A VM can directly use register addresses. The project maintains a readable source and separates it from a derived runtime format.

## Decision

The [runtime](../../src/kern.mjs) checks the graph and translates references into registers and constants. `run` executes this translation in memory. `compile` generates the binary file. `load` validates the file and prepares a reusable instance. Browsers and Node share the core of this execution.

| Component | Source | Binary File | Runtime or Host |
| --- | --- | --- | --- |
| Identifiers and Instructions | Names and References | IDs, Opcodes, and Addresses | Registers calculated per call |
| State | Type, Initial Value, and Next Calculation | Declaration with Start Value and Address | Current Value per Instance |
| API | Name, Expected Type, and Response Path | Same Declaration | Response or Mock, Service Binding, and Permissions |
| Tests | Optionally Embedded | None | Executable Separately on the Source Program |

The CLI checks for existing tests before compilation. For the library function `compile`, the caller must trigger test execution themselves. Reverse translation of a binary file reconstructs the executable program. Preserve the source with tests for future changes.

## Review and Compatibility

The [codec](../../src/codec.mjs) validates envelope, length, data types, and bounds. The loader checks addresses and reconstructs the graph for the same semantic review as source programs. A re-translation must match the loaded instruction structure. The review says nothing about the file's origin. Trusted service configurations remain with the host.

Kern has multiple version axes. `kern: 1` denotes the language. The fifth byte `01` denotes the [binary format](../../BYTECODE.md). `kernState` and `kernSession` concern stored data. The package version number describes a delivered implementation.

The order of opcodes is part of the format. A renumbering can silently change an old program. The [fixed reference vectors](../../test/compatibility.test.mjs) check this in K-02. Changes with different meaning require a documented version decision. Regenerating old example files during a test with the current compiler would exactly cover up these errors.

## Alternatives and Trade-offs

- Excluding JSON avoids a second encoding. Every executing implementation would then have to process the source structure.
- An existing target like WebAssembly offers broader infrastructure. Types, error paths, service binding, and state transitions still need mapping and common tests.
- The own VM gives control over conditionally calculated branches, diagnostics, and budgets. It incurs ongoing effort for compatibility, loaders, and tests. Loading contains significant validation. R-03 should show when reuse offers a measurable advantage.

## Proof

~~~sh
node --test test/compatibility.test.mjs test/codec.test.mjs test/vm.test.mjs test/integration.test.mjs
~~~

The sizes in the [format specification](../../BYTECODE.md) compare executable data without embedded tests. The model context is its own measurement unit. The binary file is intended for execution.
