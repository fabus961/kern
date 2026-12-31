# Änderungen an Kern

Die Einträge beschreiben den Quellstand des Projekts. Paketversionen, Git-Tags und veröffentlichte Releases können voneinander abweichen.

## 1.3.0 · Installation über npm

2026-12-31 · [npm-Paket](https://www.npmjs.com/package/kern-graph/v/1.3.0)

- Installiere die CLI und die JavaScript-Laufzeit mit `npm install kern-graph`. Der Befehl `npx kern ops round | npx kern test -` prüft drei mitgelieferte Fälle.
- Der Client mit TypeScript-Deklarationen, Module, Host und das Schema haben eigene Importpfade. Der frühere projektinterne Selbstverweis `kern-local` heißt jetzt `kern-graph`. Sprachversion 1, Bytecode KERN 01 und Zustandsdateien bleiben kompatibel.
- Das Paket enthält keine Installationsskripte und keine externen Laufzeitabhängigkeiten. Der Editor bleibt als [eigener Download](https://kern-artificial.dev/#docs) verfügbar.

### Weitere Änderungen im Projekt

- [R-04](docs/decisions/needs.md) bereitet die lokale Bedarfserhebung vor. Die Proben verwenden synthetische Daten.
- R-05 ergänzt den Upload-Planer und die Lernlektion um 50,25 MB. Der [Beispielpatch](docs/users/editor.md#einzelne-knoten-mit-einer-ki-ändern) mit einer auf 50,5 MB verschobenen Grenze scheitert jetzt an diesem Test. Ältere lokale Kopien und eigene Programme behalten ihre bisherigen Tests.
- [R-06](docs/decisions/study-s2.md) ergänzt eine getrennte, synthetische Prüfung für Änderungen. Sie kontrolliert geplante Versuche und vergleicht unter anderem die tatsächlich gelesenen simulierten Dienste mit den vereinbarten Rechten.
- [R-07 bis R-13](docs/decisions/research-status.md) dokumentieren die Probeläufe, die offenen Voraussetzungen und den Stand vor einer Entscheidung. `npm run verify:research` bündelt die technischen Kontrollen mit der optionalen Isolation.

## 1.2.0 · Integrierter Editor

Bearbeite die Werte aus dem [Playground](https://kern-artificial.dev/#playground) direkt im [Editor](https://kern-artificial.dev/editor.html). Du kannst mehrere Programme öffnen, Änderungen zurücknehmen und Entwürfe auf Wunsch im Browser sichern. Die Sprachreferenz und die Beispiele aus den Anleitungen stehen auch in der Offline-Datei zur Verfügung.

Die [Integrationsprüfung](tools/browser/site.mjs) deckt beide Sprachen, die lokale Wiederherstellung und konkurrierende Fenster ab. Die Prüfung mit Orca beendet ihre eigenen Hilfsprozesse auch dann, wenn die normale Beendigung hängen bleibt. Der [Umstieg](docs/maintainers/README.md#umstieg-auf-120) erfordert keine Konvertierung von Programm-, Bytecode- oder Sitzungsdateien.

Die [Vorprüfung für S1](docs/decisions/study.md#vorprüfung-ohne-modellaufruf) erkennt falsche Eingabetypen und bereits veröffentlichte Aufgaben vor einer Messung. Sie weist die geplante Anzahl an Modellaufrufen und die unabhängigen Gruppen getrennt aus.

Der [private Container-Host](docs/decisions/ADR-007-isolation.md#private-stapel-im-container) begrenzt parallele Stapel. Der Betreiber kann Berechtigungen widerrufen und Aufträge anhand inhaltsfreier Zähler prüfen.

Der [Arbeitsbereich](docs/users/editor.md#einen-arbeitsbereich-wiederherstellen) lässt sich unabhängig von Autosave als Datei sichern. Die Prüfung umfasst auch unvollständige Entwürfe. Einzelprogramme und Sitzungen behalten ihre bisherigen Formate.

Der Editor trennt die [fokussierte Fehlermeldung](docs/users/editor.md#native-sprachausgabe) von der Live-Ansage der Statuszeile. Die CI prüft die Anzahl der Positionsansagen im Orca-Protokoll.

Mit `npm run verify:site` prüfen Chromium und Firefox die [ausgelieferten Dateien](docs/maintainers/README.md#offline-editor) beider Sprachseiten sowie die Wiederherstellung aus dem tatsächlichen Download.

## 1.2.0-beta.4 · Lernseite und Handbuch

Der [Editor](https://kern-artificial.dev/editor.html) öffnet Beispiele aus Playground, Lernseite und Referenz mit den passenden Werten und Tests. Die Offline-Datei enthält dieselbe zweisprachige Bedienung, sechs Anleitungsprogramme und alle 30 Operationsbeispiele. Jeder Programm-Tab hat seinen eigenen Verlauf. Die automatische lokale Sicherung benötigt eine ausdrückliche Bestätigung.

[Umstieg von 1.1.0](docs/maintainers/README.md#umstieg-auf-120) · Programme, Sitzungen und Bytecode bleiben kompatibel. Die Übernahme vom Playground erfolgt im selben Browserfenster. Eigene Eingaben erscheinen weder im Link noch in einer Anfrage an einen Ausführungsdienst.

## 1.2.0-beta.3 · Im Editor weiterarbeiten

Playground und Operationsreferenz übergeben die aktuellen Eingaben an den eingebetteten Editor. Die Website bietet beide Patchvarianten zur Prüfung an. Ein erneuter Aufruf mit denselben Werten öffnet den laufenden Entwurf.

## 1.2.0-beta.2 · Sprachreferenz und Navigation

Der Editor ist in die Website eingebunden. Die [Bedienung](docs/users/editor.md#sprache-und-referenz) ist auf Deutsch und Englisch verfügbar. Alle 30 Operationen lassen sich im Editor ausprobieren.

## 1.2.0-beta.1 · Arbeitsbereich

Der [Editor](docs/users/editor.md#programme-im-arbeitsbereich) verwaltet mehrere Programme mit eigenem Verlauf. Vollbild und lokale Wiederherstellung sind optional. Programm-, Bytecode- und Sitzungsformate bleiben unverändert.

## 1.1.0 · Lokale Ausführung und Offline-Editor

Die Version umfasst CLI, JavaScript-Laufzeit, TypeScript-Client, Python-VM und Offline-Editor. Die [Anleitung zum Wechsel](docs/maintainers/README.md#umstieg-auf-110) beschreibt die Voraussetzungen und den Rückweg.

- Der [Editor](docs/users/editor.md#dateien-speichern-und-wieder-öffnen) fragt vor dem Ersetzen ungesicherter Werte und speichert Patchentwürfe separat. Fehlermeldungen nennen auch in der [Sprachausgabe](docs/users/editor.md#native-sprachausgabe) die Position.
- Beide VMs führen [fünf ursprüngliche Programme aus 1.0](BYTECODE.md#kompatibilität-in-11) mit den damaligen Ergebnissen aus. Das Dateiformat KERN 01 bleibt erhalten.
- Die Archivprüfung erfordert alle Tests einschließlich Python. Die CI prüft die Typdeklarationen mit TypeScript 5.9.3.
- Der experimentelle [Runner](docs/decisions/ADR-007-isolation.md#betriebsgrenzen-der-sitzung) beendet blockierte Sitzungen und begrenzt auch fehlerhafte Anfragen. Es gibt keine Freigabe für einen öffentlichen Dienst.
- Der [Studienablauf](docs/decisions/study.md) prüft separat ausgefüllte Referenzen. Jeder Fall läuft in einer frischen VM. Die synthetische Probe liefert keine Aussage über die Leistung eines Modells.

## 1.1.0-rc.1 · Release-Kandidat

Der Kandidat richtet sich an lokale Anwender und Integrationen. Die Paketversion ändert sich. Die Sprache bleibt bei `kern:1`, der Bytecode bei KERN 01. Bestehende Zustandsdateien der Version 1 bleiben lesbar. Die optionale Bindung an eine Instanz verwendet Version 2 und legt beim Umstieg eine neue Datei an. Für den Rückweg die ursprüngliche Datei behalten. Die Sitzung im Editor bleibt bei `kernSession:1`.

- [Lokale Pakete](docs/users/cli.md#lokale-module-einbinden) erfordern beim Einbinden mit `link` einen Inhaltsnachweis und erfolgreiche Tests. `link(program,modules,imports)` bleibt als Bibliotheksfunktion für vorab geprüfte Objekte erhalten.
- Die [Python-VM](BYTECODE.md#bytecode-in-python-ausführen) verarbeitet alle 30 Operationen ohne laufenden Node-Prozess. Die für die ursprüngliche numerische Variante gemessenen Kosten gelten nur für diesen älteren Stand.
- Die [Isolation](docs/decisions/ADR-007-isolation.md) umfasst Auftragsgrenzen, Abbruch, Worker-Abbau und ein geprüftes Containerprofil für eine private Einzelsitzung. Ein öffentlicher Netzwerkdienst ist nicht Teil dieser Freigabe.
- [Browserprüfungen](docs/users/editor.md#bedienprüfung) testen Tastatur, Sitzungsübernahme und lokale Nutzung ohne Netz. Die native Sprachausgabe bleibt separat zu beurteilen.
- Der [Studienablauf S1](docs/decisions/study.md) trennt Modellanfragen und fachliche Wertung. Der synthetische Kontrolllauf ersetzt keine unabhängige Untersuchung.

Die Basisinstallation benötigt Node ab Version 20 und keine Paketinstallation. Browserprüfungen, Isolation und die Python-Bibliothek haben getrennte Voraussetzungen. [Archiv und Prüfschritte](docs/maintainers/README.md) dokumentieren den Kandidaten. Dieser Eintrag beschreibt den damaligen Vorabstand.

### Weitere Änderungen seit 1.0.0

- K-16 vergleicht eine [numerische Python-VM](docs/decisions/numeric-vm.md) mit denselben KERN-01-Vektoren. [Ladezeiten](docs/decisions/load-cost.md) und die [Modellversuche](docs/decisions/pilot-patches.md) sind mit Messdaten dokumentiert.
- K-13 bis K-15 ergänzen den [TypeScript-Client](docs/roles/integrations/README.md#typescript-client), [Funktionsmodule](docs/decisions/ADR-006-modules.md) und einen getrennten [Isolationsversuch](docs/decisions/ADR-007-isolation.md).
- K-09 bis K-12 zeigen [Fehlerpositionen](docs/users/troubleshooting.md#quellpositionen), eine [durchsuchbare Knotenliste](docs/users/editor.md#tastatur-und-textansicht) und die [Patchvorschau](docs/users/cli.md#einen-patch-prüfen-und-übernehmen). Der Editor fragt vor der Übernahme nach.
- K-02 bis K-04 und K-06 ergänzen [Kompatibilitätsprüfungen](test/compatibility.test.mjs), [generierte Graphen](test/graphs.test.mjs), eine [Prüfung auf GitHub](.github/workflows/verify.yml) und den [Archivtest](docs/maintainers/README.md#quellarchiv-prüfen).

- K-07 und K-08 ergänzen die [Dienstvorschau und optionale Zustandsbindung](docs/users/services.md). Das Standardformat bleibt Version 1.

- K-05 ergänzt [Hinweise zu Exporten](docs/users/exports.md), eine Option für Teilprogramme ohne Tests und knappe Patch-Fehlermeldungen.

- [`ops NAME`](docs/users/cli.md#eine-operation-ausprobieren) gibt für jede der 30 Operationen ein ausführbares Beispielprogramm mit Tests aus. Der Katalog unter `ops` bleibt unverändert.
- [Handbuch](docs/users/README.md), [KI-Dokumentation](docs/ai/README.md) und [Rollenübersicht](docs/roles/README.md) bieten eigene Einstiege für Anwendung, Modellunterstützung und Mitarbeit.
- [Roadmap](ROADMAP.md) und [Architekturentscheidungen](docs/decisions/README.md) dokumentieren offene Fragen, Abnahmekriterien und technische Annahmen.
- `npm run docs:sync` erzeugt Modellanleitung, maschinenlesbaren Kontext, technische Referenz und Offline-Editor. `npm run docs:check` prüft die Ergebnisse, lokale Verweise und dokumentierte JSON-Beispiele. `npm run verify` führt zusätzlich die Tests aus.
- [MIT-Lizenz](LICENSE), [Beitragsleitfaden](CONTRIBUTING.md), [Verhaltenskodex](CODE_OF_CONDUCT.md), [Projektorganisation](GOVERNANCE.md), [Sicherheitsleitfaden](SECURITY.md) und [Support](SUPPORT.md) ergänzen die Vorlagen für Issues und Pull Requests.

## 1.0.0 · Funktionsstand

Die Versionsnummer entspricht dem [Paketstand](package.json). Dieser Abschnitt beschreibt die vorhandenen Funktionen unabhängig von einer Veröffentlichung auf GitHub oder npm.

- Typisierte JSON-Programme mit benannten Knoten, lokalen Funktionen, Listen, Tests und Zustandsübergängen.
- Compiler, Register-VM, Prüfung geladener Binärdaten und Rückübersetzung gemäß [KERN 01](BYTECODE.md).
- Kommandozeile für Ausführung, Tests, Teilprogramme und gezielte Änderungen mit Vorbedingungen.
- Offline-Editor mit Datenfluss, Protokoll und simulierten API-Antworten. Der Node-Host unterstützt separat freigegebene HTTP-Dienste und lokale Zustandsdateien.
