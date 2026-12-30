# Anwendende

[Alle Rollen](../README.md) · [Erste Schritte](../../users/README.md) · [Lokaler Editor](../../../Kern.html)

Du formulierst eine Regel, bestimmst ihre erwarteten Ergebnisse und prüfst, ob das Programm zu deiner Aufgabe passt. Kontrolliere besonders Annahmen über externe Systeme. Das [NAS-Beispiel](../../../examples/sync.kern.json) berechnet zwei Aussagen aus vorgegebenen Werten. Es greift auf kein Gerät zu.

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
