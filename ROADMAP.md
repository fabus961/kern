# Roadmap für Kern

**Hilft Kern einem Team, eine fehlerhafte Regeländerung zu erkennen, und lohnt sich dafür eine eigene Sprache?** Um das zu entscheiden, vergleichen wir den vollständigen Ablauf mit der bisherigen Arbeitsweise. Die Frage nach dem Kontextbedarf eines Modells untersuchen wir getrennt.

[Projektstart](README.md) · [Anwendung](docs/users/README.md) · [KI-Dokumentation](docs/ai/README.md) · [Rollen](docs/roles/README.md) · [Entscheidungen](docs/decisions/README.md)

**Aktuelle Bewertung** · Im [Forschungsreview zu 1.2.0](docs/decisions/research-review.md) stehen der tatsächliche Aufwand im Pilotversuch, ein unerkannter Grenzfehler und Alternativen zur Einführung einer eigenen Sprache. Vorrang hat die Prüfung, ob Menschen bei wiederkehrenden Änderungen mit Kern weniger Fehler übersehen.

## Arbeitsplan nach 1.2.0

**R-28 · Dependency maintenance** · [Update policy](.github/DEPENDENCIES.md) for all three repositories. Check pending updates, compatibility and lockfiles before a release.

**Entscheidung nach zwölf Wochen** · Braucht ein Team Kern als Sprache, reicht ihm ein Werkzeug zur Prüfung von Änderungen oder genügt seine bestehende Lösung? Die Wochen, Aufwände und Schwellen sind Vorschläge ab Projektstart. Sie setzen verfügbare Personen voraus. Die spätere Hauptstudie liegt außerhalb dieses Budgets.

