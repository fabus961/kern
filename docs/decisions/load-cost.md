# R-03 · Kosten des Ladewegs

**Bei sechs bis sieben Wiederholungen** amortisierte sich das einmalige Kompilieren und Laden im warmen Node-Prozess für die drei untersuchten Beispiele. Diese Schätzung vergleicht die Mediane mit der erneuten Ausführung des schon eingelesenen Quellobjekts. Ein einzelner Kaltstart hat ein anderes Kostenprofil.

## Messung

`node tools/benchmark.mjs` auf Apple M4 Pro, arm64, macOS 27.2.1, Darwin 27.2.0 und Node 26.15.0. [Messwerte](load-cost.json) als unteres Quartil, Median und oberes Quartil. [Messprogramm](../../tools/benchmark.mjs) mit den Eingaben der Beispiele, kompaktem JSON ohne Tests und lokaler Mock-Antwort für Monitor. Jeder Lauf startet beim Initialzustand. Die Prüfung vergleicht auch Zustand und Schrittzahl.

| Warm, Median in µs | Parsen | Prüfen | Kompilieren | Laden | Quellobjekt ausführen | Geladen ausführen | Ab Lauf |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Sync | 3,95 | 3,81 | 17,27 | 7,73 | 4,78 | 0,76 | 7 |
| Batch | 4,51 | 4,64 | 19,11 | 9,36 | 7,08 | 1,69 | 6 |
| Monitor | 7,94 | 6,44 | 31,89 | 15,06 | 10,80 | 1,55 | 6 |

Je 200 Aufwärmläufe und 25 Blöcke mit je 200 Aufrufen. Die API-Zeiten enthalten die intern benötigte Prüfung bereits. Addiere sie daher nicht nochmals. Die Schwelle ist die erste ganze Zahl oberhalb von `(compile + load) / (source − prepared)`. Für vorhandenen Bytecode verglichen mit einmaligem JSON-Parsen ersetzt `load − parse` den Zähler. Die Punktschätzung liegt dann jeweils bei einem Lauf. Der Abstand ist klein und teilweise innerhalb der Streuung. Die Zahlen erlauben keine allgemeine Schwelle.

| Kalt, je neun Prozesse | JSON / Bytecode in Byte | JSON in ms (Q1–Q3) | Bytecode in ms (Q1–Q3) | Max. RSS, Median in KiB, JSON / Bytecode |
| --- | ---: | ---: | ---: | ---: |
| Sync | 354 / 149 | 24,82 (24,29–24,86) | 25,93 (25,26–26,74) | 55840 / 55968 |
| Batch | 300 / 111 | 25,08 (24,72–25,62) | 25,22 (24,91–25,98) | 55952 / 55936 |
| Monitor | 629 / 227 | 24,78 (24,55–25,00) | 25,78 (25,73–25,91) | 56032 / 56176 |

Die Reihenfolge wechselt pro Paar. Kalt umfasst Prozessstart, Modulimport, Einlesen über stdin, Ausführung und Rückgabe. Der Betriebssystemcache bleibt aktiv. RSS umfasst die Node-Laufzeit. Netztransfer und dauerhafte Dienste sind ungemessen.

## Folgerung für K-16

Ein Prozessstart für einen Auftrag im Mikrosekundenbereich dominiert den Aufwand. Für einen schon laufenden Python-Host ist daher die konkrete Frage, ob er kleine KERN-01-Programme direkt ausführen kann, ohne für jeden Auftrag Node zu starten. Prüfe eine eng begrenzte zweite Implementierung gegen die festen Referenzvektoren und einen bereits warmen Node-Prozess. Für größere Programme, dauerhafte Dienste und eine allgemeine Portierung reichen diese Daten nicht.
