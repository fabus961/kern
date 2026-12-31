# ADR-005 · Verifiable Documentation and Traceable Approval

**Status** — Maintenance concept for K-04 and K-06. Local commands are listed in [package.json](../../package.json). Claims regarding executed CI runs or releases require separate proof.

[Decisions](README.md) · [Roadmap](../../ROADMAP.md) · [Roles](../roles/README.md)

## Initial Question

How do we maintain consistency across the language reference, AI instruction, manual, and embedded offline editor when changes occur? A new operation might affect the runtime catalog, the format of allowed JSON data, opcode compatibility, and user explanations.

## Decision

Machine-derived specifications are generated from their sources and verified locally. The rationale and selection of examples require editorial review. Deviations should be visible via a named path and a reproducible command.

The [Generator](../../tools/docs.mjs) uses the runtime catalog, CLI help, example files, and the [editorial template](../ai/prompt.md). It writes [AI instruction](../../AI.md), [machine-readable context](../ai/context.json), [technical reference](../ai/reference.md), and [offline editor](../../Kern.html). The verification function compares expected content in memory with stored files. The [overall check](../../tools/verify.mjs) supplements automated tests.

| When changing | Authoritative starting point for review | Additional items to check in review |
| --- | --- | --- |
| Types, operations, and limits | [Runtime](../../src/kern.mjs) and `node cli.mjs ops` | [Schema](../../kern.schema.json), [AI documentation](../ai/README.md), error cases, and domain-specific examples |
| File format and VM | [Codec](../../src/codec.mjs), [Binary format](../../BYTECODE.md), and reference vectors | Unchanged meaning of legacy programs, limits, and handling of unknown versions |
| CLI and Host | [Commands](../../cli.mjs), [Adapters](../../src/host.mjs), and integration tests | Exit codes, data passing, example invocations, and troubleshooting paths |
| Interface | [HTML template](../../web/index.html), [editor logic](../../web/app.js), and [Build](../../tools/build.mjs) | Labeling, keyboard access, text alternatives, mobile display, and [User guide](../users/README.md) |
| Examples | [Monitor](../../examples/monitor.kern.json) and independent expected results | Complete inputs, API mocks, state transitions, and exclusion of private data |

## Local Workflow

1. Change the domain source and add a test showing the desired difference. Note the reference to a roadmap ID or decision in the commit if it aids understanding.
2. Generate derived files using `npm run docs:sync`. Read differences in references, instructions, and offline files. Changes made directly in the built HTML file may be lost on the next build.
3. Run `npm run docs:check` for targeted documentation review or `npm run verify` for documentation review and tests. For host changes, `npm run demo` supplements the path via a real local service. Tests with simplified DOM require visual and usability checks when the interface changes.
4. Resolve differences. A reviewer may detect that two files diverge. Whether a new language rule is sensible or an example promises the correct result depends on domain review.

### Example of a controlled deviation

Change a generated input to an operation in a disposable working copy. The test variant should name the deviating file and fail. Verify that it leaves the edited content unchanged. Resynchronize in this copy and repeat the check. The same procedure serves as a negative test for invalid references and examples in K-04.

## CI, Contributions, and Publication

- A possible GitHub Actions run executes the same commands as the local check. External contributors do not need production secrets or write permissions there. If a tool offers a correction, the difference remains visible and requires review. A workflow file alone does not prove activation nor a successful run.
- The source tree contains the [MIT License](../../LICENSE). Check the origin of additional material in contributions and use only approved test data for reproductions. For sensitive reports, follow the confidential path designated in the project.
- Record for a release commit, versions, tested platforms, exact commands, and known limitations. Verify generated files against this record. Document when formats change how old programs or states are carried over and whether a return is possible.
- Browser export, repository sharing, release archive, and package publication are separate processes. The package status `private: true` must be checked separately for a planned publication. Successful tests do not trigger a publication on their own.

## Alternatives and Consequences

A fully manual reference is flexible but drifts slightly from the code at boundaries. A fully generated guide can repeat the same technical assumption as the code. The division combines repeatable technical checks with editorial judgment. It requires maintained generators and a clear indication of which files are overwritten during synchronization.

If additional runtimes, packages, or language versions arise, the project should decide again whether a single catalog suffices or if each version needs its own documentation records.
