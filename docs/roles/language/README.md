# Sprachentwicklung

[Alle Rollen](../README.md) · [KI-Referenz](../../ai/README.md) · [Strukturschema](../../../kern.schema.json)

Du definierst die Bedeutung von Ausdrücken und die Diagnose ungültiger Programme. Vergleiche das JSON-Schema mit `parse`, `analyze` und `signature` im [Sprachkern](../../../src/kern.mjs). Das Schema prüft die Struktur. Ob eine Referenz existiert und welche Typen ein Aufruf verbindet, entscheidet der Sprachkern.

## Beispiel für eine Sprachregel

Prüfe `if` mit einem Zweig, der durch null teilt. Ein gültiger, unbenutzter Zweig wird zur Laufzeit übersprungen. Ein Zweig mit falschem Typ muss bereits bei der statischen Prüfung scheitern, auch wenn ihn die gewählte Eingabe nie erreicht. Ergänze einen Fall, der die Division tatsächlich anfordert und `ZERO` am betroffenen Knoten erwartet.

```sh
node cli.mjs ops
node --test test/runtime.test.mjs test/vm.test.mjs
```

Kontrolliere bei neuen Operationen Signatur, Anzahl der Operanden, zulässige Werte und Fehlerpfade. Die Reihenfolge der Operationen bestimmt die Bytecode-Nummern. Stimme Änderungen daran mit der [Laufzeit](../runtime/README.md) ab.

Passe bei geänderter Syntax das Schema an. Bei geänderter Semantik aktualisiere [Vorlage der Modellanleitung](../../ai/prompt.md), Sprachbeispiele und [Binärreferenz](../../../BYTECODE.md), wenn die Codierung betroffen ist. Übergib einen ausführbaren Grenzfall an die [Qualitätssicherung](../qa/README.md).
