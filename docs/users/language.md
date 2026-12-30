# Kern 1 als Sprache und Node-Bibliothek

[Handbuch](README.md) · [CLI](cli.md) · [Dienste und Zustand](services.md) · [JSON-Schema](../../kern.schema.json)

Ein Kern-Programm beschreibt, wie aus benannten Werten Ergebnisse entstehen. Die Laufzeit beginnt bei den Ausgaben und Folgezuständen und berechnet die dafür nötigen Knoten. Die Reihenfolge der Einträge unter `let` legt keine Ausführungsreihenfolge fest.

## Ein erstes eigenes Programm

Wie viele Blöcke von 10 MB braucht eine Datei? In diesem Beispiel zählen leere Dateien und negative Größen als null Blöcke. Speichere den folgenden Text im Projektordner als `bloecke.kern.json` oder [öffne das Beispiel mit 127 MB im Editor](https://kern-graph.fabus961.chatgpt.site/editor?example=blocks).

```kern
{
  "kern": 1,
  "in": {"mb": "num"},
  "let": {
    "size": ["max", "$mb", 0],
    "ratio": ["div", "$size", 10],
    "blocks": ["ceil", "$ratio"]
  },
  "out": {"count": "$blocks"},
  "tests": [
    {"in": {"mb": -1}, "out": {"count": 0}},
    {"in": {"mb": 0}, "out": {"count": 0}},
    {"in": {"mb": 10}, "out": {"count": 1}},
    {"in": {"mb": 11}, "out": {"count": 2}}
  ]
}
```

```sh
node cli.mjs test bloecke.kern.json
node cli.mjs run bloecke.kern.json '{"mb":127}' --trace
```

Die drei Knoten liefern der Reihe nach `127`, `12.7` und `13`. `out` gibt den letzten Wert unter dem Namen `count` aus. Um dieselbe Berechnung auf eine Liste anzuwenden, zeigt das Beispiel [Dateistapel](../../examples/batch.kern.json) die Definition als Funktion.

## Aufbau und Namen

| Feld | Inhalt |
| --- | --- |
| `kern` | Die Zahl `1` kennzeichnet die Sprachversion. |
| `in` | Objekt mit Eingabe-IDs und ihren Typen. Ohne Eingaben gilt `{}`. |
| `let` | Pro Knoten eine flache Liste aus Operation und Operanden. Bei einer direkten Ausgabe ist `{}` erlaubt. |
| `out` | Mindestens eine benannte Ausgabe. Der Typ wird aus dem Wert abgeleitet. |
| `fn` | Optionales Objekt mit lokalen Funktionen |
| `state` | Optionale Zustandsfelder mit `type`, `init` und `next` |
| `api` | Optionale externe Quellen mit `type` und `path` |
| `tests` | Optionale Liste unabhängiger Testfälle |

Verwende gültiges JSON mit doppelten Anführungszeichen. Kommentare, zusätzliche Felder und doppelte Schlüssel sind Fehler. Das [Schema](../../kern.schema.json) prüft die Struktur. `check` prüft zusätzlich unter anderem Referenzen, Typen und Zyklen.

Eine ID beginnt mit einem ASCII-Buchstaben. Danach folgen bis zu 63 ASCII-Buchstaben, Ziffern oder Unterstriche. Groß- und Kleinschreibung sind relevant. `constructor` und `prototype` sind reserviert. Jede ID unter `in`, `state`, `api` und `let` muss im Hauptprogramm eindeutig sein. Ein Ausgabename darf denselben Namen wie ein Knoten tragen.

| Schreibweise im Graphen | Bedeutung |
| --- | --- |
| `"$size"` | Referenz auf den Wert mit der ID `size` |
| `"size"` | Der Text `size` |
| `"$$size"` | Der Text `$size` |
| `10`, `false` | Zahl oder boolescher Wert |
| `["add","$a",1]` | Definition eines Knotens unter `let` |

Als Operanden und für `out`, `return` und `next` sind skalare Literale oder Referenzen zulässig. Verwende für jede Teilberechnung einen eigenen Knoten. In Eingabedaten, Testwerten und `init` sind Zeichenketten direkte Werte. Dort braucht ein führendes Dollarzeichen keine Verdopplung.

## Typen und Testfälle

| Typ | Gültige Daten | Besonderheit |
| --- | --- | --- |
| `num` | `42`, `-2.5`, `1e3` | Endliche JavaScript-Zahl in doppelter Genauigkeit |
| `bool` | `true`, `false` | `"false"` ist ein Text |
| `str` | `"Text"`, `""` | Unicode-Text |
| `num[]` | `[0,2.5]` | Liste von Zahlen |
| `bool[]` | `[true,false]` | Liste boolescher Werte |
| `str[]` | `["a","b"]` | Liste von Texten |

Jeder Listentyp akzeptiert `[]`. Als Rechenwerte gibt es keine gemischten oder verschachtelten Listen, Objekte oder `null`. Eine API-Antwort darf komplexer sein, wenn der gewählte Pfad einen gültigen Wert liefert.

Alle deklarierten Eingaben sind erforderlich, zusätzliche Felder sind unzulässig. Testfälle enthalten unter `in` und `out` die vollständigen erwarteten Objekte. Für Programme mit APIs ergänzt du pro Fall `mock`. Mit `state` und `next` kannst du Ausgangs- und Folgezustand prüfen. Siehe [Dienste und Zustand](services.md).

Kern vergleicht Zahlen exakt. Bei binären Gleitkommazahlen kann `0.1 + 0.2` vom Wert `0.3` abweichen. Für Beträge mit fester Nachkommastellenzahl kannst du in ganzzahligen Untereinheiten rechnen. Halte auch Zwischenwerte innerhalb des sicheren Ganzzahlbereichs von ±9.007.199.254.740.991.

## Alle 30 Operationen

Öffne die [interaktive Referenz](https://kern-graph.fabus961.chatgpt.site/operationen/) und wähle eine Operation. Ändere die Werte und übernimm das vollständige Programm mit **Im Editor weiterarbeiten**. Als Einstieg eignet sich [`fold` mit einem Zeitbudget](https://kern-graph.fabus961.chatgpt.site/editor?operation=fold).

`T` bezeichnet einen passenden Typ. Mehrere `T` in einer Signatur stehen für denselben Typ. In `T[]` ist `T` ein skalarer Elementtyp. Die maschinenlesbare Liste erhältst du mit `node cli.mjs ops`.

Hänge einen Namen an, um ein [Beispielprogramm mit Tests](cli.md#eine-operation-ausprobieren) abzurufen. Mit `node cli.mjs ops round | node cli.mjs test -` prüfst du unter anderem die Rundung von −1,5 auf −1 und 1,5 auf 2.

| Operationen | Argumente → Ergebnis | Verhalten |
| --- | --- | --- |
| `add`, `sub`, `mul` | `num num → num` | Addition, Subtraktion, Multiplikation |
| `div`, `mod` | `num num → num` | Quotient und Rest. Ein Divisor von 0 löst `ZERO` aus. Der Rest hat das Vorzeichen des Dividenden. |
| `min`, `max` | `num num → num` | Kleinerer bzw. größerer Wert |
| `abs` | `num → num` | Betrag |
| `floor`, `ceil`, `round` | `num → num` | Abrunden, Aufrunden, Runden zum nächsten ganzen Wert. `round` rundet genau halbe Werte nach oben, etwa −1,5 auf −1. |
| `gt`, `ge`, `lt`, `le` | `num num → bool` | Größer, größer oder gleich, kleiner, kleiner oder gleich |
| `eq`, `ne` | `T T → bool` | Gleichheit und Ungleichheit. Listen werden nach Länge und Elementen in Reihenfolge verglichen. |
| `and`, `or` | `bool bool → bool` | Beim ersten eindeutigen Ergebnis entfällt der zweite Operand. |
| `not` | `bool → bool` | Verneinung |
| `if` | `bool T T → T` | Bei `true` wird der zweite, sonst der dritte Operand ausgewählt. |
| `concat` | `str str → str` | Zwei Texte verketten |
| `len` | `T[] → num` | Anzahl der Listenelemente |
| `at` | `T[] num → T` | Element an einem gültigen ganzzahligen Index ab 0 |
| `sum` | `num[] → num` | Summe, bei leerer Liste 0 |
| `range` | `num → num[]` | Ganze Zahlen ab 0 bis ausschließlich `n`. `n` muss ganzzahlig zwischen 0 und 8192 liegen. |
| `call` | Funktion, Argumente → Rückgabetyp | Funktion einmal aufrufen |
| `map` | Funktion `T → U`, `T[] → U[]` | Jedes Element transformieren. Der Rückgabewert je Element ist skalar. |
| `filter` | Funktion `T → bool`, `T[] → T[]` | Elemente mit wahrem Ergebnis in Reihenfolge behalten |
| `fold` | Funktion `(U,T) → U`, `T[]`, Startwert `U → U` | Von links nach rechts verarbeiten. Bei leerer Liste bleibt der Startwert. |

Beide Zweige von `if` werden statisch geprüft. Zur Laufzeit wird nur der ausgewählte Zweig ausgewertet. Das folgende Fragment schützt die Division bei leerer Liste. Wenn du zusätzlich `$quotient` direkt ausgibst, fordert diese Ausgabe die Division wieder an.

```json
{
  "let": {
    "n": ["len", "$values"],
    "total": ["sum", "$values"],
    "hasData": ["gt", "$n", 0],
    "quotient": ["div", "$total", "$n"],
    "average": ["if", "$hasData", "$quotient", 0]
  }
}
```

## Funktionen und Reihenfolge

Eine Funktion besitzt geordnete Paare aus Parametername und Typ in `params`, eigene Knoten in `let` und einen Rückgabewert in `return`. Auf Eingaben oder Zustandswerte des Hauptprogramms greift sie über explizit übergebene Argumente zu. Funktionsnamen stehen bei Aufrufen ohne Dollarzeichen an zweiter Stelle. Rekursion und zyklische Abhängigkeiten sind unzulässig.

Diese Beispielregel zieht Bearbeitungszeiten von einem Zeitbudget ab. Der Akkumulator ist der erste Parameter. Die Reihenfolge ist bei `sub` entscheidend. [Probiere das Zeitbudget im Editor aus](https://kern-graph.fabus961.chatgpt.site/editor?example=budget).

```kern
{
  "kern": 1,
  "in": {"budget": "num", "times": "num[]"},
  "fn": {
    "spend": {
      "params": [["remaining","num"],["time","num"]],
      "let": {"after": ["sub","$remaining","$time"]},
      "return": "$after"
    }
  },
  "let": {"balance": ["fold","spend","$times","$budget"]},
  "out": {"remaining": "$balance"},
  "tests": [
    {"in":{"budget":100,"times":[20,35]},"out":{"remaining":45}},
    {"in":{"budget":50,"times":[]},"out":{"remaining":50}},
    {"in":{"budget":50,"times":[60]},"out":{"remaining":-10}}
  ]
}
```

Der Knoten `["call","spend",100,20]` liefert den Wert `80`. Die Beispiele [Dateistapel](../../examples/batch.kern.json) und [Latenzprüfung](../../examples/latency.kern.json) zeigen `map` und `filter`.

## Als Node-Bibliothek einsetzen

Speichere den Block im Projektordner als `pruefung.mjs` und starte `node pruefung.mjs`. Das Modul lädt den kompilierten Graphen einmal und verwendet ihn mit zwei verschiedenen Eingaben.

```js
import { readFileSync } from 'node:fs'
import { parse, test, compile, load } from './src/kern.mjs'

const p = parse(readFileSync('examples/upload.kern.json', 'utf8'))
const report = test(p)
if (report.failed || !report.passed) throw new Error('Tests prüfen')
const vm = load(compile(p))
for (const sizeMB of [50, 51]) {
  const { out, steps } = vm.run({ sizeMB })
  console.log(sizeMB, out.mode, out.partCount, steps)
}
```

| Export aus `src/kern.mjs` | Aufgabe |
| --- | --- |
| `parse(text)` | JSON lesen und doppelte Schlüssel erkennen, solange der Originaltext vorliegt |
| `check(p)`, `catalog()` | Programm statisch prüfen bzw. Typen, Operationen und Grenzen abfragen |
| `test(p)` | Eingebettete Fälle auswerten. Prüfe `failed` und bei Bedarf `passed`. |
| `run(p, input, options)` | Synchron ausführen. Optionen sind `trace`, `state` und `mock`. |
| `runAsync(p, input, options)` | Asynchron ausführen. Alternativ zu `mock` sind `services` sowie `signal` und `timeoutMs` verfügbar. |
| `slice(p, output)`, `patch(p, changes)` | Ein Teilprogramm erzeugen oder bestehende Knoten mit Testprüfung ersetzen |
| `compile(p)` | Validierten Bytecode als `Uint8Array` erzeugen. Führe in der Bibliothek `test(p)` separat aus. |
| `load(bytes)` | Geprüfte VM mit `check()`, `run(input, options)` und `runAsync(input, options)` erzeugen |
| `decompile(bytes)`, `disassemble(bytes)` | Ausführbare Graphstruktur bzw. Register und Operationen zurückgeben |

Für einen Lauf ohne Eingaben kannst du `{}` übergeben. Jedes Ergebnis enthält `out` und `steps`. Eine geladene VM speichert den Zustand zwischen Aufrufen nicht automatisch. Übergib das letzte `result.state` als `options.state` des nächsten Laufs. [Dienste und Zustand](services.md) zeigt `createServices` und `withState` aus `src/host.mjs`.

## Grenzen

| Bereich | Obergrenze |
| --- | ---: |
| Eingelesener JSON-Text | 1.000.000 UTF-16-Codeeinheiten |
| Textwert | 32.768 UTF-16-Codeeinheiten |
| Listenelemente | 8.192 je Liste |
| Eingaben einschließlich Zustand und API | 128 insgesamt |
| Ausgaben und Funktionsparameter | 128 Ausgaben, 128 Parameter je Funktion |
| Knoten in Hauptprogramm und Funktionen | 2.048 insgesamt |
| Funktionen, APIs und Tests | 64 Funktionen, 16 APIs, 128 Tests |
| Verschachtelung bzw. Aufruftiefe | 160 |
| Laufzeitbudget | 100.000 Schritte und 2.000.000 interne Dateneinheiten |
| Binärprogramm | 4 MiB |
| HTTP-Antwort und gespeicherter Zustand | Je 1.000.000 Bytes |

Ein Knoten wird pro Aufruf höchstens einmal berechnet. Funktionsaufrufe und ihre lokalen Knoten zählen als Schritte. Das Datenbudget berücksichtigt unter anderem berechnete Texte, Listen und Ausgaben. Alle Fälle eines Aufrufs von `test` teilen sich ein Budget. Diese Grenzen ersetzen bei fremden Programmen auf einem Server keine getrennte Ausführung mit eigenen Speicher- und Zeitlimits.
