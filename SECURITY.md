# Sicherheit und vertrauliche Meldungen

**Veröffentliche Schwachstellen, Reproduktionsdaten und sensible Details weder in Issues noch in Pull Requests, Kommentaren oder Anhängen.** Verwende für Tests ausschließlich eigene lokale Systeme und künstliche Daten.

## Vertraulich Kontakt aufnehmen

1. Prüfe im [Sicherheitsbereich des Projekts](https://github.com/fabus961/kern/security), ob GitHub die private Funktion **Report a vulnerability** anbietet. Wenn verfügbar, verwende diesen Weg.
2. Fehlt diese Möglichkeit, kannst du über ein [leeres Issue](https://github.com/fabus961/kern/issues/new) ausschließlich neutral um einen vertraulichen Kontakt bitten. Dafür genügt der Satz **„Ich möchte die Projektverantwortung vertraulich erreichen. Welchen Kontaktweg kann ich nutzen?“**
3. Warte auf die Bestätigung eines privaten Kontaktwegs durch die [Projektverantwortung](GOVERNANCE.md). Halte bis dahin auch betroffene Komponenten, Dateinamen und Hinweise auf die Art des Problems zurück. Stelle keine öffentlichen Links zu Belegen ein.

## Inhalt der privaten Meldung

Nenne den betroffenen Commit oder die Version, die verwendete Umgebung, das erwartete Verhalten und die beobachtete Auswirkung. Eine minimale Beschreibung mit synthetischen Testdaten hilft bei der Einordnung. Entferne echte Tokens, Adressen interner Dienste, personenbezogene Angaben und Originaldaten. Stimme die weitere Kommunikation vertraulich ab. Es gibt keine zugesagte Bearbeitungsfrist.

## Schutzgrenzen im aktuellen Quellstand

- **Programm und Host.** Das Programm deklariert API-Namen, Antwortpfade und Typen. Der [Node-Host](src/host.mjs) bestimmt die erreichbaren Ziele. Gib nur geprüfte Konfigurationen und die wirklich benötigten Felder frei. Eigene Dienstfunktionen erhalten eine Kopie der vollständigen Eingaben.
- **Externe Wirkung.** Alle gebundenen, vom Programm deklarierten Dienste können vor der Berechnung aufgerufen werden. Ein fehlgeschlagener Lauf kann eine bereits ausgeführte externe Aktion nicht zurücknehmen. Nutze zum Prüfen bevorzugt `--mock`.
- **Datenweitergabe.** Ausgaben, Tests, Trace, Sitzungen, kopierte Teilprogramme und Eingaben für Sprachmodelle können private Werte enthalten. Kontrolliere sie vor jeder Weitergabe. Bewahre Zustandsdateien in einem vertrauenswürdigen Verzeichnis auf.
- **Fremde Programme.** Typprüfung und Laufzeitgrenzen ersetzen keine Prozessisolation. Trenne bei der Verarbeitung fremder Programme Zugriffsrechte, Rechenzeit und Speicher auf Hostebene.

Für fremde Eingaben ist der [isolierte Runner](docs/decisions/ADR-007-isolation.md#betriebsgrenzen-der-sitzung) ausschließlich für private, einem Mandanten zugeordnete Prozesse vorgesehen. Behalte den Kommunikationskanal im vertrauenswürdigen Host. Für den öffentlichen Betrieb fehlen unabhängige Prüfung und ein freigegebenes Betriebsmodell.

Für [private Stapel](docs/decisions/ADR-007-isolation.md#private-stapel-im-container) behält der vertrauenswürdige Host die Kontrolle über Docker und die Zuteilung von Berechtigungen. Der CI-Nachweis bezieht sich auf die dokumentierten Tests. Die [unabhängige Betriebsprüfung](docs/decisions/ADR-007-isolation.md#übergabe-zur-unabhängigen-prüfung) steht aus.

Weitere Einzelheiten stehen im [Handbuch](docs/users/README.md) und in der [Entscheidung über Hostrechte](docs/decisions/ADR-003-host.md). Eine Übersicht über die Projektversionen bietet das [Änderungsprotokoll](CHANGELOG.md). Daraus ergibt sich keine Zusage zur Pflege älterer Versionen.
