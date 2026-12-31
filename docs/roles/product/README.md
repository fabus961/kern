# Produkt

[Alle Rollen](../README.md) · [Roadmap](../../../ROADMAP.md) · [Nutzeranleitung](../../users/README.md)

Du übersetzt einen Bedarf in ein beobachtbares Ergebnis. Beschreibe, wer die Funktion an welcher Stelle braucht, welche Daten verfügbar sind und woran man die Lösung erkennt. Trenne vorgeschlagene Änderungen von Verhalten, das bereits ausgeliefert wird.

## Auftrag nach 1.2.0

**[R-04, R-11](../../../ROADMAP.md#arbeitsplan-nach-120) · Bedarf und Rechnung je Team**

Bitte vor der ersten Demo um eine Beschreibung der letzten tatsächlichen Änderung. Trenne Häufigkeit, beobachtete Minuten, vermutete Einsparung und Folgen eines Fehlers. Lege vor dem Versuch mit ihnen die tragbare Fehlergrenze und Amortisationszeit fest.

**Übergabe** · Gib Architektur zwei künstliche Arbeitsabläufe und die heutige Lösung. Übergib den Maintainern die Rechnung mit halber, typischer und doppelter Häufigkeit. Fehlt das wiederkehrende Problem, dokumentiere den Abbruch.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Beispiel für eine Anforderung

„Ich möchte einen Alarm erst dann sehen, wenn der Mittelwert den Grenzwert überschreitet.“ Halte für den [API-Monitor](../../../examples/monitor.kern.json) fest, wie Gleichstand und fehlende Messwerte behandelt werden. Alle folgenden Fälle verwenden eine Schwelle von 200 ms.

| Messwerte in ms | Mittelwert | Alarm | Änderung der Zähler |
| --- | ---: | --- | --- |
| 180, 240, 300 | 240 | ja | ein Lauf, ein Alarm |
| 150, 250 | 200 | nein | ein Lauf |
| leere Liste | 0 | nein | ein Lauf |

```sh
node cli.mjs test examples/monitor.kern.json
```

Vergleiche die erwarteten Felder `out` und `next` in den Testfällen mit der Tabelle. Eine abweichende Regel, etwa Alarm bei Gleichstand, braucht eine ausdrücklich beschriebene Verhaltensänderung.

Gib die Grenzfälle an [Qualitätssicherung](../qa/README.md) und die sichtbare Rückmeldung an [Design](../design/README.md) weiter. Sobald eine neue Regel gilt, aktualisiere Beispiel, Anleitung und gegebenenfalls den Eintrag in der Roadmap.
