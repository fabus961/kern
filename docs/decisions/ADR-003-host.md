# ADR-003 · Permissions and Persistent State in the Host

**Status** — Implemented in Kern 1. [Decisions](README.md) · [Roadmap](../../ROADMAP.md)

## Initial Question

A rule should process measurements and count alarms across multiple runs. Who determines the target of a request, the transmitted data, and the counter's storage location? These decisions depend on the specific installation. The [Monitor example](../../examples/monitor.kern.json) should also be verifiable offline with defined responses.

## Decision

| Level | Responsibility | Integration Considerations |
| --- | --- | --- |
| Program | Declares API names, response paths, and expected types. It reads the previous state and calculates the next values. | The declared name can trigger a real service bound by the host. |
| VM | Validates inputs, initial state, and selected response values. Calculates outputs and next states. | All next states see the same previous status. Therefore, a counter swap does not depend on the order of fields. |
| HTTP Adapter | Sets URL, GET or POST, input fields, token source, and time limit. | GET parameters may appear in protocols. The field list applies to the provided adapter. Custom service functions receive a copy of all inputs. |
| Storage Adapter | Takes over a local file in a trusted directory using `withState`. | An instance needs its own path. Version 1 contains values without assignment. [Version 2](../users/services.md#check-instance-and-state) additionally binds instances and field types. The explicit copy receives the previous status for return. A source text comparison would also block editorial changes. |
| Editor | Works with mock responses and a local session. | Session files, test copies, and traces may contain user data. |

## Error Sequences in the Second Monitor Run

1. The host acquires the exclusive lock and reads the previous status. A competing cooperative writer receives `STATE_LOCKED`.
2. In service operation, the VM starts declared bindings in parallel. This happens even if a later branch does not need their value. Missing bindings are checked in advance. A subsequent error in the adapter can affect already running requests.
3. Upon successful calculation, the host writes the new status to the lock file, synchronizes it, compares the old status, and renames the file. If a normal error occurs before takeover, the previous file remains, provided no foreign process has modified it.
4. An external booking may have been executed by the service before another call aborts. A retry attempt can therefore cause a double booking. The adapter does not automatically repeat requests. For such effects, a separate business procedure for detecting multiple orders is required.

In case of a process crash, a lock file may remain. First check which process is still active. Keep the previous status and lock file separately for diagnosis. Automatic deletion based on age can interfere with an ongoing write operation.

## Alternatives and Limits

Arbitrarily definable program goals simplify small demonstrations but complicate control over outgoing data. The binding in the host makes release verifiable. It assumes that configuration comes from a trusted source. A foreign service file may name a local environment variable as the token source.

Starting only the required services during evaluation could save requests. Then, branch evaluation directly influences the number, timing, and order of external effects. Such a change requires its own compatibility decision.

The local file is intended for manageable operation. For multiple hosts, shared filesystems, or foreign programs, separate storage and isolation concepts would be necessary. Runtime budgets alone do not form process boundaries.

**Proof** — [Host implementation](../../src/host.mjs), [host tests](../../test/host.test.mjs), [VM tests](../../test/vm.test.mjs) and [integration tests](../../test/integration.test.mjs). K-07, K-08 and K-15 address the next decisions.
