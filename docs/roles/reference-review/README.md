# Unabhängige Fachprüfung

[Alle Rollen](../README.md) · [Forschungsreview](../../decisions/research-review.md) · [S1](../../decisions/study.md)

Du stehst für die fachliche Erwartung unabhängig vom Programm. Die Rolle muss für die betreffende Aufgabe eine andere Person als die Verfasserin oder der Verfasser übernehmen. Ein zweiter Modellaufruf oder eine andere Kennung reicht dafür nicht.

## Auftrag nach 1.2.0

**[R-10, R-13](../../../ROADMAP.md#arbeitsplan-nach-120) · Blind berechnete Sollwerte**

Berechne als zweite Person alle Ausgaben und Folgezustände aus dem Aufgabenblatt ohne Kenntnis der Lösungen. Prüfe erlaubte Zugriffe und vermerke unklare Anforderungen, bevor du mit der aufgabenerstellenden Person sprichst.

**Übergabe** · Gib das unveränderte Prüfblatt mit ausgefüllten Sollfeldern privat an Forschung zurück. Offene Abweichungen, bekannte Lösungen und eigene Aufgaben schließen eine unabhängige Freigabe aus.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## So prüfst du das Blatt

1. Nimm bei S1 nur das [leere Prüfblatt](../../decisions/study.md#unabhängige-prüfung-vorbereiten) entgegen. Du brauchst weder Quellcode noch Modellantworten, Varianten, Werte der ersten Person oder Zugang zur Ausführung. Wenn etwas davon sichtbar ist, melde den Fall vor der Bearbeitung.
2. Lies die fachliche Anweisung. Rechne Randwerte, Gleichstand, leere Listen und die Abfolge der Zustände selbst aus. Nutze Papier oder eine von Kern unabhängige Rechnung. Beginne beim vorgegebenen Startzustand. Verwende bei jedem weiteren Fall den vorher errechneten Folgezustand.
3. Trage in jeder Zeile genau `out` und `next` ein. Lasse leere Zustände als `{}` stehen. Behalte IDs, Reihenfolge und Eingaben bei. Halte Annahmen und erforderliche Zugriffe getrennt im privaten Prüfprotokoll fest. S1 hat dafür keine eigenen Antwortfelder.
4. Übermittle das Ergebnis vor dem Abgleich und bewahre die erste Fassung privat gemäß Löschplan auf. Bei einer Abweichung kläre zuerst den Wortlaut, dokumentiere Ursache und Entscheidung und berechne die betroffenen Folgen erneut. Veränderte Anforderungen brauchen eine neue Version und eine erneute Prüfung.

**Abgabe** · Kennung des Blatts, geprüfte Familien, Fallzahl, Abweichungen vor und nach Klärung, ausgeschlossene Fälle, Bestätigung der unabhängigen Berechnung und Datum. Dokumentiere aufgetretene Einsicht in Lösungen. Betroffene Fälle dürfen nicht als blind geprüft zählen. Die [Forschung](../research/README.md) prüft anschließend technisch die Vollständigkeit. Die Projektverantwortung entscheidet über den Einsatz.
