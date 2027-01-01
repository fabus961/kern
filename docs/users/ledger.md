# Kern Ledger

[CLI](https://github.com/fabus961/kern/blob/v1.5.0/docs/users/cli.md) · [Editor](https://github.com/fabus961/kern/blob/v1.5.0/docs/users/editor.md) · [Design and trust boundary](../decisions/ADR-008-ledger.md)

[Kern Ledger](https://github.com/fabus961/kern-ledger) keeps an encrypted history of one Kern program. Recording is opt-in. The normal Kern commands and external edits do not write history. Use it when you need to connect a particular proposal, test or restoration to an exact program revision.

## Try a review

Use a private working directory on a local disk. Start with a synthetic program. From the project root run the following commands. In a standalone Ledger checkout, run `npm ci --ignore-scripts` first. With `npm install kern-ledger`, replace `node cli.mjs ledger` with `npx kern-ledger` and import the Node API from `kern-ledger`. With `npm install kern-graph`, use `npx kern ledger` and `kern-graph/ledger`. For either package provide your own copy of the [upload example](../../examples/upload.kern.json).

```sh
node cli.mjs ledger keygen dev.ledger-key
node cli.mjs ledger init examples/upload.kern.json --key dev.ledger-key
echo '[{"id":"chunked","was":["gt","$sizeMB",50],"set":["ge","$sizeMB",50]}]' |
  node cli.mjs ledger patch - --key dev.ledger-key --actor agent --ref task-17
node cli.mjs ledger log --key dev.ledger-key --node chunked --limit 5
echo '[{"id":"chunked","was":["gt","$sizeMB",50],"set":["lt",50,"$sizeMB"]}]' |
  node cli.mjs ledger patch - --key dev.ledger-key
node cli.mjs ledger diff 1 3 --key dev.ledger-key
node cli.mjs ledger restore 1 --key dev.ledger-key
node cli.mjs ledger verify --key dev.ledger-key
node cli.mjs ledger export review.kledger --key dev.ledger-key
```

The first patch exits with status 1. It would change the result at exactly 50 MB. Event 2 documents the rejection. Event 3 makes an equivalent rewrite. Restoring event 1 appends event 4. The original source file stays untouched. Use `ledger program [N]` to print a revision when you want to save it to another file.

## Recording contract

- `init` (alias `enable`) creates a new ledger in `.kern-ledger`. Set `--dir DIR` for another path. `--budget BYTES` sets a limit at creation from 1,024 to 134,217,728 bytes, default 64 MiB. Leave space for temporary files, backups and filesystem overhead. `verify` reports the portable size, budget, segment count and tip.
- `record PROGRAM` imports a checked edit. `preview CHANGES` checks a patch without adopting it. `patch CHANGES` adopts only a passing proposal. `test` records a suite run. `snapshot` adds a full copy. `approve REF` and `deploy REF` document claims only. They neither grant permissions nor deploy software. `init` can capture an initially failing baseline. Failed tests prevent adoption of edits, patches and restores. Invalid programs and invalid command arguments can fail before recording.
- Use `--expected TIP` to prevent a write after another client has advanced the ledger. Add `--actor human|agent|system` and `--ref ID` to label work. Labels are assertions. Use short non-sensitive ticket identifiers. No free-text notes.
- `log` returns 50 summaries by default. Page with `--after N --limit 1` through `--limit 500`. The compact event array is also limited to 2 MiB per response, before pretty printing. Continue with the last sequence in the page until the array is empty. Use nonempty filters. Filter by `--kind`, `--actor` or `--node` (name or full path). `inspect N` returns one summary. `diff N M` and `program` can expose full source. Avoid sending them to untrusted services.

## Node API

```js
import { createLedger, readLedgerKey } from 'kern-graph/ledger'
const history = createLedger('.kern-ledger', {key: await readLedgerKey('dev.ledger-key')})
const {tip} = await history.verify()
const report = await history.test({expected: tip, actor: 'system'})
const recent = await history.log({node: 'chunked', after: 0, limit: 10})
```

[API implementation](../../src/ledger.mjs) · [Executable tests](../../test/ledger.test.mjs)

## Operations

Keep keys outside the history, project and version control. Back them up separately. Use a dedicated key folder outside the history. Key generation rejects destinations under a ledger directory. Only pass the public key file (SPKI PEM, `.pub`) to verification. A checkpoint file is limited to 4 KiB. Ledger program, patch and fixture files and standard input are limited to 3,000,000 bytes per input, in addition to the runtime JSON limit. CLI failures provide a code and a short description without reporting the supplied filenames or source. Prefer a private file or standard input over inline JSON that could be retained in shell history.

Losing a key makes the encrypted history unrecoverable. On Unix use owner-only files (`chmod 600`) and directories (`chmod 700`). On Windows restrict access with filesystem ACLs. Use an owned directory with trusted ancestors. No network shares. If a writer crashes, stop all writers, preserve a copy of the directory, run `verify` and check the last event before removing a stale `LOCK`. Never blindly retry after an I/O failure. Check whether the operation already committed. Files named `.pending-*` are never authoritative.

Treat program literals, initial state and tests as confidential. Even summaries can disclose paths, counts and fingerprints of predictable values. Anyone with the key can read the entire history and create a replacement. A local verification alone cannot detect replacement or rollback of the entire directory.

## Move a local editor export to Node

Save the [editor history](https://github.com/fabus961/kern/blob/v1.5.0/docs/users/editor.md#kern-ledger) and its key separately. Set Unix permissions on both to 600. Run `node cli.mjs ledger import-local own.kledger --dir new-history --key own.ledger-key`. This creates a fresh directory only after checking the entire file. It trusts your own unsigned local export. Never use it to authenticate team submissions. Use `sync` with a trusted public key for that purpose. The editor can also open a small CLI export with the corresponding key.

## Immutable retention

Use the [Vault guide](vault.md) to plan immutable storage for a verified encrypted range and its exact signed checkpoint. Ordinary local archival keeps its previous behavior.

## Checkpoints and replicas

Keep the signing key with the reviewer. Transfer the public key to the witness through a trusted channel independent of the bundle. Keep the latest accepted checkpoint on separate storage. File commands refuse to overwrite existing files. Use fresh names and ensure Unix permissions are private even on transferred files.

```sh
node cli.mjs ledger sign-key review.ledger-sign
node cli.mjs ledger checkpoint review.ledger-sign review.kledger.checkpoint --key dev.ledger-key
node cli.mjs ledger witness review.kledger review.kledger.checkpoint review.ledger-sign.pub
node cli.mjs ledger verify --checkpoint review.kledger.checkpoint --public review.ledger-sign.pub --exact --key dev.ledger-key
node cli.mjs ledger sync review.kledger review.kledger.checkpoint review.ledger-sign.pub --dir replica --key dev.ledger-key
```

- Freeze writes between export and signing. For automation, take `tip` from the review and pass the same `--expected TIP` to `export`, `checkpoint` and `archive`. This rejects a changed head. Use `verify --exact` with both checkpoint and public key when the latest event must also be signed. Omit `--exact` only when checking an earlier signed prefix. `witness` checks exact signed coverage of encrypted frames, their order, ledger ID, predecessor, tip and Merkle root without a decryption key. It cannot assess the plaintext, authorship, wall clock or completeness of logging. `verify` also decrypts and reconstructs the local history. A matching older checkpoint authenticates only the prefix through `signedThrough`. Never accept a checkpoint just because it arrived with the backup.
- `sync` initializes a new directory or advances a matching local range. It requires a signature over the entire incoming bundle, the decryption key, a valid reconstruction and an exact local prefix. Replays, divergent writers and range changes stop. Keep divergent histories in separate directories and review changes manually. Never distribute a key to someone who should only witness a checkpoint.
- Each segment rotates at 64 entries or after reaching 256 KiB. Programs are limited to one million UTF-16 code units. A range allows 4,096 segments, 100,000 events and 128 MiB of decoded event JSON. A frame allows 8 MiB of decoded JSON. Archive early when using large programs or captures.
- Set a review interval for storage usage. Export, sign, witness and test recovery to a separate directory before retirement. Retain the verified copy on separately administered storage with the required lifetime. For time-limited, version-specific immutability, [plan a Vault deposit and test recovery](vault.md). Use `--receipt FILE` with both checkpoint options to require a live, verified copy before retirement. Set deletion dates for backups and keys according to the sensitivity of the program.
- `node cli.mjs ledger archive review.kledger --checkpoint review.kledger.checkpoint --public review.ledger-sign.pub --key dev.ledger-key` requires the exact signature inside the writer lock, checks that the external file matches the entire current encrypted range byte for byte, commits a new full snapshot linked to its tip, then removes the retired local segments. This is an explicit, destructive retention decision. The command cannot ensure long-term durability of an external backup. Omitting both checkpoint options is a local-only operation without a signature requirement. Keep independent copies. The Node equivalents are `verify(checkpoint, trusted, {exact:true})`, `checkpoint(secret, {expected})`, `export({expected})` and `archive(path, {expected, checkpoint, trusted})`.
- After retirement, compare the new `previous` to the prior signed `tip` and confirm the same `id` and contiguous sequence. Sign the new range and bootstrap new replicas in fresh directories. Query old details in a recovered replica. A new range alone cannot reconstruct retired events. Old files may remain in backups, pending files and filesystem snapshots. There is no secure erase guarantee.

## Focused review and replay

`ledger why chunked --limit 10` returns matching events in reverse sequence order and the latest accepted change within that window. A null result does not rule out older or archived changes. `--ref task-17` narrows both `why` and `log`. Agent clients should start with these summaries, request only relevant diffs and submit changes with the reviewed `--expected TIP`. The proposal hash ties a preview to the submitted patch. It cannot reconstruct a discarded proposal.

```sh
node cli.mjs ledger run '{"sizeMB":51}' --key dev.ledger-key --capture
node cli.mjs ledger replay 5 --key dev.ledger-key
```

Here 5 assumes the four review events above and no retirement. Use the actual returned sequence. Runs use the local runtime and optional `--state FILE` and `--mock FILE`. There is no host call or external state commit. The CLI reports a digest and step count. Node `history.run(input, options)` additionally returns the live value. By default no run fixture is retained. Explicit `--capture` stores the entire input, supplied state and mocks encrypted alongside the event. Use only disposable synthetic fixtures. Replay executes the recorded revision with that fixture and compares the digest. Preserve the matching runtime version for later replays. A changed runtime can produce a mismatch.
