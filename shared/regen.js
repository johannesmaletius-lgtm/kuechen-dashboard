/* Regen oder Schnee im Hintergrund. Sparsam gebaut (ca. 30 Bilder/s), damit das alte iPad mitkommt.
   Regen.set("regen" | "schnee" | null) */
var Regen = (function () {
  var cv = document.createElement("canvas"), ctx = cv.getContext("2d"), mode = null, parts = [], raf = null, last = 0, W = 0, H = 0, dpr = 1;
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;opacity:0;transition:opacity 1.5s";
  document.body.insertBefore(cv, document.body.firstChild);
  function size() { dpr = Math.min(window.devicePixelRatio || 1, 2); W = window.innerWidth; H = window.innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  window.addEventListener("resize", size); size();
  function make(init) {
    var schnee = mode === "schnee", z = Math.random();           // z: Tiefe (0 hinten, 1 vorne)
    return { x: Math.random() * (W + 200) - 100, y: init ? Math.random() * H : -20 - Math.random() * 60, z: z,
      v: schnee ? 0.6 + z * 1.4 : 9 + z * 11, len: 10 + z * 18, r: 1 + z * 2.6, ph: Math.random() * 6.28 };
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < 32) return;
    var dt = Math.min((t - last) / 16.7, 3); last = t;
    ctx.clearRect(0, 0, W, H);
    var schnee = mode === "schnee";
    ctx.lineWidth = 1.2;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (schnee) {
        p.y += p.v * dt; p.x += Math.sin(p.ph + p.y / 60) * 0.5 * dt;
        ctx.fillStyle = "rgba(255,255,255," + (0.35 + p.z * 0.5) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      } else {
        p.y += p.v * dt; p.x -= p.v * 0.18 * dt;
        ctx.strokeStyle = "rgba(200,220,255," + (0.12 + p.z * 0.3) + ")";
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.len * 0.18, p.y - p.len); ctx.stroke();
      }
      if (p.y > H + 30) parts[i] = make(false);
    }
  }
  return {
    set: function (m) {
      if (m === mode) return;
      mode = m;
      if (!m) { cv.style.opacity = 0; setTimeout(function () { if (!mode && raf) { cancelAnimationFrame(raf); raf = null; ctx.clearRect(0, 0, W, H); } }, 1600); return; }
      parts = []; var n = m === "schnee" ? 90 : 110;
      for (var i = 0; i < n; i++) parts.push(make(true));
      cv.style.opacity = 1;
      if (!raf) raf = requestAnimationFrame(frame);
    },
    mode: function () { return mode; }
  };
})();
