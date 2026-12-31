# Maintainer

[Alle Rollen](../README.md) · [Projektorganisation](../../../GOVERNANCE.md) · [Beiträge](../../../CONTRIBUTING.md)

Du beurteilst, ob ein Beitrag zum vereinbarten Verhalten passt und welche Folgen er für bestehende Programme hat. Halte im Review fest, welche Schnittstellen sich ändern, wie du geprüft hast und welche Fragen offenbleiben. Die [Roadmap](../../../ROADMAP.md) hilft bei der Einordnung des Umfangs. Prüfe bei neuen Dateien auch Herkunft und Vereinbarkeit mit der [MIT-Lizenz](../../../LICENSE).

## Auftrag nach 1.2.0

**[R-12, R-13](../../../ROADMAP.md#arbeitsplan-nach-120) · Beschluss mit Gegenargument und Prüfanlass**

Prüfe zuerst fehlende oder widersprechende Nachweise. Halte pro Zielgruppe fest, welche günstigere Lösung verglichen wurde, wer unabhängig geprüft hat und welcher Befund die Empfehlung ändern würde. Dokumentiere auch einen Abbruch.

**Übergabe** · Lege der Projektverantwortung den Beschluss mit Aufwand, Risiken und offenen Fragen vor. Führe für eine Hauptstudie eine eigene Budget- und Datenentscheidung herbei. Trenne diese Entscheidung von Codefreigabe und Veröffentlichung.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Beispiel für ein Review

Ein Beitrag soll die Meldung bei einem veralteten Patch verständlicher machen. Prüfe in [patch](../../../src/kern.mjs) und der [CLI](../../../cli.mjs), ob die Änderung nur den Text betrifft. Für automatisierte Aufrufer zählen auch Fehlercode, Pfad, Ausgabekanal und Exitcode.

1. Vergleiche einen gültigen Patch mit einem Patch, dessen `was`-Eintrag vom aktuellen Knoten abweicht.
2. Prüfe, dass der zweite Fall `STALE` meldet und kein geändertes Programm auf stdout erscheint.
3. Führe die gezielten Prüfungen und anschließend die Gesamtprüfung aus.

```sh
node --test test/cli.test.mjs test/properties.test.mjs
npm run verify
```

Ändern sich maschinenlesbare Fehler, dokumentiere betroffene Aufrufer und Umstellung mit [Architektur](../architecture/README.md). Bei neuer Bedienung oder geänderten Beispielen gehört die [Dokumentation](../documentation/README.md) zum Review. Prüfe bei Änderungen an eingebetteten Quellen auch die neu erzeugte Offline-Datei.
