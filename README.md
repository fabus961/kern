# Kern 1.0

Kern ist eine typisierte Sprache für ausführbare Datenflussgraphen. Ein Modell kann den Quelltext als JSON erzeugen, einen einzelnen Knoten ändern und die Änderung gegen eingebettete Tests prüfen. Ein Compiler erzeugt portablen Register-Bytecode. Browser und Node.js nutzen dieselbe VM.

## Start

~~~sh
git clone https://github.com/fabus961/kern.git
cd kern
npm run demo
npm run verify
~~~

Node.js ab Version 20 genügt. Es gibt keine Paketabhängigkeiten. Die Demo startet einen lokalen Dienst auf einem freien Loopback-Port, kompiliert den API-Monitor, ruft die API zweimal auf und speichert den Zustand in einem temporären Verzeichnis. Danach beendet sie den Dienst und entfernt die Testdaten.

| Lauf | Schwelle | Mittelwert | Alarm | Läufe insgesamt | Alarme insgesamt |
| --- | ---: | ---: | --- | ---: | ---: |
| 1 | 200 ms | 240 ms | ja | 1 | 1 |
| 2 | 250 ms | 240 ms | nein | 2 | 1 |

**Ohne Installation** kannst du [Kern.html](Kern.html) herunterladen und lokal in einem aktuellen Browser öffnen. Die HTML-Datei enthält Editor, Graphansicht, Compiler, VM, fünf Beispiele und die [Anleitung für ein Sprachmodell](AI.md). Der Editor selbst enthält kein KI-Modell. Die Browserfassung bleibt offline und verwendet simulierte API-Antworten.

1. Wähle **API-Monitor**. Die Vorschau zeigt den nächsten Zustand. Mit **Ausführen** übernimmst du ihn, sofern die Ausführung und die eingebetteten Tests erfolgreich waren.
2. Unter **Laufzeit** stehen die aktuellen Werte und die simulierte JSON-Antwort. **Startwerte** setzt beides zurück. **Speichern** exportiert Programm oder Sitzung. Sitzung und Trace können private Daten enthalten. Beim Schließen wird die Sitzung nicht automatisch gesichert.
3. **Bytecode** zeigt Register und Konstanten. Du kannst eine ausführbare Datei mit der Endung `.kbc` speichern und über **Öffnen** wieder laden. Bei Programmen mit APIs musst du dann die Antwortdaten unter **Laufzeit** ergänzen.
4. Über **Sprache & KI** kopierst du die Anleitung für ein Sprachmodell. Ergänze deine Aufgabe und füge das erhaltene JSON unter **Programm** ein. Mit **Eingaben → Testwerte laden** übernimmst du das erste Beispiel. **Tests** und **Protokoll** zeigen Ergebnisse und berechnete Knoten.

## CLI und echte HTTP-Aufrufe

Die folgenden Befehle kompilieren das Monitorbeispiel, prüfen die Anweisungen und führen es mit Beispieldaten aus. Wiederholte Aufrufe von `run` nutzen dieselbe Zustandsdatei.

~~~sh
node cli.mjs compile examples/monitor.kern.json monitor.kbc
node cli.mjs disasm monitor.kbc
node cli.mjs run monitor.kbc examples/monitor.input.json --mock examples/monitor.mock.json --state monitor.state.json --trace
node cli.mjs decompile monitor.kbc
~~~

Der CLI-Compiler prüft alle vorhandenen Tests. Er legt eine neue Datei an und überschreibt keine bestehende. Im Bytecode bleiben Typen, ID-Namen, Funktionen, Zustandsschema, Startwerte, API-Pfade und Ausgaben erhalten. Tests, aktuelle Laufzeitwerte und Hostkonfiguration gehören nicht zum Binärprogramm.

Für einen lokalen HTTP-Test starte in einem Terminal den Beispieldienst.

~~~sh
node tools/demo-server.mjs
~~~

