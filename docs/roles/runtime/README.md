# Laufzeit

[Alle Rollen](../README.md) · [KERN 01](../../../BYTECODE.md) · [Sprachentwicklung](../language/README.md)

Du betreust die Übersetzung in Register, die Prüfung geladener Binärdaten und die Ausführung. In [kern.mjs](../../../src/kern.mjs) führen `lower`, `verifyImage` und `machine` durch diese Schritte. Der [Codec](../../../src/codec.mjs) verarbeitet die Binärdarstellung. Definiere bei Änderungen auch die erwartete Wirkung auf Auswertungsreihenfolge und Ressourcenverbrauch.

## Auftrag nach 1.2.0

**[R-05, R-11](../../../ROADMAP.md#arbeitsplan-nach-120) · Laufzeitvergleich am selben Auftrag**

Prüfe Ausgaben und Folgezustände des Grenzfalls über Quelle und geladenes Programm. Miss dann für den beobachteten Ablauf Kaltstart, Laden, wiederholte Ausführung und Hostzeit getrennt. Nutze dieselbe Hardware und Eingabefolge für die bestehende Lösung.

**Übergabe** · Gib Produkt Mediane, Streuung, Wiederholungszahl und Einrichtungskosten. Melde Abweichungen vor jedem Leistungsvergleich an QA. Übertrage die bisherigen sechs bis sieben Läufe aus R-03 nicht pauschal auf den neuen Ablauf.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Beispiel für eine Optimierung

Ein Knoten wird von zwei Ausgaben gelesen. Vergleiche vor und nach der Änderung die Ausgaben, die Anzahl der Schritte und das Protokoll. Ein gemeinsam genutzter Knoten soll pro Aufruf nur einmal berechnet werden. Eine zweite Ausführung mit anderen Eingaben muss frische Werte liefern.

```sh
node --test test/runtime.test.mjs test/vm.test.mjs test/codec.test.mjs
node --test test/integration.test.mjs
```

Die [Integrationstests](../../../test/integration.test.mjs) prüfen unter anderem, dass Dekompilieren und erneutes Kompilieren beim Monitor dieselben Bytes ergeben. Ergänze bei einer neuen Darstellung ein festes Binärbeispiel und einen fehlerhaften Eingabefall. Vergleiche auch den Folgezustand von Quelle und Bytecode.

Bei neuen Opcodes oder geänderten Grenzen aktualisiere die Formatbeschreibung und kläre die Kompatibilität mit [Architektur](../architecture/README.md). Nach Änderungen an Kern oder Codec benötigt der [Editor](../frontend/README.md) einen neuen Build.
