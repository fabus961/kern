# Kern mit KI-Agenten

Ein Agent kann JSON für die VM erzeugen oder am Projekt selbst arbeiten. Dafür stehen unterschiedliche Einstiege bereit. Du brauchst weder einen Modellanbieter noch einen API-Schlüssel, um Kern auszuführen.

| Aufgabe | Minimaler Kontext | Erfolgsprüfung |
| --- | --- | --- |
| Neue Regel schreiben | [Prompt](../../AI.md), Anforderung und unabhängige Beispiele | `check`, `test`, eigener Grenzfall |
| Einzelne Regel ändern | Ausgabe per `slice`, alte und gewünschte Wirkung, [Patchablauf](workflows.md) | `patch` am vollständigen Original, alle Tests und betroffene Folgezustände |
| Ein Werkzeug anbinden | [Kontext als JSON](context.json), [Schema](../../kern.schema.json), [Signaturen](reference.md) | Typen, Referenzen, Prozessstatus und Rückgabedaten auswerten |
| Den Interpreter oder Editor ändern | [AGENTS.md](../../AGENTS.md), passende [Rolle](../roles/README.md), relevante Tests | Dokumentation synchronisieren und gesamten Stand verifizieren |
| Eine Behauptung über Modelle prüfen | [Auswertungsprotokoll](../decisions/ADR-004-evaluation.md) | Unabhängige Aufgaben, gleiches Budget, offengelegte Fehlerfälle |

[Öffne die Beispielregel der KI-Anleitung](https://kern-graph.fabus961.chatgpt.site/editor?example=prompt). Ändere unter **Eingaben** den Wert von `x` auf null. Die Regel gibt `"no"` aus. Prüfe im Protokoll, welcher Knoten den Grenzfall entscheidet.

## Einstieg mit einem eigenen Modell

Kopiere den [Generierungsprompt](../../AI.md) und hänge den Auftrag unten an. Gib dem Modell keine produktiven Messwerte. Speichere die reine JSON-Antwort als `rule.kern.json`.

> Verarbeite eine Liste von Laufzeiten in Millisekunden. Ignoriere negative Messungen. Gib Anzahl, Mittelwert und eine Überschreitung der Schwelle zurück. Eine leere gültige Liste ergibt Mittelwert 0. Gleichheit löst keinen Alarm aus. Teste auch null und ausschließlich negative Messwerte.

```sh
node cli.mjs check rule.kern.json
node cli.mjs test rule.kern.json
```

Prüfe anschließend eine zurückgehaltene Eingabe. Bei der Schwelle 10 ergibt die Liste `[-1,0,20]` zwei gültige Werte, Mittelwert 10 und keinen Alarm. Zum Vergleich gibt es ein [ausführbares Programm](../../examples/latency.kern.json) und eine [unabhängige Referenzrechnung](../../test/generation.test.mjs).

## Vertrauensgrenzen

- Das Schema prüft die Form. Die Laufzeit prüft auch Referenzen, Typen und Zyklen. Ein fehlerfreier Lauf sagt noch nichts über die gewünschte fachliche Regel aus.
- Die CLI kann bei einer leeren Testsuite erfolgreich enden. Prüfe `passed > 0` und `failed === 0` sowie mindestens einen selbst gewählten Fall.
- Ein Teilprogramm kann Testeingaben und Rohantworten enthalten. Entferne persönliche Daten vor der Weitergabe. Stelle für Tests und Modellversuche immer synthetische Mocks bereit.
- Die [Pflegeanleitung](maintenance.md) beschreibt Quellen, Automatisierung und die Grenzen automatischer Prüfung.
