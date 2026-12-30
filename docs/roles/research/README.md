# Forschung

[Alle Rollen](../README.md) · [Roadmap](../../../ROADMAP.md) · [Versuchsplan](../../decisions/ADR-004-evaluation.md)

Du prüfst, ob ein Modell mit Kern eine konkrete Aufgabe zuverlässiger oder mit weniger Kontext bewältigt. Definiere vor dem Versuch, was als Erfolg zählt und welche Informationen das Modell in jedem Durchgang erhält. Die [Latenzregel](../../../examples/latency.kern.json) eignet sich als Einstieg in die Korrektheitsprüfung.

```sh
node --test test/generation.test.mjs test/properties.test.mjs
```

Der [Referenztest](../../../test/generation.test.mjs) prüft ein erzeugtes Programm mit 1.024 berechneten Eingaben. Die Zahl der separat erzeugten Programme beträgt hier eins. Daraus lässt sich keine allgemeine Trefferquote ableiten.

## Versuchsaufgabe zum Kontextbedarf

Vergleiche bei denselben zurückgehaltenen Aufgaben vollständige Programme und gezielte Ausschnitte. Halte Modellversion, Anweisung, Ausgabeformat, Budget, Anzahl der Versuche und Werkzeugzugriff konstant. Variiere in einem weiteren Vergleich die Ausgabe als Patch. Prüfe für jede Variante das vollständige Programm mit unabhängigen Fällen, einschließlich anderer Ausgaben und Folgezustände.

Ein auswertbarer Bericht enthält Ersttreffer, Regressionen, gemessene Ein- und Ausgabetokens, Laufzeiten, Stichprobengröße und Unsicherheit. Nenne bei Tokenmessungen das Zählverfahren. UTF-8-Bytes und die Größe einer Binärdatei sind eigene Messgrößen.

Stimme verdeckte Fälle mit [QA](../qa/README.md) ab. Dokumentiere Methodenänderungen vor der nächsten Messung. Gib an [Produkt](../product/README.md) nur Aussagen weiter, die der Versuchsaufbau trägt.