**Aktueller Stand** · Die Kontrollen für R-05 und R-06 bestehen. Die technischen Arbeiten für R-07 bis R-09 sind mit öffentlichen Übungen abgeschlossen. Die offenen Kästchen betreffen die praktische Auswahl und unabhängige Prüfung. Für R-04 ist die Erhebung vorbereitet. [Technische Proben und offene Entscheidungen](docs/decisions/research-status.md) sind getrennt dokumentiert. Für die Auswahl eines Einsatzfalls fehlen fünf freiwillige Gespräche. Die [Aufträge je Rolle](docs/roles/README.md#aufträge-nach-120) und die [Prüfblätter](docs/decisions/research-plan.md) legen Ergebnis und Übergabe fest.

**R-14 bis R-26** · Der [Arbeitsplan für die Erhebung](docs/decisions/research-service.md) trennt öffentliche Vorschau, synthetische Sitzungen und die gesondert freizugebende Datenerhebung. Die Vorschau ist zweisprachig. Der getrennte Dienst mit Node.js und MySQL ist erreichbar. Alle drei Studien sind pausiert. Die Freigabe in R-23 bleibt gesperrt. Die technischen Schritte ändern keine Schwelle aus R-04 bis R-13.

**R-27 · Paketverteilung** · Der [Release-Ablauf](docs/maintainers/README.md#r-27--ein-release-pro-funktion) für `kern-graph` verbindet Versionsnummer, Changelog, Installationstest, npm und GitHub-Release. Der Befehl für die CLI bleibt `kern`.

Jede offene Zeile steht für einen eigenen Beitrag mit Prüfnachweis. **Priorität A** klärt Bedarf und Messbarkeit. **B** prüft eine mögliche Lösung. **C** setzt eine begründete Folgeentscheidung voraus.

### Woche 1 bis 2

- [ ] **R-04 · A · Bedarf belegen** — [Leitfaden und lokale Auswertung](docs/decisions/needs.md) mit synthetischen Kontrollen umgesetzt. Keine Gespräche ausgewertet, Bedarf offen. Produkt und Community, 3 Personentage. Beschreibe mit fünf Personen aus mindestens zwei Teams jeweils die letzte Regeländerung, Häufigkeit, Werkzeug, Fehler und Nacharbeit. Verdichte die Fälle zu künstlichen Beispielen. Nur wenn mindestens drei Personen aus insgesamt mindestens zwei Teams dasselbe wiederkehrende Problem berichten, geht dieser Einsatzfall weiter. Sonst dokumentiere die Gegenbeispiele und pausiere den Ausbau.
- [x] **R-05 · A · Prüfgrenzen sichtbar machen** — Der [Upload-Planer](examples/upload.kern.json) und die Lernlektion prüfen jetzt 50,25 MB. Die [getrennten Sollwerte](test/upload.test.mjs) decken zwölf Größen in Quelle und Bytecode ab. Gleichstand, verschobene Grenze und falsche Teilezahl werden erkannt. Die gleichwertige Umformulierung besteht. [Browserprüfung](tools/browser/site.mjs) für Playground, Editor und Offline-Datei.
- [x] **R-06 · A · Bewertung absichern** — [S2](docs/decisions/study-s2.md) prüft Zielabweichung, geschützte Werte und Zustände, deklarierte Rechte, simulierte Zugriffe und vollständige Versuchsreihen. [Sieben positive Kontrollen und gezielte Gegenproben](tools/study/s2-verify.mjs) laufen isoliert. S1 bleibt reproduzierbar. Die Suchvarianten werden in R-09 separat erprobt. Es gibt keine Freigabe für Modellläufe.

### Woche 3 bis 6

- [ ] **R-07 · A · Einfachste Alternative bauen** — [Technischer Vergleich R07-2](docs/decisions/rehearsals.md) mit zwölf synthetischen Fällen pro Regelstand, Abbruch und Wiederherstellung bestanden. Vorhandene Einstellungen genügen für die Übungen. Die Auswahl anhand realer Arbeitsabläufe hängt von R-04 ab. Architektur und Integrationen, 4 Personentage im Anschluss an R-04 und R-05. Stelle für zwei Arbeitsabläufe die heutige Lösung mit Tests, eine parametrisierte Lösung ohne Modell und Kern gegenüber. Gleiche fachliche Ausgaben, Zustandsfolgen und erlaubte Zugriffe auf denselben künstlichen Fällen sind Pflicht. Deckt die einfache Lösung den Bedarf günstiger ab, dokumentiere sie als Empfehlung.
- [ ] **R-08 · B · Menschliche Prüfung beobachten** — [Zuteilung, Zeitwertung und Fehlerquoten R08-2](docs/decisions/rehearsals.md#r-08--prüfsitzungen-simulieren) mit 64 künstlichen Entscheidungen getestet. [Zweisprachige Prüfübung](docs/decisions/rehearsals.md#prüfübung-im-browser) online und offline. Keine Sitzungen mit Personen durchgeführt. Design mit Anwendenden und Frontend, 5 Personentage im Anschluss an R-07. Vergleiche bei acht Personen die vorhandene Prüfmethode mit der Kern-Vorschau in wechselnder Reihenfolge. Liefere Entscheidungszeiten, übersehene Fehler, falsche Ablehnungen und Abbrüche nach [Prüfblatt](docs/decisions/research-plan.md#prüfung-durch-menschen). Eine kritische Fehlfreigabe verlangt Ursachenklärung vor einem Feldversuch.
- [ ] **R-09 · B · Modellvergleich vorbereiten** — [Technischer Probelauf mit sechs Varianten](docs/decisions/rehearsals.md#r-09--sechs-varianten-durchspielen) für zwei öffentliche Aufgaben bestanden. [R09-2](docs/decisions/rehearsals.md#suchkosten-und-gegenproben) erfasst Suchfehler und Bytes. Die Eingaben von F benötigen in der Probe 49 Bytes mehr als B. [Wiederaufnahme nach Prozessende](docs/decisions/rehearsals.md#wiederaufnahme-nach-prozessende) und parallele Startversuche sind geprüft. Forschung, KI-Agenten, DevOps und Methodenprüfung müssen die Vorlagen nach R-07 noch am gewählten Arbeitsablauf prüfen.

### Woche 7 bis 12

- [ ] **R-10 · B · Machbarkeit messen** — [Kapazität berechnet](docs/decisions/rehearsals.md#r-10-und-r-11--kapazität-und-betrieb). Keine neuen Modellläufe. Forschung und unabhängige Fachprüfung, 6 Personentage im Anschluss an R-09. Nur bei belegtem Bedarf, offener Frage zum Zusatznutzen eines Modells und freigegebenem Budget den explorativen Vergleich mit frischen Übungsgruppen ausführen. Höchstens 288 erste Modellaufrufe. Liefere je Modell Fehlerprofil, Kosten, erreichbare Präzision und Replikationsbericht. Keine Übungsgruppe wiederverwenden. Bei fehlender unabhängiger Prüfung bleibt es beim synthetischen Test.
- [ ] **R-11 · B · Betrieb durchrechnen** — [Drei Szenarien unter Annahmen](docs/decisions/rehearsals.md#r-10-und-r-11--kapazität-und-betrieb) durchgerechnet. Die zweiwöchige Feldübung ist offen. Produkt, Laufzeit und Integrationen, 4 Personentage im Anschluss an R-08. Erprobe bei positivem Signal zwei Wochen lang einen parallelen lokalen Ablauf mit künstlichen Aufgaben ohne Produktivzugriffe. Messe Einrichtung, wiederholte Nutzung, Pflege, Rückweg und monatlichen Nettoeffekt. Fehlt der Feldzugang, kennzeichne alle Szenarien als Annahmen.
- [ ] **R-12 · A · Entscheiden und veröffentlichen** — [Zwischenstand und Empfehlungen](docs/decisions/research-status.md) dokumentiert. Die Entscheidung bleibt offen. Maintainer und Dokumentation, 2 Personentage. Beschluss spätestens in Woche 12 oder bei früherem Abbruch. Halte pro Zielgruppe fest, was belegt, offen oder widerlegt ist. Wähle Pflege, isoliertes Prüfwerkzeug oder begrenzten weiteren Versuch nach den [Entscheidungsregeln](docs/decisions/research-plan.md#entscheidung). Verlinke auch negative Resultate in README, Roadmap sowie Website auf Deutsch und Englisch. Vertrauliche Unterlagen bleiben außerhalb der Repositories.

### Erst nach der Entscheidung

- [ ] **R-13 · C · Unabhängige Hauptstudie** — [Voraussetzungen und Grenzen](docs/decisions/research-status.md#r-13--voraussetzungen-der-hauptstudie) dokumentiert. Kein Start. Forschung, Fachprüfung und Methodenprüfung. Nur bei einem tragfähigen Anwendungsfall, ausreichender Präzision, unabhängig geprüften neuen Referenzen und eigenem Budget. Lege vorab den primären Vergleich für R-01 oder R-02 fest. [S1](docs/decisions/study.md) bleibt die Grundlage für die dort definierten Vergleiche. Eine geänderte Methode benötigt einen eigenen Plan. Wiederhole die Auswertung unabhängig und begrenze jede Aussage auf die untersuchte Population.

**Kapazität** · Insgesamt 37 Personentage für R-04 bis R-12 als erste Schätzung einschließlich gemeinsamer Arbeit, zuzüglich Zeit der Teilnehmenden, Wartezeiten und Modellbetrieb. Bei knappen Mitteln zuerst R-04, R-05 und die Entscheidung R-12. Ohne R-06 bleibt jeder neue Modellvergleich gesperrt. Kein Termin ersetzt einen ausstehenden Nachweis.

**Zurückgestellt** · Neue Operatoren, weitere virtuelle Maschinen, ein öffentlicher Runner und zusätzliche Modellanbindungen brauchen jeweils einen belegten Engpass. Kompatibilität, Sicherheit, Barrierefreiheit und Fehlerkorrekturen laufen weiter. Der folgende Katalog dokumentiert die bisherigen Lieferziele und ihre Nachweise.

## Editor für Kern 1.2.0

- **K-17** · [Arbeitsbereich](docs/users/editor.md#programme-im-arbeitsbereich) mit getrennten Programm-Tabs, Verlauf, optionaler lokaler Sicherung und Vollbild umgesetzt.
- **K-18** · [Deutsch und Englisch, durchsuchbare Referenz](docs/users/editor.md#sprache-und-referenz) und 30 ausführbare Beispiele umgesetzt. Website und Offline-Datei verwenden denselben Editor.
- **K-19** · [Übergabe vom Playground](docs/users/editor.md#vom-playground-in-den-editor), Patchvorschau und direkte Links auf Programme und Operationen umgesetzt.
- **K-20** · [Lernseite](https://kern-artificial.dev/lernen/) und vollständige Programme aus dem Handbuch direkt im Editor ausführbar. Alle sechs Beispiele sind auch in der Offline-Datei verfügbar.
- **K-21** · Die [Website-Prüfung](https://github.com/fabus961/kern-website/actions/workflows/verify.yml) vergleicht den Download mit dem eingebetteten Kern-Commit und prüft beide Sprachen in Chromium und Firefox. Hinweise zum [Umstieg auf 1.2.0](docs/maintainers/README.md#umstieg-auf-120) liegen vor.
- **K-22** · [Arbeitsbereich als Datei](docs/users/editor.md#einen-arbeitsbereich-wiederherstellen) exportieren und nach Bestätigung wiederherstellen. Mit ungültigem JSON, abgebrochener Übernahme, fehlendem Speicherplatz und zustandsbehafteten Programmen geprüft.

## Umsetzungsstand

- **K-01 bis K-12** enthalten Implementierungen und Prüfnachweise. Der [Stand 1.1.0](CHANGELOG.md) richtet sich an lokale Anwendungen. K-10 umfasst auch einen [Hörtest mit Orca](docs/users/editor.md#native-sprachausgabe) mit Prüfung auf doppelte Positionsansagen.
- **K-13 bis K-16** umfassen einen [TypeScript-Client](docs/roles/integrations/README.md#typescript-client), [versionierte Module](docs/users/cli.md#lokale-module-einbinden), eine [isolierte Einzelsitzung](docs/decisions/ADR-007-isolation.md) und eine [Python-VM](BYTECODE.md#bytecode-in-python-ausführen). Der Betrieb als öffentlicher Dienst erfordert zusätzliche Prüfungen.
- **R-01 und R-02** haben [24 Pilotläufe](docs/decisions/pilot-results.md) einschließlich der [Ausschnittvarianten](docs/decisions/pilot-patches.md). Der [Studienablauf](docs/decisions/study.md) ist mit synthetischen Kontrollen geprüft. Für die Hauptstudie fehlen unabhängige Referenzen und neue Aufgaben. **R-03** enthält [Messwerte für drei Programme](docs/decisions/load-cost.md).

## Ausgangspunkt in Kern 1.0

| Bereich | Was im Repository nachvollziehbar ist | Grenze der Aussage |
| --- | --- | --- |
| Sprache | [Schema](kern.schema.json), Typprüfung und `node cli.mjs ops` beschreiben sechs Typen, 30 Operationen und begrenzte Graphen. | Die Formprüfung allein erkennt weder Zyklen noch fachliche Fehler. |
| Gezielte Änderungen | [Eigenschaftstests](test/properties.test.mjs) prüfen alle 32 Belegungen des Sync-Modells, Teilausschnitte und die atomare Anwendung von Patches. | Die 32 Fälle decken eine kleine Modellannahme ab. Sie messen weder eine echte NAS noch die Qualität eines Sprachmodells. |
| Compiler und VM | [Binärformat](BYTECODE.md), [Codec-Tests](test/codec.test.mjs) und [VM-Tests](test/vm.test.mjs) decken Kodierung, Rückübersetzung und ungültige Anweisungen ab. | Quellprogramm und Bytecode nutzen dieselbe VM. Ein gemeinsamer Logikfehler kann bei einem Vergleich unentdeckt bleiben. |
| Dienste und Zustand | Die [Integrationstests](test/integration.test.mjs) üben echte lokale HTTP-Anfragen, Wiederaufnahme aus einer Datei und Fehlerfälle. | Die Sperre gilt für kooperierende lokale Schreiber. Externe Wirkungen eines POST bleiben bei einem späteren Fehler möglich. |
| Bedienung | Der [Offline-Editor](Kern.html) bietet Graph, Tests, Trace, Bytecode und Sitzungen. [Editor-Tests](test/editor.test.mjs) verwenden vereinfachte DOM-Elemente. | [Tastaturtests](tools/editor-browser.js) und [virtueller Screenreader](tools/editor-reader.js) ergänzen die DOM-Tests. |
| Dokumentation | Der [Generator](tools/docs.mjs) gleicht Schema, CLI und Laufzeit ab und erzeugt [Modellkontext](docs/ai/context.json), [technische Referenz](docs/ai/reference.md), [KI-Anleitung](AI.md) und Editor. | Der Abgleich erkennt Abweichungen zwischen Dateien. Inhaltliche Fehler in gemeinsam verwendeten Quellen bleiben möglich. |
| KI | Die [Latenzregel](examples/latency.kern.json) wird gegen [1.024 berechnete Referenzfälle](test/generation.test.mjs) geprüft. | Das ist ein Programm mit vielen Eingaben. Für eine Erfolgsquote braucht es unabhängige Generierungen über mehrere Aufgaben. |

Für die lokale Bestandsaufnahme dienen `npm run verify`, `npm run demo` und `node cli.mjs ops`. Die Demo nutzt einen lokalen HTTP-Dienst. Ein erfolgreicher lokaler Lauf belegt noch keinen veröffentlichten Release oder erfolgreichen Lauf auf GitHub.

**Ein kleiner erster Beitrag** ergänzt die [festen Binärbeispiele](test/compatibility.test.mjs) um einen zusätzlichen Grenzfall, etwa einen Text mit führendem Dollarzeichen. Die [Sprachentwicklung](docs/roles/language/README.md) und die [Qualitätssicherung](docs/roles/qa/README.md) helfen bei der Einordnung.

## So liest du die Prioritäten

Die Bezeichnungen in den folgenden K-Abschnitten beziehen sich auf die ursprüngliche Reihenfolge. **Jetzt** sichert die bestehenden Formate und die Nachprüfbarkeit. **Danach** verbessert konkrete Arbeitsabläufe. **Später** enthält Optionen mit einer eigenen Entscheidung vor der Umsetzung. **Forschung** darf parallel beginnen. Die Kürzel sind stabile Verweise für Beiträge und Diskussionen. Sie sind keine GitHub-Issue-Nummern. Die Reihenfolge enthält weder Termine noch Zusagen an eine bestimmte Person.

Bei einer Änderung bleibt die ID erhalten. Verlinke Prüfnachweis und betroffene Entscheidung. Ist ein Ziel teilweise erreicht, beschreibe den Rest. Der aktuelle Code und die Tests sind die erste Anlaufstelle für den tatsächlichen Funktionsumfang.

## Jetzt · Nachweisbare Grundlagen

### K-01 · Sprachregeln absichern

**Lokal umgesetzt** — [30 Beispielprogramme](examples/operations.json) enthalten 82 von Hand bestimmte Sollwerte. Die [Operationstests](test/operations.test.mjs) prüfen sie als Quelle und Bytecode sowie Signaturen, Operanden, Fehlercodes und Pfade. `node cli.mjs ops round | node cli.mjs test -` führt drei Fälle einzeln nachvollziehbar aus. Die Tests prüfen ausgewählte Schemaregeln direkt. Ein unabhängiger JSON-Schema-Validator ist nicht Teil dieses Prüflaufs.

**Ausgangspunkt** ist [ADR-001](docs/decisions/ADR-001-graph.md). Vergleiche den Operationskatalog mit Schema, Beispielen und Referenz. Trenne Syntaxfehler, Typfehler und Laufzeitfehler.

**Abnahme** — Für jede Operation gibt es einen zulässigen Fall mit unabhängig berechnetem Ergebnis und einen gezielten Fehlerfall. Eine Abweichung bei Name, Anzahl oder Reihenfolge der Operanden fällt auf. Wo das Schema bewusst mehr zulässt, zeigt ein Test, welche semantische Prüfung greift. Grenzfälle umfassen leere Listen, `0` als Divisor und die Schreibweise von Dollarzeichen.

### K-02 · Bestehende Binärdateien lesbar halten

**Umgesetzt** — Zwei [feste Vektoren](test/compatibility.test.mjs) prüfen Version 1 einschließlich einer Negativkontrolle mit vertauschten Opcodes. [Format und erwartete Ergebnisse](BYTECODE.md#feste-referenzen-für-version-1).

**Abhängigkeit** — K-01 und [ADR-002](docs/decisions/ADR-002-bytecode.md). Sichere kleine, von der aktuellen Implementierung unabhängige Referenzdateien oder Hexfolgen der Version 1. Ein Beispiel soll Zustand, Funktion und API-Pfad kombinieren.

**Abnahme** — Ein unveränderter Referenzvektor lässt sich laden und mit vorgegebenen Eingaben ausführen. Opcode, Operanden und Ergebnis entsprechen der dokumentierten Fassung. Unbekannte Versionen und fehlerhafte Adressen scheitern vor einer Dienstanfrage. Ein absichtlich vertauschtes Opcode-Paar lässt die Kompatibilitätsprüfung fehlschlagen.

### K-03 · Fehler reproduzierbar machen

**Umgesetzt** — [128 deterministische Graphen](test/graphs.test.mjs) durchlaufen je drei Zustände. Die [Referenz](tools/graph-check.mjs) beschränkt sich auf kleine Ganzzahlen, Listen, Addition, Subtraktion, Vergleich und Verzweigung. Bei Abweichung werden Ausgaben und entbehrliche Knoten entfernt, bis der Fehler mit dem verbleibenden Graphen nachvollziehbar ist. Einzellauf mit `node tools/graph-check.mjs 42`.

**Abhängigkeit** — K-01. Ergänze die festen Tests um reproduzierbar erzeugte kleine Graphen. Vergleiche sie für einen festgelegten Teil der Sprache mit einer separat geschriebenen Referenz. Nimm Zweige, Listen, überlappende Ausgaben und mindestens zwei Zustandsübergänge auf.

**Abnahme** — Zum Fehlschlag gehören Startwert des Generators, minimierter Graph, Eingabe, vorheriger Zustand, Soll- und Istwert sowie ein lokaler Wiederholungsbefehl. Die Referenz verwendet weder den Kern-Compiler noch die Implementierung der geprüften Operation. Fehler im Generator werden gesondert ausgewiesen.

### K-04 · Dokumentation aus der Laufzeit prüfen

**Bereits lokal umgesetzt** — Der [Prüflauf](tools/verify.mjs) führt über `npm run verify` die Dokumentationsprüfung und die Tests aus. Der Generator prüft lokale Links, JSON-Codeblöcke und die Ergebnisse der Editorbeispiele. Änderungen am Quelltext der KI-Anleitung gehören in die [Vorlage](docs/ai/prompt.md).

**Umgesetzt** — [Negativtests](test/docs.test.mjs) prüfen fehlerhafte Verweise, JSON, veraltete Ausgaben und zwei Neuaufbauten ohne bestehende Zieldateien. Der [Workflow](.github/workflows/verify.yml) prüft auch direkte Pushes mit Leserechten und vergleicht den Arbeitsbaum. [ADR-005](docs/decisions/ADR-005-maintenance.md) beschreibt die Trennung von automatischer und fachlicher Prüfung.

**Abnahme** — Zwei saubere Builds mit identischer Eingabe erzeugen dieselben Dateien. Eine veraltete generierte Referenz, ein ungültiges Beispiel oder ein defekter lokaler Dokumentationslink lässt die zugehörige Prüfung mit Dateipfad scheitern. Ein Prüflauf ändert keine versionierten Dateien. Wenn GitHub Actions freigeschaltet ist, reproduziert der Workflow die lokale Prüfung mit Leserechten. Der Nachweis eines aktiven Workflows ist ein Lauf zum geprüften Commit.

### K-05 · Weitergabe sensibler Daten begrenzen

**Umgesetzt** — [Exportübersicht und Prüfnachweise](docs/users/exports.md). Der Editor kann Testdaten aus dem kopierten Teilprogramm entfernen. Patch-Diagnosen verzichten auf Soll- und Istwerte.

**Ausgangspunkt** — [ADR-003](docs/decisions/ADR-003-host.md). Verfolge mit synthetischen Markierungen den Weg von Eingaben, API-Antworten, Tests und Zustand bis zu CLI-Ausgabe, Fehlermeldungen, Browserexport und kopiertem KI-Kontext.

**Abnahme** — Eine Tabelle je Exportweg benennt die enthaltenen Felder. Ein Test zeigt, dass das simulierte Bearer-Token die konfigurierte Anfrage erreicht und in keinem Diagnosekanal auftaucht. Für bewusst exportierte Nutzdaten gibt es eine Vorschau oder eine klare Warnung. Auch in Tests eingebettete Rohantworten sind berücksichtigt. Der Prüfbericht enthält ausschließlich synthetische Daten.

### K-06 · Einen MIT-Release nachvollziehbar vorbereiten

**Vollständigkeit** — Die Archivprüfung verlangt einen vollständigen Testlauf einschließlich Python. The [type checker](tools/typecheck/package.json) runs in CI.

**Abschlussprüfung** — [Archivvergleich und Herkunft](docs/maintainers/README.md#archiv-und-lieferumfang), Prüfung der Lockdateien und Paketexporte. Der CI-Auftrag unter Node 24 wiederholt die Archivprüfung. Die [Auslieferungsprüfung](docs/maintainers/README.md#offline-editor) vergleicht beide Sprachseiten, Laufzeit, KI-Anleitung und Offline-Download mit dem Quellstand.

**Vorbereitung umgesetzt** — [Archivprüfung](docs/maintainers/README.md#quellarchiv-prüfen) mit sauber entpacktem Git-Stand, Versionsbericht, Tests und Demo. Die fachliche Freigabe und Rechteprüfung durch die Projektverantwortung bleiben separat.

**Stand** — MIT-Lizenz, Handbuch, Beitragswege, Vorlagen und [Umstieg auf 1.1.0](docs/maintainers/README.md#umstieg-auf-110) sind dokumentiert. Git-Tag und Paketveröffentlichung sind getrennte Entscheidungen.

**Abhängigkeit** — K-02, K-04 und K-05. Der [MIT-Lizenztext](LICENSE) liegt vor. Prüfe für den jeweiligen Stand Rechte an neu eingebrachten Dateien, Beitragsweg, vertraulichen Meldeweg für Sicherheitsprobleme, Änderungsübersicht und die getrennten Versionsnummern von Paket, Sprache, Bytecode und Zustand.

**Abnahme** — Eine zweite Person kann den vorgesehenen Stand in einer sauberen Arbeitskopie prüfen, den Editor reproduzieren und die Demo ausführen. Das vorgesehene Archiv enthält Lizenz, Anleitungen, Beispiele und Tests. Lokale Zustände, Sitzungen, Schlüssel und private Dienstkonfigurationen fehlen. Die Freigabe benennt Betriebssysteme und Node-Versionen, auf denen tatsächlich geprüft wurde. Die Veröffentlichung auf einer Paketplattform ist eine eigene Entscheidung.

## Danach · Arbeitsabläufe ausbauen

| ID und Ziel | Setzt voraus | Überprüfbares Ergebnis |
| --- | --- | --- |
| **K-07** Dienstaufrufe vorab anzeigen | K-05 | Eine lokale Vorschau listet für jede deklarierte API Methode, bereinigtes Ziel und Feldnamen. Ein Test mit ungenutztem Zweig zeigt auch dessen Dienst. Die Vorschau führt keine Anfrage aus und gibt weder Werte noch Token aus. **Umgesetzt** mit [plan](docs/users/services.md#dienstvorschau) und [Loopback-Prüfung](test/integration.test.mjs). |
| **K-08** Zustand sicher wechseln | K-02, K-05 | Ein dokumentierter Trockenlauf erkennt fremde Instanzen und inkompatible Schemata. Ein Test migriert eine Kopie, simuliert Abbruch und stellt den alten Stand wieder her. Bestehende Dateien der Version 1 bleiben lesbar oder erhalten einen expliziten Umstieg. **Umgesetzt** mit [expliziter Kopie in Version 2](docs/users/services.md#instanz-und-zustand-prüfen), [Abbruchtest](test/host.test.mjs) und [Rückweg](test/integration.test.mjs). |
| **K-09** Diagnose für CLI und Entwicklungsumgebungen | K-01, K-03 | Verweise auf betroffene IDs, JSON-Pfade und Quellpositionen stimmen für UTF-8, BOM, CRLF und doppelte Schlüssel. Ein Client kann Fehler über Code und Pfad auswerten. Bisherige Exitcodes bleiben durch Tests abgesichert. **Umgesetzt** mit [Positionsangaben](docs/users/troubleshooting.md#quellpositionen) und [Diagnosetests](test/diagnostics.test.mjs). |
| **K-10** Editor barriereärmer machen | K-04 | Tests in echten Browsern dokumentieren Navigation per Tastatur, sichtbaren Fokus, Rückkehr aus Dialogen, verständliche Fehler und eine Textalternative mit den Abhängigkeiten eines Knotens. Die Hauptabläufe gelingen bei 200 % Zoom und mit einem dokumentierten Screenreader. **Browserprüfung bestanden** in Chromium und Firefox, [200 % Browserzoom und virtueller Screenreader](docs/users/editor.md#bedienprüfung) in Chromium. Tastaturablauf bei aktivem VoiceOver geprüft. Die Ansagen von Orca unter Linux wurden geprüft. Die Sprachausgabe von VoiceOver wurde nicht aufgezeichnet. [Offline-CI](tools/browser/verify.mjs) ergänzt. Beim Ersetzen ungesicherter Eingaben, Zustände oder Patchentwürfe fragt der Editor nach. |
| **K-11** Große Graphen bedienbar halten | K-03, K-10 | Messe auf benannter Hardware Öffnen, Prüfen und Anzeigen bei 149, 150 und 151 Graphenelementen sowie an der Sprachgrenze. Auch bei entfallender Zeichnung bleiben Auswahl, Fehlersuche und Teilprogramm über eine zugängliche Liste erreichbar. **Umgesetzt** mit Seitennavigation, Suche und [Browsermessungen](docs/users/editor.md#große-graphen). |
| **K-12** Änderungen vor der Übernahme bewerten | K-03, K-05 | Eine Vorschau zeigt betroffene Ausgaben, mitbenutzte Funktionen und Folgezustände. Konflikte in einem zweiten Knoten verwerfen die ganze Änderung. Bei null Tests steht ein sichtbarer Hinweis. Ein Regressionstest deckt die Auswirkung außerhalb des gezeigten Ausschnitts ab. **Umgesetzt** mit [Vorschau](docs/users/cli.md#einen-patch-prüfen-und-übernehmen), Editorbestätigung und [Regressionstests](test/preview.test.mjs). |

## Erweiterungen · Einsatz und Grenzen

| ID | Entscheidung vorab | Kleinstes prüfbares Ergebnis |
| --- | --- | --- |
| **K-13** Typisierte Bibliothek und Editorintegration | Nach K-09 klären, welche Integration zwei reale Arbeitsabläufe erleichtert. | Ein schmaler TypeScript-Client liest Katalog, Diagnosen und Ergebnisse. Ein Beispieldokument erzeugt in CLI und Editor dieselben Fehlerpfade. **Umgesetzt** als [lokaler Client](docs/roles/integrations/README.md#typescript-client) mit gemeinsamem Fehlerdokument. |
| **K-14** Wiederverwendbare Module | Nach K-01 und K-12 prüfen, ob lokale Funktionen und Teilgraphen konkrete Aufgaben offenlassen. | Eine Spezifikation löst Namenskonflikte, Versionen und Zyklen. Ein lokaler Prototyp reproduziert dieselben Tests ohne Netzbezug oder zusätzliche Rechte. **Prototyp geprüft** mit [Namens- und Versionsregeln](docs/decisions/ADR-006-modules.md) und [Batch-Vergleich](test/modules.test.mjs). [Paketformat 1](docs/users/cli.md#lokale-module-einbinden) mit Inhaltsbindung, CLI und Testpflicht ergänzt. |
| **K-15** Isolierter Ausführungsdienst | Nach K-05, K-07 und K-08 ein Betriebs- und Bedrohungsmodell für fremde Programme prüfen. | Ein isolierter Versuch begrenzt Laufzeit, Speicher, Dateisystem und Netzwerk außerhalb der VM. Zwei Testmandanten können keine Zustände oder Dienstrechte teilen. Ein Abbruch räumt den Arbeitsbereich auf. **Lokaler Versuch bestanden** unter [explizitem Bedrohungsmodell](docs/decisions/ADR-007-isolation.md), ohne öffentlichen Endpunkt. [Pool mit Lastgrenzen und Shutdown](docs/decisions/ADR-007-isolation.md#lebenszyklus-und-lastgrenzen) geprüft. [Einzelsitzung im Container](docs/decisions/ADR-007-isolation.md#container-für-eine-einzelne-sitzung) mit eigener CI-Prüfung. Sitzungsfristen und Zeilenkontingent schließen verwaiste Sitzungen auch bei unvollständigen Eingaben. [Stapel im Container](docs/decisions/ADR-007-isolation.md#private-stapel-im-container) mit widerrufbaren Berechtigungen, Parallelitätsgrenzen und CI-Nachweis ergänzt. Externe Betriebsprüfung offen. |
| **K-16** Zweite VM oder WebAssembly | K-02 und R-03 müssen einen konkreten Portabilitäts- oder Leistungsbedarf zeigen. | Der Prototyp besteht dieselben Referenzvektoren, Fehler- und Grenzfälle. Ein Bericht nennt Abweichungen sowie Kosten für Start, Übertragung und Wartung. **Numerischer Python-Prototyp** nach [Kostenmessung](docs/decisions/load-cost.md) mit [76 Vergleichsfällen und Grenzen](docs/decisions/numeric-vm.md). [Vollständiger Python-Leser](BYTECODE.md#python-prüfung-für-kern-01) an 365 Abbildern geprüft. [Laufzeit für alle 30 Operationen](BYTECODE.md#bytecode-in-python-ausführen) mit 495 Ausführungsvergleichen. |

## Forschung · Offene Hypothesen

| ID | Frage | Was die Entscheidung ermöglicht |
| --- | --- | --- |
| **R-01** Blindvergleich | Löst ein Modell dieselbe Aufgabe mit Kern häufiger oder mit weniger Kontext als mit JavaScript? | [Versuchsplan](docs/decisions/ADR-004-evaluation.md) vorab festschreiben. Nach K-01 und K-05 verdeckte Aufgaben ausführen. Ersttreffer, Regressionen, Token, Laufzeit und Unsicherheit pro Aufgabenfamilie berichten. [Pilotprotokoll P1](docs/decisions/pilot.md) vor dem Versuch festgelegt. **Pilot ausgeführt** und [ausgewertet](docs/decisions/pilot-results.md). Unabhängige Hauptstudie offen. [Vorprüfung ohne Modellaufruf](docs/decisions/study.md#vorprüfung-ohne-modellaufruf) zählt Gruppen und sperrt bekannte Testaufgaben. [S1](docs/decisions/study.md) mit getrennten Referenzen und 28 synthetischen Erstversuchen vorbereitet. Vor dem Start verlangt S1 ein getrennt ausgefülltes Prüfblatt. Jede Eingabe wird in einer eigenen VM ausgewertet. |
| **R-02** Nutzen von Ausschnitten und Patches | Welcher Anteil eines möglichen Vorteils stammt aus der Darstellung, welcher aus der gezielten Kontextauswahl? | Im selben Modell vollständiges JSON, Ausschnitt und Patch getrennt variieren. Die Abnahme verwendet immer das vollständige Programm. R-01 liefert Aufgaben und Auswertung. [P1](docs/decisions/pilot.md) trennt Patchformat und Ausschnitt. **Pilot ausgeführt** und [getrennt ausgewertet](docs/decisions/pilot-patches.md). Die Unsicherheit bleibt groß. [S1](docs/decisions/study.md) vergleicht nur explizit freigegebene Ausschnitte am Gesamtprogramm. [Gepaarte Gruppenauswertung](docs/decisions/study.md#gepaarte-auswertung-und-fallzahl) und Fallzahlplanung geprüft. |
| **R-03** Kosten des Ladewegs | Ab welcher Anzahl von Wiederholungen rechnet sich vorbereiteter Bytecode? | Nach K-02 die Zeit für Parsen, Prüfen, Kompilieren, Laden und wiederholtes Ausführen getrennt messen. Dieselben Programme und Ausgaben verwenden. Kaltstart, warme Läufe, Speicher, Plattform und Streuung dokumentieren. **Gemessen** für drei Programme, [Messweg, Streuung und Schwellen](docs/decisions/load-cost.md). |

## Bewusste Grenzen und offene Entscheidungen

- Kern 1 bleibt eine Sprache für begrenzte Datenflussgraphen. Beliebige Skripte, ungeprüfte Erweiterungen, Endlosschleifen und vom Programm frei gewählte Netzwerk- oder Dateiziele sind für diesen Umfang ausgeschlossen.
- Die Dateisperre ersetzt keine verteilte Transaktion. Automatische Wiederholungen schreibender Dienste und Garantien über eine exakt einmalige Verarbeitung setzen einen eigenen Entwurf voraus.
- In den Offline-Editor gehören keine verdeckten Modellaufrufe, keine Telemetrie und keine automatische Übertragung von Programmen. Eine neue externe Integration braucht eine sichtbare Entscheidung über Daten und Rechte.
- K-02 sichert KERN 01 für 1.1 mit [historischen Dateien](BYTECODE.md#kompatibilität-in-11) ab. Die Dauer der Unterstützung bei einem künftigen Formatwechsel bleibt offen. Das Pilotprotokoll legt Modell und Qualitätsgrenzen für P1 fest. Modellwahl und Stichprobengröße einer unabhängigen Hauptstudie bleiben offen.
- Eine automatische Prüfung darf Abweichungen melden und einen überprüfbaren Änderungsvorschlag vorbereiten. Freigabe, Zusammenführung und Veröffentlichung bleiben nachvollziehbare separate Schritte.