In einem zweiten Terminal kannst du die gleiche Zustandsdatei mit echten HTTP-Anfragen weiternutzen. Der Dienst lauscht standardmäßig auf `127.0.0.1:4387`. Mit Strg+C beendest du ihn.

~~~sh
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --services examples/monitor.services.json --state monitor.state.json
~~~

### Schnittstelle für eigene Dienste

Ein Programm deklariert Datentyp und Pfad. Das folgende Feld selektiert den Wert `values` aus dem Objekt `data` der Antwort.

~~~json
{"api":{"samples":{"type":"num[]","path":["data","values"]}}}
~~~

Der Host legt die Ziele über eine separate, vertrauenswürdige Konfigurationsdatei fest. Die Beispieladresse unten ist ein Platzhalter.

~~~json
{
  "samples": {
    "url": "https://example.org/metrics",
    "method": "POST",
    "fields": ["thresholdMs"],
    "tokenEnv": "METRICS_TOKEN",
    "timeoutMs": 5000
  }
}
~~~

- Nur die in `fields` benannten Eingaben werden gesendet. Ohne Liste sind es keine. GET nutzt Queryparameter, POST einen JSON-Body. Das optionale Bearer-Token kommt aus der bezeichneten Umgebungsvariable. Lege Zugangsdaten nie im Programm oder den Tests ab.
- HTTP ist auf Loopback beschränkt. Für andere Ziele verlangt der Adapter HTTPS. Weiterleitungen und automatische Wiederholungen sind deaktiviert. Pro Antwort sind maximal 1.000.000 Bytes erlaubt. Standardmäßig gelten 5 s pro Dienst und 60 s für den gesamten Dienstaufruf. Mit `--timeout MS` setzt du das gemeinsame Limit zwischen 1 und 60.000 ms.
- Alle deklarierten Dienste starten einmal parallel vor der Berechnung, auch für ungenutzte Zweige. Gib nur die für das Programm vorgesehenen Dienste und Felder frei. Ein Abbruch kann eine externe Aktion, etwa einen bereits verarbeiteten POST, nicht rückgängig machen. Tests nutzen ausschließlich Mock-Daten.
- Ein leeres `path`-Array wählt die gesamte Antwort. Strings wählen Objektschlüssel, nichtnegative ganze Zahlen Listenelemente. Der ausgewählte Wert muss zum Typ passen. Für JSON aus dem Beispiel enthält die Datei für `--mock` das vollständige Objekt `{"samples":{"data":{"values":[180,240,300]}}}`.

### Zustand

Ein Zustandseintrag wie `"runs":{"type":"num","init":0,"next":"$nextRuns"}` verwendet beim ersten Start 0. Mit `"nextRuns":["add","$runs",1]` zählt er Läufe. Alle Folgezustände lesen denselben vorherigen Stand. Ohne `--state` gibt die CLI den neuen Zustand nur aus.

Mit `--state` speichert der Host den neuen Stand nach erfolgreicher Ausführung per Umbenennung einer exklusiven Sperrdatei im selben Verzeichnis. Fehler lassen den vorherigen Stand unverändert. Eine Datei ist für eine Programminstanz vorgesehen. Nutze ein lokales, vertrauenswürdiges Verzeichnis und einen eigenen Pfad je Programm. Parallele Schreibversuche melden `STATE_LOCKED`. Bei einem Prozessabbruch kann eine `.lock`-Datei verbleiben. Prüfe vor dem Entfernen, dass kein Prozess mehr schreibt. Für ein bewusstes Zurücksetzen wähle eine neue Datei.

~~~js
import { readFileSync } from 'node:fs'
import { parse, compile, load, test } from './src/kern.mjs'
import { withState } from './src/host.mjs'

const p = parse(readFileSync('examples/monitor.kern.json', 'utf8'))
if (test(p).failed) throw Error('Tests fehlgeschlagen')
const vm = load(compile(p))
const services = { samples: async () => ({ data: { values: [180, 240, 300] } }) }
const result = await withState('my-monitor.state.json', state =>
  vm.runAsync({ thresholdMs: 200 }, { services, state })
)
console.log(result.out, result.state)
~~~

