# Was bringt Kern bei einer Regeländerung?

**Forschungsreview zu Kern 1.2.0** · [Untersuchter Stand 6dba7d8](https://github.com/fabus961/kern/tree/6dba7d893ac8fd27017e83664b296cae910c5879) · [Roadmap](../../ROADMAP.md) · [Versuchsplan](ADR-004-evaluation.md)

**Empfehlung** · Erhalte den lokalen Kern und prüfe als Nächstes, ob Menschen fehlerhafte Regeländerungen damit schneller erkennen. Für Teams mit selten geänderten Schwellenwerten würde ich heute eine getestete Konfiguration im vorhandenen Projekt wählen. Eine Migration allein wegen erwarteter KI-Einsparungen lässt sich mit den vorliegenden Daten nicht rechtfertigen.

Der plausibelste Einsatz ist die wiederkehrende Prüfung einer kleinen Änderung mit weitreichenden Folgen. Etwa wenn eine Gruppe denselben Grenzwert für eine Anzeige und einen Alarmzähler verwendet, aber nur die Anzeige ändern will. Wer die Änderung verantwortet, muss erkennen, welche weiteren Ergebnisse betroffen sind, und die richtige Version wiederherstellen können. Der Wert entsteht erst, wenn dieser Ablauf Fehler oder Aufwand gegenüber der heutigen Praxis verringert.

## Was heute funktioniert

| Bereich | Beobachtbarer Nutzen | Preis und offene Frage |
| --- | --- | --- |
| [Graph und Sprache](../users/language.md) | Namen, Typen und explizite Abhängigkeiten erlauben es, einer Ausgabe bis zur Eingabe zu folgen. | Neue Syntax, Umstellung, Referenztext im Prompt und Pflege von IDs. Wie viel davon leistet eine vorhandene typisierte Funktion mit Tests? |
| [Ausschnitt und Änderung](../../src/kern.mjs) | Ein Patch benennt Knoten und bisherigen Ausdruck. Ein veralteter Ausdruck scheitert. Die Vorschau zeigt möglicherweise betroffene Ausgaben und Folgezustände. | `was` prüft die angegebene Stelle. Eine fachlich falsche Änderung oder ein anderer inzwischen geänderter Knoten kann durchkommen. Eine statische Abhängigkeit sagt noch nichts über den Wert im konkreten Lauf. |
| [Editor](../users/editor.md), Lernseite und CLI | Lokal untersuchen, Beispiele verändern, Protokoll und Testresultate ansehen, ohne Modellzugang. | Bedienprüfungen zeigen Erreichbarkeit. Zeit bis zur richtigen Entscheidung, Fehlfreigaben, Wiederverwendung und Einarbeitung sind offen. |
| [Compiler, Bytecode und Python](../../BYTECODE.md) | Wiederverwendbare Ausführung mit überprüfbarem Format, auch in einer zweiten Laufzeit. | Zwei Implementierungen und Kompatibilitätstests kosten Pflegezeit. Python erhält simulierte Antworten und speichert keinen Zustand. Kein belegter Bedarf an einer dritten VM. |
| [Host](ADR-003-host.md), Module, Client und [Isolation](ADR-007-isolation.md) | Hostrechte, Datenübergaben und gespeicherter Zustand lassen sich getrennt prüfen. | Betrieb, Migration, Datenschutz und Fehlerbehandlung bleiben Aufgaben der Integration. Der Versuch mit Einzelsitzungen trägt keine Zusage für einen öffentlichen Mehrmandantendienst. |
| [Website](https://kern-graph.fabus961.chatgpt.site/) und [KI-Handbuch](../ai/README.md) | Ein Beispiel ist direkt ausprobierbar. Die Sprachregeln sind für Folgeversuche verfügbar. | „Code, den KI versteht“ ist ein Gestaltungsziel. Downloads, bestandene Tests und Anzahl der Operationen messen weder Verständnis noch eingesparte Arbeit. |

Die [Lademessung R-03](load-cost.md) ergibt für drei Beispiele im warmen Node-Prozess eine rechnerische Amortisation nach sechs bis sieben Ausführungen gegenüber dem wiederholten Start vom Quellobjekt. Kalt war der Bytecode-Median bei allen drei Beispielen etwas höher. Das ist ein Befund über zwei Ausführungswege von Kern. Es fehlt ein Vergleich mit dem vorhandenen System des Teams einschließlich Einlesen, Host und Betrieb.

## Was die 24 Modellversuche zeigen

[P1](pilot.md) umfasst acht Aufgaben und ein lokales Modell `qwen3.5:4b`. Pro Variante gab es einen ersten Versuch ohne Werkzeuge oder Reparatur. Die Referenzen wurden im Projekt erstellt. Von vier [Neuentwicklungen](pilot-results.md) gelang in beiden Sprachen je keine. In JavaScript verfehlten alle vier Antworten die geforderte Rückgabeform. In Kern waren drei ungültig und eine fachlich falsch. Ein Formatfehler allein erlaubt keine Diagnose über die Fähigkeit, die Regel zu verstehen.

Für die **vier Änderungen E bis H** ergibt die erneute Zuordnung der [Vollprogramme](pilot-full.json) und [Patches](pilot-patches.json) nach Aufgabe diese Bilanz. Die Kosten umfassen hier alle Versuche, einschließlich Fehlschlägen.

| Antwort und Kontext | Treffer | Ungültig | Verletzte geschützte Ausgabe / ausführbar | Eingabe + Antwort | Tokens je Treffer | Gesamtzeit |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| JavaScript vollständig | E, F, G | 0 | 1/4 | 339 + 70 = 409 | 136,3 | 1,779 s |
| Kern vollständig | keine | 1 | 3/3 | 778 + 147 = 925 | undefiniert | 3,521 s |
| Kern-Patch, ganzer Graph | keine | 4 | nicht prüfbar | 902 + 711 = 1.613 | undefiniert | 12,137 s |
| Kern-Patch, Ausschnitt vorgegeben | E, F, H | 1 | 0/3 | 833 + 150 = 983 | 327,7 | 3,663 s |

- **Zwei gemeinsame und je ein eigener Treffer.** Bei G gelingt die Summe nur in JavaScript. Bei H gelingt die Länge mit geschützter zweiter Berechnung nur im Kern-Ausschnitt. Der Vergleich 3/4 gegen 3/4 belegt keine Gleichwertigkeit. 0/3 schließt die technisch ungültige Antwort aus.
- **2,40-mal so viele Tokens pro Treffer** mit vorgegebenem Ausschnitt wie für vollständiges JavaScript. Die Auswahl der richtigen Stelle war kostenlos vorgegeben. Ein JavaScript-Diff fehlte. Das Verhältnis beschreibt genau diese beiden Arbeitsweisen in P1. Es ist kein Preisverhältnis und isoliert keinen Spracheffekt.
- **Wo die Differenz entsteht.** Gegenüber dem Patch mit ganzem Graphen spart der Ausschnitt 69 von 902 Eingabetokens, rund 7,6 %. Bei den Antworten sind es 561 Tokens. Ein einziger Versuch am 512-Token-Limit beeinflusst den Vergleich stark. Das [95-%-Intervall](pilot-patches.md) für den Trefferunterschied von +75 Prozentpunkten reicht von −60,9 bis +100. Die Richtung ist offen.
- **Die Aufgaben sind besonders klein.** Die [vier Aufträge](../../tools/study/tasks.mjs) ändern jeweils einen Ausdruck. Bei E und F genügt ein Operatorwechsel. G und H vertauschen eng verwandte Listenoperationen. Andere Namenskonventionen, geteilte Funktionen, mehrere Änderungen, echtes Suchen und Zustandsfolgen fehlen. Die nachträgliche Gegenüberstellung ist explorativ.

## Ein Gegenbeispiel zum Vertrauen in grüne Tests

Im [Upload-Planer](../../examples/upload.kern.json) gilt oberhalb von 50 MB die Aufteilung in Blöcke. Der Eingabetyp `num` erlaubt Bruchteile. Ersetze in einer Kopie die Schwelle 50 durch 50,5. Im untersuchten Stand nennt die Vorschau korrekt die beiden Ausgaben `mode` und `partCount`. Alle fünf eingebetteten Tests bestehen und der Patch wird angenommen. Bei **50,25 MB** wechselt die Ausgabe von sechs Blöcken zu einer direkten Übertragung mit einem Teil. Das verletzt die beschriebene Regel.

**Nachtrag R-05** · Im aktuellen Programm erkennt der zusätzliche Test für 50,25 MB diese Verschiebung. Die [getrennten Kontrollfälle](../../test/upload.test.mjs) prüfen auch den nächstgrößeren darstellbaren Wert nach 50 und eine fehlerhafte Teilezahl. Die Beobachtung oben bezieht sich auf den verlinkten Ausgangsstand. Für andere Regeln bleibt die Abdeckung einzeln zu prüfen.

Der [Prüflauf](../../tools/study/review-p1.mjs) berechnet die Tabelle zu Treffern und Tokens aus den veröffentlichten Daten und probiert danach die Schwellenänderung im Speicher. Er gibt die tatsächliche Entscheidung des jeweiligen Checkouts aus. Der Fall gehört zu keiner Studie.

```sh
node tools/study/review-p1.mjs
node tools/study/report.mjs --patch
```

Die Vorschau benennt die richtige Stelle für ein Review. Die Testauswahl entscheidet, ob die falsche Regel auffällt. Das ist ein Grund, die **Fehlfreigabe durch den Menschen** zu messen und unabhängige Gegenbeispiele einzusetzen. [EvalPlus](https://arxiv.org/abs/2305.01210) zeigt an einem anderen Codebenchmark, wie zusätzliche Tests die Bewertung verändern können. Die dortigen Effektgrößen lassen sich nicht auf Kern übertragen.

## Vor einer Hauptstudie zu klären

Der [Ablauf S1](study.md) trennt Prüfblatt, Generierung und Auswertung. Die 28 synthetischen Kontrollen prüfen den Ablauf. Die folgenden Punkte stammen aus der Durchsicht des aktuellen Codes und lokalen Einzelproben. Sie betreffen die Planung künftiger Messungen.

| Befund | Risiko | Erforderliche Gegenprobe |
| --- | --- | --- |
| [`blindScore` und `controls`](../../tools/study/protocol.mjs) prüfen für den Erfolg das gesamte Ergebnis. Als Regression zählen nur andere benannte Ausgaben. | Bei korrekter Ausgabe und `n=1` statt `n=2` ergibt sich bei einer Änderung `success=false` und `regression=false`. Das genügt aktuell auch als Unterschied zum Soll für die Ausgangsversion. | Verlange einen Unterschied an der Zielausgabe. Lege fest, welche Zustände sich ändern dürfen. Prüfe Verlust, Typwechsel und einen erst später sichtbaren Fehler. |
| Der Vergleich sieht `out` und `state`. Simulierte Dienste liefern Daten. | Zwei Lösungen können dasselbe Resultat liefern und unterschiedliche Zugriffe benötigen. Auch ein verlangter Lösungsweg wie die Nutzung einer Funktion ist aus Werten allein nicht erkennbar. | Vergleiche deklarierte Rechte und protokollierte Mock-Zugriffe separat. Werte unmessbare Strukturvorgaben als ungeprüft oder entferne sie aus der Aufgabe. |
| Die [Auswertung](../../tools/study/analysis.mjs) bildet Paare aus vorhandenen linken Varianten. Ein isolierter Datensatz nur mit `js` liefert keine Vergleiche. | Ein unvollständiger Import kann fehlen, ohne aufzufallen. Der reguläre [Lauf](../../tools/study/cohort.mjs) iteriert bereits über den Plan und zählt abgebrochene Anfragen mit Startmarke als Fehler. | Prüfe vor jedem Bericht alle erwarteten IDs gegen den Plan, einschließlich optionaler Ausschnitte. Teste fehlende linke und rechte Zeilen, ganze verlorene Gruppen, Dopplungen und leere Daten. |
| `sliceApproved` kennzeichnet eine vorgeprüfte Auswahl. S1 sieht weder eine suchende Variante noch einen JavaScript-Patch vor. | Ein Unterschied kann von Hilfstext, Kontext, Antwortformat oder der vorweggenommenen Suche stammen. | Erhalte S1 als dokumentierten Versuch. Versioniere die zusätzlichen Vergleiche, Budgets und Auswertungsregeln vor dem nächsten Experiment. |

**Nachtrag R-06** · Die [S2-Kontrollen](study-s2.md) prüfen die Zieländerung, Zustandsfolgen, die deklarierte API, tatsächliche Lesezugriffe an simulierten Diensten und die Vollständigkeit des Plans. S1 bleibt unverändert. Die vorgegebene Auswahl durch eine automatische Suche zu ergänzen, bleibt Aufgabe von R-09.

Eine zweite Kennung und ein vollständiges Prüfblatt ersetzen die unabhängige fachliche Berechnung nicht. Die öffentlichen Fälle aus P1, S1 und diesem Review bleiben Übungsmaterial. Die tatsächliche unabhängige Referenzprüfung steht aus.

## Wogegen Kern bestehen muss

| Alternative | Faire Aufgabe | Was einen eigenen Kern rechtfertigen könnte |
| --- | --- | --- |
| Konfiguration oder Tabelle mit gewöhnlichen Tests, ohne Modell | Eine Zahl oder eine Wahl aus erlaubten Operatoren ändern. | Auch nach Abzug simpler Parameterwechsel gibt es häufig gekoppelte Änderungen, die sich dort nur schwer prüfen lassen. |
| Bestehendes JavaScript oder TypeScript mit Tests, Suche und kleinem Diff | Dieselbe Änderung im vorhandenen Projekt mit gleicher Information, Zeit und Werkzeugrechten. [Aiders Repository Map](https://aider.chat/docs/repomap.html) illustriert kontextarme Navigation auch in gewöhnlichem Code. | Der Graph hilft, betroffene Stellen vollständiger zu finden und Folgeschäden zu erkennen. |
| [CEL](https://cel.dev/overview/cel-overview) für eingebettete Ausdrücke | Reine Entscheidung gegen die gleichen Eingaben und Randfälle prüfen. Host und Zustand getrennt behandeln. | Explizite gemeinsame Abhängigkeiten oder Folgezustände erleichtern eine tatsächlich gebrauchte Prüfung. |
| [JSON Patch nach RFC 6902](https://www.rfc-editor.org/rfc/rfc6902.html) mit `test` und `replace` | Dieselbe JSON-Regel auf einer Kopie mit Vorbedingung ändern. Gleiche Prüfungen vor Übernahme. | Einen Mehrwert müssten etwa Folgenabschätzung und fachliche Prüfung zeigen. Die Vorbedingung allein gibt es bereits. |

Diese Vergleiche sind Vorschläge. [SWE-agent](https://arxiv.org/abs/2405.15793) liefert einen Grund, die Schnittstelle zum Werkzeug als eigenen Einfluss zu prüfen. Aus den fremden Aufgaben folgt keine Rangfolge für Kern. Eine Behauptung über wissenschaftliche Neuheit würde zusätzlich eine systematische Suche nach verwandten Arbeiten erfordern.

## Wann sich die Einführung lohnt

Erfasse pro Team einmalige Stunden für Übertragung, Referenzen, Schulung und Rückweg. Erfasse daneben pro Monat Pflege beider Formate, Integration, Laufzeitbetrieb und Unterstützung. Für jede Methode gehören Suche, Bearbeitung, Modell, menschliche Prüfung, verworfene Versuche und Nacharbeit zum Aufwand. Vergleiche nur bei vorab akzeptierter Fehlergrenze.

**Monatlicher Nettovorteil** = Änderungen pro Monat × (bisherige Kosten je korrekt abgeschlossener Änderung − Kosten mit Kern) − zusätzliche monatliche Fixkosten. Verwende dieselbe Währung und rechne Zeit mit einem offengelegten Satz um. Teile die einmaligen Kosten durch den positiven Nettovorteil für die Monate bis zur Amortisation. Bei null oder negativem Vorteil gibt es unter diesen Annahmen keine Amortisation. Weise unbewertete Fehlerrisiken separat aus.

**Rechenbeispiel mit erfundenen Zahlen** · 12 Stunden Einführung, 1 Stunde zusätzliche Pflege im Monat, 5 Minuten Zeitgewinn je Änderung und gleiche sonstige Kosten. Bei 12 Änderungen im Monat bleibt kein Zeitgewinn. Bei 36 Änderungen bleiben zwei Stunden monatlich, der Aufwand wäre nach sechs Monaten gedeckt. Gerade die Häufigkeit und der tatsächliche Zeitgewinn fehlen heute.

**Priorität** · Zuerst Bedarf, Prüfqualität und die billigste funktionierende Alternative klären. Dann den vollständigen Ablauf gegen ein eingespieltes Teamwerkzeug testen. Falls allein Vorschau und Gegenbeispiele helfen, prüfe sie als eigenständige Werkzeuge auf vorhandenem Code. Die [Roadmap](../../ROADMAP.md) trennt diese Entscheidung von einer allgemeinen KI-Aussage und einer Produktfreigabe.
