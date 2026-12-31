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

Beschreibe Nutzen, mögliche Inkompatibilitäten, bekannte Einschränkungen, geprüfte Systeme und die Herkunft der veröffentlichten Dateien. Ein Abschnitt in der Versionsgeschichte ist noch keine Freigabe. Die Veröffentlichung eines Tags, eines GitHub-Releases und eines Pakets sind getrennte Entscheidungen. Der Projektordner bleibt mit `private: true` gesperrt. `npm run package:check` packt einen isolierten öffentlichen Paketordner und installiert das Ergebnis offline in einem leeren Testprojekt. `npm run package:build` hinterlegt das geprüfte Archiv in `dist/`. Nur dieses Archiv gehört zu npm.

## Quellarchiv prüfen

`npm run release:check` prüft ausschließlich den letzten Commit. Das [Werkzeug](../../tools/release.mjs) kontrolliert den Dateibaum, entpackt ein Git-Archiv in ein temporäres Verzeichnis und führt dort die Prüfung einschließlich Editorvergleich und HTTP-Demo aus. Es verlangt einen vollständigen Lauf ohne übersprungene, abgebrochene oder zurückgestellte Tests. Dafür muss `python3` im Pfad liegen. Der Bericht enthält Commit, Zahl bestandener Tests, Dateizahl, Versionsachsen, System, Python- und Node-Version. Mit `npm run release:check -- ../kern-candidate.tar` speicherst du danach eine neue Datei. Ein vorhandenes Archiv bleibt erhalten.

Die Freigabeliste erlaubt die synthetische Dienstkonfiguration des lokalen Monitors nur mit der geprüften Loopback-Adresse. Prüfe neue Dateien und Inhalte zusätzlich selbst auf Rechte, vertrauliche Daten und korrekte Namensnennung. Halte den Prüfbericht am vorgesehenen Commit fest. Nach jeder Änderung muss er neu erstellt werden. Das Werkzeug vergibt keine Tags und lädt nichts hoch.

## Offline-Editor

