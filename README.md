# Thai-Lern-App

Eine browserbasierte Thai-Lern-App mit Karteikarten, Quiz, Schreibübungen, Hörübungen, Tonübungen, Statistik, Lernzielen und adaptivem Wiederholen.

## Funktionen

- **Karteikarten** mit Wischgesten: rechts für „gewusst“, links für „nicht gewusst“, oben für „schwer“
- **Quiz** mit Fragen in beide Richtungen: Thai zu Deutsch und Deutsch zu Thai
- **Schreiben** mit Schreibfläche, ausblendbarem Vorbild und Kontrolle per Thai-Eingabe
- **Hören** mit Sprachausgabe über die Browser-Sprachsynthese
- **Töne** mit den fünf Thai-Tönen, Beispielwörtern und einem Ton-Quiz
- **Themenauswahl** für Begrüßung, Essen, Familie, Zahlen & Zeit, Reisen und Alltag
- **Adaptives Abfragen** über eine Leitner-artige Wiederholungslogik
- **Statistik** mit Trefferquote, Verlauf der letzten sieben Tage und Kategorien
- **Lernziele** mit einstellbarem Tagesziel und Meilensteinen
- **Regler für die Schriftgröße** sowie lokale Speicherung von Fortschritt und Einstellungen

## Schnellstart auf einem Computer

Voraussetzungen:

- Node.js 18 oder neuer
- Ein moderner Browser mit JavaScript, Canvas und Pointer Events
- Keine npm-Abhängigkeiten; ein `npm install` ist nicht erforderlich

Repository klonen und App starten:

```bash
git clone https://github.com/vff7bnkfmc-cyber/Thai-lern-App.git
cd Thai-lern-App
npm start
```

Öffne anschließend [http://127.0.0.1:8080](http://127.0.0.1:8080) im Browser auf **demselben Computer**.

Der mitgelieferte Server lauscht ausschließlich auf `127.0.0.1` und ist für die lokale Nutzung gedacht.

### Hinweis für iPhone und andere Geräte

`127.0.0.1` bezeichnet immer das Gerät, auf dem der Browser geöffnet wird. Die Adresse funktioniert daher nicht vom iPhone aus auf den Server des PCs.

Für die Nutzung auf einem anderen Gerät wird ein separates Hosting-Setup benötigt. Der lokale Server in diesem Repository ist nicht für eine öffentliche Bereitstellung gedacht.

## Tests und Syntaxprüfung

```bash
npm run check
npm test
```

`npm run check` prüft die JavaScript-Syntax. `npm test` führt aktuell fünf Tests für Lernlogik und Datenintegrität aus.

GitHub Actions führt beide Prüfungen automatisch bei Pull Requests und auf `main` aus. Der Workflow liegt in [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Bedienung

1. Wähle auf der Übersicht die gewünschten Themen aus.
2. Starte Karteikarten oder ein Quiz.
3. Decke bei Karteikarten die Antwort auf und bewerte sie per Wischgeste oder Button.
4. Passe Schriftgröße und adaptives Wiederholen über das Zahnrad-Symbol an.
5. Verfolge Fortschritt und Tagesziele in den jeweiligen Bereichen.
6. Setze Statistik und Lernfortschritt bei Bedarf über den Button in der Statistik zurück.

## Daten und Audio

Fortschritt, Statistik und Einstellungen werden ausschließlich im `localStorage` deines Browsers gespeichert. Es werden keine Daten über dein Lernen an einen Server übertragen.

Für Hör- und Tonübungen verwendet die App die Sprachsynthese des Browsers. Für eine möglichst natürliche thailändische Aussprache wird eine installierte Thai-Stimme (`th-TH`) benötigt. Ohne Sprachausgabe zeigt die App die Lösung an.

## Projektstruktur

- `index.html` – App-Grundgerüst
- `styles.css` – responsives Design
- `app.js` – Oberfläche und Interaktionen
- `data.js` – Vokabeln, Themen und Tonbeispiele
- `logic.js` – adaptive Wiederholung und Statistiklogik
- `server.mjs` – kleiner lokaler Static-Server
- `tests/logic.test.mjs` – Tests für Scheduler und Statistik
- `tests/data.test.mjs` – Tests für Vokabeln, Themen und Tonbeispiele
- `.github/workflows/ci.yml` – automatische Syntax- und Testprüfung
