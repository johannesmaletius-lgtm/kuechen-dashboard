/* Ruhebildschirm fürs Küchen-iPad: nur Uhrzeit und Datum, groß und abgedunkelt,
   im gleichen Glas-Stil wie die Uhr auf der Übersicht.

   Wann: tagsüber nach 30 Minuten ohne Berühren, nachts (23–6 Uhr) schon nach 2 Minuten und noch dunkler.
   Nicht, solange ein Timer läuft oder die Küche gerade gefragt wird. Antippen weckt.
   Die Uhr rückt alle 10 Minuten ein Stück zur Seite, damit sich nichts einbrennt.
   Zum Ausprobieren: Seite mit ?ruhe öffnen (oder ?nacht für die dunkle Nachtfassung). */
(function () {
  var TAG_MIN = 30, NACHT_S = 120, VON = 23, BIS = 6;
  var TAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  var MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  var testTag = /[?&]ruhe/.test(location.search), testNacht = /[?&]nacht/.test(location.search);

  var st = document.createElement("style");
  st.textContent = '' +
    '.ruhe{position:fixed;top:0;left:0;right:0;bottom:calc(0px - var(--fix, 0px));z-index:200;background:#000;display:none;' +
      'align-items:center;justify-content:center;-webkit-user-select:none;user-select:none}' +
    '.ruhe.on{display:flex;animation:ruheEin 1.6s ease}' +
    '@keyframes ruheEin{from{opacity:0}}' +
    '.ruhe .rb{text-align:center;opacity:.5;transition:opacity 2s,transform 3s ease}' +
    '.ruhe.nacht .rb{opacity:.28}' +
    '.ruhe .rz{font-family:ui-rounded,"SF Pro Rounded","SF Pro Display",-apple-system,"Helvetica Neue",Arial,sans-serif;font-weight:700;' +
      'font-size:min(32vw,52vh);line-height:.9;letter-spacing:-.035em;font-variant-numeric:tabular-nums;color:transparent;' +
      'background:linear-gradient(172deg,rgba(255,255,255,.98) 0%,rgba(255,255,255,.78) 26%,rgba(255,255,255,.34) 52%,rgba(255,255,255,.22) 70%,rgba(255,255,255,.62) 100%);' +
      '-webkit-background-clip:text;background-clip:text;-webkit-text-stroke:1px rgba(255,255,255,.3)}' +
    '.ruhe .rd{font-family:-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif;font-weight:300;font-size:min(4.6vw,7vh);' +
      'color:rgba(255,255,255,.75);margin-top:.5em}' +
    '.ruhe .rh{font-family:-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif;font-size:min(3vw,4.6vh);color:#ffbe78;margin-top:.8em;min-height:1.2em}';
  document.head.appendChild(st);
  var ov = document.createElement("div"); ov.className = "ruhe";
  ov.innerHTML = '<div class="rb"><div class="rz"></div><div class="rd"></div><div class="rh"></div></div>';
  document.body.appendChild(ov);
  var box = ov.querySelector(".rb"), elZ = ov.querySelector(".rz"), elD = ov.querySelector(".rd"), elH = ov.querySelector(".rh");

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function hinweis(d) {
    try {
      var m = window.Muell && Muell.naechste ? Muell.naechste()[0] : null;
      if (m && m.art) {
        if (d.getHours() >= 12 && m.tage === 1) return m.art.emoji + " Morgen früh: " + m.art.name + " rausstellen";
        if (d.getHours() < 12 && m.tage === 0) return m.art.emoji + " Heute: " + m.art.name + " rausstellen";
      }
    } catch (e) {}
    return "";
  }
  // kleine Verschiebung gegen Einbrennen
  var PLAETZE = [[0, 0], [-4, -3], [4, -2], [-3, 4], [3, 3]], platz = 0;
  function malen() {
    var d = new Date();
    elZ.textContent = pad(d.getHours()) + ":" + pad(d.getMinutes());
    elD.textContent = TAGE[d.getDay()] + ", " + d.getDate() + ". " + MONATE[d.getMonth()];
    elH.textContent = hinweis(d);
    var p = PLAETZE[platz];
    box.style.transform = "translate(" + p[0] + "vw," + p[1] + "vh)";
  }

  /* ---------- Ein / Aus ---------- */
  var an = false, nacht = false, zuletzt = Date.now();
  function beruehrt() { zuletzt = Date.now(); }
  ["touchstart", "mousedown", "keydown"].forEach(function (t) { document.addEventListener(t, beruehrt, true); });
  function nachts(d) { var h = d.getHours(); return VON > BIS ? (h >= VON || h < BIS) : (h >= VON && h < BIS); }
  function blockiert() {
    if (window.tRun) return true;   // Timer läuft
    return !!document.querySelector(".kq.open, .rz-ov.open, .sheet.open");
  }
  function ein() { if (an) return; an = true; platz = 0; malen(); ov.className = "ruhe on" + (nacht ? " nacht" : ""); }
  function aus() { if (!an) return; an = false; ov.className = "ruhe"; zuletzt = Date.now(); }
  ov.addEventListener("touchstart", function (e) { e.preventDefault(); e.stopPropagation(); aus(); }, { passive: false });
  ov.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); aus(); });

  var minute = -1;
  setInterval(function () {
    var d = new Date(), test = testTag || testNacht;
    nacht = testNacht || (!testTag && nachts(d));
    if (an) {
      if (blockiert()) { aus(); return; }
      ov.classList.toggle("nacht", nacht);
      if (d.getMinutes() !== minute) {
        minute = d.getMinutes();
        if (minute % 10 === 0) platz = (platz + 1) % PLAETZE.length;
        malen();
      }
      return;
    }
    minute = -1;
    var ruhe = (Date.now() - zuletzt) / 1000, grenze = test ? 2 : nacht ? NACHT_S : TAG_MIN * 60;
    if (ruhe > grenze && !blockiert()) { minute = d.getMinutes(); ein(); }
  }, 1000);
  window.Ruhe = window.Nachtmodus = { ein: ein, aus: aus, aktiv: function () { return an; } };
})();
