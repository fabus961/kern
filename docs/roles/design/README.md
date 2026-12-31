# Design

[Alle Rollen](../README.md) · [Oberfläche](../../../web/index.html) · [Gestaltung](../../../web/style.css) · [Frontend](../frontend/README.md)

Du sorgst dafür, dass sich Datenfluss, Ausgaben, Fehlermeldungen und gespeicherter Zustand bereits beim ersten Versuch unterscheiden lassen. Beschreibe eine Änderung am konkreten Bedienweg und mit den betroffenen Daten.

## Auftrag nach 1.2.0

**[R-08](../../../ROADMAP.md#arbeitsplan-nach-120) · Beobachtungsbogen zur Fehlfreigabe**

Probiere die [Zuteilung und Zeitwertung](../../decisions/rehearsals.md#r-08--prüfsitzungen-simulieren) mit Übungsdaten aus. Erstelle zwei gleich schwere Pakete mit passenden korrekten und fehlerhaften Änderungen. Lose die vier Reihenfolgen gleichmäßig zu. Erkläre beide Werkzeuge gleich lang. Vermeide Hinweise zur Lösung und halte Hilfe oder Abbruch fest.

**Übergabe** · Gib der Methodenprüfung die Entscheidungen pro Person und Reihenfolge. Unterscheide Fehlfreigabe, falsche Ablehnung und fehlende Entscheidung. Übergib Frontend die erste beobachtete Hürde mit einem nachstellbaren künstlichen Fall.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Kern in Medien und auf GitHub

Die gemeinsamen Vorgaben und Vektordateien findest du im [Markenhandbuch](https://github.com/fabus961/kern-website/tree/main/docs/brand) und auf der [Markenseite](https://kern-graph.fabus961.chatgpt.site/marke/). Bearbeite den Bannerentwurf im Website-Repository. Übernimm danach die exportierte Datei `dist/assets/brand/repository.jpg` unverändert als [README-Banner](../../assets/kern-banner.jpg). Die [Demo-Grafik](../../assets/kern.svg) enthält den Datenfluss aus der Terminal-Demo. Prüfe Zahlen und Beschriftungen mit `npm run demo`, wenn du die Demo änderst.

## Beispiel für eine Abnahme auf schmalen Bildschirmen

Prüfe den API-Monitor im gebauten [Editor](../../../Kern.html) bei 390 und 1280 Pixeln Fensterbreite. Nutze anschließend die Tastatur und vergrößere die Browseransicht auf 200 Prozent.

| Handlung | Beobachtbares Ziel |
| --- | --- |
| Programm wechseln | Die Auswahl bleibt lesbar und der Fokus sichtbar. |
| **Laufzeit** öffnen und ausführen | Vorschau und übernommener Wert lassen sich auch ohne Farbwahrnehmung unterscheiden. |
| JSON unvollständig machen und **Ausführen** wählen | Die Meldung benennt den fehlerhaften Bereich und lässt sich vollständig lesen. |
| JSON korrigieren, Dialog **Bytecode** öffnen und schließen | Die Aktionen sind mit der Tastatur erreichbar. Der Fokus kehrt zur Oberfläche zurück. |

Erzeuge nach Änderungen an den Vorlagen mit `npm run build` eine aktuelle Datei. Halte Browser, Fensterbreite, Zoom und betroffenen Schritt fest. Verwende in Bildschirmaufnahmen nur Beispieldaten.

Übergib Abweichungen mit diesen Angaben an [Frontend](../frontend/README.md). Neue Beschriftungen oder veränderte Bedienwege gehören auch in die [Nutzeranleitung](../../users/README.md) und in die manuelle Abnahme der [Qualitätssicherung](../qa/README.md).
