/* ==========================================================================
   ΙΩΝΙΚΟΣ 1965 :: Κάμερες, προσομοίωση αγώνα και AI κάμερας
   Καθαρά μαθηματικά, χωρίς DOM: τρέχει στον browser και στα tests.
   ========================================================================== */
(function (global) {
  "use strict";

  const PITCH = { L: 105, W: 68 };
  const L = PITCH.L, W = PITCH.W;
  const CAMERA_POS = { x: 52.5, y: -14, z: 11 };
  const C = CAMERA_POS;
  const MIN_GAP = 2.2;
  const DEG = Math.PI / 180;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---- Αγώνας ------------------------------------------------------------ */
  const F442 = [[4,34],[18,10],[16,26],[16,42],[18,58],[34,12],[32,28],[32,40],[34,56],[46,26],[46,42]];

  function createMatch(rng) {
    const r = rng || Math.random;
    const team = (side, kit) => F442.map(([x, y], i) => {
      const bx = side === 0 ? x : L - x, by = side === 0 ? y : W - y;
      return { side, gk: i === 0, kit, bx, by, x: bx, y: by, vx: 0, vy: 0, ph: r() * 6 };
    });
    return {
      rng: r,
      players: team(0, "home").concat(team(1, "away")),
      ball: { x: 52.5, y: 34, z: 0, carrier: 9, phase: "dribble", t: 0, dur: 1.5, from: null, to: null, target: null, vz: 0 }
    };
  }

  const rnd = (m, a, b) => a + m.rng() * (b - a);
  const teammates = (m, side) => m.players.map((p, i) => i).filter(i => m.players[i].side === side);
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

  function choosePass(m) {
    const ball = m.ball, c = m.players[ball.carrier], dir = c.side === 0 ? 1 : -1;
    let best = -1, bestS = -1e9;
    teammates(m, c.side).forEach(i => {
      if (i === ball.carrier || m.players[i].gk) return;
      const p = m.players[i], d = dist(p, c);
      if (d < 7 || d > 36) return;
      const s = (p.x - c.x) * dir * 0.8 - Math.abs(d - 17) * 0.4 + rnd(m, -8, 8);
      if (s > bestS) { bestS = s; best = i; }
    });
    return best < 0 ? teammates(m, c.side).filter(i => i !== ball.carrier && !m.players[i].gk)[0] : best;
  }

  function startPass(m) {
    const ball = m.ball, c = m.players[ball.carrier];
    const dir = c.side === 0 ? 1 : -1, goalX = c.side === 0 ? L : 0;
    if (Math.abs(goalX - c.x) < 22 && m.rng() < 0.35) {
      ball.phase = "shot"; ball.from = { x: c.x, y: c.y };
      ball.to = { x: goalX + dir * 1.2, y: 34 + rnd(m, -3, 3) };
      ball.t = 0; ball.dur = 0.75; ball.vz = rnd(m, 1.2, 3.5);
      return;
    }
    let receiver = choosePass(m);
    if (m.rng() < 0.18) {
      const mid = { x: (c.x + m.players[receiver].x) / 2, y: (c.y + m.players[receiver].y) / 2 };
      const opp = teammates(m, 1 - c.side).filter(i => !m.players[i].gk);
      opp.sort((a, b) => dist(m.players[a], mid) - dist(m.players[b], mid));
      receiver = opp[0];
    }
    const r = m.players[receiver], d = dist(r, c);
    ball.phase = "pass"; ball.from = { x: c.x, y: c.y };
    ball.to = { x: r.x + r.vx * 0.5, y: r.y + r.vy * 0.5 };
    ball.target = receiver; ball.t = 0; ball.dur = clamp(d / 20, 0.45, 1.5);
    ball.vz = d > 25 ? rnd(m, 4, 7) : 0;
  }

  function moveBall(m, dt) {
    const ball = m.ball;
    ball.t += dt;
    if (ball.phase === "dribble") {
      const c = m.players[ball.carrier];
      ball.x = lerp(ball.x, c.x + (c.side === 0 ? 0.7 : -0.7), 0.35);
      ball.y = lerp(ball.y, c.y, 0.35); ball.z = 0;
      if (ball.t > ball.dur) startPass(m);
      return;
    }
    const k = clamp(ball.t / ball.dur, 0, 1), e = 1 - Math.pow(1 - k, 2);
    ball.x = lerp(ball.from.x, ball.to.x, e); ball.y = lerp(ball.from.y, ball.to.y, e);
    ball.z = ball.vz * Math.sin(Math.PI * k);
    if (k < 1) return;
    if (ball.phase === "shot") {
      const shooter = ball.to.x > 52 ? 0 : 1;
      ball.carrier = m.players.findIndex(p => p.gk && p.side !== shooter);
      ball.dur = 1.6;
    } else {
      ball.carrier = ball.target; ball.dur = rnd(m, 0.6, 2.2);
    }
    ball.phase = "dribble"; ball.t = 0;
  }

  function movePlayers(m, dt) {
    const ball = m.ball;
    const poss = m.players[ball.carrier].side, shift = (ball.x - 52.5) * 0.55;
    /* Ο αμυνόμενος πιο κοντά πιέζει, ο δεύτερος καλύπτει. Κανείς δεν πατά πάνω στην μπάλα. */
    const def = teammates(m, 1 - poss).filter(i => !m.players[i].gk)
      .sort((a, b) => dist(m.players[a], ball) - dist(m.players[b], ball));
    const presser = def[0], cover = def[1];
    const toGoal = Math.sign(((1 - poss) === 0 ? 0 : L) - ball.x) || 1;

    m.players.forEach((p, i) => {
      let tx, ty;
      if (p.gk) {
        tx = p.side === 0 ? 3 : L - 3; ty = clamp(lerp(34, ball.y, 0.25), 28, 40);
      } else {
        const push = p.side === poss ? (p.side === 0 ? 6 : -6) : (p.side === 0 ? -4 : 4);
        p.ph += dt * 0.7;
        tx = p.bx + shift + push + Math.sin(p.ph) * 1.5;
        ty = lerp(p.by, ball.y, 0.18) + Math.cos(p.ph * 1.3) * 1.5;
        if (i === presser) { tx = ball.x + toGoal * 1.6; ty = ball.y; }
        if (i === cover) { tx = ball.x + toGoal * 8; ty = lerp(ball.y, 34, 0.3); }
        if (i === ball.carrier && ball.phase === "dribble") { tx = p.x + (p.side === 0 ? 4 : -4); ty = p.y + Math.sin(p.ph * 2) * 2; }
        if (ball.phase === "pass" && i === ball.target) { tx = ball.to.x; ty = ball.to.y; }
      }
      tx = clamp(tx, 1, L - 1); ty = clamp(ty, 1, W - 1);
      const fast = i === ball.carrier || i === presser || i === ball.target;
      const maxV = fast ? 7 : 4.8;
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(maxV, d * 1.4);
      p.vx = lerp(p.vx, dx / d * sp, 0.08); p.vy = lerp(p.vy, dy / d * sp, 0.08);
      p.x += p.vx * dt; p.y += p.vy * dt;
    });
  }

  /* Απόσταση ασφαλείας: δύο παίκτες δεν «λιώνουν» ποτέ σε έναν, ούτε βγαίνουν έξω. */
  function separate(m) {
    const ps = m.players;
    for (let pass = 0; pass < 6; pass++) {
      let worst = 0;
      for (let a = 0; a < ps.length; a++) {
        for (let b = a + 1; b < ps.length; b++) {
          const A = ps[a], B = ps[b];
          let dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
          if (d >= MIN_GAP) continue;
          if (d < 1e-6) { dx = (a % 2 ? 1 : -1); dy = 0.5; d = Math.hypot(dx, dy); }
          const push = (MIN_GAP - d) / 2 + 1e-4, ux = dx / d, uy = dy / d;
          A.x -= ux * push; A.y -= uy * push; B.x += ux * push; B.y += uy * push;
          worst = Math.max(worst, MIN_GAP - d);
        }
      }
      ps.forEach(p => { p.x = clamp(p.x, 0.5, L - 0.5); p.y = clamp(p.y, 0.5, W - 0.5); });
      if (worst === 0) break;
    }
  }

  function stepMatch(m, dt) {
    moveBall(m, dt);
    movePlayers(m, dt);
    separate(m);
  }

  /* ---- AI κάμερα: ομαλή παρακολούθηση (κρίσιμη απόσβεση) ----------------- */
  function createCamera() { return { x: 52.5, y: 30, vx: 0, vy: 0, fov: 32, vf: 0 }; }

  function updateCamera(cam, ball, dt) {
    const lead = ball.phase === "pass" && ball.from && ball.to ? (ball.to.x - ball.from.x) * 0.25 : 0;
    const tx = clamp(ball.x + lead, 13, 92), ty = lerp(30, ball.y, 0.65);
    const tf = Math.min(ball.x, L - ball.x) < 22 ? 25 : 32;
    const k = 3.2, c = 2 * Math.sqrt(k), kf = 2.2, cf = 2 * Math.sqrt(kf);
    cam.vx += (k * (tx - cam.x) - c * cam.vx) * dt;
    cam.vy += (k * (ty - cam.y) - c * cam.vy) * dt;
    cam.vf += (kf * (tf - cam.fov) - cf * cam.vf) * dt;
    cam.x += cam.vx * dt; cam.y += cam.vy * dt; cam.fov += cam.vf * dt;
  }

  function basis(cam) {
    let fx = cam.x - C.x, fy = cam.y - C.y, fz = -C.z, n = Math.hypot(fx, fy, fz);
    fx /= n; fy /= n; fz /= n;
    let rx = fy, ry = -fx; n = Math.hypot(rx, ry); rx /= n; ry /= n;
    return { f: [fx, fy, fz], r: [rx, ry, 0], u: [ry * fz, -rx * fz, rx * fy - ry * fx] };
  }

  /* ---- Προβολές: κάδρο AI (προοπτική) και φακός (κυλινδρικό πανόραμα) ---- */
  function perspective(cam, w, h) {
    const B = basis(cam), foc = (w / 2) / Math.tan(cam.fov * DEG / 2);
    return (X, Y, Z) => {
      const dx = X - C.x, dy = Y - C.y, dz = Z - C.z;
      const zc = dx * B.f[0] + dy * B.f[1] + dz * B.f[2];
      if (zc < 0.5) return null;
      const xc = dx * B.r[0] + dy * B.r[1], yc = dx * B.u[0] + dy * B.u[1] + dz * B.u[2];
      return { x: w / 2 + xc / zc * foc, y: h / 2 - yc / zc * foc, s: foc / zc };
    };
  }

  const YAW = 80, EL0 = -19, ELR = 14;
  function panorama(w, h) {
    const ppd = (w / 2) / YAW;
    return (X, Y, Z) => {
      const dx = X - C.x, dy = Y - C.y, dz = Z - C.z;
      const yaw = Math.atan2(dx, dy) / DEG, el = Math.atan2(dz, Math.hypot(dx, dy)) / DEG;
      return { x: w / 2 + yaw * ppd, y: h / 2 - (el - EL0) / ELR * (h / 2), s: ppd * 57.3 / Math.hypot(dx, dy, dz) };
    };
  }

  /* Οι 4 γωνίες του κάδρου AI, ακτίνες από τον φακό, στο αντίστοιχο σημείο */
  function frameRays(cam) {
    const B = basis(cam), foc = 1 / Math.tan(cam.fov * DEG / 2), asp = 9 / 16;
    return [[-1, -asp], [1, -asp], [1, asp], [-1, asp]].map(([a, b]) => [
      B.f[0] * foc + B.r[0] * a + B.u[0] * b,
      B.f[1] * foc + B.r[1] * a + B.u[1] * b,
      B.f[2] * foc + B.r[2] * a + B.u[2] * b
    ]);
  }

  /* Πού «πατάει» στο έδαφος το κάδρο: για τον χάρτη κάτοψης */
  function footprint(cam) {
    return frameRays(cam).map(([dx, dy, dz]) => {
      const t = dz < -0.01 ? Math.min(400, -C.z / dz) : 400;
      return { x: C.x + dx * t, y: C.y + dy * t };
    });
  }

  global.ION_CAMSIM = {
    PITCH, CAMERA_POS, MIN_GAP, YAW, EL0, ELR,
    createMatch, stepMatch, createCamera, updateCamera,
    perspective, panorama, footprint, frameRays
  };
})(window);
