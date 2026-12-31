# Zu Kern beitragen

Ein guter Beitrag macht eine Erwartung nachprüfbar. Das kann ein kleiner Fehlerfall, eine verständlichere Anleitung, ein unabhängiger Test oder eine Änderung am Code sein.

[Hilfe](SUPPORT.md) · [Verhaltenskodex](CODE_OF_CONDUCT.md) · [Entscheidungswege](GOVERNANCE.md) · [Rollen](docs/roles/README.md)

## Aufgabe eingrenzen

Suche in den [Issues](https://github.com/fabus961/kern/issues) nach dem Thema. Kleine Korrekturen können direkt als Pull Request kommen. Bei einer neuen Sprachregel, einem geänderten Dateiformat oder weiteren Hostrechten hilft es, vorab einen Vorschlag mit Beispiel und Alternativen zu diskutieren. Verlinke passende Ziele aus der [Roadmap](ROADMAP.md) oder [Architekturentscheidungen](docs/decisions/README.md).

**Mögliche Sicherheitsprobleme gehören in den [vertraulichen Meldeweg](SECURITY.md).** Teile auch für gewöhnliche Fehler ausschließlich bereinigte Daten.

## Lokal starten

Du brauchst Git und Node.js ab Version 20 mit npm. Der aktuelle Stand kommt ohne zusätzliche Pakete aus. Falls du über einen Fork beiträgst, verwende beim Klonen dessen Adresse.

```sh
git clone https://github.com/fabus961/kern.git
cd kern
git switch -c fix/monitor-grenzfall
node --version
npm run verify
```

Die Gesamtprüfung enthält Tests mit lokalen HTTP-Diensten auf freien Loopback-Ports. Für einen ersten Versuch ohne Netzwerkdienst kannst du `node cli.mjs test examples/monitor.kern.json` verwenden.

### Optionaler lokaler Git-Hook

Prüfe mit `git config --show-origin --get core.hooksPath`, ob bereits ein eigener Hook-Pfad gilt. Prüfe auch das von `git rev-parse --git-path hooks` angezeigte Verzeichnis auf aktive Hooks. Wenn du bereits eigene Hooks verwendest, behalte diese und starte die Prüfungen manuell. Andernfalls kannst du nach Durchsicht der Skripte die Projekt-Hooks für diese Arbeitskopie aktivieren.

```sh
git config --local core.hooksPath .githooks
```

Mit `git config --local --unset core.hooksPath` entfernst du diese lokale Einstellung wieder.

## Die richtige Quelle ändern

| Bereich | Einstieg | Gezielte Prüfung |
| --- | --- | --- |
| Sprache und Typen | [Laufzeit](src/kern.mjs), [Schema](kern.schema.json) | `node --test test/runtime.test.mjs test/properties.test.mjs` |
| Compiler und Binärformat | [Spezifikation](BYTECODE.md), [Codec](src/codec.mjs) | `node --test test/codec.test.mjs test/vm.test.mjs` |
| CLI, HTTP und Dateien | [CLI](cli.mjs), [Host](src/host.mjs) | `node --test test/cli.test.mjs test/host.test.mjs test/integration.test.mjs` |
| Offline-Editor | [Vorlage](web/index.html), [Logik](web/app.js), [CSS](web/style.css) | `node --test test/editor.test.mjs` und Bedienung im Browser |
| Handbuch und KI-Anleitung | [Handbuch](docs/users/README.md), [KI-Dokumentation](docs/ai/README.md), [Promptvorlage](docs/ai/prompt.md) | `npm run docs:check` und die geänderten Beispiele |

Zeige bei einer Fehlerkorrektur möglichst einen Fall, der vor der Änderung scheitert und danach besteht. Ermittle den Sollwert unabhängig von der geprüften Implementierung. Beschreibe bei geänderten Schnittstellen die Auswirkung auf vorhandene Programme, Dateien und Aufrufer.

## Erzeugen und prüfen

`npm run docs:sync` erzeugt [AI.md](AI.md), [Kontext](docs/ai/context.json), [technische Referenz](docs/ai/reference.md) und [Kern.html](Kern.html) aus den Quellen. Änderungen direkt an diesen Ausgaben gehen beim nächsten Durchlauf verloren. Passe Anleitungen und fachliche Beispiele zusätzlich von Hand an.

```sh
npm run docs:sync
git status --short
git diff --check
npm run verify
```

Lies die Änderungen an den erzeugten Dateien und nimm die zum Beitrag gehörenden Ausgaben mit auf. `npm run docs:check` prüft gezielt die Dokumentation ohne Änderungen an der Arbeitskopie. `npm run verify` ergänzt die Tests. Bei Hoständerungen kannst du den Ablauf mit `npm run demo` lokal nachvollziehen.

## Pull Request einreichen

Fasse Anlass, Änderung, Prüfschritte und bekannte Einschränkungen zusammen. Kennzeichne offene Prüfungen. Bei sichtbaren Änderungen sind bereinigte Bildschirmaufnahmen mit Browser und Fenstergröße hilfreich. Ergänze bei relevanten Änderungen den Abschnitt **Unreleased** im [Änderungsprotokoll](CHANGELOG.md).

Sichte auch KI-generierte Beiträge selbst und prüfe Behauptungen an ausführbaren Beispielen. Für Agenten gibt es [Arbeitsanweisungen](AGENTS.md). Reiche nur Inhalte ein, die du unter der [MIT-Lizenz](LICENSE) des Projekts beisteuern darfst. Erhalte erforderliche Urheber- und Lizenzhinweise. Zugangsdaten, eigene Dienstkonfigurationen, Sitzungen und Zustandsdateien bleiben lokal.

## Freigabe prüfen

Nutze für die [Archivprüfung](docs/maintainers/README.md) eine Umgebung mit `python3`. Die lokale Standardprüfung kann bei fehlendem Python Tests überspringen. `npm run release:check` lehnt diesen Stand ab. Für Änderungen an der [TypeScript-Schnittstelle](docs/roles/integrations/README.md#typescript-client) ist der Compiler separat mit festgeschriebener Version verfügbar.

## Releases

Für jede neue Funktion einen eigenen Beitrag mit `feat:`, für eine Korrektur `fix:` verwenden. Schreibe den Betreff so, dass er auch im Changelog verständlich ist. Markiere inkompatible Änderungen mit `!` und dokumentiere die Migration in einer Zeile mit `BREAKING CHANGE:`. Der [Release-Ablauf](docs/maintainers/README.md#r-27--ein-release-pro-funktion) beschreibt die Automatik und die Alternative für ausführliche Versionshinweise.
