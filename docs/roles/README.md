# Rollen in Kern

[Projekt](../../README.md) · [Roadmap](../../ROADMAP.md) · [Anwendung](../users/README.md) · [KI](../ai/README.md) · [Entscheidungen](../decisions/README.md)

Wähle die Rolle nach der Aufgabe, die du gerade lösen willst. Eine Person kann mehrere Perspektiven übernehmen. Die Seiten beschreiben Arbeitsabläufe. Welche Entscheidungen und Befugnisse gelten, steht in der [Projektorganisation](../../GOVERNANCE.md).

## Einstieg und Zusammenarbeit

| Ich möchte … | Rolle | Ergebnis |
| --- | --- | --- |
| ein Programm ausprobieren oder einen Fehler eingrenzen | [Anwendende](users/README.md) | reproduzierbares Beispiel |
| eine Frage einordnen und beantworten | [Community](community/README.md) | geklärte Frage oder präziser Fehlerbericht |
| den Nutzen einer Änderung klären | [Produkt](product/README.md) | Anwendungsfall mit Abnahmekriterien |
| Beiträge prüfen und zusammenführen | [Maintainer](maintainers/README.md) | begründete Entscheidung mit Prüfergebnissen |

## Sprache, Ausführung und Anbindung

| Ich möchte … | Rolle | Ergebnis |
| --- | --- | --- |
| Grenzen zwischen Programm, VM und Host ändern | [Architektur](architecture/README.md) | dokumentierte Entscheidung zu Schnittstellen |
| einen Typ oder Operator definieren | [Sprachentwicklung](language/README.md) | eindeutige Semantik und passende Diagnose |
| Compiler oder Bytecode bearbeiten | [Laufzeit](runtime/README.md) | geprüfte Ausführung aus JSON und Binärdatei |
| externe Dienste oder lokale Dateien anbinden | [Integrationen](integrations/README.md) | überprüfter Datenfluss mit klarer Freigabe |
| ein Programm mit einem Modell erzeugen oder ändern | [KI-Agenten](ai-agents/README.md) | ausführbares JSON oder geprüfter Patch |

## Oberfläche und Vermittlung

| Ich möchte … | Rolle | Ergebnis |
| --- | --- | --- |
| Abläufe im Offline-Editor ändern | [Frontend](frontend/README.md) | getestete Interaktion |
| Lesbarkeit und Bedienung verbessern | [Design](design/README.md) | überprüfbare Darstellungs- und Bedienregeln |
| Anleitungen oder Referenzen pflegen | [Dokumentation](documentation/README.md) | nachvollziehbare Schritte und gültige Verweise |

## Prüfung und Auslieferung

| Ich möchte … | Rolle | Ergebnis |
| --- | --- | --- |
| einen Fehler zuverlässig nachstellen | [Qualitätssicherung](qa/README.md) | Test mit unabhängiger Erwartung |
| die Verarbeitung fremder Daten beurteilen | [Sicherheit](security/README.md) | dokumentierte Schutzgrenze und Test |
| Build und Prüfungen reproduzierbar halten | [DevOps](devops/README.md) | überprüftes Offline-Paket |
| einen Vorteil für KI-Modelle untersuchen | [Forschung](research/README.md) | wiederholbarer Vergleich mit Grenzen |

## So geht eine Änderung weiter

Ein Beispiel aus dem [API-Monitor](../../examples/monitor.kern.json) zeigt, wie die Rollen zusammenarbeiten. Meldet jemand nach einem fehlgeschlagenen HTTP-Aufruf einen erhöhten Zähler, erfasst die Community zunächst einen anonymisierten Ablauf. Die Qualitätssicherung vergleicht den gespeicherten Zustand vor und nach dem Aufruf. Wer die Integration betreut, prüft die Schreiblogik des Hosts. Ändert sich die Zusage zur Speicherung, passen die Beteiligten die [Nutzeranleitung](../users/README.md) an. Bei einem möglichen Datenabfluss gilt der [Meldeweg für Sicherheitsfragen](../../SECURITY.md).

Alle Befehle auf diesen Seiten laufen aus dem Projektstamm. Lies vor einem Beitrag die [Beitragshinweise](../../CONTRIBUTING.md). Für automatisierte Änderungen gelten zusätzlich die [Arbeitsanweisungen](../../AGENTS.md).
