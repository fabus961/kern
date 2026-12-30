# Hilfe zu Kern

| Deine Frage | Erster Anlaufpunkt |
| --- | --- |
| Wie starte ich ein Beispiel? | [Handbuch](docs/users/README.md) und [lokaler Editor](docs/users/editor.md) |
| Welche Eingaben oder Optionen braucht der Befehl? | [CLI-Anleitung](docs/users/cli.md) und `node cli.mjs --help` |
| Woher kommen API-Werte und Zähler? | [Dienste und Zustand](docs/users/services.md) |
| Wie gebe ich einer KI die Programmregeln? | [KI-Dokumentation](docs/ai/README.md) |
| Wie beteilige ich mich an der Entwicklung? | [Rollen](docs/roles/README.md), [Beitragsweg](CONTRIBUTING.md) und [Roadmap](ROADMAP.md) |
| Wie melde ich eine mögliche Schwachstelle? | [Vertraulicher Meldeweg](SECURITY.md) |

## Einen Fehler eingrenzen

Wechsle ins Verzeichnis mit `cli.mjs` und verwende zuerst die mitgelieferten Beispieldaten.

```sh
node --version
node cli.mjs --version
node cli.mjs test examples/monitor.kern.json
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json
```

Der letzte Befehl benötigt keinen HTTP-Dienst. Er liefert für drei Messwerte einen Mittelwert von 240 ms, einen Alarm und den Folgezustand `runs = 1`, `alerts = 1`. Ohne `--state` startet der nächste CLI-Aufruf wieder bei den Anfangswerten.

## Eine Frage stellen

Suche in den [vorhandenen Issues](https://github.com/fabus961/kern/issues). Nutze für einen Fehler, eine Idee oder einen unklaren Abschnitt die passende [Vorlage](https://github.com/fabus961/kern/issues/new/choose). Für eine allgemeine Frage kannst du ein leeres Issue mit deinem Ziel und dem ersten unklaren Schritt erstellen.

Nenne die Version, das Betriebssystem, die Node.js- oder Browserversion und den kleinsten nachvollziehbaren Ablauf. Vergleiche Soll und Ist. Bei CLI-Fehlern helfen Fehlercode und bereinigter Pfad. Ersetze Nutzdaten durch erfundene Werte. Eine vollständige Sitzung oder Dienstkonfiguration gehört nicht in ein öffentliches Issue.
