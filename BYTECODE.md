# KERN 01

Der Compiler übersetzt Bezeichner in lokale Registeradressen und legt wiederverwendbare Literale in einem gemeinsamen Pool ab. Die VM liest direkt die numerischen Anweisungen. Der Loader validiert zuerst die Binärstruktur und die Adressen, rekonstruiert für die gemeinsame Typprüfung den ausführbaren Graphen und prüft, ob seine erneute Absenkung dieselbe Anweisungsstruktur erzeugt. Eine geladene Instanz kann mehrfach mit neuen Eingaben und Zuständen laufen.

## Dateiaufbau

Die ersten fünf Bytes sind `4B 45 52 4E 01`. Danach folgt genau eine Liste mit sieben Einträgen in dieser Reihenfolge.

| Index | Inhalt | Format je Eintrag |
| ---: | --- | --- |
| 0 | Konstanten | Zahl, Text oder boolescher Wert |
| 1 | Eingaben | `[id,type]` |
| 2 | Zustand | `[id,type,init,nextAddress]` |
| 3 | API | `[id,type,path]` |
| 4 | Funktionen | `[id,parameters,instructions,resultAddress]` |
| 5 | Hauptprogramm | `[id,opcode,...operands]` |
| 6 | Ausgaben | `[id,address]` |

Typcodes 0 bis 5 stehen der Reihe nach für num, bool, str, num[], bool[] und str[]. Im Hauptprogramm werden zuerst Eingaben, dann Zustand und API-Werte in Deklarationsreihenfolge nummeriert. Darauf folgen die Anweisungen in der Reihenfolge des Quellobjekts. Jede Funktion hat einen lokalen Registersatz mit den Parametern ab Register 0. Parameter haben das Format der Eingaben. Eine negative Adresse a bezeichnet die Konstante an Position −1−a. Alle anderen Adressen bezeichnen Register.

| Opcode | Operationen in aufsteigender Reihenfolge |
| --- | --- |
| 0–10 | add, sub, mul, div, mod, min, max, abs, floor, ceil, round |
| 11–16 | gt, ge, lt, le, eq, ne |
| 17–21 | and, or, not, if, concat |
| 22–25 | len, at, sum, range |
| 26–29 | call, map, filter, fold |

Bei den letzten vier Operationen ist der erste Operand ein nullbasierter Funktionsindex. Alle übrigen Operanden sind Adressen. Die VM startet bei den Ausgaben und Folgezuständen, löst Abhängigkeiten nach Bedarf auf und speichert berechnete Register pro Aufruf. Sie wertet unbenötigte Zweige von if, and und or nicht aus. Tests und externe Konfigurationen werden nicht kompiliert.

## Binäre Werte

| Hex | Darstellung |
| --- | --- |
| 00–7F | Ganzzahl von 0 bis 127 |
| 80–BF | UTF-8-Text mit Länge in Bytes gleich Tag minus 80 hex |
| C0–DF | Liste mit Tag minus C0 hex Elementen |
| E0–EF | Objekt mit Tag minus E0 hex Schlüssel-Wert-Paaren |
| F0, F1, F2 | null, false, true |
| F3 | 128 plus vorzeichenlose LEB128-Zahl |
| F4 | −1 minus vorzeichenlose LEB128-Zahl |
| F5 | Endliche IEEE-754-Zahl mit 64 Bit, Little Endian |
| F6, F7, F8 | Langer Text, Liste, Objekt mit vorangestellter LEB128-Länge |
| F9 | Text mit isolierten Surrogaten, Anzahl UTF-16-Codeeinheiten als LEB128 und Nutzdaten in UTF-16LE |
| FA–FF | Reserviert |

Objektschlüssel sind Texte. Die Länge von UTF-8-Texten zählt Bytes. Listen zählen Elemente, Objekte zählen Paare. Ganze Zahlen im sicheren JavaScript-Bereich werden mit den Ganzzahl-Tags gespeichert, außer negativer Null. Der Decoder prüft unter anderem die Grenzen von 4 MiB, 160 Containerebenen, einer Million Werten einschließlich Objektschlüsseln und 32.768 UTF-16-Codeeinheiten je Text.

## Feste Referenzen für Version 1

Die [Kompatibilitätstests](test/compatibility.test.mjs) enthalten zwei von Hand kodierte Dateien. Die erste berechnet `round(x)`. Die zweite liest den Zustand `s` (anfangs 10) und die Antwort `a.data[0]`. Funktion `f` zieht den Messwert vom Zustand ab. Register 2 liefert die Differenz, Register 3 addiert die Konstante 1 für den Folgezustand. Bei Messwerten 3 und 5 folgen die Ausgaben 7 und 3 sowie die Zustände 8 und 4.

Diese Vektoren bleiben für Leser der Version 1 unverändert. Eine inkompatible Änderung benötigt eine eigene Version und einen dokumentierten Umstieg.

