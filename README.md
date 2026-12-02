# Architektur-Portfolio — `portfolio.arcfield.studio`

Statische GitHub-Pages-Projektseite für das Architektur-Portfolio von Nico Stolle / Arcfield Studio. Enthält `index.html`, `styles.css`, `privacy.html`, `impressum.html`, `CONTENT.md`, `CNAME` und sechs Projektaufnahmen in `assets/`.

Kein Build-Schritt, kein CDN, keine externen Fonts, keine Formulare. Die Portfolio-Texte und ihre belegbaren Grundlagen sind in `CONTENT.md` gesammelt. Der veröffentlichte Google-Sites-Link ist ein eingebetteter Inhalt, dessen Text beim Abruf nicht verfügbar war; der Quellenhinweis in `CONTENT.md` macht diese Einschränkung transparent.

---

## Deployment

Die Website ist im öffentlichen Repo **`arcfieldstudio/portfolio`** auf GitHub Pages veröffentlicht. Pages baut den Branch `main` aus dem Repository-Root; HTTPS ist aktiviert.

Die Domain verwendet folgenden DNS-Eintrag bei Name.com; vorhandene MX-/TXT-Records (Zoho-Mail) bleiben davon unberührt:

| Typ | Host / Name | Ziel / Antwort |
|---|---|---|
| `CNAME` | `portfolio` | `arcfieldstudio.github.io` |

Updates können aus diesem Checkout mit `git add`, `git commit` und `git push origin main` veröffentlicht werden. GitHub Pages startet danach automatisch einen neuen Deploy.

Die geschäftliche Kontaktadresse ist **hello@arcfield.studio**; sie ist auf Portfolio, Datenschutz und Impressum verwendet.

---

## Vor weiterer Bewerbung aktualisieren

- [ ] `privacy.html` und `impressum.html`: die Anschrift-Platzhalter durch die ladungsfähige Anschrift ersetzen.
- [ ] `impressum.html`: Register- und USt-IdNr.-Angaben prüfen; nicht zutreffende Zeilen entfernen.
- [ ] `index.html`: OG-Bild und Kontaktlinks aktuell halten.
- [ ] Die veröffentlichte Textfassung in `CONTENT.md` mit den Originalunterlagen abgleichen.

---

## 5. Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Portfolio: Navigation, Hero, Profil, sechs Projekte, Kurzliste, IGA-Modell, Studium, Werkzeuge, Kontakt, Modal |
| `styles.css` | Light-Design-Tokens, responsive Komponenten, Accessibility (Skip-Link, Fokus, `prefers-reduced-motion`) |
| `privacy.html` | Zweisprachige Datenschutzerklärung (DE/EN-Umschalter), statische Seite ohne Formulare |
| `impressum.html` | Impressum gemäß § 5 DDG in der Light-Shell |
| `CONTENT.md` | Reine Textfassung der Portfolio-Inhalte und Quellenhinweis |
| `CNAME` | Custom Domain `portfolio.arcfield.studio` |
| `assets/*.jpg` | Die sechs vorhandenen Projektaufnahmen (unverändert) |
