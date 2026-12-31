# Zwischenstand zur Nutzenprüfung

**R-12 · Entscheidungsvorlage** · [Technischer Stand 32e5b96](https://github.com/fabus961/kern/tree/32e5b96e752a0f420e7b9bfbf3cc1d348da1bb1a) · [Roadmap](../../ROADMAP.md#arbeitsplan-nach-120) · [Prüfplan](research-plan.md#entscheidung)

**Ergänzung R-07 bis R-09** · [Rahmen und Wiederholungsweg](rehearsals.md). Auf den zwei künstlichen Arbeitsabläufen reichen getrennte Einstellungen aus. Die Prüfübung läuft offline und online. Die [Prozessprobe](rehearsals.md#wiederaufnahme-nach-prozessende) zählt einen nach Start unterbrochenen Versuch als Fehler und verhindert einen zweiten Start. Der technische Stand oben bezeichnet den ursprünglichen Zwischenbericht.

**Empfehlung** · Die lokale Version weiter pflegen und die Prüfung von Regeländerungen am konkreten Beispiel anbieten. Eine Migration wegen erwarteter KI-Einsparungen lässt sich weiterhin nicht begründen. Es gibt keine Entscheidung zur Einführung, zum Modellbudget oder zur Veröffentlichung einer neuen Version.

Der [Plan für den Forschungsbereich](research-service.md) beschreibt, welche Daten für welche Frage infrage kommen. Die [Vorschau](https://kern-artificial.dev/forschung/) verarbeitet die Beispiele im Tab. Im getrennten lokalen Test führte die absichtliche Freigabe aller 64 Vorschläge zu acht kritischen Fehlfreigaben mit Kern. Damit ist der negative Kontrollfall erkannt. Die Erhebung ist geschlossen.

## Was belegt ist

| Gegenstand | Beobachtung | Grenze |
| --- | --- | --- |
| [P1](research-review.md#was-die-24-modellversuche-zeigen) | Bei vier Änderungen löste dasselbe Modell jeweils drei Aufgaben. JavaScript benötigte 409 Tokens, Kern mit vorgegebenem Ausschnitt 983. | Vier Aufgaben, unterschiedliche Treffer, keine Suchkosten. Der Vergleich begründet keinen allgemeinen Vorteil. |
| [R-05](../../test/upload.test.mjs) | 50,25 MB führen zu sechs Teilen. Die Schwelle 50,5 scheitert jetzt am eingebetteten Test. Auch die zweite Ausgabe und die gleichwertige Änderung werden geprüft. | Der Schutz gilt für die geprüfte Regel. Alte Kopien behalten die ursprünglichen fünf Fälle. |
| [R-06](study-s2.md) | Auf zwei Aufgaben bestehen sieben richtige Kontrollabgaben. Gezielte Fehler bei Zuständen, Dienstzugriffen und der Paarbildung fallen auf. | Synthetische Prüfung, keine neuen Modellantworten und keine echten Dienste. |
| [R-07 bis R-09](rehearsals.md) | Drei Implementierungen erfüllen zwei Beispielaufträge einschließlich Abbruch und Rückkehr zur alten Regel. Vorhandene getrennte Einstellungen genügen. Die [lokale Prüfübung](rehearsals.md#prüfübung-im-browser) trennt Übung und Zeitwertung. Die Auswertung von 64 vorgegebenen Entscheidungen und zwölf vorgefertigten Antworten in sechs Varianten läuft lokal. | Die [Eingabe von F](rehearsals.md#suchkosten-und-gegenproben) benötigt 870 Bytes gegenüber 821 bei B. Keine Modellmessung oder Beobachtung an Personen. Das Suchverfahren ist auf die Übungsformate zugeschnitten. |
| [R-10 und R-11](rehearsals.md#r-10-und-r-11--kapazität-und-betrieb) | Kapazität und Amortisation sind nachrechenbar. Bei der niedrigsten angenommenen Nutzung bleibt kein Überschuss. | Die Beträge und Häufigkeiten sind Annahmen. Es gibt keine Feldmessung. |

## Was die nächste Entscheidung ändern würde

1. **Teams mit einstellbaren Regeln** · Zuerst klären, was eine getestete Konfiguration bereits abdeckt. Für [R-04](needs.md) fehlen alle fünf Gespräche. Weniger als drei passende Beobachtungen über mindestens zwei Teams in einer vollständigen Erhebung sprechen für eine Pause in diesem Anwendungsfall. Fehlende Daten allein sagen nichts über die Nachfrage aus.
2. **Menschen, die Änderungen prüfen** · Erst bei wiederkehrendem Bedarf die reale Ausgangslösung gegen Kern stellen. Acht Personen sollen die beiden Verfahren unter vergleichbaren Bedingungen prüfen. Bis dahin bleiben der Einfluss auf Fehlfreigaben, Einarbeitung und Nacharbeit offen. Wenn allein die Vorschau hilft, lohnt sich eine getrennte Erprobung im vorhandenen Werkzeug.
3. **Forschung und Betrieb** · Die vorgegebenen Antworten dürfen keine Ergebnisse einer generierenden KI ersetzen. Für R-10 fehlen die unabhängige Referenzprüfung, frische Aufgaben und eine Budgetentscheidung. Die zweiwöchige Betriebsübung in R-11 folgt erst auf ein positives Signal aus R-08.
4. **Projektverantwortung** · Nach den Beobachtungen oder bei begründetem Abbruch die [Entscheidungsregeln](research-plan.md#entscheidung) anwenden und die Entscheidung samt Gegenargument dokumentieren. Eine zweite Person muss die Referenzen unabhängig berechnen. Die Replikation übernimmt eine Person, die die ursprüngliche Auswertung nicht erstellt hat.

## R-13 · Voraussetzungen der Hauptstudie

Keine Hauptstudie gestartet. Der nächste überprüfbare Schritt ist die unabhängige Beurteilung einer neuen Aufgabenfamilie nach einem begründeten R-12-Beschluss. Prüfe vorab den Zusatznutzen gegenüber der einfachsten Alternative, die absolute Mindestqualität, zulässige kritische Fehler, die erreichbare Präzision und das verfügbare Budget. Dokumentiere den primären Vergleich und die Gruppierung vor Einsicht in Ergebnisse.

Die [konservative Planung](study.md#gepaarte-auswertung-und-fallzahl) bräuchte für fünf Prozentpunkte Halbbreite 2.952 unabhängige Gruppen je primär betrachteter Familie. Die zwölf vorgeschlagenen Gruppen der Machbarkeitsprüfung reichen dafür nicht. Auch die Kostenunsicherheit muss separat geplant werden. Ohne tragfähige Fallzahl bleibt eine spätere Messung explorativ.

## Technische Proben wiederholen

```sh
npm ci --prefix tools/isolation --ignore-scripts --no-audit --no-fund
npm run verify:research
```

Die Installation benötigt Netzwerkzugriff. Die Prüfung verwendet anschließend nur die öffentlichen synthetischen Fälle und lokale Mocks. Sie führt keine Befragung durch, ruft kein Modell auf und sendet nichts an die Website. [Datenblatt](needs.md), [S2](study-s2.md) und [Übungen](rehearsals.md) beschreiben die Einzelbefehle.
