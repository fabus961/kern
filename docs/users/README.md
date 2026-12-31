# Kern 1 anwenden

[Dokumentation](../README.md) · [Editor](editor.md) · [CLI](cli.md) · [Sprache](language.md) · [Dienste und Zustand](services.md) · [Fehlersuche](troubleshooting.md)

Mit Kern kannst du eine Regel als JSON aufschreiben, an Beispielen prüfen und als Programm ausführen. Jede Berechnung hat einen Namen. Dadurch kannst du gezielt nachsehen, wovon ein Ergebnis abhängt, und bei einer Änderung genau diese Stelle ansprechen.

## Erster Lauf im Browser

1. Öffne den [Editor im Browser](https://kern-artificial.dev/editor.html?example=upload) oder lade [Kern.html](../../Kern.html) herunter und öffne die Datei lokal. Die Beispiele und die Laufzeit sind eingebettet. Du brauchst weder ein Konto noch einen Server.
2. Wähle **Upload-Planer**. Bei `127` MB erhältst du `mode = "chunked"` und `partCount = 13`.
3. Klicke im **Datenfluss** auf `sizeMB`, ersetze den Wert durch `50` und wähle **Übernehmen**. Die Ausgabe wechselt zu `"direct"` und einem Teil.
4. Verwende jetzt `51`. Du siehst sechs Teile. Unter **Protokoll** kannst du prüfen, wie die Regel die Zahl `5.1` auf `6` aufrundet.

Probiere auch `50.25`. Schon ein Viertel MB über der Schwelle führt zu sechs Teilen. Der Planer simuliert eine Beispielregel. Positive Größen bis einschließlich 50 MB gehen direkt durch, größere Dateien werden in Blöcke von 10 MB aufgeteilt. Es werden keine Dateien übertragen.

## Erster Lauf im Terminal

Mit `npm install kern-graph` installierst du das [npm-Paket](https://www.npmjs.com/package/kern-graph). Prüfe es mit `npx kern --version` und `npx kern ops round | npx kern test -`. Das Rundungsbeispiel hat drei Tests.

Für die folgenden Beispiele mit Dateipfaden wechsle in den Projektordner mit `cli.mjs` und `package.json`. Node.js ab Version 20 genügt. Die Werkzeuge verwenden die Standardbibliothek und benötigen kein `npm install`.

```sh
node --version
node cli.mjs test examples/upload.kern.json
node cli.mjs run examples/upload.kern.json examples/upload.input.json
```

Der Testbericht enthält sechs bestandene Fälle. Der Aufruf mit `run` führt den Planer mit 127 MB aus.

```json
{
  "out": {"mode": "chunked", "partCount": 13},
  "steps": 5
}
```

`out` enthält das fachliche Ergebnis. `steps` zählt die ausgeführten Rechenschritte. Der Planer hat acht Knoten. Für diese Eingabe benötigt Kern nur fünf davon.

## Was möchtest du ausprobieren?

| Aufgabe | Beispiel | Nächster Schritt |
| --- | --- | --- |
| Die Wirkung eines Schalters verstehen | [NAS-Sync](../../examples/sync.kern.json) · [Öffnen](https://kern-artificial.dev/editor.html?example=sync) | Schalte `pcOn` und `browserOpen` ein. Beobachte, welche Ausgabe sich ändert. Das Modell greift auf keine NAS zu. |
| Einen Grenzwert absichern | [Upload-Planer](../../examples/upload.kern.json) · [Öffnen](https://kern-artificial.dev/editor.html?example=upload) | Probiere den [Patch im Editor](editor.md) aus und prüfe den Grenzfall 50 MB. |
| Eine Funktion auf mehrere Werte anwenden | [Dateistapel](../../examples/batch.kern.json) · [Öffnen](https://kern-artificial.dev/editor.html?example=batch) | `[15,30,101]` ergibt `[2,3,11]` Blöcke und insgesamt `16`. Hier gilt die Blockregel für jede positive Größe. |
| Messwerte bereinigen | [Latenzprüfung](../../examples/latency.kern.json) · [Öffnen](https://kern-artificial.dev/editor.html?example=latency) | Negative Werte werden ausgefiltert. Für eine leere Restliste gilt der Mittelwert 0. |
| Daten abrufen und über mehrere Läufe zählen | [API-Monitor](../../examples/monitor.kern.json) · [Öffnen](https://kern-artificial.dev/editor.html?example=monitor) | Folge der [Anleitung für Dienste und Zustand](services.md) oder starte die Demo unten. |

```sh
npm run demo
```

Die Demo kompiliert den Monitor, startet einen lokalen HTTP-Dienst auf einem freien Port und liest zweimal dieselben drei Messwerte. Beim ersten Lauf liegt der Mittelwert von 240 ms über der Schwelle von 200 ms. Beim zweiten Lauf beträgt die Schwelle 250 ms. Am Ende stehen zwei Läufe und ein Alarm im Zustand. Die Demo beendet den Dienst und entfernt die temporären Daten.

## Ein eigenes Programm schreiben

Beginne mit einer Eingabe, einem erwarteten Ergebnis und einem Grenzfall. Die [Sprachreferenz](language.md) enthält ein vollständiges Beispiel. Wenn ein Sprachmodell die erste Fassung erzeugen soll, kopiere [AI.md](../../AI.md) und ergänze deine Aufgabe. Prüfe mindestens einen selbst berechneten Fall zusätzlich zu den vom Modell gelieferten Tests.

Für die Arbeit mit einem Agenten gibt es ein [eigenes Handbuch](../ai/README.md). Wie das ausführbare Programm in einer `.kbc`-Datei gespeichert wird, erklärt die [Bytecode-Spezifikation](../../BYTECODE.md).

Sichere im [Editor](editor.md) die **Sitzung** für die Fortsetzung mit aktuellen Werten und den **Patch** als separate Textdatei. Prüfe die [Exportinhalte](exports.md) vor jeder Weitergabe.