## Kompatibilität in 1.1

Der [ursprüngliche Compiler](https://github.com/fabus961/kern/tree/944815bd593eee48ad8aeba1ec58cfe347cdd5b4) hat die fünf [historischen Abbilder](test/fixtures/kern-1.0.json) aus den damaligen Beispielen erzeugt. Die damalige VM lieferte für die zugehörigen Eingaben und den Monitor-Mock Ausgaben, Schrittzahlen und den Folgezustand. Die Kompatibilitätsprüfung für 1.1 lädt diese Bytes direkt in JavaScript und Python und prüft die gespeicherten Werte. Eine Rückübersetzung mit erneuter Kompilierung muss dieselben Bytes liefern. Erzeuge die historischen Abbilder bei Änderungen am Compiler nicht neu.

Für ein Update von 1.0 auf 1.1 ist keine Bytecode-Migration erforderlich. Bewahre die Quellen mit Tests und die ursprünglichen Binärdateien für den Rückweg auf. Eine fremde Versionskennung wird vor der Ausführung abgelehnt. Ändere das Versionsbyte nie von Hand. Weitere Formatgenerationen und deren Unterstützungsdauer sind noch nicht festgelegt.

## Reproduzieren

~~~sh
node cli.mjs compile examples/monitor.kern.json monitor.kbc
node cli.mjs disasm monitor.kbc
node cli.mjs decompile monitor.kbc
~~~

Bei den fünf mitgelieferten Programmen ergeben sich die folgenden Größen. Verglichen wird mit kompaktem JSON ohne Tests. Die Dateigröße erlaubt keine Aussage zum Tokenverbrauch eines Sprachmodells.

| Beispiel | JSON in Byte | KBC in Byte |
| --- | ---: | ---: |
| NAS-Sync | 354 | 149 |
| Upload | 386 | 175 |
| Dateistapel | 300 | 111 |
| Latenz | 460 | 170 |
| Monitor | 629 | 227 |

## Python-Prüfung für KERN 01

Der [Python-Leser](src/kern_vm.py) prüft den vollständigen typisierten Aufbau vor der Ausführung. `validate(bytes)` liefert Anzahlen der sieben Tabellen. Ungültige Eingaben führen zu `Fault` mit dem Code `BYTECODE`. Die [Vergleichstests](test/python.test.mjs) prüfen für 365 Abbilder, ob Python und Node dieselbe Ladeentscheidung treffen. Sie enthalten alle Operationsbeispiele, erzeugte Graphen und beschädigte Abbildungen.

```sh
node cli.mjs compile examples/batch.kern.json batch.kbc
python3 -B -c "from pathlib import Path; from src.kern_vm import validate; print(validate(Path('batch.kbc').read_bytes()))"
```

Die Bibliothek benötigt Python ab 3.10. Sie erwartet ein vollständiges KERN-01-Abbild mit höchstens 4 MiB. Objekte und null haben im typisierten Programmabbild keine zulässige Position und werden direkt verworfen. Die Binärversion ändert sich durch diesen Leser nicht.

## Bytecode in Python ausführen

Kompiliere vorab die Datei `batch.kbc` wie oben und starte im Projektordner eine Python-Sitzung. Du kannst dieselbe geladene Funktion beliebig oft aufrufen. Node wird zur Ausführung nicht benötigt.

```python
from pathlib import Path
from src.kern_vm import load, Fault

run = load(Path("batch.kbc").read_bytes())
first = run({"sizes": [9, 10, 11]}, trace=True)
assert first["out"] == {"parts": [1, 1, 2], "total": 4}
assert run({"sizes": []})["out"]["total"] == 0
```

`load(blob)` validiert das gesamte Programm. Jeder Aufruf erhält neue Register und ein eigenes Schritt- und Datenbudget. Mit `trace=True` enthält die Antwort die ausgeführten Hauptknoten und gegebenenfalls `sources`. Übergib den letzten Folgezustand explizit mit `state=antwort["state"]`. Ein Programm mit API-Bindungen erhält synthetische Antworten als `mock`. Python öffnet keine Dienste und speichert keinen Zustand. Übernimm einen Folgezustand erst nach erfolgreicher Rückgabe.

Fehler haben `Fault.code` und `Fault.path`. Bei ungültigem Bytecode bleibt der Pfad leer. Die [Tests](test/python.test.mjs) prüfen alle 30 Operationen, Unicode, verzögerte Zweige, Aufrufe, Schleifen über Listen, Zustandsfolgen und Grenzfälle. Zahlen werden als IEEE-754-Doppelwerte berechnet. Die Aufrufer begrenzen die Größe der Eingabedatei vor dem Lesen und übergeben ausschließlich JSON-kompatible Werte. Für fremde Programme ist zusätzlich eine äußere Ausführungsgrenze erforderlich.
