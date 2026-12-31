# Sicherheit

[Alle Rollen](../README.md) · [Sicherheitsmeldungen](../../../SECURITY.md) · [Integrationen](../integrations/README.md)

Du prüfst, welche Daten von außen eintreffen, welche Ressourcen sie beanspruchen und welche Zugriffe der Host erlaubt. Nutze für mögliche Schwachstellen den in der Sicherheitsrichtlinie beschriebenen Meldeweg. Halte private Sitzungen, Tokens und Originalantworten aus öffentlichen Berichten heraus.

## Auftrag nach 1.2.0

**[R-06, R-09](../../../ROADMAP.md#arbeitsplan-nach-120) · Freigabegrenzen für Daten und Zugriffe**

Zeichne den Weg von Aufgabe, Prüfblatt, Prompt, Lösung, Mock und Bericht nach. Prüfe mit erfundenen Markierungen, dass private Sollwerte die Generierung und Berichte nicht erreichen. Erlaube im Gast nur die vereinbarten simulierten Zugriffe.

**Übergabe** · Gib Forschung ein bereinigtes Protokoll über erlaubte und beobachtete Zugriffe, Abbruch und Löschung. Stoppe den betroffenen Lauf bei zusätzlichem Zugriff oder offengelegtem Prüfwert. Melde tatsächliche Sicherheitsprobleme vertraulich.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Freigabe eines HTTP-Adapters prüfen

Verfolge im [Host](../../../src/host.mjs) den Weg von `createServices` bis zur Antwortprüfung. Vergleiche die freigegebenen Felder mit dem Inhalt einer Anfrage an einen lokalen Testdienst. Verwende dabei synthetische Daten.

- Ohne `fields` gelangen keine Programmeingaben in Anfrageparameter oder POST-Daten.
- Eine Weiterleitung löst keinen zweiten Aufruf aus. Ein Zeitlimit gilt auch für das Lesen des Antwortinhalts.
- Eine ungültige Antwort liefert eine Diagnose ohne Rohdaten. Der vorherige Zustand bleibt erhalten.

```sh
node --test test/host.test.mjs test/integration.test.mjs
node --test test/codec.test.mjs test/vm.test.mjs
```

Die zweite Prüfung deckt das Einlesen fremder Binärdaten im [Codec](../../../src/codec.mjs) und die Validierung in der VM ab. Prüfe Änderungen an Größenlimits auch auf ihre Wirkung im Browser.

Kläre neue Berechtigungen oder geänderte Vertrauensgrenzen mit [Architektur](../architecture/README.md). Dokumentiere sichere Voreinstellungen und den Umgang mit gespeicherten Werten im [Nutzerleitfaden](../../users/README.md).
