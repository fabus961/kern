# Sprachentwicklung

[Alle Rollen](../README.md) · [KI-Referenz](../../ai/README.md) · [Strukturschema](../../../kern.schema.json)

Du definierst die Bedeutung von Ausdrücken und die Diagnose ungültiger Programme. Vergleiche das JSON-Schema mit `parse`, `analyze` und `signature` im [Sprachkern](../../../src/kern.mjs). Das Schema prüft die Struktur. Ob eine Referenz existiert und welche Typen ein Aufruf verbindet, entscheidet der Sprachkern.

## Auftrag nach 1.2.0

**[R-05](../../../ROADMAP.md#arbeitsplan-nach-120) · Fachliche Grenztabelle**

Leite aus der Regel und dem deklarierten Zahlentyp die zulässigen Bruchteile ab. Halte für 0, 50, 50,25 und 51 MB Modus und Teilezahl ohne Interpreter fest. Unterscheide eine gleichwertige Umformulierung von einer geänderten Schwelle.

**Übergabe** · Vergleiche die Tabelle mit QA und der Laufzeit. Weichen Sollwerte voneinander ab, kläre die Fachregel mit Produkt. Schlage einen Operator erst vor, wenn ein konkreter Fall mit bestehenden Mitteln unzureichend lösbar ist.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Beispiel für eine Sprachregel

Prüfe `if` mit einem Zweig, der durch null teilt. Ein gültiger, unbenutzter Zweig wird zur Laufzeit übersprungen. Ein Zweig mit falschem Typ muss bereits bei der statischen Prüfung scheitern, auch wenn ihn die gewählte Eingabe nie erreicht. Ergänze einen Fall, der die Division tatsächlich anfordert und `ZERO` am betroffenen Knoten erwartet.

```sh
node cli.mjs ops
node --test test/runtime.test.mjs test/vm.test.mjs
```

Kontrolliere bei neuen Operationen Signatur, Anzahl der Operanden, zulässige Werte und Fehlerpfade. Die Reihenfolge der Operationen bestimmt die Bytecode-Nummern. Stimme Änderungen daran mit der [Laufzeit](../runtime/README.md) ab.

Passe bei geänderter Syntax das Schema an. Bei geänderter Semantik aktualisiere [Vorlage der Modellanleitung](../../ai/prompt.md), Sprachbeispiele und [Binärreferenz](../../../BYTECODE.md), wenn die Codierung betroffen ist. Übergib einen ausführbaren Grenzfall an die [Qualitätssicherung](../qa/README.md).