`runAsync` akzeptiert auch selbst geschriebene asynchrone Funktionen mit der Signatur `(input, {signal}) => Promise<JSON>`. Diese erhalten eine Kopie der vollständigen Eingaben. Die Feldfreigabe gilt für den mitgelieferten HTTP-Adapter. Der Aufrufer kann einen AbortSignal übergeben. Im synchronen Betrieb verwendet `run` für externe Werte ausschließlich `options.mock`.

## Erstes eigenes Programm

Dieses Programm berechnet aus einer Dateigröße die benötigte Anzahl von 10-MB-Blöcken. Es setzt nichtnegative Eingaben voraus.

~~~json
{
  "kern": 1,
  "in": {"mb": "num"},
  "let": {
    "ratio": ["div", "$mb", 10],
    "blocks": ["ceil", "$ratio"]
  },
  "out": {"count": "$blocks"},
  "tests": [
    {"in": {"mb": 0}, "out": {"count": 0}},
    {"in": {"mb": 10}, "out": {"count": 1}},
    {"in": {"mb": 11}, "out": {"count": 2}}
  ]
}
~~~

Die Eingabe `{"mb":127}` ergibt `{"count":13}`. Jede ID benennt genau einen Wert. Um eine Änderung vorzunehmen, lässt sich direkt der JSON-Pfad `/let/ratio` ansprechen. Die Reihenfolge der Einträge in `let` ist für die Abhängigkeiten unerheblich.

## Weitere Befehle

Node.js ab Version 20 genügt. Die folgenden Befehle laufen aus dem entpackten Ordner ohne Paketinstallation.

~~~sh
node cli.mjs run examples/latency.kern.json examples/latency.input.json --trace
node cli.mjs check examples/upload.kern.json
node cli.mjs test examples/upload.kern.json
node cli.mjs slice examples/sync.kern.json canContinue > continue.kern.json
node cli.mjs test continue.kern.json
node cli.mjs patch examples/upload.kern.json examples/upload.patch.json > edited.kern.json
node cli.mjs ops
node --test
~~~

Verwende für Umleitungen immer einen neuen Dateinamen und eine Shell mit UTF-8-Ausgabe. Für Programm, Eingaben oder Änderungen akzeptiert die CLI auch direktes JSON sowie einmal pro Befehl `-` für die Standardeingabe. Ohne Eingabedatei gilt `{}`. Ergebnisse gehen als JSON nach stdout. Fehler erscheinen als `{"error":{"code":"…","path":"…","message":"…"}}` auf stderr. Exitcodes sind 0 für Erfolg, 1 für Fehler oder fehlgeschlagene Tests und 2 für falschen Aufruf. Ein fehlgeschlagener Testlauf liefert seinen Bericht auf stdout. Bei null Tests ist der Bericht leer.

## Für einen KI-Agenten

Gib dem Modell **AI.md** zusammen mit einer konkreten Aufgabe und überprüfbaren Abnahmekriterien. **kern.schema.json** enthält die strukturelle Grammatik gemäß JSON Schema Draft 2020-12. Der Befehl **check** prüft zusätzlich Typen, Referenzen, Funktionsaufrufe und Zyklen. **ops** liefert alle 30 Operationssignaturen und die Grenzwerte als JSON.

Bei bestehenden Programmen kann der Agent mit **slice** nur die Abhängigkeiten einer Ausgabe einlesen. Der Ausschnitt enthält beide möglichen Zweige einer Bedingung, benötigte Funktionen und die reduzierten Tests. Gleiche Testpaare werden zusammengefasst. Ein Test über eine andere Ausgabe kann dadurch wegfallen. Der Ausschnitt ist ein eigenes ausführbares Programm. Zustandsfelder werden im Ausschnitt nur gelesen. Für echte HTTP-Aufrufe muss die Feldfreigabe zu den verbleibenden Eingaben passen. Verwende für die Ausschnitte vorzugsweise die mitgelieferten Mocks. Er ersetzt niemals automatisch das Original.

