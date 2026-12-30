# Dokumentation

[Alle Rollen](../README.md) · [Projektstart](../../../README.md) · [Anleitungen](../../users/README.md) · [KI-Dokumentation](../../ai/README.md)

Du hältst Beispiele ausführbar und zeigst, wo eine Aussage überprüft werden kann. Ordne jede Änderung zuerst der passenden Quelle zu. Automatisch erzeugte Abschnitte werden beim nächsten Lauf aus ihren Quellen neu geschrieben.

| Was ändert sich? | Wo zuerst prüfen? | Was nachziehen? |
| --- | --- | --- |
| CLI-Option oder Fehlercode | [CLI](../../../cli.mjs) und [Tests](../../../test/cli.test.mjs) | Hilfe, Befehlsbeispiel, Fehlersuche |
| Sprachregel | [Sprachkern](../../../src/kern.mjs) und [Schema](../../../kern.schema.json) | Sprachreferenz, [Vorlage der Modellanleitung](../../ai/prompt.md), Beispiele |
| Darstellung einer Anweisung | [Codec](../../../src/codec.mjs) und [VM-Tests](../../../test/vm.test.mjs) | [Binärformat](../../../BYTECODE.md), betroffene Entscheidungen |
| Beschriftung oder Tastenkürzel | [Editor](../../../web/app.js) | Bedienweg im Handbuch, Hinweise zu Exporten |

## Beispiel für eine Korrektur

Für eine neue Option zum API-Monitor führe den beschriebenen Befehl in einer frischen Arbeitskopie mit Testdaten aus. Vergleiche Ausgabe, neu angelegte Dateien und Verhalten bei erneutem Aufruf. Benenne Voraussetzungen, damit sich der Ablauf wiederholen lässt.

```sh
npm run docs:sync
npm run docs:check
npm run verify
```

Prüfe anschließend die Änderungen an den erzeugten Dateien und lies den betroffenen Abschnitt im Zusammenhang. Eine korrekte Verknüpfung bestätigt nur das Ziel. Lass die fachliche Erwartung durch [QA](../qa/README.md) prüfen und gib offene Fragen zur Automatisierung an [DevOps](../devops/README.md).
