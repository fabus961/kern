# Research operations

[All roles](../README.md) · [Roadmap](../../../ROADMAP.md) · [Governance](../../../GOVERNANCE.md)

**R-15, R-19, R-21, R-22, R-23, R-25, R-26** · Operate the separate Node.js and MySQL service, access controls, backups and incident response.

## Operating the research service

Use the [hosting guide](https://github.com/fabus961/kern-research/blob/main/HOSTING.md) and [launch record](https://github.com/fabus961/kern-research/blob/main/LAUNCH.md). Production hosting runs Node.js with MySQL. Keep credentials and key material in the hosting secret store. Use individual access and two factors. Limit administrators to their assigned function.

- Before deployment record the revision, migration plan, backups, rollback conditions and expected paused state. Rehearse on an isolated synthetic database. Never run lab initialization or a destructive drill against the hosted database.
- Check HTTPS, application startup and status, paused studies, rejection of starts, withdrawal availability, login and logout, log redaction and storage boundaries. Confirm that Git deployment actually restarted the Node process.
- During an incident pause collection, preserve withdrawal, contain access and alert the named owners privately. Restore to an isolated target and replay deletion records before reconnecting. Record the outcome with Privacy and Security. Only the project owner may approve a new start.

**Handoff** · Give Security and the owner redacted deployment and restore evidence. Preserve the stop and withdrawal paths.
