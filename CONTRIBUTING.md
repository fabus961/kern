# Contributing to Kern

Write public GitHub documentation, templates, commit subjects and release notes in English. Keep the editor and website bilingual. Follow the [code of conduct](CODE_OF_CONDUCT.md) and use the [private reporting route](SECURITY.md) for security issues.

## Scope a change

Start with the [roadmap](ROADMAP.md), [role guide](docs/roles/README.md) and [decisions](docs/decisions/README.md). Describe a specific need, the current result, an independent expected result and the smallest change that would satisfy it. Reproduce a defect before fixing it. For a feature, explain alternatives and effects on existing programs. Follow [AGENTS.md](AGENTS.md) for automation.

## Run locally

Use Node.js 20 or newer. The runtime has no npm dependencies. The release suite also uses Python 3.10 or newer. Optional browser, isolation and TypeScript tools have separate lockfiles.

```sh
git clone https://github.com/fabus961/kern.git
cd kern
git switch -c fix/monitor-threshold
node --version
npm run verify
```

An optional [pre-commit hook](docs/ai/maintenance.md) checks staged files. Preserve any existing hooks.

| Area | Sources | Focused checks |
| --- | --- | --- |
| Language and types | [Runtime](src/kern.mjs), [schema](kern.schema.json) | `node --test test/runtime.test.mjs test/properties.test.mjs` |
| Compiler and bytecode | [Format](BYTECODE.md), [codec](src/codec.mjs) | `node --test test/codec.test.mjs test/vm.test.mjs` |
| CLI, HTTP and storage | [CLI](cli.mjs), [host](src/host.mjs) | `node --test test/cli.test.mjs test/host.test.mjs test/integration.test.mjs` |
| Editor | [Template](web/index.html), [logic](web/app.js), [CSS](web/style.css) | `node --test test/editor.test.mjs` and [browser checks](docs/users/editor.md) |
| Manuals and AI | [Handbook](docs/users/README.md), [AI guide](docs/ai/README.md), [prompt](docs/ai/prompt.md) | `npm run docs:check` |
| Dependencies | [Policy](.github/DEPENDENCIES.md) | `node --test .github/dependabot-policy.test.mjs` |

## Submit a pull request

```sh
npm run docs:sync
git diff --check
npm run verify
npm run package:check
git status --short
```

For VM, host or example changes also run `npm run demo`. Review the generated files, then commit them with the relevant inputs. Keep synthetic fixtures, reproducible steps and failures in the report. Exclude credentials, personal data and real service responses. Link the issue or task ID and describe any migration and recovery steps. Confirm your contribution can be distributed under the [MIT license](LICENSE).

## Releases

A squash title or direct push to `main` determines the release. Use one `feat:` per feature, `fix:` for a correction or `perf:` for a performance fix. For incompatible changes use `feat(scope)!:` and a separate `BREAKING CHANGE:` line describing migration. Use `docs:` for documentation and `chore(deps):` for tooling. Review the [release procedure](docs/maintainers/README.md) before merging. Wait for the bot and pull with `git pull --ff-only` before the next change.
