# Kern changelog

Entries describe the project's source state. Package versions, Git tags, and published releases may differ from one another.

## 1.5.0 · Ledger Vault

2026-12-31 · [npm package](https://www.npmjs.com/package/kern-graph/v/1.5.0)

- [Ledger Vault](https://github.com/fabus961/kern/blob/v1.5.0/docs/users/vault.md) packs encrypted frames and their signed checkpoint into one binary object. Preview bytes, requests, retention minimums and two downloads offline. Set per-object limits and supply your own rates.
- Use `kern ledger vault lock` with an approved plan for conditional S3 COMPLIANCE retention. Reconcile interrupted writes, verify the exact version and recover into a fresh directory. Optional `archive --receipt` checks the remote copy before retiring local details.
- Vault is opt-in. Existing Ledger files, local commands and keys remain compatible. Remote operations require AWS CLI v2 and a separately administered versioned Object Lock bucket. Nothing is provisioned automatically. Keep receipts and keys safe. A rollback cannot cancel a compliance lock. Storage charges may continue after expiry.
- [Disposable storage drill and limits](https://github.com/fabus961/kern/blob/v1.5.0/docs/decisions/ADR-009-vault.md) use synthetic data only.

## 1.4.1 · Ledger security maintenance

2026-12-31 · [npm package](https://www.npmjs.com/package/kern-graph/v/1.4.1)

- Keep Ledger tabs out of plaintext Autosave, require confirmation for ordinary exports and restrict the editor to its built script.
- Check event and range consistency in both readers. Bound compact query pages to 2 MiB. Continue paging with the last sequence. Check file permissions before reading and keep supplied filenames and raw diagnostics out of Ledger CLI errors.
- Use `--expected TIP` to bind export, checkpoint creation and archival to the reviewed revision. For signed handoffs select `verify --exact` with both the checkpoint and trusted public key. The archive command can enforce the same signed coverage before retiring a range.
- The Ledger format remains version 1. Preserve existing archives and keys. Verify the download before acknowledging **File saved**. Review any earlier plaintext workspace backups separately. [Security review and upgrade steps](https://github.com/fabus961/kern/blob/v1.4.1/docs/decisions/ledger-assurance.md) · [Ledger guide](https://github.com/fabus961/kern/blob/v1.4.1/docs/users/ledger.md)

## 1.4.0 · Kern Ledger

2026-12-31 · [npm package](https://www.npmjs.com/package/kern-graph/v/1.4.0)

- Track checked revisions, test results and rejected proposals in an opt-in encrypted local history.
- Use the offline and embedded editor in English or German to filter history, compare revisions, restore by appending an event and export encrypted files. Keep the matching key separately. Export before closing the tab.
- Use `kern ledger` and `kern-graph/ledger` to query bounded summaries, detect stale writes, rotate compressed segments and recover from verified backups. Replay local runs only when a synthetic fixture was explicitly retained.
- Sign checkpoints with Ed25519, verify an encrypted bundle without decrypting it, and advance a replica only from a signed extension. A local chain alone cannot detect rollback. Keep the latest checkpoint and trusted public key separately.
- [Ledger guide](https://github.com/fabus961/kern/blob/v1.4.0/docs/users/ledger.md) · [Storage limits and synthetic evidence](https://github.com/fabus961/kern/blob/v1.4.0/docs/decisions/ADR-008-ledger.md)
- Existing programs, CLI commands, language version 1 and KERN 01 bytecode remain compatible. Recording is disabled by default. Keep the 1.4.0 tools and keys to read history if you roll back to an older runtime.

## 1.3.1 · Fix

2026-12-31 · [npm package](https://www.npmjs.com/package/kern-graph/v/1.3.1)

- Suggest kern ops for unknown operations in installed packages and provide English help and documentation

## 1.3.0 · Installation via npm

2026-12-31 · [npm package](https://www.npmjs.com/package/kern-graph/v/1.3.0)

- Install the CLI and JavaScript runtime with `npm install kern-graph`. The command `npx kern ops round | npx kern test -` verifies three included cases.
- The client with TypeScript declarations, modules, host, and schema have their own import paths. The previous project-internal self-reference `kern-local` is now `kern-graph`. Language version 1, KERN 01 bytecode, and state files remain compatible.
- The package contains no installation scripts and no external runtime dependencies. The editor remains available as a [separate download](https://kern-artificial.dev/#docs).

### Other Project Changes

- [R-04](docs/decisions/needs.md) prepares local needs assessment. Samples use synthetic data.
- R-05 adds 50.25 MB to the upload planner and learning lesson. The [example patch](docs/users/editor.md#change-individual-nodes-with-an-ai) with a boundary shifted to 50.5 MB now fails this test. Older local copies and own programs retain their previous tests.
- [R-06](docs/decisions/study-s2.md) adds a separate, synthetic check for changes. It controls planned attempts and compares actual read simulated services against agreed rights among other things.
- [R-07 to R-13](docs/decisions/research-status.md) document test runs, open prerequisites, and the status prior to a decision. `npm run verify:research` bundles technical checks with optional isolation.

## 1.2.0 · Integrated Editor

Edit values from the [Playground](https://kern-artificial.dev/#playground) directly in the [Editor](https://kern-artificial.dev/editor.html?lang=en). You can open multiple programs, undo changes, and save drafts optionally in the browser. The language reference and examples from guides are also available in the offline file.

The [integration test](tools/browser/site.mjs) covers both languages, local restoration, and competing windows. The Orca test terminates its own helper processes even if normal termination hangs. The [migration](docs/maintainers/README.md#upgrading-to-120) requires no conversion of program, bytecode, or session files.

The [pre-check for S1](docs/decisions/study.md#preflight-without-model-call) detects incorrect input types and already published tasks before measurement. It isolates the planned number of model calls and independent groups separately.

The [private container host](docs/decisions/ADR-007-isolation.md#private-batches-in-a-container) limits parallel stacks. The operator can revoke permissions and check orders based on empty counters.

The [workspace](docs/users/editor.md#restore-a-workspace) can be saved as a file independently of autosave. The test also includes incomplete drafts. Single programs and sessions retain their previous formats.

The editor separates the [focused error message](docs/users/editor.md#native-screen-readers) from the live announcement of the status line. CI checks the number of position announcements in the Orca protocol.

Verify Chromium and Firefox run the [delivered files](docs/maintainers/README.md#offline-editor) for both language sides as well as restoration from the actual download using `npm run verify:site`.

## 1.2.0-beta.4 · Learning page and manual

The [Editor](https://kern-artificial.dev/editor.html?lang=en) opens examples from Playground, learning page, and reference with matching values and tests. The offline file contains the same bilingual interface, six tutorial programs, and all 30 operation examples. Each program tab has its own history. Automatic local backup requires explicit confirmation.

[Migration from 1.1.0](docs/maintainers/README.md#upgrading-to-120) · Programs, sessions, and bytecode remain compatible. The takeover from Playground occurs in the same browser window. Own inputs appear neither in the link nor in a request to an execution service.

## 1.2.0-beta.3 · Continue working in the Editor

Playground and operation reference pass current inputs to the embedded editor. The website offers both patch variants for testing. A new call with the same values opens the running draft.

## 1.2.0-beta.2 · Language reference and navigation

The website now includes the [editor](docs/users/editor.md#language-and-reference) in English and German. Try all 30 operations in the editor.

## 1.2.0-beta.1 · Workspace

The [Editor](docs/users/editor.md#programs-in-workspace) manages multiple programs with individual histories. Fullscreen and local restoration are optional. Program, bytecode, and session formats remain unchanged.

## 1.1.0 · Local execution and offline editor

This version includes CLI, JavaScript runtime, TypeScript client, Python VM, and offline editor. The [Migration guide](docs/maintainers/README.md#upgrading-to-110) describes prerequisites and the return path.

- The [Editor](docs/users/editor.md#save-and-reopen-files) prompts before replacing unsaved values and stores patch drafts separately. Error messages also indicate position in the [language output](docs/users/editor.md#native-screen-readers).
- Both VMs execute [five original programs from 1.0](BYTECODE.md#compatibility-in-11) with results from that time. The KERN 01 file format remains intact.
- Archive verification requires all tests including Python. CI checks type declarations with TypeScript 5.9.3.
- The experimental [Runner](docs/decisions/ADR-007-isolation.md#session-operational-limits) terminates blocked sessions and limits also erroneous requests. There is no provision for a public service.
- The [Study flow](docs/decisions/study.md) verifies separately filled references. Each case runs in a fresh VM. The synthetic test provides no statement about model performance.

## 1.1.0-rc.1 · Release candidate

The candidate targets local users and integrations. The package version changes. The language remains at `kern:1`, bytecode at KERN 01. Existing state files of version 1 remain readable. The optional binding to an instance uses version 2 and creates a new file upon migration. Keep the original file for the return path. The session in the editor remains at `kernSession:1`.

- [Local packages](docs/users/cli.md#link-local-modules) require content proof and successful tests when embedded with `link`. `link(program,modules,imports)` remains as a library function for pre-verified objects.
- The [Python VM](BYTECODE.md#execute-bytecode-in-python) processes all 30 operations without a running Node process. Costs measured for the original numerical variant apply only to this older state.
- [Isolation](docs/decisions/ADR-007-isolation.md) includes task boundaries, interruption, worker teardown, and a verified container profile for a private single session. A public network service is not part of this release.
- [Browser tests](docs/users/editor.md#accessibility-testing) test keyboard input, session takeover, and local use without a network. Native speech output remains to be evaluated separately.
- The [Study workflow S1](docs/decisions/study.md) separates model queries from expert evaluation. The synthetic control run does not replace an independent investigation.

The base installation requires Node version 20 or later and no package installation. Browser tests, isolation, and the Python library have separate prerequisites. [Archive and check steps](docs/maintainers/README.md) document the candidate. This entry describes the then-current lead time.

### Further changes since 1.0.0

- K-16 compares a [numerical Python VM](docs/decisions/numeric-vm.md) with identical KERN-01 vectors. [Load times](docs/decisions/load-cost.md) and [model attempts](docs/decisions/pilot-patches.md) are documented with measurement data.
- K-13 through K-15 supplement the [TypeScript client](docs/roles/integrations/README.md#typescript-client), [function modules](docs/decisions/ADR-006-modules.md), and a separate [isolation attempt](docs/decisions/ADR-007-isolation.md).
- K-09 through K-12 show [error positions](docs/users/troubleshooting.md#source-positions), a [searchable node list](docs/users/editor.md#keyboard-and-text-view), and the [patch preview](docs/users/cli.md#review-and-apply-a-patch). The editor asks for confirmation before applying.
- K-02 through K-04 and K-06 supplement [compatibility checks](test/compatibility.test.mjs), [generated graphs](test/graphs.test.mjs), a [GitHub check](.github/workflows/verify.yml), and the [archive test](docs/maintainers/README.md#verify-the-source-archive).

- K-07 and K-08 supplement the [service preview and optional state binding](docs/users/services.md). The standard format remains version 1.

- K-05 supplements [export hints](docs/users/exports.md), an option for partial programs without tests, and concise patch error messages.

- [`ops NAME`](docs/users/cli.md#try-an-operation) provides a runnable example program with tests for each of the 30 operations. The catalog under `ops` remains unchanged.
- [Manual](docs/users/README.md), [AI documentation](docs/ai/README.md), and [role overview](docs/roles/README.md) offer separate entries for application, model support, and maintenance.
- [Roadmap](ROADMAP.md) and [architectural decisions](docs/decisions/README.md) document open questions, acceptance criteria, and technical assumptions.
- `npm run docs:sync` generates the model guide, machine-readable context, technical reference, and offline editor. `npm run docs:check` verifies results, local references, and documented JSON examples. `npm run verify` additionally runs the tests.
- [MIT License](LICENSE), [contribution guide](CONTRIBUTING.md), [code of conduct](CODE_OF_CONDUCT.md), [project organization](GOVERNANCE.md), [security guide](SECURITY.md), and [support](SUPPORT.md) supplement templates for issues and pull requests.

## 1.0.0 · Functionality Status

The version number corresponds to the [Package Status](package.json). This section describes existing features independent of a release on GitHub or npm.

- Typed JSON programs with named nodes, local functions, lists, tests, and state transitions.
- Compiler, Register VM, validation of loaded binary data, and backtranslation according to [KERN 01](BYTECODE.md).
- Command line for execution, testing, subprograms, and targeted modifications with preconditions.
- Offline editor with data flow, protocol, and simulated API responses. The Node host supports separately exposed HTTP services and local state files.
