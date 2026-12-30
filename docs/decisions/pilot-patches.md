# R-02 · Ausschnitt und Patch im Pilot P1

Mit dem passenden Ausschnitt gelangen drei von vier Änderungen. Mit dem vollständigen Graphen gelang keine, weder als Patch noch als vollständige Kern-Antwort. Die drei erfolgreichen Patches bestanden die Prüfung des gesamten ursprünglichen Programms einschließlich der geschützten Ausgabe. Das ist ein Anlass für weitere Versuche. Die Unterschiede sind zu unsicher für eine Empfehlung zur Modellwahl.

## Derselbe Änderungsauftrag, anderes Format

[Versuchsplan](pilot.md), Aufgaben E bis H. Die Neuentwicklungen aus [R-01](pilot-results.md) sind hier ausgeschlossen. JS ist eine zusätzliche Vergleichsgröße. Alle Zeitangaben umfassen auch fehlgeschlagene Versuche. Ein Versuch mit vollständigem Patchkontext erreichte die Grenze von 512 Ausgabetokens. Er erklärt einen großen Teil der Zeitdifferenz.

| Variante | Ersttreffer Zahlen / Listen | Ungültig | Regressionen / ausführbare Änderungen | Tokens ein / aus | Tokens je Erfolg | Modell / Prüfung / gesamt in ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| JS vollständig | 2/2 und 1/2 | 0 | 1/4 | 339 / 70 | 136,3 | 1658 / 119 / 1779 |
| Kern vollständig | 0/2 und 0/2 | 1 | 3/3 | 778 / 147 | undefiniert | 3344 / 174 / 3521 |
| Kern vollständig → Patch | 0/2 und 0/2 | 4 | undefiniert | 902 / 711 | undefiniert | 11972 / 164 / 12137 |
| Kern-Ausschnitt → Patch | 2/2 und 1/2 | 1 | 0/3 | 833 / 150 | 327,7 | 3500 / 160 / 3663 |

Die Eingabe sank beim Wechsel von vollem Patchkontext zum Ausschnitt um 69 Tokens über vier Aufgaben. Die größere Differenz steckt in der Antwort. Bei je drei Erfolgen verbrauchte der Ausschnitt mit 983 Tokens insgesamt mehr als die vollständige JavaScript-Variante mit 409. Ein Kontextvorteil gegenüber JavaScript ist damit hier nicht belegt.

## Unsicherheit

Der Austausch des Rückgabeformats bei vollem Kontext ergibt für die Erfolgsrate in beiden Familien und zusammen 0 Prozentpunkte Unterschied, konservatives 95-%-Intervall jeweils −100 bis +100. Beim Vergleich Ausschnitt minus vollständiger Kontext mit derselben Patchvorgabe beträgt die Differenz für Zahlen +100 Punkte (−92,1 bis +100), für Listen +50 (−100 bis +100) und zusammen +75 (−60,9 bis +100). Die Zielausgabe war vorgegeben. Suchkosten und Fehlwahl sind ungemessen. Alle vier Aufgaben besitzen nur eine zu ändernde Anweisung.

[Patchmessungen](pilot-patches.json) und [Vollprogramme](pilot-full.json) enthalten Zeiten, Tokenzahlen und Fehlerklassen pro Versuch. `node tools/study/report.mjs --patch` berechnet die [Gruppenwerte](../../tools/study/report.mjs) und Intervalle. Die Spalten nach Variante und Familie sind Anzahl, Erfolge, ungültige Antworten, Regressionen, auswertbare Bestandsverträge, Eingabetokens, Ausgabetokens, Tokens je Erfolg und drei Zeiten in Millisekunden.
