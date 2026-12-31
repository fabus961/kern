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
| Browser persistence | Exclude Ledger tabs from Autosave, ask before removing an ordinary backup or exporting unencrypted data and keep the unsaved indicator until acknowledgement. Check failed imports, cancellation and retention of an unrelated tab in [Chromium and Firefox](../../tools/browser/ledger.mjs). |

Keep controls and tests together. Run `node --test test/ledger*.test.mjs`, `npm run bench:ledger` and `node tools/browser/ledger.mjs`. Compare the packed CLI and module with the same revision. Keep operational reports private under [the reporting policy](../../SECURITY.md).

## Scope limits

A verified prefix covers only the signed range. Actor names, completeness, the local clock, exclusive control of the device, the legitimacy of the supplied public key and backup durability require external controls. No claims are made about the security of cryptographic primitives. The review does not cover hostile operating systems, browser extensions, compromised accounts, network filesystems or safe execution of untrusted programs.
