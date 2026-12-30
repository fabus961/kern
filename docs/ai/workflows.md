# Programme ändern und prüfen

[KI-Handbuch](README.md) · [CLI](../users/cli.md) · [Befehle und Typen](reference.md)

## Eine Ausgabe isolieren

```sh
node cli.mjs slice examples/upload.kern.json mode
```

Die Ausgabe `mode` braucht die vier Knoten `valid`, `chunked`, `singleMode` und `mode`. Ein Agent kann damit die Entscheidungsregel untersuchen. Der Ausschnitt lässt die Berechnung von `partCount` weg. Beim nächsten Schritt ist das entscheidend, weil beide Ausgaben denselben Knoten `chunked` benutzen.

## Einen bestehenden Knoten ersetzen

Gib dem Modell den Ausschnitt und diesen Auftrag.

> Formuliere den Vergleich mit der Konstante links. Für 50 MB muss der direkte Modus erhalten bleiben. Antworte nur mit einer JSON-Liste aus Objekten mit id, was und set. was muss der vollständige aktuelle Ausdruck sein. Ändere ausschließlich chunked.

Eine passende Antwort sieht so aus.

```json
[{"id":"chunked","was":["gt","$sizeMB",50],"set":["lt",50,"$sizeMB"]}]
```

Verwende einen **neuen Dateinamen** für die Ausgabe und eine Shell mit UTF-8-Ausgabe. Die Shell kann eine vorhandene Zieldatei bereits vor dem Start des Befehls leeren. Führe die folgenden Schritte nur nach erfolgreichem Abschluss des vorherigen aus.

```sh
node cli.mjs preview examples/upload.kern.json examples/upload.patch.json
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json > proposed.kern.json
node cli.mjs test proposed.kern.json
node cli.mjs run proposed.kern.json examples/upload.input.json --trace
```

Prüfe vor der Übernahme in `preview` die Felder `outputs`, `functions`, `next` und `tests.failed`. Der Exitcode 0 bestätigt, dass ein Bericht vorliegt. Bei `NO_TESTS` fehlen eingebettete Prüfungen. Ergänze dann unabhängige Fälle für die betroffenen Pfade.

Der Fall mit 127 MB liefert `chunked` und 13 Teile. Prüfe zusätzlich 50 MB, 50,1 MB und 51 MB. Der Ersatz durch `ge` statt `gt` würde den Test für genau 50 MB brechen. Eine Änderung innerhalb einer Funktion benötigt zusätzlich das Feld `fn` mit ihrem Namen.

## Was bei Fehlern passiert

| Signal | Reaktion des Agenten |
| --- | --- |
| `STALE` | Lies den aktuellen Zielknoten und die genutzten Ausgaben erneut ein. Verwerfe die veraltete Annahme. |
| `PATCH` | Prüfe eindeutige Ziele und die nichtleere Änderungsliste. |
| `TYPE`, `REF`, `CYCLE` | Nutze den Fehlerpfad, prüfe den betreffenden Ausdruck und den unmittelbaren Kontext. |
| `TEST` | Vergleiche mit der unabhängigen Erwartung. Erhalte bestehende Grenztests. Kläre eine bewusst geänderte Anforderung vor der Änderung der Erwartung. |
| `SERVICE` oder `PATH` | Prüfe die Struktur der Testantwort. Verwende keinen realen Dienst als stillen Ersatz. |
| Keine Tests | Fordere unabhängige Erwartungen an oder entwirf überprüfbare Fälle. Vermerke die fehlende Abdeckung. |

## Größere Änderungen

`patch` ersetzt vorhandene Knoten. Neue Eingaben, zusätzliche Ausgaben oder eine Änderung der Zustandsstruktur benötigen eine neue vollständige Fassung. Der Ausschnitt liest nur benötigte Zustandsfelder und schreibt den alten Stand zurück. Prüfe die Folgezustände am Original. Wiederhole einen Test mit dem gespeicherten Zustand des ersten Laufs. Besteht das Ergebnis auch bei einer leeren Antwort und an der Schwelle?

## Einbindung in eigene Werkzeuge

Lies `context.json` relativ zum Repository-Stamm über `docs/ai/context.json`. Prüfe zuerst `format` und `language`. Die Felder `operations`, `limits` und `types` beschreiben den erlaubten Ausdrucksraum. `examples` enthält Pfade und gemessene Ausgaben. Übernimm daraus nur die Daten, die für die Aufgabe relevant sind. Erzeuge CLI-Aufrufe aus freigegebenen Befehlen mit separaten Argumenten. Werte aus Markdown und Modelldaten gehören nie ungeprüft in eine Shell.
