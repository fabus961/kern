# R-01 · Vollständige Lösungen im Pilot P1

Im [vorab festgelegten Versuch](pilot.md) löste das lokale Modell drei von acht Aufgaben in JavaScript und keine in Kern vollständig. Es gibt damit keinen Nachweis eines Vorteils von Kern bei vollständigen Antworten. Eine Aussage über andere Modelle oder repräsentative Erfolgsraten lässt sich daraus nicht ableiten.

## Erstversuche

| Familie | JavaScript | Kern | Differenz Kern minus JS in Prozentpunkten | Konservatives 95-%-Intervall |
| --- | ---: | ---: | ---: | ---: |
| Zahlen | 2/4 | 0/4 | −50 | −100 bis +85,9 |
| Listen | 1/4 | 0/4 | −25 | −100 bis +100 |
| Zusammen | 3/8 | 0/8 | −37,5 | −100 bis +58,6 |

Alle Neuentwicklungen verfehlten den Vertrag. Die vier JS-Antworten lieferten einzelne Werte anstelle des vereinbarten Ergebnisobjekts. Drei neue Kern-Programme waren technisch ungültig. Eines berechnete die falsche Bedingung. Bei den Änderungen verletzte JS einmal unter vier ausführbaren Antworten die geschützte Ausgabe, Kern dreimal unter drei ausführbaren Antworten. Eine weitere Kern-Änderung war technisch ungültig. Diese qualitative Sichtung der Antworttexte erfolgte nach der automatischen Wertung und ohne Verblindung.

## Aufwand

| Format / Familie | Tokens ein / aus | Tokens je Erfolg | Modell / Prüfung / gesamt in ms |
| --- | ---: | ---: | ---: |
| JS Zahlen | 284 / 55 | 169,5 | 3294 / 133 / 3429 |
| JS Listen | 295 / 59 | 354 | 1414 / 121 / 1536 |
| JS gesamt | 579 / 114 | 231 | 4708 / 254 / 4965 |
| Kern Zahlen | 662 / 151 | undefiniert | 3235 / 174 / 3413 |
| Kern Listen | 676 / 154 | undefiniert | 3368 / 173 / 3543 |
| Kern gesamt | 1338 / 305 | undefiniert | 6603 / 347 / 6956 |

Jeweils Summen aller zugehörigen Erstversuche einschließlich Fehlversuchen. Nur der erste JS-Lauf startete kalt, davon 1799 ms Modellladezeit. Die weiteren Aufrufe liefen warm im selben lokalen Dienst. Laufzeiten sind daher nur deskriptiv. Es gab keine abgebrochene Anfrage. Einschließlich Hilfstext lagen die Tokenzahlen je Versuch bei JS zwischen 65 und 108 und bei Kern zwischen 172 und 250.

[Einzelmessungen](pilot-full.json) und [Auswertung](../../tools/study/report.mjs) mit `node tools/study/report.mjs`. Die Intervalle sind für die Qualitätsgrenze von fünf Prozentpunkten zu breit. Ein neuer Versuch benötigt unabhängige Referenzen und neue Aufgaben. Der nächste Pilot sollte den Rückgabevertrag mit einem fachlich getrennten Beispiel in beiden Sprachen erklären.
