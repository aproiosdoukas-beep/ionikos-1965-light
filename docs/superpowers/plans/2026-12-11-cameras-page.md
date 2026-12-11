# Cameras page (Κάμερες) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Κάμερες" section to the admin panel of the dark and light builds that shows, as a clickable five-step journey, how the AI camera films, frames and streams a match to members.

**Architecture:** A pure simulation module (`cameras-sim.js`: match, AI camera, projections) that runs in Node for tests, and a browser module (`cameras.js`) that draws the stage on canvas and runs the journey. `admin.js` mounts it as a new section and destroys it on leaving. Built on the `modern` branch, then cherry-picked to `light`.

**Tech Stack:** Plain JS (IIFE modules on `window`), Canvas 2D, Node `vm` test harness (`tests/harness.js`, `sh tests/run.sh`).

**Spec:** `docs/superpowers/specs/2026-12-11-cameras-page-design.md`
**Approved mockup (behaviour and drawing reference):** `.superpowers/brainstorm/65189-1796998660/content/cameras-journey-v5.html`

## Global Constraints

- Natural Greek copy. No em dashes (—), en dashes (–) or minus glyphs (−) anywhere in new copy or code comments.
- All-caps Greek goes through `ION.upper()`, never `toUpperCase()`.
- Crest colours: blue `#343795`, gold `#CF9C1D`.
- Same components and buttons as the rest of the admin (`.btn`, `.card`, tokens).
- No viewer counts, signal, delay or prices on the page. No YouTube.
- Stage stays dark in both themes; page chrome follows the theme.
- No horizontal overflow at 375 px; the step row scrolls sideways on phones.
- Pause the loop when the section is left or the tab is hidden. With `prefers-reduced-motion: reduce`, draw one still frame per step and keep steps clickable.
- Heritage site (`main` branch) unchanged.

## Review Focus

1. **Leaving the section or switching tabs while the tour runs:** the animation loop and timers must stop; no errors, no CPU use in the background. (Task 3, browser check.)
2. **Clicking steps quickly, or the same step twice:** exactly one loop keeps running and the shown step matches the last click. (Task 3, browser check.)
3. **Running for a long time (a whole match on an office screen):** positions stay finite, players stay on the pitch and apart, possession keeps changing. (Task 1, test `sim_stable_for_ten_minutes`.)
4. **Phone width 375 px and the light theme:** no sideways scroll, steps scroll, stage readable, chrome uses light tokens. (Task 4, browser check.)
5. **Video slot with no clip yet:** shows the still frame and note, never a broken player. (Task 3, browser check.)

---

### Task 1: Simulation and camera maths (`cameras-sim.js`)

