# K-16 · Zweite VM für Python

**Aktueller Stand** · [Python-Laufzeit](../../src/kern_vm.py) für alle 30 Operationen und sechs Typen. Die [Bedienanleitung](../../BYTECODE.md#bytecode-in-python-ausführen) beschreibt Eingaben, Zustand, Mocks und Fehler. Die neue Implementierung bewältigt 495 Ausführungsvergleiche und 365 Ladeentscheidungen im [Prüflauf](../../test/python.test.mjs). Eingebettete Tests prüft weiterhin der Compiler. Die folgenden Abschnitte dokumentieren den ursprünglichen Teilversuch und dessen damalige Kosten.

## Historischer Teilversuch

**Fragestellung** · Bei [R-03](load-cost.md) kostete ein Node-Start mit einem Programm rund 25 ms. Ein vorhandener Python-Prozess kann die beiden [festen KERN-01-Vektoren](../../tools/vectors.mjs) direkt lesen und ohne zweiten Prozess ausführen. Der Versuch prüft diese enge Portabilitätsfrage.

## Umfang

Der damalige Python-Prototyp nutzte nur die Standardbibliothek und implementierte einen eigenen Decoder, eine Adressprüfung und eine bedarfsgesteuerte Registerauswertung. Unterstützt sind die numerischen Operationen 0 bis 10, direkte Funktionsaufrufe vom Hauptprogramm, numerische Eingaben, Zustände und Mock-Pfade. Die Reihenfolge der Register muss den Abhängigkeiten folgen. Listen und Texte im Binärformat dürfen hier nur kurze Strukturangaben sein. Das Abbild ist auf 64 KiB begrenzt.

Der Prototyp ist auf bekannte Prüfdaten beschränkt. Es fehlen insbesondere die vollständige kanonische Validierung, allgemeine Graphreihenfolge, geschachtelte Funktionsaufrufe, weitere Typen, die übrigen Operationen, Hostdienste, genaue Fehlerpfade und die Ressourcenabrechnung. JSON normalisiert das Vorzeichen von Null. Der Vergleich prüft dafür keine bitweise Gleichheit.

## Vergleich

`node --test test/compatibility.test.mjs test/numeric.test.mjs` mit Python 3 auf dem Suchpfad. Die [76 Vergleichsfälle](../../test/numeric.test.mjs) stimmen in JSON-Ausgaben, Folgezustand, Schritten oder Fehlercode überein. Dazu gehören die festen Vektoren, zwei aufeinanderfolgende Zustände, alle Kürzungen des Rundungsvektors, die drei beschädigten Ledger-Abbilder, fehlende Mock-Werte, Rundung an Halbwerten, Division durch null und Überlauf. Bei fehlendem Python wird der Zusatztest als übersprungen gemeldet.

`node tools/numeric-benchmark.mjs` im Projektordner. Apple M4 Pro, macOS 27.2.1, Python 3.14.1, Node 26.15.0. Median über neun Blöcke mit je 1.000 Aufrufen in Python und 10.000 in Node. Der [Messweg](../../tools/numeric-benchmark.mjs) vergleicht die Antworten vor der Zeitmessung.

| Vektor | Laden Python, µs | Lauf Python, µs | Lauf Node, µs |
| --- | ---: | ---: | ---: |
| round | 7,10 | 2,08 | 0,49 |
| ledger | 18,13 | 3,68 | 0,89 |

Ein frischer Python-Prozess für das Paar brauchte einschließlich Transport im Median 18,47 ms. JSON mit Hexdarstellung und Eingaben benötigte 281 Byte, die kompakte Antwort 70 Byte. Serialisieren und erneutes Lesen der Aufträge in Node allein dauerte 0,74 µs pro Paar. Die Zeit der Betriebssystem-Pipes wurde nicht separat gemessen. Der Vergleich mit R-03 nutzt andere Programme und erlaubt keinen direkten Vergleich von Kaltstartgeschwindigkeiten.

## Entscheidung

Für einen schon laufenden Python-Host entfällt die Prozessgrenze. Im warmen Vergleich war Node schneller. Eine zweite produktive VM würde unabhängige Pflege von Decoder, Validierung, Semantik und Limits für jede Version erfordern. Daher bleibt Python hier ein unabhängiges Prüfwerkzeug. Eine Ablösung der Kern-VM ist durch die Ergebnisse nicht begründet.

## Folgemessung mit vollständiger Laufzeit

Bei gleichen Vektoren und gleicher Hardware benötigte der erweiterte Leser im Median 12,27 und 31,04 µs für das Laden. Die warmen Python-Läufe dauerten 2,82 und 6,52 µs, Node 0,50 und 0,95 µs. Der Kaltstart mit Transport dauerte 25,90 ms für beide Aufträge. Der Nutzen der Python-Variante ist die direkte Einbindung in einen bestehenden Prozess. [Messprogramm](../../tools/numeric-benchmark.mjs) und [Testadapter](../../tools/numeric_vm.py) nutzen nun die Bibliothek. Für die früheren Werte gilt der Stand `2334105`.
