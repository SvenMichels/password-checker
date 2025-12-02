# Development Notes

Projektstruktur (Kurz)
- `src/main.ts` — App bootstrap
- `src/app/app.ts` — Root component
- `src/app/pages/password-checker` — Password checker component + helpers

Wichtige Patterns
- ChangeDetectionStrategy.OnPush in UI Komponenten
- Signals / Reactive Forms für lokale State
- Pure helper-Funktionen für Logik sind testbar

Tests
- Unit-Tests verwenden `vitest` (devDependency)
- Score-Logik wurde in `password-score.ts` ausgelagert für einfache Tests

CI-Vorschlag
- `npm ci` → `npm run test:unit` → `npm run build`

Tipps bei Problemen
- TypeScript: `tsc --noEmit` ausführen, um Compiler-Fehler zu sehen
- Vitest: `npx vitest` im Projektordner

