# How Kern makes decisions

[@fabus961](https://github.com/fabus961) owns project decisions. Contributions and reasoned objections are welcome. [Roles](docs/roles/README.md) define responsibilities. A role grants no account, write access or approval rights.

## Proposing a change

| Change | Route | Evidence |
| --- | --- | --- |
| Typo, example or narrow correction | Pull request | Inspectable diff and focused check |
| Behavior bug | Reproduction and fix | Independent expectation and regression test |
| Feature | Use case and proposal | Value, scope, alternatives and verifiable acceptance criteria |
| Language, bytecode or host permission | [Decision record](docs/decisions/README.md) | Compatibility, data flow, risks and migration |
| Security concern | [Private report](SECURITY.md) | Impact and a safe reproduction |

Use consistent criteria for alternatives. Record unresolved objections and their consequences. The owner decides whether to accept, defer, merge or release a change. Revisit decisions when new evidence arrives. Preserve the earlier reasoning and document the new evidence.

## Review and publication

[CODEOWNERS](.github/CODEOWNERS) lists the project owner. Check branch rules separately. Follow [CONTRIBUTING](CONTRIBUTING.md) and review the exact source, tests, known limitations and compatibility impact. Track package version, language version, binary format and persisted state independently. The [roadmap](ROADMAP.md) sets priorities without promising dates.

Merging or pushing a release-eligible change to `main` authorizes the [automated release procedure](docs/maintainers/README.md). Only narrowly scoped [tool updates](.github/DEPENDENCIES.md) may merge under the documented policy. Neither action authorizes a study, a new use of participant data, a public execution service or a public research claim. Study approval and publication of findings require separate decisions and independent reviews.

The [code of conduct](CODE_OF_CONDUCT.md) and [MIT license](LICENSE) apply to contributions.
