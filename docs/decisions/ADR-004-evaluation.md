# ADR-004 · Blindvergleich für KI-gestützte Programmänderungen

**Status** — Der [technische Pilot](pilot.md) enthält Messungen zu [Vollprogrammen](pilot-results.md) und [Ausschnitten](pilot-patches.md). Die unabhängige Hauptstudie bleibt offen. [Entscheidungen](README.md) · [Roadmap](../../ROADMAP.md)

## Die zu prüfende Aussage

Kern soll einer KI helfen, korrekte Programme zu erzeugen und bestehende Regeln mit wenig Kontext zu ändern. Dafür sind drei Fragen getrennt zu beantworten.

1. **Korrektheit** — Wie häufig erfüllt der erste Versuch alle verdeckten Anforderungen?
2. **Änderungssicherheit** — Wie häufig verändert eine angeforderte Änderung unbeabsichtigt andere Ausgaben, API-Anforderungen oder spätere Zustände?
3. **Aufwand** — Wie viele Tokens, Werkzeugaufrufe und wie viel Zeit kostet eine korrekt abgeschlossene Aufgabe einschließlich Fehlversuchen?

Ein kleineres Binärprogramm beantwortet keine dieser Fragen. Die [Latenzregel](../../test/generation.test.mjs) belegt, dass ein einzelnes erzeugtes Programm seine Referenzfälle besteht. Ihre 1.024 Datensätze sind keine 1.024 unabhängigen Generierungen.

## Welche Vergleiche fair sind

| Vergleich | Konstante Bedingungen | Geänderte Bedingung |
| --- | --- | --- |
| R-01 · Neuentwicklung | Gleiche Spezifikation, Ein- und Ausgabedaten, sichtbare Beispiele, Modellversion, Werkzeugrechte und Zeitbudget | Ausführbares Kern-JSON oder eine JavaScript-Funktion mit demselben Datenvertrag |
| R-01 · Bestehende Regel ändern | Fachlich äquivalente Ausgangsprogramme, unveränderte Referenzfälle, gleiche Änderungsanweisung und Rückgabeform | Sprache der vollständigen Lösung |
| R-02 · Kontextauswahl | Identisches Kern-Programm, gleiche Aufgabe, gleicher Patchvertrag | Voller Graph oder der relevante Ausschnitt mit denselben fachlichen Anforderungen |
| R-02 · Änderungsformat | Vollständiges Kern-Programm und identische Aufgabe | Rückgabe des Vollprogramms oder gezielter Patch |

Für R-02 muss der Ausschnitt die benötigte Information enthalten. Soll auch die Auswahl selbst beurteilt werden, erhält das Modell das Ausgabeziel nicht vorab. Dann zählen Suche, etwaige Fehlwahl und Nachladen zum Aufwand. Ein vorab richtig ausgewählter Ausschnitt misst nur die anschließende Bearbeitung.

Eine zusätzliche Variante mit einer realistischen JavaScript-Entwicklungsumgebung kann zeigen, ob ein Vorteil auch gegenüber bestehenden Werkzeugen trägt. Die Messergebnisse für Sprache allein und die gesamte Werkzeugkette werden getrennt ausgewiesen.

## Ablauf vor dem ersten Wertungslauf

1. **Aufgaben trennen.** [Produkt](../roles/product/README.md) und [QA](../roles/qa/README.md) erstellen neue Aufgaben zu Schwellenwerten, Listen, mehrfach genutzten Funktionen, Zustandsfolgen und typisierten Antworten. Öffentliche Repository-Beispiele sind Übungsfälle. Variationen derselben Vorlage bleiben derselben Aufgabengruppe zugeordnet.
2. **Referenz einfrieren.** Eine unabhängige Person implementiert erwartete Ergebnisse und verdeckte Tests ohne die Kern-Laufzeit. Jede Aufgabe benennt Randfälle, erlaubte Nebenwirkungen und gegebenenfalls numerische Toleranz. Kontrollfehler wie `>` gegenüber `>=`, ein vertauschter Akkumulator oder ein verlorener Folgezustand müssen durch die Tests auffallen.
3. **Protokoll festschreiben.** Dokumentiere Modell und genaue Version, Prompts, Tokenizer, Temperatur, Zufallssteuerung soweit verfügbar, Budget, Werkzeuge, Hauptmetrik und Auswertungsregeln. Plane die Anzahl unabhängiger Aufgaben anhand der gewünschten Präzision und eines getrennten Piloten. Lege vorab fest, welche Fehlerrate und welche Aufwandseinsparung praktisch relevant wären.
4. **Gepaarte Läufe vorbereiten.** Jede Aufgabe kommt in jeder Bedingung vor. Die Reihenfolge wird pro Aufgabe zufällig verteilt. Jede Generierung beginnt mit leerem Verlauf ohne Zugriff auf andere Lösungen, versteckte Tests oder deren Ergebnisse. Hilfestellungen sind versioniert. Die Tokens einer zusätzlich benötigten Sprachreferenz gehen in die Kosten ein.

## Durchführung und Verblindung

