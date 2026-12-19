# ☁️ Gratis Moln-Deploy på GitHub & Render.com (`RetroTetris`)

**Retro Tetris Arcade (v2.0)** är upplagt exakt som `MatchPoint` och deployas gratis som en **Render Static Site** (`dist/`):
- **0 sekunder kallstart** — laddar direkt i webbläsaren.
- **HTTPS** direkt (krävs för moderna webbläsares Gamepad/Audio-stöd).
- Automatisk ombyggnad och publicering vid varje `git push origin main`.

Konfigurationen ligger i [`render.yaml`](./render.yaml).

---

## Steg 1: Skapa GitHub-repot och pusha koden

Det lokala Git-repot i `RetroTetris` är initierat på `main` med samma Git-identitet (`abergn-coder`) som `MatchPoint` och `PokerTournament.Web`.

1. Skapa ett nytt tomt repository på **GitHub** under ditt konto `abergn-coder` med namnet **`RetroTetris`** (utan README/.gitignore eftersom de redan finns lokalt).
2. Pusha den lokala `main`-branchen till GitHub:
   ```bash
   cd /mnt/chromeos/shared/MyFiles/Retrospel/RetroTetris
   git push -u origin main
   ```

---

## Steg 2: Deploya gratis på Render.com (Blueprint / Static Site)

1. Logga in på [https://dashboard.render.com](https://dashboard.render.com) med ditt GitHub-konto.
2. Klicka på **New +** → **Blueprint** (eller **Static Site**).
3. Välj ditt GitHub-repo **`abergn-coder/RetroTetris`**.
   - Om du väljer **Blueprint**: Render läser [`render.yaml`](./render.yaml) automatiskt och skapar **`retro-tetris-arcade`**.
   - Om du väljer **Static Site** manuellt:
     - **Build Command:** `npm ci && npm run build`
     - **Publish Directory:** `dist`
4. Klicka på **Apply** / **Create Static Site**.
5. Efter ~1 minut är spelet live på `https://retro-tetris-arcade.onrender.com` (eller motsvarande Render-URL)!

---

## Steg 3: Publicera framtida versioner

1. Verifiera tester och bygge lokalt:
   ```bash
   cd /mnt/chromeos/shared/MyFiles/Retrospel/RetroTetris
   # Vanlig Linux/Mac:
   npm test && npm run build
   # ChromeOS delad mapp (utan symlinks):
   node node_modules/typescript/bin/tsc --noEmit
   node node_modules/vitest/vitest.mjs run
   node node_modules/vite/bin/vite.js build
   ```
2. Committa och pusha:
   ```bash
   git add .
   git commit -m "Beskrivning av ändring"
   git push origin main
   ```
3. Render bygger och publicerar nya versionen automatiskt inom ~1 minut.
