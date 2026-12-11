# Cameras page (Κάμερες) · design

**Status:** awaiting approval · **Date:** 2026-12-11 · **Builds:** dark (`modern` branch) and light (`light` branch)

## Intent

A page for the club office that shows, in a way that is fun to click through, how the AI camera
service works: one camera films the whole pitch, AI frames the action, the match goes live to
members in Ιωνικός TV, and every match is kept in the archive. It supports selling the camera
service to Ionikos first and to other clubs later.

## Goals

- Make the office understand the whole journey from camera to member in under a minute.
- Feel like a working part of the admin, not an advert.
- Look believable: the picture is filmed side-on from a pole at the halfway line, the way real
  AI cameras film.

## Non-goals

- No live stream on this page. The live player already exists in Ιωνικός TV (`web.html#live`);
  this page links to it.
- No viewer counts, signal strength, delay or other technical figures (decided by the user).
- No prices on the page. Pricing lives in the internal spreadsheet and the Greek offer.

## Anti-goals

- Players that overlap and split apart, or anything else that makes the animation look fake.
- YouTube branding on the page.

## Approaches considered

| | Approach | Outcome |
|---|---|---|
| A | Control room inside the admin panel | **Chosen**, evolved into the clickable journey below |
| B | Separate story page with a big headline and scroll sections | Rejected: the user preferred the camera angles in A and did not want the animation there |

## The design

**Where:** a new section **Κάμερες** in the admin sidebar (`admin.js` `SECTIONS`), on the
`modern` and `light` branches only. The heritage site (`main`) is unchanged.

**Layout, top to bottom**

1. Header: eyebrow "Διαχείριση · Κάμερες", title "Πώς φτάνει ο αγώνας στα μέλη", a status pill
   ("Κάμερα 1 · Γήπεδο Νίκαιας · online") and a button "Ζωντανά στο Ιωνικός TV" linking to
   `web.html#live`.
2. A row of five clickable steps joined by a moving dotted line:
   **Κάμερα → AI → Ίντερνετ → Εφαρμογή → Αρχείο**. The tour advances every 7 seconds. A
   click holds that step for 20 seconds, then the tour resumes.
3. The stage, one large canvas whose scene changes with the step:
   - **Κάμερα:** the camera on its pole and the lens view as a curved panorama of the whole pitch.
   - **AI:** the panorama with boxes around ball and players and the gold "ΚΑΔΡΟ AI" frame
     moving inside it, the resulting picture, and the top-down map showing where the camera looks.
   - **Ίντερνετ:** the picture travels to Ιωνικός TV, which checks the member card, and on to
     members' phones.
   - **Εφαρμογή:** a phone and a laptop playing the match with the κερκίδα chat and the MVP vote.
   - **Αρχείο:** a grid of past matches, with highlight tags.
4. A caption under the stage: step number, title, one sentence.
5. Three cards: what the pitch needs (pole, power, internet), no camera operator, covers every team.
6. A "Πραγματικό πλάνο" slot: our own `<video>` player, no YouTube. Until a licensed clip exists,
   it shows a frame from the animation and a short note. A clip needs the camera maker's
   permission, or comes from an Ionikos match once a camera is installed.

**Simulation** (from the approved mockup `cameras-journey-v5.html`): a 4-4-2 match where the ball
moves by passes, dribbles and shots; one defender presses and one covers; every pair of players
keeps at least 2.2 m apart. The AI frame follows the ball with smooth, slightly delayed movement
and zooms near the goals.

**Theme:** page chrome follows each build's theme (dark or light). The stage stays dark in both,
because it shows video.

## Constraints

- Natural Greek throughout. No em dashes or en dashes. All-caps Greek through the `upper()` helper.
- Crest colours: blue `#343795`, gold `#CF9C1D`.
- Same components and buttons as the rest of the admin.
- Pause the animation when the section is hidden or the tab is in the background. With reduced
  motion, show a still frame and keep the steps clickable.
- No horizontal overflow at 375 px. The step row scrolls sideways on phones.

## Left to the builder

- File structure (likely a new `assets/js/cameras.js` used by `admin.js`).
- Exact canvas sizes and how the stage scales.
- Cache-buster bump, commits and publishing to both Pages sites.
