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

## Aufträge nach 1.2.0

Starte mit der [Nutzenprüfung](../decisions/research-review.md) und dem [Arbeitsplan](../../ROADMAP.md#arbeitsplan-nach-120). Die Tabelle führt direkt zum Auftrag und zur Übergabe. Verwende die [Prüfblätter](../decisions/research-plan.md) für die Arbeit. Halte pro Übergabe die R-ID, den geprüften Stand, die Beobachtung, einen Gegenfall und den noch fehlenden Nachweis fest.

| Rolle | Aufgabe | Ergebnis |
| --- | --- | --- |
| [Produkt](product/README.md#auftrag-nach-120) | R-04, R-11 | Bedarf und Rechnung je Team |
| [Community](community/README.md#auftrag-nach-120) | R-04 | Auswahl und Gegenbeispiele |
| [Anwendende](users/README.md#auftrag-nach-120) | R-04, R-08 | Begründete Freigabe oder Ablehnung |
| [Qualitätssicherung](qa/README.md#auftrag-nach-120) | R-05, R-06 | Kontrollfälle mit erwarteten Fehlern |
| [Sprachentwicklung](language/README.md#auftrag-nach-120) | R-05 | Fachliche Grenztabelle |
| [Forschung](research/README.md#auftrag-nach-120) | R-06, R-09, R-10, R-13 | Versionierter Vergleich und Fehlerbericht |
| [Sicherheit](security/README.md#auftrag-nach-120) | R-06, R-09 | Freigabegrenzen für Daten und Zugriffe |
| [Architektur](architecture/README.md#auftrag-nach-120) | R-07 | Vergleich dreier Lösungswege |
| [Integrationen](integrations/README.md#auftrag-nach-120) | R-07, R-11 | Vergleichbarer Host und Rückweg |
| [Design](design/README.md#auftrag-nach-120) | R-08 | Beobachtungsbogen zur Fehlfreigabe |
| [Frontend](frontend/README.md#auftrag-nach-120) | R-08 | Reproduzierbarer Prüfablauf |
| [KI-Agenten](ai-agents/README.md#auftrag-nach-120) | R-09 | Versionierte Anweisungen und Suchprotokolle |
| [DevOps](devops/README.md#auftrag-nach-120) | R-09, R-10 | Wiederholbarer Lauf mit Abbruchtest |
| [Laufzeit](runtime/README.md#auftrag-nach-120) | R-05, R-11 | Laufzeitvergleich am selben Auftrag |
| [Dokumentation](documentation/README.md#auftrag-nach-120) | R-12 | Öffentliche Aussage mit Beleg |
| [Maintainer](maintainers/README.md#auftrag-nach-120) | R-12, R-13 | Beschluss mit Gegenargument und Prüfanlass |
| [Unabhängige Fachprüfung](reference-review/README.md#auftrag-nach-120) | R-10, R-13 | Blind berechnete Sollwerte |
| [Methodenprüfung und Replikation](methods/README.md#auftrag-nach-120) | R-06, R-09, R-10, R-13 | Unabhängige Auswertung und Befund |

**Unabhängigkeit** · Die beiden zusätzlichen Rollen bezeichnen Aufgaben. Es gibt durch diesen Plan keine personelle Besetzung oder neuen Rechte. Wer eine Aufgabe entwirft, kann ihre unabhängige Fachprüfung nicht selbst übernehmen. Wer die Hauptauswertung schreibt, kann die unabhängige Replikation dieser Auswertung nicht bestätigen. Lege Überschneidungen zwischen den übrigen Rollen offen. Fehlt die zweite Person, arbeite mit [synthetischen Kontrollen](../decisions/study.md) und markiere den Nachweis als ausstehend.

## So geht eine Änderung weiter

Ein Beispiel aus dem [API-Monitor](../../examples/monitor.kern.json) zeigt, wie die Rollen zusammenarbeiten. Meldet jemand nach einem fehlgeschlagenen HTTP-Aufruf einen erhöhten Zähler, erfasst die Community zunächst einen anonymisierten Ablauf. Die Qualitätssicherung vergleicht den gespeicherten Zustand vor und nach dem Aufruf. Wer die Integration betreut, prüft die Schreiblogik des Hosts. Ändert sich die Zusage zur Speicherung, passen die Beteiligten die [Nutzeranleitung](../users/README.md) an. Bei einem möglichen Datenabfluss gilt der [Meldeweg für Sicherheitsfragen](../../SECURITY.md).

Alle Befehle auf diesen Seiten laufen aus dem Projektstamm. Lies vor einem Beitrag die [Beitragshinweise](../../CONTRIBUTING.md). Für automatisierte Änderungen gelten zusätzlich die [Arbeitsanweisungen](../../AGENTS.md).
