# Kern Ledger

[CLI](cli.md) · [Editor](editor.md) · [Design and trust boundary](../decisions/ADR-008-ledger.md)

Ledger keeps an encrypted history of one Kern program. Recording is opt-in. The normal Kern commands and external edits do not write history. Use it when you need to connect a particular proposal, test or restoration to an exact program revision.

## Try a review

Use a private working directory on a local disk. Start with a synthetic program. From the project root run the following commands. With the npm package replace `node cli.mjs` with `npx kern` and provide your own copy of the [upload example](../../examples/upload.kern.json).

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
- `log` returns 50 summaries by default. Page with `--after N --limit 1` through `--limit 500`. Filter by `--kind`, `--actor` or `--node` (name or full path). `inspect N` returns one summary. `diff N M` and `program` can expose full source. Avoid sending them to untrusted services.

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

Keep keys outside the history, project and version control. Back them up separately. Losing a key makes the encrypted history unrecoverable. On Unix use owner-only files (`chmod 600`) and directories (`chmod 700`). On Windows restrict access with filesystem ACLs. Use an owned directory with trusted ancestors. No network shares. If a writer crashes, stop all writers, preserve a copy of the directory, run `verify` and check the last event before removing a stale `LOCK`. Never blindly retry after an I/O failure. Check whether the operation already committed. Files named `.pending-*` are never authoritative.

Treat program literals, initial state and tests as confidential. Even summaries can disclose paths, counts and fingerprints of predictable values. Anyone with the key can read the entire history and create a replacement. A local verification alone cannot detect replacement or rollback of the entire directory.
