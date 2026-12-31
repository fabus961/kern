# Programme im Terminal ausführen

[Handbuch](README.md) · [Dienste und Zustand](services.md) · [Fehlersuche](troubleshooting.md)

Nach `npm install kern-graph` kannst du `node cli.mjs` durch `npx kern` ersetzen. Die hier verwendeten Beispieldateien liegen im [Projekt](../../examples/upload.kern.json). Die Befehle laufen mit Node.js ab Version 20. Die Beispiele mit Dateinamen funktionieren auch in PowerShell. Für direktes JSON und Umleitungen verwenden die Beispiele die Syntax von Bash und Zsh.

## Prüfen, testen, ausführen

```sh
node cli.mjs check examples/latency.kern.json
node cli.mjs test examples/latency.kern.json
node cli.mjs run examples/latency.kern.json examples/latency.input.json --trace
```

`check` prüft Namen, Typen, Abhängigkeiten und die Form der Tests. `test` vergleicht jeden eingebetteten Fall mit seinen Sollwerten. `run` führt die angeforderten Eingaben aus. Ein Aufruf von `run` kann erfolgreich sein, obwohl ein anderer Fall in `test` fehlschlägt. Prüfe deshalb Änderungen vor der Verwendung mit `test`.

Die Latenzprüfung entfernt `-1` aus den fünf Messwerten und vergleicht den Mittelwert von 43,5 ms mit einem Budget von 40 ms. Im Ergebnis steht `"out":{"count":4,"average":43.5,"over":true}`. Das Protokoll enthält die ausgewerteten Hauptknoten. `steps` zählt auch Funktionsaufrufe und lokale Berechnungen.

## Befehlsübersicht

