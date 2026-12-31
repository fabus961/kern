[![Kern – Code, den KI versteht. Zur Projektwebsite](docs/assets/kern-banner.jpg)](https://kern-artificial.dev/)

# Kern

**Kern ist eine quelloffene Programmiersprache für KI-Agenten.** Schreibe Regeln als typisierte JSON-Graphen. Verfolge, welche Knoten eine Entscheidung treffen. Lass einen Agenten genau diese Knoten ändern und prüfe den Patch mit den Tests im Programm.

**[Website](https://kern-artificial.dev/)** · **[Im Browser ausprobieren](https://kern-artificial.dev/#playground)** · [Kern lernen](https://kern-artificial.dev/lernen/) · [English](https://kern-artificial.dev/en/)

[Handbuch](docs/users/README.md) · [KI-Dokumentation](docs/ai/README.md) · [Markenhandbuch](https://kern-artificial.dev/marke/) · [Roadmap](ROADMAP.md) · [Mitmachen](CONTRIBUTING.md) · [MIT](LICENSE)

**[Kern auf npm](https://www.npmjs.com/package/kern-graph)** · [Editor-Arbeitsbereich](docs/users/editor.md#programme-im-arbeitsbereich) · [Änderungen und Einsatzgrenzen](CHANGELOG.md). Sprachversion 1 und Bytecode KERN 01 bleiben kompatibel. Eine Zustandsbindung ist optional. Der [isolierte Runner](docs/decisions/ADR-007-isolation.md) ist für private Tests vorgesehen.

## In einer Minute ausprobieren

Wechsle im [Upload-Planer](https://kern-artificial.dev/#playground) von **50 auf 51 MB**. Aus einer direkten Übertragung werden sechs Blöcke. Der Trace zeigt, welcher Vergleich darüber entscheidet. Mit **Im Editor weiterarbeiten** öffnest du das Programm mit deiner Eingabe auf derselben Seite. Du kannst den [Editor auch direkt öffnen](https://kern-artificial.dev/editor.html).

Für die Offline-Nutzung kannst du [Kern.html herunterladen](https://github.com/fabus961/kern/raw/refs/heads/main/Kern.html) und direkt öffnen. Wähle **Upload-Planer** und ändere die Dateigröße im Graphen. Unter **Protokoll** findest du die ausgeführten Knoten. Über **Speichern → Arbeitsbereich · JSON** kannst du [alle Tabs und unfertigen Entwürfe sichern](docs/users/editor.md#einen-arbeitsbereich-wiederherstellen).

### Mit npm installieren

Installiere Kern im Projekt mit Node.js ab 20. Die CLI heißt `kern`. Das mitgelieferte Rundungsbeispiel hat drei Tests.

```sh
npm install kern-graph
npx kern --version
npx kern ops round | npx kern test -
```

Ohne Installation im Projekt funktioniert `npx --yes --package=kern-graph kern ops round`. Für den Befehl `kern` im gesamten System nutze `npm install -g kern-graph`.

```js
import { run } from 'kern-graph'
const graph = { kern: 1, in: { x: 'num' }, let: { y: ['round', '$x'] }, out: { answer: '$y' } }
console.log(run(graph, { x: 2.4 }).out) // { answer: 2 }
```

Der [TypeScript-Client](docs/roles/integrations/README.md#typescript-client) ist über `kern-graph/client` verfügbar. Module, Host und JSON-Schema findest du unter `kern-graph/modules`, `kern-graph/host` und `kern-graph/schema`. Das Paket benötigt keine Laufzeitabhängigkeiten. Mit `npm outdated kern-graph` siehst du verfügbare Updates. Prüfe das [Changelog](CHANGELOG.md) vor einem Wechsel mit `npm install kern-graph@latest`.

### Demo aus dem Quellcode

Mit Node.js ab Version 20 kannst du die Demo ohne Paketinstallation starten.

```sh
git clone https://github.com/fabus961/kern.git
cd kern
npm run demo
```

Die Demo startet einen lokalen HTTP-Dienst. Ein kompiliertes Programm verarbeitet drei Messwerte und speichert den Zustand zwischen zwei Läufen. Die Schwelle steigt von 200 auf 250 ms. Der Mittelwert bleibt bei 240 ms. Am Ende stehen **zwei Läufe und ein Alarm** im Zähler.

![Kern-Datenfluss der Demo. Drei Messwerte ergeben im Mittel 240 ms und überschreiten damit die erste Schwelle von 200 ms.](docs/assets/kern.svg)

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

[Öffne das Beispiel mit 127 MB im Editor](https://kern-artificial.dev/editor.html?example=readme). Das Beispiel setzt nichtnegative Größen voraus. Für 127 MB ergibt sich `{"count":13}`. Im [Upload-Planer](examples/upload.kern.json) kommen eine Gültigkeitsprüfung und eine Schwelle für die Direktübertragung dazu.

Probiere jede der [30 Operationen](docs/users/language.md#alle-30-operationen) einzeln aus. `node cli.mjs ops ceil` liefert ein vollständiges Beispielprogramm. Mit `node cli.mjs ops ceil | node cli.mjs test -` prüfst du seine drei Testfälle direkt im Terminal.

## Wie ein Agent eine Regel ändert

```sh
node cli.mjs slice examples/upload.kern.json mode
node cli.mjs preview examples/upload.kern.json examples/upload.patch.json
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json
node cli.mjs test examples/upload.kern.json
```

[Prüfe denselben Patch im Editor](https://kern-artificial.dev/editor.html?example=upload&patch=lt). Der erste Befehl reduziert den Graphen von acht auf vier Knoten. Die Vorschau nennt `mode` und `partCount` als betroffene Ausgaben und meldet sechs bestandene Tests. `patch` prüft den [Änderungsvorschlag](examples/upload.patch.json) am vollständigen Programm und gibt die neue Fassung auf stdout aus. Das Original bleibt erhalten. Der letzte Befehl prüft die ursprüngliche Datei separat. Ein vollständiger Ablauf mit gespeicherter Änderung steht im [KI-Handbuch](docs/ai/workflows.md).

| Schutzmechanismus | Was er leistet |
| --- | --- |
| Typprüfung | Findet ungültige Referenzen, Zyklen und inkompatible Operanden vor dem Lauf. |
| Lokale Vorbedingung | Ein Patch wird verworfen, wenn der erwartete Knoten inzwischen anders aussieht. |
| Eingebettete Tests | Prüfen Ausgaben und auf Wunsch Zustandsübergänge mit reproduzierbaren API-Antworten. |
| Getrennte Dienstkonfiguration | Der Node-Host bestimmt Ziele und freigegebene Felder. Die Browserfassung simuliert die Antworten. |

Ein kleinerer Ausschnitt kann beim Bearbeiten helfen. Ob ein bestimmtes Modell dadurch verlässlicher arbeitet oder weniger Tokens benötigt, ist eine [offene Forschungsfrage](docs/decisions/ADR-004-evaluation.md).

## Was bisher gemessen wurde

Im [lokalen Pilotversuch](docs/decisions/pilot-results.md) gelangen drei von acht vollständigen JavaScript-Lösungen und keine von acht vollständigen Kern-Lösungen. Bei den vier Änderungen löste dasselbe Modell jeweils drei Aufgaben mit JavaScript und mit einem [Kern-Patch bei vorgegebenem Ausschnitt](docs/decisions/pilot-patches.md). Es verbrauchte dabei insgesamt 409 bzw. 983 Tokens. Der [Forschungsreview](docs/decisions/research-review.md) zeigt, welche Aufgaben sich unterscheiden, wo ein falscher Patch die früheren Tests bestand und unter welchen Bedingungen sich Kern lohnen könnte.

Die [Bedarfserhebung](docs/decisions/needs.md) lässt sich mit `node tools/study/needs.mjs demo` lokal durchspielen. Die Übung enthält keine Nutzerdaten. Der Bedarf ist offen. Die [S2-Prüfung](docs/decisions/study-s2.md) kontrolliert zusätzlich Folgezustände, Lesezugriffe auf simulierte Dienste und fehlende Versuche.

In der [Prüfübung](https://kern-artificial.dev/review.html) kannst du acht Änderungen mit JavaScript und Kern prüfen. Für die beiden [Aufgaben zur automatischen Suche](docs/decisions/rehearsals.md#suchkosten-und-gegenproben) benötigte Kern 870 Eingabebytes und JavaScript 821. Die zwölf Antworten waren vorgegeben. Die [Abbruchprobe](docs/decisions/rehearsals.md#wiederaufnahme-nach-prozessende) läuft ohne Modell.

Der [Zwischenstand zur Nutzenprüfung](docs/decisions/research-status.md) enthält den Vergleich mit einer einfachen Konfiguration, die synthetischen Versuche und den Prüfweg über `npm run verify:research`. Für Zeitgewinn oder geringere Kosten in einem Team fehlen Beobachtungen.

Zum Mitmachen findest du im [Arbeitsplan nach 1.2.0](ROADMAP.md#arbeitsplan-nach-120) die nächsten Aufgaben, [Aufträge für alle Rollen](docs/roles/README.md#aufträge-nach-120) und [Vorlagen für die Prüfung](docs/decisions/research-plan.md).

Die [Laufzeitmessung](docs/decisions/load-cost.md) vergleicht Quelltext und vorbereiteten Bytecode. [Lokale Module](docs/users/cli.md#lokale-module-einbinden) lassen sich mit der CLI prüfen. Der [isolierte Adapter](docs/decisions/ADR-007-isolation.md) verarbeitet einzelne Sitzungen und [private Stapel](docs/decisions/ADR-007-isolation.md#private-stapel-im-container) mit eigener Berechtigung. Die [Python-VM](BYTECODE.md#bytecode-in-python-ausführen) führt alle 30 Operationen aus. Die [unabhängige Studie](docs/decisions/study.md) ist vorbereitet. Die synthetische Probe liefert keine neuen Modellmessungen.

## Wo du weiterkommst

| Ziel | Einstieg |
| --- | --- |
| Ein Programm entwickeln | [Benutzerhandbuch](docs/users/README.md) · [Sprache](docs/users/language.md) · [Fehlersuche](docs/users/troubleshooting.md) |
| Ein Modell anleiten | [Kopierfertiger Prompt](AI.md) · [Kontext als JSON](docs/ai/context.json) · [JSON Schema](kern.schema.json) |
| Kern einbetten | [TypeScript-Client](docs/roles/integrations/README.md#typescript-client) · [CLI](docs/users/cli.md) · [Dienste und Zustand](docs/users/services.md) · [Bytecode](BYTECODE.md) |
| Etwas beitragen | [Rollen](docs/roles/README.md) · [Entscheidungen](docs/decisions/README.md) · [Entwicklungsplan](ROADMAP.md) |
| Kern vorstellen | [Logos und Farben](https://kern-artificial.dev/marke/) · [Presse- und Textvorlagen](https://github.com/fabus961/kern-website/blob/main/docs/brand/communications.md) |
| Hilfe finden | [Support](SUPPORT.md) · [Sicherheitsmeldungen](SECURITY.md) · [Änderungen](CHANGELOG.md) |

## Entwickeln

```sh
npm run docs:sync
npm run verify
```

Der erste Befehl erzeugt KI-Prompt, Referenz, maschinenlesbaren Kontext und Offline-Editor. Der zweite prüft den Stand ohne Änderungen und führt die Tests aus. [So funktioniert die Dokumentationspflege](docs/ai/maintenance.md).

Kern ist unter der [MIT-Lizenz](LICENSE) verfügbar. Die [Projektorganisation](GOVERNANCE.md) beschreibt Entscheidungen und Freigaben. Der [Verhaltenskodex](CODE_OF_CONDUCT.md) gilt für die Zusammenarbeit.
