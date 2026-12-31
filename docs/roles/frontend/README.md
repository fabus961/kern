# Frontend

[Alle Rollen](../README.md) · [Editorlogik](../../../web/app.js) · [HTML-Vorlage](../../../web/index.html) · [Styles](../../../web/style.css)

Du verbindest Editor, Graph, Protokoll und Laufzeit. Bearbeite die Quellen in `web/`. Der [Build](../../../tools/build.mjs) erzeugt daraus die eigenständig nutzbare HTML-Datei und bindet Beispiele und Modellanleitung ein.

## Auftrag nach 1.2.0

**[R-08](../../../ROADMAP.md#arbeitsplan-nach-120) · Reproduzierbarer Prüfablauf**

Prüfe die [isolierte Prüfübung](../../decisions/rehearsals.md#prüfübung-im-browser) mit `node tools/browser/review.mjs` offline und mit der Website-URL als Argument online. Stelle eine feste Editorversion mit denselben Aufgaben online und offline bereit. Prüfe, ob betroffene Ausgaben, Folgezustand, Testergebnis und Zurücksetzen per Tastatur und Screenreader erreichbar sind. Entferne Hinweise auf versteckte Fehler aus den Aufgaben.

**Übergabe** · Gib Design Version, Bedienfolge und bekannte Hürden. Protokolliere keine Programme oder Nutzungsdaten im Hintergrund. Bei abweichenden Inhalten, verlorener Eingabe oder fehlendem Fokus korrigiere zuerst den Ablauf und kennzeichne betroffene Sitzungen.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Vorschau und Ausführen unterscheiden

Prüfe am API-Monitor, wann `execute` die Werte in `texts.context` ändert. Eine automatische Vorschau darf die Zähler nicht weiterstellen. Ein Klick auf **Ausführen** übernimmt bei erfolgreicher Berechnung und bestandenen Tests genau einen Folgezustand.

```sh
npm run build
node --test test/editor.test.mjs
```

Öffne anschließend [Kern.html](../../../Kern.html) lokal. Prüfe beim Monitor unter **Laufzeit**, dass `runs` vor dem ersten Klick 0 und danach 1 ist. Wechsle zwischen Datenfluss und Protokoll. Der Wert muss 1 bleiben. Teste **Startwerte** und kontrolliere das erneute Laden einer zuvor exportierten Sitzung ausschließlich mit Beispieldaten.

Die [Editortests](../../../test/editor.test.mjs) simulieren Bedienelemente. Prüfe Fokus, Scrollen und Darstellung im Browser mit [Design](../design/README.md). Ändern sich Schaltflächen, Dateiformate oder Speicherzeitpunkte, aktualisiere den [Nutzerleitfaden](../../users/README.md) und ergänze den Ablauf im Test.
