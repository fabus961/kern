# ADR-006 · Local Function Modules

**Decision for the Prototype** · The batch planner calculates block numbers using `partCount`. Another program could apply the same function to a single value. An excerpt is bound to the original inputs and outputs. Copied functions may diverge in later patches. For this case, we test an explicit step before compiling.

## Contract

`link(program, modules, imports)` receives already read JSON data. `modules` maps a name to exactly one record with `version` and `fn`. An entry in `imports` names `module`, `version`, and `as`. The version has three decimal components without leading zeros. It must match exactly. A version statement guarantees no origin. Anyone reading external content verifies it before passing it on.

- Module name and alias start with a letter and contain up to 64 ASCII letters, digits, or underscores. Each alias appears once. From alias `blocks` and function `partCount`, we get `blocks_partCount`. All functions are bound. Collisions and names that are too long break the process.
- Modules are closed. Only local computations already allowed for `fn` are permitted. Mutual module imports are excluded. The type checker detects recursive calls within a module. Internal calls from `call`, `map`, `filter`, and `fold` receive the same prefix. Parameters and literals remain unchanged.
- There is no resolution from file paths, package sources, or networks. The main program retains its own rights and contains the qualified calls. The check covers each module first and then the complete program. The result is a new Kern-1 source for `test`, `previewPatch`, and `compile`. Patches only affect this copy.

[Implementation](../../src/modules.mjs) and [Batch Comparison](../../test/modules.test.mjs) are a local attempt. A package registry or a new language field would require its own decision.

## Verified Package Boundary

For the [Command Line](../users/cli.md#link-local-modules), `linkBundle(text)` is the entry point. This format binds the checked content to the release and demands tests. `link` remains compatible with already checked data in memory. If checksums are provided there, they are also controlled. Both paths limit the expanded source before passing it on. The bytecode and source formats remain unchanged.
