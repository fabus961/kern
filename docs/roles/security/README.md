# Security

[All Roles](../README.md) · [Security Alerts](../../../SECURITY.md) · [Integrations](../integrations/README.md)

You verify what data arrives from outside, what resources it consumes, and what access the host permits. Use the reporting path described in the security policy for potential vulnerabilities. Keep private sessions, tokens, and original responses out of public reports.

## Assignment after 1.2.0

**[R-06, R-09](../../../ROADMAP.md#work-plan-after-120) · Data and Access Allowances**

Trace the path from task, test case, prompt, solution, mock, and report. Verify with fabricated markers that private target values do not reach generation or reports. Permit in guest mode only agreed simulated accesses.

**Handover** · Submit research as a cleaned protocol of allowed and observed accesses, termination, and deletion. Stop the affected runtime upon additional access or exposed test value. Report actual security issues confidentially.

[Test Sheets and Decision Rules](../../decisions/research-plan.md) · [Further Assignments](../README.md#responsibilities-and-handoffs)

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
