# Releasing Kern

[Role directory](../roles/README.md) · [Governance](../../GOVERNANCE.md) · [Documentation](../ai/maintenance.md) · [Dependency policy](../../.github/DEPENDENCIES.md)

## R-27 · One release per feature

Publish the public [kern-graph](https://www.npmjs.com/package/kern-graph) package from [verify.yml](../../.github/workflows/verify.yml). The CLI stays `kern`. Before merging, review the exact diff, compatibility, release scope and user-facing English subject. A release-eligible push to `main` authorizes publication once the checks pass. Use a single squash commit for each feature. Use `feat:` for an addition, `fix:` for a correction or `perf:` for a performance improvement. A scope in parentheses is optional. Wait for its release before merging another feature.

| Commit on main | Example starting at 1.3.2 |
| --- | --- |
| `feat(cli): Show the result type before running` | 1.4.0 |
| `fix(client): Report the location of a missing node` | 1.3.3 |
| `perf: Reduce allocations when loading a graph` | 1.3.3 |
| `feat!: Replace the legacy call` with a blank line and `BREAKING CHANGE: Use the new call and keep a copy for rollback` | 2.0.0 |
| `docs: Clarify an example`, `chore(deps): Update test tooling` | No publication |

**Automatic path.** [The planner](../../tools/release-step.mjs) inspects pending commits since the reachable stable tag for the current version. This retains a pending feature across a later documentation push. It rejects multiple features in one automatic release. A change to package source without a release signal fails the plan. Conventional subjects become public changelog text. Use `!` before the colon after an optional scope, and include a separate single-line migration footer for every breaking change. Keep secrets, private cases, Markdown markup and internal notes out of the subject.

1. Verification checks the contribution on Node 20, 22 and 24, package installation, type declarations, browser behavior, Orca and isolation. A superseded main revision skips planning. The newer revision checks for pending changes since the stable tag. A stale release or failed verification blocks publication.
2. The bot advances the version, prepends an English changelog section, regenerates the AI documentation and offline editor, repeats the local checks and pushes `release: X.Y.Z` as a fast-forward. It explicitly dispatches a second verification run for the release commit. [GitHub documents the token trigger rules](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).
3. Only the publish job has `id-token: write`. [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) uses the GitHub-hosted runner's OIDC identity for `fabus961/kern` and `verify.yml`. No human password, OTP or long-lived npm token is needed on routine runs. Keep 2FA on the owner account. The initial 1.3.0 upload used a personal login before [trust configuration](https://docs.npmjs.com/cli/v11/commands/npm-trust/). Changing this binding or recovering the account can require owner authentication. Never paste secrets into a PR or log.
4. The root manifest stays private. The [builder](../../tools/npm-package.mjs) packs an explicit list of 19 files into a separate directory and tests an offline consumer. Only the verified tarball goes to npm, with provenance for CI releases. The [registry check](../../tools/npm-registry.mjs) compares the version, repository, SHA-512, file list and each payload against the build. After upload CI retries reads at ten-second intervals for up to twelve minutes of waiting while version, latest and archive converge. It never replaces a published version.
5. The release job creates the annotated `vX.Y.Z` tag and [GitHub release](https://github.com/fabus961/kern/releases) with notes, npm archive, source archive, `Kern.html`, verification report and SHA-256 checksums. Pull the bot commit with `git pull --ff-only`. Confirm that the tag resolves to it and that `npm view kern-graph version` and an installation in a clean project agree.
6. The [website workflow](https://github.com/fabus961/kern-website/actions/workflows/npm.yml) checks twice per hour. It matches npm with the public tag, stable GitHub release and tarball hashes, rebuilds both languages and tests the release before pushing to the hosting branch. Check the [installation section](https://kern-artificial.dev/en/#install) and [German page](https://kern-artificial.dev/#install). The Sites mirror uses a separate build, domain-specific metadata and deployment. Keep private operator data out of Git.

**Edited notes.** Before committing use `npm run release:feature -- "Title" "User-visible change"`, `release:fix` or `release:major`. Explain migration and rollback for a major release. Review and include the manifest, root lockfile, changelog, generated files and code together. A valid explicit bump skips the bot's version increment. Avoid a second version bump for the same change.

**Publish preflight.** Run `node tools/npm-registry.mjs --dry-run` before publishing. The same offline check runs in CI and immediately before upload. Pass npm an absolute tarball path. A bare `dist/name.tgz` can resolve to a GitHub repository. Check the name, version, file and integrity against the pack result. The preview uses a fresh temporary cache and no GitHub OIDC identity. This avoids duplicate-version errors from cached metadata when testing an older release. Only the live upload uses the normal credential flow.

**Recovery.** Inspect the failed job and the registry before retrying. If the exact release commit remains at the tip, rerun its failed workflow. When the version bot pushed but dispatch failed, start `verify.yml` manually at that release commit. If the publication script itself needs correction and both the npm version and the Git tag are absent, fix the script, repeat the preflight and push a commit with the exact subject `release: X.Y.Z` for the pending version. This triggers verification and publication without incrementing it again. A published version with matching bytes can proceed to tagging without another upload. Never force-push, move a tag or reuse a version for different content. If npm rejected the identity, verify the repository, workflow filename and publish permission with the account owner. A wrong package needs a higher corrective release. Consumers can return to `npm install kern-graph@VERSION`. For a missed deployment rerun the website workflow and inspect hosting independently.

## R-28 · Automatic runtime security patches

A merged Dependabot patch to a published runtime dependency can trigger a release without a `fix:` subject. Follow the [dependency policy](../../.github/DEPENDENCIES.md). The [security workflow](../../.github/workflows/dependencies.yml) explicitly starts `verify.yml` because [a merge with the job token does not trigger a push workflow](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow). The twice-daily sweeps retry an outstanding change against the stable tag. The release plan checks the evidence again on the actual main revision. A later documentation push keeps the fix eligible.

The version job increments the patch, updates both manifests and writes an English changelog entry with the package, affected and fixed versions, advisory links and Dependabot PR. A pending feature or fix keeps its normal version step and includes the security notes. The new release revision must pass CI and a production npm audit before trusted publishing. Verify the npm archive, release notes, annotated tag and checksums. The [website workflow](https://github.com/fabus961/kern-website/actions/workflows/npm.yml) checks twice an hour and updates the verified package and changelog in German and English. Graph releases also refresh the generated AI documentation and offline editor. A Ledger-only release preserves those pins.

Rehearse with `node --test test/security-patch.test.mjs .github/dependabot-policy.test.mjs`. These tests use disposable Git histories and simulated GitHub responses. For recovery check the tag and registry first. Before the version commit, rerun the dependency workflow on main. After that commit rerun the failed release job at the same revision. Never create a second bump to retry an upload.

### First automated publication

For 1.3.1 the [feature and fix workflow](https://github.com/fabus961/kern/actions/runs/52990748958) created the version and changelog. The [first publish attempt](https://github.com/fabus961/kern/actions/runs/52991456542) failed before upload because npm interpreted a relative file name as a Git repository. The [corrected workflow](https://github.com/fabus961/kern/actions/runs/52992241235) published [kern-graph 1.3.1](https://www.npmjs.com/package/kern-graph/v/1.3.1) from `f68c1a314a7012abe47332c44edda46d4d60f6c7` using OIDC. The [registry attestation](https://registry.npmjs.org/-/npm/v1/attestations/kern-graph@1.3.1) identifies `.github/workflows/verify.yml` on `main` and that run. Routine publication required no interactive login or OTP.

The first registry verification timed out after five minutes. Rerunning the failed job verified the existing package without another upload. The version endpoint, `latest` and the archive can become visible at different times. A cached HTTP 404 can persist even after metadata appears. Wait for the ordinary download URL to work and verify the bytes before linking the version on the site. Never repeat an upload merely because a cache is behind.

## Preflight

Use a fresh clone. Record the commit and check unresolved regressions, format changes, [roadmap](../../ROADMAP.md) and [changelog](../../CHANGELOG.md). Check package version, language `kern:1`, KERN 01 and state versions separately. Document migration, rollback, limitations, platforms and source provenance.

```sh
git rev-parse HEAD
node --version
node cli.mjs --version
npm run docs:check
npm run verify
npm run package:check
npm run demo
npm run release:check
git status --short
```

## Verify the source archive

[Archive verification](../../tools/release.mjs) checks the last commit only. It validates paths, creates two identical Git archives, verifies SHA-256 and tests a temporary extraction including documentation, editor, bytecode, state migration and the HTTP demo. Python 3 must be available as `python3`. Every test must run and pass. Save a new archive with `npm run release:check -- ../kern-candidate.tar`. Existing files are preserved. Keep the report with the commit, test count, files, versions, platform and digest. Compare the digest through a separate trusted channel when distributing the archive.

## Offline editor

Test the downloaded HTML in Chromium and Firefox without network access. Check 50, 50.25 and 51 MB, two monitor runs, session export and restoration, reset, drafts, keyboard navigation and a narrow viewport. Record browser versions. Follow the [browser instructions](../users/editor.md) to install the test tools separately.

```sh
npm run verify:site -- https://kern-artificial.dev
```

Compare the embedded commit with the intended checkout. Check runtime, codec, AI prompt and editor bytes. For an extracted archive compare the reported commit manually. Retry after cache propagation. If the mismatch persists, inspect both the pinned website revision and the deployed files.

## Archive contents and provenance

Review the [MIT license](../../LICENSE), file origins, permissions and attribution. Exclude private sessions, keys, local state and real responses. The only approved service fixture uses a checked loopback address. Check the optional TypeScript, browser and isolation locks, package sources, integrity and license metadata. Review additional licenses separately when distributing containers or installed tooling. The [README banner](../assets/kern-banner.jpg) must match `dist/assets/brand/repository.jpg` in [kern-website](https://github.com/fabus961/kern-website). Record both revisions.

## Upgrading to 1.2.0

Back up open programs, sessions, patches and the previous HTML. Export the workspace when moving between devices or versions. Browser storage depends on the profile and location. Compare inputs and state after opening the new file. Test both languages and the website download. Before rolling back, export current drafts. Version 1.1 cannot read the new workspace or its history.

## Upgrading to 1.1.0

Keep sources with tests, state and a working checkout. Install separately and run `node cli.mjs test examples/upload.kern.json` and `npm run demo`. Use mocks first. Language 1, KERN 01, session 1 and existing state 1 stay readable. For instance binding, run `state-check` then `state-migrate` to a **new** version 2 file. On failure stop, restore the prior directory and state copy, and reconcile later writes and external actions individually. Never replay a write automatically.

Research tooling and isolated sessions remain experimental. A package release says nothing about model quality or public execution of untrusted programs.

## L-18 · Import a Ledger revision

The [standalone package](https://www.npmjs.com/package/kern-ledger) has its own [release procedure](https://github.com/fabus961/kern-ledger/blob/main/RELEASING.md). Verify both package versions independently on the website. Do not introduce a dependency from `kern-graph` back to `kern-ledger`.

The authoritative [Ledger and Vault repository](https://github.com/fabus961/kern-ledger) runs independently against a locked release of the Kern runtime. It owns the files in [the import manifest](../../tools/ledger.lock.json). Keep these paths in the main repository as a checked distribution snapshot. This lets source archives, the offline editor and the npm package work without a submodule, network access or a circular package dependency. The standalone runtime adapter and CLI shell stay upstream. The browser UI and browser integration tests stay here.

1. Make and test changes upstream first. Verify CI, the public commit, format compatibility and the recovery drill for storage changes. In a clean Kern checkout use an adjacent Ledger clone. Inspect its diff and supply the full reviewed commit ID. A branch name is not accepted.
2. Run the following from the Kern root. The importer reads committed blobs from a fixed file list and refuses to replace a modified snapshot. Review file-list changes in the importer and attributes explicitly.

```sh
npm run sync:ledger -- ../kern-ledger REVIEWED_COMMIT
npm run verify:ledger -- ../kern-ledger
npm run docs:sync
npm run verify
npm run package:check
node tools/browser/ledger.mjs
```

3. Commit the pin, changed snapshot files, host adaptations and generated outputs together. Follow the feature or fix release policy for actual runtime changes. A repository-only change keeps the current npm version. CI fetches the exact upstream Git objects and compares all files. The ordinary local checks, source archive and package builder check SHA-256 digests offline.
4. Update the [website](https://github.com/fabus961/kern-website) from that Kern revision. Verify its Ledger source links and cost module. To roll back, reimport the previous reviewed commit, rerun the same checks and verify history compatibility before release. Never roll back operator data automatically.
