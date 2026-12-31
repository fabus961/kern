# R-04 · Die letzte Regeländerung untersuchen

[Roadmap](../../ROADMAP.md#arbeitsplan-nach-120) · [Prüfplan](research-plan.md#bedarf-und-alternativen) · [Lokale Auswertung](../../tools/study/needs.mjs)

**Stand R04-1** · Erhebung vorbereitet, keine Gespräche ausgewertet. Der Bedarf bleibt offen. Der synthetische Probelauf startet keine Modellaufrufe und schreibt keine Gesprächsdaten.

## Vor dem Gespräch

Produkt und Community legen einen konkreten Arbeitsablauf und pro Problemcode genau eine wiedererkennbare Fehlerfolge fest. Halte die Kriterien vor der ersten Befragung privat fest. Suche nach Freigabe zur Kontaktaufnahme fünf freiwillige Personen aus mindestens zwei Teams, darunter auch zufriedene Anwenderinnen und Anwender der heutigen Lösung. Keine Vorführung von Kern vor den Fragen.

Erkläre die Verwendung der zusammengefassten Angaben, die Möglichkeit zum Abbruch, den Umgang mit einem Widerruf und den vereinbarten Löschtermin. Ohne Einwilligung keine Erfassung. Verwende nur neutrale Nummern ohne Bezug zu Namen oder Arbeitgebern. Keine Aufzeichnung, vertraulichen Regeln, Dateien oder Zitate übernehmen. Bei Widerruf die Zeile entfernen und die Zusammenfassung neu berechnen.

## Leitfaden für 15 Minuten

1. **Letzter Anlass** · Welche Regel wurde zuletzt geändert? Was sollte gleich bleiben? Welches Werkzeug hast du dafür tatsächlich benutzt?
2. **Prüfung** · Woran war zu erkennen, welche weiteren Ergebnisse betroffen waren? Wie fiel ein Fehler auf, wer musste nacharbeiten? Wie viele Minuten dauerten Prüfung und Nacharbeit jeweils? Sind die Zeiten gemessen oder geschätzt?
3. **Häufigkeit** · Wie viele Regeländerungen gab es in den letzten vier Wochen? Bei wie vielen entstand genau dieser vermeidbare Aufwand? Frage nach einem Gegenbeispiel, bei dem der bisherige Weg gut funktioniert hat.
4. **Einfachere Lösung** · Was hätten eine Einstellung, ein zusätzlicher Test oder eine zweite Prüfung verändert? Was wäre dadurch weiterhin offen? Lies die sachliche Zusammenfassung zur Korrektur vor.

Formuliere aus den Antworten nur bei erlaubter Verwendung neue, völlig erfundene Beispiele. Halte Fragestellung, erwünschtes Ergebnis, geschützte Werte und günstigste Abhilfe fest. Die Zuordnung zu Personen bleibt aus diesen Beispielen heraus.

## Lokal erfassen

```sh
node tools/study/needs.mjs demo
node --test test/needs.test.mjs
```

Für eine spätere tatsächliche Erhebung verwende einen privaten Ordner außerhalb aller Git-Arbeitskopien. `init` erzeugt einmalig ein leeres Blatt mit fünf Plätzen. `check` schreibt nur die Zusammenfassung auf die Konsole. Unbenutzte Zeilen vor der Prüfung entfernen.

```sh
node tools/study/needs.mjs init ../bedarf.json
node tools/study/needs.mjs check ../bedarf.json
```

| Feld | Eintrag |
| --- | --- |
| `kind`, `deleteOn` | `interviews` für freigegebene Gespräche, `synthetic` für Übungen. Löschdatum als JJJJ-MM-TT. Ab 00 Uhr UTC am Stichtag ist die Auswertung gesperrt. Lösche die Datei selbst gemäß Vereinbarung. |
| `person`, `team`, `consent` | Positive Nummern, jede Person einmal, gleiche Teamnummer für Mitglieder desselben Teams. Nur nach Zustimmung `true`. |
| `tool` | `code`, `config`, `table`, `manual` oder `other` |
| `problem` | Ein Hauptproblem. `dependencies` für eine übersehene weitere Ausgabe, `boundary` für einen falschen Grenzwert, `state` für einen unerwünschten Folgezustand, `access` für einen unerwarteten Dienstzugriff. `none` bei keinem Problem. `other` für abweichende Ursachen, die nicht zusammengezählt werden dürfen. |
| `changes`, `occurrences` | Anzahl aller Änderungen und Anzahl mit diesem Problem innerhalb von vier Wochen. Bei `none` ist die zweite Zahl null. |
| `reviewMinutes`, `reworkMinutes`, `source` | Ganze Minuten der letzten Änderung für Prüfung und Nacharbeit. Bei vollständig beobachteten Zeiten `observed`, sonst `estimated`. |
| `consequence` | `none`, `delay`, `wrong-result`, `lost-state`, `access` oder `other` |
| `alternative` | `tests`, `config`, `review`, `none` oder `other` |

## Auswertung und Entscheidung

- **`incomplete`** · Weniger als fünf Personen oder nur ein Team. Keine Auswahl treffen.
- **`review`** · Mindestens drei von fünf Personen berichten denselben Problemcode mindestens zweimal in vier Wochen. Die drei oder mehr Betroffenen gehören zu mindestens zwei Teams. Produkt prüft anhand der vorab definierten Kriterien, ob tatsächlich derselbe vermeidbare Aufwand vorliegt. Eine Kennung belegt weder Identität noch Einwilligung.
- **`pause`** · Vollständige Stichprobe ohne diese Übereinstimmung. Dokumentiere auch funktionierende Alternativen und pausiere den Ausbau für diesen Fall.
- **`synthetic`** · Übungsdaten, unabhängig vom Rechenergebnis. Der Bericht weist nur Zähler und qualifizierende Problemgruppen aus. Keine automatische Produktentscheidung.

**Reproduzierte Kontrolle** · Die Demo simuliert fünf Personen, zwei Teams, eine seltene Beobachtung und einen Fall ohne Problem. Drei passende Fälle in zwei Teams erreichen rechnerisch die Schwelle. Verschiebt man nur die dritte betroffene Person ins erste Team, verfehlt die Gruppe sie, obwohl die gesamte Stichprobe weiterhin zwei Teams umfasst. Beide Ausgaben tragen `synthetic`.

**Übergabe** · Erst nach fachlicher Bestätigung zwei künstliche Arbeitsabläufe für [R-07](research-plan.md#bedarf-und-alternativen) ableiten. Beschreibe jeweils Anlass, heutigen Weg, Fehlerfolge, einfache Alternative und Rückweg. Veröffentliche nur geprüfte Aggregate ohne Rückschluss auf Einzelpersonen. Bis dahin bleibt R-04 offen.
