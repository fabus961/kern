# Architecture Decisions

The entries explain which rules the current implementation follows and which changes are still under discussion. An ADR is a short decision record containing the motivation, alternatives, consequences, and a trigger for re-evaluation.

[Project](../../README.md) · [Roadmap](../../ROADMAP.md) · [Roles](../roles/README.md) · [Application](../users/README.md) · [AI](../ai/README.md)

The [Utility Review Progress Report](research-status.md) shows documented results, assumptions, and pending decisions. The [Research Review for 1.2.0](research-review.md) evaluates practical utility, comparison methods, and limitations of previous measurements. The [Checklists](research-plan.md) describe the proposed data collection, termination criteria, and the decision for R-04 through R-13.

| ID | Question | Status | Relation to Roadmap |
| --- | --- | --- | --- |
| [ADR-008](ADR-008-ledger.md) | How can a team verify a program history and limit its storage? | Ledger design | L-01 through L-12 |
| [ADR-001](ADR-001-graph.md) | Why flat, typed graphs with named nodes? | Implemented in Kern 1 | K-01, K-03, K-12, K-14 |
| [ADR-002](ADR-002-bytecode.md) | Why JSON as source and a custom binary format for the VM? | Implemented in Kern 1 | K-02, K-16, R-03 |
| [ADR-003](ADR-003-host.md) | What rights does a program have and how is the next state created? | Implemented in Kern 1 | K-05, K-07, K-08, K-15 |
| [ADR-004](ADR-004-evaluation.md) | When do tests provide statements about AI quality and token consumption? | [Pilot](pilot-results.md), [S1](study.md), [S2-Checks](study-s2.md) | R-01, R-02 |
| [ADR-005](ADR-005-maintenance.md) | How to keep code, instructions, artifacts, and approval at the same level? | Maintenance concept with verifiable goals | K-04, K-06, K-09, K-10, K-11, K-13 |
| [ADR-006](ADR-006-modules.md) | How do two programs share local functions? | [Local Packages](../users/cli.md#link-local-modules) | K-14 |
| [ADR-007](ADR-007-isolation.md) | What limits does a foreign program need? | [Limited Single Sessions](ADR-007-isolation.md#single-session-container) | K-15 |

## Changing a Decision

Add the next free ID when adding a new goal. Link the previous decision in both directions when replacing it. Retain the reasons of the older version. Small editorial corrections can remain in the existing entry.

A proposal should demonstrate the problem with a reproducible example, check at least one alternative, name consequences for existing programs, and specify appropriate tests. For changes to API, state, diagnostics, or binary format, also include migration and possible regressions. The status "implemented" requires a reference to the implementation and a verifiable proof.
