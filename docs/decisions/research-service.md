# Preparing the research service

[Roadmap](../../ROADMAP.md) · [Previous findings](research-status.md) · [Interview guide](needs.md) · [Practice](rehearsals.md)

**R-14 · Scope**. Kern, the editor and local practice work without a survey. The public preview processes examples in the browser. The separate service is restricted to synthetic rehearsals. Completing a rehearsal provides no evidence about usefulness.

## Tasks and Acceptance

| Step | Responsibility | Evidence |
| --- | --- | --- |
| R-14 | Product, Methods, Data Privacy | Describe purposes, risks, and locks in advance |
| R-15 | Operations | Separate database, versioned migrations, locked start |
| R-16 | Security and Community | Test consent, invitation limits, withdrawal, duplicate submissions and cancellation |
| R-17 | Website and Accessibility | Check German and English paths including data privacy on narrow screens with keyboard |
| R-18 | Methods | Eight synthetic slots, balanced assignment, separate practice, timeout and resume checks |
| R-19 | Operations | The study lead controls invitations and pauses. Analysts receive reports only. Require two factors for both roles. |
| R-20 | Methods | Reproduce versioned report from completed cases. Account for missing cases, counterexamples, and revocations. |
| R-21 | Operations and Privacy | Verify retention, encrypted backups and reapplication of deletions after restoration |
| R-22 | Security and Quality | Negative API tests and full browser test on an empty test installation |
| R-23 | Project owner | Document approvals separately. Incomplete check locks the survey. |
| R-24 | Editorial, Independent Review | Show limits of previous measurements on the website. No automatic publication. |
| R-25 | Operations | Deliver separate entry and check MySQL migration without old data. |
| R-26 | Operations and Security | Check server process, database, two-factor login, logout, and locked start at target |

## R-23 · Launch checklist

**Blocked.** All three studies are paused. A green build confirms a synthetic rehearsal. Each row below needs a dated decision and private evidence before anyone may collect real responses.

| Owner | Required evidence |
| --- | --- |
| Project owner | Audience, voluntary participation, withdrawal and complaint procedure |
| Privacy | Purpose, legal basis, versioned notice and consent, rights, recipients, storage, retention, access and deletion. Verify the contact route. |
| Operations | Provider agreements, network separation, encryption, key rotation, individual access, abuse controls and log review including the provider |
| Operations and Security | Target recovery and re-deletion drill including exports, incident response, alerting and independent assessment |
| Product and Methods | Separate exploratory feedback, interviews and controlled review. Select R-08 tasks only after confirming the use case and baseline through R-04. |
| Independent domain review | Fresh hidden tasks, independently calculated results, concealed allocation and frozen protocol |
| Methods and Accessibility | Independent replication, missing-data and interruption plan and accessibility review |
| Project owner | Explicit decision for the named purpose, protocol, commit, deployment, period and person authorized to stop collection |

The private operations repository holds the working checklist in `LAUNCH.md`. Store evidence separately with restricted access. Approving a study and publishing findings require separate decisions. Recheck small groups and differences between reports before publication.

## Which question belongs where?

- **Need**. Ask about the last rule change and the preceding four weeks before presenting Kern. Accept only predefined categories and bounded integers. Unmoderated responses are exploratory. Count only five moderated conversations across at least two teams under the [R-04 interview protocol](needs.md). Sending an invitation is not evidence that a conversation took place.
- **Feedback**. Ask about the area, clarity and obstacle separately from need. Do not infer false approvals or link sessions.
- **Review**. Use invitations, two methods, both orders and two task sets. Distinguish timed work, help, practice, justification and abandonment. Retire public tasks from evaluation. R-08 requires a confirmed use case, fresh hidden tasks and independently calculated expected results.

## Threats and Limits

1. **Reidentification**. Exclude names, contacts, original programs, free text, files and browser identifiers. Keep invitation distribution separate. Even categories, timings and team codes can identify a person. Review small groups and differences from earlier reports before publishing aggregates.
2. **Input and replay**. Enforce field allowlists, size and rate limits and same-origin requests. Keep codes out of URLs. Store only digests of single-use participation codes. The server validates progress, assigns tasks and measures time.
3. **Access and loss**. Exclude response data from application and proxy logs. Require encryption in transit and at rest before external operation. Separate roles, use short-lived sessions and keep keys outside Git. If compromise is suspected, pause collection, revoke affected access and review impact and reporting obligations with the owner. Preserve withdrawal.
4. **Retention**. Rehearsal targets are 24 hours for interrupted sessions, up to 90 days after study completion for finished records and seven days for security events. Apply the same deadlines to exports. Reapply deletions after restoring a backup and before reopening.
5. **Launch**. Before collecting real data, review purpose, legal basis, consent, contact, rights, recipients, hosting, retention, processing agreements and risks. Document restoration tests, security review, independent domain approval and the explicit decision covering one protocol version. The rehearsal grants none of these approvals.

