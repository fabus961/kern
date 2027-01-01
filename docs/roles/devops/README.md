# Build and infrastructure

[All Roles](../README.md) · [Scripts](../../../package.json) · [Build](../../../tools/build.mjs) · [Test Run](../../../tools/verify.mjs)

You keep the locally generated offline file and tests reproducible in the project. Start from the project root with a Node.js version supported by `engines.node`. Distinguish between checking the existing state and a deliberate update.

## Assignment after 1.2.0

**[R-09, R-10](../../../ROADMAP.md#work-plan-after-120) · Reproduce a run and interrupt it safely**

Check the [local protocol](../../decisions/rehearsals.md#resume-after-process-termination) including concurrent processes using `node tools/study/queue-verify.mjs`. Record commit, runtime, model digest, parameters, random seed, tool states, and budget. Simulate local abort before and after a start marker. Verify that no request runs twice and every scheduled attempt appears in the result.

**Handoff** · Give Methods a sanitized manifest and local reproduction commands. Unknown versions or missing attempts block evaluation. Keep model text, participant data and secret references out of CI artifacts.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## Review a Contribution

```sh
node --version
npm run docs:check
npm run verify
```

Check the submitted state first. If generated files are outdated, this reveals which source and build have diverged.

## Update Generated Files

After an intentional source change, generate `npm run build` and `npm run docs:sync` via the same [script](../../../tools/docs.mjs) for the generated documents and offline file. Either command suffices.

```sh
npm run docs:sync
npm run verify
git status --short
```

Check changes before handover. A second identical generation run should leave content unchanged. The [Demo Script](../../../tools/demo.mjs) uses a local network connection and a temporary directory. Report missing prerequisites separately from technical test errors.

Keep contribution notes [contribution hints](../../../CONTRIBUTING.md) and [documentation](../documentation/README.md) current for changed versions, commands, or output files. Notify the [maintainers](../maintainers/README.md) of the checked environment and remaining deviations.

## Current responsibilities

**R-09, R-10, R-25, R-28** · Keep builds reproducible, check lockfiles and isolate runners. Give Release Engineering verified builds and Operations deployment procedures. Escalate stale or skipped jobs.

**L-13 to L-17** · For [Vault](../../users/vault.md), isolate test storage from real profiles. Check conditional creation, compliance retention and recovery by version ID. Hand the operator a reviewed cost model, expiry alerts and the restore drill. Keep bucket management and credentials outside Kern.

## R-28 · Dependency checks

Follow the [dependency policy](../../../.github/DEPENDENCIES.md) across the four repositories. Check both daily runs and any open Dependabot alerts. Escalate a missing fix, an unavailable advisory service or a blocked pull request to Security. Confirm the installed version separately for deployments and published packages.
