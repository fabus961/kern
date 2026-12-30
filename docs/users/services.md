# Messwerte abrufen und Zustand behalten

[Handbuch](README.md) · [CLI](cli.md) · [Sprachreferenz](language.md) · [Fehlersuche](troubleshooting.md)

Der [API-Monitor](../../examples/monitor.kern.json) verarbeitet Antwortzeiten. Er berechnet Mittelwert und Alarmstatus und zählt über mehrere Läufe die Ausführungen und Alarme. Das Programm beschreibt die erwarteten Daten. Der aufrufende Host bestimmt, woher sie kommen und wo der Zustand gespeichert wird.

## Zwei Läufe ohne Netzwerk

Führe die Befehle im Projektordner aus. Verwende für den ersten Versuch einen freien Dateinamen für `messung.state.json`. Der zweite Befehl nutzt direktes JSON in Bash oder Zsh. Alternativ kannst du `{"thresholdMs":250}` als UTF-8-Datei speichern und ihren Pfad übergeben.

```sh
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json --state messung.state.json
node cli.mjs run examples/monitor.kern.json '{"thresholdMs":250}' --mock examples/monitor.mock.json --state messung.state.json
```

| Lauf | Schwelle | Mittelwert | `alert` | `state.runs` | `state.alerts` |
| --- | ---: | ---: | --- | ---: | ---: |
| 1 | 200 ms | 240 ms | `true` | 1 | 1 |
| 2 | 250 ms | 240 ms | `false` | 2 | 1 |

Bei genau 240 ms als Schwelle löst der Vergleich `gt` keinen Alarm aus. Bei einer leeren Liste liefert der Monitor Anzahl und Mittelwert 0, zählt den Lauf und lässt den Alarmzähler unverändert.

### Welche Datei enthält welche Daten?

| Quelle | Rolle |
| --- | --- |
| [monitor.input.json](../../examples/monitor.input.json) | Ein vom Aufrufer gewählter Schwellenwert in Millisekunden |
| [monitor.mock.json](../../examples/monitor.mock.json) | Eine vollständige simulierte Antwort pro API-ID |
| [monitor.services.json](../../examples/monitor.services.json) | Vertrauenswürdige Zuordnung der API-ID zum lokalen HTTP-Dienst |
| `messung.state.json` | Der vom Node-Host gespeicherte Zustand dieser Programminstanz |

## Eine JSON-Antwort auswählen

Der folgende Ausschnitt aus dem Programm deklariert die API mit der ID `samples`.

```json
{"api":{"samples":{"type":"num[]","path":["data","values"]}}}
```

Der Dienst liefert `{"data":{"values":[180,240,300]}}`. Für `--mock` und die eingebetteten Tests legst du diese **vollständige Antwort** unter der API-ID ab.

```json
{"samples":{"data":{"values":[180,240,300]}}}
```

Kern folgt dem Pfad und stellt `$samples` als Liste von Zahlen bereit. Im Editor trägst du dieses Objekt im Tab **Laufzeit** unter `mock` ein. Ein Testfall benötigt für jede deklarierte API eine eigene Antwort. `test` arbeitet immer mit diesen Testdaten.

| Pfad | Ausgewählter Wert der Beispielantwort | Passender Typ |
| --- | --- | --- |
| `["data","values"]` | `[180,240,300]` | `num[]` |
| `["data","values",1]` | `240` | `num` |
| `[]` | Das vollständige Antwortobjekt | Für diese Antwort ungeeignet. Eine API dürfte stattdessen direkt einen Skalar oder eine typisierte Liste liefern. |

Pfade bestehen aus höchstens 16 Schlüsseln oder Indizes. Ein Schlüssel ist ein Text mit höchstens 128 UTF-16-Codeeinheiten. Ein Index ist eine ganze Zahl von 0 bis 8191. Der Index `1` adressiert das zweite Listenelement, der Text `"1"` einen Objektschlüssel.

## Einen lokalen Dienst per GET aufrufen

Starte im ersten Terminal den mitgelieferten Beispieldienst. Er lauscht nur auf `127.0.0.1`. Er liefert für `GET /samples` dieselben Werte wie die lokale Mock-Datei.

```sh
node tools/demo-server.mjs
```

Führe im zweiten Terminal den Monitor aus.

```sh
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --services examples/monitor.services.json --state messung.state.json --timeout 8000
```

Nach den beiden vorherigen Läufen stehen jetzt drei Läufe und zwei Alarme in der Datei. Beende den Server mit **Strg+C**. Falls Port 4387 belegt ist, kannst du in Bash oder Zsh mit `PORT=4388 node tools/demo-server.mjs` einen anderen Port wählen und die URL in einer eigenen Kopie der Dienstkonfiguration anpassen.

## POST mit expliziter Feldauswahl testen

