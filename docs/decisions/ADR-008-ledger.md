# ADR-008 · Kern Ledger

[Roadmap](../../ROADMAP.md) · [Threat reporting](../../SECURITY.md)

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
