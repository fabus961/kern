# Anwendende

[Alle Rollen](../README.md) · [Erste Schritte](../../users/README.md) · [Lokaler Editor](../../../Kern.html)

Du formulierst eine Regel, bestimmst ihre erwarteten Ergebnisse und prüfst, ob das Programm zu deiner Aufgabe passt. Kontrolliere besonders Annahmen über externe Systeme. Das [NAS-Beispiel](../../../examples/sync.kern.json) berechnet zwei Aussagen aus vorgegebenen Werten. Es greift auf kein Gerät zu.

## Auftrag nach 1.2.0

**[R-04, R-08](../../../ROADMAP.md#arbeitsplan-nach-120) · Begründete Freigabe oder Ablehnung**

Beschreibe der Produktrolle den bisherigen Ablauf einschließlich eines Falls, der ohne neues Werkzeug gut lief. Prüfe im Versuch nur die bereitgestellten künstlichen Änderungen. Entscheide selbst, ob du die Änderung übernehmen würdest, und nenne die entscheidende Beobachtung.

**Übergabe** · Gib Design je Fall Entscheidung, Begründung und fehlende Information. Markiere eine unklare Regel oder Hilfe. Öffne keine Musterlösung und verwende keine echten Programme.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Beispiel für eine eigene Prüfung

Wähle im Editor **NAS-Sync**. Ändere im Datenfluss die Eingaben und prüfe beide Ausgaben. Für alle drei Fälle bleiben `jobStarted` und `nasOnline` wahr.

| Internet | PC | Browser | `canContinue` | `canView` |
| --- | --- | --- | --- | --- |
| an | aus | geschlossen | wahr | falsch |
| an | an | offen | wahr | wahr |
| aus | an | offen | falsch | wahr |

Im Terminal kannst du den ersten Fall mit der [Eingabedatei](../../../examples/sync.input.json) nachstellen.

```sh
node cli.mjs run examples/sync.kern.json examples/sync.input.json --trace
```

Vergleiche `out` mit der Tabelle. Das Protokoll zeigt die tatsächlich berechneten Knoten. Ändert sich deine fachliche Regel, ergänze zuerst ein Beispiel mit dem neuen Sollwert.

Bei Abweichungen gib der [Community](../community/README.md) die verwendete Version, bereinigte Eingaben und das erwartete Ergebnis. Wenn eine Annahme aus der Anleitung unklar ist, nenne der [Dokumentation](../documentation/README.md) den Schritt und deinen konkreten Testfall.
