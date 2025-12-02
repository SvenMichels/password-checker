# Usage

Dieses Dokument erklärt, wie man die `PasswordChecker`-Komponente nutzt und was geprüft wird.

Starten
- `npm start` und öffne `http://localhost:4200`.

UI
- Eingabefeld: Tippe ein Passwort ein.
- Live-Feedback: Länge, Klein-/Großbuchstaben, Zahlen, Symbole und ob das Passwort in einer bekannten Datenbank gefunden wurde.

Was geprüft wird
- Mindestlänge (12 Zeichen wird als `minLength` betrachtet)
- Vorhandensein von Kleinbuchstaben, Großbuchstaben, Zahlen und Symbolen
- Breaches: Lokales SHA-1 Hashing und K-Anonymität Anfrage an HIBP

Sicherheit
- Das Projekt hasht das Passwort lokal mit SHA-1 bevor es eine k‑anonymisierte Anfrage an HIBP macht. Keine Rohpasswörter werden an Dritte gesendet.

Limitierungen
- `crypto.subtle` wird in einigen älteren Browsern nicht unterstützt.
- HIBP API kann Rate-Limits haben; Tests sollten die API mocken.

