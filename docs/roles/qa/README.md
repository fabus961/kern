# Qualitätssicherung

[Alle Rollen](../README.md) · [Eigenschaftstests](../../../test/properties.test.mjs) · [VM-Tests](../../../test/vm.test.mjs)

Du machst beobachtetes Verhalten reproduzierbar. Isoliere den Fehler auf ein kleines Programm, die minimal erforderlichen Eingaben und eine unabhängig bestimmte Erwartung. Bei externen Daten gehören der vorherige Zustand und eine anonymisierte Antwort dazu.

## Beispiel für einen Regressionstest

Beim [Upload-Planer](../../../examples/upload.kern.json) beginnt die Aufteilung erst oberhalb von 50 MB. Prüfe, dass 50 MB direkt übertragen würden und 51 MB sechs Teile ergeben. Verändere in einer Arbeitskopie den Vergleich `gt` zu `ge`. Der Test für 50 MB muss diese Änderung erkennen. Das Beispiel berechnet nur den Plan.

```sh
node cli.mjs test examples/upload.kern.json
node --test test/properties.test.mjs test/vm.test.mjs
npm run verify
```

Prüfe, dass tatsächlich Fälle ausgeführt wurden. Ein Testlauf ohne Fälle kann ebenfalls erfolgreich enden. Bei CLI-Fehlern vergleiche zusätzlich Exitcode und Ausgabekanal. Bei einer UI-Änderung ergänze einen Test im Browser, da die Editortests kein Layout prüfen.

Gib eine fachlich unklare Erwartung an [Produkt](../product/README.md) und Abweichungen zwischen Quelle und Binärprogramm an die [Laufzeit](../runtime/README.md). Ändert sich das beabsichtigte Verhalten, aktualisiere Testdaten und zugehörige [Anleitung](../../users/README.md) zusammen.
