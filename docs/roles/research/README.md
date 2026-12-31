# Forschung

[Alle Rollen](../README.md) · [Roadmap](../../../ROADMAP.md) · [Versuchsplan](../../decisions/ADR-004-evaluation.md)

Du prüfst, ob ein Modell mit Kern eine konkrete Aufgabe zuverlässiger oder mit weniger Kontext bewältigt. Definiere vor dem Versuch, was als Erfolg zählt und welche Informationen das Modell in jedem Durchgang erhält. Die [Latenzregel](../../../examples/latency.kern.json) eignet sich als Einstieg in die Korrektheitsprüfung.

```sh
node --test test/generation.test.mjs test/properties.test.mjs
```

Der [Referenztest](../../../test/generation.test.mjs) prüft ein erzeugtes Programm mit 1.024 berechneten Eingaben. Die Zahl der separat erzeugten Programme beträgt hier eins. Daraus lässt sich keine allgemeine Trefferquote ableiten.

## Auftrag nach 1.2.0

**[R-06, R-09, R-10, R-13](../../../ROADMAP.md#arbeitsplan-nach-120) · Versionierter Vergleich und Fehlerbericht**

Schreibe vorab die widerlegbare Frage und den primären Vergleich auf. Versioniere die Nachfolgeprüfung separat von S1. Trenne Sprachwechsel, Antwortformat, Kontextmenge und bezahlte Suche. Protokolliere Treffer, ungültige Antworten und Schäden je Modell und Familie.

**Übergabe** · Lass Fachprüfung und Methodenprüfung ihre Nachweise separat abgeben. Bei Lücken nur synthetisch prüfen. Übergib Produkt alle Resultate einschließlich negativer Befunde, Intervalle und vollständiger Kosten. R-10 bleibt eine Vorstudie.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Hauptstudie vorbereiten

Prüfe für neue Änderungsvergleiche zuerst die [S2-Kontrollen](../../decisions/study-s2.md). Vergleiche ihre Regressionszahlen nur bei identischem Vertrag. Die verschiedenen Protokolle zählen Folgefehler unterschiedlich.

Der [Ablauf S1](../../decisions/study.md) beschreibt Referenzprüfung, getrennte Datensätze, Ablauf bei Unterbrechungen und Gruppenauswertung. Teste ihn mit `node tools/study/verify.mjs` nach der [Installation der Isolation](../../decisions/ADR-007-isolation.md). Die synthetische Probe darf die [Pilotmessung](../../decisions/pilot-results.md) nicht erweitern.

## Versuchsaufgabe zum Kontextbedarf

Vergleiche bei denselben zurückgehaltenen Aufgaben vollständige Programme und gezielte Ausschnitte. Halte Modellversion, Anweisung, Ausgabeformat, Budget, Anzahl der Versuche und Werkzeugzugriff konstant. Variiere in einem weiteren Vergleich die Ausgabe als Patch. Prüfe für jede Variante das vollständige Programm mit unabhängigen Fällen, einschließlich anderer Ausgaben und Folgezustände.

Ein auswertbarer Bericht enthält Ersttreffer, Regressionen, gemessene Ein- und Ausgabetokens, Laufzeiten, Stichprobengröße und Unsicherheit. Nenne bei Tokenmessungen das Zählverfahren. UTF-8-Bytes und die Größe einer Binärdatei sind eigene Messgrößen.

Stimme verdeckte Fälle mit [QA](../qa/README.md) ab. Dokumentiere Methodenänderungen vor der nächsten Messung. Gib an [Produkt](../product/README.md) nur Aussagen weiter, die der Versuchsaufbau trägt.
