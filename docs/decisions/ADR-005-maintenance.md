# ADR-005 · Prüffähige Dokumentation und nachvollziehbare Freigabe

**Status** — Pflegekonzept für K-04 und K-06. Die lokalen Befehle stehen in [package.json](../../package.json). Aussagen über ausgeführte CI-Läufe oder Veröffentlichungen brauchen eigene Nachweise.

[Entscheidungen](README.md) · [Roadmap](../../ROADMAP.md) · [Rollen](../roles/README.md)

## Ausgangsfrage

Wie bleiben Sprachreferenz, KI-Anleitung, Handbuch und der eingebettete Offline-Editor bei einer Änderung konsistent? Eine neue Operation betrifft zum Beispiel den Laufzeitkatalog, die Form der zulässigen JSON-Daten, die Kompatibilität der Opcodes und die Erklärung für Anwender.

## Entscheidung

Maschinell ableitbare Angaben werden aus ihren Quellen erzeugt und lokal überprüft. Die fachliche Begründung und die Auswahl der Beispiele erfordern redaktionelle Prüfung. Abweichungen sollen mit einem benannten Pfad und einem reproduzierbaren Befehl sichtbar werden.

Der [Generator](../../tools/docs.mjs) verwendet unter anderem Laufzeitkatalog, CLI-Hilfe, Beispieldateien und die [redaktionelle Vorlage](../ai/prompt.md). Er schreibt [KI-Anleitung](../../AI.md), [maschinenlesbaren Kontext](../ai/context.json), [technische Referenz](../ai/reference.md) und [Offline-Editor](../../Kern.html). Die Prüffunktion vergleicht den erwarteten Inhalt im Speicher mit den gespeicherten Dateien. Die [Gesamtprüfung](../../tools/verify.mjs) ergänzt die automatisierten Tests.

| Bei einer Änderung an | Verbindlicher Ausgangspunkt für die Prüfung | Zusätzlich im Review prüfen |
| --- | --- | --- |
| Typen, Operationen und Grenzen | [Laufzeit](../../src/kern.mjs) und `node cli.mjs ops` | [Schema](../../kern.schema.json), [KI-Dokumentation](../ai/README.md), Fehlerfälle und fachliches Beispiel |
| Dateiformat und VM | [Codec](../../src/codec.mjs), [Binärformat](../../BYTECODE.md) und Referenzvektoren | Unveränderte Bedeutung alter Programme, Grenzen und Umgang mit unbekannten Versionen |
| CLI und Host | [Befehle](../../cli.mjs), [Adapter](../../src/host.mjs) und Integrationstests | Exitcodes, Datenweitergabe, Beispielaufrufe und Wege zur Fehlerbehebung |
| Oberfläche | [HTML-Vorlage](../../web/index.html), [Editorlogik](../../web/app.js) und [Build](../../tools/build.mjs) | Beschriftung, Tastaturzugang, Textalternative, Mobildarstellung und [Bedienungsanleitung](../users/README.md) |
| Beispielen | [Monitor](../../examples/monitor.kern.json) und unabhängige erwartete Ergebnisse | Vollständige Eingaben, API-Mocks, Folgezustand und Ausschluss privater Daten |

## Lokaler Ablauf

1. Ändere die fachliche Quelle und füge einen Test hinzu, der den gewünschten Unterschied zeigt. Halte den Bezug zu einer Roadmap-ID oder Entscheidung im Beitrag fest, wenn er das Verständnis erleichtert.
2. Erzeuge abgeleitete Dateien mit `npm run docs:sync`. Lies die Unterschiede in Referenz, Anleitungen und Offline-Datei. Direkt in der gebauten HTML-Datei vorgenommene Änderungen können beim nächsten Build verloren gehen.
3. Führe `npm run docs:check` zur gezielten Dokumentationsprüfung oder `npm run verify` für die Dokumentationsprüfung und Tests aus. Bei Änderungen am Host ergänzt `npm run demo` den Weg über einen echten lokalen Dienst. Die Tests mit vereinfachtem DOM benötigen bei Änderungen an der Oberfläche eine Sicht- und Bedienprüfung.
4. Ordne Unterschiede ein. Ein Prüfer kann feststellen, dass zwei Dateien voneinander abweichen. Ob eine neue Sprachregel sinnvoll ist oder ein Beispiel das richtige Ergebnis verspricht, entscheidet die fachliche Prüfung.

### Beispiel für eine kontrollierte Abweichung

Verändere in einer wegwerfbaren Arbeitskopie eine generierte Angabe zu einer Operation. Die Prüfvariante soll die abweichende Datei nennen und fehlschlagen. Prüfe, dass sie den bearbeiteten Inhalt unverändert lässt. Synchronisiere in dieser Kopie neu und wiederhole die Prüfung. Dasselbe Verfahren dient bei K-04 als Negativtest für ungültige Verweise und Beispiele.

## CI, Beiträge und Veröffentlichung

- Ein möglicher GitHub-Actions-Lauf ruft die gleichen Befehle auf wie die lokale Prüfung. Externe Beiträge brauchen dafür keine Produktionsgeheimnisse und keine Schreibrechte. Soll ein Werkzeug eine Korrektur anbieten, bleibt der Unterschied sichtbar und benötigt Review. Eine Workflowdatei allein belegt weder Aktivierung noch einen erfolgreichen Lauf.
- Der Quellstand enthält die [MIT-Lizenz](../../LICENSE). Prüfe bei Beiträgen die Herkunft zusätzlichen Materials und verwende für Reproduktionen ausschließlich freigegebene Testdaten. Für sensible Meldungen gilt der im Projekt ausgewiesene vertrauliche Weg.
- Halte für einen Release Commit, Versionen, geprüfte Plattformen, genaue Befehle und bekannte Einschränkungen fest. Prüfe die erzeugten Dateien anhand dieses Stands. Dokumentiere bei geänderten Formaten, wie alte Programme oder Zustände übernommen werden und ob eine Rückkehr möglich ist.
- Browserexport, Repository-Freigabe, Release-Archiv und Paketveröffentlichung sind getrennte Vorgänge. Der Paketstand `private: true` ist bei einer geplanten Veröffentlichung gesondert zu prüfen. Erfolgreiche Tests lösen für sich keine Veröffentlichung aus.

## Alternativen und Folgekosten

Eine vollständig manuelle Referenz ist flexibel, driftet aber bei Grenzwerten leicht vom Code ab. Eine vollständig generierte Anleitung kann dieselbe fachliche Fehlannahme wie der Code wiederholen. Die Aufteilung verbindet wiederholbare technische Prüfungen mit redaktioneller Beurteilung. Sie erfordert gepflegte Generatoren und einen klaren Hinweis, welche Dateien bei einer Synchronisierung überschrieben werden.

Wenn weitere Laufzeiten, Pakete oder Sprachversionen entstehen, sollte das Projekt erneut entscheiden, ob ein gemeinsamer Katalog genügt oder pro Version eigene Dokumentationsstände benötigt werden.