Die [Browserprüfung](../users/editor.md#bedienprüfung) überprüft die HTML-Datei ohne Netzwerk in Chromium und Firefox. Der CI-Auftrag `offline-editor` installiert die Browser separat. Wer nur das Kern-Paket benötigt, braucht diese Zusatzpakete nicht. Die [Website-CI](https://github.com/fabus961/kern-website/actions/workflows/verify.yml) holt den eingebetteten Kern-Commit, gleicht die Offline-Datei byteweise ab und führt die Integrationsprüfung gegen eine lokale Kopie der Website aus. Prüfe nach dem Deployment die ausgelieferte Seite mit demselben frischen Klon.

```sh
npm run verify:site -- https://kern-artificial.dev
```

Der Test vergleicht den veröffentlichten Kern-Commit mit dem lokalen Git-Stand. Bei Verwendung eines ausgepackten Archivs ohne Git-Daten vergleiche die ausgegebene ID zusätzlich mit dem Prüfbericht. Beide Browser gleichen die Laufzeit, den Codec und `AI.md` mit dem Quellstand ab. Auf jeder Sprachseite prüfen sie Versionslink und Downloadziel, laden `Kern.html` herunter und vergleichen die Bytes vor dem Öffnen. Danach testen sie den heruntergeladenen Editor ohne Netzwerk einschließlich Sitzungs- und Arbeitsbereichsimport.

Bei gemischten Versionen den Prüflauf nach der Cache-Aktualisierung wiederholen. Bleibt die Abweichung bestehen, prüfen, welcher Commit im Website-Repository eingebettet ist und welche Version das Hosting ausliefert. Halte den Stand erst nach einem erfolgreichen Durchlauf im Prüfbericht fest.

## Archiv und Lieferumfang

Der [Archivtest](../../tools/release.mjs) erzeugt das TAR für denselben Commit zweimal, vergleicht den Inhalt bytegenau und meldet den SHA-256-Wert. Vergleiche den Wert eines weitergegebenen Archivs mit dem separat übermittelten Wert. Der Vergleich bezieht sich auf dieselbe Git-Version und Archivkonfiguration. Das Werkzeug prüft alle Paketexporte, bindet das Modulbeispiel ein und führt dessen vier Tests aus. Verzeichnisse mit Antworten einer Studie, installierte Pakete und private Betriebsdaten gehören nicht in die Versionsverwaltung.

Die Kern-Laufzeit hat keine externen npm-Abhängigkeiten. Die Lockdateien für [TypeScript](../roles/integrations/README.md#typescript-client), Browserprüfungen und Isolation liegen im Archiv. Vor der Freigabe prüft das Werkzeug die Bezugsadresse, die Form der Integritätsangabe und die vorhandenen Lizenzkennungen. `npm ci` prüft die heruntergeladenen Pakete anhand der Integritätsdaten. Die ausgegebenen Lizenznamen sind Metadaten der jeweiligen Paketautoren. Prüfe bei einer Weitergabe installierter Pakete oder gebauter Container den zusätzlichen Lieferumfang gesondert.

Die Projektgrafiken stammen aus den versionierten [Assets](../assets/kern.svg). Das [Banner](../assets/kern-banner.jpg) entspricht `dist/assets/brand/repository.jpg` im [Website-Repository](https://github.com/fabus961/kern-website). Dokumentiere die beiden Commit-IDs gemeinsam. Ein Release-Kandidat erhält einen annotierten Git-Tag `v<version>` im Kern-Repository. Stabile Freigabe, GitHub-Release und Paketveröffentlichung bleiben getrennte Entscheidungen.

## Umstieg auf 1.2.0

1. Sichere offene Programmtexte, Sitzungen und Patchentwürfe vor dem Wechsel. Ab 1.2.0 kannst du den [Arbeitsbereich als Datei](../users/editor.md#einen-arbeitsbereich-wiederherstellen) übertragen. Behalte eine Kopie der bisherigen HTML-Datei. Sprache, Bytecode und Dateiformate von 1.1.0 bleiben lesbar.
2. Prüfe `node cli.mjs --version` und öffne die neue `Kern.html`. Lade die Sitzung und vergleiche Eingaben und Zustand. Lokale automatische Sicherungen gelten für das jeweilige Browserprofil und die Adresse des Editors. Das Verhalten für lokale Dateien hängt vom Browser ab. Verwende für die Übertragung zwischen Geräten und Versionen den Dateiexport.
3. Prüfe beide Sprachen, die [Integration](../users/editor.md#bedienprüfung) und den Offline-Download der synchronisierten Website. Bei einem Rückwechsel exportiere aktuelle Entwürfe zuerst. Version 1.1.0 kennt den neuen Arbeitsbereich und seinen Verlauf nicht.

## Umstieg auf 1.1.0

1. Sichere Programmquellen mit Tests, bestehende Zustandsdateien und die letzte funktionierende Version. Installiere den neuen Stand in einem separaten Verzeichnis. Die lokale Laufzeit braucht Node.js ab 20. Die Python-VM benötigt für ihre Ausführung Python 3 und vorab erzeugten Bytecode.
2. Prüfe mit `node cli.mjs --version` die Paketversion `1.1.0`. Führe zuerst `node cli.mjs test examples/upload.kern.json` und `npm run demo` aus. Teste eigene Regeln mit Mocks, bevor du Dienstzugänge freigibst.
3. Programme `kern:1`, KERN 01 und Sitzungen `kernSession:1` bleiben lesbar. Für bestehende Zustandsdateien `kernState:1` ist kein Konvertierungsschritt erforderlich. Für eine [Instanzbindung](../users/services.md#instanz-und-zustand-prüfen) erst `state-check` ausführen und dann mit `state-migrate` eine neue Datei der Version 2 erstellen.
4. Bei einer Abweichung die Verarbeitung anhalten und auf das vorherige Verzeichnis und die gesicherte Zustandskopie zurückwechseln. Seit der Sicherung übernommene Werte und externe Aktionen separat abgleichen. Bereits ausgeführte Schreibzugriffe nicht automatisch wiederholen.

Als Freigabenachweis dienen die [Prüfläufe des konkreten Commits](https://github.com/fabus961/kern/actions/workflows/verify.yml) einschließlich Node 20, 22 und 24 auf Linux sowie ein frischer Klon unter macOS. Der [Prüfbericht](#quellarchiv-prüfen) gehört zum Archiv. Forschungswerkzeuge und isolierte Sitzungen bleiben experimentell. Eine allgemeine Aussage über die Qualität von Modellantworten und der Betrieb fremder Programme als öffentlicher Dienst sind ausgenommen.

## R-27 · Ein Release pro Funktion

Nutze für jede neue Funktion einen eigenen Merge oder Push nach `main`. Eine kurze, öffentliche Betreffzeile beschreibt, was sich für die Anwender ändert. Bei Pull Requests empfiehlt sich Squash mit diesem Betreff.

| Beispiel | Nächste Version aus 1.3.2 |
| --- | --- |
| `feat(cli): Zeige den Ergebnistyp vor dem Lauf` | 1.4.0 |
| `fix(client): Melde die Position des fehlenden Knotens` | 1.3.3 |
| `feat!: Ersetze einen inkompatiblen Aufruf` | 2.0.0, mit eigener Zeile `BREAKING CHANGE:` und Umstieg im Committext |
| `docs: Ergänze einen Hinweis` | keine Veröffentlichung |

Die [Versionslogik](../../tools/release-step.mjs) erzeugt aus dem Betreff die Versionszeile und den Changelog-Eintrag. Der [Workflow](../../.github/workflows/verify.yml) prüft zuerst den Beitrag und dann den erzeugten Release-Commit. Ein roter Lauf, ein veralteter Commit oder ein ungekennzeichneter Eingriff in die Paketquellen stoppt die Veröffentlichung. Der letzte erreichbare Tag der aktuellen Version bildet die Basis. So geht eine noch unveröffentlichte Funktion bei einem nachfolgenden Dokumentations-Push nicht verloren. Warte vor der nächsten Funktion auf den abgeschlossenen Release. Der Bot pusht ausschließlich vorwärts. Nach seinem eigenen Push startet er [die Prüfungen ausdrücklich neu](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow). Deshalb ist nach einem automatisch versionierten Feature vor dem nächsten Beitrag `git pull --ff-only` nötig.

Für redaktionelle Versionshinweise stattdessen **vor** dem Commit einmal lokal `npm run release:feature -- "Titel" "Beschreibung der Änderung"` ausführen. Für Fehlerkorrekturen und inkompatible Änderungen gibt es `release:fix` und `release:major`. Beschreibe im letzten Fall die Migration und den Rückweg. Nimm die geänderten Dateien einschließlich Versionsnummer, Changelog und Offline-Editor gemeinsam auf. Die CI erkennt die vorbereitete Version und überspringt die automatische Erhöhung.

Das [npm-Paket](https://www.npmjs.com/package/kern-graph) wird aus 13 explizit geprüften Dateien erstellt. Der Veröffentlichungsjob verwendet [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) für `fabus961/kern` und `verify.yml` auf GitHub-gehosteten Runnern. Nur dieser Job erhält `id-token: write`. Keine Registry-Tokens als GitHub-Secrets hinterlegen. Die einmalige Erstveröffentlichung mit persönlicher npm-Anmeldung erfolgt vor der [Einrichtung der Vertrauensbeziehung](https://docs.npmjs.com/cli/v11/commands/npm-trust/).

Nach einer Veröffentlichung vergleicht `node tools/npm-registry.mjs` Version, Repository, SHA-512, Dateiliste und die Inhalte mit dem lokalen Build. Während sich die Registry aktualisiert, wiederholt der Veröffentlichungsjob fünf Minuten lang nur die Lesezugriffe auf Version, `latest` und Archiv. Erst danach erstellt der Workflow den annotierten Tag und das [GitHub-Release](https://github.com/fabus961/kern/releases) mit Changelog, npm-Archiv, Quellarchiv, Offline-Editor, Prüfbericht und SHA-256-Prüfsummen. Eine fehlgeschlagene Veröffentlichung am selben Commit erneut starten. Bei falschem Paketinhalt eine höhere korrigierte Version veröffentlichen. Keine Tags verschieben. Bei einem Rückwechsel lokal mit `npm install kern-graph@VERSION` die letzte geprüfte Version installieren.

Die Hauptwebsite gleicht die stabile Version mit npm und dem GitHub-Release ab. Nach dem Wechsel Installationsbefehl und Versionslinks in beiden Sprachen kontrollieren. Für den separat verwalteten Sites-Spiegel gilt die eigene Veröffentlichung aus dem geprüften Website-Stand.
