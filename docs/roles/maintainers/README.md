# Maintainers and project owner

[All Roles](../README.md) · [Project Organization](../../../GOVERNANCE.md) · [Contributions](../../../CONTRIBUTING.md)

You evaluate whether a contribution fits the agreed behavior and its implications for existing programs. Document in the review which interfaces change, how you verified it, and what questions remain open. The [Roadmap](../../../ROADMAP.md) helps contextualize the scope. For new files, also check origin and compatibility with the [MIT License](../../../LICENSE).

## Assignment after 1.2.0

**[R-12, R-13](../../../ROADMAP.md#work-plan-after-120) · Document the decision, objections and review date**

First check for missing or contradictory proofs. Document per target group which cheaper solution was compared, who performed independent verification, and what finding would change the recommendation. Also document an abort.

**Handoff** · Give the owner a recommendation with costs, risks and open questions. Require separate decisions about budget and data for the main study. Review the software release and publication of findings independently.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## Example of a Review

A contribution should make the message for an outdated patch more understandable. Check in [patch](../../../src/kern.mjs) and the [CLI](../../../cli.mjs) whether the change only affects the text. For automated callers, error codes, path, output channel, and exit code also count.

1. Compare a valid patch with a patch whose `was` entry deviates from the current node.
2. Verify that the second case reports `STALE` and no modified program appears on stdout.
3. Execute the targeted checks followed by the full check.

```sh
node --test test/cli.test.mjs test/properties.test.mjs
npm run verify
```

If machine-readable errors change, document affected callers and migration with [Architecture](../architecture/README.md). For new operation or changed examples, the [Documentation](../documentation/README.md) belongs to the review. Also check the newly generated offline file for changes to embedded sources.

## Current responsibilities

**R-12, R-13, R-23, R-27, R-28** · Review scope, evidence, compatibility and disclosed conflicts. The owner makes approval decisions. Record accept, defer or stop with reasons and review triggers. Study launch and publication of findings are separate decisions.

**L-18** · Review [Ledger upstream](https://github.com/fabus961/kern-ledger) first. Use the [import procedure](../../maintainers/README.md#l-18--import-a-ledger-revision) and verify both source revisions with the release owner. Keep public CLI and npm contracts covered by tests.
