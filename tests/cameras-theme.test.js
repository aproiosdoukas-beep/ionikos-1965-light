"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { run } = require("./harness");

const ROOT = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(ROOT, "assets/css/cameras.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/* Σχετική φωτεινότητα WCAG */
function lum(hex) {
  const c = hex.replace("#", "").match(/../g).map(h => parseInt(h, 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

run({
  gold_text_is_themeable() {
    /* Κάθε χρώμα κειμένου σε χρυσό πρέπει να περνά από τη μεταβλητή, ώστε το φωτεινό θέμα να το σκουραίνει. */
    const bad = [];
    css.replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => {
      body.split(";").forEach(d => {
        const [prop, val] = d.split(":").map(s => (s || "").trim());
        if (prop === "color" && /#CF9C1D|#B28514/i.test(val) && !/var\(--cam-gold-text/.test(val)) bad.push(sel.trim());
      });
      return m;
    });
    assert.deepStrictEqual(bad, [], "hard-coded gold text in: " + bad.join(" | "));
  },
  light_theme_gold_text_is_readable() {
    const p = path.join(ROOT, "assets/css/light.css");
    if (!fs.existsSync(p)) return;   /* μόνο στο φωτεινό build */
    const m = fs.readFileSync(p, "utf8").match(/--cam-gold-text:\s*(#[0-9a-fA-F]{6})/);
    assert.ok(m, "light.css must set --cam-gold-text");
    assert.ok(contrast(m[1], "#FFFFFF") >= 4.5, "gold text contrast on white is " + contrast(m[1], "#FFFFFF").toFixed(2));
  }
});
