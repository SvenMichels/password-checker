# Contributing

Danke für dein Interesse am Projekt! Bitte folge diesen Schritten, um lokal Änderungen zu entwickeln und Tests auszuführen.

Entwicklungs-Setup

1. Clone das Repository
2. Installiere Abhängigkeiten
```powershell
npm ci
```

3. Lokalen Dev-Server starten
```powershell
npm start
```

Tests
- Unit‑Tests: `npm run test:unit`
- Watch Mode: `npm run test:unit:watch`

Pull-Request-Checklist
- Code compiliert mit `npm run build`
- Unit-Tests laufen lokal grün
- Änderungen sind dokumentiert oder `README.md`/`docs/*` wurden angepasst

Coding Guidelines
- TypeScript strict
- Komponenten klein und fokussiert
- Pure helper-Funktionen sind testbar ausgelagert
- Keep accessibility in mind (labels, ARIA, focus management)

