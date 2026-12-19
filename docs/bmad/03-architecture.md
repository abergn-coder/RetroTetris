# 03 — Architecture: Retro Tetris Arcade

## Modulstruktur
```text
RetroTetris/
├── docs/bmad/              # Produktbrief, PRD och arkitektur
├── public/favicon.svg      # Crisp 3D-fasad T-tetromino (eliminierar 404)
├── src/
│   ├── game/
│   │   ├── types.ts        # Delade typer & konstanter
│   │   ├── tetrominos.ts   # Former, originalfärger, 7-bag, 90° CW-rotation
│   │   ├── engine.ts       # Ren TetrisEngine (0 DOM/Audio-beroenden)
│   │   └── leaderboard.ts  # Top 5 localStorage + InitialsController
│   ├── audio/
│   │   ├── music-data.ts   # Korobeiniki melodi & bas (exakt 64/64 slag)
│   │   └── synth.ts        # Web Audio API synth, resume & tab-resync
│   ├── input/
│   │   ├── gamepad.ts      # Wico/Gamepad API, aggregation, single-press & DAS
│   │   └── keyboard.ts     # Tangentbordslyssnare med preventDefault
│   ├── render/
│   │   └── canvas.ts       # 3D bevel, ghost piece, blink & Next preview
│   ├── styles/
│   │   └── main.css        # Stjärnhimmel, CRT, sidopanel & responsiv skalning
│   └── main.ts             # Komposition, loop, resize & visibilitychange
├── tests/                  # Vitest enhetstester (pure Node environment)
├── index.html
├── render.yaml             # Render Static Site (Free)
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

## Tillståndsmaskin (`ScreenMode`)
```text
start ──(Enter / Fire)──► playing ◄──(Esc / P / Start)──► paused
                            │
                      (top-out / lock < 0)
                            ▼
                qualifiesForLeaderboard?
                   ├── ja  ──► initials ──(Enter / Fire på pos 2)──► gameover
                   └── nej ────────────────────────────────────────► gameover
                                                                        │
                                                                 (Enter / Fire)
                                                                        ▼
                                                                     playing
```

## Arkitekturprinciper
1. **Ren kärna (`src/game/`)**: `TetrisEngine` och `InitialsController` har inga DOM- eller Audio-beroenden och är 100 % deterministiskt testbara i Vitest (Node).
2. **Testbar Gamepad-logik**: `GamepadController` tar emot en injicerbar `getGamepads`-funktion så multi-pad-skanning, deadzone, single-press, DAS och lägesisolering verifieras med enhetstester.
3. **Säker tidsstyrning**: `deltaTime` klampas till `[0, 100]` ms i motorn och musikschemaläggaren synkar om ifall fliken varit i bakgrunden >500 ms.
4. **Chromebook-anpassning & Render Deploy**:
   - Statisk Vite-build (`dist/`) utan backend eller kallstart.
   - `render.yaml` konfigurerar cache-headers (`immutable` på `/assets/*`, `no-cache` på `/index.html`), `X-Content-Type-Options: nosniff` och SPA-rewrite.
   - Kabinettet skalas dynamiskt via `--cabinet-scale` så hela spelet alltid ryms i webbläsarfönstret.
