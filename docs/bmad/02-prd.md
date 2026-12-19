# 02 — Product Requirements Document (PRD): Retro Tetris Arcade

## 1. Grafik och Design (Retro Arkad/NES-stil)
- **FR-1**: Spelplanen (10×20) har svart bakgrund, subtilt rutnät och är centralt placerad i ett mörkt arkadkabinett med CRT-scanlines och svag glasglans.
- **FR-2**: Sidopanel till höger visar `SCORE`, `LEVEL`, `LINES` (progress `xx/10` mot nästa level), `NEXT` (4×4 förhandsvisning), kontroller, separata ljudknappar samt tydligt läsbar **`PRESS M TO MUTE MUSIC`**.
- **FR-3**: Originalfärger på alla 7 tetrominos: `I=#00f0f0`, `O=#f0f000`, `T=#a000f0`, `S=#00f000`, `Z=#f00000`, `J=#0000f0`, `L=#f0a000`.
- **FR-4**: Varje enskild ruta ritas via Canvas 2D med 3D-fasning (ljusare topp/vänsterkant, mörkare botten/högerkant).
- **FR-5**: Subtil stjärnhimmel och retro-rutmönster täcker hela bakgrunden utanför spelplanen.
- **FR-6**: Diskret **Ghost Piece** visar var aktivt block landar och kan slås av/på med `G` eller knapp i sidopanelen.
- **FR-7**: Hela arkadkabinettet skalas dynamiskt så det aldrig klipps på Chromebook- och laptop-skärmar (t.ex. 1280×700).

## 2. Kontroller — Tangentbord
- **FR-8**: `ArrowLeft` / `ArrowRight`: flytta aktivt block.
- **FR-9**: `ArrowUp`: rotera 90° medurs med wall-kick (7 offsets inkl. `±2` för `I`-block; `O`-block är no-op).
- **FR-10**: `ArrowDown`: soft drop (snabbare fall, `+1` poäng/steg).
- **FR-11**: `Space`: hard drop (direkt till botten, `+2` poäng/steg, låses direkt med exakt ett `'lock'`-ljud).
- **FR-12**: `Escape` / `P`: pausa/återuppta spelet. `Enter`: starta/starta om/spara initialer. `M`: musik på/av. `S`: ljudeffekter på/av. `G`: ghost piece på/av.
- **FR-13**: `preventDefault()` anropas på alla piltangenter och `Space` så sidan aldrig scrollar.

## 3. Kontroller — Joystick (HTML5 Gamepad API / Wico "The Boss")
- **FR-14**: **Aggregerad avläsning**: hela `navigator.getGamepads()` skannas varje frame. Första handkontrollen med aktiv axel (`|a| > 0.5`) eller nedtryckt knapp väljs. Aldrig låst till `gamepads[0]`.
- **FR-15**: **Hårdvarumappning**:
  - Vänster/Höger: `axes[0]` med tröskelvärde `±0.5` (samt D-pad `buttons[14]`/`[15]`).
  - Upp/Ned: `axes[1]` med tröskelvärde `±0.5` (samt D-pad `buttons[12]`/`[13]`).
  - Action/Fire: `buttons[0].pressed` (samt `buttons[1]` = hard drop och `buttons[9]` = paus för moderna kontroller).
- **FR-16**: **Single-Press-skydd (`lastGpState`)**: Action/Fire, Upp (rotera), Hard Drop och Paus registreras endast en gång per fysisk nedtryckning.
- **FR-17**: **NES-style DAS**: sidledsrörelse triggas direkt på första knycket; om spaken hålls inne väntar koden `170 ms` och repeterar därefter var `60 ms`. Soft drop repeterar var `60 ms`.
- **FR-18**: **Skärmläges-isolering**: Fire på start-/gameover-skärm startar spelet men läcker **aldrig** in som rotation på samma frame. I `initials`-läget bläddrar joystick Upp/Ned bokstäver, Vänster/Höger byter position och Fire avancerar/sparar (startar aldrig om spelet).

## 4. Spellogik, Poäng & Topplista
- **FR-19**: 7-bag-randomizer garanterar jämn blockfördelning.
- **FR-20**: Vanligt gravitationsfall ger `0` poäng. Soft drop ger `+1`/steg. Hard drop ger `+2`/steg.
- **FR-21**: Lock Delay på `350 ms` vid markkontakt, återställs vid sidledsrörelse eller rotation (max `15` återställningar per block).
- **FR-22**: Radrensning blinkar `240 ms`, raderar fulla rader, sänker ovanliggande block och ger `{1: 100, 2: 300, 3: 500, 4: 800} × (level + 1)`.
- **FR-23**: `LEVEL` ökar var **10:e** rensad rad och förkortar fallintervallet (`max(80, 800 - level * 75)` ms).
- **FR-24**: Game Over när nytt block inte får plats i toppen (eller låser ovanför `y=0`). Tydlig röd `GAME OVER`-text och instruktion för omstart via `Enter`.
- **FR-25**: Klassisk **Top 5-topplista** i `localStorage` med 3 tecken (`A–Z, Å, Ä, Ö`). Endast den nyss sparade posten markeras (via unikt `id`), och `DEFAULT_LEADERBOARD` muteras aldrig.

## 5. Syntetisk 8-bitarsmusik & Ljudeffekter
- **FR-26**: *Korobeiniki* spelas i ren Web Audio API (fyrkantsvåg för melodi, triangelvåg för bas) med `BEAT_DURATION = 0.25 s`.
- **FR-27**: Melodi och bas har **exakt samma längd (64 taktslag)** så loopen aldrig glider ur takt.
- **FR-28**: Musik och ljudeffekter (SFX) kan stängas av/på oberoende av varandra via `M`/`S` och knappar i sidopanelen med ikon (`🔊`/`🔇`).
- **FR-29**: Spelet auto-pausar och stoppar musiken vid flikbyte (`visibilitychange`), och synkar om schemaläggaren om Web Audio-klockan halkar efter.
