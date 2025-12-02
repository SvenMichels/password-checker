# Password Checker

Ein kleines Angular-Projekt zur Live-Analyse von Passwortstärke inklusive einer optionalen Prüfung gegen die "Have I Been Pwned"-Datenbank (k‑anonymisierte Abfrage).

Kurz: Das Projekt zeigt eine Komponente `PasswordChecker`, die Längen- und Zeichenvielfaltsregeln anwendet und Passwörter gegen Breach-Datenbanken prüft.

Voraussetzungen
- Node.js 18+ (empfohlen)
- npm (passend zur Node-Version)

Schnellstart

1) Abhängigkeiten installieren
```powershell
npm ci
```

2) Lokalen Dev-Server starten
```powershell
npm start
```

3) Unit-Tests ausführen
```powershell
npm run test:unit
```

Wichtige Befehle
- npm start — startet Angular Dev Server
- npm run build — produziert ein Produktions-Build
- npm run test:unit — führt Unit-Tests (Vitest) aus
- npm run test:unit:watch — Watch-Modus für Unit-Tests

Sicherheitshinweis
- Das Projekt verwendet `crypto.subtle` zum lokalen Hashen von Passwörtern bevor Teile des Hashes an die HIBP-API gesendet werden. Niemals die rohen Passwörter an entfernte Dienste senden.

Projektstruktur (auszugsweise)
- src/app/pages/password-checker — Passwort-Analysetools und UI

Mitwirken
Siehe `CONTRIBUTING.md` für Hinweise zur lokalen Entwicklung, Tests und Pull-Request-Workflow.

Lizenz
MIT — siehe LICENSE