**Files:**
- Create: `assets/js/cameras-sim.js`
- Modify: `tests/harness.js` (let `loadCore` also load extra files)
- Test: `tests/cameras.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `window.ION_CAMSIM` with
  - `PITCH = { L: 105, W: 68 }`, `CAMERA_POS = { x: 52.5, y: -14, z: 11 }`, `MIN_GAP = 2.2`
  - `createMatch(rng?: () => number) -> Match` where `Match = { players: Player[22], ball: Ball, rng }`, `Player = { side: 0|1, gk: boolean, kit: "home"|"away", bx, by, x, y, vx, vy, ph }`, `Ball = { x, y, z, carrier: number, phase: "dribble"|"pass"|"shot", t, dur, from, to, target, vz }`
  - `stepMatch(m: Match, dt: number) -> void`
  - `createCamera() -> Cam` where `Cam = { x, y, vx, vy, fov, vf }`
  - `updateCamera(cam: Cam, ball: Ball, dt: number) -> void` (target x clamped to `[13, 92]`; fov 25 when ball within 22 m of a goal line, else 32; critically damped spring k = 3.2, fov k = 2.2)
  - `perspective(cam: Cam, w: number, h: number) -> (X, Y, Z) => {x, y, s} | null`
  - `panorama(w: number, h: number) -> (X, Y, Z) => {x, y, s}` (cylindrical, `YAW = 80`, `EL0 = -19`, `ELR = 14`)
  - `footprint(cam: Cam) -> Array<{x, y}>` (4 ground points of the AI frame, used by the top-down map)

- [ ] **Step 1: Let the harness load extra scripts.** Change `loadCore(seedStorage)` to `loadCore(seedStorage, extraFiles = [])` and run each extra file after `data.js` and `core.js`. Return `ctx` too: `{ ION, D, storage, ctx }`.

- [ ] **Step 2: Write the failing tests** in `tests/cameras.test.js` (load with `loadCore({}, ["assets/js/cameras-sim.js"])`, use a seeded RNG such as mulberry32 so runs repeat):

```js
same_seed_same_match()          // two matches seeded 7, stepped 600 × 1/60: player 0..21 positions identical
players_never_overlap()         // 60 s at 1/60: every frame, every pair distance >= MIN_GAP - 1e-6
players_stay_on_pitch()         // 60 s: 0 <= x <= 105 and 0 <= y <= 68 for all players
ball_moves_and_changes_hands()  // 30 s: at least 8 changes of ball.carrier; ball covers > 150 m in total
camera_follows_ball()           // 30 s after 5 s warm-up: |cam.x - clamp(ball.x, 13, 92)| < 15 in >= 90% of frames; 13 - 1 <= cam.x <= 92 + 1 always
camera_zooms_near_goal()        // force ball.x = 100 (dribble, carrier at x 100) for 3 s: cam.fov < 28; ball.x = 52.5 for 3 s: cam.fov > 30
panorama_centre_line()          // panorama(1600, 440)(52.5, 34, 0).x within 1 px of 800
perspective_looks_at_target()   // cam at {x: 52.5, y: 30, fov: 32}: perspective(cam,1280,720)(52.5, 30, 0) within 2 px of (640, 360); a point behind the camera returns null
footprint_is_on_the_ground()    // footprint(cam) returns 4 points, all finite, the two near points have y between -14 and 40
sim_stable_for_ten_minutes()    // 600 s at 1/30: all numbers finite, players on pitch and apart, carrier changed at least 100 times
```

- [ ] **Step 3: Run to see them fail.** Run: `node tests/cameras.test.js` · Expected: FAIL, `ION_CAMSIM` is undefined.

- [ ] **Step 4: Implement `cameras-sim.js`.** Port the simulation, camera and projection code from the mockup's `<script>` (sections "Προσομοίωση αγώνα" and "Κάμερα και προβολές"), replacing module globals with the `Match`/`Cam` objects above and every `Math.random` with `m.rng`. Keep the separation pass after movement, then clamp players to the pitch.

- [ ] **Step 5: Run the tests.** Run: `sh tests/run.sh` · Expected: every file prints `ok`, last line `ALL PASS`.

- [ ] **Step 6: Commit.**

```bash
git add assets/js/cameras-sim.js tests/harness.js tests/cameras.test.js
git commit -m "Προσομοίωση αγώνα και AI κάμερας για τη σελίδα Κάμερες"
```

### Task 2: Copy in `data.js`

**Files:**
- Modify: `assets/js/data.js` (add `CAMERAS` and export it in `global.ION_DATA`)
- Test: `tests/cameras.test.js`

**Interfaces:**
- Produces: `ION_DATA.CAMERAS = { status, steps: Step[5], needs: Need[3], archive: Match[6], video }` with `Step = { id, label, sub, title, text }`, `Need = { title, text }`, `Match = { title, score, highlight? }`, `video = { title, note }`.

- [ ] **Step 1: Write the failing tests.**

```js
camera_steps_in_order()   // D.CAMERAS.steps.map(s => s.label) deepEquals ["Κάμερα","AI","Ίντερνετ","Εφαρμογή","Αρχείο"]
camera_copy_has_no_dashes() // JSON.stringify(D.CAMERAS) contains none of "—", "–", "−"
camera_needs_and_archive()  // needs.length === 3; archive.length === 6; at least 2 archive items have highlight
```

- [ ] **Step 2: Run to see them fail.** Run: `node tests/cameras.test.js` · Expected: FAIL on `D.CAMERAS` undefined.

- [ ] **Step 3: Add `CAMERAS` to `data.js`** with this exact copy:
  - `status`: `"Κάμερα 1 · Γήπεδο Νίκαιας · online"`
  - steps (`label` · `sub` · `title` · `text`):
    1. `Κάμερα` · `βλέπει όλο το γήπεδο` · `Η κάμερα βλέπει όλο το γήπεδο` · `Στήνεται μία φορά σε ιστό στη σέντρα. Καταγράφει ολόκληρο τον αγωνιστικό χώρο σε κάθε στιγμή, χωρίς κάμεραμαν.`
    2. `AI` · `στήνει το κάδρο` · `Το AI στήνει το κάδρο` · `Βρίσκει την μπάλα και τους παίκτες και κόβει από το πανόραμα το σημείο της φάσης. Κινεί το κάδρο ομαλά και κάνει ζουμ κοντά στην εστία.`
    3. `Ίντερνετ` · `ανεβαίνει ζωντανά` · `Η εικόνα ανεβαίνει ζωντανά` · `Η κάμερα στέλνει τον αγώνα στο Ιωνικός TV. Πριν ξεκινήσει το βίντεο, η εφαρμογή ελέγχει ότι ο θεατής έχει ενεργή κάρτα μέλους.`
    4. `Εφαρμογή` · `τα μέλη βλέπουν` · `Τα μέλη βλέπουν από παντού` · `Στο κινητό, στο τάμπλετ ή στον υπολογιστή, με την κερκίδα και την ψηφοφορία MVP δίπλα στο βίντεο.`
    5. `Αρχείο` · `μένει για επανάληψη` · `Κάθε αγώνας μένει στο αρχείο` · `Μετά το τελευταίο σφύριγμα ο αγώνας αποθηκεύεται μόνος του, μαζί με τα highlights, για επανάληψη όποτε θέλουν τα μέλη.`
  - needs: `Τι χρειάζεται το γήπεδο` / `Έναν ιστό 6 έως 10 μέτρων στη σέντρα, ρεύμα και σύνδεση στο ίντερνετ.`; `Χωρίς κάμεραμαν` / `Οι αγώνες μπαίνουν από το πρόγραμμα και η κάμερα ξεκινά και σταματά μόνη της.`; `Για όλα τα τμήματα` / `Η ίδια κάμερα καλύπτει την ανδρική ομάδα και όλες τις ακαδημίες.`
  - archive: the six matches from the mockup's `ARCH` (titles with `vs`, scores with hyphen, highlights `Γκολ 23'` and `Γκολ 58'`).
  - video: title `Έτσι μοιάζει η εικόνα σε αληθινό αγώνα`, note `Εδώ θα παίζει πραγματικό πλάνο αγώνα, μόλις υπάρξει βίντεο με άδεια του κατασκευαστή ή πλάνο από αγώνα του Ιωνικού.`

- [ ] **Step 4: Run the tests.** Run: `sh tests/run.sh` · Expected: `ALL PASS`.

- [ ] **Step 5: Commit.** `git commit -am "Κείμενα της σελίδας Κάμερες"`

### Task 3: The page (`cameras.js`, `cameras.css`, admin wiring)

**Files:**
- Create: `assets/js/cameras.js`, `assets/css/cameras.css`
- Modify: `assets/js/admin.js` (section list, `render()`, new `viewCameras()`), `admin.html` (link `cameras.css`, load `cameras-sim.js` and `cameras.js` before `admin.js`)

**Interfaces:**
- Consumes: `ION_CAMSIM` (Task 1), `ION_DATA.CAMERAS` (Task 2), `ION.el`, `ION.upper`.
- Produces: `window.ION_CAMERAS.mount(container: HTMLElement, opts: { liveHref: string }) -> { destroy(): void }`.

- [ ] **Step 1: Wire the section.** Add `{ id: "cameras", label: "Κάμερες" }` after `matches` in `SECTIONS`. Keep the current mount in a module variable; at the top of `render()` call `current && current.destroy()`. `viewCameras()` appends the page head (eyebrow `Διαχείριση · Κάμερες`, title `Πώς φτάνει ο αγώνας στα μέλη`) and `current = ION_CAMERAS.mount(view, { liveHref: "web.html#live" })`.

- [ ] **Step 2: Build `mount()`.** DOM, in order: status pill + `Ζωντανά στο Ιωνικός TV` link (`.btn` ghost) → step row (5 `button.node` from `CAMERAS.steps`, icons as in the mockup) → stage (`canvas` 1600×900 + progress bar) → caption (number, title, text) → three need cards → video slot (`canvas` poster + note; no `<video>` element until a clip exists). Port `drawScene`, `drawCrop`, `drawMap` and `drawStage` from the mockup, reading the match and camera from `ION_CAMSIM`. Archive thumbnails: run the sim forward 3 to 7 s between six snapshots at mount.

- [ ] **Step 3: Tour and lifecycle.** 7 s per step; a click holds 20 s, then resumes; one `requestAnimationFrame` loop only, started by `mount` and stopped by `destroy`; on `visibilitychange` to hidden, stop; on visible, resume if not destroyed. Reduced motion: no loop, redraw one frame on each step change.

- [ ] **Step 4: Styles in `cameras.css`.** Use the admin tokens for chrome (`--surface`, `--text`, `--text-muted`, `--border-soft`); stage and video slot always `background: #050713`. Step row: 5 columns; under 820 px, `overflow-x: auto` with nodes `min-width: 64px`.

