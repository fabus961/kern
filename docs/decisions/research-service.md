# Die Erhebung vorbereiten

[Roadmap](../../ROADMAP.md) · [Bisherige Befunde](research-status.md) · [Gesprächsleitfaden](needs.md) · [Prüfübung](rehearsals.md)

**R-14 · Abgrenzung**. Kern 1.2.0, Editor und lokale Prüfübung bleiben ohne Erhebung. Die öffentliche Vorschau verarbeitet Beispiele im Tab. Der separate Dienst dient ausschließlich der synthetischen Generalprobe. Auch ein vollständiger Durchlauf zählt für keine Entscheidung über den Nutzen.

## Aufgaben und Abnahme

| Schritt | Verantwortung | Nachweis |
| --- | --- | --- |
| R-14 | Produkt, Methoden, Datenschutz | Zwecke, Risiken und Sperren vorab beschreiben |
| R-15 | Betrieb | Getrennte Datenbank, versionierte Migrationen, gesperrter Start |
| R-16 | Sicherheit und Community | Einwilligung, befristete Einladung, Widerruf, Mehrfachsendung und Abbruch prüfen |
| R-17 | Website und Barrierefreiheit | Deutsche und englische Wege einschließlich Datenschutz auf schmalen Bildschirmen mit Tastatur prüfen |
| R-18 | Methoden | Acht synthetische Plätze, ausbalancierte Zuteilung, getrennte Übung, Zeitablauf und erneuter Aufruf |
| R-19 | Betrieb | Studienleitung darf Einladungen und Pausen verwalten. Analyse erhält nur Auswertungen. Beide brauchen zwei Faktoren. |
| R-20 | Methoden | Versionierten Bericht aus abgeschlossenen Fällen reproduzieren. Fehlende Fälle, Gegenbeispiele und Widerrufe berücksichtigen. |
| R-21 | Betrieb und Datenschutz | Fristen, verschlüsselte Sicherung und Wiederherstellung mit erneuter Löschung prüfen |
| R-22 | Sicherheit und Qualität | Negative API-Tests und vollständige Browserprobe auf einer leeren Testinstallation |
| R-23 | Projektverantwortung | Freigaben separat dokumentieren. Unvollständige Prüfung sperrt die Erhebung. |
| R-24 | Redaktion, unabhängige Prüfung | Grenzen der bisherigen Messungen auf der Website zeigen. Keine automatische Veröffentlichung. |
| R-25 | Betrieb | Getrennten Einstieg ausliefern und MySQL-Migration ohne Altdaten prüfen. |
| R-26 | Betrieb und Sicherheit | Serverprozess, Datenbank, Zwei-Faktor-Anmeldung, Abmeldung und gesperrten Start am Ziel prüfen. |

## Welche Frage gehört wohin?

- **Bedarf**. Nach der letzten Regeländerung und den vier Wochen davor fragen, ohne Kern vorzuführen. Nur feste Kategorien und begrenzte ganze Zahlen. Freie Selbstauskünfte bleiben explorativ. Für R-04 zählen ausschließlich fünf moderierte Gespräche über mindestens zwei Teams gemäß Leitfaden. Eine Einladung allein belegt kein Gespräch.
- **Feedback**. Bereich, Verständlichkeit und Hindernis getrennt vom Bedarf erfragen. Keine Rückschlüsse auf Fehlfreigaben, keine Verknüpfung über Sitzungen hinweg.
- **Prüfen**. Nur mit Einladung. Zwei Verfahren, beide Reihenfolgen, zwei Aufgabensätze. Zeiten, Hilfe, Übung, Begründung und Abbruch getrennt ausweisen. Die öffentlichen Aufgaben sind verbraucht. Vor R-08 braucht es einen bestätigten Einsatzfall, neue verdeckte Aufgaben und unabhängig berechnete Sollwerte.

## Bedrohungen und Grenzen

1. **Rückschluss auf Personen**. Keine Namen, Kontakte, Originalprogramme, Freitexte, Dateien oder Browserkennungen. Einladungsverteilung getrennt halten. Auch Kategorien, Uhrzeiten und Teamkürzel können identifizieren. Pseudonyme bleiben schutzbedürftig. Die Redaktion prüft Zusammenfassungen auf kleine Gruppen und Differenzen zu früheren Veröffentlichungen.
2. **Fremde Eingaben und Wiederholung**. Exakte Feldlisten, begrenzte Größen und Raten, gleiche Herkunft, keine Zugangscodes in URLs. Einmalcodes nur als Prüfsummen speichern. Sitzung und Studienfortschritt auf dem Server prüfen. Keine Antwort darf die Zuteilung oder Messzeit bestimmen.
3. **Zugriff und Verlust**. Keine Antwortprotokolle, auch am Proxy. Verschlüsselter Transport und verschlüsselte Datenträger vor externem Betrieb. Getrennte Rollen, kurzlebige Sitzungen, Schlüssel außerhalb von Git. Bei Verdacht pausieren, Zugänge sperren, betroffene Daten und Meldebedarf durch Verantwortliche prüfen. Widerruf weiterhin ermöglichen.
4. **Aufbewahrung**. Zielwerte für die Probe sind 24 Stunden für Abbrüche, höchstens 90 Tage nach Ende für abgeschlossene Daten und sieben Tage für Sicherheitsereignisse. Löschungen vor Wiederanlauf aus Sicherungen erneut anwenden. Exporte in die Fristen einbeziehen.
5. **Start**. Vor echten Daten Verantwortliche, Zweck, Rechtsgrundlage, Einwilligungstext, Kontakt und Rechte, Empfänger, Hosting, Löschfristen, Auftragsverarbeitung und Risiken prüfen. Dazu dokumentierte Wiederherstellung, Sicherheitsprüfung, fachliche Freigabe und ausdrückliche Startentscheidung für genau eine Protokollversion. Die technische Probe erteilt keine dieser Freigaben.

