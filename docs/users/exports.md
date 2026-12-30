# Daten vor der Weitergabe prüfen

Prüfe die sichtbare Vorschau und verwende bei Beispielen synthetische Daten. Ein Ergebnis kann unveränderte Eingaben oder Felder einer Dienstantwort enthalten.

| Weg | Enthaltene Daten | Vor der Weitergabe |
| --- | --- | --- |
| CLI `run` | `out`, Schrittzahl und ggf. Folgezustand | Abgeleitete und direkt ausgegebene Daten prüfen |
| CLI `run --trace`, Editorprotokoll | Zusätzlich ausgeführte Hauptknoten, bisheriger Zustand und ausgewählte API-Werte | Auch Zwischenwerte prüfen |
| CLI `check`, `disasm`, `decompile` | Struktur, Pfade, Startwerte und je nach Befehl Konstanten und Anweisungen | Keine Geheimnisse im Programm hinterlegen |
| CLI `test`, Editor **Tests** | Bei Fehlern auch Soll, Ist und ggf. Zustandsvergleich, im Editor zusätzlich Testeingaben | Protokolle vor dem Teilen kürzen |
| CLI `patch`, Editor **Programm** | Vollständiger Quelltext samt Tests, Zuständen und ungekürzten Testantworten | Mock-Daten einschließlich ungenutzter Felder prüfen |
| CLI `slice`, Editor **Teilprogramm**, **KI-Prompt kopieren** | Reduzierter Graph mit Startwerten und Tests. Jede benötigte Test-API behält ihre ganze Rohantwort. Der Prompt ergänzt Anweisungen und Signaturen. | Im Editor Tests auf Wunsch abwählen. Die Vorschau zeigt den verbleibenden Graphen. |
| **KI-Anleitung kopieren** | Statische Anleitung aus AI.md | Eigene Ergänzungen prüfen |
| Kopiersymbol im Editor | Text des gewählten Tabs oder aktuelle Ausgaben | Laufzeit enthält auch vollständige Mock-Antworten |
| **Patch · Text** | Ungeprüfter Entwurf im Tab Patch, einschließlich alter und neuer Literale | Auf vertrauliche Werte prüfen |
| **Sitzung** | Programm mit Tests, Eingaben, Laufzeitdaten einschließlich Zustand und Rohantworten | Als private Arbeitskopie behandeln |
| **Bytecode** und CLI `compile` | Konstanten, Namen, API-Pfade und Startwerte. Tests und aktuelle Sitzung entfallen. | Literale und Startwerte prüfen |
| CLI `--state` | Erfolgreich übernommener Folgezustand | Datei lokal halten |
| HTTP | Freigegebene Eingabefelder und ggf. Bearer-Header | Empfänger und Protokollierung prüfen |

Die [Integrationstests](../../test/integration.test.mjs) verfolgen synthetische Marker. Das Testtoken erreicht den Loopback-Dienst, das ungenutzte Antwortfeld fehlt im Trace. Eine ungültige Antwort liefert eine allgemeine Diagnose. Die [Editortests](../../test/editor.test.mjs) vergleichen den kopierten Ausschnitt vor und nach Entfernen der Tests.

Ein Dienst könnte Daten in einem bewusst ausgewählten Antwortfeld zurücksenden. Die Laufzeit erkennt die Bedeutung eines solchen Werts nicht. Auch Dateinamen, Feldnamen und Parsermeldungen können Informationen enthalten.

Die [automatische lokale Sicherung](editor.md#lokal-automatisch-speichern) umfasst bei Aktivierung alle offenen Tabs, auch unvollständige Eingaben, Zustände, Patches und Mock-Daten. Sie bleibt bis zur Löschung im Browserprofil verfügbar.