- [ ] **Step 5: Verify in the browser** (`python3 -m http.server` in the repo; log in as `admin@ionikos.gr`):
  - Κάμερες appears in the sidebar; all 5 steps draw; tour advances; console has no errors.
  - Click step 3 five times fast: caption shows step 3; `performance` shows one rAF loop (frame count per second ≈ 60, not 300).
  - Switch to another section, wait 5 s: no console errors, no canvas drawing (add a temporary `console.count` if needed and remove it).
  - Hide the tab 10 s and return: tour resumes.
  - Video slot shows the still frame and the note.
  - Players never overlap by eye over 60 s.

- [ ] **Step 6: Run the tests.** Run: `sh tests/run.sh` · Expected: `ALL PASS`.

- [ ] **Step 7: Commit.**

```bash
git add assets/js/cameras.js assets/css/cameras.css assets/js/admin.js admin.html
git commit -m "Σελίδα Κάμερες στη διαχείριση: η διαδρομή του αγώνα από την κάμερα στα μέλη"
```

### Task 4: Light build, polish checks and publishing

**Files:**
- Modify (on `light`): `admin.html` (resolve cherry-pick), `assets/css/light.css` only if the stage or step row needs light-theme fixes.
- Modify (both): every `*.html` cache version via `../bump.sh <version>`.

- [ ] **Step 1: Bump and commit on `modern`.** Run: `sh ../bump.sh 20261211c1` (from the repo root) · Expected: every HTML file shows the new version once per asset. Commit `.gitignore` (adds `.superpowers/`) with it.

- [ ] **Step 2: Phone check on `modern`.** At 375×812: `document.documentElement.scrollWidth === 375` on `admin.html` with Κάμερες open; steps scroll sideways; stage scales.

- [ ] **Step 3: Apply to `light`.** `git checkout light && git cherry-pick <Task 1..4 commits>`; resolve `admin.html` by keeping light's CSS links and adding `cameras.css` plus the two scripts; bump with `sh ../bump.sh 20261211L1`.

- [ ] **Step 4: Light check.** Same checks as Task 3 Step 5 and Task 4 Step 2 on `light`; the page chrome is light, the stage stays dark, the text on the step row is readable.

- [ ] **Step 5: Tests on both branches.** Run: `sh tests/run.sh` on `modern` and on `light` · Expected: `ALL PASS` on both.

- [ ] **Step 6: Publish.** `git push modern modern:main` and `git push light light:main`. Confirm each Pages site serves the new version string (`curl -s <site>/admin.html | grep 20261211`), then log in on the live site and open Κάμερες once.
