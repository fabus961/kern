# ADR-007 · Isolierter lokaler Ausführungsversuch

**Betriebsmodell vor dem Versuch** · Ein vertrauenswürdiger lokaler Prozess richtet genau eine Programminstanz pro Mandant ein. Er gibt dem Aufrufer nur den zugehörigen Handle. Ein Auftrag übergibt JSON-Text, keine Pfade, Schlüssel, URLs oder JavaScript-Funktionen. Anstelle eines Netzwerkdienstes testen wir die Ausführungsgrenze im Prozess. Jeder Aufruf erhält eine frische QuickJS-Instanz in WebAssembly in einem eigenen Node-Worker. Das normale Paket, der Editor und die CLI bleiben unabhängig davon.

**Bedrohungen und Grenzen**

- Fremde Programme und Eingaben können ungültig sein, viel Rechenzeit verbrauchen oder viele Daten erzeugen. Größenlimits vor Übergabe, ein externes Zeitlimit, Worker-Abbruch und Grenzen für Interpreter-Heap, Stack und Node-Heap wirken zusätzlich zu den Kern-Grenzen. Sie sind keine Obergrenze für den gesamten Speicherverbrauch des Betriebssystems.
- Der Gast bekommt keine Hostfunktionen für Netzwerk, Prozesse, Umgebungsvariablen oder Dateien. Kern erhält nur den bei Einrichtung kopierten Mock. Programmdaten gelangen als String in den Interpreter. Ein separater interner Prüfhelfer für Experimente darf auch JavaScript im Gast ausführen. Er ist kein Teil der Mandantenschnittstelle.
- Ein Mandant kann weder den Schlüssel zum Zustand noch einen fremden Handle als JSON übergeben. Ein Handle erlaubt nur einen laufenden Auftrag. Der Host übernimmt den Folgezustand erst nach erfolgreicher Rückgabe und dem Ende des Workers. Abbruch verwirft den temporären Speicher. Es entstehen keine Arbeitsdateien.
- Host, Node, WebAssembly-Laufzeit, QuickJS und ihre Lieferkette gehören zur Vertrauensbasis. Für einen öffentlichen Betrieb fehlen unabhängige Prüfung, Betriebssystem-Isolation, Identitätsprüfung und globale Lastbegrenzung. Keine echten Geheimnisse oder Dienste in diesem Versuch.

## Nachvollziehen

Im Projektordner `npm ci --prefix tools/isolation --ignore-scripts` und `node tools/isolation/verify.mjs` ausführen. Nur die Installation braucht den Paketbezug. [Prüfung](../../tools/isolation/verify.mjs) und [Dienst](../../tools/isolation/service.mjs) laufen danach offline.

## Lebenszyklus und Lastgrenzen

`createPool()` in [service.mjs](../../tools/isolation/service.mjs) erzeugt die Betriebsgrenze für einen vertrauenswürdigen Host. Pro Pool gelten standardmäßig 16 offene Mandanten und zwei parallele Aufträge. Pro Mandant darf ein Auftrag laufen. Es gibt keine Warteschlange. Weitere Anfragen erhalten `CAPACITY` oder `BUSY`. Alle Pools im selben Modul gemeinsam können höchstens 16 Worker starten. Pro Mandant sind 10.000 gestartete Aufträge erlaubt. Fehlversuche verbrauchen ebenfalls Kontingent. `QUOTA` erfordert eine neue bewusste Zuteilung.

```js
import {createPool} from './tools/isolation/service.mjs';
import {readFileSync} from 'node:fs';
const read = suffix => readFileSync('examples/monitor.' + suffix + '.json', 'utf8');
const pool = createPool({maxTenants: 4, concurrency: 2, timeoutMs: 2000, maxRuns: 100});
try {
  const tenant = pool.createTenant(read('kern'), read('mock'));
  console.log((await tenant.run(read('input'))).out);
  await tenant.close();
} finally {
  await pool.close();
}
```

Ein `AbortSignal` kann über `run(input, {signal})` abbrechen. `close()` blockiert neue Aufträge sofort, verwirft den anstehenden Zustand und wartet auf die Worker. Wiederholtes Schließen ist zulässig. `stats()` gibt eine unveränderliche Momentaufnahme der Anzahl offener Mandanten, aktiver, erfolgreicher, abgebrochener, fehlgeschlagener und abgewiesener Aufträge und der summierten Laufzeit in Millisekunden. Eingaben, Ergebnisse und Mandantenkennungen fehlen darin.

