/* ==========================================================================
   ΙΩΝΙΚΟΣ 1965 :: Κάμερες, αυτόνομη σελίδα
   Ανοίγει για κάθε λογαριασμό (και χωρίς σύνδεση). Το «πίσω» πάει εκεί
   που δουλεύει ο ρόλος που είναι συνδεδεμένος.
   ========================================================================== */
(function () {
  "use strict";
  const { Auth, el, $ } = window.ION;

  const HOME = { member: ["app.html", "Εφαρμογή"], admin: ["admin.html", "Γραφείο"],
                 gate: ["scanner.html", "Scanner Θύρας"], merchant: ["merchant.html", "Ταμείο"] };
  const acc = Auth.account();
  const back = acc && HOME[acc.role];
  if (back) { const b = $("#backBtn"); b.href = back[0]; b.textContent = back[1]; }

  const page = $("#page");
  page.appendChild(el("div", { class: "page-head" }, [
    el("div", { class: "eyebrow", text: "Κάμερες" }),
    el("h2", { text: "Πώς φτάνει ο αγώνας στα μέλη" })
  ]));
  window.ION_CAMERAS.mount(page, { liveHref: "web.html#live" });
})();
