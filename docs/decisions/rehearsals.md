# Übungen für den weiteren Arbeitsplan

[Roadmap](../../ROADMAP.md#arbeitsplan-nach-120) · [Prüfplan](research-plan.md) · [Bedarf](needs.md)

**Grenze** · Alle Aufgaben und Beobachtungen hier sind erfunden. Es gibt keine Gesprächsdaten, Entscheidungen von Versuchspersonen oder neuen Modellantworten. Diese öffentlichen Beispiele scheiden als verdeckte Aufgaben aus. Die Auswahl der Arbeitsabläufe für einen tatsächlichen Einsatz bleibt bis R-04 offen.

## R-07 · Vergleich ohne Modell

Die [drei Varianten](../../tools/study/alternatives.mjs) erhalten dieselben synthetischen Eingaben und dieselbe lokale Dienstsimulation. Die [Sollwerte](../../test/alternatives.test.mjs) liegen getrennt vom Programm. Die Aufgaben sind absichtlich von den bestehenden Beispielregeln abgegrenzt.

```sh
node tools/study/compare.mjs
node tools/study/compare.mjs --trace
node --test test/alternatives.test.mjs
```

| Geänderte Anforderung in der Übung | Eingaben und erwartete Wirkung |
| --- | --- |
| Ein anderer Upload-Tarif setzt die Grenze auf 60 MB. Im öffentlichen Upload-Planer bleibt sie bei 50 MB. | −1 und 0 MB abweisen. 50, 50,25 und 60 MB direkt übertragen. 60,25 MB ergeben sieben Teile, 120 MB zwölf. Keine Dienstzugriffe. |
| Die Anzeige warnt bereits bei Gleichstand. Der Zähler erfasst weiterhin nur strikte Überschreitungen. | Die fünf Mittelwerte 240, 200, 0 bei leerer Liste, 180 und 200,25 führen zu drei sichtbaren Warnungen und zwei gezählten Alarmen. Aus sieben Läufen und zwei Alarmen werden zwölf Läufe und vier Alarme. Je Schritt genau ein Aufruf von `samples` mit der Schwelle 200. |

**Beobachtung** · JavaScript, parametrisierte Konfiguration und Kern erfüllen beide Übungsaufträge. Ein Abbruch vor dem Speichern erhält in allen drei Varianten die letzte Zustandskopie. Der anschließende Lauf erreicht das Soll. Die falsche Konfiguration `count: "ge"` lässt die Anzeige richtig erscheinen und zählt trotzdem einen Alarm zu viel. Der lokale Rückweg betrifft den Zustand im Speicher. Bereits erfolgte Dienstzugriffe werden dadurch nicht rückgängig gemacht.

| Weg | Wer pflegt die Regel? | Aufwand und Rückweg |
| --- | --- | --- |
| JavaScript | Entwicklung | Vergleich im bestehenden Code ändern, testen und bei Bedarf den vorigen Stand laden. |
| Konfiguration | Fachverantwortliche mit validierten Einstellungen | Beim Upload genügt ein Parameter. Für den Monitor muss der Host schon zwei getrennte Vergleiche unterstützen. Alte Einstellungen und passenden Zustand wiederherstellen. |
| Kern | Regelpflege und Hostentwicklung | Beim Upload einen Ausdruck ändern. Beim Monitor den gemeinsamen Vergleich für die Anzeige auftrennen. Für die zusätzlichen Knoten ist ein vollständiger Graph erforderlich. Vorige Quelle und Zustandskopie behalten. |

**R07-2** · Der [Vergleich](../../tools/study/compare.mjs) prüft zuerst die bisherige Regel mit 50 MB und strikter Warnschwelle, dann die Änderung und anschließend die wiederhergestellte Regel mit dem alten Anfangszustand. Nur bei 50,25 und 60 MB sowie beim Gleichstand des Monitors soll sich die Ausgabe ändern. Vor jeder Speicherung wird einmal abgebrochen und mit dem zuletzt gültigen Zustand wiederholt. Pro Methode sind das 36 gespeicherte Schritte und 36 Abbrüche. Die Ausgabe mit `--trace` enthält jeden Zugriff und Folgezustand. Zusätzliche Zugriffe, eine falsch zurückgeladene Version und der falsche Zähler brechen den Vergleich ab. Die Prüfung umfasst keine Wiederherstellung eines externen Dienstes.

**Aufwand** · Das technische Budget beträgt fünf Sekunden pro Kombination aus Methode und Ablauf, geprüft nach jedem Schritt. `prepareMs` misst das Laden und Vorbereiten der jeweiligen Regel, bei Kern einschließlich Dateizugriff und Kompilierung. `replayMs` enthält die gesamte Wiedergabe einschließlich der Prüfung. Die Werte hängen vom Rechner und der Reihenfolge ab. Die menschliche Einrichtungszeit `humanSetupMinutes` bleibt unbekannt.

**Empfehlung** · Für beide Aufgaben zuerst vorhandene, getestete Einstellungen nutzen. Hat der Monitor nur eine gemeinsame Schwelle, reicht ein einzelner Wechsel des Vergleichszeichens nicht aus. Dann zuerst die getrennte Anzeige im vorhandenen Code prüfen. Für die zwei Übungen entfällt ein Modellvergleich. Die Einrichtung eines solchen Hosts ist Arbeit. Die Probe belegt weder geringere Kosten noch eine bessere Bedienung. Die tatsächliche Ausgangslösung, Einrichtung, Pflege und Umstellung eines Teams müssen später separat erhoben werden.

## R-08 · Prüfsitzungen simulieren

Der [Ablauf](../../tools/study/reviews.mjs) erzeugt für acht fiktive Plätze je zwei Übungspakete mit vier Aufgaben. Pro Paket sind zwei Änderungen korrekt. Eine verwechselt den Gleichstand, eine verändert den geschützten Zähler. Die zweite Fehlerart ist für diese Übung als kritisch markiert. Jeder Vorschlag wird viermal pro Methode vorgelegt. Auf den Aufgabenblättern fehlen Sollentscheidung und Fehlerklasse.

```sh
node tools/study/reviews.mjs sheets
node tools/study/reviews.mjs
node --test test/reviews.test.mjs
```

Der erste Befehl erzeugt die Arbeitsblätter für den Zufallsstart 1931. Der zweite spielt 64 künstliche Entscheidungen durch. **Die Zeiten sind vorgegeben.** 100 und 80 Sekunden prüfen genau die 20-Prozent-Grenze. Das Rechenergebnis ist kein beobachteter Zeitgewinn. Die [Tests](../../test/reviews.test.mjs) verändern einzelne Entscheidungen, brechen Blöcke ab und prüfen den Umgang mit fehlenden oder ungültigen Zeiten.

`assess(seed, observations)` erwartet pro Planzeile `choice` mit `accept`, `reject` oder `abort`, die tatsächlichen `seconds` bis 300 und zwei Wahrheitswerte für Moderationshilfe und ausreichende Begründung. Personen, Pakete und Reihenfolge stammen aus `schedule(seed)`. Ein Abbruch, ein falsches Urteil oder eine unzureichende Begründung erhält 300 Sekunden für die Zeitwertung. Mit Ablauf der 300 Sekunden zählt die Zeile als Abbruch. Die tatsächliche Zeit steht separat im Bericht.

`acceptedFaults` bezieht sich auf alle fehlerhaften Vorschläge in `faults`. `rejectedCorrect` bezieht sich auf alle korrekten Vorschläge in `correct`. Der Nenner für Abbrüche ist ihre Summe. Die Auswertung zeigt die Zähler pro Person, Reihenfolge und Methode. Für die Zeitersparnis zählt der Median der acht relativen Unterschiede. Eine fehlende Beobachtung sperrt die Entscheidung. Eine kritische Fehlfreigabe mit Kern sperrt die Fortsetzung auch bei geringerer Prüfzeit.

**Auswertung R08-2** · `position` bezeichnet den Platz von 1 bis 4 im Block. Eine vertauschte Zuordnung wird abgewiesen. `rates` gibt Anteile von 0 bis 1 und mittlere Zeiten in Sekunden an. `difference` ist jeweils Kern minus bisherige Methode. Für `saving` bedeutet ein positiver Wert hingegen weniger Zeit mit Kern. Vergleiche je Platz die Rohzahlen, danach `byOrder`, `byBlock` und die Fallzahlen in `byTask`. Eine Fehlfreigabe unter 16 Fehlern ergibt beispielsweise 6,25 %, ein Abbruch unter 32 Vorlagen 3,125 %. `critical` nennt für die Ursachenklärung den fiktiven Platz, die Aufgabe und ihre Position. Ein Signal aus diesem Probelauf führt nie zu einer Feldfreigabe.

### Prüfübung im Browser

Öffne die [Prüfübung](https://kern-artificial.dev/review.html) auf Deutsch oder [Englisch](https://kern-artificial.dev/review.html?lang=en) oder erzeuge dieselbe Datei aus dem gewünschten Git-Stand. Der [Generator](../../tools/study/review-page.mjs) berechnet die Vorschau aus dem jeweiligen Vergleichsausdruck. JavaScript ist auf zwei feste Operatoren beschränkt. Für Kern läuft der Ausdruck durch die Kern-Laufzeit. Der Download nutzt eine unveränderte Textdatei mit dem Speichernamen `Kern-Review.html`. Der Browser akzeptiert in der Seite nur das Skript mit der beim Erzeugen hinterlegten Prüfsumme. Die Oberfläche zeigt zwei vorab berechnete Tests und drei wählbare Werte einschließlich Gleichstand. Sie vergleicht zwei Darstellungen einer Regel in einer gemeinsamen Prüfansicht. Sie ist kein Test zweier vollständiger Entwicklungsumgebungen.

```sh
node tools/study/review-page.mjs > ../review.html
node tools/browser/review.mjs
node tools/study/reviews.mjs check ../R08-{1,2,3,4,5,6,7,8}.json
```

Der [Browsertest](../../tools/browser/review.mjs) nutzt die [lokalen Browserpakete](../users/editor.md#bedienprüfung) und simuliert alle Plätze einschließlich Ablauf der Zeit. Der letzte Befehl für Bash oder Zsh setzt acht getrennte, lokal gespeicherte Übungsdateien voraus. Eine fehlende Datei, eine doppelte Platznummer oder eine falsche Reihenfolge verhindert die vollständige Auswertung. Nur für diese Proben ist der Startwert 1931 fest. Für echte Sitzungen wären frische Aufgaben, eine neue verdeckte Zuteilung und ein eigenes Datenschutzkonzept nötig.

1. Wähle einen Übungsplatz. Beide Blöcke beginnen mit derselben Einführung und einer Aufgabe ohne Zeitdruck. Die Vorerfahrung wird in drei Stufen angegeben. `training` führt die Einarbeitungszeit getrennt je Darstellung auf.
2. Starte den Block. Prüfe mit der Tabulatortaste den Eingabewert, das Zurücksetzen, die Ausgabe einschließlich Zähler und das Testergebnis. Gib bei technischen Problemen die erhaltene Hilfe an. Die Moderation verrät keine Lösung. Bei Ablauf stoppt nur die aktuelle Aufgabe. Der nächste Timer wartet auf die Anzeige.
   Beim ersten nativen Test las Orca für das Ergebnisfeld lediglich die Rolle der Statusleiste. Ein fokussierbarer Absatz führte im nächsten Test zu doppelten Ansagen. Bei zwei getrennten Gruppen fehlte im Test die zweite Ansage. Ausgabe und Tests bilden jetzt einen gemeinsamen Fokuspunkt. Beide sichtbaren Texte liefern den zugänglichen Namen. Die Ausgabe kündigt Änderungen an. Der [Orca-Test](../../tools/browser/orca.mjs) prüft in der ersten Aufgabe die Ansage von Warnung und Folgezähler sowie das Testergebnis. Er erkennt Wiederholungen im selben Satz.

3. Wähle eine Begründung und entscheide oder brich die Aufgabe ab. Die Prüfung der Begründung erfolgt über feste Antwortkategorien. Die Sollentscheidungen bleiben im lokalen Auswerter. Das ersetzt keine fachliche Beurteilung einer frei formulierten Begründung.
4. Nach beiden Blöcken kannst du die acht Beobachtungen als JSON speichern. Der Tab sendet keine Antworten und speichert sie nicht dauerhaft. Lösche die Übungsdateien nach der Probe. Bewahre sie außerhalb der Repositories auf.

Die Ausgabe bleibt ausdrücklich synthetisch. Für R-08 fehlen die praktische Auswahl aus R-04 und R-07, acht freiwillige Personen, die Einschätzung der Aufgabenschwierigkeit und tatsächliche Beobachtungen nach dem [Moderationsplan](research-plan.md#prüfung-durch-menschen). Dieses Werkzeug nimmt keine persönlichen Angaben oder Begründungstexte über die Website entgegen.

## R-09 · Sechs Varianten durchspielen

Die [Probe R09-2](../../tools/study/arms.mjs) verwendet zwei öffentliche Änderungsaufgaben und zwölf vorbereitete Antworten. Nach [Installation der Isolation](study-s2.md#plankontrolle-vor-dem-bericht) läuft alles lokal. Es gibt keinen Modellaufruf. Die 288 Anfragen aus R-10 sind ein späterer Planungsvorschlag.

```sh
node tools/study/arms.mjs prompts
node tools/study/arms.mjs
node tools/study/arms.mjs report
node --test test/arms.test.mjs
node tools/study/verify.mjs
```

Der erste Befehl erzeugt die Anweisungen. Der zweite unterbricht die Probe nach fünf Ergebnissen und setzt sie aus dem Prüfstand im Speicher fort. Der letzte Befehl prüft auch einen Abbruch **nach** dem Start eines Einzelversuchs. In diesem Fall gibt es keine zweite Abgabe. Die fehlende Antwort zählt als `REQUEST`. Ein veränderter Zwischenstand wird abgelehnt. Die Prüfsumme erkennt versehentliche Änderungen. Der [Prozesswechsel](#wiederaufnahme-nach-prozessende) prüft den getrennten lokalen Lauf mit gespeicherten Startmarken.

| Arm | Was tatsächlich durchlaufen wird |
| --- | --- |
| A | Die vollständige JavaScript-Funktion ersetzt die Ausgangsfunktion. |
| B | Eine lokale Symbolsuche wählt Deklarationen und Abhängigkeiten aus. Nur eine eindeutig vorhandene alte Zeile darf ersetzt werden. Die gesamte Funktion wird ausgeführt. |
| C | Der vollständige Kern-Graph wird eingelesen und als neue Lösung ausgeführt. |
| D | Die Anweisung enthält den vollständigen Graphen. Der Patch wird am Original geprüft. |
| E | Der fachlich vorgewählte Ausschnitt ersetzt den Graphen in der Anweisung. Die Prüfung umfasst das vollständige Programm. |
| F | Die Suche bestimmt den Ausschnitt aus dem Auftrag und den sichtbaren Knoten. Die Rückgabevorgabe ist dieselbe wie bei E. |

Die Suche vergleicht Wörter mit Teilen von Symbolnamen. Sie erhält weder Ziel-ID noch Referenzfälle. Pro Sucharm gibt es einen Suchlauf und bei fehlender eindeutiger Auswahl höchstens einen Rückfall auf den vollständigen Text. JavaScript ist auf einzeilige Deklarationen des Übungsformats begrenzt. Kern verlangt hier eine direkte Zuordnung der gewählten Berechnung zu einer Ausgabe. Das ist keine allgemeine Quelltextanalyse.

Die Probe begrenzt Eingabe und Antwort jeweils auf 4.096 UTF-8-Bytes. Der Bericht weist Suchzeit, verwendete Bytes, Treffer der relevanten Stelle und Rückfälle pro Versuch aus. Tokenzahlen bleiben `null`. Die [Tests](../../test/arms.test.mjs) prüfen auch mehrdeutige Auswahl und veraltete Änderungen. Die künstlichen Antworten sind unabhängig von der Auswahl vorgegeben. Dass alle zwölf erwarteten Lösungen im [S2-Prüfer](study-s2.md) bestehen, prüft die technische Vergleichbarkeit. Es sagt nichts darüber aus, ob ein Modell diese Lösungen aus dem bereitgestellten Kontext erzeugen würde.

### Suchkosten und Gegenproben

**Frage** · Spart die automatisch gewählte Kern-Änderung F gegenüber einer gezielten JavaScript-Änderung B Kontext bei mindestens gleich guter Lösung? Für diese technische Probe zählen die tatsächlich an die Schnittstelle übergebenen UTF-8-Bytes. Mehr Bytes oder schlechtere Lösungen sprechen gegen diese Annahme. Der primäre Vergleich ist F gegen B, die Reihenfolge innerhalb jeder Aufgabe wird mit Startwert 42 gemischt. Der Plan bindet die Eingaben, Formathilfen, Auswahl, Reihenfolge und Übungsantworten an eine Prüfsumme. Die alte Probe [R09-1](https://github.com/fabus961/kern/tree/7ed2990/tools/study) bleibt im Git-Verlauf.

| Arm | Quelltext im Kontext | Eingabe insgesamt | Vorgegebene Antwort |
| --- | ---: | ---: | ---: |
| A | 313 | 992 | 457 |
| B | 146 | 821 | 172 |
| C | 471 | 1.066 | 479 |
| D | 471 | 1.098 | 153 |
| E | 243 | 870 | 153 |
| F | 243 | 870 | 153 |

Alle Werte sind Summen in Bytes über die zwei öffentlichen Aufgaben. Der Quelltext ist in der Eingabe bereits enthalten. Beide Suchwege finden beide vorbereiteten Stellen beim ersten Versuch. F benötigt in der Eingabe 49 Bytes mehr als B. Mit den festen Antworten zusammen sind es 1.023 gegenüber 993 Bytes. Für diese beiden Beispiele gibt es damit keine Ersparnis gegenüber B. Die Namen der Beispiele begünstigen die Wortsuche. Die separat hinterlegte Liste der zu treffenden Stellen stammt aus der Übung und hat keine unabhängige Freigabe. Es gibt keine Messung realer Modellkosten, Qualität oder Signifikanz.

`report` prüft alle zwölf Zeilen, Paare, Gruppenzuordnungen und Antwortformate vor der Aggregation. Für jede Variante und Familie stehen richtige Antworten, fehlende Antworten, ungültige Formate, Ziel-, Ausgabe-, Zustands-, Deklarations- und Zugriffsfehler getrennt bereit. Mehrere Gründe je Fehler sind möglich. `runnable` ist der Nenner für Regressionen, `potentialHarms` umfasst auch unbekannte Folgen. Für die Suche stehen Treffer, Fehlwahlen, Nachladen und Zeiten separat zur Verfügung. Beim Rückfall wird der gesamte Text einmal gezählt. `searchMs` misst die Auswahl, `judgeMs` die isolierte Bewertung. Tokenzahlen, Kosten sowie Modell- und Bedienzeit bleiben offen. Die [Kontrollen](../../test/arms.test.mjs) prüfen auch ein falsches Symbol, gleichwertige Suchtreffer, veraltete Änderungen und das Entfernen aller Referenzwerte aus dem Prompt.

### Wiederaufnahme nach Prozessende

Das [lokale Protokoll](../../tools/study/queue.mjs) ist auf die beiden öffentlichen Aufgaben begrenzt. Verwende einen Git-Klon mit den installierten [Isolationspaketen](study-s2.md#plankontrolle-vor-dem-bericht) und ein neues Verzeichnis auf einem lokalen Dateisystem mit harten Links. Der Probelauf startet keine Modelle.

```sh
node tools/study/queue.mjs init ../probe-r09
node tools/study/queue.mjs pause ../probe-r09 5
node tools/study/queue.mjs run ../probe-r09
node tools/study/queue.mjs report ../probe-r09
node tools/study/queue-verify.mjs
```

- `init` hält Commit, Quellprüfsumme, Node, Plattform, Prozessor, QuickJS, Startwert 42, zwölf Versuchskennungen, Prompt-Prüfsummen und Grenzen fest. Modell, Modell-Digest, Tokenizer und Modellparameter sind leer. Das Modellbudget ist null. Pro isolierter Ausführung gelten 16 MiB Gast-Speicher, 800 ms interne Frist und 2.000 ms für den Worker. Nach einer Stunde einschließlich Pausen beginnt kein weiterer Versuch.
- `pause` beendet den Prozess nach der angegebenen Gesamtzahl abgeschlossener Versuche. `run` prüft die gespeicherte Folge vor der Wiederaufnahme. Ein bereits fertiger Lauf bleibt unverändert. Ein geänderter Stand verlangt ein neues Verzeichnis.
- Für die Abbruchprobe füge nach der Pause `node tools/study/queue.mjs interrupt ../probe-r09 6` ein. Die sechste Startmarke bleibt ohne Abschluss. Der nächste Prozess wertet sie einmal als fehlende Antwort und setzt bei Nummer sieben fort. Bei dieser Gegenprobe endet `run` mit Status 1. Der Bericht weist elf bestandene Prüfungen und einen Ausfall aus. Die Ausgabekosten des betroffenen Arms bleiben unbekannt.
- Die [Prozessprüfung](../../tools/study/queue-verify.mjs) deckt zwei konkurrierende Starts, eine noch lebende Prozesskennung, veränderte Einträge, eine fehlende Zeile, die Zeitgrenze und den Versionswechsel ab. Eine neue Zeile wird erst nach dem Schreiben exklusiv sichtbar. Der Betrieb ist auf einen Rechner begrenzt. Bei wiederverwendeter Prozesskennung kann eine Wiederaufnahme vorsorglich blockieren. Prüfsummen schützen vor versehentlichen Änderungen. Bei gelöschten Enden, manipulierten Dateien oder Schäden am Datenträger ist kein verlässliches Fortsetzen zugesichert.
- Das Verzeichnis enthält die technische Umgebung, lokale Prozesskennungen, Prüfsummen und Bewertungsergebnisse. Es enthält keine Antworttexte oder Referenzfälle. Veröffentliche nur geprüfte Summen und entferne den lokalen Probelauf nach der Kontrolle. Die automatischen Prüfungen entfernen ihre temporären Daten selbst.

**Vor einer echten Messung** · R-04 und R-07 müssen die Wahl des Anwendungsfalls tragen. Suche, Vorlagen und Budget sind für die gewählte Umgebung neu festzulegen. Es fehlen eine unabhängige Prüfung, neue Aufgaben und eine gesonderte Entscheidung über den Modellbetrieb.

## R-10 und R-11 · Kapazität und Betrieb

Der [Rechner](../../tools/study/scenarios.mjs) erzeugt eine Planung und drei Kostenszenarien ohne Modell- oder Dienstaufrufe. Alle Eingaben der Beispielrechnung sind Annahmen. Die [Kontrollen](../../test/scenarios.test.mjs) prüfen auch den Fall höherer laufender Kosten und fehlender Eingaben.

```sh
node tools/study/scenarios.mjs
node --test test/scenarios.test.mjs
```

**R-10** · Zwölf unabhängige Gruppen, zwei Aufgaben pro Gruppe, sechs Varianten und zwei Modelle ergeben 288 geplante Erstversuche. Bei 1.024 Ausgabetokens und 90 Sekunden je Versuch ergeben sich maximal 294.912 Ausgabetokens und 7,2 Stunden reine serielle Anfragezeit zuzüglich Einrichtung und Prüfung. Keine dieser Modellanfragen wurde gestartet. Die konservative Halbbreite der Differenz über alle zwölf Gruppen beträgt vor Begrenzung rund 78 Prozentpunkte. Zusätzliche Varianten vergrößern die Zahl unabhängiger Gruppen nicht.

**R-11** · Beispielhaft kosten zwölf Stunden Einrichtung bei 60 Recheneinheiten pro Stunde insgesamt 720 Einheiten. Die zusätzliche monatliche Pflege kostet 60 Einheiten. Jede korrekt abgeschlossene Änderung erfordert im Beispiel bisher 15 Minuten, mit Kern 10 Minuten. Die hypothetische Differenz von fünf Einheiten pro Änderung muss die monatlichen Fixkosten zuerst ausgleichen.

| Annahme | Änderungen pro Monat | Monatlicher Nettoeffekt | Amortisation |
| --- | ---: | ---: | ---: |
| halbe Häufigkeit | 12 | 0 | keine |
| Ausgangswert | 24 | 60 | 12 Monate |
| doppelte Häufigkeit | 48 | 180 | 4 Monate |

`scenarios` akzeptiert `monthly` als Häufigkeit, `hourly` als gemeinsamen Stundensatz, `setupHours` und `setupOther` für einmaligen Aufwand, `extraFixed` für zusätzliche monatliche Kosten. `current` und `kern` enthalten je `minutes` einschließlich Fehlversuchen, Prüfung und Nacharbeit sowie `other` für weitere Kosten je erfolgreicher Änderung, etwa Modellbetrieb. Alle Geldbeträge müssen in derselben Einheit vorliegen. Bei nicht positivem Nettoeffekt bleibt `months` leer. Für die spätere Feldübung sind die tatsächlichen Größen je Team getrennt zu erfassen. Die Beispielrechnung bewertet keine Fehlerrisiken und begründet keine Investition.
