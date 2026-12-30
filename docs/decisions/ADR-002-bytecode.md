# ADR-002 · Quellprogramm, Register und Binärformat

**Status** — In Kern 1 umgesetzt. [Entscheidungen](README.md) · [Roadmap](../../ROADMAP.md)

## Ausgangsfrage

Welche Teile eines Programms brauchen Autorinnen, Modelle und die Ausführung jeweils? Tests und sprechende IDs erleichtern die fachliche Prüfung. Eine VM kann Registeradressen direkt verwenden. Das Projekt behält eine lesbare Quelle und trennt davon ein abgeleitetes Laufzeitformat.

## Entscheidung

Die [Laufzeit](../../src/kern.mjs) prüft den Graphen und übersetzt Referenzen in Register und Konstanten. `run` führt diese Übersetzung im Speicher aus. `compile` erzeugt die Binärdatei. `load` prüft die Datei und bereitet eine wiederverwendbare Instanz vor. Browser und Node teilen sich den Kern dieser Ausführung.

| Bestandteil | Quelle | Binärdatei | Laufzeit oder Host |
| --- | --- | --- | --- |
| Bezeichner und Anweisungen | Namen und Referenzen | IDs, Opcodes und Adressen | Pro Aufruf berechnete Register |
| Zustand | Typ, Initialwert und nächste Berechnung | Deklaration mit Startwert und Adresse | Aktueller Wert je Instanz |
| API | Name, erwarteter Typ und Antwortpfad | Dieselbe Deklaration | Antwort oder Mock, Dienstbindung und Rechte |
| Tests | Optional eingebettet | Entfallen | Separat auf dem Quellprogramm ausführbar |

Die CLI prüft vor dem Kompilieren vorhandene Tests. Bei der Bibliotheksfunktion `compile` muss der Aufrufer die Testausführung selbst anstoßen. Die Rückübersetzung einer Binärdatei rekonstruiert das ausführbare Programm. Bewahre die Quelle mit Tests für spätere Änderungen auf.

## Prüfung und Kompatibilität

Der [Codec](../../src/codec.mjs) validiert Hülle, Länge, Datentypen und Grenzen. Der Loader prüft Adressen und rekonstruiert den Graphen für dieselbe semantische Prüfung wie bei Quellprogrammen. Eine erneute Übersetzung muss zur geladenen Anweisungsstruktur passen. Die Prüfung sagt nichts über die Herkunft der Datei aus. Vertrauenswürdige Dienstkonfigurationen bleiben beim Host.

Kern hat mehrere Versionsachsen. `kern: 1` bezeichnet die Sprache. Das fünfte Byte `01` bezeichnet das [Binärformat](../../BYTECODE.md). `kernState` und `kernSession` betreffen gespeicherte Daten. Die Versionsnummer des Pakets beschreibt eine gelieferte Implementierung.

Die Reihenfolge der Opcodes ist Teil des Formats. Eine Umnummerierung kann ein altes Programm unbemerkt verändern. Die [festen Referenzvektoren](../../test/compatibility.test.mjs) prüfen dies in K-02. Änderungen mit anderer Bedeutung brauchen eine dokumentierte Versionsentscheidung. Alte Beispieldateien während eines Tests mit dem aktuellen Compiler neu zu erzeugen würde genau diese Fehler verdecken.

## Alternativen und Preis

- Ausschließlich JSON vermeidet eine zweite Kodierung. Jede ausführende Implementierung müsste dann die Quellstruktur bearbeiten.
- Ein vorhandenes Ziel wie WebAssembly bietet eine breitere Infrastruktur. Typen, Fehlerpfade, Dienstbindung und Zustandsübergänge brauchen trotzdem eine Abbildung und gemeinsame Tests.
- Die eigene VM gibt Kontrolle über nach Bedarf berechnete Zweige, Diagnose und Budgets. Sie verursacht dauerhaften Aufwand für Kompatibilität, Loader und Tests. Das Laden enthält erhebliche Prüfung. R-03 soll zeigen, wann Wiederverwendung einen messbaren Vorteil hat.

## Nachweis

~~~sh
node --test test/compatibility.test.mjs test/codec.test.mjs test/vm.test.mjs test/integration.test.mjs
~~~

Die Größen in der [Formatspezifikation](../../BYTECODE.md) vergleichen ausführbare Daten ohne eingebettete Tests. Der Modellkontext ist eine eigene Messgröße. Die Binärdatei ist für die Ausführung vorgesehen.
