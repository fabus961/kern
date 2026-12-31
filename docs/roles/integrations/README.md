# Integrationen

[Alle Rollen](../README.md) · [Node-Host](../../../src/host.mjs) · [Beispielkonfiguration](../../../examples/monitor.services.json)

Du verbindest typisierte Programme mit HTTP-Diensten und dem lokalen Zustand. Prüfe getrennt, welchen Wert das Programm braucht und welche Daten der Host dafür senden darf. Die [CLI](../../../cli.mjs) verwendet mit `--mock` eine vollständige simulierte Antwort. Mit `--services` bindet sie freigegebene Ziele ein.

## Auftrag nach 1.2.0

**[R-07, R-11](../../../ROADMAP.md#arbeitsplan-nach-120) · Vergleichbarer Host und Rückweg**

Prüfe mit `node tools/study/compare.mjs --trace` die Ausgangsregel, die Änderung und den Rückweg. Trenne technische Ladezeit von personellem Einrichtungsaufwand. Verdrahte die Vergleichslösungen mit identischen künstlichen Eingaben, lokalen Antworten und Anfangszuständen. Protokolliere Zugriffsfolge und Folgezustand. Simuliere einen Abbruch und stelle die Ausgangskopie wieder her.

**Übergabe** · Gib QA die Abweichungen und Produkt die gemessene Einrichtungszeit. Nur bei gleicher erlaubter Wirkung und erfolgreichem Rückweg ist ein Zeitvergleich sinnvoll. Nutze keine echten Dienste oder Schreibziele.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Einen Messdienst anbinden

1. Vergleiche `api.samples.path` im [Monitor](../../../examples/monitor.kern.json) mit der [Antwort](../../../examples/monitor.mock.json). Der Pfad `["data","values"]` muss eine Zahlenliste liefern.
2. Prüfe Ziel, Methode, Zeitlimit und die freigegebenen `fields`. Der mitgelieferte HTTP-Adapter sendet ohne Feldliste keine Programmeingaben. Eigene Dienstfunktionen erhalten eine Kopie aller Eingaben.
3. Verifiziere das Verhalten bei Abbruch und HTTP-Fehler. Ein ausgeführter POST kann bereits externe Folgen haben, selbst wenn der lokale Zustand unverändert bleibt.

```sh
npm run demo
node --test test/host.test.mjs test/integration.test.mjs
```

Die Demo endet nach zwei Läufen mit einem Alarm. Der Integrationstest prüft zusätzlich, dass HTTP 404 die vorhandene Zustandsdatei bytegenau erhält.

Dokumentiere neue Konfigurationsfelder, Freigaben und Fehler im [Nutzerleitfaden](../../users/README.md). Stimme neue Zugriffsarten mit [Sicherheit](../security/README.md) ab und übergib lokale Testdaten an [QA](../qa/README.md).

## TypeScript-Client

Zwei Arbeitsabläufe teilen sich die schmale [Schnittstelle](../../../src/client.d.ts). Beim Tippen zeigt ein Editor die Signaturen aus `catalog().ops` an und markiert Fehler aus `checkText` mit `location.offset` in UTF-16. Eine lokale Vorschau führt denselben Text über `evaluate` mit Eingaben und optionalem Zustand oder Mock aus. Dadurch braucht die Vorschau keine Zugriffsrechte auf Dienste. Alle drei Aufrufe sind synchron. Nutze für große Dokumente einen Worker.

Nach `npm install kern-graph` enthält `kern-graph/client` auch die TypeScript-Deklarationen. Du kannst [client.js](../../../src/client.js) und seine Nachbardateien auch relativ importieren.

```ts
import {checkText,evaluate} from 'kern-graph/client';
const source = '{"kern":1,"in":{"x":"num"},"let":{"y":["round","$x"]},"out":{"answer":"$y"}}';
const doc = checkText(source);
if (!doc.ok) console.error(doc.error.path, doc.error.location?.offset);
else {
  const result = evaluate(source, {x: 2.4});
  console.log(result.ok ? result.value.out : result.error.code);
}
```

Öffne den Inhalt des [Fehlerdokuments](../../../test/fixtures/diagnostic.json) unter **Programm** und drücke **Ausführen**. `node cli.mjs check test/fixtures/diagnostic.json` und `checkText` melden ebenfalls `TYPE` an `/let/x/1`, Zeile 2, Spalte 21. Die CLI endet dabei mit Code 1.

CI checks the public client with TypeScript on Node 24. The exact version is pinned in the [type checker manifest](../../../tools/typecheck/package.json). Install the compiler in its own directory to repeat this check.

```sh
npm ci --prefix tools/typecheck --ignore-scripts
tools/typecheck/node_modules/.bin/tsc --strict --module nodenext --target es2022 --noEmit tools/client-check.ts
```

Der [Typcheck](../../../tools/client-check.ts) enthält auch absichtlich unzulässige Eingaben.
