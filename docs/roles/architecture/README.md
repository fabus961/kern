# Architektur

[Alle Rollen](../README.md) · [Entscheidungen](../../decisions/README.md) · [Binärformat](../../../BYTECODE.md)

Du klärst, wo eine Funktion hingehört und welche Verträge sie berührt. Der [Sprachkern](../../../src/kern.mjs) prüft Programme und führt Anweisungen aus. Der [Codec](../../../src/codec.mjs) serialisiert Werte. Der [Node-Host](../../../src/host.mjs) verwaltet HTTP und Dateien. Der [Browser-Build](../../../tools/build.mjs) bindet Kern und Codec ein.

## Auftrag nach 1.2.0

**[R-07](../../../ROADMAP.md#arbeitsplan-nach-120) · Vergleich dreier Lösungswege**

Beschreibe für dieselben zwei Abläufe den heutigen Code mit Tests, eine parametrisierte Konfiguration und den Kern-Graphen. Benenne pro Lösung, wer die Quelle pflegt, wie eine Änderung überprüft wird und wie das Team zurückwechselt.

**Übergabe** · Übergib Produkt eine Entscheidungstabelle mit fachlicher Abdeckung, Wartungsaufwand und Rückweg. Nutze die einfachere Lösung als Maßstab, sobald sie alle geforderten Fälle abdeckt. Vermeide zwei dauerhaft manuell gepflegte Quellen.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Beispielentscheidung für eine neue Datenquelle

Eine Anwendung braucht Messwerte aus einem weiteren Dienst. Prüfe zuerst, ob eine vorhandene `api`-Deklaration mit Typ und Pfad ausreicht. Lege fest, welche Daten das Programm sieht, wer das Ziel freigibt und welche Fehler bis zur Oberfläche gelangen. Vergleiche den Vorschlag mit [ADR-003](../../decisions/ADR-003-host.md). Halte Alternativen, Kompatibilität und Folgen für Offline-Betrieb und Tests im Entscheidungsprotokoll fest.

**Abnahme.** Dasselbe Programm läuft mit einer simulierten Antwort im Editor und einem freigegebenen Dienst in Node. Bei gleichen Daten und gleichem Ausgangszustand stimmen Ausgaben und Folgezustand überein. Das Binärprogramm enthält keine Dienstkonfiguration.

```sh
node --test test/vm.test.mjs test/integration.test.mjs
npm run demo
```

Kläre neue Berechtigungen mit [Sicherheit](../security/README.md) und [Integrationen](../integrations/README.md). Ändern sich die Darstellung oder die Interpretation von Anweisungen, aktualisiere gemeinsam mit der [Laufzeit](../runtime/README.md) die Formatspezifikation und beschreibe den Umgang mit vorhandenen Dateien.