Programme, Mocks und Eingaben sind auf 300.000, 64.000 und 64.000 UTF-16-Codeeinheiten begrenzt. Für das Ergebnis gelten 256.000 und für den Zustand 128.000 Einheiten. Die äußere Frist umfasst Worker-Start und Beendigung. Nach Zeitüberschreitung wird kein Zustand übernommen. Pro Worker sind 16 MiB QuickJS-Heap und 512 KiB Interpreter-Stack vorgesehen. Der Pool speichert keine dauerhaften Daten. Ein Neustart beginnt am Anfangszustand.

## Container für eine einzelne Sitzung

Der [Adapter](../../tools/isolation/runner.mjs) liest UTF-8-Zeilen von stdin. Ein vertrauenswürdiger Host startet pro Mandant einen eigenen Prozess und hält dessen Eingabekanal privat. Keine Ports, keine externen Dienste, keine Zugangsdaten. Die folgenden Befehle bauen das [Image](../../tools/isolation/Dockerfile) und prüfen die Betriebsparameter in [Integrationstests](../../tools/isolation/transport.mjs).

```sh
docker build --file tools/isolation/Dockerfile --tag kern-isolation:check .
node tools/isolation/transport.mjs --docker
docker run --rm -i --network=none --read-only --cap-drop=ALL --security-opt=no-new-privileges --memory=256m --memory-swap=256m --pids-limit=64 --cpus=1 --user=10001:10001 kern-isolation:check
```

Sende als erste Zeile ein JSON-Objekt mit `source` als Kern-Quelltext und optional `mock` als JSON-Text. `ready` bestätigt die Einrichtung des Handles. Die Kern-Prüfung erfolgt bei der ersten Ausführung. Jede Folgezeile enthält ausschließlich `input` als JSON-Text. `result` enthält Ausgabe und gegebenenfalls Folgezustand. Bei `error` bleibt der bisherige Zustand erhalten. Fehler enthalten keine Quelltexte. Die erste Zeile ist auf eine Million Byte begrenzt, danach gelten 256.000 Byte. Fehlender Zeilenabschluss, ungültige UTF-8-Daten und zu große Zeilen beenden die Sitzung mit `FRAME` und Status 1. EOF schließt die Instanz. SIGTERM bricht offene Arbeit ab.

### Betriebsgrenzen der Sitzung

Der Runner beendet verwaiste Prozesse selbst. Standard und Obergrenze stimmen überein. Der vertrauenswürdige Host kann die Werte über Umgebungsvariablen als positive Dezimalzahlen verkleinern. Ungültige Einstellungen führen vor der ersten Anfrage zu `CONFIG` und Status 1.

| Variable | Höchstwert | Wirkung |
| --- | ---: | --- |
| `KERN_IDLE_MS` | 60000 | Frist ab Start und ab letzter abgeschlossener Antwort. Teilzeilen verlängern sie nicht. |
| `KERN_SESSION_MS` | 900000 | Gesamtdauer einschließlich laufender Aufträge und blockierter Ausgabe |
| `KERN_MAX_FRAMES` | 10001 | Alle Zeilen einschließlich Einrichtung und ungültiger Anfragen. Die erste zusätzliche Zeile erhält `QUOTA`. |

Status 2 signalisiert eine abgelaufene Frist oder ein ausgeschöpftes Zeilenkontingent. Bei Zeitablauf gibt es keine garantierte letzte Antwort. Der Host verwirft den Handle. Er darf aus einer ausgebliebenen Antwort keinen bestätigten Zustand ableiten. Zähle Sitzungen, Laufzeiten, Abbrüche und Exitcodes getrennt von Inhalten. Protokolliere keine Programme, Eingaben oder Antworten.

Das Basisimage ist per Digest festgelegt. Bei Aktualisierungen den Digest samt Lockdatei prüfen und das Image erneut testen. Die [CI](../../.github/workflows/verify.yml) führt dieselben Aufträge direkt und im Container aus. Die Installation benötigt Netzwerkzugriff. Für den Betrieb begrenzt der aufrufende Host zusätzlich die Gesamtzahl und die Ressourcen aller Container zusammen. Ein öffentlicher Mehrbenutzerdienst würde darüber hinaus Identität, Autorisierung, Überwachung und eine unabhängige Sicherheitsprüfung benötigen.

