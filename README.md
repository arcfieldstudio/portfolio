# Architektur-Portfolio — `portfolio.arcfield.studio`

Statische GitHub-Pages-Projektseite für das Architektur-Portfolio von Nico Stolle / Arcfield Studio. Enthält `index.html`, `styles.css`, `privacy.html`, `impressum.html`, `CONTENT.md`, `CNAME` und sechs Projektaufnahmen in `assets/`.

Kein Build-Schritt, kein CDN, keine externen Fonts, keine Formulare. Die Portfolio-Texte und ihre belegbaren Grundlagen sind in `CONTENT.md` gesammelt. Der veröffentlichte Google-Sites-Link ist ein eingebetteter Inhalt, dessen Text beim Abruf nicht verfügbar war; der Quellenhinweis in `CONTENT.md` macht diese Einschränkung transparent.

---

## 1. Repo anlegen und Dateien hochladen

1. Im öffentlichen Repo **`arcfieldstudio/portfolio`** alle Dateien dieses Ordners in den Branch **`main`** hochladen bzw. pushen:
   ```powershell
   git init
   git add .
   git commit -m "Portfolio: statische Arcfield-Light-Site"
   git remote add origin https://github.com/arcfieldstudio/portfolio.git
   git push -u origin main
   ```
3. Prüfen, dass `assets/` mit den sechs JPGs vollständig übertragen wurde (Dateinamen beibehalten).

---

## 2. GitHub Pages aktivieren

1. Im Repo: **Settings → Pages**.
2. **Build and deployment → Source: Deploy from a branch**.
3. **Branch: `main`**, Ordner **`/ (root)`**, danach **Save**.
4. **Enforce HTTPS** aktivieren (nachdem die Domain aktiv ist).
5. Bis zur ersten Veröffentlichung ca. **10 Minuten** warten; danach `https://portfolio.arcfield.studio/` aufrufen.

> **Wichtig zur Custom Domain:** Die Datei `CNAME` liegt bereits im Repo und enthält genau `portfolio.arcfield.studio`. GitHub erkennt diese Datei beim Pages-Deploy automatisch. Die Domain muss **nicht** zusätzlich im GitHub-UI neu eingetragen werden. Falls sie im Feld *Custom domain* bereits angezeigt wird, einfach unverändert lassen.

---

## 3. DNS bei Name.com

Wie bei `normwerk` wird eine CNAME-Zeile auf den GitHub-Pages-Host gesetzt; vorhandene MX-/TXT-Records (Zoho-Mail) unverändert lassen.

| Typ | Host / Name | Ziel / Antwort |
|---|---|---|
| `CNAME` | `portfolio` | `arcfieldstudio.github.io` |

Die geschäftliche Kontaktadresse ist **hello@arcfield.studio** (aus der Live-README); sie ist auf Portfolio, Datenschutz und Impressum verwendet.

---

## 4. Platzhalter-Checkliste vor dem Veröffentlichen

- [ ] `privacy.html` (DE und EN): `TODO: [STRASSE HAUSNUMMER, PLZ ORT, GERMANY]` durch die ladungsfähige Anschrift ersetzen.
- [ ] `impressum.html`: beide Anschrift-Platzhalter ersetzen.
- [ ] `impressum.html`: `Registergericht / Registernummer` und `USt-IdNr. gemäß § 27a UStG` prüfen — falls nicht vorhanden, die Zeilen entfernen (nicht mit erfundenen Werten füllen).
- [ ] `index.html`: OG-Bild / Metadaten prüfen (`og:image` verweist auf `assets/ew2-ueber-dem-strom.jpg`).
- [ ] Kontaktlinks prüfen: `mailto:hello@arcfield.studio` (und `?subject=Portfolio%20PDF`).
- [ ] DNS-CNAME `portfolio → arcfieldstudio.github.io` bei Name.com gesetzt.
- [ ] Nach dem Deploy: `https://portfolio.arcfield.studio/`, `/privacy.html`, `/impressum.html` und ein Bild unter `/assets/` testen; HTTPS aktiv.

---

## 5. Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Portfolio: Navigation, Hero, Profil, sechs Projekte, Kurzliste, IGA-Modell, Studium, Werkzeuge, Kontakt, Modal |
| `styles.css` | Light-Design-Tokens, responsive Komponenten, Accessibility (Skip-Link, Fokus, `prefers-reduced-motion`) |
| `privacy.html` | Zweisprachige Datenschutzerklärung (DE/EN-Umschalter), statische Seite ohne Formulare |
| `impressum.html` | Impressum gemäß § 5 DDG in der Light-Shell |
| `CNAME` | Custom Domain `portfolio.arcfield.studio` |
| `assets/*.jpg` | Die sechs vorhandenen Projektaufnahmen (unverändert) |
