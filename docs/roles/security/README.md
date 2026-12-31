# Security

[All Roles](../README.md) · [Security Alerts](../../../SECURITY.md) · [Integrations](../integrations/README.md)

You verify what data arrives from outside, what resources it consumes, and what access the host permits. Use the reporting path described in the security policy for potential vulnerabilities. Keep private sessions, tokens, and original responses out of public reports.

## Assignment after 1.2.0

**[R-06, R-09](../../../ROADMAP.md#work-plan-after-120) · Permitted data and operations**

Trace the path from task, test case, prompt, solution, mock, and report. Verify with fabricated markers that private target values do not reach generation or reports. Permit in guest mode only agreed simulated accesses.

**Handoff** · Give Research a sanitized record of allowed and observed access, termination and deletion. Stop the affected run if it accesses extra data or exposes a test value. Report security issues privately.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## Verify Release of an HTTP Adapter

Trace in the [Host](../../../src/host.mjs) the path from `createServices` to response verification. Compare released fields with the content of a request to a local test service using synthetic data.

- Without `fields`, no program inputs reach request parameters or POST data.
- A forwarding does not trigger a second call. A time limit applies even for reading the response content.
- An invalid response provides a diagnosis without raw data. The previous state remains intact.

```sh
node --test test/host.test.mjs test/integration.test.mjs
node --test test/codec.test.mjs test/vm.test.mjs
```

The second check covers reading foreign binary data in the [Codec](../../../src/codec.mjs) and validation in the VM. Check changes to size limits for their effect in the browser.

Clarify new permissions or changed trust boundaries with [Architecture](../architecture/README.md). Document secure defaults and handling of stored values in the [User Guide](../../users/README.md).

## Current responsibilities

**R-06, R-09, R-16, R-22, R-26, R-28** · Review permissions, isolation, credentials, data flow and dependency policy. Use private reporting for vulnerabilities. Stop unsafe runs and record only sanitized evidence.

## L-12 · Ledger

Keep the [review record](../../decisions/ledger-assurance.md) current. Check the user-approved data flow from editor and CLI to history, summaries, ordinary workspace storage and exports. Verify that an unrelated tab remains usable. Check exact signature coverage, the expected revision and recovery from a separate backup with disposable keys. Record only synthetic counts and dispositions. Give the release owner the tested version, trust assumptions and any unresolved limits.

## L-13 through L-17 · Vault

Review the [external storage boundary](../../decisions/ADR-009-vault.md). Reject any path that writes without the reviewed plan, unique policy fields, explicit date and budget. Require independent signing-key trust, full pinned readback and active compliance for retirement. Verify interrupted-write recovery and version deletion denial with the disposable drill. Keep provider-specific approvals, spending and data eligibility with the operator.