Ein Agent kann anstelle des gesamten Programms eine Liste lokaler Änderungen zurückgeben.

~~~json
[{"id":"chunked","was":["gt","$sizeMB",50],"set":["lt",50,"$sizeMB"]}]
~~~

**patch** kopiert das volle Programm, vergleicht jeden Zielknoten mit `was`, ersetzt ihn durch `set`, prüft den Graphen und führt alle eingebetteten Tests aus. Bei einem Fehler gibt es kein Ersatzprogramm. Der Beispielpatch formuliert absichtlich dieselbe Bedingung anders. Ersetzt du dagegen `gt` durch `ge`, scheitert der 50-MB-Grenzfall. Für eine Funktion ergänze etwa `"fn":"partCount"`.

Diese Änderungsform ersetzt nur vorhandene Knoten. Die Vorbedingung gilt lokal für die genannten Knoten. Andere Änderungen im Programm erkennt sie nicht zwingend. Für neue Eingaben, neue Knoten, neue Ausgaben oder bewusst geänderte Anforderungen bearbeitest du die vollständige Datei und die Tests. Ohne Tests gibt es nur die statischen Prüfungen. Prüfe von einer KI erzeugte Tests zusätzlich mit unabhängigen Beispielen.

## Sprachregeln

| Element | Bedeutung |
| --- | --- |
| `in` | Benannte Eingaben mit den Typen `num`, `bool`, `str`, `num[]`, `bool[]` und `str[]`. Laufzeitdaten müssen exakt diese Felder enthalten. |
| `let` | Pro ID eine flache Liste aus Operation und Operanden. Kein Überschreiben, keine verschachtelten Aufrufe. |
| `out` | Mindestens ein benannter Ausgabewert. Die Typen leitet Kern ab. |
| `fn` | Optionale lokale Funktionen mit geordneten Parametern, eigenem Graphen und einem Rückgabewert. Keine Rekursion. |
| `api` | Bis zu 16 benannte, typisierte Werte aus externen Antworten. |
| `state` | Benannte Zustandseinträge aus Typ, Startwert und Ausdruck für den Folgezustand. |
| `tests` | Vollständige Eingaben und Soll-Ausgaben. Optionaler Ausgangszustand in `state` und erwarteter Folgezustand in `next`. Alle deklarierten APIs benötigen im Test eine rohe Antwort in `mock`. |

Namen beginnen mit einem ASCII-Buchstaben. Es folgen maximal 63 ASCII-Buchstaben, Ziffern oder Unterstriche. `constructor` und `prototype` sind reserviert. Referenzen haben die Form `"$name"`. Ein doppeltes Dollarzeichen am Textanfang erzeugt ein wörtliches Dollarzeichen. Operanden sind Referenzen oder skalare Literale. Listen entstehen aus Eingaben und Operationen.

| Operationen | Verhalten |
| --- | --- |
| add, sub, mul, div, mod, min, max | Zwei Zahlen, ein Ergebnis. Der Rest bei mod hat das Vorzeichen des Dividenden. Division und Rest durch null sind Fehler. |
| abs, floor, ceil, round | Eine Zahl. round rundet bei genau halbem Abstand in Richtung plus unendlich. |
| gt, ge, lt, le | Zwei Zahlen vergleichen. |
| eq, ne | Gleiche Typen vergleichen, bei Listen elementweise und in Reihenfolge. |
| and, or, not, if | Boolesche Logik und Auswahl. Beide Alternativen von if haben den gleichen Typ. Überflüssige Zweige bleiben unausgewertet. |
| concat | Zwei Texte verketten. |
| range, at, len, sum | range mit n liefert die ganzen Zahlen ab 0 bis ausschließlich n. at nutzt einen gültigen nullbasierten Index. sum einer leeren Zahlenliste ergibt 0. |
| call, map, filter, fold | Das zweite Arrayelement ist ein Funktionsname ohne Dollarzeichen. map und filter verwenden eine einstellige Funktion. fold verarbeitet die Liste von links nach rechts mit Akkumulator und Element. Der vierte Eintrag ist der Startwert. |

