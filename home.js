/* ==========================================================================
   WuBu — home page only
   The live Clocktastic desktop mockup, its opacity slider and the
   spring-driven drag. Loads after site.js.
   ========================================================================== */
(function () {
  var reduceM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var zones = [["SF","America/Los_Angeles"],["NYC","America/New_York"],["LON","Europe/London"],["TYO","Asia/Tokyo"]];
  var zEl = document.getElementById("zones");
  zEl.innerHTML = zones.map(function (z) { return '<div><span><i class="dn"></i>' + z[0] + '</span><b data-tz="' + z[1] + '">--:--</b></div>'; }).join("");
  var rt = "";
  for (var k = 0; k < 60; k++) {
    var an = k * Math.PI / 30, q = k % 15 === 0, r1 = q ? 51 : 53, r2 = 57;
    rt += '<line class="tk' + (q ? ' q' : '') + '" x1="' + (60 + Math.cos(an) * r1).toFixed(2) + '" y1="' + (60 + Math.sin(an) * r1).toFixed(2) + '" x2="' + (60 + Math.cos(an) * r2).toFixed(2) + '" y2="' + (60 + Math.sin(an) * r2).toFixed(2) + '"/>';
  }
  document.getElementById("rticks").innerHTML = rt;
  var prg = document.getElementById("prg"), FOCUS = 25 * 60 * 1000, focusEnd = Date.now() + FOCUS, lastSec = -1;
  function pad(n) { return String(n).padStart(2, "0"); }
  function fmt(d, o) { return new Intl.DateTimeFormat("en-CA", o).format(d); }
  function setDg(id, v) { var el = document.getElementById(id); if (el.textContent !== v) { el.textContent = v; el.classList.remove("flip"); void el.offsetWidth; el.classList.add("flip"); } }
  function perSecond(now) {
    var h = "", m = "", ap = "";
    new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true }).formatToParts(now).forEach(function (p) {
      if (p.type === "hour") h = p.value; if (p.type === "minute") m = p.value; if (p.type === "dayPeriod") ap = p.value.toUpperCase();
    });
    setDg("hh", h); setDg("mm", m); setDg("ss", pad(now.getSeconds()));
    document.getElementById("ap").textContent = ap;
    document.getElementById("d").textContent = [fmt(now, { weekday: "long" }), fmt(now, { month: "long", day: "numeric" }), now.getFullYear()].join(" · ").toUpperCase();
    document.querySelectorAll("[data-now]").forEach(function (el) { el.textContent = h + ":" + m; });
    document.getElementById("menuTime").textContent = fmt(now, { weekday: "short" }) + " " + h + ":" + m + " " + ap;
    var off = -now.getTimezoneOffset(), sign = off >= 0 ? "+" : "−", ao = Math.abs(off);
    document.getElementById("tzo").textContent = "UTC" + sign + pad(Math.floor(ao / 60)) + ":" + pad(ao % 60);
    var pct = (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 864;
    document.getElementById("dayBar").style.width = pct.toFixed(2) + "%";
    document.getElementById("dayPct").textContent = pct.toFixed(1).padStart(4, "0") + "%";
    document.querySelectorAll("b[data-tz]").forEach(function (b) {
      var parts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: b.dataset.tz }).formatToParts(now), zh = 0, zm = "";
      parts.forEach(function (p) { if (p.type === "hour") zh = +p.value % 24; if (p.type === "minute") zm = p.value; });
      b.textContent = pad(zh) + ":" + zm;
      b.previousElementSibling.firstChild.className = "dn" + (zh >= 6 && zh < 18 ? " day" : "");
    });
    var left = focusEnd - now.getTime();
    if (left <= 0) { focusEnd = now.getTime() + FOCUS; left = FOCUS; }
    var ls = Math.ceil(left / 1000);
    document.getElementById("focus").textContent = "Focus " + pad(Math.floor(ls / 60)) + ":" + pad(ls % 60);
    document.getElementById("focusBar").style.width = (left / FOCUS * 100).toFixed(1) + "%";
  }
  function loop() {
    var now = new Date(), s = now.getSeconds() + now.getMilliseconds() / 1000;
    prg.setAttribute("stroke-dasharray", (reduceM ? Math.floor(s) : s) / 60 * 100 + " 100");
    if (now.getSeconds() !== lastSec) { lastSec = now.getSeconds(); perSecond(now); }
    if (!reduceM) requestAnimationFrame(loop);
  }
  loop(); if (reduceM) setInterval(loop, 1000);

  var op = document.getElementById("op"), opv = document.getElementById("opv"), clock = document.getElementById("clock");
  function setOp() { clock.style.setProperty("--glass", op.value / 100); opv.textContent = op.value + "%"; }
  op.addEventListener("input", setOp); setOp();

  // Drag the clock around the mock desktop, kept below the menu bar. It tracks the pointer 1:1
  // from where you grabbed it and rubber-bands past the edges. On release the pointer's velocity
  // hands off to a spring aimed at where that momentum would carry it. Springs always run from
  // the clock's live position, so it can be caught and redirected mid-flight. Arrow keys nudge it.
  var desk = clock.parentElement, MENU = 26, LIFT = reduceM ? 1 : 1.03, drag = null, raf = 0, lastT = 0, fx = 0, fy = 0;

  // A spring described the way Apple tunes them: response (seconds, lower is snappier) and
  // damping ratio (1 settles without overshoot, below 1 bounces). Velocity is in units per second.
  function Spring(x, eps) { this.x = this.to = x; this.v = 0; this.response = .4; this.damping = 1; this.eps = eps; }
  Spring.prototype.set = function (to, response, damping, v) { this.to = to; this.response = response; this.damping = damping; if (v !== undefined) this.v = v; };
  Spring.prototype.step = function (dt) {
    if (reduceM) { this.x = this.to; this.v = 0; return; }
    var k = Math.pow(2 * Math.PI / this.response, 2), c = 4 * Math.PI * this.damping / this.response, n = Math.ceil(dt * 240), h = dt / n;
    for (var i = 0; i < n; i++) { this.v += (-k * (this.x - this.to) - c * this.v) * h; this.x += this.v * h; }
  };
  Spring.prototype.settled = function () {
    if (Math.abs(this.x - this.to) > this.eps || Math.abs(this.v) > this.eps * 20) return false;
    this.x = this.to; this.v = 0; return true;
  };
  var X = new Spring(0, .05), Y = new Spring(0, .05), S = new Spring(1, .0005);

  function bounds() { return { x0: 0, x1: Math.max(0, desk.clientWidth - clock.offsetWidth), y0: MENU, y1: Math.max(MENU, desk.clientHeight - clock.offsetHeight) }; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  // Past an edge the clock follows less and less the further you pull: resistance, not a wall
  function rb(o, d) { return o * d * .55 / (d + .55 * o); }
  function rbInv(y, d) { y = Math.min(y, d * .98); return y * d / (.55 * (d - y)); }
  function rubber(v, lo, hi, d) { return v < lo ? lo - rb(lo - v, d) : v > hi ? hi + rb(v - hi, d) : v; }
  function unrubber(v, lo, hi, d) { return v < lo ? lo - rbInv(lo - v, d) : v > hi ? hi + rbInv(v - hi, d) : v; }
  // Where a flick would come to rest, using the scroll-view deceleration curve
  function project(v) { return v / 1000 * .99 / (1 - .99); }

  function render() { clock.style.transform = "translate3d(" + X.x.toFixed(2) + "px," + Y.x.toFixed(2) + "px,0) scale(" + S.x.toFixed(4) + ")"; }
  function remember() { var b = bounds(); fx = b.x1 > b.x0 ? (X.to - b.x0) / (b.x1 - b.x0) : 0; fy = b.y1 > b.y0 ? (Y.to - b.y0) / (b.y1 - b.y0) : 0; }
  function frame(t) {
    var dt = lastT ? Math.min((t - lastT) / 1000, 1 / 30) : 1 / 60, moving = false;
    lastT = t;
    [X, Y, S].forEach(function (s) { if (drag && s !== S) return; s.step(dt); if (!s.settled()) moving = true; });
    render();
    if (moving) raf = requestAnimationFrame(frame); else { raf = 0; lastT = 0; if (!drag) remember(); }
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  // Hand positioning over from CSS (right/top) to transform, keeping the clock where CSS put it
  X.x = X.to = clock.offsetLeft; Y.x = Y.to = clock.offsetTop;
  clock.style.left = "0"; clock.style.top = "0"; clock.style.right = "auto";
  render(); remember();

  function track(e) {
    var r = desk.getBoundingClientRect(), b = bounds();
    var rx = e.clientX - r.left - drag.gx, ry = e.clientY - r.top - drag.gy;
    X.x = X.to = rubber(rx, b.x0, b.x1, desk.clientWidth); Y.x = Y.to = rubber(ry, b.y0, b.y1, desk.clientHeight);
    drag.hist.push({ t: e.timeStamp, x: X.x, y: Y.x });
    while (drag.hist.length > 2 && e.timeStamp - drag.hist[0].t > 100) drag.hist.shift();
  }
  clock.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    // Catch it wherever it is right now, mid-flight included, and keep the grab offset
    var r = desk.getBoundingClientRect(), b = bounds();
    drag = { id: e.pointerId, hist: [],
      gx: e.clientX - r.left - unrubber(X.x, b.x0, b.x1, desk.clientWidth),
      gy: e.clientY - r.top - unrubber(Y.x, b.y0, b.y1, desk.clientHeight) };
    X.v = Y.v = 0;
    clock.setPointerCapture(e.pointerId); clock.classList.add("dragging"); e.preventDefault();
    track(e);
    S.set(LIFT, .3, 1); kick(); render();
  });
  clock.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    track(e); render();
  });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var h = drag.hist, a = h[0], z = h[h.length - 1], vx = 0, vy = 0;
    // A pointer that paused before letting go has no momentum left
    if (z && z.t > a.t && e.timeStamp - z.t < 60) { vx = (z.x - a.x) / (z.t - a.t) * 1000; vy = (z.y - a.y) / (z.t - a.t) * 1000; }
    vx = clamp(vx, -6000, 6000); vy = clamp(vy, -6000, 6000);
    var b = bounds(), damping = Math.hypot(vx, vy) > 400 ? .8 : 1; // bounce only when it was thrown
    X.set(clamp(X.x + project(vx), b.x0, b.x1), .4, damping, vx);
    Y.set(clamp(Y.x + project(vy), b.y0, b.y1), .4, damping, vy);
    S.set(1, .3, 1);
    drag = null; clock.classList.remove("dragging"); kick();
  }
  clock.addEventListener("pointerup", release); clock.addEventListener("pointercancel", release);
  clock.addEventListener("lostpointercapture", release);
  clock.addEventListener("keydown", function (e) {
    var step = e.shiftKey ? 40 : 10, k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!k || drag) return;
    e.preventDefault();
    // Retarget from the live position and keep the velocity, so held keys glide rather than stutter
    var b = bounds();
    X.set(clamp(X.to + k[0], b.x0, b.x1), .3, 1); Y.set(clamp(Y.to + k[1], b.y0, b.y1), .3, 1); kick();
  });
  function fit() {
    if (drag) return;
    var b = bounds();
    X.x = X.to = b.x0 + fx * (b.x1 - b.x0); Y.x = Y.to = b.y0 + fy * (b.y1 - b.y0); X.v = Y.v = 0;
    render();
  }
  addEventListener("resize", fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
