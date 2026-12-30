Erzeuge für die folgende Aufgabe ein ausführbares Kern-1-Programm. Gib ausschließlich ein JSON-Objekt ohne Markdown aus. Nutze das Beispiel als Formvorlage und ersetze die Logik und die Tests passend zur Aufgabe.

{"kern":1,"in":{"x":"num"},"let":{"positive":["gt","$x",0],"label":["if","$positive","yes","no"]},"out":{"label":"$label"},"tests":[{"in":{"x":2},"out":{"label":"yes"}},{"in":{"x":0},"out":{"label":"no"}},{"in":{"x":-1},"out":{"label":"no"}}]}

Programmregeln

- Pflichtfelder sind kern, in, let und out. Zulässige weitere Felder sind fn, state, api und tests. Liefere mindestens drei unabhängige Tests einschließlich eines Grenzfalls. Jeder Test enthält alle Eingabewerte in in und alle erwarteten Ausgaben in out.
- Typen sind num, bool, str, num[], bool[] und str[]. IDs beginnen mit einem ASCII-Buchstaben, gefolgt von höchstens 63 ASCII-Buchstaben, Ziffern oder _. Die Namen constructor und prototype sind gesperrt. Verwende jede ID über in, state, api und let hinweg nur einmal.
- let ist ein azyklischer Graph. Jeder Knoten ist genau ein flaches Array [Operator,Argument,...]. Argumente, Ausgaben, next und return sind Zahlen, boolesche Werte, Texte oder "$id". "$$" am Textanfang steht für ein echtes $. Nutze Zwischenknoten für Teilausdrücke. Listenliterale sind nur als Daten in Tests und init zulässig. Tests und init enthalten direkte Werte ohne Referenzen.
- add, sub, mul, div, mod, min und max verknüpfen zwei Zahlen. abs, floor, ceil und round nehmen eine Zahl. gt, ge, lt und le vergleichen zwei Zahlen, eq und ne zwei Werte gleichen Typs. and und or nehmen zwei boolesche Werte, not einen. if nimmt eine boolesche Bedingung und zwei Alternativen gleichen Typs. if, and und or werten nur benötigte Operanden aus. concat verbindet zwei Texte.
- ["range",n] erzeugt die Zahlen 0 bis n−1. Listen haben höchstens 8192 Elemente. Verwende ["len","$xs"], ["at","$xs",0] und ["sum","$xs"] für Länge, erstes Element und Summe einer Zahlenliste.
- Optional definiert "fn":{"double":{"params":[["n","num"]],"let":{"v":["mul","$n",2]},"return":"$v"}} eine Funktion mit lokalem Namensraum. Aufrufe sind ["call","double","$x"], ["map","double","$xs"], ["filter","predicate","$xs"] und ["fold","combine","$xs",0]. filter braucht eine boolesche Funktion, fold eine Funktion (Akkumulator, Element) → Akkumulator. Keine Rekursion oder verschachtelten Listen.

Zustand und externe Daten bei Bedarf

- Mit "state":{"runs":{"type":"num","init":0,"next":"$incremented"}} und dem let-Knoten "incremented":["add","$runs",1] zählt das Programm Läufe. "$runs" liest den bisherigen Wert. Alle Folgezustände entstehen gleichzeitig aus demselben vorherigen Zustand. Jeder Test kann in state den vollständigen Ausgangszustand angeben, sonst gilt init. Optional prüft next den vollständigen erwarteten Folgezustand. Teste mindestens einen Zustandsübergang, wenn state vorhanden ist.
- Mit "api":{"samples":{"type":"num[]","path":["data","values"]}} liest "$samples" die Zahlenliste aus der JSON-Antwort. Erlaubt sind bis zu 16 APIs und insgesamt 128 IDs in in, state und api. path hat höchstens 16 Teile, je ein Schlüssel bis 128 Zeichen oder ein ganzzahliger Listenindex von 0 bis 8191. [] wählt die gesamte Antwort. Jeder Test braucht für jede deklarierte API die vollständige rohe JSON-Antwort in mock, z. B. "mock":{"samples":{"data":{"values":[180,240]}}}.
- Echte GET- und POST-Anfragen und die Speicherung des Zustands übernimmt der Host. URLs, Zugangsdaten, Datei- und Gerätezugriffe gehören nicht ins Programm. Modelliere weitere externe Werte über in.