## Private Stapel im Container

Der [Host für Stapel](../../tools/isolation/batch.mjs) ist für einen vertrauenswürdigen lokalen Prozess mit Docker vorgesehen. Der Betreiber baut und prüft das Image. Starte aus dem Projektordner nach dem Build oben und setze die lokale Image-ID mit `export KERN_IMAGE=$(docker image inspect --format '{{.Id}}' kern-isolation:check)`. Die ID wählt das Image aus. Sie belegt keine unabhängige Prüfung seiner Herkunft.

```js
import {createContainerHost} from './tools/isolation/batch.mjs';
import {readFileSync} from 'node:fs';
const read = k => readFileSync('examples/monitor.' + k + '.json', 'utf8');
const host = createContainerHost(process.env.KERN_IMAGE, {capacity:2});
try {
  const grant = host.grant();
  const results = await grant.run(read('kern'), [read('input'), read('input')], {mock:read('mock')});
  console.log(results.map(result => result.state.runs));
  await grant.revoke();
} finally {
  await host.close();
}
```

Die Ausgabe lautet `[1, 2]`. Der Host gibt nach eigener Berechtigungsprüfung genau den zugehörigen Handle weiter. Das Programm erhält weder Handle noch Docker-Zugriff. Jede Berechtigung gilt für einen Stapel, optional für 1 bis 100 Stapel. Fehlversuche nach dem Start zählen mit. Es läuft höchstens ein Stapel je Berechtigung. `revoke()` sperrt neue Starts und bricht laufende Arbeit ab. `close()` widerruft alle Berechtigungen. Der nächste Stapel beginnt mit einem frischen Container.

- Ein Host verwaltet bis zu 64 Berechtigungen. Standardmäßig laufen zwei Stapel gleichzeitig, höchstens acht über alle Instanzen desselben geladenen Moduls. Es gibt keine Warteschlange. Weitere Prozesse und Maschinen benötigen eigene übergeordnete Ressourcenlimits.
- Ein Stapel enthält 1 bis 32 Eingaben. Für die gesamte Anfrage gelten 2.000.000 Byte, für alle Antworten zusammen 4.000.000 Byte. Die Grenzen der Einzelsitzung gelten zusätzlich. Nach einem Fehler wird kein Teilergebnis ausgegeben. Ein fehlender Docker-Dienst bricht den Aufruf ab. `createTestHost` startet nur die ausdrücklich gewählte lokale Testumgebung.
- Die Sitzung hat 30 Sekunden Gesamtzeit und 10 Sekunden Leerlauf. Der Host wartet einschließlich Docker-Start höchstens 45 Sekunden bis zum Abbruchsignal. Nach weiteren drei Sekunden beendet er bei Bedarf den lokalen Docker-Client. Der Betreiber kontrolliert verwaiste Container separat. Ein abgebrochener Client belegt keinen erfolgreichen Containerabbau.
- `stats()` nennt Anzahl und Dauer ohne Inhalte. Die CI erstellt nach den Prüfungen das Artefakt `private-runner` mit Commit, lokaler Image-ID, Startoptionen, Prüfbereichen und Zählern. Die Angaben sind sieben Tage abrufbar.

## Übergabe zur unabhängigen Prüfung

Prüfe am angegebenen Commit Build, Startparameter und tatsächlichen Prozessabbau auf dem Zielsystem. Vergleiche die Grenzen der Hostprozesse mit den Betreiberkontingenten. Dokumentiere außerdem, wer Berechtigungen erteilen und widerrufen kann, wie die Identität geprüft wird, welche Daten in Protokollen verbleiben und wie der Betreiber einen Vorfall beendet. Halte Prüfperson, Datum, Geltungsbereich, offene Befunde und Freigabeentscheidung getrennt vom automatischen Prüflauf fest. Für einen öffentlichen Dienst fehlen diese externe Beurteilung und eine betriebliche Identitätsverwaltung. Die Website führt weiterhin nur lokale Beispiele im Browser aus.
