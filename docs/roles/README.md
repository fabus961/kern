# Project roles

[Project](../../README.md) · [Roadmap](../../ROADMAP.md) · [Governance](../../GOVERNANCE.md) · [AI guide](../ai/README.md) · [Research plan](../decisions/research-plan.md)

Choose a role by the decision you need to make. One contributor can perform several duties. These are responsibilities, not staff assignments or account permissions. Each row links to operating instructions. Record the task ID, revision, test or observation, counterexample, unresolved risk and next owner at each handoff.

## Responsibilities and handoffs

| Role | Work | Responsibility | Deliverable and limit |
| --- | --- | --- | --- |
| [Users](users/README.md) | R-04, R-08 | Describe the last rule change. Try the baseline and the proposed workflow. | Report the observed result, time, blockers and counterexample to Product. Stop if real data would be needed. |
| [Community](community/README.md) | R-04, R-16 | Recruit only after authorization. Include satisfied users and collect voluntary feedback. | Give Product anonymized counts, objections and selection limits. Direct withdrawal requests privately to Operations. |
| [Product](product/README.md) | R-04, R-11, R-14 | Define a recurring problem, a baseline and the adoption threshold. | Deliver a use case and cost assumptions to Research and the owner. Stop expansion if the evidence misses the threshold. |
| [Architecture](architecture/README.md) | R-07 | Compare the current solution, configuration and a graph under the same constraints. | Give Integrations a decision record with compatibility, rights and rollback. Prefer the simpler solution when sufficient. |
| [Language design](language/README.md) | R-05 | Define semantics, types and boundary cases before editing the catalog. | Give Runtime and QA independent expected results and error cases. Preserve opcode order. |
| [Runtime and VM](runtime/README.md) | R-03, R-05, R-11 | Check source and bytecode equivalence, load costs and state transitions. | Give QA reference vectors and Product the measured costs. Stop on compatibility drift. |
| [Integrations](integrations/README.md) | R-07, R-11 | Constrain host access, storage and public API contracts. | Give QA equivalent outputs and accesses. Give Product setup and recovery costs. |
| [AI agents](ai-agents/README.md) | R-02, R-09, R-29 | Maintain generation and patch instructions. Record selection costs and failed attempts. | Give Research sanitized task identifiers and results. An agent cannot certify independent review. |
| [Frontend and website](frontend/README.md) | R-08, R-17, R-24, R-29 | Maintain editor, website, local exercises and language parity. | Give Design and QA reproducible browser steps, widths and revision IDs. Keep exercises local. |
| [Design and brand](design/README.md) | R-08, R-17, R-29 | Show input, decision and effect together. Test the wording and visual hierarchy. | Give Frontend annotated cases, localization notes and observed mistakes. Escalate barriers to Accessibility. |
| [Documentation](documentation/README.md) | R-12, R-24, R-27, R-29 | Maintain public English documentation, generated references and both site languages. | Give Maintainers links to evidence, versions and known limitations. Remove unsupported claims. |
| [Quality assurance](qa/README.md) | R-05, R-06, R-22 | Design regression tests from an independent expectation. Exercise negative cases. | Give Maintainers a minimal reproduction, failing and passing results, and remaining gaps. |
| [Security](security/README.md) | R-06, R-09, R-16, R-22, R-26, R-28 | Review permissions, isolation, credentials, data flow and dependency policy. | Use private reporting for vulnerabilities. Stop unsafe runs and record only sanitized evidence. |
| [Build and infrastructure](devops/README.md) | R-09, R-10, R-25, R-28 | Keep builds reproducible, check lockfiles and isolate runners. | Give Release Engineering verified builds and Operations deployment procedures. Escalate stale or skipped jobs. |
| [Research and study design](research/README.md) | R-01, R-02, R-06, R-09, R-10, R-13, R-18, R-20 | Freeze tasks, budgets and comparisons before collecting results. Separate preparation and scoring. | Give Methods the frozen protocol, complete denominator and exclusions. Do not approve your own replication. |
| [Independent domain review](reference-review/README.md) | R-10, R-13, R-24 | Calculate expected results blind to proposed solutions. Exclude authors of those tasks. | Give Research a private signed-off worksheet, discrepancies and exclusions. Unresolved cases block use. |
| [Methods and replication](methods/README.md) | R-01, R-02, R-06, R-09, R-10, R-13, R-14, R-18, R-20 | Verify randomization, missing attempts and precision. Reproduce analysis independently. | Give the owner a discrepancy report and an appropriately bounded conclusion. A primary analyst cannot certify replication. |
| [Maintainers and project owner](maintainers/README.md) | R-12, R-13, R-23, R-27, R-28 | Review scope, evidence, compatibility and disclosed conflicts. The owner makes approval decisions. | Record accept, defer or stop with reasons and review triggers. Study launch and publication of findings are separate decisions. |
| [Release engineering](release/README.md) | R-27, R-28 | Verify package scope, versions, CI, provenance, tag, release assets and website handoff. | Give Maintainers exact revisions and installation results. Stop on mismatched artifacts or an unverified release. |
| [Accessibility](accessibility/README.md) | R-08, R-17, R-22 | Check real tasks with keyboard, zoom, reduced motion and assistive technology in each language. | Give Frontend a reproduction and the retest outcome. Distinguish automated coverage from human observations. |
| [Privacy and data stewardship](privacy/README.md) | R-14, R-16, R-21, R-23, R-24 | Review purpose, consent, minimization, retention, withdrawal and reporting risk. | Give the owner a private readiness record. Missing documentation or a failed deletion drill blocks collection. |
| [Research operations](operations/README.md) | R-15, R-19, R-21, R-22, R-23, R-25, R-26 | Operate the separate Node.js and MySQL service, access controls, backups and incident response. | Give Security and the owner redacted deployment and restore evidence. Preserve the stop and withdrawal paths. |

## Decision boundaries

- **Code.** The contributor implements the change. QA checks an independent expectation. Maintainers review the diff. The project owner controls merge and publication authority. A qualifying merge starts [automatic publication](../maintainers/README.md). Role names grant no repository permissions.
- **Research.** A task author cannot independently verify its expected results. A different person must reproduce the primary analysis. Disclose overlapping roles. Where a second person is missing, use [synthetic controls](../decisions/study.md) and leave independent evidence open.
- **Study service.** Study management and analysis are distinct authenticated functions. Only the authorized study manager administers invitations and pauses. Analysts receive permitted reports. Neither may authorize collection. The [R-23 checklist](../decisions/research-service.md#r-23--launch-checklist) remains closed until the owner records a separate decision. Follow the [service plan](../decisions/research-service.md).
- **Example.** If the API monitor increments a counter after a failed HTTP request, Community collects a synthetic reproduction. QA compares state before and after the call. Integrations reviews persistence. Documentation updates any changed guarantee. Route suspected disclosure through [private reporting](../../SECURITY.md).

Run commands from the repository root. Read the [contribution guide](../../CONTRIBUTING.md) and [repository instructions](../../AGENTS.md) before making changes.