Die erzeugende KI kennt zwangsläufig die verlangte Sprache. Verblindet sind die Referenzfälle gegenüber der KI und die Ergebnisse gegenüber Personen, die den fachlichen Erfolg bewerten. Eine neutrale Lauf-ID ersetzt in deren Ansicht den Variantennamen. Falls eine manuelle Codeinspektion die Sprache sichtbar macht, wird sie als separate qualitative Prüfung gekennzeichnet.

- Die erste abgegebene Lösung wird vor jedem Reparaturversuch unverändert gespeichert. Unlesbare Ausgabe, Zeitüberschreitung und ein fehlerhafter Patch zählen nach den vorab festgelegten Regeln zum ersten Versuch.
- Geprüft wird auf einer frischen Kopie des vollständigen Programms. Die Tests des Prüfers sind schreibgeschützt. Ein Modell darf die Bewertung durch mitgelieferte oder entfernte Tests nicht verändern. Bei Zuständen zählen auch spätere Läufe. Externe Dienste werden mit denselben synthetischen Antworten und einem Aufrufprotokoll simuliert.
- Generierten Code nur in einer dafür isolierten Umgebung ohne Zugangsdaten, Netzwerk oder fremde Dateien und mit begrenzter Rechenzeit und Speicher ausführen. Bis diese Umgebung bereitsteht, kann das Team Aufgaben und Referenzen prüfen. Es sollte keinen fremden Code im normalen Projektprozess starten.
- Ein zweiter Durchgang mit Reparaturen ist getrennt auswertbar. Beide Varianten erhalten gleich viel Rückmeldung aus öffentlichen Tests und dieselben Grenzen. Verdeckte Testausgaben bleiben bis zum Abschluss unter Verschluss.

## Auswertung

| Messgröße | Berechnung und typische Fehlinterpretation |
| --- | --- |
| Ersttreffer | Vollständig bestandene erste Lösungen geteilt durch alle gewerteten ersten Versuche. Eine syntaktisch gültige Lösung kann fachlich falsch sein. |
| Regressionen | Anteil der Änderungsaufgaben mit mindestens einer Verletzung des unveränderten Vertrags. Regressionen auch bei erfüllter neuer Anforderung zählen. Technisch unausführbare Lösungen separat ausweisen und im Ersttreffer als Misserfolg zählen. |
| Tokenbedarf | Eingabe, Antwort und Werkzeuginhalte nach dem tatsächlichen Zählverfahren des Zielmodells erfassen. Enthaltene Werkzeugtokens nicht doppelt zählen. Fehlende Messwerte als unbekannt kennzeichnen. Cachetreffer und zusätzlich abgerechnete Tokenarten separat ausweisen. |
| Aufwand je Erfolg | Gesamte gemessene Tokens aller Versuche einschließlich Reparaturen und Fehlschläge durch die Anzahl gelöster Aufgaben teilen. Bei null Erfolgen bleibt der Quotient undefiniert. Zusätzlich die Verteilung je Versuch zeigen. |
| Laufzeit | Zeit vom Start bis zur Bewertung, Modellzeit und lokale Prüfzeit getrennt angeben. Warme und kalte Läufe sowie Abbrüche ausweisen. |
| Dateigröße | UTF-8-Bytes und Binärgröße nur für identischen Funktionsumfang vergleichen. Tests entweder beidseitig einbeziehen oder beidseitig ausschließen. Diese Zahlen sind keine Tokenmessung. |

Protokolliere mindestens Aufgaben-ID, Gruppe, Variante, Durchgang, Modellversion, Promptversion, Werkzeugbudget, gezählte Tokens, Dauer, Fehlerklasse, Erfolg und Regression. Entferne personenbezogene oder geheime Daten vor Archivierung und Veröffentlichung.

Berichte absolute Zähler und gepaarte Unterschiede pro Aufgabenfamilie mit Unsicherheitsintervallen. Bei wiederholten Generierungen derselben Aufgabe muss die Auswertung diese Abhängigkeit berücksichtigen, etwa durch gemeinsames Ziehen ganzer Aufgabengruppen für ein Bootstrap-Intervall. Eine einzige Vorlage mit vielen Zufallswerten kann sonst die Präzision vortäuschen.

Ein Aufwandvorteil ist erst belastbar, wenn die vorher definierte Qualitätsgrenze eingehalten und die vereinbarte Einsparung mit ausreichender Präzision beobachtet wird. Bei unklaren Ergebnissen bleiben Hypothesen offen. Dokumentiere auch Nachteile, ausgeschlossene Fälle und Abweichungen vom Versuchsplan. Nach Veröffentlichung der verdeckten Fälle braucht ein neuer Blindvergleich einen frischen Aufgabensatz.

## Warum diese Auswertung?

Eine reine Längenmessung wäre einfach reproduzierbar. Sie lässt jedoch den größten Kostenfaktor einer falschen Lösung aus, ihre Korrektur. Ein bloßer Vergleich der mitgelieferten Tests wäre ebenfalls günstig. Modell und selbst entworfene Tests können denselben Denkfehler teilen. Der vorgeschlagene Versuch kostet mehr, erlaubt aber die getrennte Beurteilung von Darstellung, Werkzeugunterstützung und tatsächlicher Zuverlässigkeit.