Das folgende Node-Beispiel startet kurzzeitig einen zweiten lokalen Server auf einem freien Port. Es prüft, welche Eingabefelder der HTTP-Adapter tatsächlich sendet. Speichere den Block im Projektordner als `post-demo.mjs` und starte ihn mit `node post-demo.mjs`.

```js
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createServices } from './src/host.mjs'

const server = createServer(async (req, res) => {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ method: req.method, body }))
})

server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  const services = createServices({
    echo: {
      url: 'http://127.0.0.1:' + server.address().port + '/echo',
      method: 'POST',
      fields: ['thresholdMs'],
      timeoutMs: 3000
    }
  })
  const response = await services.echo({ thresholdMs: 200, note: 'nur lokal' })
  console.log(response)
} finally {
  server.close()
}
```

Die Antwort enthält `method = "POST"` und `body = {"thresholdMs":200}`. Das Feld `note` bleibt lokal. Der Code ruft hier gezielt den Adapter auf. Für ein Kern-Programm muss die Dienst-ID einem Eintrag in `api` entsprechen und der ausgewählte Antwortwert zum vereinbarten Typ passen.

### Felder der Hostkonfiguration

| Feld | Verhalten |
| --- | --- |
| `url` | Pflichtfeld. Verwende eine absolute HTTPS-Adresse. HTTP ist für `localhost`, `127.0.0.1` und `[::1]` möglich. Zugangsdaten in der URL und URL-Fragmente werden abgewiesen. |
| `method` | `GET` ist Standard. `POST` sendet ein JSON-Objekt als Body. |
| `fields` | Liste eindeutiger IDs aus `in`. Ohne Angabe werden keine Eingabefelder übertragen. GET sendet Texte als Querywerte und kodiert die übrigen Werte als JSON. |
| `tokenEnv` | Name einer Umgebungsvariable, aus der der Adapter bei jedem Aufruf das Bearer-Token liest. Trage hier nur den Namen der Variable ein. |
| `timeoutMs` | Zeitlimit für einen Dienst einschließlich Antwortkörper. Standard 5.000 ms, zulässig sind ganze Werte von 1 bis 60.000 ms. |

Der Adapter folgt keinen Weiterleitungen und wiederholt fehlgeschlagene Anfragen nicht automatisch. Er erwartet einen erfolgreichen HTTP-Status und gültiges UTF-8-JSON mit höchstens 1.000.000 empfangenen Bytes nach Dekompression. Eine leere Antwort wie HTTP 204 enthält kein JSON und führt zu `SERVICE_JSON`.

**Prüfe jede Dienstkonfiguration vor der ersten Verwendung.** Alle im Programm deklarierten Dienste starten parallel vor der Berechnung, auch wenn ein späterer Zweig ihren Wert überspringt. Ein abgebrochener Aufruf kann auf der Gegenseite bereits verarbeitet worden sein. Das ist besonders wichtig bei POST-Anfragen mit Nebenwirkungen. Verwende für unbekannte Programme zuerst Mock-Daten.

## Zustand über mehrere Läufe verwalten

