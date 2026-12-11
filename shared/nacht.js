/* Nachtmodus fürs Küchen-iPad (Idee wie bei MagicMirror² / DAKboard):
   Zwischen 23 und 6 Uhr wird nach 2 Minuten ohne Berühren alles schwarz, nur eine gedimmte Uhr bleibt.
   Die Uhr wandert jede Minute ein Stück, damit sich nichts ins Display einbrennt. Antippen weckt.
   Nicht, solange ein Timer läuft oder die Küche gerade gefragt wird. Zum Ausprobieren: Seite mit ?nacht öffnen. */
(function () {
  var VON = 23, BIS = 6, RUHE_S = 120;
  var TAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  var MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  var test = /[?&]nacht/.test(location.search);

  var st = document.createElement("style");
  st.textContent = '' +
    '.nacht{position:fixed;top:0;left:0;right:0;bottom:calc(0px - var(--fix, 0px));z-index:200;background:#000;display:none;-webkit-user-select:none;user-select:none}' +
    '.nacht.on{display:block;animation:nachtEin 1.2s ease}' +
    '@keyframes nachtEin{from{opacity:0}}' +
    '.nacht .u{position:absolute;color:rgba(255,255,255,.3);text-align:center;transition:left 2s ease,top 2s ease;font-family:-apple-system,"Helvetica Neue",sans-serif}' +
    '.nacht .z{font-size:120px;font-weight:200;letter-spacing:-4px;line-height:1;font-variant-numeric:tabular-nums}' +
    '.nacht .d{font-size:20px;margin-top:10px;color:rgba(255,255,255,.22)}' +
    '.nacht .h{font-size:16px;margin-top:6px;color:rgba(255,190,120,.3)}';
  document.head.appendChild(st);
  var ov = document.createElement("div"); ov.className = "nacht";
  ov.innerHTML = '<div class="u"><div class="z"></div><div class="d"></div><div class="h"></div></div>';
  document.body.appendChild(ov);
  var uhr = ov.firstChild;

  var zuletzt = Date.now(), an = false, platz = 0;
  function beruehrt() { zuletzt = Date.now(); }
  ["touchstart", "mousedown", "keydown"].forEach(function (t) { document.addEventListener(t, beruehrt, true); });

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function nachts(d) { var h = d.getHours(); return VON > BIS ? (h >= VON || h < BIS) : (h >= VON && h < BIS); }
  function blockiert() {
    if (window.tRun) return true;   // Timer läuft
    return !!document.querySelector(".kq.open, .rz-ov.open, .sheet.open");
  }
  function zeichnen() {
    var d = new Date();
    uhr.querySelector(".z").textContent = pad(d.getHours()) + ":" + pad(d.getMinutes());
    uhr.querySelector(".d").textContent = TAGE[d.getDay()] + ", " + d.getDate() + ". " + MONATE[d.getMonth()];
    // ein leiser Hinweis für morgen früh: Müll oder Feiertag
    var hin = "";
    try {
      var m = window.Muell && Muell.naechste ? Muell.naechste()[0] : null;
      if (m && m.art) {
        if (d.getHours() >= 12 && m.tage === 1) hin = m.art.emoji + " Morgen früh: " + m.art.name + " rausstellen";
        else if (d.getHours() < 12 && m.tage === 0) hin = m.art.emoji + " Heute: " + m.art.name + " rausstellen";
      }
    } catch (e) {}
    uhr.querySelector(".h").textContent = hin;
  }
  function verschieben() {
    // fünf ruhige Plätze, reihum – nie zweimal hintereinander dieselbe Stelle
    var w = window.innerWidth, h = window.innerHeight, bw = uhr.offsetWidth || 360, bh = uhr.offsetHeight || 170;
    var P = [[.5, .45], [.32, .32], [.68, .36], [.36, .62], [.64, .6]];
    platz = (platz + 1) % P.length;
    uhr.style.left = Math.max(10, Math.min(w - bw - 10, P[platz][0] * w - bw / 2)) + "px";
    uhr.style.top = Math.max(10, Math.min(h - bh - 10, P[platz][1] * h - bh / 2)) + "px";
  }
  function ein() { if (an) return; an = true; zeichnen(); ov.className = "nacht on"; verschieben(); }
  function aus() { if (!an) return; an = false; ov.className = "nacht"; zuletzt = Date.now(); }
  ov.addEventListener("touchstart", function (e) { e.preventDefault(); e.stopPropagation(); aus(); }, { passive: false });
  ov.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); aus(); });

  var minute = -1;
  setInterval(function () {
    var d = new Date();
    if (an) {
      if (blockiert() || (!test && !nachts(d))) { aus(); return; }
      if (d.getMinutes() !== minute) { minute = d.getMinutes(); zeichnen(); verschieben(); }
      return;
    }
    if ((test || nachts(d)) && (Date.now() - zuletzt) / 1000 > (test ? 3 : RUHE_S) && !blockiert()) ein();
  }, 2000);
  window.Nachtmodus = { ein: ein, aus: aus, aktiv: function () { return an; } };
})();
