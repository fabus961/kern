# Security and private reporting

**Keep vulnerabilities, reproductions and sensitive details out of public issues, comments, pull requests and attachments.** Test only on your own local systems using synthetic data.

## Contact the project privately

1. Check [GitHub Security](https://github.com/fabus961/kern/security) for **Report a vulnerability**. Use it if available.
2. Otherwise request a private channel in a [blank issue](https://github.com/fabus961/kern/issues/new). A neutral request is enough. “How can I contact the project owner privately?”
3. Wait for the [owner](GOVERNANCE.md) to confirm the channel. Withhold affected components, filenames, descriptions and public links to evidence until then.

Include the version or commit, environment, expected behavior, observed impact and a minimal synthetic example in your private report. Remove real tokens, internal addresses, personal information and original records. Coordinate follow-up privately. The project makes no response-time guarantee.

## Trust boundaries

- A graph declares API names, response paths and types. The [Node host](src/host.mjs) chooses destinations. Review each configuration and allow only required fields. Custom service functions receive a copy of all inputs.
- All bound, declared services can run before evaluation. A failed calculation cannot undo an external action. Prefer `--mock` during testing.
- Inspect outputs, tests, traces, sessions, slices and model inputs before sharing. Store state files in a trusted directory.
- Untrusted programs require host-level limits on access, time and memory in addition to types and VM budgets. The experimental [isolated runner](docs/decisions/ADR-007-isolation.md) is for private single-tenant processes. Keep transport, Docker control and batch capabilities with the trusted host. Independent operational review and approval for a public service remain open.
- Only the [release workflow](.github/workflows/verify.yml) publishes via npm trusted publishing. Never commit registry credentials. Read the [update policy](.github/DEPENDENCIES.md) before changing privileged automation.

See the [user guide](docs/users/README.md), [host decision](docs/decisions/ADR-003-host.md) and [changelog](CHANGELOG.md). Historical releases carry no guarantee of future maintenance.

## Ledger reports

See the [Ledger review, evidence and upgrade steps](docs/decisions/ledger-assurance.md). Review the [threat model](docs/decisions/ADR-008-ledger.md). Reproduce with synthetic programs and freshly generated disposable keys only. Never include a real archive, signing key, encryption key, service response or participant data. Report unexpected acceptance of altered history, incorrect recovery, accidental disclosure or a bypass of explicit consent through the private reporting channel above.

For [Vault](docs/users/vault.md), use a trusted AWS CLI, isolated identities and separate custody of receipts and keys. Do not include bucket names, account IDs, plans, receipts, version IDs, AWS configuration or signed archives in reports. Test with disposable synthetic data only. Review [the storage trust boundary](docs/decisions/ADR-009-vault.md).
