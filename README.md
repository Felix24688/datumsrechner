# WOrLdBEReiser Datumsrechner (PWA)

Ein moderner, aufgeräumter Datumsrechner im dunklen WOrLdBEReiser-Design als offline-fähige Progressive Web App (PWA).

## Funktionen
- **Zeitspanne zwischen zwei Daten:**
  - Startdatum ist automatisch mit dem heutigen Datum vorausgefüllt und frei bearbeitbar.
  - Ausgabe der exakten Anzahl **Tage** (ohne Uhrzeit, reine Kalendertage).
  - Zusätzliche Aufschlüsselung in **Wochen** (inkl. Resttage & Dezimalwert) und exakte **Kalendermonate** (inkl. Resttage & Jahre bei > 12 Monaten).
  - **Wochentage** und Kalenderwochen (KW) werden direkt bei beiden Daten sowie in der Ergebnisübersicht angezeigt.
  - Schnelles Tauschen von Start- und Zieldatum sowie Kopierfunktion.
- **Tage auf ein Datum rechnen:**
  - Beliebige Anzahl an Tagen auf ein Ausgangsdatum (Standard: heute) **addieren** oder **abziehen**.
  - Direkte Ausgabe des Ergebnisdatums inklusive **Wochentag** und Kalenderwoche.
  - Schnellauswahl-Buttons (7, 14, 30, 90, 180, 365 Tage).
- **PWA & Offline-Support:**
  - Installierbar auf iPhone, Android und Desktop („Zum Home-Bildschirm“) mit WOrLdBEReiser-App-Icon.
  - Vollständig offline nutzbar über Service Worker (`public/sw.js`) inkl. **„App aktualisieren“**-Button für sofortige Updates im Standalone-Modus.

## Lokal starten
```bash
npx -y firebase-tools@latest emulators:start --only hosting
```

## Live-URL & Firebase Hosting
- **Firebase-Projekt:** `datum-worldbereiser`
- **Firebase Hosting URL:** https://datum-worldbereiser.web.app
- **Custom Domain:** https://datum.worldbereiser.de

### Neu deployen
```bash
npx -y firebase-tools@latest deploy --only hosting
```
