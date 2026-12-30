# Wie die KI-Dokumentation aktuell bleibt

[KI-Handbuch](README.md) · [Generator](../../tools/docs.mjs) · [Dokumentationstests](../../test/docs.test.mjs)

## Was automatisch entsteht

| Bearbeitete Quelle | Abgeleitete Datei | Prüfung |
| --- | --- | --- |
| [Prompt-Vorlage](prompt.md), Laufzeitkatalog und Schema | [AI.md](../../AI.md) | Pflichtfelder, Typen, Signaturen, Grenzen und das vollständige Beispiel |
| CLI-Hilfe, API-Exporte und öffentliche Beispiele | [Referenz](reference.md) | Ausführung in Quellform, als Bytecode und über die CLI mit Testdaten |
| Laufzeit, Host, CLI, Schema und Editor | [context.json](context.json) | Exportierte Funktionen, Operationen, Versionsangaben, Sollwerte und Prüfsummen der Eingaben |
| UI-Quellen, VM, Prompt, Lizenz und Beispiele | [Kern.html](../../Kern.html) | Bytegenauer Vergleich mit einem frischen Build |

Ändere die Quellen. Direkte Änderungen an den vier Ausgaben gehen beim nächsten Build verloren. Die technische Referenz enthält keine Zeitstempel. Ein unveränderter Stand soll auf jeder unterstützten Umgebung dieselben Dateien erzeugen.

```sh
npm run docs:sync
npm run docs:check
npm run verify
```

Der erste Aufruf erzeugt die vier Dateien neu. `npm run build` ist derselbe Vorgang. Der zweite Aufruf vergleicht den Stand schreibgeschützt. `verify` führt zuerst die Prüfung und anschließend die Tests aus. Getestet werden auch Prüfungsfehler in einer temporären Kopie.

## Bei jedem Commit

Wenn dein Klon noch keine eigenen Git-Hooks nutzt, kannst du den [Pre-Commit-Hook](../../.githooks/pre-commit) einmal für dieses Repository aktivieren.

```sh
git config --local core.hooksPath .githooks
```

Sind alle Änderungen vorgemerkt, erzeugt der Hook die vier Ausgaben und merkt nur diese zusätzlich vor. Bei nicht vorgemerkten Änderungen oder zusätzlichen unversionierten Quellen prüft er ausschließlich eine Kopie des Index. Bei Abweichungen synchronisierst du im Arbeitsverzeichnis und wählst die gewünschten Dateien erneut aus. Bestehende Hook-Konfigurationen solltest du erhalten. Die lokale Einstellung lässt sich mit `git config --local --unset core.hooksPath` wieder entfernen, sofern du sie hier neu eingerichtet hast.

## Bei Pull Requests und Änderungen an main

Der [Workflow](../../.github/workflows/verify.yml) prüft Pull Requests und manuelle Läufe mit Leserechten. Veraltete Dateien ergeben einen Fehler. Auf main führt er nach einem Push die Synchronisierung und die Tests aus. Erst danach kann ein eigener Job im Ursprungsrepository die vier Ausgaben gemeinsam aktualisieren. Er verwendet einen normalen Push. Ist main inzwischen weitergelaufen, kann dieser Push abgewiesen werden. Prüfe dann den neueren Lauf.

Automatische Commits erfordern aktivierte GitHub Actions und Schreibzugriff des Workflows auf main. Branchregeln können das verhindern. Bei gesperrtem Direktzugriff gehören die generierten Dateien in den ursprünglichen Pull Request. Die Prüfung allein erzwingt keine Branchregel.

## Was redaktionell geprüft wird

Lokale Markdown-Links und markierte JSON-Codeblöcke werden geprüft. Vollständige Kern-Programme werden kompiliert und ihre eingebetteten Tests ausgeführt. Externe URLs, freier Text und Shell-Beispiele brauchen eine inhaltliche Prüfung. Eine Prüfsumme signalisiert eine Änderung, erklärt aber keine geänderte Semantik.

Prüfe für jede veränderte Schnittstelle die betroffenen [Handbuchkapitel](../users/README.md), den Prompt und den Diagnoseweg mit einer unabhängigen Erwartung. Notiere relevante Abweichungen im [Änderungsprotokoll](../../CHANGELOG.md). Bei Auswirkungen auf bestehende Entwürfe aktualisiere auch die [Entscheidungen](../decisions/README.md) und die [Roadmap](../../ROADMAP.md).
