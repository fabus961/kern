# Community

[Alle Rollen](../README.md) · [Verhaltenskodex](../../../CODE_OF_CONDUCT.md) · [Beitragsweg](../../../CONTRIBUTING.md)

Du hilfst anderen, eine Beobachtung so einzugrenzen, dass sie sich erklären oder nachstellen lässt. Prüfe bei möglichen Sicherheitsproblemen zuerst den [vertraulichen Meldeweg](../../../SECURITY.md). Bitte bei gewöhnlichen Fragen um ein minimales Beispiel mit erfundenen Daten. Eine vollständige Sitzung kann Eingaben, Antworten und Zustand enthalten.

## Auftrag nach 1.2.0

**[R-04](../../../ROADMAP.md#arbeitsplan-nach-120) · Auswahl und Gegenbeispiele**

Berücksichtige nach Freigabe zur Kontaktaufnahme auch Personen, die heute mit einer Tabelle oder Funktion zufrieden sind. Verwende dieselben offenen Fragen. Bitte um freiwillige Teilnahme, erläutere Verwendung und Löschtermin und sammle keine Dateien der Teams.

**Übergabe** · Übergib Produkt nur die benötigten zusammengefassten Angaben zur Auswahl und zu Gegenbeispielen. Markiere eine einseitige Auswahl. Fehlt die Zustimmung, entfallen Aufzeichnung und Verwendung der Angaben.

[Prüfblätter und Entscheidungsregeln](../../decisions/research-plan.md) · [Weitere Aufträge](../README.md#aufträge-nach-120)

## Beispiel für eine Rückfrage

„Wieso steht der Zähler nach jedem Start wieder auf eins?“ Kläre, ob die Person den Editor oder die CLI verwendet und ob der Zustand zwischen den Läufen gespeichert wurde. Für die CLI lässt sich das erwartete Verhalten ohne echten Dienst zeigen.

```sh
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json
npm run demo
```

Der erste Aufruf startet bei den im Programm festgelegten Werten. Die [Demo](../../../tools/demo.mjs) verwendet für zwei Läufe dieselbe temporäre Zustandsdatei. Dadurch steigt `runs` von 1 auf 2.

Bei erwarteter Funktion verweise auf den [Leitfaden](../../users/README.md). Bei einer Abweichung gib Version, Umgebung, Befehl, erwarteten Wert und bereinigtes Ergebnis an [QA](../qa/README.md) weiter. Wiederkehrende Missverständnisse sind ein Anlass, mit der [Dokumentation](../documentation/README.md) ein Beispiel für die Fehlersuche zu ergänzen.
