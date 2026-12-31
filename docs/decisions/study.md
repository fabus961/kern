# S1 · Vorbereitung der unabhängigen Hauptstudie

**Stand** · Der Ablauf ist mit synthetischen Kontrollen geprüft. Es gibt keine neuen Ergebnisse einer unabhängigen Modellstudie. [P1](pilot.md) und die öffentlichen [S1-Testdaten](../../tools/study/fixtures.mjs) sind als verdeckte Aufgaben ausgeschlossen.

[S2](study-s2.md) führt für Änderungen eine eigene Wertung und Plankontrolle ein. Vor einer Hauptstudie sind die [offenen Prüfaufträge aus dem Forschungsreview](research-review.md#vor-einer-hauptstudie-zu-klären) zu klären. S1 erfasst bei der Regression nur geschützte Ausgaben. Abweichungen im Folgezustand beeinflussen den Erfolg. Zugriffsfolgen wertet S1 bisher nicht aus. Für die [sechs Varianten eines künftigen Versuchs](research-plan.md#vergleich-der-werkzeuge) liegt eine [synthetische Probe](rehearsals.md#r-09--sechs-varianten-durchspielen) vor. Für S1 gelten weiterhin die folgenden Befehle und Vergleiche.

## Rollen und Daten

Eine Person entwirft die Anforderungen, eine zweite prüft die fachlichen Sollwerte ohne Kern und ohne Kenntnis der Lösungen. Die unabhängige Prüfung und die vollständige Abdeckung aller Familien sind vor der Freigabe des Datensatzes zu dokumentieren. Verschiedene Kennungen im Manifest sind ein technischer Plausibilitätstest und belegen keine Identität.

Das Eingabedokument steht außerhalb des Git-Verzeichnisses. Übernimm die Struktur aus [synthetic.mjs](../../tools/study/synthetic.mjs) und verwende ausschließlich künstliche Daten. Die [Validierung](../../tools/study/protocol.mjs) prüft beim Einlesen die folgenden Felder.

| Feld | Inhalt |
| --- | --- |
| `protocol`, `kind` | `S1` und `independent`. Die Testart `synthetic` kann keinen Modellaufruf starten. |
| `author`, `reviewer` | Verschiedene pseudonyme Kennungen |
| `model`, `digest` | Vorhandenes lokales Ollama-Modell und dessen 64-stelliger Digest |
| `seed`, `repeats` | Nichtnegative Ganzzahl unter 2³¹ und 1 bis 20 Wiederholungen |
| `tasks` | Aufgaben mit eindeutiger `id`, `family` und `group`. Variationen derselben Vorlage teilen eine Gruppe. |
| `goal`, `inputs`, `initial` | Öffentlich sichtbarer Auftrag, Eingabetypen und Startzustand. Verwende leere Objekte bei fehlenden Werten. |
| `cases` | Geordnete Folge aus mindestens zwei und maximal 128 Fällen mit `input`, `mock`, `out` und `next`. Das Ergebnis des vorherigen Laufs liefert den Zustand für den nächsten. |
| `base`, `target` | Nur für Änderungen. `base.program` enthält Kern ohne Tests und `base.js` eine äquivalente Funktionszeichenkette. `target` benennt die zu ändernde Ausgabe. Andere Ausgaben zählen als geschützt. |
| `sliceApproved` | Erst nach fachlicher Bestätigung einschalten, dass der vorab gewählte Ausschnitt alle benötigten Informationen enthält. |

Für jede Änderung führt der Prüfer beide Ausgangsprogramme isoliert aus. Die Ergebnisse müssen übereinstimmen, die Solländerung muss erkennbar sein und alle geschützten Ausgaben müssen zunächst stimmen. Die synthetische Probe deckt Zahlen, Listen, geteilte Funktionen, Zustandsfolgen und typisierte Antworten ab.

## Unabhängige Prüfung vorbereiten

Beschreibe in `goal` alle fachlichen Regeln einschließlich geschützter Ausgaben und Folgezustände so vollständig, dass jemand sie ohne vorhandenen Code auswerten kann. Erzeuge in einem privaten Verzeichnis außerhalb des Projekts ein leeres Prüfblatt.

```sh
node tools/study/cohort.mjs packet ../studie.json ../pruefblatt.jsonl
```

Gib nur das Prüfblatt an die zweite Person. Es enthält Auftrag, Eingaben, Startwerte und simulierte Antworten. Prüfe diese Freitexte und Daten vorab. Lösungen, Modell, Varianten und Sollwerte bleiben ausgeblendet. Die zweite Person berechnet für jeden Fall `out` und `next` in der vorgegebenen Reihenfolge und trägt die beiden Objekte anstelle von `null` ein. Leere Zustände sind `{}`. Sichere die Rückgabe als `geprueft.jsonl`. Bei Abweichungen klären beide Personen die fachliche Ursache vor Beginn der Messung.

Für größere Datensätze akzeptiert das Werkzeug auch die Studie als `.jsonl`. Die erste Zeile enthält die Kopfdaten ohne `tasks`, jede weitere Zeile eine vollständige Aufgabe. Die Grenze von einer Million Zeichen gilt pro Zeile. Jede Datei wird vollständig eingelesen. Plane Speicher für Datensatz, Anfragen und Auswertung ein.

## Vorprüfung ohne Modellaufruf

Installiere für die isolierten Ausgangsprogramme die [lokale Prüfumgebung](ADR-007-isolation.md). Prüfe nach der Rückgabe des Prüfblatts mit `node tools/study/cohort.mjs plan ../studie.json ../geprueft.jsonl`, ob der Stand zum Versuchsplan passt. `plan` schreibt keine Dateien und sendet weder Modellanfragen noch Daten an die Website. Es prüft die Eingaben mit der Kern-Laufzeit. Die Namen der Zustandsfelder müssen über alle Schritte hinweg erhalten bleiben, die der Ausgaben innerhalb jeder Aufgabe. Ein fehlendes Prüfblatt stoppt die Planung einer unabhängigen Studie.

Der Plan nennt je Familie und Vergleich die Anzahl der Paare und Gruppen, die theoretische Halbbreite vor Begrenzung auf den Wertebereich und die für fünf Prozentpunkte noch fehlenden Gruppen. `count` zählt alle geplanten Modellanfragen. Wiederholungen erhöhen die Zahl der Anfragen, während die Zahl der Gruppen gleich bleibt. Vergleiche `digest` vor dem ersten Aufruf mit dem Wert aus `prepare`. Der Bericht enthält Familiennamen, aber weder Fallwerte noch Auftrags- oder Antworttexte.

Die Prüfung erkennt bereits veröffentlichte Aufträge anhand des gleichlautenden Texts oder der vollständigen geordneten Fallfolge aus P1 und den [S1-Kontrollen](../../tools/study/fixtures.mjs). Überarbeitete Varianten müssen weiterhin fachlich geprüft werden. Der Vergleich kann weder die Unabhängigkeit einer Person noch die Neuheit einer Aufgabe feststellen.

## Durchführung

Installiere die [Isolation](ADR-007-isolation.md) und führe `node tools/study/verify.mjs` aus. Das ist der lokale Test ohne Modell. Er simuliert 28 Abgaben einschließlich falscher Ergebnisse, verlorener Folgezustände, ungültiger Antworten und einer unterbrochenen Übertragung. Die Messdaten werden verworfen. Ein Prüflauf darf keine versteckten Referenzwerte in Prompts oder Berichte übernehmen.

Für echte Messungen übergib einen frischen, unabhängig geprüften Datensatz an den [Studienablauf](../../tools/study/cohort.mjs). Die folgenden Befehle verwenden ein privates Verzeichnis neben dem Projekt. Dokumentiere Commit, Modellversion, Ollama-Version, Hardware, Hilfstext, Zahl unabhängiger Gruppen und den von `prepare` ausgegebenen Fingerabdruck im Freigabeprotokoll. Setze `DIGEST` auf diesen freigegebenen Wert.

```sh
node tools/study/cohort.mjs prepare ../studie.json ../lauf-s1 ../geprueft.jsonl
node tools/study/cohort.mjs generate ../lauf-s1 "$DIGEST"
node tools/study/cohort.mjs evaluate ../lauf-s1 "$DIGEST"
```

`prepare` verlangt bei unabhängigen Daten das vollständig übereinstimmende Prüfblatt. Dessen Fingerabdruck geht in die Planung ein. Vor Einführung des Prüfblatts erstellte Verzeichnisse haben einen anderen Fingerabdruck. Bewahre sie mit dem damaligen Code auf.

`prepare` legt die festgelegten Anforderungen, Varianten, Modellparameter, Reihenfolge und Referenzfälle gemeinsam fest. Der Fingerabdruck schützt vor versehentlichen Abweichungen. Die Referenzen bleiben im privaten Prüfbereich. Der Generator sendet pro Variante einen neuen Chat nur an `127.0.0.1:11434`. Temperatur 0, 8192 Kontexttokens, maximal 1024 Ausgabetokens, 90 Sekunden, keine Werkzeuge und keine Reparaturen. Die Reihenfolge wechselt anhand des Seeds. Der Modell-Digest wird vor dem Start geprüft.

Jeder Versuch erhält vor der Generierung eine neutrale ID und eine Startmarke. Nach Abbruch setzt ein erneuter Aufruf von `generate` nur noch nicht gestartete Aufträge fort. Eine fehlende Antwort mit Startmarke zählt als Fehlschlag. Führe immer nur einen Schritt pro Verzeichnis aus. `evaluate` verwendet den vollständigen Graphen für beide Patchvarianten. Jeder Fall startet für beide Sprachen in einer eigenen VM. Ausschließlich der zurückgegebene Zustand wird fortgeführt. Die Lösung erhält keinen Zugriff auf spätere Eingaben. Die gemessene Prüfzeit schließt diese Starts ein. Der fachliche Vergleich erhält nur Referenz und Ist-Ausgaben. Ein falscher Folgezustand zählt auch bei richtigen Ausgaben als Fehler. Bei einer technisch ungültigen Abgabe bleibt die Regression undefiniert. `metrics.json` wird einmalig erzeugt. Halte Antworten und Verzeichnisse privat und prüfe vor Weitergabe auch Kennungen und Metadaten.

## Gepaarte Auswertung und Fallzahl

`evaluate` schreibt zusätzlich `report.json`. Die [Auswertung](../../tools/study/analysis.mjs) stellt pro Aufgabenfamilie drei Fragen. Wie unterscheiden sich die vollständigen Programme in Kern und JavaScript? Was ändert sich durch den Patch bei vollständigem Kontext? Was ändert der vorab gewählte Ausschnitt bei identischer Patchvorgabe? Das letzte Paar enthält nur Aufgaben mit fachlich geprüftem Ausschnitt. Gruppierung, Zufallsstart und Intervallmethode gehen in den vorab ausgewiesenen Fingerabdruck ein.

`difference` ist die Differenz der Ersttrefferanteile links minus rechts. Innerhalb einer Gruppe zählen alle zusammengehörigen Aufgaben und Wiederholungen. Jede unabhängige Gruppe erhält danach genau eine Stimme. Das zweiseitige Hoeffding-Intervall für 95 % verwendet die Halbbreite `sqrt(2 log(40) / Gruppen)` und bleibt auf den Bereich −1 bis +1 begrenzt. Die Intervalle gelten je Vergleich. Lege vor Beginn einen primären Vergleich fest. Für gleichzeitige Aussagen zu mehreren Vergleichen ist ein eigener Fehlerplan nötig.

Für fünf Prozentpunkte Halbbreite bei 95 % erfordert diese konservative Planung mindestens 2.952 unabhängige Gruppen je primär betrachteter Familie. Wiederholungen ersetzen keine Gruppen. Für eine kleinere Studie dokumentiere vorab die erreichbare Breite. Die Mindestgröße ergibt keine Garantie für einen nachweisbaren Kostenunterschied.

`tokenSaving` ist eins minus dem Verhältnis der Gesamttokens je Erfolg, einschließlich Fehlversuchen. Das Perzentilintervall zieht bei Seed 1931 in 5.000 Wiederholungen ganze Gruppen mit Zurücklegen. Beide Seiten nutzen immer dieselbe Ziehung. Bei fehlenden Tokenzahlen, weniger als zwei Gruppen oder einer Ziehung ohne Erfolg auf einer Seite bleibt das Kostenintervall undefiniert. `null` wird nicht als null Kosten oder Vorteil gewertet. `modelMs` und `judgeMs` summieren die separat erfassten Zeiten. Der Datensatz enthält keine separaten Angaben zu Cachetreffern.

Die Prüfschwellen aus P1 sind höchstens fünf Prozentpunkte Qualitätsverlust und mindestens 20 % Einsparung. Vergleiche beide unteren Intervallgrenzen mit diesen Schwellen. Die Software erteilt keine automatische Freigabe und zieht keine Schlüsse aus synthetischen Kontrollen.