| Aufruf nach `node cli.mjs` | Ergebnis |
| --- | --- |
| `--help`, `-h` oder kein Argument | Hilfe als Text |
| `--version` | Versionsnummer |
| `ops` | Typen, Signaturen aller Operationen und Grenzen als JSON |
| `ops NAME` | Ausführbares Beispielprogramm mit eingebetteten Tests für eine Operation |
| `module-digest MODUL` | SHA-256 des geprüften Moduls |
| `link PAKET` | Eigenständige Quelle nach Prüfung aller Importe und Tests |
| `plan PROGRAMM --services KONFIG` | [Dienstvorschau](services.md#dienstvorschau) ohne Anfrage für JSON oder Bytecode |
| `check PROGRAMM` | Struktur, abgeleitete Typen, Abhängigkeiten und Anzahl der Tests |
| `test QUELLE` | Bericht mit `passed`, `failed` und `results`. Bei null Tests sind beide Zähler 0. |
| `state-check PROGRAMM DATEI --instance ID` | [Trockenlauf](services.md#instanz-und-zustand-prüfen) ohne Schreibzugriff |
| `state-migrate PROGRAMM DATEI NEU --instance ID` | Zustand als neue gebundene Datei speichern |
| `run PROGRAMM [EINGABEN]` | Aktuelles Ergebnis, Schrittzahl und gegebenenfalls Folgezustand |
| `slice QUELLE AUSGABE` | Eigenständig ausführbares JSON für eine benannte Ausgabe |
| `preview QUELLE ÄNDERUNGEN` | Statische Auswirkungen und Testzahlen, ohne Übernahme |
| `patch QUELLE ÄNDERUNGEN` | Vollständiges geändertes Programm nach erfolgreicher Prüfung |
| `compile QUELLE NEU.kbc` | Neue Binärdatei und ein Bericht mit Dateiname, Bytezahl und Zahl bestandener Tests |
| `disasm DATEI.kbc` | Konstanten, Register, Funktionen, Anweisungen und Ausgabeadressen als JSON |
| `decompile DATEI.kbc` | Rekonstruierter Quelltext ohne eingebettete Tests |

`QUELLE` bezeichnet ein Kern-Programm als JSON. `PROGRAMM` akzeptiert zusätzlich eine Datei mit der Endung `.kbc`. Für JSON-Argumente kannst du einen Dateipfad, ein direktes Objekt oder Array oder einmal pro Aufruf `-` für die Standardeingabe einsetzen. Ohne `EINGABEN` verwendet Kern `{}`. Eine Editorsitzung musst du im [Editor](editor.md) öffnen und als Programm speichern, bevor du sie der CLI übergibst.

```sh
node cli.mjs run examples/upload.kern.json '{"sizeMB":50}'
printf '%s\n' '{"sizeMB":51}' | node cli.mjs run examples/upload.kern.json -
```

Bei 50 MB erhältst du `direct` und einen Teil, bei 51 MB `chunked` und sechs Teile.

## Eine Operation ausprobieren

`ops` zeigt alle Namen und Signaturen. Mit einem Namen erhältst du das zugehörige [Beispiel](../../examples/operations.json) als Kern-Programm. Unter `in` stehen die erwarteten Felder und Typen, unter `tests` konkrete Eingaben und Sollwerte.

```sh
node cli.mjs ops round
node cli.mjs ops round | node cli.mjs test -
node cli.mjs ops round | node cli.mjs run - '{"x":-1.5}'
node cli.mjs ops fold | node cli.mjs run - '{"costs":[20,35],"budget":100}'
```

Die drei Rundungstests bestehen. Genau zwischen zwei ganzen Zahlen wählt `round` die größere, hier −1. Das Beispiel für `fold` zieht zuerst 20 und dann 35 vom Budget ab. Es bleiben 45. Ersetze die Liste durch `[]`, dann bleibt das Budget bei 100.

Schreibe den Namen genau wie im Katalog. Bei einem unbekannten Namen liefert `ops` den Fehler `E_USAGE` mit Exitcode 2.

## Optionen für run

| Option | Wirkung |
| --- | --- |
| `--trace` | Fügt `trace` mit Knoten-ID, Operation und Wert hinzu. Bei Zustand oder API enthält `sources` den vorherigen Zustand und die aus den Antworten ausgewählten Werte. |
| `--mock ANTWORTEN` | Liefert pro API-ID die vollständige rohe JSON-Antwort aus einer Datei, direkt aus JSON oder über stdin. |
| `--services KONFIG` | Bindet die deklarierten APIs über eine separate Hostkonfiguration an echte HTTP-Dienste. |
| `--instance ID` | Bindet die Zustandsdatei an Instanz und Feldtypen. Erfordert `--state`. |
| `--state DATEI` | Lädt und speichert den Zustand. Erfordert ein Programm mit Zustandsfeldern und einen Dateipfad. `-` ist hier unzulässig. |
| `--timeout MS` | Setzt das gemeinsame Zeitlimit der Dienstaufrufe auf 1 bis 60.000 ms. Standard sind 60.000 ms. Es gilt zusätzlich das jeweilige Zeitlimit des Dienstes. |

Gib jede Option höchstens einmal an. Werte stehen in einem eigenen Argument hinter der Option. Verwende entweder `--mock` oder `--services`. Die Wartezeit für Dienste ist unabhängig vom Schrittbudget der Berechnung. Ein Protokoll kann private Werte enthalten. Prüfe die Ausgabe vor der Weitergabe.

```sh
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json --trace
```

Der Monitor meldet einen Alarm bei einem Mittelwert von 240 ms. Ohne `--state` startet der nächste Aufruf erneut mit den Startwerten. Für zwei aufeinanderfolgende Läufe und eine echte HTTP-Anfrage siehe [Dienste und Zustand](services.md).

## Kompilieren und wiederverwenden

```sh
node cli.mjs compile examples/upload.kern.json planer.kbc
node cli.mjs check planer.kbc
node cli.mjs run planer.kbc examples/upload.input.json
node cli.mjs disasm planer.kbc
node cli.mjs decompile planer.kbc
```

`compile` führt die vorhandenen Tests aus und legt die Zieldatei nur neu an. Wähle bei einem weiteren Versuch einen freien Namen. `check planer.kbc` weist null Tests aus, weil die Tests im Quellprogramm bleiben. Die Kennungen und Startwerte sind im Bytecode erhalten. Wer die Datei bekommt, kann die Berechnungen mit `decompile` einsehen. Die [Formatspezifikation](../../BYTECODE.md) erklärt die Adressen.

## Eine Ausgabe isolieren

```sh
node cli.mjs slice examples/sync.kern.json canContinue > weiter.kern.json
node cli.mjs test weiter.kern.json
node cli.mjs run weiter.kern.json '{"jobStarted":true,"nasOnline":true,"internet":true}'
```

Der Ausschnitt enthält zwei Hauptknoten und drei Eingaben. `pcOn` und `browserOpen` fallen weg. Deshalb würde die vollständige ursprüngliche Eingabedatei jetzt zusätzliche Felder enthalten. Gleiche Testfälle werden nach der Reduktion zusammengefasst. Hier bleiben vier Fälle.

`slice` folgt den Abhängigkeiten durch beide Zweige von Bedingungen und durch Funktionen. Benötigte Zustandsfelder behalten ihren bisherigen Wert. Verwende für einen Ausschnitt mit APIs die reduzierten Testdaten. Eine bisherige HTTP-Konfiguration kann noch Felder verlangen, die im Ausschnitt fehlen.

## Einen Patch prüfen und übernehmen

```sh
node cli.mjs preview examples/upload.kern.json examples/upload.patch.json
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json > geaendert.kern.json
node cli.mjs test geaendert.kern.json
```

`preview` prüft beide Graphen. `outputs` und `next` nennen mögliche Auswirkungen auf Ausgaben und Folgezustände dieses Schritts. `functions` umfasst veränderte Funktionen und direkte Aufrufziele betroffener Knoten. Die Analyse berücksichtigt alle Zweige. Selbst ein gleichwertiger Tausch kann erscheinen. `tests.failed` meldet fehlgeschlagene Fälle im Bericht, `warning` ist bei fehlenden Tests `NO_TESTS`. Ein gültiger Bericht hat auch bei Testfehlern Exitcode 0. Für die Übernahme bleibt `patch` maßgeblich.

Die [Änderungsliste](../../examples/upload.patch.json) ersetzt genau einen Knoten.

```json
[{"id":"chunked","was":["gt","$sizeMB",50],"set":["lt",50,"$sizeMB"]}]
```

`was` muss der bisherigen Operation einschließlich der Argumentreihenfolge entsprechen. `set` liefert die neue Operation. Beide Vergleiche sind hier gleichwertig. Ein lokaler Funktionsknoten erhält zusätzlich den Funktionsnamen in `fn`. Pro Ziel ist in einer Liste genau eine Änderung erlaubt.

Kern prüft alle Änderungen gemeinsam am vollständigen Programm und führt dessen Tests aus. Bei einem Fehler erhältst du kein Ersatzprogramm. Der Vergleich mit `was` schützt nur die adressierten Knoten. Für neue Knoten, neue Eingaben oder geänderte fachliche Anforderungen bearbeite das vollständige Programm und seine Tests.

**Verwende für `>` immer einen neuen Dateinamen.** Die Shell kann eine vorhandene Datei bereits vor dem Start von Kern leeren. Wähle UTF-8 für die Ausgabe und prüfe den Exitcode, bevor du das Ergebnis weiterverwendest.

Bei einer Ablehnung mit `TEST` nennt die Diagnose die Anzahl und den ersten betroffenen Testpfad. Die [Übersicht der Exportwege](exports.md) zeigt, wo Nutzdaten erscheinen können.

## Automatisierung und Exitcodes

| Code | Bedeutung | Ausgabe |
| --- | --- | --- |
| `0` | Erfolg | Ergebnisse als JSON auf stdout, Hilfe und Version als Text |
| `1` | Programm-, Datei- oder Laufzeitfehler | Fehlerobjekt auf stderr |
| `1` bei fehlgeschlagenen Testfällen von `test` | Mindestens ein Sollwert wurde verfehlt oder ein Fall konnte nicht ausgeführt werden | Testbericht auf stdout |
| `2` | Ungültiger CLI-Aufruf | Fehler mit `E_USAGE` auf stderr |

Fehler können zusätzlich [Quellposition und Knoten-ID](troubleshooting.md#quellpositionen) enthalten. Die Ergebnisindizes in `results` beginnen bei 0. Ein Bericht mit `passed = 0` und `failed = 0` ist möglich. Wenn dein Build mindestens einen Test erfordert, überprüfe zusätzlich den Zähler. Die [Fehlersuche](troubleshooting.md) ordnet Fehlercodes konkreten Korrekturen zu.

## Lokale Module einbinden

Das [Batch-Paket](../../examples/batch.bundle.json) enthält die Quelle, eine versionierte Kopie des [Blockmoduls](../../examples/batch.module.json) und die Importe. `link` liest ausschließlich dieses eine JSON-Dokument. Die Standardausgabe ist wieder ein normales Kern-Programm. Keiner der Befehle kontaktiert einen Dienst.

```sh
node cli.mjs module-digest examples/batch.module.json
node cli.mjs link examples/batch.bundle.json | node cli.mjs test -
node cli.mjs link examples/batch.bundle.json | node cli.mjs run - examples/batch.input.json
```

Prüfe die Herkunft eines Moduls vor der Übernahme. Vergleiche den berechneten Wert mit dem separat freigegebenen `sha256`. Ein Paket, in dem Inhalt und Prüfsumme gemeinsam ausgetauscht werden, bietet keinen Herkunftsnachweis. Lasse jede Version und ihre Prüfsumme zusammen mit der Änderung prüfen.

Format 1 erwartet `program`, `modules` und eine nichtleere Liste `imports`. Jeder Import nennt `module`, `version`, `as` und `sha256`. Die Prüfsumme bezieht sich auf das kompakte UTF-8-JSON von `[version, fn]` in unveränderter Schlüsselreihenfolge. Unbenutzte Module, zusätzliche Felder, falsche Prüfsummen, fehlende Tests und jeder Testfehler stoppen die Ausgabe. Die [Modulregeln](../decisions/ADR-006-modules.md) gelten auch für `linkBundle(text)` aus `kern-graph/modules`.
