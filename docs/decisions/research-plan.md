# Prüfblätter für den nächsten Forschungszyklus

[Bewertung von 1.2.0](research-review.md) · [Arbeitsplan](../../ROADMAP.md#arbeitsplan-nach-120) · [Zuständigkeiten](../roles/README.md#aufträge-nach-120)

**Entwurf für R-04 bis R-13.** Keine Teilnehmenden, Modelle, Kosten oder Termine sind zugesagt. Die Zahlen unten sind vorgeschlagene Grenzen für die Planung. Beschließe und versioniere sie vor der jeweiligen Beobachtung. Eine Änderung nach Sichtung der Ergebnisse macht den betroffenen Vergleich explorativ.

## Bedarf und Alternativen

**R-04** · [Leitfaden, Eingabefelder und synthetischer Probelauf](needs.md). Beginne ohne Vorführung von Kern. Bitte um die letzte konkrete Änderung einer Regel. Was löste sie aus? Wer erkannte welche Folgen? Wie wurde geprüft, was ging schief, was kostete die Korrektur? Wie oft kam das in den letzten vier Wochen vor? Was leistet eine Einstellung oder ein normaler Test heute? Erfasse auch eine problemlos gelungene Änderung.

**Blatt pro Gespräch** · Freiwillige Teilnahme, vereinbarte Nutzung und Löschdatum vorab klären. Halte außerhalb des Repositories nur die benötigten Angaben fest. Kein Mitschnitt als Voreinstellung. In den öffentlichen Bericht gehören zusammengefasste Ergebnisse und erfundene Aufgaben. Keine Namen, Geschäftsregeln, Produktionsdaten oder wörtlichen Zitate übernehmen.

| Fallcode | Tätigkeit und heutiges Werkzeug | Änderungen in vier Wochen | Minuten für Prüfung und Nacharbeit | konkrete Fehlerfolge | einfachere Abhilfe | beobachtet oder geschätzt |
| --- | --- | ---: | ---: | --- | --- | --- |
| … | … | … | … | … | … | … |

Wiederkehrend bedeutet für diese Auswahl mindestens zweimal in vier Wochen. Mindestens drei von fünf Personen aus zusammen mindestens zwei Teams müssen denselben vermeidbaren Aufwand beschreiben. Das ist eine Auswahlregel für einen kleinen Versuch. Sie liefert keine Schätzung der Marktgröße.

**R-07** · Die [technische Probe](rehearsals.md) vergleicht drei Varianten ohne Modell. Beschreibe je Arbeitsablauf Eingaben, Zieländerung, geschützte Werte, erlaubte Nebenwirkungen, Zeitgrenze und Rückweg. Nutze eine einfache Änderung und eine Änderung mit geteilter Abhängigkeit. Baue zuerst die günstigste Alternative mit den vorhandenen Mitteln. Halte je Verfahren fest, welche Aufgaben es abdeckt, wie viel Einrichtung es erfordert und ob unabhängige Tests dieselben Ergebnisse liefern. Ungeeignete Verfahren mit Grund kennzeichnen. Reicht eine getestete Tabelle, entfällt ein Modellvergleich für diese Aufgabe.

## Prüfung durch Menschen

**R-08** · Die erste Frage lautet, ob Personen einen fehlerhaften Vorschlag freigeben. Die zweite betrifft den Zeitbedarf bis zur richtigen Entscheidung. Getestet wird die Prüfung eines vorbereiteten Vorschlags. Das Erstellen des Vorschlags und die Einführungskosten kommen in R-11 hinzu.

1. Wähle acht Personen mit praktischer Erfahrung in der Aufgabe. Notiere Vorerfahrung je Verfahren. Gib für beide Oberflächen dieselbe Einführung, eine Übung und dieselben fachlichen Sollregeln. Messe die Einarbeitung getrennt.
2. Erstelle zwei vergleichbare Pakete X und Y mit je vier verschiedenen Aufgaben. Jedes enthält zwei korrekte Änderungen, einen Grenzfehler und eine unerlaubte Folgewirkung. Markiere vorab kritische Folgen, etwa einen unzulässigen Dienstzugriff. Zeige der Person weder die Fehlerverteilung noch die Sollentscheidung.
3. Je zwei Personen erhalten eine der Reihenfolgen `bisher X → Kern Y`, `Kern Y → bisher X`, `bisher Y → Kern X`, `Kern X → bisher Y`. Lose die Personen zu. Verwende dieselben Vorschläge in beiden Darstellungen über die Personen hinweg. Die sichtbaren Tests, Hilfe und Zeitgrenzen sind gleich. Gib erst nach beiden Blöcken Rückmeldung.
4. Starte die Uhr beim Anzeigen des Auftrags. Ende bei Freigabe oder Ablehnung mit konkreter Begründung. Nach fünf Minuten pro Aufgabe zählt eine fehlende Entscheidung als Abbruch. Die Moderation hilft nur bei technischen Störungen und markiert sie. Erfasse die Daten lokal und ohne Website-Telemetrie.
5. Erfasse für jede Person und Methode Fehlfreigaben geteilt durch alle fehlerhaften Vorschläge, falsche Ablehnungen geteilt durch alle korrekten Vorschläge und Abbrüche geteilt durch alle Aufgaben. Weise die richtigen Entscheidungen mit Begründung separat aus. Zeige Rohzahlen und Differenzen pro Person. 64 Entscheidungen stammen von acht Personen und acht Aufgaben.

| Personencode | Paket und Position | Methode | Fall | Soll | Entscheidung und Grund | Sekunden | Hilfe oder Abbruch |
| --- | --- | --- | --- | --- | --- | ---: | --- |
| … | … | … | … | … | … | … | … |

**Vorschlag für eine Fortsetzung** · Keine kritische Fehlfreigabe mit Kern. In der Summe keine Zunahme von Fehlfreigaben, falschen Ablehnungen oder Abbrüchen. Zusätzlich entweder mindestens zwei vermiedene Fehlfreigaben insgesamt oder mindestens 20 % geringere typische Prüfzeit. Für die [Zeitwertung R08-2](rehearsals.md#r-08--prüfsitzungen-simulieren) zählen falsche, unzureichend begründete und fehlende Entscheidungen jeweils mit dem vollen Limit. Bei 300 Sekunden endet die Aufgabe als Abbruch. Vergleiche je Person die Mittelwerte beider Blöcke und berichte den Median der relativen Ersparnisse, daneben die tatsächlichen Zeiten. Bei unvollständigen Blöcken oder nicht berechenbarem Verhältnis bleibt die Zeitfrage offen. Zeige Reihenfolgeeffekte. Diese Grenzen steuern einen weiteren Test und tragen keine Aussage über allgemeine Überlegenheit.

## Vergleich der Werkzeuge

**R-06 und R-09** · Baue eine neue Protokollversion neben [S1](study.md). Die [ersten S2-Kontrollen](study-s2.md) liegen vor. Alle sechs Varianten sind als [synthetischer Probelauf](rehearsals.md#r-09--sechs-varianten-durchspielen) umgesetzt. Im [Übungsvergleich F gegen B](rehearsals.md#suchkosten-und-gegenproben) ist die Eingabe von F größer. Die Wahl der praktischen Umgebung bleibt offen. Trenne den Nutzen der Sprache vom Nutzen der Werkzeuge. Lege für die praktische Frage vorab F gegen B fest. Die übrigen Vergleiche dienen der Fehlersuche.

| Arm | Sichtbarer Kontext und Rückgabe | Welche Frage ist damit erreichbar? |
| --- | --- | --- |
| A | Vollständige JavaScript-Funktion → vollständige Funktion | Vergleichsbasis für C |
| B | Automatische Suche im JavaScript-Bestand → kleiner Diff mit Altwertprüfung | Praxisvergleich mit vorhandenen Tests und gezielter Änderung |
| C | Vollständiger Kern-Graph → vollständiger Graph | C gegen A vergleicht die beiden Sprachen samt nötiger Formathilfe |
| D | Vollständiger Kern-Graph → Patch | D gegen C variiert die verlangte Antwort |
| E | Fachlich vorgegebener Kern-Ausschnitt → Patch | E gegen D variiert die Auswahl und Menge des bereitgestellten Kontexts |
| F | Automatische Suche im Kern-Graphen → Patch | F gegen E misst den Preis der Auswahl, F gegen B die beiden vollständigen Abläufe |

Für E und F bleiben Patchformat und Hilfstext gleich. Für B und F gilt dieselbe fachliche Anweisung ohne Knoten-ID, Pfad oder versteckten Hinweis auf die richtige Stelle. Versioniere je eine lokale deterministische Suche, etwa Symbolsuche mit Abhängigkeiten und Graphsuche. Gib beiden dasselbe Suchbudget und denselben Rückfall auf mehr Kontext. Eine falsche Auswahl zählt mit. Keine zusätzlichen Modellaufrufe für die Suche. Ermittle Suchzeit, Kontextlänge, Treffer der relevanten Stellen gegen eine unabhängige Liste und den Anteil des vollständig nachgeladenen Programms. Ein Werkzeugvergleich erlaubt keine kausale Behauptung über die Syntax.

**R-10** · Für einen begrenzten Probelauf zwölf unabhängige Aufgabengruppen mit je zwei verwandten Aufgaben anlegen. Bilde je drei Gruppen für einfache Änderungen, geteilte Logik, Zustandsfolgen und typisierte Antworten. Streue kleine und größere Programme über die Gruppen. Nutze zwei vorab benannte lokale Modelle verschiedener Familien. Verwende Gruppen, die für beide Sprachen fachlich gleich lösbar sind. Ist eine Änderung mit dem erlaubten Patchformat grundsätzlich unmöglich, weise sie getrennt als fehlende Abdeckung aus. Lege dies vor jeder Generierung fest. Pro Modell jede Aufgabe in jedem Arm genau einmal, also 12 × 2 × 6 × 2 = 288 Anfragen. Keine Reparaturen. Die einfache Lösung ohne Modell aus R-07 erhält dieselben Fälle separat. Sie benötigt keine Generierung und wird über Zeit und Korrektheit verglichen.

**Beispiel für ein maximales Budget** · Bei 8.192 Kontexttokens einschließlich maximal 1.024 Ausgabetokens pro Aufruf sind bis zu 294.912 Ausgabetokens möglich. Bei 90 Sekunden je Anfrage sind das seriell bis zu 7,2 Stunden reine Anfragezeit. Planung, Suche, Prüfung und Wiederherstellung kommen hinzu. Begrenze vorab zusätzlich Gesamtlaufzeit und Ausgaben. Bei Erreichen der Grenze stoppt die Messung. Unvollständige Paare dürfen nicht als vollständiger Versuch erscheinen.

## Vorab festhalten

Kopiere dieses Blatt vor jedem Lauf in den privaten Arbeitsbereich. Veröffentliche einen bereinigten, datierten Plan mit Versionskennung vor der Auswertung. Hinterlege die Sollwerte separat. Die Zuordnung von Personen bleibt privat.

- [ ] **Frage** · Zielgruppe, heutige Lösung, primäre Aufgabe, Einheit, Vergleich, erwartete Richtung, praktisch relevante Mindestwirkung und widerlegende Beobachtung.
- [ ] **Daten** · Quelle der künstlichen Spezifikationen, Trennung von Übung und Prüfung nach Vorlage, Gruppenschlüssel, neue Aufgaben, Prüfblatt ohne Lösungen, unabhängige Berechnung, Abweichungen und geklärte Endfassung.
- [ ] **Vertrag** · Gewollte Änderung, unveränderliche Ausgaben, Typen, erlaubte Zustandsfelder und Zugriffe, Reihenfolge, Toleranzen, erwartete Anfangsabweichung am Ziel und gezielte Kontrollfehler. Auch eine korrekte Variante muss bestehen.
- [ ] **Umgebung** · Commit, Protokollversion, Modellnamen und Digests, Quantisierung, Tokenizer, Prompts samt Beispielen, Werkzeugstände, Hardware, Parameter, Zufallsstart, zufällige Reihenfolge je Aufgabe, Zeit-, Kontext-, Speicher- und Kostenlimits.
- [ ] **Auswertung** · Alle erwarteten Versuchs-IDs, Fehlerklassen, Umgang mit Zeitüberschreitung und fehlenden Messwerten, Gruppen und Gewichte, Fallzahlbegründung, Intervallverfahren, Ausschlüsse, Mehrfachvergleiche und Abbruchregeln.
- [ ] **Schutz und Freigabe** · Private Ablage, eingeschränkte Ausführung, nur lokale Mocks, Prüfer ohne Variantenkennung, verantwortliche Personen, erlaubte Weitergabe, Löschtermin und dokumentierte Entscheidung vor dem Start.

**Wertung** · Ein Ersttreffer erfüllt auf dem vollständigen Programm alle verdeckten Fälle einschließlich Folgezustand und erlaubter Zugriffe. Ein unparsbarer Patch ist ein Fehlschlag. Berichte Regressionen unter ausführbaren Änderungen mit Nenner und zeige daneben alle ungültigen Abgaben. Zähle für eine konservative Sicht auch alle ungültigen Änderungen als potenzielle Schäden. Werte Zeitüberschreitungen mit Startmarke als fehlgeschlagene Versuche. Fehlende geplante Versuchszeilen blockieren den Bericht. Halte für jeden Arm Formfehler, fachliche Fehler, Suchfehler und Vertragsverletzungen getrennt fest.

**Kosten** · Summiere gemessene Eingabe- und Ausgabetokens über alle Versuche je Verfahren einschließlich Hilfstext, Werkzeuginhalten und Fehlschlägen. Teile durch die erfolgreichen Aufgaben. Vermeide Doppelzählung bereits im Prompt enthaltener Werkzeuginhalte. Bei fehlenden Zahlen oder null Treffern bleibt der Quotient undefiniert. Berichte zusätzlich Latenz, Modellzeit, Prüfzeit und menschliche Zeit. Vergleiche Tokens nur innerhalb desselben Modells. Bezahlte Preise und lokale Betriebskosten separat erfassen.

**Präzision** · [S1](study.md#gepaarte-auswertung-und-fallzahl) gewichtet für die Trefferquote jede Gruppe gleich. Für die Tokenkosten verwendet es die Summen aller Versuche je Erfolg und zieht ganze Gruppen gemeinsam. Schon über alle zwölf Gruppen läge die konservative Halbbreite der Differenz der Trefferquoten bei rund 78 Prozentpunkten vor Begrenzung. Je Familie sind es nur drei Gruppen. R-10 erlaubt daher eine Prüfung der Machbarkeit. Eine Rangliste wäre irreführend.

**R-13** · Wähle einen primären Vergleich, ein Modell und eine Familie vorab. Für die bisherige Hoeffding-Planung mit 95 % und fünf Prozentpunkten Halbbreite braucht es 2.952 unabhängige Gruppen je primär betrachteter Familie. Das ist eine Eigenschaft dieser Schranke, keine universelle Mindestfallzahl. Prüfe vorab durch Simulation auch die Präzision des Kostenintervalls, die Häufigkeit undefinierter Ergebnisse und die Chance einer korrekten Entscheidung bei plausiblen Effekten. Plane mehrere bestätigende Aussagen mit eigener Fehlerkontrolle. Ist keine tragfähige Fallzahl finanzierbar, begrenze die Aussage auf explorative Resultate. Eine alternative Methode braucht eine begründete neue Festlegung vor neuen Daten.

Für die bisher vorgeschlagene Einsparung müssen die unteren Intervallgrenzen **gemeinsam** mindestens −5 Prozentpunkte beim Ersttreffer und +20 % bei der relativen Tokenersparnis je Erfolg erreichen. Letztere ist eins minus Kostenquotient von Kern und Vergleich. Bei undefinierten Intervallen bleibt die Frage offen. Bestimme zusätzlich mit den Betroffenen eine absolute Mindestqualität und eine Obergrenze für kritische Fehler. Ähnlich schlechte Verfahren erfüllen keinen praktischen Bedarf.

## Entscheidung

**R-11** · Der [lokale Rechner](rehearsals.md#r-10-und-r-11--kapazität-und-betrieb) enthält eine ausdrücklich hypothetische Sensitivitätsanalyse. Nutze für zwei Wochen ausschließlich eine parallele Übung mit künstlichen Fällen. Protokolliere neben der ersten Einrichtung die nächste selbständig erledigte Änderung, Rückfragen, Korrekturen und Wiederherstellung. Berechne die [Amortisation](research-review.md#wann-sich-die-einführung-lohnt) bei halber, typischer und doppelter beobachteter Häufigkeit. Vereinbare vorher den maximal tragbaren Zeitraum. Führe vermutete Einsparungen und beobachtete Zeiten getrennt auf.

**R-12** · Die Projektverantwortung entscheidet anhand dieser Reihenfolge. Eine technische Freigabe oder eine Veröffentlichung benötigt weiterhin das jeweilige eigene Verfahren.

| Beobachtung | Empfehlung | Was eine erneute Prüfung auslöst |
| --- | --- | --- |
| Ungeklärte kritische Folge, fehlende Referenz oder fehlerhafte Auswertung | Betroffenen Versuch oder Einsatz stoppen. Fehler und fehlenden Nachweis dokumentieren. | Korrigierter Kontrollfall und neue unabhängige Prüfung |
| Kein wiederkehrendes Problem oder einfachere Lösung genügt | Lokalen Stand pflegen. Keine weitere Migration für diesen Fall empfehlen. | Neuer dokumentierter Bedarf in mehreren Teams |
| Prüfung gelingt besser, Modellvorteil bleibt aus oder ist offen | Vorschau und Gegenbeispiele auf derselben vorhandenen Regel ohne neue Sprache testen. | Messbarer Zusatznutzen gegenüber dem vorhandenen Editor |
| Modell spart Tokens, Menschen brauchen länger oder Einführung lohnt sich nicht | Forschungsresultat eng begrenzt berichten. Keine Einführungsempfehlung. | Nachgewiesene Änderung von Aufwand oder Häufigkeit |
| Bedarf, menschliche Prüfung und Nettovorteil tragen, Risiken sind kontrolliert | Begrenzten reversiblen Einsatz prüfen. R-13 nur bei eigener Forschungsfrage und Budget. | Unabhängige Replikation vor einer breiteren Aussage |

**Kopiervorlage für den Beschluss** · Datum und Commit · R-ID und Zielgruppe · Ausgangslösung · vorab festgelegte Grenze · tatsächlich geprüfte Fälle und Gruppen · Messwerte samt Nennern und Unsicherheit · Abweichungen und Gegenbeispiele · Folgekosten · Entscheidung mit Begründung · Verantwortliche und nächster Prüfanlass · Verweise auf Test, Handbuch und beide Website-Sprachen.
