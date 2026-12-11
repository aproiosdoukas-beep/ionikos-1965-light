"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { run } = require("./harness");

const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

run({
  standalone_page_loads_the_camera_scripts() {
    assert.ok(fs.existsSync(path.join(ROOT, "cameras.html")), "cameras.html is missing");
    const html = read("cameras.html");
    ["assets/js/data.js", "assets/js/core.js", "assets/js/cameras-sim.js", "assets/js/cameras.js", "assets/css/cameras.css"]
      .forEach(f => assert.ok(html.includes(f), "cameras.html does not load " + f));
    const order = ["assets/js/cameras-sim.js?", "assets/js/cameras.js?", "assets/js/cameras-page.js?"].map(f => html.indexOf(f));
    assert.ok(order.every(i => i > 0) && order[0] < order[1] && order[1] < order[2], "scripts must load in order: sim, page module, page starter");
  },
  standalone_page_needs_no_login() {
    const js = read("assets/js/cameras-page.js");
    assert.ok(!/Auth\.require/.test(js), "the cameras page must open for every account, signed in or not");
  },
  every_role_can_reach_it() {
    ["index.html", "app.html", "web.html", "scanner.html", "merchant.html"].forEach(f =>
      assert.ok(read(f).includes('href="cameras.html"'), f + " has no link to cameras.html"));
  },
  home_hero_has_cameras_button() {
    const html = read("index.html");
    const m = html.match(/<div class="cluster">([\s\S]*?)<\/div>/);
    assert.ok(m, "home hero has no button row");
    assert.ok(/<a class="btn[^"]*" href="cameras\.html">Κάμερες<\/a>/.test(m[1]), "home hero buttons have no Κάμερες button");
  }
});
