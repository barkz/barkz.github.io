/* ==========================================================================
   WuBu — shared behaviour, every page
   The orb clock, the nav's scroll edge and the copy-email buttons.
   Each page provides a .orb#orb with the orb clock markup. The home-page
   desktop mockup lives in home.js.
   ========================================================================== */

/* iOS Safari only applies :active while a touch listener exists; without it
   press feedback would wait for the tap to finish. */
document.addEventListener("touchstart", function () {}, { passive: true });

/* ---------- Nav scroll edge ----------
   The nav is a translucent layer with no divider at rest. The hairline fades
   in only once content is scrolled beneath it. */
(function () {
  var nav = document.querySelector("header.nav");
  if (!nav) return;
  var on = false;
  function update() { var s = scrollY > 2; if (s !== on) { on = s; nav.classList.toggle("scrolled", s); } }
  addEventListener("scroll", update, { passive: true }); update();
})();

/* ---------- Orb mini clock ---------- */
(function () {
  var reduceM = matchMedia("(prefers-reduced-motion: reduce)").matches, rt = "";
  if (!document.getElementById("oticks")) return;
  for (var k = 0; k < 60; k++) {
    var an = k * Math.PI / 30, q = k % 15 === 0, r1 = q ? 51 : 53, r2 = 57;
    rt += '<line class="tk' + (q ? ' q' : '') + '" x1="' + (60 + Math.cos(an) * r1).toFixed(2) + '" y1="' + (60 + Math.sin(an) * r1).toFixed(2) + '" x2="' + (60 + Math.cos(an) * r2).toFixed(2) + '" y2="' + (60 + Math.sin(an) * r2).toFixed(2) + '"/>';
  }
  document.getElementById("oticks").innerHTML = rt;
  var prg = document.getElementById("oprg"), last = -1;
  function pad(n) { return String(n).padStart(2, "0"); }
  function setDg(id, v) { var el = document.getElementById(id); if (el.textContent !== v) { el.textContent = v; el.classList.remove("flip"); void el.offsetWidth; el.classList.add("flip"); } }
  function loop() {
    var now = new Date(), s = now.getSeconds() + now.getMilliseconds() / 1000;
    prg.setAttribute("stroke-dasharray", (reduceM ? Math.floor(s) : s) / 60 * 100 + " 100");
    if (now.getSeconds() !== last) {
      last = now.getSeconds();
      var h = now.getHours() % 12 || 12;
      setDg("ohh", pad(h)); setDg("omm", pad(now.getMinutes()));
      document.getElementById("oss").textContent = pad(last);
      document.getElementById("oap").textContent = now.getHours() < 12 ? "AM" : "PM";
    }
    if (!reduceM) requestAnimationFrame(loop);
  }
  loop(); if (reduceM) setInterval(loop, 1000);
})();

/* ---------- Copy-email buttons ---------- */
document.querySelectorAll("[data-copy]").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var text = btn.dataset.copy, addr = btn.previousElementSibling;
    function done() { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy email"; }, 1800); }
    function fallback() { var r = document.createRange(); r.selectNodeContents(addr); var s = getSelection(); s.removeAllRanges(); s.addRange(r); btn.textContent = "Press ⌘C"; }
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
  });
});
