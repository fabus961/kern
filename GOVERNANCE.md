# Wie Kern Entscheidungen trifft

Die Projektverantwortung liegt bei [@fabus961](https://github.com/fabus961). Beiträge und begründete Einwände sind willkommen. Die [Rollenübersicht](docs/roles/README.md) hilft bei der fachlichen Arbeit. Eine Rolle allein verleiht keine Schreib- oder Freigaberechte.

## Von der Idee zur Entscheidung

| Gegenstand | Sinnvoller Weg | Grundlage für die Entscheidung |
| --- | --- | --- |
| Schreibfehler, Beispiel oder klar begrenzte Korrektur | Pull Request | nachvollziehbarer Unterschied und passende Prüfung |
| Fehler im Verhalten | reproduzierbarer Fall und Korrektur | unabhängiger Sollwert und Regressionstest |
| Neue Funktion | Vorschlag mit Anwendungsfall | Nutzen, Umfang, Alternativen und überprüfbare Abnahme |
| Sprache, Binärformat oder Hostrechte | dokumentierte Architekturentscheidung | Kompatibilität, Datenflüsse, Risiken und möglicher Umstieg |
| Sicherheitsproblem | [vertraulicher Meldeweg](SECURITY.md) | Auswirkung und sichere Überprüfung |

Diskutiere Optionen anhand derselben Kriterien. Wenn Einwände bleiben, halte den offenen Unterschied und seine Folgen fest. Die Projektverantwortung entscheidet über Aufnahme, Zurückstellung, Zusammenführung und Veröffentlichung. Neue Erkenntnisse können eine frühere Entscheidung ändern. Verweise dafür auf die bisherige Begründung und dokumentiere die Änderung in den [Architekturentscheidungen](docs/decisions/README.md).

## Review und Veröffentlichung

Die [CODEOWNERS-Datei](.github/CODEOWNERS) ordnet den gesamten Quellbaum der Projektverantwortung zu. Daraus folgt keine Aussage über aktivierte Branch-Regeln. Auch ein erfolgreicher Prüflauf ist für sich genommen keine Freigabe. Die [Beitragshinweise](CONTRIBUTING.md) nennen die lokalen Schritte für eine nachvollziehbare Prüfung.

Vor einer Veröffentlichung sollten Quellstand, Prüfergebnisse, bekannte Grenzen und Auswirkungen auf vorhandene Programme dokumentiert sein. Paketversion, Sprachversion, Binärformat und Zustand besitzen eigene Kennungen. Prüfe jede betroffene Kennung separat. Die [Roadmap](ROADMAP.md) beschreibt Prioritäten und offene Fragen. Aus ihr ergeben sich keine Liefertermine.

Für die Zusammenarbeit gelten der [Verhaltenskodex](CODE_OF_CONDUCT.md) und die [MIT-Lizenz](LICENSE).
