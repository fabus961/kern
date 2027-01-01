# ADR-008 · Kern Ledger

[Roadmap](../../ROADMAP.md) · [Threat reporting](../../SECURITY.md)

[External retention design](ADR-009-vault.md)

## L-01 · Boundary

A project owner can choose to keep a local, encrypted history of one Kern program. The normal runtime, editor undo stack, npm library, research service and network remain independent. No logging by default. Only actions performed through an enabled recorder are in scope. Editing a file elsewhere cannot be observed. A missing event cannot be proved to have taken place.

A revision is a checked JSON program including tests. Whitespace edits are immaterial. A review or failed patch leaves the prior revision in force. Reverting creates a new revision. Execution history is separate from changing host state. Record only explicit runs. Exclude runtime inputs, outputs, service credentials, response bodies and traces by default. Test fixtures, literals and initial values are part of the program and can themselves be sensitive. Use synthetic data.

## Threats and controls

- Authenticate encrypted entries with a fresh nonce and bind each entry to its ledger, sequence and predecessor. Reject reordered, modified, partial and cross-ledger records. Check the content digest after reconstruction.
- A writer holding the shared encryption key can produce a new chain. A complete directory can also disappear or be replaced by an older copy. Check a separately retained Ed25519 checkpoint against a trusted public key. An actor label alone proves no identity. A signature attests to the covered history through that point.
- Use one writer on a local disk, exclusive access, private permissions and atomic replacement. Stop on concurrent writers, unrecognized formats, damaged records and exhausted budgets. Keep keys outside the ledger. An operator must resolve a stale lock after checking for a live writer.
- Rotate bounded segments. Repeat a full snapshot on segment boundaries. Preserve the predecessor commitment and verify an archive before retiring local details. Keep backups and keys on separate trusted storage. Deleting the only historical data or key prevents recovery.
- Team transfer requires an explicit file and a trusted checkpoint. Fast-forward only. A divergent writer needs manual review. There is no distributed consensus or hosted service.
- A compromised browser, hostile local administrator, compromised signing key or modified executable is outside this trust boundary. For retention enforcement use a separately managed write-once archive. Never describe a writable local file as immutable.

## Delivery and evidence

| Work | Acceptance |
| --- | --- |
| L-01 | Document what an event, a revision and a signature prove |
| L-02 to L-05 | Append, verify, test, patch, compare, restore and query from Node and the installed CLI |
| L-06 | Bilingual opt-in editor history, change highlighting, filtering, local storage and export |
| L-07 | Compression, budget rejection, rotation, archive and recovery |
| L-08 | Sign, independently verify and reject altered or rolled back checkpoints |
| L-09 | Bounded agent queries without exposing source by default |
| L-10 | Reproduce an explicitly captured local run without contacting services |
| L-11 | Bootstrap a replica, fast-forward and reject forks |
| L-12 | Test resource use, interruption, authorization boundaries and a synthetic review task. Keep user benefit open pending independent measurement. |

Use the [Node cryptography APIs](https://nodejs.org/docs/latest-v20.x/api/crypto.html) and [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/encrypt). The append-only log model draws on [RFC 9162](https://www.rfc-editor.org/rfc/rfc9162.html). Kern defines its own file format. Revisit the single-writer choice if independent simultaneous authors become necessary.

## Portable format · L-02 through L-04

[Shared engine](../../src/ledger-core.mjs) · [Control cases](../../test/ledger-core.test.mjs)

Each segment starts with a full program. Subsequent events can reuse the previous revision or store a replacement between unchanged text spans. The event metadata, program and optional replay fixture are gzip-compressed and sealed together with AES-256-GCM. The authenticated context includes the format, ledger identifier, segment start, sequence and predecessor. The chain uses SHA-256 over this context and the encoded encrypted frame. Digests refer to the compact JSON representation, including property order. Rejected patches record affected paths and test counts without copying proposed literals into the public summary.

At most 64 events fit in one segment. Each frame has an 8 MiB decompression limit. There is no global content index exposing identical data across projects. Program digests, node names and reference identifiers in decrypted summaries can still be sensitive.

## L-12 · Acceptance evidence

[Maintenance review](ledger-assurance.md) · [CLI and storage tests](../../test/ledger.test.mjs) · [Editor scenarios](https://github.com/fabus961/kern/blob/v1.5.0/tools/browser/ledger.mjs) · [Rehearsal](../../tools/ledger-bench.mjs) · [Operations](../users/ledger.md)

Run `npm run bench:ledger` on a local disk. The exercise writes an initial upload planner, a rejected inclusive boundary, an equivalent rewrite and 253 test events. It reopens the history, verifies all four segments, locates both proposals with a two-event query and restores the original revision. The CI gate checks the grounded result and requires the portable bundle to stay below both 256 KiB and the byte count of repeating the compact source at every step. Timing is descriptive.

One local run on macOS arm64 with Node 26.15.0 produced 82,614 bytes in 256 events. Repeating the compact JSON program would use 193,792 bytes without event metadata. The two-event query returned 1,237 bytes. The entire write took 2.85 seconds. The 95th percentile of the 253 test appends was 12.9 ms, fresh verification took 38 ms and the warm query took 1.1 ms. Compression and timing vary. A test-heavy scenario favors references. This comparison does not account for filesystem overhead, backups or large captures.

Verification is linear in retained frames. The Node adapter re-reads the committed range on each operation and caches a matching verified view within the same process. A CLI invocation starts cold. A bounded response limits disclosure, not the work needed for initial verification. This model targets small project histories with regular archival. Measure your own storage and latency before increasing retention. Avoid high-frequency telemetry.

The regression suite covers interrupted writes, stale and competing writers, wrong keys, altered or missing data, replay, fork handling, rotation and restoration. Browser tests exercise opt-in, export, failed and successful opening and import to Node. These are engineering checks. There is no independent security audit or evidence of improved human review speed. A future consented comparison should measure correct identification of the changed boundary, erroneous approvals, time, context bytes and recovery success against source plus ordinary Git history.
