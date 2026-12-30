# Integrationen

[Alle Rollen](../README.md) · [Node-Host](../../../src/host.mjs) · [Beispielkonfiguration](../../../examples/monitor.services.json)

Du verbindest typisierte Programme mit HTTP-Diensten und dem lokalen Zustand. Prüfe getrennt, welchen Wert das Programm braucht und welche Daten der Host dafür senden darf. Die [CLI](../../../cli.mjs) verwendet mit `--mock` eine vollständige simulierte Antwort. Mit `--services` bindet sie freigegebene Ziele ein.

## Einen Messdienst anbinden

1. Vergleiche `api.samples.path` im [Monitor](../../../examples/monitor.kern.json) mit der [Antwort](../../../examples/monitor.mock.json). Der Pfad `["data","values"]` muss eine Zahlenliste liefern.
2. Prüfe Ziel, Methode, Zeitlimit und die freigegebenen `fields`. Der mitgelieferte HTTP-Adapter sendet ohne Feldliste keine Programmeingaben. Eigene Dienstfunktionen erhalten eine Kopie aller Eingaben.
3. Verifiziere das Verhalten bei Abbruch und HTTP-Fehler. Ein ausgeführter POST kann bereits externe Folgen haben, selbst wenn der lokale Zustand unverändert bleibt.

```sh
npm run demo
node --test test/host.test.mjs test/integration.test.mjs
```

Die Demo endet nach zwei Läufen mit einem Alarm. Der Integrationstest prüft zusätzlich, dass HTTP 404 die vorhandene Zustandsdatei bytegenau erhält.

Dokumentiere neue Konfigurationsfelder, Freigaben und Fehler im [Nutzerleitfaden](../../users/README.md). Stimme neue Zugriffsarten mit [Sicherheit](../security/README.md) ab und übergib lokale Testdaten an [QA](../qa/README.md).
