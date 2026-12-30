# Fehler finden und beheben

[Handbuch](README.md) · [Editor](editor.md) · [CLI](cli.md) · [Dienste und Zustand](services.md)

## Die erste fehlerhafte Stelle eingrenzen

Führe zunächst eine statische Prüfung, dann die Tests und zuletzt einen einzelnen Lauf mit Protokoll aus. Verwende bei einem API-Programm zuerst eine bekannte lokale Antwort. Lasse die Zustandsdatei für diesen Versuch weg, damit der gespeicherte Stand unverändert bleibt.

```sh
node cli.mjs check examples/monitor.kern.json
node cli.mjs test examples/monitor.kern.json
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json --trace
```

Mit den mitgelieferten Werten bestehen vier Tests. Im Trace steht `count = 3`, `total = 720` und `averageMs = 240`. Wenn diese Werte stimmen und nur der echte Aufruf scheitert, prüfe die Dienstkonfiguration und die tatsächliche Antwortstruktur.

Ein typischer CLI-Fehler sieht so aus.

```json
{"error":{"code":"TYPE","path":"/in/sizeMB","message":"num erwartet (Wert oder Größe ungültig)"}}
```

Hier erwartet der Upload-Planer eine Zahl. `{"sizeMB":"51"}` enthält einen Text. Verwende `{"sizeMB":51}`. Ein Pfad wie `/let/ratio/2` bezeichnet das dritte Element der Liste von `ratio`. Bei `["div","$mb",10]` ist das der Divisor. `/tests/2` bezeichnet den dritten Test.

## Quellpositionen

Bei `check` und der Programmprüfung liefert `error` zusätzlich zum stabilen Code und Pfad nach Möglichkeit eine Knoten-ID `node` und eine `location`. Zeile `line` und Spalte `column` beginnen bei 1. `offset` und `byteOffset` beginnen bei 0. Die Spalte und `offset` zählen UTF-16-Codeeinheiten, `byteOffset` zählt UTF-8-Bytes. Alle Positionen beziehen sich auf den unveränderten Text einschließlich BOM. CRLF zählt als ein Zeilenwechsel. Bei doppelten Schlüsseln zeigt die Position auf das zweite öffnende Anführungszeichen. Ein Editor kann Zeilenenden beim Einfügen normalisieren.

Bei einer falschen Eingabe für `run` bezieht sich die Stelle auf das Eingabeobjekt. Für fehlende Werte, Bytecode und Syntaxfehler ohne bekannte Position kann das Feld entfallen. Node-Clients erhalten die gleiche Zuordnung mit `diagnose(text, error)` aus der Laufzeit nach einem fehlgeschlagenen `check(parse(text))`.

## Browser und Dateien

| Beobachtung | Nächster Schritt |
| --- | --- |
| Der Editor zeigt die alte Ausgabe. | Führe die Änderungen mit **Strg+Enter** oder **⌘+Enter** aus. Bei einem Programm mit Zustand übernimmt das auch den nächsten erfolgreichen Stand. |
| Nach dem Einfügen eines Programms fehlen Eingaben. | Wähle **Eingaben → Testwerte laden**. Ohne Tests musst du alle Felder aus `in` selbst eintragen. Prüfe unter **Laufzeit**, ob alte Werte übrig sind. |
| Die Anzeige bleibt auf **Vorschau**. | Klicke **Ausführen** und prüfe **Tests**. Ein fehlgeschlagener Test verhindert die Zustandsübernahme. |
| Ein Klick auf eine Quelle öffnet **Laufzeit**. | Der Wert stammt aus `state` oder `mock`. Ändere ihn dort. Bei `mock` ist die vollständige Antwort erforderlich. |
| Nach dem Öffnen einer `.kbc` fehlen Testdaten. | Bytecode enthält keine Tests und keine laufenden Sitzungswerte. Lade das Quellprogramm oder eine gespeicherte Sitzung. |
| Eine Sitzung lässt sich in der CLI nicht starten. | Öffne sie im Editor und exportiere **Programm · JSON**. Übergib die Eingaben und gegebenenfalls die Mock-Daten getrennt. |
| Die Graphansicht ist leer oder verweist auf die Liste. | Konstante Ausgaben brauchen keine Knoten. Bei mehr als 150 Eingaben, Quellen und Hauptknoten zusammen verwende **Liste**. Suche nach ID oder Operation und wähle den Knoten für einen Sprung zum Quelltext. |

## Quelltext und Berechnung

