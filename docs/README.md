# Dokumentation

[Projektstart](../README.md) · [Versionsgeschichte](../CHANGELOG.md) · [Unterstützung](../SUPPORT.md)

## Ich will Kern benutzen

Beginne mit dem [ersten Lauf](users/README.md). Der [Editor](users/editor.md) ist für die interaktive Arbeit gedacht. Die [CLI](users/cli.md) liefert JSON für Skripte und Tests. Wenn du eine Regel entwirfst, findest du in der [Sprachbeschreibung](users/language.md) die Typen und Operationen. Die Anleitung für [Dienste und Zustand](users/services.md) behandelt die Grenzen des Hosts. Für Fehler gibt es eine [Diagnosehilfe](users/troubleshooting.md).

## Ich will ein Modell mit Kern arbeiten lassen

Das [KI-Handbuch](ai/README.md) trennt einen Generierungsauftrag von einer Änderung an einem bestehenden Programm. Ein Modell kann den [Prompt](../AI.md) direkt verwenden. Für Werkzeuge stehen [Kontextdaten](ai/context.json), [Schema](../kern.schema.json) und [Referenz](ai/reference.md) bereit.

## Ich will an Kern mitarbeiten

Die [Rollenübersicht](roles/README.md) führt zu konkreten Aufgaben, Prüfungen und Übergaben. Die [Roadmap](../ROADMAP.md) beschreibt den nächsten überprüfbaren Schritt pro Vorhaben. In den [Entscheidungen](decisions/README.md) stehen Gründe und Alternativen. Für eine erste Änderung lies [CONTRIBUTING](../CONTRIBUTING.md). Maintainer finden den [Prüf- und Freigabeablauf](maintainers/README.md) separat.

## Was wird gepflegt?

| Information | Maßgebliche Quelle |
| --- | --- |
| Ausführbares Verhalten | [Laufzeit](../src/kern.mjs) und [Tests der VM](../test/vm.test.mjs) |
| Binärformat | [Spezifikation](../BYTECODE.md) und [Codec](../src/codec.mjs) |
| HTTP und Speicherung | [Host](../src/host.mjs) und [Integrationstests](../test/integration.test.mjs) |
| Anleitungen für Modelle | [Prompt-Vorlage](ai/prompt.md) und [Generator](../tools/docs.mjs) |
| Status und offene Fragen | [Änderungen](../CHANGELOG.md) und [Roadmap](../ROADMAP.md) |
