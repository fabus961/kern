# DevOps

[Alle Rollen](../README.md) · [Skripte](../../../package.json) · [Build](../../../tools/build.mjs) · [Prüfablauf](../../../tools/verify.mjs)

Du hältst die lokal erzeugte Offline-Datei und die Prüfungen im Projekt reproduzierbar. Starte aus dem Projektstamm mit einer von `engines.node` unterstützten Node.js-Version. Unterscheide zwischen einer Kontrolle des vorhandenen Stands und einer bewussten Aktualisierung.

## Einen Beitrag prüfen

```sh
node --version
npm run docs:check
npm run verify
```

Prüfe zuerst den eingereichten Stand. Wenn die erzeugten Dateien veraltet sind, lässt sich so erkennen, welche Quelle und welcher Build auseinanderlaufen.

## Erzeugte Dateien aktualisieren

Nach einer beabsichtigten Quellenänderung erzeugen `npm run build` und `npm run docs:sync` über dasselbe [Skript](../../../tools/docs.mjs) die generierten Dokumente und die Offline-Datei. Einer der beiden Befehle genügt.

```sh
npm run docs:sync
npm run verify
git status --short
```

Prüfe die Änderungen vor der Übergabe. Ein zweiter identischer Erzeugungslauf sollte den Inhalt unverändert lassen. Das [Demo-Skript](../../../tools/demo.mjs) nutzt eine lokale Netzwerkverbindung und ein temporäres Verzeichnis. Melde fehlende Voraussetzungen getrennt von fachlichen Testfehlern.

Halte bei geänderten Versionen, Kommandos oder Ausgabedateien [Beitragshinweise](../../../CONTRIBUTING.md) und [Dokumentation](../documentation/README.md) aktuell. Übermittle den [Maintainern](../maintainers/README.md) die geprüfte Umgebung und verbleibende Abweichungen.
