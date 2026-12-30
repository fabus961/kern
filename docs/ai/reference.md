# Technische Referenz für Kern 1.2.0-beta.1

<!-- Generiert mit npm run docs:sync. Quellen und Pflege stehen in docs/ai/README.md. -->

[Anleitung](README.md) · [Maschinenlesbarer Kontext](context.json) · [Schema](../../kern.schema.json) · [Bytecode](../../BYTECODE.md)

## Programmformat

Pflichtfelder sind `kern`, `in`, `let`, `out`. Optional sind `state`, `api`, `fn`, `tests`.

Die Reihenfolge der Typen und Operationen legt deren numerische Codes im Binärformat fest. T und U sind Typvariablen.

| Typcode | Typ |
| --- | --- |
| 0 | `num` |
| 1 | `bool` |
| 2 | `str` |
| 3 | `num[]` |
| 4 | `bool[]` |
| 5 | `str[]` |

| Opcode | Name | Signatur |
| --- | --- | --- |
| 0 | `add` | `num num -> num` |
| 1 | `sub` | `num num -> num` |
| 2 | `mul` | `num num -> num` |
| 3 | `div` | `num num -> num` |
| 4 | `mod` | `num num -> num` |
| 5 | `min` | `num num -> num` |
| 6 | `max` | `num num -> num` |
| 7 | `abs` | `num -> num` |
| 8 | `floor` | `num -> num` |
| 9 | `ceil` | `num -> num` |
| 10 | `round` | `num -> num` |
| 11 | `gt` | `num num -> bool` |
| 12 | `ge` | `num num -> bool` |
| 13 | `lt` | `num num -> bool` |
| 14 | `le` | `num num -> bool` |
| 15 | `eq` | `T T -> bool` |
| 16 | `ne` | `T T -> bool` |
| 17 | `and` | `bool bool -> bool` |
| 18 | `or` | `bool bool -> bool` |
| 19 | `not` | `bool -> bool` |
| 20 | `if` | `bool T T -> T` |
| 21 | `concat` | `str str -> str` |
| 22 | `len` | `T[] -> num` |
| 23 | `at` | `T[] num -> T` |
| 24 | `sum` | `num[] -> num` |
| 25 | `range` | `num -> num[]` |
| 26 | `call` | `fn ... -> return` |
| 27 | `map` | `fn T[] -> U[]` |
| 28 | `filter` | `fn T[] -> T[]` |
| 29 | `fold` | `fn T[] U -> U` |

## Laufzeitgrenzen

Die Eingabegrenze zählt auch Zustände und APIs. Textgrößen sind in UTF-16-Codeeinheiten angegeben. Das Schritt- und Datenbudget gilt gemeinsam für alle Tests eines Programms.

| Schlüssel | Grenze |
| --- | --- |
| `json` | 1000000 |
| `depth` | 160 |
| `nodes` | 2048 |
| `functions` | 64 |
| `inputs` | 128 |
| `tests` | 128 |
| `api` | 16 |
| `steps` | 100000 |
| `list` | 8192 |
| `string` | 32768 |
| `cells` | 2000000 |

## JavaScript

[Laufzeit](../../src/kern.mjs) exportiert `catalog`, `check`, `compile`, `decompile`, `diagnose`, `disassemble`, `load`, `parse`, `patch`, `previewPatch`, `run`, `runAsync`, `slice`, `test`.

[Node-Host](../../src/host.mjs) exportiert `createServices`, `inspectState`, `planServices`, `withState`.

[Module](../../src/modules.mjs) exportiert `link`, `linkBundle`, `moduleDigest`.

[Client](../../src/client.js) exportiert `catalog`, `checkText`, `evaluate`.

## CLI

```text
Kern 1.2.0-beta.1 · Programm, Bytecode und Laufzeit

  node cli.mjs check PROGRAMM
  node cli.mjs plan PROGRAMM --services KONFIG
  node cli.mjs state-check PROGRAMM DATEI --instance ID
  node cli.mjs state-migrate PROGRAMM DATEI NEU --instance ID
  node cli.mjs run PROGRAMM [EINGABEN] [--trace] [--state DATEI [--instance ID]]
                   [--mock ANTWORTEN | --services KONFIG] [--timeout MS]
  node cli.mjs test PROGRAMM
  node cli.mjs module-digest MODUL
  node cli.mjs link PAKET
  node cli.mjs slice PROGRAMM AUSGABENAME
  node cli.mjs preview PROGRAMM ÄNDERUNGEN
  node cli.mjs patch PROGRAMM ÄNDERUNGEN
  node cli.mjs compile PROGRAMM NEU.kbc
  node cli.mjs disasm DATEI.kbc
  node cli.mjs decompile DATEI.kbc
  node cli.mjs ops [NAME]

JSON-Argumente akzeptieren eine Datei, direktes JSON oder einmal - für stdin.
run, plan und check akzeptieren auch eine .kbc-Datei. Ohne Eingaben gilt {}.
plan zeigt alle Dienste ohne Anfrage. Netzwerkzugriff nur bei run mit --services. Zustand nur über --state speichern.
compile prüft eingebettete Tests und erzeugt eine neue Datei ohne Tests.
link prüft die lokalen Module, Prüfsummen und Tests des Pakets.
link, slice, patch und decompile liefern das Programm auf stdout.
Vor der Weitergabe Tests, Rohantworten, Zustände, Trace und Ausgaben prüfen.
ops zeigt den Katalog, ops NAME ein Beispielprogramm mit Tests.

  node cli.mjs ops round | node cli.mjs test -
  node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json --state monitor.state.json

Fehler enthalten Code und Pfad, bei zuordenbarer Quelle auch Zeile und Spalte.
Exitcodes  0 Erfolg · 1 Fehler oder fehlgeschlagene Tests · 2 Ungültiger Aufruf
```

## Geprüfte Beispiele

JSON-Größen gelten für kompakten UTF-8-Quelltext ohne Tests. Die Befehle verwenden lokale Testdaten. Die Tabelle zählt Bytes.

| Programm | Tests | JSON | Bytecode |
| --- | --- | --- | --- |
| [sync](../../examples/sync.kern.json) | 5 | 354 | 149 |
| [upload](../../examples/upload.kern.json) | 5 | 386 | 175 |
| [batch](../../examples/batch.kern.json) | 4 | 300 | 111 |
| [latency](../../examples/latency.kern.json) | 3 | 460 | 170 |
| [monitor](../../examples/monitor.kern.json) | 4 | 629 | 227 |

### sync

```sh
node cli.mjs run examples/sync.kern.json examples/sync.input.json
```

```json
{
  "out": {
    "canContinue": true,
    "canView": false
  }
}
```

### upload

```sh
node cli.mjs run examples/upload.kern.json examples/upload.input.json
```

```json
{
  "out": {
    "mode": "chunked",
    "partCount": 13
  }
}
```

### batch

```sh
node cli.mjs run examples/batch.kern.json examples/batch.input.json
```

```json
{
  "out": {
    "parts": [
      2,
      3,
      11
    ],
    "total": 16
  }
}
```

### latency

```sh
node cli.mjs run examples/latency.kern.json examples/latency.input.json
```

```json
{
  "out": {
    "count": 4,
    "average": 43.5,
    "over": true
  }
}
```

### monitor

```sh
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json
```

```json
{
  "out": {
    "sampleCount": 3,
    "averageMs": 240,
    "alert": true
  },
  "state": {
    "runs": 1,
    "alerts": 1
  }
}
```
