/* ==========================================================================
   ΙΩΝΙΚΟΣ 1965 :: Κάμερες, η σελίδα του γραφείου
   Η διαδρομή του αγώνα σε 5 βήματα: Κάμερα, AI, Ίντερνετ, Εφαρμογή, Αρχείο.
   Χρησιμοποιεί το ION_CAMSIM για τον αγώνα και την κάμερα.
   ========================================================================== */
(function (global) {
  "use strict";

  const S = global.ION_CAMSIM;
  const L = S.PITCH.L, W = S.PITCH.W, C = S.CAMERA_POS;
  const STEP_MS = 7000, HOLD_MS = 20000;
  const lerp = (a, b, t) => a + (b - a) * t;

  const ICONS = {
    camera: '<rect x="5" y="3" width="14" height="7" rx="2.5"/><circle cx="9" cy="6.5" r="1.6"/><circle cx="15" cy="6.5" r="1.6"/><path d="M12 10v11M8 21h8"/>',
    ai: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M3.5 9V6h3M20.5 9V6h-3M3.5 15v3h3M20.5 15v3h-3"/><circle cx="12" cy="12" r="2.2"/>',
    internet: '<path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.6 1.6A3.8 3.8 0 0 1 17.5 18Z"/><path d="M12 15v-5M9.8 12.2 12 10l2.2 2.2"/>',
    app: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>'
  };
  const svg = id => '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[id] + "</svg>";

  /* ======================================================================
     Σχεδίαση σκηνής (από το εγκεκριμένο πρόχειρο)
     ====================================================================== */
  function drawScene(g, w, h, P, m, opt) {
    const ball = m.ball;
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#0b0e26"); sky.addColorStop(1, "#141938");
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const seg = (a, b, n) => { const o = []; for (let i = 0; i <= n; i++) o.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), lerp(a[2] || 0, b[2] || 0, i / n)]); return o; };
    function poly(pts, fill) {
      const q = pts.map(p => P(p[0], p[1], p[2] || 0)); if (q.some(p => !p)) return;
      g.beginPath(); g.moveTo(q[0].x, q[0].y); for (let i = 1; i < q.length; i++) g.lineTo(q[i].x, q[i].y);
      g.closePath(); g.fillStyle = fill; g.fill();
    }
    function quad(x0, y0, x1, y1, fill, z0, z1) {
      z0 = z0 || 0; z1 = z1 || 0;
      poly([].concat(seg([x0, y0, z0], [x1, y0, z0], 2), seg([x1, y0, z0], [x1, y1, z1], 10),
                     seg([x1, y1, z1], [x0, y1, z1], 2), seg([x0, y1, z1], [x0, y0, z0], 10)), fill);
    }
    function line(pts, width) {
      let on = false; g.beginPath();
      pts.forEach(a => { const p = P(a[0], a[1], 0); if (!p) { on = false; return; } if (!on) { g.moveTo(p.x, p.y); on = true; } else g.lineTo(p.x, p.y); });
      g.lineWidth = width; g.stroke();
    }
    const dense = (a, b) => seg(a, b, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5));

    for (let x = -12; x < L + 12; x += 3) quad(x, W + 4, x + 3, W + 14, "#1b1f45", 0, 9);
    for (let i = 0; i < 90; i++) {
      const p = P(-8 + i * 1.35, W + 7 + (i % 3) * 2, 2.5 + (i % 3) * 1.8);
      if (p) { g.fillStyle = i % 4 === 0 ? "rgba(110,113,192,.55)" : "rgba(207,156,29,.35)"; g.fillRect(p.x, p.y, Math.max(1.5, p.s * .5), Math.max(1.5, p.s * .6)); }
    }
    for (let x = -8; x < L + 8; x += 4) quad(x, -5, x + 4, W + 4, "#1d5a33");
    for (let i = 0; i < 20; i++) quad(i * L / 20, 0, (i + 1) * L / 20, W, i % 2 ? "#2b7a45" : "#256d3d");

    g.strokeStyle = "rgba(255,255,255,.85)"; g.lineCap = "round"; g.lineJoin = "round";
    const lw = Math.max(1, h / 360);
    [[[0, 0], [L, 0]], [[L, 0], [L, W]], [[L, W], [0, W]], [[0, W], [0, 0]], [[52.5, 0], [52.5, W]]].forEach(s => line(dense(s[0], s[1]), lw));
    const circ = []; for (let a = 0; a <= 72; a++) circ.push([52.5 + 9.15 * Math.cos(a / 72 * 2 * Math.PI), 34 + 9.15 * Math.sin(a / 72 * 2 * Math.PI)]);
    line(circ, lw);
    [[0, 1], [L, -1]].forEach(([gx, d]) => {
      const box = [[gx, 13.85], [gx + d * 16.5, 13.85], [gx + d * 16.5, 54.15], [gx, 54.15]];
      const six = [[gx, 24.85], [gx + d * 5.5, 24.85], [gx + d * 5.5, 43.15], [gx, 43.15]];
      for (let i = 0; i < 3; i++) { line(dense(box[i], box[i + 1]), lw); line(dense(six[i], six[i + 1]), lw); }
    });

    const items = m.players.map(p => ({ p, d: Math.hypot(p.x - C.x, p.y - C.y) }));
    items.push({ ball: 1, d: Math.hypot(ball.x - C.x, ball.y - C.y) });
    [[0, -1], [L, 1]].forEach(([gx, dd]) => items.push({ goal: gx, dir: dd, d: Math.hypot(gx - C.x, 34 - C.y) }));
    items.sort((a, b) => b.d - a.d);
    const det = [];
    items.forEach(it => {
      if (it.goal !== undefined) {
        const gx = it.goal, a = P(gx, 30.34, 0), b = P(gx, 30.34, 2.44), c = P(gx, 37.66, 2.44), d = P(gx, 37.66, 0);
        const a2 = P(gx + it.dir * 2, 30.34, 0), d2 = P(gx + it.dir * 2, 37.66, 0);
        if ([a, b, c, d, a2, d2].some(p => !p)) return;
        g.fillStyle = "rgba(255,255,255,.12)";
        g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d2.x, d2.y); g.lineTo(a2.x, a2.y); g.closePath(); g.fill();
        g.strokeStyle = "#fff"; g.lineWidth = Math.max(1.2, a.s * 0.12);
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.stroke();
        return;
      }
      if (it.ball) {
        const sh = P(ball.x, ball.y, 0), b = P(ball.x, ball.y, 0.11 + ball.z);
        if (!sh || !b) return;
        g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(sh.x, sh.y, Math.max(2, sh.s * 0.22), Math.max(1, sh.s * 0.08), 0, 0, 7); g.fill();
        const r = Math.max(opt.minBall, b.s * 0.16);
        g.fillStyle = "#fff"; g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.fill();
        det.push({ ball: 1, x: b.x, y: b.y, r: Math.max(8, r * 3) });
        return;
      }
      const p = it.p, foot = P(p.x, p.y, 0), head = P(p.x, p.y, 1.8);
      if (!foot || !head) return;
      const hgt = Math.max(opt.minH, foot.y - head.y), wid = Math.max(2, hgt * 0.32);
      g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(foot.x, foot.y, wid * 0.9, wid * 0.28, 0, 0, 7); g.fill();
      const run = Math.sin((p.x + p.y) * 2.2) * wid * 0.25;
      g.strokeStyle = p.kit === "home" ? "#e9ecff" : "#1a1a1a"; g.lineWidth = wid * 0.34;
      g.beginPath(); g.moveTo(foot.x - run, foot.y); g.lineTo(foot.x, foot.y - hgt * 0.45);
      g.moveTo(foot.x + run, foot.y); g.lineTo(foot.x, foot.y - hgt * 0.45); g.stroke();
      g.fillStyle = p.gk ? (p.kit === "home" ? "#CF9C1D" : "#22c55e") : (p.kit === "home" ? "#343795" : "#c0262d");
      g.beginPath(); g.roundRect(foot.x - wid / 2, foot.y - hgt * 0.86, wid, hgt * 0.46, wid * 0.3); g.fill();
      if (p.kit === "home" && !p.gk) { g.fillStyle = "#fff"; g.fillRect(foot.x - wid * 0.08, foot.y - hgt * 0.84, wid * 0.16, hgt * 0.42); }
      g.fillStyle = "#f1c9a5"; g.beginPath(); g.arc(foot.x, foot.y - hgt * 0.93, wid * 0.24, 0, 7); g.fill();
      det.push({ x: foot.x - wid * 0.85, y: foot.y - hgt * 1.07, w: wid * 1.7, h: hgt * 1.1, home: p.kit === "home" });
    });

    const vg = g.createRadialGradient(w / 2, h * 0.55, h * 0.2, w / 2, h * 0.55, Math.max(w, h) * 0.6);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.35)");
    g.fillStyle = vg; g.fillRect(0, 0, w, h);

    if (opt.boxes) {
      g.lineWidth = 1.5; g.font = "600 " + Math.round(Math.max(11, h / 40)) + "px Inter, system-ui, sans-serif";
      det.forEach(d => {
        if (d.ball) {
          g.strokeStyle = "#E2B54A"; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.stroke();
          g.fillStyle = "#E2B54A"; g.fillText("μπάλα", d.x + d.r + 4, d.y - d.r * 0.6);
        } else {
          g.strokeStyle = d.home ? "rgba(142,145,255,.95)" : "rgba(255,120,120,.9)";
          g.strokeRect(d.x, d.y, d.w, d.h);
        }
      });
    }
  }

  /* Το κάδρο του AI ως περίγραμμα μέσα στο πανόραμα */
  function drawCrop(g, w, h, P, cam) {
    const rays = S.frameRays(cam);
    const at = (a, b) => {
      const r0 = rays[0], r1 = rays[1], r2 = rays[2], r3 = rays[3];
      const top = [lerp(r3[0], r2[0], a), lerp(r3[1], r2[1], a), lerp(r3[2], r2[2], a)];
      const bot = [lerp(r0[0], r1[0], a), lerp(r0[1], r1[1], a), lerp(r0[2], r1[2], a)];
      const v = [lerp(top[0], bot[0], b), lerp(top[1], bot[1], b), lerp(top[2], bot[2], b)];
      return P(C.x + v[0] * 40, C.y + v[1] * 40, C.z + v[2] * 40);
    };
    const path = [];
    for (let i = 0; i <= 12; i++) path.push(at(i / 12, 0));
    for (let i = 0; i <= 12; i++) path.push(at(1, i / 12));
    for (let i = 12; i >= 0; i--) path.push(at(i / 12, 1));
    for (let i = 12; i >= 0; i--) path.push(at(0, i / 12));
    g.save();
    g.beginPath(); g.rect(0, 0, w, h);
    g.moveTo(path[0].x, path[0].y); path.forEach(p => g.lineTo(p.x, p.y)); g.closePath();
    g.fillStyle = "rgba(5,7,19,.5)"; g.fill("evenodd");
    g.beginPath(); g.moveTo(path[0].x, path[0].y); path.forEach(p => g.lineTo(p.x, p.y)); g.closePath();
    g.strokeStyle = "#E2B54A"; g.lineWidth = 3; g.stroke();
    g.fillStyle = "#E2B54A"; g.font = "800 18px Inter, system-ui, sans-serif";
    g.fillText("ΚΑΔΡΟ AI", path[0].x + 8, path[0].y - 10);
    g.restore();
  }

  function drawMap(g, w, h, m, cam) {
    const pad = 18, sx = (w - pad * 2) / L, sy = (h - pad * 2) / W;
    const X = x => pad + x * sx, Y = y => pad + (W - y) * sy;
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#0e2a1c"; g.beginPath(); g.roundRect(0, 0, w, h, 14); g.fill();
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.5;
    g.strokeRect(X(0), Y(W), L * sx, W * sy);
    g.beginPath(); g.moveTo(X(52.5), Y(0)); g.lineTo(X(52.5), Y(W)); g.stroke();
    g.beginPath(); g.ellipse(X(52.5), Y(34), 9.15 * sx, 9.15 * sy, 0, 0, 7); g.stroke();
    g.strokeRect(X(0), Y(54.15), 16.5 * sx, 40.3 * sy); g.strokeRect(X(L - 16.5), Y(54.15), 16.5 * sx, 40.3 * sy);
    g.save(); g.beginPath(); g.rect(X(-3), Y(W + 3), (L + 6) * sx, (W + 6) * sy); g.clip();
    const pts = S.footprint(cam);
    g.beginPath(); g.moveTo(X(pts[0].x), Y(pts[0].y)); pts.slice(1).forEach(p => g.lineTo(X(p.x), Y(p.y))); g.closePath();
    g.fillStyle = "rgba(207,156,29,.18)"; g.fill();
    g.strokeStyle = "rgba(226,181,74,.95)"; g.lineWidth = 2; g.stroke();
    g.restore();
    g.fillStyle = "#E2B54A"; g.beginPath(); g.roundRect(X(52.5) - 9, Y(0) + 4, 18, 9, 3); g.fill();
    m.players.forEach(p => {
      g.fillStyle = p.gk ? (p.side === 0 ? "#CF9C1D" : "#22c55e") : (p.side === 0 ? "#8E91FF" : "#ff6b6b");
      g.beginPath(); g.arc(X(p.x), Y(p.y), 5, 0, 7); g.fill();
    });
    g.fillStyle = "#fff"; g.beginPath(); g.arc(X(m.ball.x), Y(m.ball.y), 4, 0, 7); g.fill();
  }

  /* ======================================================================
     Σκηνή ανά βήμα
     ====================================================================== */
  function makeStage(g, SW, SH, src) {
    const FONT = "Inter, system-ui, sans-serif";
    function label(text, x, y, gold) {
      g.font = "700 20px " + FONT; const w = g.measureText(text).width + 24;
      g.fillStyle = "rgba(7,8,26,.8)"; g.beginPath(); g.roundRect(x, y, w, 36, 9); g.fill();
      g.strokeStyle = gold ? "rgba(226,181,74,.7)" : "rgba(255,255,255,.1)"; g.lineWidth = 1; g.stroke();
      g.fillStyle = gold ? "#E2B54A" : "#EEF0FA"; g.fillText(text, x + 12, y + 24);
    }
    function framed(img, x, y, w, h, r) {
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, r || 14); g.clip(); g.drawImage(img, x, y, w, h); g.restore();
      g.strokeStyle = "#1D2043"; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, r || 14); g.stroke();
    }
    function bg() {
      const gr = g.createRadialGradient(SW * 0.5, -100, 100, SW * 0.5, SH * 0.3, SW * 0.8);
      gr.addColorStop(0, "#151a4a"); gr.addColorStop(1, "#06081a");
      g.fillStyle = gr; g.fillRect(0, 0, SW, SH);
    }
    function mast(x, y, s) {
      g.fillStyle = "#2A2D52"; g.fillRect(x - 6 * s, y, 12 * s, 300 * s);
      g.fillStyle = "#161936"; g.strokeStyle = "#6E71C0"; g.lineWidth = 2;
      g.beginPath(); g.roundRect(x - 60 * s, y - 50 * s, 120 * s, 56 * s, 16 * s); g.fill(); g.stroke();
      [-28, 28].forEach(dx => {
        g.fillStyle = "#07081A"; g.strokeStyle = "#CF9C1D"; g.lineWidth = 3;
        g.beginPath(); g.arc(x + dx * s, y - 22 * s, 14 * s, 0, 7); g.fill(); g.stroke();
      });
    }
    function packets(x0, y0, cx, cy, x1, y1, t, n) {
      g.strokeStyle = "rgba(110,113,192,.35)"; g.lineWidth = 2; g.setLineDash([8, 8]);
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); g.setLineDash([]);
      for (let k = 0; k < n; k++) {
        const u = (t * 0.45 + k / n) % 1, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
        const px = a * x0 + b * cx + c * x1, py = a * y0 + b * cy + c * y1;
        g.fillStyle = "#E2B54A"; g.beginPath(); g.arc(px, py, 6, 0, 7); g.fill();
        g.fillStyle = "rgba(226,181,74,.25)"; g.beginPath(); g.arc(px, py, 12, 0, 7); g.fill();
      }
    }
    function cloud(x, y, s) {
      g.fillStyle = "#161936"; g.strokeStyle = "#6E71C0"; g.lineWidth = 2.5;
      g.beginPath();
      g.arc(x - 70 * s, y + 10 * s, 50 * s, Math.PI * 0.5, Math.PI * 1.5);
      g.arc(x - 20 * s, y - 40 * s, 62 * s, Math.PI * 1.05, Math.PI * 1.85);
      g.arc(x + 55 * s, y - 10 * s, 52 * s, Math.PI * 1.25, Math.PI * 0.5);
      g.closePath(); g.fill(); g.stroke();
    }
    function phone(x, y, w, h, inside) {
      g.fillStyle = "#000"; g.beginPath(); g.roundRect(x, y, w, h, 34); g.fill();
      g.strokeStyle = "#2A2D52"; g.lineWidth = 2; g.stroke();
      g.save(); g.beginPath(); g.roundRect(x + 10, y + 10, w - 20, h - 20, 26); g.clip();
      g.fillStyle = "#07081A"; g.fillRect(x + 10, y + 10, w - 20, h - 20);
      inside(x + 10, y + 10, w - 20, h - 20);
      g.restore();
      g.fillStyle = "#000"; g.beginPath(); g.roundRect(x + w / 2 - 40, y + 18, 80, 18, 9); g.fill();
    }
    function liveBadge(x, y) {
      g.fillStyle = "#FF3B30"; g.beginPath(); g.roundRect(x, y, 70, 26, 6); g.fill();
      g.fillStyle = "#fff"; g.font = "800 14px " + FONT; g.fillText("● LIVE", x + 9, y + 18);
    }
    function chat(x, y, w, lines) {
      lines.forEach((l, i) => {
        g.fillStyle = "#0F1126"; g.beginPath(); g.roundRect(x, y + i * 46, w, 38, 10); g.fill();
        g.fillStyle = l[1]; g.font = "700 15px " + FONT; g.fillText(l[0], x + 12, y + i * 46 + 25);
        const nw = g.measureText(l[0] + " ").width;
        g.fillStyle = "#D7D9F0"; g.font = "500 15px " + FONT; g.fillText(l[2], x + 12 + nw, y + i * 46 + 25);
      });
    }

    return function draw(step, t) {
      const OUT = src.out, PANO = src.pano, MAP = src.map;
      bg();
      if (step === 0) {
        mast(180, 330, 1.25);
        g.fillStyle = "rgba(207,156,29,.08)";
        g.beginPath(); g.moveTo(215, 300); g.lineTo(360, 170); g.lineTo(360, 610); g.closePath(); g.fill();
        framed(PANO, 360, 170, 1200, 330);
        label("Ο φακός: ολόκληρο το γήπεδο σε μία εικόνα", 360, 120, true);
        g.fillStyle = "#8C8FB5"; g.font = "500 20px " + FONT;
        g.fillText("Ιστός 6 έως 10 μέτρων στη σέντρα", 92, 720);
      } else if (step === 1) {
        framed(PANO, 40, 40, 1520, 418);
        label("1 · Πανόραμα και αναγνώριση", 56, 56);
        framed(OUT, 40, 488, 700, 394);
        label("2 · Το κάδρο που βγαίνει", 56, 504, true);
        framed(MAP, 770, 488, 600, 392);
        label("Τι κοιτάζει τώρα", 786, 504);
        g.font = "600 18px " + FONT;
        ["Βρίσκει την μπάλα", "Βρίσκει τους παίκτες", "Ακολουθεί ομαλά", "Ζουμ στην εστία"].forEach((s, k) => {
          g.fillStyle = "#E2B54A"; g.beginPath(); g.arc(1398, 560 + k * 70, 6, 0, 7); g.fill();
          g.fillStyle = "#D7D9F0"; g.fillText(s, 1414, 566 + k * 70);
        });
      } else if (step === 2) {
        framed(OUT, 60, 290, 520, 292);
        label("Από την κάμερα", 76, 306, true);
        cloud(800, 430, 1.25);
        g.textAlign = "center";
        g.fillStyle = "#EEF0FA"; g.font = "800 24px " + FONT; g.fillText("Ιωνικός TV", 790, 440);
        g.fillStyle = "#8C8FB5"; g.font = "500 17px " + FONT; g.fillText("ελέγχει την κάρτα μέλους", 790, 470);
        g.textAlign = "left";
        packets(580, 436, 650, 380, 690, 430, t, 5);
        [230, 450, 670].forEach((y, k) => {
          packets(900, 430, 1060, y, 1240, y, t + k * 0.3, 4);
          g.fillStyle = "#000"; g.beginPath(); g.roundRect(1250, y - 70, 84, 140, 16); g.fill();
          g.strokeStyle = "#2A2D52"; g.lineWidth = 2; g.stroke();
          g.save(); g.beginPath(); g.roundRect(1256, y - 64, 72, 128, 12); g.clip();
          g.drawImage(OUT, 1216, y - 26, 152, 86); g.restore();
          g.fillStyle = "#10B981"; g.beginPath(); g.arc(1360, y, 13, 0, 7); g.fill();
          g.strokeStyle = "#07081A"; g.lineWidth = 3;
          g.beginPath(); g.moveTo(1353, y); g.lineTo(1358, y + 5); g.lineTo(1367, y - 5); g.stroke();
        });
        g.fillStyle = "#8C8FB5"; g.font = "600 17px " + FONT; g.fillText("Μέλη με ενεργή συνδρομή", 1240, 790);
      } else if (step === 3) {
        phone(170, 90, 360, 720, (x, y, w) => {
          g.fillStyle = "#343795"; g.fillRect(x, y, w, 64);
          g.fillStyle = "#fff"; g.font = "800 18px " + FONT; g.fillText("ΙΩΝΙΚΟΣ TV", x + 18, y + 42);
          g.drawImage(OUT, x, y + 64, w, w * 9 / 16); liveBadge(x + 12, y + 76);
          g.fillStyle = "#EEF0FA"; g.font = "800 20px " + FONT; g.fillText("Ιωνικός vs Προοδευτική 2-1", x + 16, y + 64 + w * 9 / 16 + 36);
          chat(x + 14, y + 64 + w * 9 / 16 + 60, w - 28, [["Μάκης", "#E2B54A", "Πάμε γερά!"], ["Νίκος", "#7FD1FF", "Τι πάσα ήταν αυτή"], ["Ελένη", "#34D399", "Γκολάρα!"], ["Σπύρος", "#E2B54A", "Από το 1965 εδώ"]]);
        });
        const lx = 640, ly = 200, lw = 820, lh = 470;
        g.fillStyle = "#000"; g.beginPath(); g.roundRect(lx, ly, lw, lh, 18); g.fill();
        g.strokeStyle = "#2A2D52"; g.lineWidth = 2; g.stroke();
        g.save(); g.beginPath(); g.roundRect(lx + 14, ly + 14, lw - 28, lh - 28, 8); g.clip();
        g.fillStyle = "#0B0D22"; g.fillRect(lx + 14, ly + 14, lw - 28, lh - 28);
        g.drawImage(OUT, lx + 14, ly + 14, 540, 304); liveBadge(lx + 28, ly + 28);
        chat(lx + 570, ly + 30, 220, [["Κώστας", "#7FD1FF", "Πάμε!"], ["Άννα", "#34D399", "Τεράστιος"], ["Λάκης", "#8C8FB5", "Τέλειο"]]);
        g.fillStyle = "#E2B54A"; g.font = "800 15px " + FONT; g.fillText("ΨΗΦΟΦΟΡΙΑ: MVP ΑΓΩΝΑ;", lx + 570, ly + 200);
        [["Νικολάου", 72], ["Δήμου", 28]].forEach((o, k) => {
          g.fillStyle = "#161936"; g.beginPath(); g.roundRect(lx + 570, ly + 214 + k * 44, 220, 34, 8); g.fill();
          g.fillStyle = "rgba(52,55,149,.9)"; g.beginPath(); g.roundRect(lx + 570, ly + 214 + k * 44, 220 * o[1] / 100, 34, 8); g.fill();
          g.fillStyle = "#fff"; g.font = "700 14px " + FONT; g.fillText(o[0] + "  " + o[1] + "%", lx + 582, ly + 236 + k * 44);
        });
        g.restore();
        g.fillStyle = "#1b1f45";
        g.beginPath(); g.moveTo(lx - 50, ly + lh); g.lineTo(lx + lw + 50, ly + lh); g.lineTo(lx + lw + 10, ly + lh + 26); g.lineTo(lx - 10, ly + lh + 26); g.closePath(); g.fill();
        label("Κινητό, τάμπλετ ή υπολογιστής", lx, ly + lh + 60, true);
      } else {
        const cw = 470, ch = 264;
        src.archive.forEach((a, k) => {
          const x = 70 + (k % 3) * (cw + 30), y = 70 + Math.floor(k / 3) * (ch + 120);
          framed(a.img, x, y, cw, ch, 12);
          g.fillStyle = "rgba(7,8,26,.75)"; g.beginPath(); g.arc(x + cw / 2, y + ch / 2, 30, 0, 7); g.fill();
          g.fillStyle = "#fff"; g.beginPath();
          g.moveTo(x + cw / 2 - 9, y + ch / 2 - 13); g.lineTo(x + cw / 2 + 14, y + ch / 2); g.lineTo(x + cw / 2 - 9, y + ch / 2 + 13);
          g.closePath(); g.fill();
          g.fillStyle = "#EEF0FA"; g.font = "700 19px " + FONT; g.fillText(a.title, x, y + ch + 34);
          g.fillStyle = "#8C8FB5"; g.font = "600 17px " + FONT; g.fillText("Τελικό " + a.score + " · ολόκληρος ο αγώνας", x, y + ch + 62);
          if (a.highlight) {
            g.fillStyle = "#CF9C1D"; g.beginPath(); g.roundRect(x + 12, y + 12, 112, 30, 8); g.fill();
            g.fillStyle = "#07081A"; g.font = "800 15px " + FONT; g.fillText("★ " + a.highlight, x + 22, y + 33);
          }
        });
      }
    };
  }

  /* ======================================================================
     mount: χτίζει τη σελίδα, τρέχει την ξενάγηση, καθαρίζει στο destroy
     ====================================================================== */
  function mount(container, opts) {
    const D = global.ION_DATA.CAMERAS;
    const el = global.ION.el;
    const reduce = !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const off = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    const src = { pano: off(1600, 440), out: off(1280, 720), map: off(720, 470), archive: [] };
    const gP = src.pano.getContext("2d"), gO = src.out.getContext("2d"), gM = src.map.getContext("2d");

    const m = S.createMatch(), cam = S.createCamera();
    const tick = dt => { S.stepMatch(m, dt); S.updateCamera(cam, m.ball, dt); };

    /* Στιγμιότυπα για το αρχείο, «τρέχοντας» τον αγώνα μπροστά */
    D.archive.forEach(a => {
      const n = Math.round(60 * (3 + Math.random() * 4));
      for (let i = 0; i < n; i++) tick(1 / 60);
      drawScene(gO, 1280, 720, S.perspective(cam, 1280, 720), m, { boxes: false, minBall: 3, minH: 6 });
      const img = off(640, 360); img.getContext("2d").drawImage(src.out, 0, 0, 640, 360);
      src.archive.push(Object.assign({ img }, a));
    });

    /* ---- DOM ---- */
    const root = el("div", { class: "cam" });
    const top = el("div", { class: "cam-top" }, [
      el("span", { class: "cam-status" }, [el("span", { class: "dot" }), document.createTextNode(" " + D.status)]),
      el("a", { class: "btn btn--ghost btn--sm", href: opts.liveHref, text: "Ζωντανά στο Ιωνικός TV" })
    ]);
    const flow = el("nav", { class: "cam-flow", "aria-label": "Τα βήματα της μετάδοσης" });
    const nodes = D.steps.map((s, i) => {
      const b = el("button", { class: "cam-node", type: "button", "aria-pressed": "false",
        html: '<span class="cam-node__ic">' + svg(s.id) + "</span><b>" + s.label + "</b><small>" + s.sub + "</small>",
        onclick() { setStep(i, true); } });
      flow.appendChild(b);
      return b;
    });
    const canvas = el("canvas", { class: "cam-canvas", width: "1600", height: "900", role: "img", "aria-label": "Η διαδρομή του αγώνα από την κάμερα στα μέλη" });
    const bar = el("i", { class: "cam-bar" });
    const stage = el("div", { class: "cam-stage" }, [canvas, bar]);
    const capN = el("span", { class: "cam-cap__n" });
    const capT = el("h3"), capP = el("p");
    const caption = el("div", { class: "cam-cap" }, [capN, el("div", {}, [capT, capP])]);
    const needs = el("div", { class: "cam-needs" }, D.needs.map(n => el("div", { class: "card cam-need" }, [el("b", { text: n.title }), el("span", { text: n.text })])));
    const poster = el("canvas", { class: "cam-poster", width: "1280", height: "720", "aria-hidden": "true" });
    const video = el("section", { class: "cam-video" }, [
      el("h3", { text: D.video.title }),
      el("div", { class: "cam-player" }, [poster, el("div", { class: "cam-player__note" }, [el("span", { text: D.video.note })])])
    ]);
    root.append(top, flow, stage, caption, needs, video);
    container.appendChild(root);

    const draw = makeStage(canvas.getContext("2d"), 1600, 900, src);
    const gPoster = poster.getContext("2d");

    /* ---- Ξενάγηση ---- */
    let active = 0, stepT = 0, holdUntil = 0, T = 0, frames = 0;
    function setStep(i, manual) {
      active = i; stepT = 0;
      nodes.forEach((n, k) => {
        n.classList.toggle("is-on", k === i);
        n.classList.toggle("is-done", k < i);
        n.setAttribute("aria-pressed", String(k === i));
      });
      capN.textContent = String(i + 1);
      capT.textContent = D.steps[i].title;
      capP.textContent = D.steps[i].text;
      bar.classList.remove("is-run"); void bar.offsetWidth;
      if (manual) holdUntil = performance.now() + HOLD_MS;
      if (!manual && !reduce) bar.classList.add("is-run");
      if (reduce || !running) render();
    }

    function render() {
      const Pp = S.panorama(1600, 440);
      drawScene(gP, 1600, 440, Pp, m, { boxes: active === 1, minBall: 2.5, minH: 7 });
      if (active === 1) drawCrop(gP, 1600, 440, Pp, cam);
      drawScene(gO, 1280, 720, S.perspective(cam, 1280, 720), m, { boxes: false, minBall: 3, minH: 6 });
      if (active === 1) drawMap(gM, 720, 470, m, cam);
      draw(active, T);
    }

    /* ---- Ένας και μόνο βρόχος ---- */
    let raf = 0, running = false, destroyed = false, last = 0;
    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; frames++;
      tick(dt);
      if (holdUntil && now > holdUntil) { holdUntil = 0; setStep(active, false); }
      if (!holdUntil) { stepT += dt * 1000; if (stepT > STEP_MS) setStep((active + 1) % D.steps.length, false); }
      render();
      raf = global.requestAnimationFrame(frame);
    }
    function start() {
      if (destroyed || running || reduce) return;
      running = true; last = performance.now();
      raf = global.requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (raf) global.cancelAnimationFrame(raf);
      raf = 0;
    }
    function onVisibility() { if (document.hidden) stop(); else start(); }
    document.addEventListener("visibilitychange", onVisibility);

    for (let i = 0; i < 120; i++) tick(1 / 60);
    setStep(0, false);
    render();
    /* Το πλάνο του player μένει ακίνητο μέχρι να υπάρξει πραγματικό βίντεο. */
    gPoster.drawImage(src.out, 0, 0, 1280, 720);
    start();

    return {
      destroy() {
        destroyed = true;
        stop();
        document.removeEventListener("visibilitychange", onVisibility);
        root.remove();
      },
      stats() { return { frames, running, active }; }
    };
  }

  global.ION_CAMERAS = { mount };
})(window);