## R-25 · Hosting und MySQL

Der [Studieneinstieg](https://research.kern-artificial.dev/) ist in [zwei Sprachen](https://research.kern-artificial.dev/en/) für die Vorschau vorgesehen. Er verweist auf die Übungen, Befunde und Hinweise zum Datenschutz. Die statische Seite speichert keine Antworten. Verantwortlich ist dieselbe Stelle wie im [Impressum](https://kern-graph.fabus961.chatgpt.site/impressum/). Datenschutzanfragen gehen an [research@kern-artificial.dev](mailto:research@kern-artificial.dev). Bitte keine Antworten, Zugangsdaten oder Löschcodes per E-Mail senden.

Die lokale Generalprobe verwendet MySQL 8.4 und InnoDB. Die Umstellung übernimmt keine Altdaten. Im Test bleiben wiederholte Migrationen ohne Einfluss auf den Studienstatus. Die Probe prüft parallele Anmeldungen, Einmalcodes, Fristen und die Wiederherstellung nach Widerruf. Die Freigabe am Zielsystem ist ein eigener Schritt. Zugangsdaten bleiben außerhalb von Git und öffentlich ausgelieferten Ordnern.

## R-26 · Getrennter Node.js-Dienst

Der [Status des Dienstes](https://research.kern-artificial.dev/healthz) zeigt die technische Bereitschaft und die Sperre für echte Daten. Die Einrichtung auf der Subdomain wurde mit Node.js 24 und einem eigenen MySQL-Schema geprüft. Alle drei Studien waren pausiert. Beide Rollen konnten sich mit Schlüssel und Einmalcode anmelden. Die Sitzungscookies waren auf HTTPS beschränkt und nach der Abmeldung ungültig. Es wurden keine Studienantworten am Ziel eingegeben.

Die Konfiguration liegt in der Node.js-Umgebung des Hosters. Passwort und Schlüsselmaterial werden als getrennte Secrets verwaltet. Der Webserver liefert nur den öffentlichen Unterordner und die vorgesehenen Anwendungsrouten aus. Der Modus `closed` sperrt neue Starts und Abgaben. Der [Löschcode](https://research.kern-artificial.dev/forschung/datenschutz/) bleibt nutzbar. Tests mit vollständigen Durchläufen erfolgen auf einer isolierten Datenbank. Die Wiederherstellung am Ziel und die unabhängigen Prüfungen aus R-23 bleiben offen.

## Stand der Umsetzung

Die [deutsche Vorschau](https://kern-artificial.dev/forschung/) und [englische Vorschau](https://kern-artificial.dev/en/research/) laufen auf beiden Website-Domains. Die acht Unterseiten für Übung und Datenschutz stehen außerhalb der Sitemap. Die Formulare schicken keine Antworten. Die [Quellen](https://github.com/fabus961/kern-website/blob/main/tools/research.mjs) und die [Browserprüfung](https://github.com/fabus961/kern-website/blob/main/tools/research-browser.mjs) sind von der lokalen Studie getrennt.

**R-15 bis R-20** · Der lokale Docker-Test im Projekt `kern-research` benötigt als Nachbarn `kern-website`. In einem leeren Testsystem mit Node ab 24.12 und Docker Compose startet die Generalprobe mit den folgenden Befehlen. Keine echten Zugangsdaten oder Eingaben verwenden.

```sh
cd kern-research
npm ci
node init.mjs
docker compose up -d --wait db
npm run migrate
npm run gate
npm test
npm run drill
npx playwright install --only-shell chromium firefox
npm run e2e
npm run e2e:hosted
```

Beide Browsertests laufen auf Loopback. Der zweite prüft die eigenständige Node.js-Anwendung über einen lokalen HTTPS-Proxy. Die API schreibt nach Zustimmung zu `demo-1` in MySQL. Die Studien beginnen pausiert. Das Dashboard unterscheidet Leitung und Analyse mit getrennten Schlüsseln und Einmalcodes. Das öffentliche Aufgabenmaterial von R08-2 ist im Dienst eingebettet. `kern-report-1` ist ein interner JSON-Bericht ohne Einzeldatensätze. Die technische Probe misst ab der Anforderung des Blatts, einschließlich Übertragungszeit. Für einen Feldvergleich muss die Abweichung vom Zeitpunkt der Anzeige vorab beurteilt werden.

**R-21 und R-22** · Die lokale Wiederherstellung aus dem verschlüsselten Archiv behielt genau eine von drei synthetischen Teilnahmen mit ihrer Antwort. Ein Widerruf und eine abgelaufene Sitzung blieben ausgeschlossen. Der Browsertest in Chromium und Firefox durchlief Bedarfsbogen, Feedback, acht Plätze, 16 Übungen und 64 Entscheidungen. Durchgängiges Freigeben ergibt acht kritische Fehlfreigaben mit Kern. Das erwartete negative Signal wurde erkannt. Nach dem ersten Widerruf fehlten acht Entscheidungen, nach allen Widerrufen waren beide Fachtabellen leer.

**R-23 und R-24** · Die technische Startsperre verweigert echte Daten. Die menschliche Freigabe, Prüfung am Zielsystem und unabhängige Replikation stehen aus. Die [öffentliche Auswertung](https://kern-artificial.dev/forschung/#results) beruht auf dem dokumentierten Pilotversuch und gekennzeichneten synthetischen Kontrollen. Es gibt keine automatische Veröffentlichung von Dashboard-Daten.
