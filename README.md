[![Kern — Trace the logic. Test the change.](docs/assets/kern-banner.jpg)](https://kern-artificial.dev/en/)

# Kern

**Kern is an open-source, typed dataflow language.** You connect inputs, calculations and outputs in a JSON graph. Kern checks types before running the program. The runtime follows references to compute the values each output needs. People and AI agents can propose a change to one node and test its effects on the whole program.

[Try the playground](https://kern-artificial.dev/en/#playground) · [Open the editor](https://kern-artificial.dev/editor.html?lang=en) · [Learn Kern](https://kern-artificial.dev/en/learn/) · [npm](https://www.npmjs.com/package/kern-graph) · [Changelog](CHANGELOG.md) · [MIT](LICENSE)

## Install with npm

Use Node.js 20 or newer. The package is `kern-graph` and the command is `kern`. The rounding example runs three built-in tests.

```sh
npm install kern-graph
npx kern --version
npx kern ops round | npx kern test -
```

To try the CLI once, run `npx --yes --package=kern-graph kern ops round`. For a global command, use `npm install -g kern-graph`. Check `npm outdated kern-graph` and the [release notes](https://github.com/fabus961/kern/releases) before upgrading with `npm install kern-graph@latest`.

### JavaScript API

```js
import { run } from 'kern-graph'

const graph = { kern: 1, in: { x: 'num' }, let: { y: ['round', '$x'] }, out: { answer: '$y' } }
console.log(run(graph, { x: 2.4 }).out) // { answer: 2 }
```

The package has no runtime dependencies. Use [`kern-graph/client`](docs/roles/integrations/README.md) for typed editor diagnostics, `kern-graph/modules` for local bundles, `kern-graph/host` for explicit service and state bindings, and `kern-graph/schema` for JSON Schema. Package releases, language version 1, bytecode KERN 01 and state versions have separate compatibility rules.

## Try a rule in the browser

- [Restocking](https://kern-artificial.dev/en/?example=stock#playground) · A shop has 34 units on hand, nine reserved and twelve on the way. To reach 60 available units it needs 23 more. The supplier ships cartons of twelve, so the order is for 24.
- [Support routing](https://kern-artificial.dev/en/?example=support#playground) · Twelve customers are affected by an outage. Toggle the workaround to see why the ticket goes to the on-call engineer or the team lead.

## Try a boundary case

In the [upload planner](https://kern-artificial.dev/en/?example=upload#playground), change the file size from **50 MB to 51 MB**. One part becomes six. Follow the trace to see which comparison controls the result. Try 50.25 MB to catch a subtle shift in the threshold. Open the example in the editor with your inputs intact.

[Download the standalone editor](https://github.com/fabus961/kern/releases/latest/download/Kern.html) and open it locally. Try the upload example, inspect the graph and export the workspace to keep all your tabs and drafts. The [editor guide](docs/users/editor.md) explains offline storage and recovery.

## Kern Ledger

For the dedicated [Ledger npm package](https://www.npmjs.com/package/kern-ledger), run `npm install kern-ledger` and `npx kern-ledger --help`. Its JavaScript entry points are `kern-ledger`, `kern-ledger/core` and `kern-ledger/vault`. If you already use `kern-graph`, the bundled `kern ledger` command works with the same v1 history and keys. Use one writer per directory.

[Ledger and Vault source](https://github.com/fabus961/kern-ledger) lives in its own repository. Kern ships a [pinned snapshot](tools/ledger.lock.json) with the CLI, npm library and offline editor. Existing commands, imports and history files remain compatible.

Which patch changed the upload decision at 50 MB? [Kern Ledger](docs/users/ledger.md) connects checked revisions, test counts and rejected proposals in an opt-in encrypted history. Try **Ledger** in the [editor](https://kern-artificial.dev/editor.html?lang=en&example=upload) or use `kern ledger` and `kern-graph/ledger`. Compare revisions and restore one as a new event. For team review keep a signed checkpoint separately. Local files alone cannot prove that the entire history was never replaced. See the [security review and upgrade steps](docs/decisions/ledger-assurance.md).

[Ledger Vault](docs/users/vault.md) packs a signed range into one binary object. Estimate billable storage and requests offline, then optionally lock a specific version in your S3 bucket until an approved UTC date. Verify and recover by receipt. Remote operations require AWS CLI v2. Keep the keys and receipt separately.

## Run the source demo

```sh
git clone https://github.com/fabus961/kern.git
cd kern
npm run demo
```

The demo starts a loopback service. A compiled program processes three measurements and saves state between two runs. The threshold rises from 200 to 250 ms, while the mean stays at 240 ms. The final counters show **two runs and one alert**.

![Three samples average 240 ms and exceed the first threshold of 200 ms.](docs/assets/kern.svg)

## A complete program

How many 10 MB chunks does a file need? `$mb` refers to an input and `$ratio` to an intermediate result.

```json
{
  "kern": 1,
  "in": {"mb": "num"},
  "let": {
    "ratio": ["div", "$mb", 10],
    "blocks": ["ceil", "$ratio"]
  },
  "out": {"count": "$blocks"},
  "tests": [
    {"in": {"mb": 0},  "out": {"count": 0}},
    {"in": {"mb": 10}, "out": {"count": 1}},
    {"in": {"mb": 11}, "out": {"count": 2}}
  ]
}
```

[Try 127 MB in the editor](https://kern-artificial.dev/editor.html?lang=en&example=readme). Expect `{"count":13}`. This program assumes nonnegative sizes. The [upload planner](examples/upload.kern.json) adds validation and a direct-transfer threshold. Explore [all 30 operations](https://kern-artificial.dev/en/operations/) or run `npx kern ops ceil | npx kern test -`.

## Review a proposed change

In the source checkout, run

```sh
node cli.mjs slice examples/upload.kern.json mode
node cli.mjs preview examples/upload.kern.json examples/upload.patch.json
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json
node cli.mjs test examples/upload.kern.json
```

[Preview the patch in the editor](https://kern-artificial.dev/editor.html?lang=en&example=upload&patch=lt). The first command reduces the graph from eight nodes to four. The preview identifies `mode` and `partCount` as affected outputs and reports six passing tests. The [patch](examples/upload.patch.json) reverses the comparison and swaps the operands. `patch` checks the complete program and writes the new version to standard output. The last command tests the original file. See the [AI workflow](docs/ai/workflows.md) for saving and testing the proposed version.

| Safeguard | What to check |
| --- | --- |
| Type checking | Invalid references, cycles and incompatible operands fail before execution. |
| Local precondition | The target must still match the old expression. Review other changes separately. |
| Embedded tests | Check outputs and optional state transitions with reproducible mock responses. Add independent boundary cases. |
| Host configuration | The Node host controls destinations and permitted fields. The browser uses simulated responses. |

## What the evidence shows

In a [small local pilot](docs/decisions/pilot-results.md), one model solved three of eight full-program tasks in JavaScript and zero of eight in Kern. For four edits it solved three in each language. The JavaScript edits used 409 tokens in total. The [Kern patches](docs/decisions/pilot-patches.md) used 983 with a preselected slice. The [research review](docs/decisions/research-review.md) explains which tasks differed and how an incorrect patch passed earlier tests.

Try the [review exercise](https://kern-artificial.dev/review.html?lang=en). In [two synthetic search exercises](docs/decisions/rehearsals.md), Kern needed 870 input bytes and JavaScript 821. The twelve responses were fixed. These exercises provide no evidence of time or cost savings for a team. The [needs assessment](docs/decisions/needs.md), [S2 scoring](docs/decisions/study-s2.md) and [independent study protocol](docs/decisions/study.md) distinguish simulations from human observations and model runs. [Current findings and open decisions](docs/decisions/research-status.md) include negative results and simpler alternatives.

## Find your next step

| Goal | Start here |
| --- | --- |
| Write or debug a program | [User guide](docs/users/README.md) · [Language](docs/users/language.md) · [Troubleshooting](docs/users/troubleshooting.md) |
| Work with an agent | [AI guide](docs/ai/README.md) · [Prompt](AI.md) · [Machine-readable context](docs/ai/context.json) · [Schema](kern.schema.json) |
| Integrate Kern | [CLI](docs/users/cli.md) · [Services and state](docs/users/services.md) · [Bytecode and Python](BYTECODE.md) · [Load cost](docs/decisions/load-cost.md) |
| Evaluate trade-offs | [Research plan](docs/decisions/research-plan.md) · [Evaluation](docs/decisions/ADR-004-evaluation.md) · [Experimental private isolation](docs/decisions/ADR-007-isolation.md) |
| Contribute | [Contributing](CONTRIBUTING.md) · [Roles](docs/roles/README.md) · [Decisions](docs/decisions/README.md) · [Roadmap](ROADMAP.md) |
| Publish and maintain | [Releases](docs/maintainers/README.md) · [Dependency updates](.github/DEPENDENCIES.md) · [Brand guide](https://kern-artificial.dev/en/brand/) |
| Get help | [Support](SUPPORT.md) · [Private security reports](SECURITY.md) · [Governance](GOVERNANCE.md) · [Code of conduct](CODE_OF_CONDUCT.md) |

## Development

```sh
npm run docs:sync
npm run verify
npm run package:check
```

The first command rebuilds the prompt, reference, machine-readable context and offline editor. The others verify these artifacts, run the tests and install an isolated package. [Documentation maintenance](docs/ai/maintenance.md) explains the checks. Use English for all public GitHub documentation. A single `feat:` or `fix:` push starts the [release workflow](docs/maintainers/README.md) after validation.
