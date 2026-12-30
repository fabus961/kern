# ADR-001 · Ein typisierter Graph als Quellprogramm

**Status** — In Kern 1 umgesetzt. [Entscheidungen](README.md) · [Roadmap](../../ROADMAP.md)

## Ausgangsfrage

Wie kann ein Werkzeug erkennen, welche Daten eine Ausgabe benötigt und welche Stelle sich gezielt ändern lässt? Beim [Upload-Beispiel](../../examples/upload.kern.json) hängt die Entscheidung für mehrere Blöcke von der Bedingung im Knoten `chunked` ab. Genau bei 50 MB soll noch die direkte Variante gelten.

## Entscheidung

Ein JSON-Objekt beschreibt den Graphen. Jede lokale ID bezeichnet einen Wert. Ein `let`-Eintrag ist eine flache Operation mit typisierten Operanden. Lokale Funktionen haben eigene Namen für ihre Parameter und Knoten. Die Prüfung umfasst auch unbenutzte Zweige. Die VM wertet bei `if`, `and` und `or` nur die benötigten Operanden aus.

Dadurch darf eine Division im inaktiven Zweig stehen. Eine unbekannte Referenz im selben Zweig ist bereits vor der Ausführung ein Fehler. Zustandsübergänge verbinden getrennte Läufe. Innerhalb eines Laufs bleiben zyklische Abhängigkeiten und Rekursion ausgeschlossen.

## Was ein kleiner Eingriff garantiert

1. `slice` verfolgt die möglichen Abhängigkeiten einer Ausgabe einschließlich Funktionen und beider Alternativen einer Verzweigung. Die Projektion übernimmt für die Ausgabe relevante Tests. Benötigte Zustandsfelder behalten ihren Wert. Aussagen über andere Ausgaben oder spätere Läufe können entfallen.
2. `patch` adressiert einen vorhandenen Knoten über `id` und gegebenenfalls `fn`. `was` beschreibt die erwartete bisherige Operation. `set` liefert die neue Operation. Die Laufzeit prüft alle Änderungen auf einer Kopie des vollständigen Programms und führt die eingebetteten Tests aus.
3. Ein abweichendes `was` löst `STALE` aus. Eine unabhängige Änderung an einem anderen Knoten kann der lokale Vergleich übersehen. Auch ein Programm ohne Tests kann die Typprüfung bestehen. Prüfe deshalb den Gesamtstand und die fachlichen Randfälle.

### Reproduzierbares Beispiel

~~~sh
node cli.mjs slice examples/upload.kern.json mode
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json
node --test test/properties.test.mjs test/runtime.test.mjs
~~~

Der Beispielpatch tauscht die Operanden und kehrt die Vergleichsrichtung um. Er erhält die Regel. Eine Änderung von `gt` zu `ge` würde am Grenzfall 50 eine andere Ausgabe erzeugen. Das Beispiel zeigt auch, warum eine gute Anforderung einen Grenzfall nennt.

## Abgewogene Alternativen

| Alternative | Gewinn | Kosten für diesen Anwendungsfall |
| --- | --- | --- |
| Freier JavaScript-Quelltext | Viele Bibliotheken, vertraute Syntax und breite Werkzeuge | Dynamische Namen und Seiteneffekte erschweren das Ableiten einer vollständigen Abhängigkeitsliste. |
| Verschachtelte Ausdrucksbäume | Kurze Ausdrücke stehen kompakt beieinander. | Teilbäume ohne eigene ID sind bei Umstrukturierungen schwerer stabil zu adressieren. |
| Benannte, flache Knoten | Benutzung, Typ und Ziel einer Änderung lassen sich separat prüfen. | Kleine Regeln brauchen mehr Bezeichner. JSON enthält zusätzliche Strukturzeichen. |

## Folgen und erneute Prüfung

Fachliche Korrektheit braucht unabhängige Erwartungen. Ein möglicher Kontextvorteil wird in [ADR-004](ADR-004-evaluation.md) geprüft. Falls sich wiederkehrende Aufgaben wegen fehlender zusammengesetzter Typen oder Module nur mit erheblichen Umwegen ausdrücken lassen, sollte K-14 solche Fälle sammeln und die Folgen für Prüfung und Ausschnitte untersuchen.

**Nachlesen** — [Laufzeit](../../src/kern.mjs), [Schema](../../kern.schema.json), [Teilausschnitte mit Zustand](../../test/vm.test.mjs).
