# Architekturentscheidungen

Die Einträge erklären, welche Regeln die aktuelle Implementierung trägt und welche Änderungen noch zur Diskussion stehen. Eine ADR ist ein kurzer Entscheidungsbericht mit Anlass, Alternativen, Folgen und einem Anlass zur erneuten Prüfung.

[Projekt](../../README.md) · [Roadmap](../../ROADMAP.md) · [Rollen](../roles/README.md) · [Anwendung](../users/README.md) · [KI](../ai/README.md)

Der [Zwischenstand zur Nutzenprüfung](research-status.md) zeigt belegte Ergebnisse, Annahmen und ausstehende Entscheidungen. Der [Forschungsreview zu 1.2.0](research-review.md) prüft den praktischen Nutzen, die Vergleichsverfahren und die Grenzen der bisherigen Messungen. Die [Prüfblätter](research-plan.md) beschreiben die vorgeschlagene Erhebung, Abbruchkriterien und den Beschluss für R-04 bis R-13.

| ID | Frage | Status | Bezug zur Roadmap |
| --- | --- | --- | --- |
| [ADR-001](ADR-001-graph.md) | Warum flache, typisierte Graphen mit benannten Knoten? | In Kern 1 umgesetzt | K-01, K-03, K-12, K-14 |
| [ADR-002](ADR-002-bytecode.md) | Warum JSON als Quelle und ein eigenes Binärformat für die VM? | In Kern 1 umgesetzt | K-02, K-16, R-03 |
| [ADR-003](ADR-003-host.md) | Welche Rechte hat ein Programm und wie entsteht der nächste Zustand? | In Kern 1 umgesetzt | K-05, K-07, K-08, K-15 |
| [ADR-004](ADR-004-evaluation.md) | Wann trägt ein Versuch Aussagen über KI-Qualität und Tokenverbrauch? | [Pilot](pilot-results.md), [S1](study.md), [S2-Kontrollen](study-s2.md) | R-01, R-02 |
| [ADR-005](ADR-005-maintenance.md) | Wie bleiben Code, Anleitungen, Artefakte und Freigabe auf demselben Stand? | Pflegekonzept mit prüfbaren Zielen | K-04, K-06, K-09, K-10, K-11, K-13 |
| [ADR-006](ADR-006-modules.md) | Wie teilen sich zwei Programme lokale Funktionen? | [Lokale Pakete](../users/cli.md#lokale-module-einbinden) | K-14 |
| [ADR-007](ADR-007-isolation.md) | Welche Grenzen braucht ein fremdes Programm? | [Begrenzte Einzelsitzungen](ADR-007-isolation.md#container-für-eine-einzelne-sitzung) | K-15 |

## Eine Entscheidung ändern

Ergänze bei einer neuen Zielsetzung die nächste freie ID. Verlinke die bisherige Entscheidung bei einer Ablösung in beide Richtungen. Erhalte die Gründe der älteren Fassung. Kleine redaktionelle Korrekturen können im bestehenden Eintrag bleiben.

Ein Vorschlag sollte das Problem mit einem reproduzierbaren Beispiel zeigen, mindestens eine Alternative prüfen, die Folgen für Bestandsprogramme benennen und passende Tests angeben. Führe für Änderungen an API, Zustand, Diagnose oder Binärformat auch den Umstieg und mögliche Rückschritte auf. Der Status „umgesetzt“ braucht einen Verweis auf die Implementierung und einen nachvollziehbaren Nachweis.