Zahlen sind endliche JavaScript-Zahlen in doppelter Genauigkeit. Gleichheit ist exakt. Für Geldbeträge sind ganzzahlige Untereinheiten innerhalb des sicheren Ganzzahlbereichs sinnvoll. Kern kennt weder verschachtelte Listen als Rechenwerte noch Rekursion oder frei veränderliche Variablen. Der Host stellt externe Daten bereit.

## Als Bibliothek

~~~js
import { readFileSync } from 'node:fs'
import { parse, check, run, test, slice, patch, catalog } from './src/kern.mjs'

const p = parse(readFileSync('examples/latency.kern.json', 'utf8'))
const { out, steps, trace } = run(p, { durations: [32, 38, -1, 88, 16], budget: 40 }, { trace: true })
console.log(out) // { count: 4, average: 43.5, over: true }
~~~

Nutze für JSON-Text `parse`, damit doppelte Schlüssel abgelehnt werden. Bei bereits eingelesenen JavaScript-Objekten kann die vorherige Überschreibung nicht erkannt werden. Der Trace enthält ausgewertete Knoten im Hauptprogramm. Die Schrittzahl umfasst auch Funktionsaufrufe und lokale Knoten. Jeder ausgewertete Knoten wird pro Aufruf nur einmal berechnet.

Standardgrenzen sind 1.000.000 UTF-16-Codeeinheiten je JSON-Text, 2.048 Knoten, 64 Funktionen, 128 Tests, 8.192 Werte je Liste, 32.768 UTF-16-Codeeinheiten je Textwert, 100.000 Schritte und ein zusätzliches Datenbudget. Alle Fälle einer Testsuite teilen sich das Laufzeitbudget. Zusätzlich gilt eine Obergrenze von 4 MiB pro Bytecode-Datei. Unbekannte Programme in einer Serverumgebung benötigen zusätzlich getrennte Prozesse sowie Zeit- und Speichergrenzen.

## Was nachgewiesen ist

- **NAS-Sync** enthält vier Rechenknoten. Der Ausschnitt für `canContinue` behält zwei. Bei allen 32 Belegungen der fünf booleschen Eingaben stimmt diese Ausgabe mit der unabhängigen Referenz überein. Das kompakte JSON einschließlich Tests sinkt von 1.039 auf 573 UTF-8-Bytes. Diese Zahlen sind keine Tokenmessung.
- **Upload-Planer** und **Dateistapel** demonstrieren frei gewählte Beispielregeln. Sie übertragen keine Dateien.
- **Latenzprüfung** entstand im ersten Versuch eines separaten KI-Agenten nur mit AI.md und der Aufgabe, negative Messwerte auszufiltern, die Anzahl und den Mittelwert zu liefern und ihn mit einem Budget zu vergleichen. Bei leerer Liste gilt der Mittelwert 0. Drei eingebettete Tests und 1.024 unabhängig berechnete Vergleiche laufen mit `node --test`.
- Die Tests belegen das Verhalten dieser Programme. Ein Vergleich der Modellgüte oder des Tokenaufwands mit anderen Sprachen wurde nicht durchgeführt. Kleine Regeln können in JavaScript kürzer sein.

## Weiterentwickeln

Die Laufzeit liegt in **src/kern.mjs**, das Binärformat in **src/codec.mjs**, der Node-Adapter in **src/host.mjs** und der Editor in **web/**. Die [Bytecode-Spezifikation](BYTECODE.md) beschreibt das Dateiformat. Nach Änderungen aktualisiert `node tools/build.mjs` die eingebettete Laufzeit, die Beispiele und die Anleitung in **Kern.html**. Danach prüft `node --test` die Laufzeit, die CLI und die Editorlogik mit vereinfachten Oberflächenelementen. Diese Tests prüfen kein Browserlayout.