| Code | Prüfen und korrigieren |
| --- | --- |
| `JSON`, `NUMBER`, `DUPLICATE` | Verwende gültiges JSON, endliche Zahlen und eindeutige Schlüssel. Prüfe zusätzlich, ob eine ID bereits in `in`, `state`, `api` oder `let` vorkommt. |
| `VERSION`, `SHAPE`, `MISSING`, `FIELD` | Prüfe `kern` auf den Zahlenwert 1. Vergleiche Pflichtfelder und unerwartete Schlüssel mit der [Sprachreferenz](language.md). |
| `ID`, `REF`, `FUNCTION` | Prüfe Schreibweise und Gültigkeitsbereich. Werte brauchen ein führendes `$`, Funktionsnamen in `call`, `map`, `filter` und `fold` stehen ohne `$`. |
| `OP`, `ARITY`, `OPERAND`, `TYPE` | Rufe `node cli.mjs ops` auf. Prüfe die Zahl und Typen der Argumente. Lagere verschachtelte Ausdrücke in eigene Knoten aus. |
| `CYCLE` | Verfolge die Abhängigkeiten zurück zur ersten wiederholten ID. Für Werte aus einem früheren Lauf nutze `state`. Rekursive Funktionen sind unzulässig. |
| `ZERO` | Prüfe vor `div` oder `mod` den Divisor. Wähle bei 0 über `if` einen Ersatzwert. Keine weitere Ausgabe oder Zustandsänderung darf dann den ungültigen Ausdruck anfordern. |
| `INDEX`, `RANGE` | Ein Index beginnt bei 0 und muss kleiner als die Listenlänge sein. `range` akzeptiert ganze Zahlen von 0 bis 8192. |
| `VALUE`, `LIMIT` | Prüfe Überläufe, Text- und Listenlängen sowie das gemeinsame [Laufzeitbudget](language.md) aller Tests. Große Listen in verschachtelten Aufrufen können es früh ausschöpfen. |

## Tests, Änderungen und Bytecode

| Code oder Meldung | Nächster Schritt |
| --- | --- |
| `failed` ist größer als 0. | Lies `results` auf stdout. Vergleiche `expected` mit `actual` und gegebenenfalls `expectedState` mit `actualState`. Bei einem Ausführungsfehler enthält der Fall `error`. |
| `OUTPUT` | Verwende bei `slice` einen Namen aus `out`. Der Knotenname in `let` kann davon abweichen. |
| `STALE` | Lies den aktuellen Knoten erneut. Prüfe, ob die beabsichtigte Änderung noch passt, und erstelle den Patch auf diesem Stand neu. |
| `PATCH`, `TEST` | Nutze eine nicht leere Liste mit genau einer Änderung pro Ziel. Prüfe den ersten fehlgeschlagenen Fall, bevor du den Patch erneut anwendest oder kompilierst. |
| `BYTECODE` | Prüfe die Herkunft und Vollständigkeit der Binärdatei. Erzeuge sie erneut aus dem geprüften Quellprogramm. |
| `E_USAGE`, `ENOENT`, `EEXIST` | Prüfe `node cli.mjs --help`, Arbeitsverzeichnis und Pfad. `compile` benötigt einen freien Dateinamen mit der Endung `.kbc`. |

## HTTP und gespeicherter Zustand

| Code | Nächster Schritt |
| --- | --- |
| `SERVICE` | Prüfe, ob alle API-IDs in einer einzigen Quelle vorhanden sind. Verwende `--mock` oder `--services`. In Node kann auch eine eigene Dienstfunktion fehlgeschlagen sein. |
| `PATH`, `TYPE` beim API-Wert | Vergleiche den Pfad mit der vollständigen Antwort. Verwende Zahlen für Listenindizes und Texte für Objektschlüssel. Prüfe den Typ des ausgewählten Werts. |
| `SERVICE_CONFIG`, `SERVICE_INPUT` | Prüfe URL, Methode, erlaubte Konfigurationsfelder und `fields`. Nach `slice` kann ein zuvor freigegebenes Eingabefeld fehlen. |
| `SERVICE_AUTH` | Prüfe, ob die in `tokenEnv` genannte Variable im Node-Prozess verfügbar ist und ein gültiges Token ohne Leerzeichen enthält. Gib den Wert nicht im Protokoll aus. |
| `SERVICE_NETWORK`, `SERVICE_HTTP` | Prüfe Erreichbarkeit, Port und HTTP-Status. Starte für die lokale Demo `node tools/demo-server.mjs`. Weiterleitungen werden nicht verfolgt. |
| `SERVICE_JSON`, `SERVICE_LIMIT` | Der Dienst muss gültiges UTF-8-JSON mit höchstens 1.000.000 Bytes liefern. Auch ein leerer Body oder doppelte Schlüssel führen zu Fehlern. |
| `SERVICE_TIMEOUT`, `TIMEOUT` | Prüfe das Einzellimit `timeoutMs` und das gemeinsame Limit `--timeout`. Die kürzere verbleibende Zeit ist maßgeblich. |
| `SERVICE_ABORT`, `ABORT` | Prüfe das Abbruchsignal. Kläre vor einer Wiederholung, ob ein POST beim Empfänger bereits verarbeitet wurde. |
| `STATE_LOCKED` | Warte auf den laufenden Schreibvorgang. Entferne eine zurückgebliebene `.lock` nur, wenn sicher kein Prozess mehr an diesem Pfad arbeitet. |
| `STATE_FORMAT`, `STATE_LIMIT` | Prüfe eine reguläre Datei mit `kernState = 1` und dem Objekt `value`. Die vollständige Datei darf höchstens 1.000.000 Bytes belegen. |
| `STATE_CHANGED` | Ein anderer Vorgang hat die Datei während der Berechnung verändert. Prüfe den aktuellen Stand vor einem weiteren Lauf. |
| `STATE_CONFIG`, `STATE_IO`, `STATE_OPERATION` | Prüfe Dateipfad, Verzeichnis, Zugriffsrechte und die an `withState` übergebene Funktion. Verwende für einen sauberen Neustart einen freien Pfad. |

Wenn du einen Fehler weitergibst, genügen oft der Code, der Pfad und ein kleines Beispiel mit erfundenen Testdaten. Protokolle, Sitzungen und Mock-Antworten können private Werte enthalten.
