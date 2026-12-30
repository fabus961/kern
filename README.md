![Kern · Drei Messwerte werden zu einem Mittelwert von 240 ms. Die Schwelle von 200 ms ist überschritten.](docs/assets/kern.svg)

# Kern

[Website](https://kern-graph.fabus961.chatgpt.site/) · [Playground](https://kern-graph.fabus961.chatgpt.site/#playground) · [Kern lernen](https://kern-graph.fabus961.chatgpt.site/lernen/) · [English introduction](https://kern-graph.fabus961.chatgpt.site/en/)

**Eine Programmiersprache für überprüfbare Änderungen durch KI-Agenten.** Schreibe eine Regel als typisierten JSON-Graphen. Extrahiere genau die Berechnungen, von denen eine Ausgabe abhängt. Lass einen Agenten einzelne Knoten ändern und prüfe das vollständige Programm, bevor du den Patch übernimmst.

[Editor herunterladen](https://github.com/fabus961/kern/raw/refs/heads/main/Kern.html) · [Handbuch](docs/users/README.md) · [KI-Dokumentation](docs/ai/README.md) · [Roadmap](ROADMAP.md) · [Mitmachen](CONTRIBUTING.md) · [MIT](LICENSE)

## In einer Minute ausprobieren

Öffne die heruntergeladene **Kern.html** lokal im Browser. Wähle **Upload-Planer** und ändere im Graphen die Dateigröße von 50 auf 51 MB. Aus einer direkten Übertragung werden sechs Blöcke. Im **Protokoll** siehst du, welche Knoten die Entscheidung getroffen haben. Der Editor arbeitet offline mit Beispieldaten.

Oder starte die Demo im Terminal. Du brauchst Node.js ab Version 20 und keine Paketinstallation.

```sh
git clone https://github.com/fabus961/kern.git
cd kern
npm run demo
```

Die Demo startet einen lokalen HTTP-Dienst. Ein kompiliertes Programm verarbeitet drei Messwerte und speichert den Zustand zwischen zwei Läufen. Die Schwelle steigt von 200 auf 250 ms. Der Mittelwert bleibt bei 240 ms. Am Ende stehen **zwei Läufe und ein Alarm** im Zähler.

## Ein Programm, das du vollständig lesen kannst

Wie viele 10-MB-Blöcke braucht eine Datei? Jeder Knoten hat einen Namen. `$mb` verweist auf die Eingabe, `$ratio` auf ein Zwischenergebnis.

```json
{
  "kern": 1,
  "in": {"mb": "num"},
  "let": {
    "ratio": ["div", "$mb", 10],
    "blocks": ["ceil", "$ratio"]
  },
  "out": {"count": "$blocks"},
  "tests": [
    {"in": {"mb": 0},  "out": {"count": 0}},
    {"in": {"mb": 10}, "out": {"count": 1}},
    {"in": {"mb": 11}, "out": {"count": 2}}
  ]
}
```

Das Beispiel setzt nichtnegative Größen voraus. Für 127 MB ergibt sich `{"count":13}`. Im [Upload-Planer](examples/upload.kern.json) kommen eine Gültigkeitsprüfung und eine Schwelle für die Direktübertragung dazu.

## Wie ein Agent eine Regel ändert

```sh
node cli.mjs slice examples/upload.kern.json mode
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json
node cli.mjs test examples/upload.kern.json
```

Der erste Befehl reduziert den Graphen von acht auf vier Knoten. Der zweite prüft den [Patch](examples/upload.patch.json) am vollständigen Programm und gibt die neue Fassung auf stdout aus. Das Original bleibt erhalten. Der letzte Befehl prüft die ursprüngliche Datei separat. Ein vollständiger Ablauf mit gespeicherter Änderung steht im [KI-Handbuch](docs/ai/workflows.md).

| Schutzmechanismus | Was er leistet |
| --- | --- |
| Typprüfung | Findet ungültige Referenzen, Zyklen und inkompatible Operanden vor dem Lauf. |
| Lokale Vorbedingung | Ein Patch wird verworfen, wenn der erwartete Knoten inzwischen anders aussieht. |
| Eingebettete Tests | Prüfen Ausgaben und auf Wunsch Zustandsübergänge mit reproduzierbaren API-Antworten. |
| Getrennte Dienstkonfiguration | Der Node-Host bestimmt Ziele und freigegebene Felder. Die Browserfassung simuliert die Antworten. |

Ein kleinerer Ausschnitt kann beim Bearbeiten helfen. Ob ein bestimmtes Modell dadurch verlässlicher arbeitet oder weniger Tokens benötigt, ist eine [offene Forschungsfrage](docs/decisions/ADR-004-evaluation.md).

## Wo du weiterkommst

| Ziel | Einstieg |
| --- | --- |
| Ein Programm entwickeln | [Benutzerhandbuch](docs/users/README.md) · [Sprache](docs/users/language.md) · [Fehlersuche](docs/users/troubleshooting.md) |
| Ein Modell anleiten | [Kopierfertiger Prompt](AI.md) · [Kontext als JSON](docs/ai/context.json) · [JSON Schema](kern.schema.json) |
| Kern einbetten | [CLI](docs/users/cli.md) · [Dienste und Zustand](docs/users/services.md) · [Bytecode](BYTECODE.md) |
| Etwas beitragen | [Rollen](docs/roles/README.md) · [Entscheidungen](docs/decisions/README.md) · [Entwicklungsplan](ROADMAP.md) |
| Hilfe finden | [Support](SUPPORT.md) · [Sicherheitsmeldungen](SECURITY.md) · [Änderungen](CHANGELOG.md) |

## Entwickeln

```sh
npm run docs:sync
npm run verify
```

Der erste Befehl erzeugt KI-Prompt, Referenz, maschinenlesbaren Kontext und Offline-Editor. Der zweite prüft den Stand ohne Änderungen und führt die Tests aus. [So funktioniert die Dokumentationspflege](docs/ai/maintenance.md).

Kern ist unter der [MIT-Lizenz](LICENSE) verfügbar. Die [Projektorganisation](GOVERNANCE.md) beschreibt Entscheidungen und Freigaben. Der [Verhaltenskodex](CODE_OF_CONDUCT.md) gilt für die Zusammenarbeit.
