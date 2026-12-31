# Maintaining the AI documentation

[AI guide](README.md) · [Generator](../../tools/docs.mjs) · [Tests](../../test/docs.test.mjs)

## Edit the source

| Inputs | Generated output | Checks |
| --- | --- | --- |
| [Prompt template](prompt.md), runtime catalog and schema | [AI.md](../../AI.md) | Required fields, types, signatures, limits and a complete example |
| CLI help, API exports and fixtures | [Reference](reference.md) | Execution from source, bytecode and the CLI with local fixtures |
| Runtime, host, CLI, schema, package and editor | [context.json](context.json) | Entry points, exports, version axes, expected results and input checksums |
| UI sources, VM, prompt, license and examples | [Kern.html](../../Kern.html) | Byte-for-byte comparison with a clean build |

Keep public documentation in English. Edit inputs and regenerate. Generated files contain no build timestamps. An unchanged checkout should produce identical outputs on supported platforms.

```sh
npm run docs:sync
npm run docs:check
npm run verify
npm run package:check
```

The first command writes the four outputs. `npm run build` does the same. The second command compares them without writing. Verification runs the checks and test suite, including negative tests against a temporary copy. The package check installs the tarball into an empty project and verifies the CLI and import paths.

## On each commit

If the clone has no existing hooks, enable the optional [pre-commit hook](../../.githooks/pre-commit) with `git config --local core.hooksPath .githooks`. With every change staged, it updates and stages the four generated files. When sources have additional unstaged or untracked changes, it checks a copy of the index. In that case regenerate locally and stage the intended files again. Preserve any previous hooks. Remove this local setting with `git config --local --unset core.hooksPath` if you added it here.

## Pull requests and releases

The [verification workflow](../../.github/workflows/verify.yml) runs read-only checks on pushes, pull requests and manual runs. Stale files fail the build. Inspect the diff, including the editor, before committing. The [release procedure](../maintainers/README.md) covers the separate jobs for versioning, publication and deployment checks. For tool upgrades use the [dependency policy](../../.github/DEPENDENCIES.md).

## Editorial checks

The generator verifies local Markdown links and fenced JSON. It compiles complete programs and runs their tests. Check external URLs, explanations, examples in other languages and shell commands separately. A checksum identifies drift but cannot explain a semantic change.

For every changed interface, check the [user guide](../users/README.md), generation prompt and diagnostic path against independent expected results. Include relevant changes in the [changelog](../../CHANGELOG.md). Record design changes in [decisions](../decisions/README.md) and update the [roadmap](../../ROADMAP.md). Check the corresponding website pages, example links and downloadable editor.
