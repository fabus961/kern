# ADR-006 · Lokale Funktionsmodule

**Entscheidung für den Prototyp** · Der Batch-Planer berechnet Blockzahlen mit `partCount`. Ein anderes Programm könnte dieselbe Funktion auf einen Einzelwert anwenden. Ein Ausschnitt ist an die ursprünglichen Eingaben und Ausgaben gebunden. Kopierte Funktionen können bei späteren Patches auseinanderlaufen. Für diesen Fall testen wir einen expliziten Schritt vor dem Kompilieren.

## Vertrag

`link(program, modules, imports)` erhält bereits eingelesene JSON-Daten. `modules` ordnet einem Namen genau einen Datensatz mit `version` und `fn` zu. Ein Eintrag in `imports` nennt `module`, `version` und `as`. Die Version hat drei dezimale Komponenten ohne führende Nullen. Sie muss exakt übereinstimmen. Eine Versionsangabe garantiert keine Herkunft. Wer externe Inhalte einliest, prüft sie vor der Übergabe.

- Modulname und Alias beginnen mit einem Buchstaben und enthalten bis zu 64 ASCII-Buchstaben, Ziffern oder Unterstriche. Jeder Alias kommt einmal vor. Aus Alias `blocks` und Funktion `partCount` wird `blocks_partCount`. Alle Funktionen werden eingebunden. Kollisionen und zu lange Namen brechen den Vorgang ab.
- Module sind geschlossen. Nur die bereits für `fn` erlaubten lokalen Berechnungen sind zulässig. Gegenseitige Modulimporte sind ausgeschlossen. Die Typprüfung erkennt rekursive Aufrufe innerhalb eines Moduls. Interne Aufrufe von `call`, `map`, `filter` und `fold` erhalten denselben Präfix. Parameter und Literale bleiben unverändert.
- Es gibt keine Auflösung aus Dateipfaden, Paketquellen oder Netzwerk. Das Hauptprogramm behält seine eigenen Rechte und enthält die qualifizierten Aufrufe. Die Prüfung umfasst erst jedes Modul und anschließend das vollständige Programm. Das Ergebnis ist eine neue Kern-1-Quelle für `test`, `previewPatch` und `compile`. Patches wirken nur auf diese Kopie.

[Implementierung](../../src/modules.mjs) und [Batch-Vergleich](../../test/modules.test.mjs) sind ein lokaler Versuch. Ein Paketregister oder ein neues Sprachfeld würde eine eigene Entscheidung erfordern.

## Geprüfte Paketgrenze

Für die [Kommandozeile](../users/cli.md#lokale-module-einbinden) ist `linkBundle(text)` der Einstieg. Dieses Format bindet den geprüften Inhalt an die Freigabe und verlangt Tests. `link` bleibt für bereits geprüfte Daten im Speicher kompatibel. Sind dort Prüfsummen angegeben, werden sie ebenfalls kontrolliert. Beide Wege begrenzen die expandierte Quelle vor der Weitergabe. Das Bytecode- und das Quellformat bleiben unverändert.
