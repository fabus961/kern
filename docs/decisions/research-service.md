# Prepare the survey

[Roadmap](../../ROADMAP.md) · [Previous findings](research-status.md) · [Interview guide](needs.md) · [Practice](rehearsals.md)

**R-14 · Scope**. Kern 1.2.0, Editor and local practice remain without a survey. The public preview processes examples in the tab. The separate service serves exclusively for synthetic trial runs. Even a complete run counts for no decision on utility.

## Tasks and Acceptance

| Step | Responsibility | Evidence |
| --- | --- | --- |
| R-14 | Product, Methods, Data Privacy | Describe purposes, risks, and locks in advance |
| R-15 | Operations | Separate database, versioned migrations, locked start |
| R-16 | Security and Community | Check consent, limited invitation, revocation, multiple sending, and termination |
| R-17 | Website and Accessibility | Check German and English paths including data privacy on narrow screens with keyboard |
| R-18 | Methods | Eight synthetic slots, balanced allocation, separate practice, timeline, and re-call |
| R-19 | Operations | Study leader may manage invitations and breaks. Analysis receives only outputs. Both need two factors. |
| R-20 | Methods | Reproduce versioned report from completed cases. Account for missing cases, counterexamples, and revocations. |
| R-21 | Operations and Data Privacy | Check deadlines, encrypted backup, and restoration with re-deletion |
| R-22 | Security and Quality | Negative API tests and full browser test on an empty test installation |
| R-23 | Project owner | Document approvals separately. Incomplete check locks the survey. |
| R-24 | Editorial, Independent Review | Show limits of previous measurements on the website. No automatic publication. |
| R-25 | Operations | Deliver separate entry and check MySQL migration without old data. |
| R-26 | Operations and Security | Check server process, database, two-factor login, logout, and locked start at target |

## Which question belongs where?

- **Need**. Ask after the last rule change and four weeks prior, without presenting Kern. Only fixed categories and limited integers. Free self-disclosures remain exploratory. For R-04 count exclusively five moderated conversations over at least two teams according to guide. An invitation alone does not prove a conversation.
- **Feedback**. Ask area, understandability, and obstacle separately from need. No inferences on false approvals, no linking across sessions.
- **Check**. Only with invitation. Two methods, both orders, two task sets. Times, help, practice, justification, and termination must be distinguished. Public tasks are consumed. Before R-08 requires a confirmed use case, new hidden tasks, and independently calculated expected values.

## Threats and Limits

1. **Inference of persons**. No names, contacts, original programs, free text, files, or browser identifiers. Keep invitation distribution separate. Even categories, times, and team abbreviations can identify. Pseudonyms remain vulnerable. Editorial reviews summaries for small groups and differences from previous publications.
2. **External input and repetition**. Exact field lists, limited sizes and rates, same origin, no access codes in URLs. Store one-time codes only as checksums. Check session and study progress on server. No response may determine allocation or measurement time.
3. **Access and Loss**. No response protocols, even at the proxy. Encrypted transport and encrypted drives before external operation. Separate roles, short-lived sessions, keys outside of Git. In case of suspicion, pause, lock access, verify affected data and reporting requirements with responsible parties. Continue to allow revocation.
4. **Retention**. Target values for samples are 24 hours for interruptions, up to 90 days after end for completed data, and seven days for security events. Apply deletions before restart from backups again. Include exports in the deadlines.
5. **Start**. Before real data, responsible parties check purpose, legal basis, consent text, contact and rights, recipient, hosting, deletion deadlines, processing under contract, and risks. This includes documented restoration, security review, expert approval, and explicit start decision for exactly one protocol version. The technical sample grants none of these approvals.

## R-25 · Hosting and MySQL

The [Study Entry](https://research.kern-artificial.dev/) is planned in [two languages](https://research.kern-artificial.dev/en/) for the preview. It refers to exercises, findings, and privacy tips. The static page stores no answers. Responsibility lies with the same entity as in the [Imprint](https://kern-graph.fabus961.chatgpt.site/impressum/). Privacy requests go to [research@kern-artificial.dev](mailto:research@kern-artificial.dev). Please do not send answers, access credentials, or deletion codes via email.

The local general run uses MySQL 8.4 and InnoDB. The migration does not take over old data. In the test, repeated migrations have no impact on the study status. The sample checks parallel logins, one-time codes, deadlines, and restoration after revocation. Approval at the target system is a separate step. Access credentials remain outside of Git and publicly delivered folders.

## R-26 · Separate Node.js Service

The [Service Status](https://research.kern-artificial.dev/healthz) shows technical readiness and the lock for real data. The setup on the subdomain was tested with Node.js 24 and its own MySQL schema. All three studies were paused. Both roles could log in with keys and one-time codes. Session cookies were restricted to HTTPS and invalid after logout. No study answers were entered at the target.

The configuration lies in the Node.js environment of the hoster. Passwords and key material are managed as separate secrets. The web server delivers only the public subfolder and the intended application routes. The `closed` mode blocks new starts and submissions. The [Deletion Code](https://research.kern-artificial.dev/forschung/datenschutz/) remains usable. Tests with full runs take place on an isolated database. Restoration at the target and independent checks from R-23 remain open.

## Status of Implementation

The [German Preview](https://kern-artificial.dev/forschung/) and [English Preview](https://kern-artificial.dev/en/research/) run on both website domains. The eight subpages for exercise and privacy stand outside the sitemap. Forms do not send answers. The [Sources](https://github.com/fabus961/kern-website/blob/main/tools/research.mjs) and [Browser Check](https://github.com/fabus961/kern-website/blob/main/tools/research-browser.mjs) are separated from the local study.

**R-15 to R-20** · The local Docker test in the `kern-research` project requires `kern-website` as a neighbor. In an empty test system with Node.js 24.12+ and Docker Compose, start the general test using the following commands. Do not use real credentials or inputs.

```sh
cd kern-research
npm ci
node init.mjs
docker compose up -d --wait db
npm run migrate
npm run gate
npm test
npm run drill
npx playwright install --only-shell chromium firefox
npm run e2e
npm run e2e:hosted
```

Both browser tests run on loopback. The second verifies the standalone Node.js application via a local HTTPS proxy. The API writes to MySQL upon consent for `demo-1`. Studies begin paused. The dashboard distinguishes between management and analysis with separate keys and one-time codes. The public task material from R08-2 is embedded in the service. `kern-report-1` is an internal JSON report without individual data records. The technical test measures from the leaf request, including transfer time. For a field comparison, the deviation from the display timestamp must be assessed beforehand.

**R-21 and R-22** · The local restoration from the encrypted archive retained exactly one of three synthetic participations with their response. A withdrawal and an expired session were excluded. The browser test in Chromium and Firefox went through demand forms, feedback, eight places, 16 exercises, and 64 decisions. Continuous approval results in eight critical false approvals with Kern. The expected negative signal was detected. After the first withdrawal, eight decisions were missing; after all withdrawals, both subject tables were empty.

**R-23 and R-24** · The technical start ban rejects real data. Human approval, testing on the target system, and independent replication are pending. The [public evaluation](https://kern-artificial.dev/forschung/#results) is based on the documented pilot trial and marked synthetic controls. There is no automatic publication of dashboard data.
