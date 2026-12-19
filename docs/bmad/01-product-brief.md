# 01 — Product Brief: Retro Tetris Arcade (v2.0)

## Vision
Modernisera och kvalitetssäkra det fristående arkad-Tetrisspelet (`tetris.html`, v1) till en modulär, testbar och molnpublicerad webbapp på **GitHub + Render Static Site** — med autentisk NES/arkadkänsla, klockren 8-bitarsmusik och förstklassigt stöd för **Wico "The Boss"** USB-joystick och tangentbord på Chromebook och desktop.

## Målgrupp & Användningsscenarier
- Retrospelare på Chromebook/laptop/desktop som vill starta spelet direkt via URL utan kallstart.
- Spel med klassisk DB9→USB-joystick (**Wico "The Boss"**), även bakom dubbel USB-adapter, samt moderna USB/BT-kontroller (t.ex. Stadia).
- Tangentbordsspelare som vill ha responsiva piltangenter, Space (hard drop) och tydliga snabbkommandon.

## Vad som förbättras från v1 → v2
| Område | v1 (`tetris.html`) | v2 (`RetroTetris`) |
|---|---|---|
| Arkitektur | En 1 846-raders HTML-fil | Modulär Vite + TypeScript + Vitest (`src/game`, `src/input`, `src/audio`, `src/render`) |
| Musik (*Korobeiniki*) | Bas 72 slag vs melodi 64 slag (gled ur fas), saknade `resume()` | Exakt 64/64 slag synkade, 50 % snabbare (`0.25s`/slag), säker `resume()` & tab-resync |
| Poäng & gravitationslogik | Vanligt fall gav `+1` poäng, dubbel `'lock'`-SFX på hard drop | Separat `stepGravity()` (0 p) & `softDrop()` (+1 p), exakt ett `'lock'`-ljud |
| Spelkänsla | Omedelbar låsning, ingen ghost piece | 350 ms Lock Delay (max 15 resets), växlingsbar Ghost Piece, `LINES 00/10`-räknare |
| Joystick (Wico) | Fire läckte in i spel och dödade highscore-inmatning, ingen DAS | Strikt skärmläges-routing, `lastGpState` single-press, NES-DAS (170/60 ms), joystick-initialer |
| Skärmanpassning | `overflow: hidden` klippte kabinettet på Chromebook | Dynamisk transform-skalning som alltid rymmer hela kabinettet |
| Kvalitet & Deploy | Ingen testsvit, `favicon.ico` 404 | Vitest enhetstester, inbäddad SVG-favicon, `render.yaml` för Render Static Site |
