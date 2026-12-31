# Dokumentation

[Alle Rollen](../README.md) · [Projektstart](../../../README.md) · [Anleitungen](../../users/README.md) · [KI-Dokumentation](../../ai/README.md)

Du hältst Beispiele ausführbar und zeigst, wo eine Aussage überprüft werden kann. Ordne jede Änderung zuerst der passenden Quelle zu. Automatisch erzeugte Abschnitte werden beim nächsten Lauf aus ihren Quellen neu geschrieben.

| Was ändert sich? | Wo zuerst prüfen? | Was nachziehen? |
| --- | --- | --- |
| CLI-Option oder Fehlercode | [CLI](../../../cli.mjs) und [Tests](../../../test/cli.test.mjs) | Hilfe, Befehlsbeispiel, Fehlersuche |
| Sprachregel | [Sprachkern](../../../src/kern.mjs) und [Schema](../../../kern.schema.json) | Sprachreferenz, [Vorlage der Modellanleitung](../../ai/prompt.md), Beispiele |
| Darstellung einer Anweisung | [Codec](../../../src/codec.mjs) und [VM-Tests](../../../test/vm.test.mjs) | [Binärformat](../../../BYTECODE.md), betroffene Entscheidungen |
| Beschriftung oder Tastenkürzel | [Editor](../../../web/app.js) | Bedienweg im Handbuch, Hinweise zu Exporten |

## Auftrag nach 1.2.0

**[R-12](../../../ROADMAP.md#arbeitsplan-nach-120) · Öffentliche Aussage mit Beleg**

Führe für jede Aussage zu Zeit, Kosten oder Qualität eine Zeile mit Zielgruppe, Ausgangslösung, Modell, Zähler, Nenner, Grenzen und Quelle. Trenne die beobachtete Wirkung von der nächsten Hypothese. Nenne bei Ausschnitten immer, wer sie ausgewählt hat.

**Übergabe** · Gleiche README, Studienstatus, Roadmap, deutsche und englische Website sowie `llms.txt` ab. Gib den Maintainern die geprüften Links und beide Commit-IDs. Entferne unbelegte Verallgemeinerungen vor Veröffentlichung.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Beispiel für eine Korrektur

Für eine neue Option zum API-Monitor führe den beschriebenen Befehl in einer frischen Arbeitskopie mit Testdaten aus. Vergleiche Ausgabe, neu angelegte Dateien und Verhalten bei erneutem Aufruf. Benenne Voraussetzungen, damit sich der Ablauf wiederholen lässt.

```sh
npm run docs:sync
npm run docs:check
npm run verify
```

Prüfe anschließend die Änderungen an den erzeugten Dateien und lies den betroffenen Abschnitt im Zusammenhang. Eine korrekte Verknüpfung bestätigt nur das Ziel. Lass die fachliche Erwartung durch [QA](../qa/README.md) prüfen und gib offene Fragen zur Automatisierung an [DevOps](../devops/README.md).