## R-25 · Hosting and MySQL

The study site in [English](https://research.kern-artificial.dev/en/) and [German](https://research.kern-artificial.dev/) links to the preview, findings and privacy information. The static page stores no answers. The [imprint](https://kern-graph.fabus961.chatgpt.site/impressum/) identifies the responsible party. Send privacy questions to [research@kern-artificial.dev](mailto:research@kern-artificial.dev). Keep answers, credentials and deletion codes out of email.

The isolated lab uses Node 26 Alpine and MySQL 26.10 with InnoDB. On 31 December 2026 a fresh project passed two migrations, both browser flows, the restore drill and the blocked launch check. The new project-scoped `mysql2610` volume leaves the 8.4 `data` volume untouched. Stop the old lab, retain the original checkout and volume together and initialize a fresh synthetic lab. Never attach an old database directory to the new server. See the [supported upgrade paths](https://dev.mysql.com/doc/refman/26.10/en/upgrade-paths.html). Hosted runtime and database versions are separate. The migration starts with an empty database. Repeated migrations leave study status unchanged. Tests cover concurrent sign-ins, one-time codes, expiry and restoration after withdrawal. The deployed environment requires its own checks. Keep credentials outside Git and the public document root.

## R-26 · Separate Node.js Service

The [Service Status](https://research.kern-artificial.dev/healthz) shows technical readiness and the lock for real data. The setup on the subdomain was tested with Node.js 24 and its own MySQL schema. All three studies were paused. Both roles could log in with keys and one-time codes. Session cookies were restricted to HTTPS and invalid after logout. No study answers were entered at the target.

Use the hosting provider’s Node.js environment for configuration and separate secrets for passwords and key material. Expose only the public directory and application routes. The `closed` mode blocks new starts and submissions while [withdrawal](https://research.kern-artificial.dev/forschung/datenschutz/) remains available. Run complete rehearsals against an isolated database. Restoration on the target host and independent R-23 checks remain open.

## Status of Implementation

The [German preview](https://kern-artificial.dev/forschung/) and [English preview](https://kern-artificial.dev/en/research/) run on both domains. The eight practice and privacy pages are excluded from the sitemap. Forms send no answers. The [source](https://github.com/fabus961/kern-website/blob/main/tools/research.mjs) and [browser test](https://github.com/fabus961/kern-website/blob/main/tools/research-browser.mjs) are separate from the study service.

**R-15 to R-20** · Place `kern-website` next to `kern-research`. Use an empty test environment with Node.js 24.12+ and Docker Compose. Use synthetic inputs and disposable credentials only.

```sh
cd kern-research
npm ci
node init.mjs
node checks/lab-volume.mjs
docker compose up -d --wait db
npm run migrate
npm run gate
npm test
npm run drill
npx playwright install --only-shell chromium firefox
npm run e2e
npm run e2e:hosted
```

Both browser tests use loopback. The second runs the standalone Node.js application behind a local HTTPS proxy. The API writes data to MySQL with consent for `demo-1`. Studies start paused. Management and analysis use separate keys and one-time codes. The service embeds public R08-2 tasks. The internal `kern-report-1` JSON report excludes individual records. Timing starts at the request for the task sheet and includes transfer. Measure the difference from the display timestamp before any field comparison.

**R-21 and R-22** · Local recovery from the encrypted archive retained one of three synthetic sessions with its response. A withdrawn session and an expired one were excluded. Chromium and Firefox tests covered needs and feedback forms, eight slots, 16 practice tasks and 64 decisions. Approving every suggestion resulted in eight critical false approvals with Kern, triggering the expected negative signal. The first withdrawal removed eight decisions. After all withdrawals both participant tables were empty.

On 31 December 2026 the lab also simulated an interrupted shutdown. With an open study row left behind, closed application mode blocked new starts and submissions from existing sessions. Withdrawal still worked. Recovery rejected a renamed archive, reset an open study to paused and blocked the earlier session. The source remained unchanged. These controls cover the local lab. The target restore, log handling and independent review remain open.

**Report withdrawal** · Saving an analysis report now requires a fresh authorized request. In the local browser rehearsal a withdrawal between preview and save blocked the old download. The refreshed report showed seven sessions, eight missing decisions and no totals, saving estimate or signal. A second save matched the new preview. Expiring the analyst session cleared the preview on the next save and prevented a download. This does not recall earlier exports or catch changes after the server read. Operators must track and delete affected copies separately.

**R-23 and R-24** · Collection remains technically blocked. [Launch approval](#r-23--launch-checklist), remaining target checks and independent replication are pending. The [public findings](https://kern-artificial.dev/en/research/#results) describe the pilot and explicitly labeled synthetic controls. Dashboard data is never published automatically.