`init` ist der Startwert. `next` kann ein Skalar oder eine Referenz sein. Alle Zustandsfelder lesen denselben vorherigen Stand. Im [Zählerbeispiel](https://kern-graph.fabus961.chatgpt.site/editor?example=counter) wird `runs` mit jedem Lauf erhöht. Die Ausgaben des Graphen können sowohl auf `$runs` als auch auf den berechneten Folgewert verweisen.

```kern
{
  "kern": 1,
  "in": {},
  "state": {"runs": {"type": "num", "init": 0, "next": "$incremented"}},
  "let": {"incremented": ["add", "$runs", 1]},
  "out": {"previous": "$runs", "current": "$incremented"},
  "tests": [
    {"in": {}, "out": {"previous": 0, "current": 1}, "next": {"runs": 1}},
    {"in": {}, "state": {"runs": 9}, "out": {"previous": 9, "current": 10}, "next": {"runs": 10}}
  ]
}
```

In Tests sind `state` und `next` optionale vollständige Objekte. Jeder Fall startet unabhängig. Ohne `state` gilt `init`. Ohne `next` prüft der Test nur das erwartete Ergebnis.

Die CLI gibt den Folgezustand in `state` aus. Mit `--state` legt der Host eine lokale Datei an oder aktualisiert die vorherige Datei. Nach den zwei Offline-Läufen sieht sie so aus.

```json
{"kernState":1,"value":{"runs":2,"alerts":1}}
```

Im Editor und in der JavaScript-API verwendest du nur den Inhalt von `value` als `state`. Die Hülle mit `kernState` gehört zur Datei des Node-Hosts.

- Wähle einen eigenen Pfad pro Programminstanz in einem vertrauten lokalen Verzeichnis. Ein neuer Dateiname startet mit den Anfangswerten.
- Der Host legt zuerst eine exklusive `.lock`-Datei an. Eine zweite Ausführung am selben Pfad erhält `STATE_LOCKED`. Nach erfolgreicher Berechnung prüft der Host den bisherigen Dateiinhalt und ersetzt die Zustandsdatei durch Umbenennen der vorbereiteten Datei.
- Ein Fehler beim Abruf oder bei der Berechnung verhindert das Fortschreiben. Bei einem Prozessabbruch kann die Sperrdatei erhalten bleiben. Siehe [Fehlersuche](troubleshooting.md).
- Prüfe das Programm mit `test`, bevor du es per CLI mit gespeicherten Werten startest. `run` führt die Tests nicht automatisch aus.

## Asynchron in Node.js einbinden

Das folgende Beispiel funktioniert ohne HTTP-Server. Es verwendet eine selbst geschriebene Dienstfunktion und speichert den Zustand unter einem eigenen Pfad. Speichere es im Projektordner als `monitor-demo.mjs` und rufe `node monitor-demo.mjs` zweimal auf.

```js
import { readFileSync } from 'node:fs'
import { parse, test, compile, load } from './src/kern.mjs'
import { withState } from './src/host.mjs'

const p = parse(readFileSync('examples/monitor.kern.json', 'utf8'))
if (test(p).failed) throw new Error('Tests fehlgeschlagen')
const vm = load(compile(p))
const services = {
  async samples(input, { signal }) {
    signal.throwIfAborted()
    return { data: { values: [180, 240, 300] } }
  }
}
const controller = new AbortController()
process.once('SIGINT', () => controller.abort())
const result = await withState('node-monitor.state.json', state =>
  vm.runAsync({ thresholdMs: 200 }, {
    services, state, timeoutMs: 3000, signal: controller.signal
  })
)
console.log(result.out, result.state)
```

Eigene Dienstfunktionen erhalten jeweils eine eigene Kopie **aller Eingaben** und ein `AbortSignal`. Die Auswahl über `fields` gilt für den mitgelieferten HTTP-Adapter. Reiche das Signal bei längeren Operationen weiter, etwa an `fetch`. Bei Fehler, Abbruch oder Zeitüberschreitung beendet Kern das Warten und signalisiert den anderen Diensten den Abbruch. Ob sie ihre Arbeit tatsächlich einstellen, hängt von ihrer Implementierung ab.

## Dienstvorschau

`node cli.mjs plan examples/monitor.kern.json --services examples/monitor.services.json` zeigt den Namen `samples`, GET, `http://127.0.0.1:4387` und eine leere Feldliste. Der Server darf ausgeschaltet sein. Das funktioniert auch mit Bytecode. In Node liefert `planServices(check(program), config)` aus dem Host die gleiche Übersicht.

Die Vorschau prüft die Konfiguration, Bindungen und Feldnamen aller deklarierten APIs, auch in unbenutzten Zweigen. Sie liest keine Token und sendet nichts. Sie zeigt nur Schema, Host und Port der Ziele. Prüfe deshalb Pfade und feste Abfrageparameter in der vertrauenswürdigen Konfiguration selbst. Ein erfolgreicher Plan belegt weder Erreichbarkeit noch gültige Zugangsdaten.

## Instanz und Zustand prüfen

Ohne Instanzkennung liest und schreibt der Host weiter `kernState: 1`. Für getrennte Arbeitsabläufe bindet Version 2 die Datei an eine selbst gewählte Kern-ID und die Namen und Typen der Zustandsfelder. Geänderte Regeln mit denselben Feldern kann diese Prüfung nicht erkennen. Wähle bei anderer fachlicher Bedeutung eine neue ID.

Halte andere Schreiber vor der Migration an. Für die Datei aus dem ersten Beispiel funktioniert folgender Ablauf.

```sh
node cli.mjs state-check examples/monitor.kern.json messung.state.json --instance labor
node cli.mjs state-migrate examples/monitor.kern.json messung.state.json labor.state.json --instance labor
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json --state labor.state.json --instance labor
```

Der Trockenlauf gibt nur Quellversion, Bindung, Kompatibilität und Kopierstatus zurück. Bei `bound: false` kann der Host die Herkunft nicht feststellen. Prüfe sie vor dem Kopieren. `STATE_SCHEMA` meldet unvereinbare Felder oder Werte, `STATE_INSTANCE` eine abweichende oder fehlende Kennung. `STATE_LEGACY` fordert die explizite Übernahme aus Version 1. Für ein geändertes Schema ist eine fachliche Umwandlung erforderlich.

Die Migration schreibt ausschließlich eine neue Datei. Für den Rückweg verwende das Original ohne `--instance`. Spätere Änderungen der Kopie werden dabei nicht übernommen. In Node akzeptiert `inspectState(datei, {shape: check(p), instance, signal}, ziel)` optional einen Abbruch vor dem Umbenennen. Ohne Ziel wird geprüft. Dasselbe Optionsobjekt ist das dritte Argument von `withState`. Ein Abbruch der Speicherung kann externe Wirkungen nicht zurücknehmen.
