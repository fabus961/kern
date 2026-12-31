# Übungen für den weiteren Arbeitsplan

[Roadmap](../../ROADMAP.md#arbeitsplan-nach-120) · [Prüfplan](research-plan.md) · [Bedarf](needs.md)

**Grenze** · Alle Aufgaben und Beobachtungen hier sind erfunden. Es gibt keine Gesprächsdaten, Entscheidungen von Versuchspersonen oder neuen Modellantworten. Diese öffentlichen Beispiele scheiden als verdeckte Aufgaben aus. Die Auswahl der Arbeitsabläufe für einen tatsächlichen Einsatz bleibt bis R-04 offen.

## R-07 · Vergleich ohne Modell

Die [drei Varianten](../../tools/study/alternatives.mjs) erhalten dieselben synthetischen Eingaben und dieselbe lokale Dienstsimulation. Die [Sollwerte](../../test/alternatives.test.mjs) liegen getrennt vom Programm. Die Aufgaben sind absichtlich von den bestehenden Beispielregeln abgegrenzt.

```sh
node --test test/alternatives.test.mjs
```

| Geänderte Anforderung in der Übung | Eingaben und erwartete Wirkung |
| --- | --- |
| Ein anderer Upload-Tarif setzt die Grenze auf 60 MB. Im öffentlichen Upload-Planer bleibt sie bei 50 MB. | 0 MB abweisen. 50,25 und 60 MB direkt übertragen. 60,25 MB ergeben sieben Teile, 120 MB zwölf. Keine Dienstzugriffe. |
| Die Anzeige warnt bereits bei Gleichstand. Der Zähler erfasst weiterhin nur strikte Überschreitungen. | Die vier Mittelwerte 240, 200, 0 bei leerer Liste und 180 führen zu zwei sichtbaren Warnungen und einem gezählten Alarm. Je Schritt genau ein Aufruf von `samples` mit der Schwelle 200. |

**Beobachtung** · JavaScript, parametrisierte Konfiguration und Kern erfüllen beide Übungsaufträge. Ein Abbruch vor dem Speichern erhält in allen drei Varianten die letzte Zustandskopie. Der anschließende Lauf erreicht das Soll. Die falsche Konfiguration `count: "ge"` lässt die Anzeige richtig erscheinen und zählt trotzdem einen Alarm zu viel. Der lokale Rückweg betrifft den Zustand im Speicher. Bereits erfolgte Dienstzugriffe werden dadurch nicht rückgängig gemacht.

| Weg | Wer pflegt die Regel? | Aufwand und Rückweg |
| --- | --- | --- |
| JavaScript | Entwicklung | Vergleich im bestehenden Code ändern, testen und bei Bedarf den vorigen Stand laden. |
| Konfiguration | Fachverantwortliche mit validierten Einstellungen | Beim Upload genügt ein Parameter. Für den Monitor muss der Host schon zwei getrennte Vergleiche unterstützen. Alte Einstellungen und passenden Zustand wiederherstellen. |
| Kern | Regelpflege und Hostentwicklung | Beim Upload einen Ausdruck ändern. Beim Monitor den gemeinsamen Vergleich für die Anzeige auftrennen. Für die zusätzlichen Knoten ist ein vollständiger Graph erforderlich. Vorige Quelle und Zustandskopie behalten. |

**Einordnung** · Sind die passenden Parameter bereits vorhanden, decken sie diese beiden Übungen ab. Die Einrichtung eines solchen Hosts ist Arbeit. Die Probe belegt weder geringere Kosten noch eine bessere Bedienung. Die tatsächliche Ausgangslösung, Einrichtung, Pflege und Umstellung eines Teams müssen später separat erhoben werden.

## R-08 · Prüfsitzungen simulieren

Der [Ablauf](../../tools/study/reviews.mjs) erzeugt für acht fiktive Plätze je zwei Übungspakete mit vier Aufgaben. Pro Paket sind zwei Änderungen korrekt. Eine verwechselt den Gleichstand, eine verändert den geschützten Zähler. Die zweite Fehlerart ist für diese Übung als kritisch markiert. Jeder Vorschlag wird viermal pro Methode vorgelegt. Auf den Aufgabenblättern fehlen Sollentscheidung und Fehlerklasse.

```sh
node tools/study/reviews.mjs sheets
node tools/study/reviews.mjs
node --test test/reviews.test.mjs
```

Der erste Befehl erzeugt die Arbeitsblätter für den Zufallsstart 1931. Der zweite spielt 64 künstliche Entscheidungen durch. **Die Zeiten sind vorgegeben.** 100 und 80 Sekunden prüfen genau die 20-Prozent-Grenze. Das Rechenergebnis ist kein beobachteter Zeitgewinn. Die [Tests](../../test/reviews.test.mjs) verändern einzelne Entscheidungen, brechen Blöcke ab und prüfen den Umgang mit fehlenden oder ungültigen Zeiten.

`assess(seed, observations)` erwartet pro Planzeile `choice` mit `accept`, `reject` oder `abort`, die tatsächlichen `seconds` bis 300 und zwei Wahrheitswerte für Moderationshilfe und ausreichende Begründung. Personen, Pakete und Reihenfolge stammen aus `schedule(seed)`. Ein Abbruch erhält ebenso wie ein falsches Urteil 300 Sekunden für die Zeitwertung. Die tatsächliche Zeit steht separat im Bericht.

`acceptedFaults` bezieht sich auf alle fehlerhaften Vorschläge in `faults`. `rejectedCorrect` bezieht sich auf alle korrekten Vorschläge in `correct`. Der Nenner für Abbrüche ist ihre Summe. Die Auswertung zeigt die Zähler pro Person, Reihenfolge und Methode. Für die Zeitersparnis zählt der Median der acht relativen Unterschiede. Eine fehlende Beobachtung sperrt die Entscheidung. Eine kritische Fehlfreigabe mit Kern sperrt die Fortsetzung auch bei geringerer Prüfzeit.

Die Ausgabe bleibt ausdrücklich synthetisch. Für R-08 fehlen die praktische Auswahl aus R-04 und R-07, acht freiwillige Personen, die Einschätzung der Aufgabenschwierigkeit und tatsächliche Beobachtungen nach dem [Moderationsplan](research-plan.md#prüfung-durch-menschen). Dieses Werkzeug nimmt keine persönlichen Angaben oder Begründungstexte über die Website entgegen.
