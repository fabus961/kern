# Einen Stand zur Freigabe prüfen

[Maintainer-Rolle](../roles/maintainers/README.md) · [Entscheidungswege](../../GOVERNANCE.md) · [Rollen](../roles/README.md) · [Dokumentationspflege](../ai/maintenance.md)

## Vor einer Freigabe

1. Verwende einen frischen Klon und notiere den genauen Commit. Prüfe offene Regressionen, Formatänderungen und den [aktuellen Entwicklungsplan](../../ROADMAP.md).
2. Vergleiche Paketversion, CLI-Version und [Änderungsprotokoll](../../CHANGELOG.md). Paketversion, Sprache `kern:1`, Dateiformat KERN 01 und Zustandsformat `kernState:1` werden unabhängig voneinander bewertet. Bei inkompatiblen Änderungen dokumentiere Migration und Rückweg.
3. Führe die folgenden Befehle auf jeder zugesagten Plattform aus. `git status` sollte zum Schluss leer sein.

```sh
git rev-parse HEAD
node --version
node cli.mjs --version
npm run verify
npm run demo
git status --short
```

4. Öffne die heruntergeladene HTML-Datei im Browser. Prüfe im Upload-Beispiel 50 und 51 MB. Teste im Monitor zwei Durchläufe, Export und erneutes Laden einer Sitzung, Zurücksetzen sowie das Verhalten mit Tastatur und schmalem Bildschirm. Halte die getesteten Browser konkret fest.
5. Kontrolliere die Herkunft der Dateien, [MIT-Lizenz](../../LICENSE), Beispiele und Exporte. Das Archiv darf keine privaten Sitzungen, Schlüssel, lokalen Zustände oder realen API-Antworten enthalten. Gleiche die eingebettete Laufzeit auf der [Website](https://github.com/fabus961/kern-website) mit dem vorgesehenen Stand ab.

## Übergabe

Beschreibe Nutzen, mögliche Inkompatibilitäten, bekannte Einschränkungen, geprüfte Systeme und die Herkunft der veröffentlichten Dateien. Ein Abschnitt in der Versionsgeschichte ist noch keine Freigabe. Die Veröffentlichung eines Tags, eines GitHub-Releases und eines Pakets sind getrennte Entscheidungen. Derzeit verhindert `private: true` eine versehentliche npm-Veröffentlichung.

## Quellarchiv prüfen

`npm run release:check` prüft ausschließlich den letzten Commit. Das [Werkzeug](../../tools/release.mjs) kontrolliert den Dateibaum, entpackt ein Git-Archiv in ein temporäres Verzeichnis und führt dort die Prüfung einschließlich Editorvergleich und HTTP-Demo aus. Es verlangt einen vollständigen Lauf ohne übersprungene, abgebrochene oder zurückgestellte Tests. Dafür muss `python3` im Pfad liegen. Der Bericht enthält Commit, Zahl bestandener Tests, Dateizahl, Versionsachsen, System, Python- und Node-Version. Mit `npm run release:check -- ../kern-candidate.tar` speicherst du danach eine neue Datei. Ein vorhandenes Archiv bleibt erhalten.

Die Freigabeliste erlaubt die synthetische Dienstkonfiguration des lokalen Monitors nur mit der geprüften Loopback-Adresse. Prüfe neue Dateien und Inhalte zusätzlich selbst auf Rechte, vertrauliche Daten und korrekte Namensnennung. Halte den Prüfbericht am vorgesehenen Commit fest. Nach jeder Änderung muss er neu erstellt werden. Das Werkzeug vergibt keine Tags und lädt nichts hoch.

## Offline-Editor

Die [Browserprüfung](../users/editor.md#bedienprüfung) überprüft die HTML-Datei ohne Netzwerk in Chromium und Firefox. Der CI-Auftrag `offline-editor` installiert die Browser separat. Wer nur das Kern-Paket benötigt, braucht diese Zusatzpakete nicht.

## Archiv und Lieferumfang

Der [Archivtest](../../tools/release.mjs) erzeugt das TAR für denselben Commit zweimal, vergleicht den Inhalt bytegenau und meldet den SHA-256-Wert. Vergleiche den Wert eines weitergegebenen Archivs mit dem separat übermittelten Wert. Der Vergleich bezieht sich auf dieselbe Git-Version und Archivkonfiguration. Das Werkzeug prüft alle Paketexporte, bindet das Modulbeispiel ein und führt dessen vier Tests aus. Verzeichnisse mit Antworten einer Studie, installierte Pakete und private Betriebsdaten gehören nicht in die Versionsverwaltung.

Die Kern-Laufzeit hat keine externen npm-Abhängigkeiten. Die Lockdateien für [TypeScript](../roles/integrations/README.md#typescript-client), Browserprüfungen und Isolation liegen im Archiv. Vor der Freigabe prüft das Werkzeug die Bezugsadresse, die Form der Integritätsangabe und die vorhandenen Lizenzkennungen. `npm ci` prüft die heruntergeladenen Pakete anhand der Integritätsdaten. Die ausgegebenen Lizenznamen sind Metadaten der jeweiligen Paketautoren. Prüfe bei einer Weitergabe installierter Pakete oder gebauter Container den zusätzlichen Lieferumfang gesondert.

Die Projektgrafiken stammen aus den versionierten [Assets](../assets/kern.svg). Das [Banner](../assets/kern-banner.jpg) entspricht `dist/assets/brand/repository.jpg` im [Website-Repository](https://github.com/fabus961/kern-website). Dokumentiere die beiden Commit-IDs gemeinsam. Ein Release-Kandidat erhält einen annotierten Git-Tag `v<version>` im Kern-Repository. Stabile Freigabe, GitHub-Release und Paketveröffentlichung bleiben getrennte Entscheidungen.
