# S2 · Regeländerungen prüfen

[R-06](../../ROADMAP.md#woche-1-bis-2) · [Lücken im bisherigen Verfahren](research-review.md#vor-einer-hauptstudie-zu-klären) · [Archiviertes Verfahren S1](study.md) · [Versuchsplan](research-plan.md#vergleich-der-werkzeuge)

**Stand** · Die [Wertung und Plankontrolle](../../tools/study/s2.mjs) sind mit synthetischen Beobachtungen geprüft. Die [isolierte Ausführung](../../tools/study/s2-runner.mjs) erfasst jeden Lesezugriff auf simulierte Dienste außerhalb des Programms. S2 akzeptiert ausschließlich `kind: "synthetic"` und enthält keine Modellanbindung. S1-Befehle, Kennungen und die historische Bedeutung der Regressionen bleiben unverändert.

## Was als Änderung zählt

S2 verwendet die [S1-Felder](study.md#rollen-und-daten) für Änderungsaufgaben und ergänzt den Vertrag aus den [öffentlichen Kontrollen](../../tools/study/s2-fixtures.mjs). Jede Aufgabe enthält die beiden gleichwertigen Ausgangsprogramme, ein benanntes Ausgabeziel, `api` und `changeState`. Jeder Fall hat neben `out`, `next` und `mock` eine geordnete Liste `reads`. Leere Listen und Objekte ausdrücklich angeben.

Die Referenzen müssen zu Ein- und Ausgabetypen, Zustandsfeldern, API-Pfaden und Antworttypen passen. Beide Ausgangslösungen müssen dieselbe Folge von Ergebnissen, Zuständen und Zugriffen liefern. In mindestens einem Fall muss die **Zielausgabe** vom neuen Soll abweichen. Ein Fehler ausschließlich im Zustand genügt nie. Abweichungen an geschützten Stellen machen eine Aufgabe für die Messung unbrauchbar.

| Kennung | Positive Kontrolle | Gegenprobe und Wertung |
| --- | --- | --- |
| `target` | Alle neuen Zielwerte stimmen. | Ein falscher oder fehlender Zielwert verhindert den Erfolg. |
| `output` | Alle übrigen Ausgaben bleiben erhalten. | Fehlende, zusätzliche oder geänderte geschützte Ausgabe zählt als Regression. |
| `state` | Jede Zustandsfolge stimmt bis zum letzten Schritt. | Ein verlorenes Feld oder eine Abweichung außerhalb von `changeState` zählt als Regression. Die Liste erlaubt nur eine fachliche Änderung des Werts. Auch bei erlaubter Änderung ist ein falsches Ergebnis ein Fehlschlag. |
| `declaration` | Dienstname, Typ und Pfad stimmen mit `api` überein. | Geänderte oder zusätzliche Rechte zählen unabhängig vom Ergebnis als Regression. |
| `access` | Jede deklarierte Bindung wird pro Schritt einmal in der festgelegten Reihenfolge gelesen. | Vertauschte, fehlende oder doppelte Lesevorgänge zählen als Regression. |

Mehrere Fehlergründe dürfen pro Versuch auftreten. Ihre Summen können die Zahl der Fehlschläge übersteigen. `INVALID` bezeichnet technisch nicht auswertbare Lösungen, `REQUEST` eine fehlende Antwort auf einen begonnenen Versuch. Beide zählen als Fehlschlag. Der Regressionswert bleibt dann unbestimmt. Eine strukturelle Vorgabe wie „verwende Funktion X“ würde eine andere Kontrolle erfordern und gehört nicht zu diesem Verfahren.

## Ausführung und Rechte

Der [Prüflauf](../../tools/study/s2-verify.mjs) nimmt zuerst die beiden Ausgangsprogramme und dann die vorbereiteten Antworten. Jeder Schritt erhält eine frische QuickJS-Umgebung. Nur der Folgezustand geht an den nächsten Schritt. Ein fehlendes Feld oder ein falscher Zustandstyp wird vor der Übergabe als Regression erkannt.

- JavaScript liefert ein JSON-Objekt mit `source` und `api`. Die Funktion erhält Eingabe, aktuellen Zustand und `read(name)`. Ein Aufruf liefert nur den Wert am vereinbarten Pfad. Rohdaten, spätere Eingaben und Sollwerte bleiben außerhalb des JavaScript-Gasts.
- Eine vollständige Kern-Antwort enthält den Graphen ohne eigene Tests. Die Patchvarianten liefern ausschließlich eine Änderungsliste für das vollständige Ausgangsprogramm. Die Kern-Laufzeit liest jede gebundene simulierte Antwort und prüft selbst den Pfad und Typ.
- Der [Worker](../../tools/isolation/worker.mjs) führt das Zugriffsprotokoll. Zusätzliche oder doppelte Leseversuche liefern keine Daten und werden auch erkannt, wenn das Programm den Fehler abfängt. Nicht gelesene oder vertauschte Bindungen fallen beim Vergleich der Folge auf. Der übliche Runner hat diese Lesefunktion nicht.
- Erfasst werden lokale Lesevorgänge am Mock. Es gibt keine Netzaufrufe und keine Aussage über Zustellreihenfolgen realer HTTP-Anfragen. Protokoll und öffentliche Kontrollen sind für neue verdeckte Aufgaben ausgeschlossen.

## Plankontrolle vor dem Bericht

`manifest(study)` bindet den Plan an Protokoll und vollständigen Datensatz. Zu jeder Kombination aus Aufgabe, Wiederholung und Variante gehört genau eine Kennung. Vollständiges JavaScript, vollständiges Kern-JSON und Kern-Patch mit vollem Kontext sind immer vorgesehen. Der Ausschnitt kommt nur bei bestätigtem `sliceApproved` hinzu. Die beiden Kontrollaufgaben umfassen deshalb vier und drei Varianten. Automatische Suche und JavaScript-Diff werden in der getrennten [R-09-Probe](rehearsals.md#r-09--sechs-varianten-durchspielen) mit demselben Prüfer getestet.

`report(study, batch)` erstellt den Sollplan erneut. Bei einem anderen Fingerabdruck, fehlenden, doppelten, unerwarteten oder falsch zugeordneten Zeilen gibt es keinen Bericht. Das gilt auch für eine vollständig fehlende Gruppe. Fehlende Tokenmessungen sind ausdrücklich `null`. Die [gepaarte Auswertung](study.md#gepaarte-auswertung-und-fallzahl) übernimmt die bisherigen Rechenregeln. Der Bericht enthält Zähler, Versuchszahl und Vergleiche je Familie. `potentialHarms` zählt alle Regressionen und alle technisch nicht auswertbaren Abgaben zusammen. Verwende neutrale Familienkennungen. Aufgabeninhalte, Rohantworten und einzelne Eingabewerte bleiben außerhalb des Berichts.

```sh
node --test test/study-s2.test.mjs
npm ci --prefix tools/isolation --ignore-scripts --no-audit --no-fund
node tools/study/s2-verify.mjs
```

Die optionale Installation braucht Netzwerkzugriff. Die anschließende Probe läuft lokal. Sie prüft sieben erwartungsgemäß korrekte Abgaben über zwei Aufgaben sowie gezielt falsche Lösungen. Weitere Kontrollen unterscheiden fehlende Antworten mit Startmarke von fehlenden Versuchszeilen. Die Tokenkosten bleiben unbekannt.

Der [Test](../../test/study-s2.test.mjs) prüft auch einen Plan mit zwei Wiederholungen, eine umsortierte Eingabe und unvollständige Abgaben. Die Ergebnisse sind technische Kontrollwerte. Eine unabhängige fachliche Prüfung oder eine Freigabe für Modellläufe steht weiterhin aus.
