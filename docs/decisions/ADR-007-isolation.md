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
