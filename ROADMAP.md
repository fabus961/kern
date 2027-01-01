# Kern roadmap

[Project](README.md) · [Contributing](CONTRIBUTING.md) · [User guide](docs/users/README.md) · [AI guide](docs/ai/README.md) · [Roles](docs/roles/README.md) · [Decisions](docs/decisions/README.md)

**Current recommendation.** Maintain the local tools. Test whether a team has a recurring rule change that would benefit from a graph, a focused review tool or a simpler configuration. The [research review](docs/decisions/research-review.md) records the pilot cost, a missed boundary defect and alternatives. We have no evidence of a general time, quality or token advantage. The next decision depends on R-04.

## L-19 · Standalone Ledger package

Install [kern-ledger](https://www.npmjs.com/package/kern-ledger) for a dedicated CLI, storage and Vault API. Kern preserves its own commands and public subpath imports. The two distributions have separate release checks and share the Ledger v1 format.

## L-18 · Ledger source ownership

[Ledger](https://github.com/fabus961/kern-ledger) owns the history engine, Node adapter, command implementations, Vault, regression tests and operating manuals. Kern [imports a reviewed commit](docs/maintainers/README.md#l-18--import-a-ledger-revision) for the existing distribution. Browser UI, host integration and the published package remain here.

## Ledger Vault · 1.5.0

[L-13 through L-17](docs/decisions/ADR-009-vault.md) define optional immutable, version-specific retention with local cost review and recovery. No provider or retention period is selected for users.

L-13 through L-15 include the [offline plan, binary format, conditional deposit and reconciliation](docs/users/vault.md). L-16 adds version-pinned recovery and optional receipt checks before local retirement. L-17 records [the isolated Object Lock drill and limits](docs/decisions/ADR-009-vault.md#l-17--acceptance-evidence).

## Kern Ledger · 1.4.0

[L-01 through L-12](docs/decisions/ADR-008-ledger.md) cover optional local history, verified recovery and signed transfer. The [Node adapter and CLI](docs/users/ledger.md), [offline editor](docs/users/editor.md#kern-ledger) and [synthetic acceptance checks](docs/decisions/ADR-008-ledger.md#l-12--acceptance-evidence) implement L-01 through L-12. Runtime and Security maintain the format and trust boundary. Frontend and QA maintain the editor scenarios and retention tests. Release verifies the npm archive and both site languages. The [1.4.1 review](docs/decisions/ledger-assurance.md) records the verified controls and remaining operating assumptions. User benefit remains a research question.

## Work plan after 1.2.0

Eight research tasks remain open below. Checked items have technical evidence. Unchecked items require further decisions or observations even when a rehearsal already passes. The [interim report](docs/decisions/research-status.md), [task owners](docs/roles/README.md) and [review sheets](docs/decisions/research-plan.md) state the evidence required. A public deployment does not authorize participant data collection.

The twelve-week windows start only when staff and approvals are available. They are estimates. Allow about 37 person-days for R-04 through R-12 including shared work, plus participant time, waiting and model operation. The independent main study has a separate budget. Priority A establishes need and decision criteria, B tests a possible solution, and C depends on an explicit continuation decision. With scarce resources, prioritize R-04, R-05 and R-12.

### Weeks 1 to 2

- [ ] **R-04 · A · Establish need** — Product and Community, three person-days. The [interview guide](docs/decisions/needs.md) and synthetic controls are ready. No interviews have been evaluated. After approval, ask five volunteers from at least two teams about the last change, frequency, current tool, errors and rework. Derive synthetic cases. Continue only if at least three people across at least two teams describe the same recurrent problem. Otherwise report counterexamples and pause expansion.
- [x] **R-05 · A · Expose test gaps** — The [upload planner](examples/upload.kern.json) and tutorial include 50.25 MB. [Independent cases](test/upload.test.mjs) cover twelve sizes in source and bytecode. Tests catch equality, a shifted threshold and incorrect part counts while accepting an equivalent rewrite. [Browser checks](tools/browser/site.mjs) cover the playground and editors.
- [x] **R-06 · A · Validate scoring** — [S2](docs/decisions/study-s2.md) checks target errors, protected outputs, state, permissions, simulated access and complete attempt sets. [Seven positive controls and negative cases](tools/study/s2-verify.mjs) run in isolation. S1 remains reproducible. Model calls require separate authorization.

### Weeks 3 to 6

- [ ] **R-07 · A · Select the simplest alternative** — Architecture and Integrations, four person-days after R-04 and R-05. The [R07-2 rehearsal](docs/decisions/rehearsals.md) passed twelve cases per rule version, abort and rollback. Settings sufficed for the exercises. Use two real workflows selected through R-04 to compare the existing tested approach, configuration without a model and Kern. Require equivalent outputs, state sequences and allowed accesses on synthetic cases. Recommend the cheaper simple option when sufficient.
- [ ] **R-08 · B · Observe human review** — Design, Accessibility, users and Frontend, five person-days after R-07. [R08-2](docs/decisions/rehearsals.md) tested assignment and scoring with 64 synthetic decisions. The [bilingual exercise](https://kern-artificial.dev/review.html?lang=en) runs online and offline. No human sessions have taken place. With approval, have eight people compare their current procedure with Kern in counterbalanced order. Report times, missed faults, false rejections and withdrawals. Investigate any critical false approval before field work.
- [ ] **R-09 · B · Finalize the model comparison** — Research, AI agents, DevOps and Methods. The [six-arm rehearsal](docs/decisions/rehearsals.md) covered two public tasks. F required 49 more input bytes than B. Search failures, process interruption, restart and concurrent starts are tested. Adapt and independently check the prompts against the selected workflow after R-07.

### Weeks 7 to 12

- [ ] **R-10 · B · Measure feasibility** — Research and independent domain review, six person-days after R-09. [Synthetic accounting](docs/decisions/rehearsals.md#r-10-and-r-11--capacity-and-operating-cost) covers all 288 slots, interrupted budgets and incomplete costs. No new model runs. Only proceed for demonstrated need, an unanswered question about model value, fresh independently reviewed task families and approved budget. Limit to 288 initial calls. Report errors per model, costs, attainable precision and replication. Never reuse practice groups.
- [ ] **R-11 · B · Measure operating cost** — Product, Runtime and Integrations, four person-days after R-08. [Synthetic paired work logs](docs/decisions/rehearsals.md#r-11-and-r-12--paired-work-and-decision-rehearsal) account for assistance, corrections and recovery at three frequencies. A positive signal permits a two-week parallel local exercise with synthetic tasks and no production access. Measure setup, repeat usage, maintenance, rollback and monthly net effect. Field evidence is missing.
- [ ] **R-12 · A · Decide and report** — Maintainers and Documentation, two person-days. [Interim recommendations](docs/decisions/research-status.md) and [decision controls](tools/study/decision.mjs) are available. The project owner has made no field decision. By week twelve or at an earlier stop, apply the [decision rules](docs/decisions/research-plan.md). Choose maintenance, a separate review tool or a bounded further trial. State what is supported, contradicted or unknown for each audience. Publish negative results too. Keep private evidence outside the repositories.

### After the decision

- [ ] **R-13 · C · Independent main study** — Research, independent domain review and replication. [Requirements](docs/decisions/research-status.md) are documented. A [precision simulation](docs/decisions/rehearsals.md#r-13--precision-simulation) covers five hypothetical designs. No study started. Require a viable use case, sufficient precision, fresh independently verified references and a separate budget. Choose the primary R-01 or R-02 comparison beforehand. Use [S1](docs/decisions/study.md) within its scope or preregister a new plan for changed methods. Replicate the analysis independently and restrict claims to the studied population.

## Research service and release operations

| Work | Evidence and remaining decision |
| --- | --- |
| R-14 through R-20 | [Study service plan](docs/decisions/research-service.md). Bilingual preview, isolated lab, synthetic assignments, two-factor roles and versioned reports. The preview collects no participant responses. |
| R-21 and R-22 | Synthetic backup, restore, deletion and browser drills passed in the lab, including [report revalidation after withdrawal](docs/decisions/research-service.md). Target recovery, log handling and independent operational review remain open. |
| **R-23 · Blocked** | [Launch checklist](docs/decisions/research-service.md#r-23--launch-checklist). All three studies are paused. Document purpose, privacy review, contact verification, operational safeguards, independent review and named approval before any collection. A technical rehearsal cannot unlock this decision. |
| R-24 through R-26 | Public limitations and a separate Node.js and MySQL service are deployed. Verify startup and closure after every deployment. Keep study launch and publication of findings separate. |
| R-27 | [One npm release per feature](docs/maintainers/README.md). Package, CLI, generated references, changelog, tag, checksums and [website synchronization](https://github.com/fabus961/kern-website/actions/workflows/npm.yml). Verify every new release and refresh the separate mirror. |
| R-28 | [Dependency policy](.github/DEPENDENCIES.md) across Graph, Ledger, the website and Research. Twice-daily checks include weekends. GitHub alerts can trigger an earlier repair. CI rechecks the exact Dependabot head and main before merging bounded updates. Graph and Ledger [publish verified runtime patches](docs/maintainers/README.md#r-28--automatic-runtime-security-patches) through their own release workflows. All three initial container reviews passed with [isolated Node 26](docs/decisions/ADR-007-isolation.md#single-session-container) and a [new MySQL 26.10 lab volume](docs/decisions/research-service.md#r-25--hosting-and-mysql). Review blocked upgrades, failed checks and new trust boundaries. |
| R-29 | English public documentation, [22 role assignments](docs/roles/README.md), bilingual product surfaces and the approved tagline. Review wording and all affected links whenever behavior changes. |

## Engineering record and regression checks

The [1.1 release history](CHANGELOG.md) covers K-01 through K-12 for local use. The following acceptance checks remain relevant on every affected change.

| ID | Delivered behavior and evidence |
| --- | --- |
| K-01 | [Language contract](docs/decisions/ADR-001-graph.md) and [30 example programs](examples/operations.json) with 82 independent expectations. [Operation tests](test/operations.test.mjs) cover signatures, types, operands, source and bytecode. Separate syntax, type and runtime failures. Schema checks cover selected invariants. |
| K-02 | [Binary format](BYTECODE.md), [decision](docs/decisions/ADR-002-bytecode.md) and [frozen vectors](test/compatibility.test.mjs) preserve opcode order, operands and outputs. A swapped-opcode control must fail. Keep historical fixtures independent of the current encoder. |
| K-03 | [128 deterministic graphs](test/graphs.test.mjs) over three states against a [partial independent oracle](tools/graph-check.mjs). Preserve seed, minimized graph, input, prior state, expected and actual output and replay command on failure. |
| K-04 | [Documentation generation](tools/docs.mjs) and [negative tests](test/docs.test.mjs) check reproducible builds, stale files, malformed JSON, examples and internal links. |
| K-05 | [Export inventory](docs/users/exports.md) and [host policy](docs/decisions/ADR-003-host.md). Test synthetic markers and bearer-token boundaries. Inspect copied slices, sessions, exports and traces before sharing. |
| K-06 | [MIT release procedure](docs/maintainers/README.md). Verify the clean archive, Python, TypeScript, demo, lockfiles, editor, licenses and rollback instructions. |
| K-07 | [Service planning](docs/users/services.md) lists methods, sanitized destinations and field names, including unused branches, without requests. |
| K-08 | State checks reject incorrect instances and incompatible schemas. Migrate a copy, rehearse interruption and preserve the original for recovery. |
| K-09 | [Diagnostics](docs/users/troubleshooting.md) include paths, IDs and source positions. Check UTF-8, BOM, CRLF and duplicate keys. |
| K-10 | [Editor accessibility](docs/users/editor.md) includes keyboard, focus, dialog return, text alternatives and an Orca check for duplicate position announcements. |
| K-11 | Record hardware and timings at 149, 150 and 151 graph elements and language limits. Keep the text view usable without drawing the graph. |
| K-12 | [Patch preview](docs/ai/workflows.md) covers affected outputs, functions and next state. Reject the entire edit on conflicts and report missing tests. |

### Extensions and boundaries

| ID | Delivered scope |
| --- | --- |
| K-13 | [Typed client](docs/roles/integrations/README.md) for catalog lookup, diagnostics and local preview. |
| K-14 | [Versioned local modules](docs/users/cli.md) with checks for collisions and cycles. |
| K-15 | [Private isolated sessions and batches](docs/decisions/ADR-007-isolation.md) with resource limits. A public runner still needs independent operational review. |
| K-16 | [Python VM](BYTECODE.md) and [measurements](docs/decisions/numeric-vm.md). Further VM work requires evidence of a portability or performance need. |
| K-17 and K-18 | [Workspace](docs/users/editor.md), tabs, history, optional local saves, full screen, German and English views, searchable reference and all 30 operations. |
| K-19 and K-20 | [Playground](https://kern-artificial.dev/en/#playground) handoff, patch preview, deep links, tutorial and six manual examples available offline. |
| K-21 and K-22 | [Website checks](https://github.com/fabus961/kern-website/actions/workflows/verify.yml) compare the editor download and both languages. Workspace import covers invalid JSON, cancellation, storage failure and recovery. |

## Research questions and limits

- **R-01** compares end-to-end success and cost under matched model budgets. **R-02** separates graph representation from slicing and patch selection. The [24 pilot attempts](docs/decisions/pilot-results.md) and [patch results](docs/decisions/pilot-patches.md) do not replace the [independent study](docs/decisions/study.md).
- **R-03** measures parsing, checking, compilation, loading and repeated runs separately. [Load costs](docs/decisions/load-cost.md) apply to the measured environment.
- Kern 1 is bounded. Arbitrary scripts, unrestricted extensions, unbounded loops and program-selected network or file targets remain outside scope. A file lock cannot provide a distributed transaction. Exactly-once writes and retry policy need a separate design.
- Keep the editor free of hidden model calls, telemetry and automatic uploads. Additional operators, runners or model integrations require a demonstrated need. Compatibility, security, accessibility and bug fixes continue. Future format support periods remain undecided.
