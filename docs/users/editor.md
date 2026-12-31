# Mit dem lokalen Editor arbeiten

[Handbuch](README.md) · [Sprachreferenz](language.md) · [Fehlersuche](troubleshooting.md)

Verwende den [Editor der Website](https://kern-graph.fabus961.chatgpt.site/editor) oder öffne die heruntergeladene [Kern.html](../../Kern.html) in einem aktuellen Browser. In beiden Fällen läuft dein Programm lokal. Die heruntergeladene Datei arbeitet vollständig offline. API-Antworten stammen aus lokalen Testdaten, die du selbst ändern kannst. Für echte HTTP-Anfragen verwendest du die [CLI](cli.md).

## Vom Playground in den Editor

Gib im [Playground](https://kern-graph.fabus961.chatgpt.site/#playground) 51 MB ein und wähle **Im Editor weiterarbeiten**. Das Programm startet mit deiner Eingabe. Beim API-Monitor gehören die simulierten Antworten und der Anfangszustand dazu. Auch die [Operationsreferenz](https://kern-graph.fabus961.chatgpt.site/operationen/#gt) übernimmt eigene Werte. Im Patchbeispiel kannst du beide Vorschläge im Editor prüfen. Übernehmen ist erst nach der Prüfung mit einem weiteren Klick möglich.

**Zum Beispiel** oder **Escape** bringt dich zum Ausgangspunkt zurück. Solange die Seite offen ist, führen dieselben Eingaben zum selben Entwurf. Neue Werte öffnen einen weiteren Tab. Änderungen im Editor bleiben dort. Sichere sie vor einem Seitenwechsel.

Nur der eingebettete Editor erhält deine Eingaben direkt im Browser. Öffnest du einen [Beispiellink](https://kern-graph.fabus961.chatgpt.site/editor?example=upload) in einem eigenen Fenster, lädt er die mitgelieferten Werte. Links können ein Beispiel, eine Operation, eine Patchvariante und die Sprache auswählen.

## Eine Regel untersuchen

Wähle oben **NAS-Sync**. Der Auftrag wurde im Modell gestartet, die NAS ist online und hat Internetzugang. PC und Browser sind aus. Deshalb ist `canContinue` wahr und `canView` falsch.

1. Klicke im **Datenfluss** auf `pcOn` und dann auf `browserOpen`. Die Schalter ändern den jeweiligen Eingabewert sofort. Jetzt sind beide Ausgaben wahr.
2. Schalte `internet` aus. Nur `canContinue` wird falsch. Die lokale Ansicht bleibt in diesem Beispiel erreichbar.
3. Klicke auf den Knoten `canContinue`, um seine Definition im Programm zu finden. Unter **Protokoll** siehst du die Reihenfolge der ausgeführten Hauptknoten, ihre Argumente und Ergebnisse. Übersprungene Knoten stehen am Ende.
4. Öffne **Tests** und klicke bei einem Fall auf **Laden**. Damit wechselst du zu den Eingaben und Laufzeitdaten dieses Falls.

Bei einer normalen Eingabe schaltet ein Klick einen booleschen Wert um oder öffnet ein Feld für einen JSON-Wert. Gib eine Zahl als `51`, einen Text als `"Berlin"` und eine Liste als `[2,4,8]` ein. Ein Klick auf eine Zustands- oder API-Quelle öffnet **Laufzeit**. Bei mehr als 150 Eingaben, Quellen und Hauptknoten zusammen öffnet **In der Liste suchen** die Textansicht. Suche nach ID oder Operation über alle Seiten. Jede Seite enthält höchstens 50 Elemente. **Teilprogramm** bezieht sich auf die gewählte Ausgabe des ganzen Programms.

## Einen Entwurf ausführen

| Bereich | Was du dort bearbeitest |
| --- | --- |
| **Programm** | Den vollständigen Quelltext mit Typen, Knoten, Ausgaben und Tests |
| **Eingaben** | Nur das Objekt mit den aktuellen Werten der in `in` deklarierten Felder |
| **Laufzeit** | Ein Objekt mit optionalem `state` und `mock` für den aktuellen Lauf |
| **Patch** | Eine Liste gezielter Änderungen an vorhandenen Knoten |

**Neues Programm** startet mit einer Verdopplung von `x` und einem Testfall. Ersetze bei Bedarf den gesamten Quelltext. Unter **Eingaben → Testwerte laden** übernimmt der Editor den ersten Testfall einschließlich seiner Laufzeitdaten. Bei Programmen ohne Tests trägst du die Werte selbst ein.

Bei Programmfehlern zeigt der Editor nach Möglichkeit [Zeile und Spalte](troubleshooting.md#quellpositionen) an. Beim Tippen bleibt das Ergebnis des letzten Laufs sichtbar. Drücke **Ausführen**, unter Windows und Linux **Strg+Enter** oder auf dem Mac **⌘+Enter**. Dabei werden auch die eingebetteten Tests ausgewertet. Das Kopiersymbol beim Textbereich kopiert den aktiven Tab. Das Symbol bei **Ausgaben** kopiert nur die Ergebnisfelder.

## Vorschau und gespeicherter Zustand

Wähle **API-Monitor**. Die Beispielantwort enthält `[180,240,300]`, die Eingabe `thresholdMs` steht auf `200`. Die Statuszeile bei den Ausgaben zeigt, ob der nächste Zustand nur berechnet oder bereits übernommen wurde.

| Aktion | Anzeige | Zustand unter **Laufzeit** |
| --- | --- | --- |
| Beispiel wählen | Vorschau für Lauf 1 mit Alarm | `runs = 0`, `alerts = 0` |
| **Ausführen** | Übernommen | `runs = 1`, `alerts = 1` |
| Im Graphen `thresholdMs` auf `250` ändern | Vorschau für Lauf 2 ohne Alarm | `runs = 1`, `alerts = 1` |
| **Ausführen** | Übernommen | `runs = 2`, `alerts = 1` |
| **Laufzeit → Startwerte** | Vorschau ab dem Anfang | `runs = 0`, `alerts = 0` |

**Ausführen** übernimmt den Folgezustand nur nach erfolgreicher Berechnung und ohne fehlgeschlagene Tests. Ein Programm ohne Tests kann ebenfalls Zustand übernehmen. **Startwerte** lädt die deklarierten Startwerte und, falls vorhanden, die simulierte Antwort des ersten Tests. Die aktuellen Eingaben bleiben erhalten. Zum Zurücksetzen auch der Eingaben wähle **Eingaben → Testwerte laden**.

Mit diesem vollständigen Inhalt für **Laufzeit** kannst du den Fall ohne Messwerte ab dem zweiten Lauf simulieren.

```json
{
  "state": {"runs": 1, "alerts": 1},
  "mock": {"samples": {"data": {"values": []}}}
}
```

Nach **Ausführen** siehst du `sampleCount = 0`, `averageMs = 0` und `alert = false`. Der Zustand zählt jetzt zwei Läufe und einen Alarm.

## Einzelne Knoten mit einer KI ändern

1. Wähle **Upload-Planer** und klicke bei den Ausgaben auf **Teilprogramm**. Wähle `mode`. Der Dialog zeigt die dafür nötigen Knoten, Eingaben und Tests.
2. Über **KI-Prompt kopieren** erhältst du eine Aufgabenbeschreibung mit dem Ausschnitt. Ergänze deine konkrete Änderung in einem Sprachmodell deiner Wahl. Der Editor enthält kein Sprachmodell. **JSON kopieren** und **Speichern** liefern nur den Ausschnitt.
3. Prüfe die zurückgegebene Änderungsliste und füge sie unter **Patch** des vollständigen Programms ein. Der vorab geladene Beispielpatch dreht den Vergleich um und behält die Regel bei.
4. Klicke **Patch prüfen**. Vergleiche die aufgeführten Ausgaben, Funktionen und Folgezustände des vollständigen Programms. Fehlen Tests, warnt der Editor. Bestätige mit **Patch anwenden**. Stimmen die alten Werte mit `was` überein und bestehen die Prüfungen, erscheint die neue Fassung unter **Programm**. Bei einem Fehler bleibt das Original erhalten.

Die Vorschau enthält standardmäßig auch vollständige Rohantworten benötigter Test-APIs. Wähle **Tests und deren Rohantworten weglassen**, um sie aus Kopie, KI-Prompt und Download des Teilprogramms zu entfernen. Das Original behält die Tests. Prüfe vor dem Weitergeben [alle Exportwege](exports.md).

Teste anschließend bewusst einen Fehler am frisch geladenen Upload-Planer. Dieser Patch würde auch genau 50 MB aufteilen.

```json
[{"id":"chunked","was":["gt","$sizeMB",50],"set":["ge","$sizeMB",50]}]
```

Der dritte Test verhindert die Übernahme. Falls du vorher den Beispielpatch angewandt hast, stimmt der Ausgangsknoten bereits nicht mehr. Dann greift zuerst die Prüfung `STALE`.

Probiere auch den [Patch mit verschobener Grenze](https://kern-graph.fabus961.chatgpt.site/editor?example=upload&patch=shift). Er setzt die Grenze auf 50,5 MB. Bei 50 und 51 MB wäre der Unterschied unsichtbar. Der vierte Test prüft 50,25 MB und erwartet sechs Teile. Die Änderung würde die Datei in einem Teil lassen und wird abgewiesen. Bei mehreren offenen Entwürfen prüfe vor der Übernahme den Ausdruck unter `set` im aktiven Tab. Die [unabhängige Grenztabelle](../../test/upload.test.mjs) bleibt getrennt vom Programm.

Für ein komplett neues Programm findest du unter **Sprache & KI → Programm mit KI erstellen → KI-Anleitung kopieren** in der deutschen Ansicht dieselben Regeln wie in [AI.md](../../AI.md). Ergänze deine Aufgabe und füge das reine JSON unter **Programm** ein.

## Sprache und Referenz

Mit **EN** und **DE** wechselst du die Bedienung und die Diagnosehinweise, ohne die offenen Programme zu schließen. IDs, Texte im Programm und Ergebnisse bleiben unverändert. Die [englische Ansicht](https://kern-graph.fabus961.chatgpt.site/editor?lang=en) nutzt dieselbe lokale Laufzeit. Den Sprachwechsel gibt es auch in der Offline-Datei.

Unter **Sprache & KI** kannst du alle 30 Operationen nach Namen oder Typ filtern. Suche beispielsweise `fold` und öffne das Beispiel in einem eigenen Tab. Prüfe die Eingaben, ändere die Liste und wähle **Ausführen**. Unter **Protokoll** findest du die berechneten Knoten. Die Anleitung für Sprachmodelle ist aufklappbar. Nur du entscheidest, ob du etwas kopierst und weitergibst.

Unter **Beispiele aus den Anleitungen** findest du sechs weitere Programme. Die [Upload-Lektion](https://kern-graph.fabus961.chatgpt.site/lernen/) startet mit 51 MB und vier Knoten. Der vollständige [Upload-Planer](https://kern-graph.fabus961.chatgpt.site/editor?example=upload) prüft zusätzlich die Gültigkeit der Dateigröße und liefert den Übertragungsmodus. Die anderen Beispiele behandeln Blockgrößen, Zeitbudget, Zustand und die Beispielregel aus der KI-Anleitung.

## Programme im Arbeitsbereich

Mit **+** öffnest du ein neues Programm. Wähle anschließend im Kopf ein Beispiel oder eine Datei. Die Auswahl ersetzt nur das aktive Programm. Bis zu zwölf Tabs bleiben nebeneinander offen. Mit **×** schließt du einen Tab. Ein orangefarbener Punkt markiert Änderungen seit dem Öffnen oder Export. Das Rahmensymbol wechselt in den Vollbildmodus, wenn der Browser ihn unterstützt.

**Rückgängig** (Strg oder ⌘ und Z) und **Wiederholen** (zusätzlich Umschalt) arbeiten pro Tab. Auch geänderte Eingaben, Patches und Zustandsübergänge lassen sich zurücknehmen. Eine Vorschau berechnet den aktuellen Stand ohne einen weiteren Zustandswechsel. Der Verlauf fasst schnelles Tippen zusammen und hält bis zu 80 Stände mit zusammen vier Millionen Zeichen im Arbeitsspeicher. Bei sehr großen Dateien bleibt mindestens die aktuelle Fassung erhalten.

### Lokal automatisch speichern

**Autosave** ist zunächst ausgeschaltet. Nach deiner Bestätigung sichert der Editor die offenen Programme im lokalen Browserspeicher. Dazu gehören Tests, Eingaben, Zustand, simulierte Antworten und Patchentwürfe, auch bei ungültigem JSON. Der Verlauf und die ausgeführten Schritte bleiben flüchtig. Auf einem gemeinsam benutzten Gerät können andere Personen im selben Browserprofil die Daten lesen. Vermeide vertrauliche Inhalte.

Beim nächsten Öffnen unter derselben Adresse lädt der Editor den letzten gesicherten Stand. Beim Ausschalten kannst du die lokale Sicherung entfernen. Die geöffneten Programme bleiben erhalten. Bei einem konkurrierenden Fenster, verweigertem Speicherzugriff oder Platzmangel wird die Sicherung angehalten. Verwende in diesem Fall **Speichern → Arbeitsbereich · JSON** vor dem Schließen. So behältst du auch unvollständige Texte. Private Fenster und lokale Dateien können Speicherung einschränken. Beim Löschen der Websitedaten geht die Sicherung verloren.

## Dateien speichern und wieder öffnen

| Auswahl | Enthält | Geeignet für |
| --- | --- | --- |
| **Speichern → Arbeitsbereich · JSON** | Alle offenen Tabs inklusive Eingaben, Zustand, simulierten Antworten und Patchentwürfen | Ungültige Texte sichern, Gerätewechsel oder Backup bei Platzmangel im Browser |
| **Speichern → Programm · JSON** | Quelltext mit eingebetteten Tests einschließlich der darin enthaltenen Testdaten | Weiterentwicklung und Versionsverwaltung |
| **Speichern → Sitzung · JSON** | Programm, aktuelle Eingaben und Laufzeitdaten mit Zustand und simulierten Antworten | Später an derselben Stelle weiterarbeiten |
| **Bytecode → Bytecode speichern** | Ausführbare `.kbc` mit Startwerten und API-Pfaden, ohne Tests und Sitzungsdaten | Wiederholte Ausführung mit der Kern-Laufzeit |

**Speichere eine Sitzung vor dem Schließen oder Wechseln**, wenn du geänderte Werte behalten möchtest. Für die automatische Wiederherstellung aktiviere [Autosave](#lokal-automatisch-speichern). Der Editor fragt vor dem Ersetzen ungesicherter Bereiche nach. Das gilt auch für Zustandsänderungen durch **Ausführen**. Beim Schließen entscheidet der Browser, ob er eine Warnung anzeigt. Nach dem Start eines Downloads zählt der exportierte Bereich als gesichert. Prüfe deshalb, ob der Browser die Datei tatsächlich gespeichert hat.

**Programm** sichert nur den Quelltext. **Sitzung** sichert außerdem Eingaben und Laufzeit. Das Protokoll und der Patchentwurf bleiben außerhalb der Sitzung. Mit **Patch · Text** kannst du auch einen unvollständigen Entwurf sichern. Kopiere seinen Inhalt später wieder in **Patch**. Prüfe besonders die Test- und Sitzungsdaten vor einer Weitergabe.

### Einen Arbeitsbereich wiederherstellen

**Speichern → Arbeitsbereich · JSON** erstellt `Kern.workspace.json` mit der Kennung `kernWorkspace: 1`. Die Datei enthält die Texte und die ausgewählten Ansichten aller Tabs. Sie kann sensible Test- und Laufzeitdaten enthalten. Bewahre sie privat auf. Verlauf, Ausführungsprotokoll und Autosave-Einstellung gehören nicht zur Datei. Die Grenze beträgt 32 MiB. Bei größeren Arbeitsbereichen sichere zuerst einzelne Programme und schließe deren Tabs nach Kontrolle der Dateien.

Wähle die Datei über **Öffnen**. Der Editor prüft alle Tabs vor der Rückfrage. Erst nach Bestätigung ersetzt er sämtliche offenen Programme samt Verlauf. Wenn Autosave aktiv ist, ersetzt er auch die lokale Sicherung. Bei Abbruch oder einer defekten Dateistruktur bleiben die offenen Tabs erhalten. Unvollständiger Programmtext wird wieder angezeigt und kann korrigiert werden. Der API-Monitor zeigt beim Öffnen eine Vorschau ohne zusätzlichen Zählschritt.

**Öffnen** lädt außerdem eine Programmdatei, eine Sitzung oder Bytecode. Bei einer Programmdatei verwendet der Editor zunächst die Eingabe des ersten Tests oder typabhängige Standardwerte. Der Zustand beginnt bei den deklarierten Startwerten. Um den Zustand eines konkreten Testfalls zu übernehmen, wähle unter **Tests** den Button **Laden**. Beim Öffnen einer `.kbc` fehlen die Testdaten. Ergänze für den API-Monitor unter **Laufzeit** das `mock`-Objekt und trage `thresholdMs` unter **Eingaben** ein.

Im Dialog **Bytecode** steht `r` für ein Register und `#` für eine Konstante. Der Export setzt voraus, dass alle vorhandenen Tests bestehen. Die [Bytecode-Spezifikation](../../BYTECODE.md) beschreibt das Format.

## Tastatur und Textansicht

Mit Tab und Umschalt+Tab wechselst du auch aus dem Quelltext heraus. Mit Enter aktivierst du die gewählte Schaltfläche. Escape schließt Dialoge und bringt den Fokus zurück. Bei einem Programmfehler springt **Ausführen** zur Meldung. Mit **Zur Fehlerstelle** gelangst du an die erkannte Position.

Öffne **Liste** für die Textansicht. Sie nennt Eingaben, Quellen, Operationen, Werte und direkte Abhängigkeiten. Wähle eine Knoten-ID, um ihre Definition zu markieren. Nach einer Änderung zuerst erneut ausführen.

### Bedienprüfung

Starte im Projektordner `python3 -m http.server 8175 --bind 127.0.0.1`. Öffne in einem weiteren Terminal mit `playwright-cli open http://127.0.0.1:8175/Kern.html` den Editor und starte `playwright-cli run-code --filename=tools/editor-browser.js`.

Geprüft mit Chromium 160 und Firefox 159 unter macOS bei 1280 × 900, bei zweifacher CSS-Vergrößerung und bei 320 × 680. Der Test prüft Fokusrahmen, Dialogrückkehr, Tab, Ausführen, Liste und Fehlersprung. In Chromium las Guidepup Virtual Screen Reader 0.37.1 beim Durchlaufen der Liste des Sync-Beispiels „button, running“ und „Abhängig von jobStarted, nasOnline“. Mit nativem Chromium-Zoom von 200 % (1280 × 900, 640 CSS-Pixel Breite, Skalierungsfaktor 2) bestand der Tastaturablauf ebenfalls. Die ID-Schaltflächen verweisen über `aria-describedby` auf Werte und Abhängigkeiten. Der [Screenreader-Test](../../tools/editor-reader.js) prüft Ausführen, Liste, Knotensprung, Teilprogramm, Schließen und Fehlersprung im DOM.

Unter macOS 27.2.1 lief zusätzlich ein Tastaturdurchgang mit aktivem VoiceOver und einem separaten Chromium-Fenster. Der Fokus wechselte über Liste und Knoten zur Quelle, zum Dialog und zurück sowie von der Fehlermeldung zur fehlerhaften Stelle. Die Schnittstelle zum Abruf der letzten gesprochenen Phrase war nicht verfügbar. Damit ist der Ablauf bei aktivem VoiceOver geprüft. Für VoiceOver selbst liegt damit kein Hörnachweis vor.

Für die vollständige Offline-Prüfung mit festgelegten Paketversionen verwende die folgenden Befehle. Die Installation benötigt Netzwerkzugriff. Danach öffnet der [Prüflauf](../../tools/browser/verify.mjs) die lokale HTML-Datei ohne Server und mit abgeschaltetem Netzwerk in beiden Browsern. Der [Sitzungstest](../../tools/editor-release.js) prüft 50 und 51 MB, zwei Zustandsübergänge, Export, Zurücksetzen, Wiederherstellen und Fortsetzen der Sitzung.

```sh
npm ci --prefix tools/browser --ignore-scripts
tools/browser/node_modules/.bin/playwright install --only-shell chromium firefox
node tools/browser/verify.mjs
```

Die [Integrationsprüfung](../../tools/browser/site.mjs) braucht eine laufende Kopie der Website mit demselben Kern-Stand. Starte im Website-Projekt `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` und danach hier `npm run verify:site`. Die [Auslieferungsprüfung](../maintainers/README.md#offline-editor) vergleicht zusätzlich die tatsächlich heruntergeladene Datei mit `Kern.html` und öffnet sie offline. Beide Browser testen die Übergabe, Rückkehr per Tastatur, Testdaten, Patchvarianten, Operationsreferenz und die [Lernseite](https://kern-graph.fabus961.chatgpt.site/lernen/) auf Deutsch und Englisch. Anschließend prüfen sie Rückgängig, Wiederholen, Vollbild und die Wiederherstellung eines ungültigen JSON-Entwurfs. Bei einer Änderung in einem zweiten Fenster muss das erste Fenster die automatische Sicherung anhalten und seinen Stand behalten.

### Native Sprachausgabe

Der [Prüflauf mit Orca](../../tools/browser/orca.mjs) öffnet das lokale Beispiel in Chromium auf einem frischen Linux-System mit eigenem Fenstermanager. Bei einem Syntaxfehler trägt der fokussierte Hinweis die vollständige Diagnose als zugänglichen Namen. Bei **Ausführen** erhält die Diagnose den Fokus. Die Statuszeile zeigt die Position dann ohne zusätzliche Live-Ansage. Bei einem Fehler in der Vorschau bleibt der Fokus im Eingabebereich und die Statuszeile kündigt die Position an. Orca startet nach dem Laden der lokalen Datei. So bleibt der beim Öffnen angesagte Dateipfad außerhalb der Hörproben. Der erste Tabulatorschritt führt von **Speichern** zu **Ausführen**. Er vergleicht die Ansagen für **Ausführen**, **Liste**, **running**, einen JSON-Fehler und **Zur Fehlerstelle** mit dem erwarteten Text. Erfasst wird nur der virtuelle Audioausgang dieses Testsystems. Die Aufnahme und der eigens gestartete Screenreader haben beim Beenden je fünf Sekunden Zeit, bevor das Prüfskript den betreffenden Prozess zwangsweise beendet. Die [CI](../../.github/workflows/verify.yml) stellt kurze Hörproben als `orca-offline` drei Tage bereit. Prüfe, ob die Bezeichnungen verständlich sind und ob eine neue Ansage die vorherige unterbricht. Die automatische Pegelprüfung allein beantwortet diese Fragen nicht.

Im früheren [Hörtest mit Orca 46.1](https://github.com/fabus961/kern/actions/runs/52809459530) unter Ubuntu 24.04 mit Chromium 161 waren alle fünf Stationen hörbar. Die Knotenansage nannte die Abhängigkeiten von `running`. Beim Quelltext `{` waren „Zeile eins, Spalte zwei“ und die Meldung über ungültiges JSON zu hören. Die Testumgebung sprach einige Rollen auf Englisch und wiederholte Teile der Diagnose. Die erste Probe enthielt auch das zuvor fokussierte **Speichern**. Diese Beobachtungen gelten für die damals geprüfte Kombination. Der aktuelle CI-Test installiert das deutsche Sprachpaket und verlangt genau eine Ansage der Fehlerposition im Protokoll von Orca.

### Große Graphen

Auf einem Apple M4 Pro unter macOS 27.2.1, Chromium 160 im Headless-Modus, 1440 × 900. Median von fünf Durchläufen nach einem Aufwärmlauf je Größe, in Millisekunden. Wiederhole die Bedienprüfung oben mit `tools/editor-benchmark.js`.

| Hauptknoten | Datei öffnen | Erneut prüfen und ausführen | Liste anzeigen |
| ---: | ---: | ---: | ---: |
| 149 | 27 | 33 | 34 |
| 150 | 28 | 33 | 34 |
| 151 | 22 | 33 | 34 |
| 2048 | 58 | 23 | 33 |

Identische unabhängige Additionen, eine Ausgabe, keine Eingaben. Die Datei liegt im Speicher. Öffnen schließt den ersten Lauf ein. Jede Messung wartet zwei Animationsframes ab. Die Bildwiederholrate begrenzt die Auflösung, kleine Differenzen sind dadurch wenig aussagekräftig. Der Test sucht anschließend den letzten Knoten, springt zum Quelltext und öffnet sein Teilprogramm.
