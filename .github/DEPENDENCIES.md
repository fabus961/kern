# R-28 · Dependency security

## Schedule and alerts

Keep **Dependency graph**, **Dependabot alerts** and **Dependabot security updates** enabled under **Settings → Advanced Security**. A [security update](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-security-updates) can open as soon as GitHub matches an advisory with a fix. These settings are independent of the [version update schedule](dependabot.yml).

Dependabot checks npm, GitHub Actions and the isolation container for routine versions at **05:17 UTC daily** including weekends. GitHub enforces a 24-hour minimum for these checks. GitHub may delay scheduled work. The [Dependency security workflow](workflows/dependencies.yml) audits npm and retries verified fixes **twice daily at 05:17 and 17:17 UTC**, on changes to the policy or npm locks on main, and on manual dispatch from main. The read-only audit runs `npm audit --package-lock-only --include=dev --ignore-scripts --audit-level=low` in the repository root, `tools/browser`, `tools/isolation` and `tools/typecheck`. A finding or registry failure fails the audit. Review the run and the repository's Dependabot alerts. An audit failure on main does not block a verified repair.

## Automatic merges

The [policy](dependabot-merge.mjs) runs on main after successful PR checks and retries pending PRs during scheduled checks. The job uses a short-lived repository token, checks out trusted main only and reads candidate files as data. It requires an open same-repository Dependabot PR, a verified bot commit directly on the current main revision, a successful latest run of the project's PR workflow on that exact head and a clean merge. It rechecks CI, the PR and main before requesting a squash merge with the expected head SHA. One successful merge ends the pass. Other branches need fresh checks on the new base.

- Runtime pins allow stable patches only. Stable tooling patches and minor updates from 1.0 onwards qualify. Before 1.0, only patches qualify. Keep the package paths, registry origins, integrity format and install-hook restrictions intact. Only the existing manifest and its lockfile in one directory can change together.
- A lockfile-only transitive update must remove a reviewed advisory. The [GitHub Advisory Database](https://docs.github.com/en/rest/security-advisories/global-advisories) must report no reviewed advisory affecting any changed target version. A failed lookup stops the operation.
- Review major releases, prereleases, new packages or hooks, workflow edits and container changes manually. A failed, stale, unsigned or blocked PR stays open. Inspect failed checks, rebase with Dependabot and rerun CI. Do not bypass repository protections.
- Run `node --test .github/dependabot-policy.test.mjs` to exercise simulated requests, including retries, rejected updates and a changed base. To revert a regression, revert the squash commit, repeat the tests and review the reopened exposure before deployment.

## R-28 · Runtime security releases

Graph has no npm runtime dependencies today. Its root lock tracks the package separately from the browser, type checker and isolation tools. Adding a runtime package requires a reviewed change and an exact version. A standalone Ledger release never replaces the bundled snapshot. Follow the [import procedure](../docs/maintainers/README.md#l-18--import-a-ledger-revision) for shared source changes.

After a successful merge and at each scheduled or manual sweep, a read-only [check](../tools/security-patch.mjs) compares the public manifest against the current stable tag. It matches the changed pin to a merged same-repository Dependabot PR and compares the two merged manifest blobs with the signed bot revision. The old version must have an active reviewed GitHub advisory and the patch target must have none. A failed lookup stops the check. Tooling, a routine upgrade, a reverted change or a private [lockfile-only fix](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/) cannot trigger publication. If the vulnerable code is transitive, review the upstream release and change the shipped parent pin or prepare an explicit verified fix.

Only [the release workflow](workflows/verify.yml) publishes. A separate job can dispatch it on main and has no publishing identity. See [the release procedure](../docs/maintainers/README.md) for the changelog, verification, website synchronization and recovery steps.
