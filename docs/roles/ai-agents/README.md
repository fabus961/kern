# KI-Agenten

[Alle Rollen](../README.md) · [Arbeitsanweisungen](../../../AGENTS.md) · [KI-Dokumentation](../../ai/README.md) · [Programmvorlage](../../../AI.md)

Für ein neues Kern-Programm brauchst du den Vertrag für Eingaben, Ausgaben und mögliche Zustandsübergänge. Formuliere unabhängige Beispiele einschließlich eines Grenzfalls. Bei Änderungen an vorhandenen Programmen identifiziere zuerst das Ziel und alle Ausgaben, die davon abhängen.

## Beispiel für eine lokale Änderung

Formuliere den Vergleich im [Upload-Planer](../../../examples/upload.kern.json) um, ohne seine Bedeutung zu ändern. Der Ausschnitt zu `mode` enthält den Knoten `chunked`. Derselbe Knoten beeinflusst auch `partCount` im Gesamtprogramm.

```sh
node cli.mjs slice examples/upload.kern.json mode
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json
```

Der [Beispielpatch](../../../examples/upload.patch.json) ersetzt `gt` durch `lt` mit vertauschten Operanden. `patch` vergleicht den erwarteten Ausgangsknoten, prüft das vollständige Programm und führt dessen eingebettete Tests aus. Das Ergebnis steht auf stdout. Die Quelldatei bleibt unverändert.

Kontrolliere bei 50 und 51 MB jeweils Modus und Teilezahl. Bei `STALE` lies den aktuellen Knoten erneut. Falls neue Knoten nötig sind, bearbeite das vollständige Programm. Prüfe vor dem Teilen eines Ausschnitts auch enthaltene Testdaten und API-Antworten.

Beschreibe für [QA](../qa/README.md) den geänderten Knoten, betroffene Ausgaben und verbleibende Unsicherheiten. Bei Änderungen an Sprachregeln oder am Patchformat prüfe mit [Sprachentwicklung](../language/README.md) auch die Modellanleitung und die im [Editor](../../../web/app.js) erzeugte Aufgabenbeschreibung.
