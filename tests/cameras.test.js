"use strict";
const assert = require("assert");
const { loadCore, run } = require("./harness");
const fs = require("fs");
const path = require("path");

/* Σταθερός γεννήτορας τυχαίων, ώστε κάθε εκτέλεση να επαναλαμβάνεται. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sim() {
  const { ctx } = loadCore({}, ["assets/js/cameras-sim.js"]);
  return ctx.ION_CAMSIM;
}

function minGap(players) {
  let m = Infinity;
  for (let a = 0; a < players.length; a++) {
    for (let b = a + 1; b < players.length; b++) {
      m = Math.min(m, Math.hypot(players[a].x - players[b].x, players[a].y - players[b].y));
    }
  }
  return m;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

run({
  camera_steps_in_order() {
    const { D } = loadCore();
    assert.deepStrictEqual(Array.from(D.CAMERAS.steps, s => s.label), ["Κάμερα", "AI", "Εφαρμογή", "Αρχείο"]);
  },

  app_step_says_members_only() {
    const { D } = loadCore();
    const app = D.CAMERAS.steps.find(s => s.id === "app");
    assert.ok(/ενεργή κάρτα/.test(app.text), "the app step must say only members with an active card can watch");
  },

  camera_page_says_kontari() {
    const { D } = loadCore();
    const copy = JSON.stringify(D.CAMERAS);
    const anim = fs.readFileSync(path.join(__dirname, "..", "assets/js/cameras.js"), "utf8");
    [copy, anim].forEach((txt, i) => assert.ok(!/ιστ[όοού]ς?\b|ιστ[όο] /.test(txt), (i ? "cameras.js" : "copy") + " still says ιστός"));
    assert.ok(/κοντάρι/.test(copy), "the copy should say κοντάρι");
  },

  no_video_slot() {
    const { D } = loadCore();
    assert.strictEqual(D.CAMERAS.video, undefined, "the video copy should be gone");
    const anim = fs.readFileSync(path.join(__dirname, "..", "assets/js/cameras.js"), "utf8");
    assert.ok(!/cam-video|cam-player|cam-poster/.test(anim), "cameras.js still builds the video slot");
  },

  camera_copy_has_no_dashes() {
    const { D } = loadCore();
    const text = JSON.stringify(D.CAMERAS);
    ["\u2014", "\u2013", "\u2212"].forEach(ch => assert.ok(text.indexOf(ch) === -1, "found a dash: " + ch));
  },

  camera_needs_and_archive() {
    const { D } = loadCore();
    assert.strictEqual(D.CAMERAS.needs.length, 3);
    assert.strictEqual(D.CAMERAS.archive.length, 6);
    assert.ok(D.CAMERAS.archive.filter(a => a.highlight).length >= 2, "fewer than 2 highlights");
  },

  same_seed_same_match() {
    const S = sim();
    const a = S.createMatch(mulberry32(7)), b = S.createMatch(mulberry32(7));
    for (let i = 0; i < 600; i++) { S.stepMatch(a, 1 / 60); S.stepMatch(b, 1 / 60); }
    for (let i = 0; i < 22; i++) {
      assert.strictEqual(a.players[i].x, b.players[i].x, "player " + i + " x");
      assert.strictEqual(a.players[i].y, b.players[i].y, "player " + i + " y");
    }
  },

  players_never_overlap() {
    const S = sim();
    const m = S.createMatch(mulberry32(11));
    for (let i = 0; i < 60 * 60; i++) {
      S.stepMatch(m, 1 / 60);
      const g = minGap(m.players);
      assert.ok(g >= S.MIN_GAP - 1e-6, "players " + g.toFixed(3) + " m apart at frame " + i);
    }
  },

  players_stay_on_pitch() {
    const S = sim();
    const m = S.createMatch(mulberry32(12));
    for (let i = 0; i < 60 * 60; i++) {
      S.stepMatch(m, 1 / 60);
      m.players.forEach((p, k) => {
        assert.ok(p.x >= 0 && p.x <= S.PITCH.L, "player " + k + " x " + p.x);
        assert.ok(p.y >= 0 && p.y <= S.PITCH.W, "player " + k + " y " + p.y);
      });
    }
  },

  ball_moves_and_changes_hands() {
    const S = sim();
    const m = S.createMatch(mulberry32(13));
    let changes = 0, dist = 0, prev = m.ball.carrier, px = m.ball.x, py = m.ball.y;
    for (let i = 0; i < 30 * 60; i++) {
      S.stepMatch(m, 1 / 60);
      if (m.ball.carrier !== prev) { changes++; prev = m.ball.carrier; }
      dist += Math.hypot(m.ball.x - px, m.ball.y - py); px = m.ball.x; py = m.ball.y;
    }
    assert.ok(changes >= 8, "only " + changes + " changes of carrier");
    assert.ok(dist > 150, "ball covered only " + dist.toFixed(1) + " m");
  },

  camera_follows_ball() {
    const S = sim();
    const m = S.createMatch(mulberry32(14)), cam = S.createCamera();
    for (let i = 0; i < 5 * 60; i++) { S.stepMatch(m, 1 / 60); S.updateCamera(cam, m.ball, 1 / 60); }
    let close = 0, n = 30 * 60;
    for (let i = 0; i < n; i++) {
      S.stepMatch(m, 1 / 60); S.updateCamera(cam, m.ball, 1 / 60);
      if (Math.abs(cam.x - clamp(m.ball.x, 13, 92)) < 15) close++;
      assert.ok(cam.x >= 12 && cam.x <= 93, "camera left the pitch: x " + cam.x);
    }
    assert.ok(close / n >= 0.9, "camera close to the ball in only " + Math.round(close / n * 100) + "% of frames");
  },

  camera_zooms_near_goal() {
    const S = sim();
    const cam = S.createCamera();
    const near = { x: 100, y: 34, z: 0, phase: "dribble" };
    for (let i = 0; i < 3 * 60; i++) S.updateCamera(cam, near, 1 / 60);
    assert.ok(cam.fov < 28, "no zoom near goal: fov " + cam.fov);
    const mid = { x: 52.5, y: 34, z: 0, phase: "dribble" };
    for (let i = 0; i < 3 * 60; i++) S.updateCamera(cam, mid, 1 / 60);
    assert.ok(cam.fov > 30, "still zoomed in midfield: fov " + cam.fov);
  },

  panorama_centre_line() {
    const S = sim();
    const p = S.panorama(1600, 440)(52.5, 34, 0);
    assert.ok(Math.abs(p.x - 800) <= 1, "centre spot at x " + p.x);
  },

  perspective_looks_at_target() {
    const S = sim();
    const cam = Object.assign(S.createCamera(), { x: 52.5, y: 30, fov: 32 });
    const P = S.perspective(cam, 1280, 720);
    const c = P(52.5, 30, 0);
    assert.ok(Math.abs(c.x - 640) <= 2 && Math.abs(c.y - 360) <= 2, "target drawn at " + c.x + "," + c.y);
    assert.strictEqual(P(52.5, -40, 0), null, "a point behind the camera must not be drawn");
  },

  footprint_is_on_the_ground() {
    const S = sim();
    const cam = Object.assign(S.createCamera(), { x: 30, y: 30, fov: 32 });
    const f = S.footprint(cam);
    assert.strictEqual(f.length, 4);
    f.forEach(p => assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), "point not finite"));
    const near = f.slice().sort((a, b) => a.y - b.y).slice(0, 2);
    near.forEach(p => assert.ok(p.y >= -14 && p.y <= 40, "near point at y " + p.y));
  },

  sim_stable_for_ten_minutes() {
    const S = sim();
    const m = S.createMatch(mulberry32(15)), cam = S.createCamera();
    let changes = 0, prev = m.ball.carrier;
    for (let i = 0; i < 600 * 30; i++) {
      S.stepMatch(m, 1 / 30); S.updateCamera(cam, m.ball, 1 / 30);
      if (m.ball.carrier !== prev) { changes++; prev = m.ball.carrier; }
    }
    const nums = [m.ball.x, m.ball.y, m.ball.z, cam.x, cam.y, cam.fov];
    m.players.forEach(p => nums.push(p.x, p.y, p.vx, p.vy));
    assert.ok(nums.every(Number.isFinite), "a value is not finite");
    m.players.forEach(p => assert.ok(p.x >= 0 && p.x <= 105 && p.y >= 0 && p.y <= 68, "player off the pitch"));
    assert.ok(minGap(m.players) >= S.MIN_GAP - 1e-6, "players overlap after ten minutes");
    assert.ok(changes >= 100, "only " + changes + " changes of carrier in ten minutes");
  }
});
