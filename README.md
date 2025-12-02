# Password Checker

A small Angular project for live analysis of password strength with an optional check against the "Have I Been Pwned" (k-anonymized) database.

In short: the project provides a `PasswordChecker` component that applies length and character variety rules and can check passwords against breach databases.

Prerequisites
- Node.js 18+ (recommended)
- npm (matching the Node.js version)

Quick start

1) Install dependencies
```powershell
npm ci
```

2) Start local dev server
```powershell
npm start
```

3) Run unit tests
```powershell
npm run test:unit
```

Important commands
- npm start — starts the Angular dev server
- npm run build — creates a production build
- npm run test:unit — runs unit tests (Vitest)
- npm run test:unit:watch — watch mode for unit tests

Security note
- The project uses `crypto.subtle` to hash passwords locally before sending parts of the hash to the HIBP API. Never send raw passwords to third-party services.

Project structure (excerpt)
- src/app/pages/password-checker — password analysis tools and UI

Contributing
See `CONTRIBUTING.md` for local development, testing and pull request guidelines.

License
MIT — see LICENSE
