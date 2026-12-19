# Retro Tetris Arcade (v2.0)

Klassiskt NES/arkad-inspirerat Tetris byggt med **Vite + TypeScript + HTML5 Canvas + Web Audio API**, med fullt stöd för **Wico "The Boss"** USB-joystick, **Top 5-topplista** i `localStorage` och automatisk deploy på **Render Static Site**.

## Funktioner
- **Klassisk NES-grafik**: 3D-fasade (bevel) tetrominos i originalfärger, svart spelplan, grå retro-sidopanel, CRT-scanlines och stjärnhimmel.
- **Förbättrad spelkänsla**:
  - 7-bag-randomizer & 7-offsets wall-kick (`O`-blocket roteras ej).
  - 350 ms **Lock Delay** (max 15 återställningar) för precis placering på höga nivåer.
  - Växlingsbar **Ghost Piece** (`G` eller sidopanelsknapp).
  - `LINES`-räknare (`00/10`) — ny nivå var 10:e rensad rad.
  - Dynamisk skalning så hela kabinettet alltid ryms på Chromebook/laptop-skärmar.
- **Korobeiniki 8-bitarsmusik**: Fyrkantsvåg + triangelvågsbas, exakt synkade 64/64 taktslag i 50 % snabbare arkadtempo (`0.25 s`/slag). Separata reglage för musik (`M`) och SFX (`S`).
- **Wico "The Boss" Joystick-stöd (HTML5 Gamepad API)**:
  - Aggregerad skanning av hela `navigator.getGamepads()` (fungerar med dubbel USB-adapter).
  - `±0.5` deadzone på `axes[0]`/`axes[1]` samt `buttons[0]` för Action/Fire.
  - Single-press-skydd (`lastGpState`) + NES-style DAS (`170 ms` delay, `60 ms` repeat).
  - Fullt joystick-stöd även för att mata in 3 initialer i topplistan!
- **Auto-paus** vid flikbyte (`visibilitychange`).

## Kontroller
| Åtgärd | Tangentbord | Joystick / Gamepad |
|---|---|---|
| Flytta vänster / höger | `←` / `→` | `axes[0]` / D-pad |
| Rotera (med wall-kick) | `↑` | `axes[1]` Upp / `Fire` (`buttons[0]`) |
| Soft Drop (+1 p/steg) | `↓` | `axes[1]` Ned / D-pad Ned |
| Hard Drop (+2 p/steg) | `Space` | `buttons[1]` |
| Pausa / återuppta | `Esc` / `P` | `buttons[9]` (Start) |
| Musik på/av | `M` | Knapp i sidopanel |
| Ljudeffekter på/av | `S` | Knapp i sidopanel |
| Ghost Piece på/av | `G` | Knapp i sidopanel |

## Utveckling & Tester
```bash
npm install
npm run dev      # Starta lokal dev-server
npm test         # Kör Vitest enhetstester
npm run build    # Typecheck (tsc --noEmit) + produktionsbygge till dist/
```

> **ChromeOS delad mapp (utan symlinks):**
> Använd `npm install --no-bin-links` och kör `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/vitest/vitest.mjs run` och `node node_modules/vite/bin/vite.js build`.

## Deploy på GitHub & Render.com
Se [`CLOUD-DEPLOY.md`](./CLOUD-DEPLOY.md) för steg-för-steg-guide.

## BMAD-dokumentation
- [`docs/bmad/01-product-brief.md`](./docs/bmad/01-product-brief.md)
- [`docs/bmad/02-prd.md`](./docs/bmad/02-prd.md)
- [`docs/bmad/03-architecture.md`](./docs/bmad/03-architecture.md)
