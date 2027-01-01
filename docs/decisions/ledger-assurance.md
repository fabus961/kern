# L-12 · Ledger maintenance review

[Design](ADR-008-ledger.md) · [Operating guide](../users/ledger.md) · [Security policy](../../SECURITY.md)

This is a first-party defensive implementation review of the Ledger 1.4.0 baseline and its maintenance changes. Tests use synthetic programs and temporary keys. The review covers the shared reader and writer, Node filesystem adapter, CLI and package, offline editor and the embedded distribution. The research service and real user records are out of scope. An independent assessment and an operator's backup policy remain separate responsibilities.

## Review criteria

The [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) informs data minimization. The [input validation guidance](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) informs field and size checks. The [Node filesystem reference](https://nodejs.org/docs/latest-v24.x/api/fs.html) and [browser storage reference](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) describe platform operations. These references do not certify Kern.

| Control | Implementation and evidence |
| --- | --- |
| Event fields | Validate the recorded action, counts, affected outputs, replay status and revision links. The program and replay fixture stay separate from the summary. [Shared engine checks](../../test/ledger-core.test.mjs) |
| Range reconstruction | Both readers enforce sequence, snapshot, previous revision and restore target rules across segment boundaries. Decompression consumes the remaining range budget. |
| Agent output | Page by event count and compact JSON bytes. Reject empty filters. No implicit source, fixture or raw error text. |
| Local I/O | Require a private directory on reads and writes, check the open file identity and size, bound input before parsing and publish complete files with exclusive creation. Use a public verification key and keep generated secrets separate. [Node controls](../../test/ledger.test.mjs) |
| Diagnostics | CLI errors retain machine-readable codes and omit local paths, private labels and raw input. The embedding application still owns its error and output handling. |
| Reviewed state | Carry one expected tip through export, signing and retirement. Require exact signature coverage for a signed handoff. The local writer lock covers the archive authorization check and retirement. |
| Editor code | The generated [script policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src) names the built script by its SHA-256 digest. Inline script attributes and outbound connections remain disabled. The website checks the same digest after adding its navigation. |
| Browser persistence | Exclude Ledger tabs from Autosave, ask before removing an ordinary backup or exporting unencrypted data and keep the unsaved indicator until acknowledgement. Check failed imports, cancellation and retention of an unrelated tab in [Chromium and Firefox](https://github.com/fabus961/kern/blob/v1.5.0/tools/browser/ledger.mjs). |

Keep controls and tests together. Run `node --test test/ledger*.test.mjs`, `npm run bench:ledger` and, from the matching Kern checkout, `node tools/browser/ledger.mjs`. Compare the packed CLI and module with the same revision. Keep operational reports private under [the reporting policy](../../SECURITY.md).

## Evidence for 1.4.1

Reviewed on 2026-12-31 against [v1.4.0](https://github.com/fabus961/kern/tree/v1.4.0). Each item below describes the resulting control. The change record deliberately excludes operational data, real archives and private reproductions.

| Area | Disposition | Check |
| --- | --- | --- |
| [Reader and result boundaries](https://github.com/fabus961/kern/commit/07f2ad6) | Implemented | Event field constraints, range continuity, compact page length and decoded byte limits |
| [Local files](https://github.com/fabus961/kern/commit/0e8b177) | Implemented | Read and write permissions, exclusive creation, key location, typed public keys and sanitized diagnostics |
| [Editor privacy](https://github.com/fabus961/kern/commit/5627ff5) | Implemented | Consent, cancellation, private reimport, ordinary tab recovery, clipboard and download acknowledgement |
| [Signed transfer](https://github.com/fabus961/kern/commit/cb59334) | Implemented | Current and older checkpoints, preconditions on the reviewed tip, exact coverage and unchanged history after a declined operation |
| [Editor policy](https://github.com/fabus961/kern/commit/cab4366) | Implemented | Digest of the executable script in both builds, Chromium and Firefox, offline checks and virtual reader |

The local suite passed 222 tests, including 20 Ledger-specific Node tests. Separate tests ran the English and German editor in Chromium and Firefox. The browser suite verified that another tab remains in Autosave while a Ledger tab is excluded. It also checked that no HTTP requests were made during the offline Ledger workflow.

For format compatibility, a disposable v1.4.0 writer recorded 68 events across two segments. The maintenance reader verified the signed transfer, matched the summaries, replayed a synthetic capture and retired the verified archive. The original reader reopened the new range and checked its predecessor. This covers a representative history. It is not a guarantee about every previously generated file.

Kern has no npm runtime dependencies. The npm advisory check reported zero known issues in the four lockfiles covering the browser, type checker, isolation tools and website tooling at review time. It does not evaluate Python tooling, the host system, newly disclosed advisories or application logic. The package check exercises the 16-file allowlist, local installation, CLI and JavaScript entry points.

## Upgrade and operating actions

1. Preserve an encrypted backup and your last independently trusted checkpoint before updating. Install the patch and verify the current range against that checkpoint. For a signed handoff use `--exact`. A newer local tail requires review before signing.
2. Keep decryption and signing keys separate from archives. The browser might place both downloads in one folder. Move the key to your own protected storage and verify a recovery copy before removing anything.
3. Check earlier ordinary workspace exports and browser backups if programs were previously opened with Autosave. Do not delete the only copy of work. The patch cannot remove past downloads, clipboard entries or cloud backups.
4. If a reader rejects a previously accepted history, preserve the original files unchanged and report a sanitized case privately. Do not re-sign unreviewed content or substitute a new public key merely to pass verification.

## Scope limits

A verified prefix covers only the signed range. Actor names, completeness, the local clock, exclusive control of the device, the legitimacy of the supplied public key and backup durability require external controls. No claims are made about the security of cryptographic primitives. The review does not cover hostile operating systems, browser extensions, compromised accounts, network filesystems or safe execution of untrusted programs.
