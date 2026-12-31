# Help with Kern

| Question | Start here |
| --- | --- |
| How can I run an example? | [User guide](docs/users/README.md) and [editor](docs/users/editor.md) |
| What arguments should I pass? | [CLI](docs/users/cli.md) and `npx kern --help` after installing `kern-graph` |
| Where do API values and counters come from? | [Services and state](docs/users/services.md) |
| How can I give the rules to an agent? | [AI guide](docs/ai/README.md) |
| How can I contribute? | [Roles](docs/roles/README.md), [contributing](CONTRIBUTING.md) and [roadmap](ROADMAP.md) |
| How do I report a vulnerability? | [Private reporting](SECURITY.md) |

## Isolate a failure

From the source checkout try

```sh
node --version
node cli.mjs --version
node cli.mjs test examples/upload.kern.json
node cli.mjs run examples/upload.kern.json examples/upload.input.json
```

Expect six passing tests and 13 parts for 127 MB. See [troubleshooting](docs/users/troubleshooting.md). If the issue remains, [file a report](https://github.com/fabus961/kern/issues/new/choose) in English with a minimal synthetic program, expected and actual output, version, operating system and steps. For a UI issue include browser, screen size and keyboard steps. Remove private input, tokens, traces, real responses, state and session data. Use the private channel for security issues.
