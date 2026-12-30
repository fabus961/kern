# ADR-007 · Isolierter lokaler Ausführungsversuch

**Betriebsmodell vor dem Versuch** · Ein vertrauenswürdiger lokaler Prozess richtet genau eine Programminstanz pro Mandant ein. Er gibt dem Aufrufer nur den zugehörigen Handle. Ein Auftrag übergibt JSON-Text, keine Pfade, Schlüssel, URLs oder JavaScript-Funktionen. Anstelle eines Netzwerkdienstes testen wir die Ausführungsgrenze im Prozess. Jeder Aufruf erhält eine frische QuickJS-Instanz in WebAssembly in einem eigenen Node-Worker. Das normale Paket, der Editor und die CLI bleiben unabhängig davon.

**Bedrohungen und Grenzen**

- Fremde Programme und Eingaben können ungültig sein, viel Rechenzeit verbrauchen oder viele Daten erzeugen. Größenlimits vor Übergabe, ein externes Zeitlimit, Worker-Abbruch und Grenzen für Interpreter-Heap, Stack und Node-Heap wirken zusätzlich zu den Kern-Grenzen. Sie sind keine Obergrenze für den gesamten Speicherverbrauch des Betriebssystems.
- Der Gast bekommt keine Hostfunktionen für Netzwerk, Prozesse, Umgebungsvariablen oder Dateien. Kern erhält nur den bei Einrichtung kopierten Mock. Programmdaten gelangen als String in den Interpreter. Ein separater interner Prüfhelfer für Experimente darf auch JavaScript im Gast ausführen. Er ist kein Teil der Mandantenschnittstelle.
- Ein Mandant kann weder den Schlüssel zum Zustand noch einen fremden Handle als JSON übergeben. Ein Handle erlaubt nur einen laufenden Auftrag. Der Host übernimmt den Folgezustand erst nach erfolgreicher Rückgabe und dem Ende des Workers. Abbruch verwirft den temporären Speicher. Es entstehen keine Arbeitsdateien.
- Host, Node, WebAssembly-Laufzeit, QuickJS und ihre Lieferkette gehören zur Vertrauensbasis. Für einen öffentlichen Betrieb fehlen unabhängige Prüfung, Betriebssystem-Isolation, Identitätsprüfung und globale Lastbegrenzung. Keine echten Geheimnisse oder Dienste in diesem Versuch.

## Nachvollziehen

Im Projektordner `npm ci --prefix tools/isolation --ignore-scripts` und `node tools/isolation/verify.mjs` ausführen. Nur die Installation braucht den Paketbezug. [Prüfung](../../tools/isolation/verify.mjs) und [Dienst](../../tools/isolation/service.mjs) laufen danach offline.
