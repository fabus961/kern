# Methodenprüfung und Replikation

[Alle Rollen](../README.md) · [Forschungsreview](../../decisions/research-review.md) · [S1](../../decisions/study.md)

Du prüfst, ob die Erhebung und die Auswertung die vorgeschlagene Aussage tragen. Die unabhängige Replikation übernimmt eine Person, die die ursprüngliche Auswertung nicht erstellt hat. Dokumentiere Überschneidungen und mögliche Interessenkonflikte.

## Auftrag nach 1.2.0

**[R-06, R-09, R-10, R-13](../../../ROADMAP.md#arbeitsplan-nach-120) · Unabhängige Auswertung und Befund**

Prüfe vor Einsicht in Ergebnisse den Vergleich, die statistische Einheit, Fallzahl, Fehlergrenzen, Abbrüche und Gesamtkosten. Rechne danach aus den Versuchszeilen ohne Aufruf der ursprünglichen Auswertungsfunktion selbst nach.

**Übergabe** · Gib die Abweichungsliste und eine begrenzte Schlussfolgerung an Forschung und Maintainer. Verweigere eine bestätigende Aussage bei offenen Paaren, nicht schätzbaren Kosten oder nachträglich gewähltem Hauptvergleich.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Prüfung vor der Erhebung

- Fordere die ausgefüllte [Vorabfestlegung](../../decisions/research-plan.md#vorab-festhalten) an. Trenne Nutzen für die Person, Qualität der Lösung und Tokenkosten. Bestimme das Ereignis, das zum Abbruch führt.
- Gleiche für jede geplante Aufgabe Gruppe, Modell, Variante und Wiederholung ab. Im Entwurf R-10 ergeben sich 288 Anfragen und zwölf unabhängige Aufgabengruppen. Prüfe, ob Varianten einer Vorlage wirklich in derselben Gruppe bleiben. Bei R-08 stammen mehrere Entscheidungen von derselben Person.
- Rechne an künstlichen Daten eine fehlende linke und rechte Variante, ein Duplikat, eine Gruppe ohne Erfolge, einen fehlenden Kostenwert und Gruppen verschiedener Größe durch. Der Bericht muss Fehler erkennen und unbekannte Kosten offenlassen.

## Replikation

Prüfe am privaten, eingefrorenen Stand unabhängig die Zuordnung aller Versuchs-IDs. Zähle für jedes Modell und jede Familie im ersten Schritt die gemeinsamen Treffer, einseitigen Treffer und gemeinsamen Fehlschläge. Berechne die Differenz der Erfolgsraten innerhalb jeder Gruppe und danach das Mittel über Gruppen. Prüfe die Kosten einschließlich Fehlversuchen und ziehe für beide Seiten jeweils dieselben ganzen Gruppen. Rechne auch die Intervallgrenzen und die daraus folgende Entscheidung nach. Dokumentiere numerische Toleranzen vor dem Vergleich.

**Öffentliche Probe** · Aus [P1 vollständig](../../decisions/pilot-full.json) und [P1 Patches](../../decisions/pilot-patches.json) müssen für JavaScript und Kern mit Ausschnitt zwei gemeinsame Treffer, ein Treffer je Seite allein und kein gemeinsamer Fehlschlag bei vier Änderungen folgen. Die Tokensummen sind 409 und 983. Vergleiche erst danach mit `node tools/study/review-p1.mjs`. Die Probe belegt weder unabhängige Referenzen noch eine neue Erhebung.

**Abgabe** · Version der Daten und der eigenen Berechnung, Abweichung je Kennzahl, Ursache oder offene Frage, Entscheidung mit vertretbarer Aussage und Prüfanlass. Eine erneute Berechnung derselben Daten und eine Wiederholung mit neuen Aufgaben sind getrennte Nachweise.
