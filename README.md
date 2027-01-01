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

## Start

Voraussetzung ist Node.js 18 oder neuer. Es sind keine npm-Abhängigkeiten zu installieren.

```bash
npm start
```

Öffne anschließend [http://127.0.0.1:8080](http://127.0.0.1:8080) im Browser. Der Server lauscht nur auf dem lokalen Loopback.

Du kannst die statischen Dateien auch mit einem anderen lokalen Webserver ausliefern.

## Tests und Syntaxprüfung

```bash
npm test
npm run check
```

## Bedienung

1. Wähle auf der Übersicht die gewünschten Themen aus.
2. Starte Karteikarten oder ein Quiz.
3. Decke bei Karteikarten die Antwort auf und bewerte sie per Wischgeste oder Button.
4. Passe Schriftgröße und adaptives Wiederholen über das Zahnrad-Symbol an.
5. Verfolge Fortschritt und Tagesziele in den jeweiligen Bereichen.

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
- `tests/` – Tests für die Lernlogik
