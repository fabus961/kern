# ADR-003 · Dienstrechte und persistenter Zustand beim Host

**Status** — In Kern 1 umgesetzt. [Entscheidungen](README.md) · [Roadmap](../../ROADMAP.md)

## Ausgangsfrage

Eine Regel soll Messwerte verarbeiten und Alarme über mehrere Läufe zählen. Wer legt das Ziel einer Anfrage, die übertragenen Daten und den Speicherort des Zählers fest? Diese Entscheidungen hängen von der jeweiligen Installation ab. Das [Monitorbeispiel](../../examples/monitor.kern.json) soll auch offline mit definierten Antworten prüfbar sein.

## Entscheidung

| Ebene | Zuständigkeit | Worauf bei der Integration zu achten ist |
| --- | --- | --- |
| Programm | Deklariert API-Namen, Antwortpfade und erwartete Typen. Es liest den vorherigen Zustand und berechnet die nächsten Werte. | Der deklarierte Name kann einen realen, vom Host gebundenen Dienst auslösen. |
| VM | Prüft Eingaben, Ausgangszustand und ausgewählte Antwortwerte. Berechnet Ausgaben und Folgezustand. | Alle Folgezustände sehen denselben vorherigen Stand. Ein Zählertausch hängt deshalb nicht von der Reihenfolge der Felder ab. |
| HTTP-Adapter | Legt URL, GET oder POST, Eingabefelder, Tokenquelle und Zeitlimit fest. | GET-Parameter können in Protokollen auftauchen. Die Feldliste gilt für den mitgelieferten Adapter. Eigene Dienstfunktionen erhalten eine Kopie aller Eingaben. |
| Speicheradapter | Übernimmt mit `withState` eine lokale Datei im vertrauenswürdigen Verzeichnis. | Eine Instanz braucht einen eigenen Pfad. Version 1 enthält Werte ohne Zuordnung. [Version 2](../users/services.md#instanz-und-zustand-prüfen) bindet zusätzlich Instanz und Feldtypen. Die explizite Kopie erhält den bisherigen Stand für die Rückkehr. Ein Quelltextvergleich würde auch redaktionelle Änderungen blockieren. |
| Editor | Arbeitet mit Mock-Antworten und einer lokalen Sitzung. | Sitzungsdateien, Kopien von Tests und Trace können Nutzdaten enthalten. |

## Fehlerfolgen beim zweiten Monitorlauf

1. Der Host erwirbt die exklusive Sperre und liest den bisherigen Stand. Ein konkurrierender kooperierender Schreiber erhält `STATE_LOCKED`.
2. Im Dienstbetrieb startet die VM die deklarierten Bindungen parallel. Das geschieht auch dann, wenn ein späterer Zweig ihren Wert nicht braucht. Fehlende Bindungen werden im Voraus geprüft. Ein nachfolgender Fehler im Adapter kann auf bereits laufende Anfragen treffen.
3. Bei erfolgreicher Berechnung schreibt der Host den neuen Stand in die Sperrdatei, synchronisiert sie, vergleicht den alten Stand und benennt die Datei um. Bei einem normalen Fehler vor der Übernahme bleibt die bisherige Datei erhalten, sofern kein fremder Prozess sie verändert hat.
4. Eine externe Buchung kann der Dienst bereits ausgeführt haben, bevor ein anderer Aufruf abbricht. Ein Wiederholungsversuch kann daher eine Doppelbuchung erzeugen. Der Adapter wiederholt keine Anfrage automatisch. Für solche Wirkungen ist ein eigenes fachliches Verfahren zur Erkennung mehrfacher Aufträge erforderlich.

Bei einem Prozessabbruch kann eine Sperrdatei zurückbleiben. Prüfe zuerst, welcher Prozess noch aktiv ist. Bewahre den bisherigen Stand und die Sperrdatei getrennt für die Diagnose auf. Ein automatisches Löschen anhand des Alters kann einen laufenden Schreibvorgang stören.

## Alternativen und Grenzen

Frei definierbare Programmziele vereinfachen kleine Demonstrationen, erschweren aber die Kontrolle über ausgehende Daten. Die Bindung beim Host macht die Freigabe überprüfbar. Sie setzt voraus, dass die Konfiguration aus vertrauenswürdiger Quelle stammt. Eine fremde Dienstdatei kann etwa eine lokale Umgebungsvariable als Tokenquelle benennen.

Nur benötigte Dienste bei der Auswertung zu starten könnte Anfragen sparen. Dann beeinflusst die Zweigauswertung direkt Anzahl, Zeitpunkt und Reihenfolge externer Effekte. Eine solche Änderung braucht eine eigene Kompatibilitätsentscheidung.

Die lokale Datei ist für einen überschaubaren Betrieb gedacht. Für mehrere Hosts, gemeinsam genutzte Dateisysteme oder fremde Programme wären gesonderte Speicher- und Isolationskonzepte nötig. Laufzeitbudgets allein bilden keine Prozessgrenze.

**Nachweis** — [Hostimplementierung](../../src/host.mjs), [Hosttests](../../test/host.test.mjs), [VM-Tests](../../test/vm.test.mjs) und [Integrationstests](../../test/integration.test.mjs). K-07, K-08 und K-15 behandeln die nächsten Entscheidungen.
