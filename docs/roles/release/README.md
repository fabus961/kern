# Release engineering

[All roles](../README.md) · [Roadmap](../../../ROADMAP.md) · [Governance](../../../GOVERNANCE.md)

**R-27, R-28** · Verify package scope, versions, CI, provenance, tag, release assets and website handoff.

## Release checklist

1. Confirm scope and the English release subject with the maintainer. Check the [release procedure](../../maintainers/README.md) and [dependency policy](../../../.github/DEPENDENCIES.md). A tool-only change needs no npm release.
2. Run `npm run verify`, `npm run package:check` and `npm run release:check`. Verify the archive contains the intended files, no credentials and only approved exports. Check both the source and installed CLI in an empty consumer.
3. Watch the original contribution and bot-created release commit. Only the publish job may request an npm OIDC identity. Stop on a stale commit, failed browser or native checks, wrong package identity, unverified files or an unexpected registry response. Never fall back to personal credentials in CI.
4. Verify the npm version, GitHub tag, changelog, source, editor, checksums and published links in both languages. Record the package integrity, repository SHAs and workflow run URLs in the handoff. If they differ, follow the documented recovery path.

**Handoff** · Give Maintainers exact revisions and installation results. Stop on mismatched artifacts or an unverified release.

## R-28 · Runtime dependency fixes

Check the [automated release](../../maintainers/README.md#r-28--automatic-runtime-security-patches) against the last stable package. Verify the signed bot PR, changed public pin, advisory links, production audit and release notes. Check both package links on the website. Escalate a lockfile-only repair that leaves users exposed.

## L-12 · Ledger distribution

Review the [control record and operator steps](../../decisions/ledger-assurance.md). Keep key material, bundles and temporary diagnostics out of Git and package artifacts. Check the generated script policy in the editor and hosted copy. Confirm the trusted publishing workflow, tagged archive and actual download before changing the website package reference.
