/* Ruhebildschirm fürs Küchen-iPad: Glühwürmchen-Uhr.
   Stil nach "Firefly Pointillism" aus Lemo-Opuscar (github.com/lemomo-ai/lemo-opuscar):
   Schwarz ist mehr als die Hälfte des Bildes, alles Licht kommt aus weichen, atmenden Punkten.
   Die Punkte werden nie neu erzeugt oder gelöscht: zur neuen Minute fliegen die Punkte der
   geänderten Ziffer auf, verschwimmen und sammeln sich scharf zur neuen Ziffer.

   Wann: tagsüber nach 30 Minuten ohne Berühren, nachts (23–6 Uhr) schon nach 2 Minuten und dunkler.
   Nicht, solange ein Timer läuft oder die Küche gerade gefragt wird. Antippen weckt.
   Die Uhr wandert alle 10 Minuten an eine andere Stelle, damit sich nichts einbrennt.
   Zum Ausprobieren: Seite mit ?ruhe öffnen (oder ?nacht für die dunkle Nachtfassung). */
(function () {
  var TAG_MIN = 30, NACHT_S = 120, VON = 23, BIS = 6;
  var TAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  var MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  var testTag = /[?&]ruhe/.test(location.search), testNacht = /[?&]nacht/.test(location.search);
  var FONT = '-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif';

  var st = document.createElement("style");
  st.textContent = '' +
    '.ruhe{position:fixed;top:0;left:0;right:0;bottom:calc(0px - var(--fix, 0px));z-index:200;background:#000;display:none;-webkit-user-select:none;user-select:none}' +
    '.ruhe.on{display:block;animation:ruheEin 1.6s ease}' +
    '@keyframes ruheEin{from{opacity:0}}' +
    '.ruhe canvas{position:absolute;left:0;top:0;width:100%;height:100%}';
  document.head.appendChild(st);
  var ov = document.createElement("div"); ov.className = "ruhe";
  var cv = document.createElement("canvas"); ov.appendChild(cv);
  document.body.appendChild(ov);
  var g = cv.getContext("2d");

  /* ---------- Punkt-Sprites: fünf Unschärfestufen, warmer Kern, weicher Hof ---------- */
  // Größe wächst, Helligkeit sinkt: unscharfe Punkte werden groß und blass (Bokeh)
  var STUFEN = [{ r: 3.2, a: 1 }, { r: 6, a: .62 }, { r: 12, a: .34 }, { r: 24, a: .17 }, { r: 44, a: .09 }];
  var FARBEN = { gold: [255, 196, 112], gruen: [214, 236, 140], rose: [255, 160, 120] };
  function sprite(rgb, r) {
    var s = Math.ceil(r * 2.4), c = document.createElement("canvas"); c.width = c.height = s * 2;
    var x = c.getContext("2d"), gr = x.createRadialGradient(s, s, 0, s, s, s);
    var f = "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",";
    gr.addColorStop(0, "rgba(255,246,228,1)");          // Kern brennt fast weiß aus
    gr.addColorStop(.14, f + ".95)");
    gr.addColorStop(.4, f + ".42)");
    gr.addColorStop(.7, f + ".1)");                    // Hof: ein Teil der Energie liegt weiter außen
    gr.addColorStop(1, f + "0)");
    x.fillStyle = gr; x.fillRect(0, 0, s * 2, s * 2);
    return { c: c, h: s };
  }
  var SPR = {};
  Object.keys(FARBEN).forEach(function (k) { SPR[k] = STUFEN.map(function (L) { return sprite(FARBEN[k], L.r); }); });

  /* ---------- Bühne ---------- */
  var W = 0, H = 0;
  function groesse() {
    // Bewusst ohne Retina-Auflösung: weiche Punkte brauchen sie nicht, das alte iPad dankt es
    W = cv.width = window.innerWidth; H = cv.height = window.innerHeight + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fix")) || 0);
  }

  /* ---------- Ziffern abtasten: jede Stelle bekommt immer gleich viele Punkte ---------- */
  var PRO_ZIFFER = 150, PRO_DOPPELPUNKT = 30, SLOTS = 5;
  var QUOTE = [PRO_ZIFFER, PRO_ZIFFER, PRO_DOPPELPUNKT, PRO_ZIFFER, PRO_ZIFFER];
  var AMBIENT = 150;
  var N = PRO_ZIFFER * 4 + PRO_DOPPELPUNKT + AMBIENT;
  var cache = {};
  function abtasten(ch, fs) {
    var key = ch + "@" + fs; if (cache[key]) return cache[key];
    var w = Math.ceil(fs * .7), h = Math.ceil(fs * 1.05), c = document.createElement("canvas"); c.width = w; c.height = h;
    var x = c.getContext("2d"); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = "300 " + fs + "px " + FONT; x.fillText(ch, w / 2, h / 2);
    var d = x.getImageData(0, 0, w, h).data, rand = [], innen = [], step = Math.max(2, Math.round(fs / 90));
    function a(px, py) { return px < 0 || py < 0 || px >= w || py >= h ? 0 : d[(py * w + px) * 4 + 3]; }
    for (var py = 0; py < h; py += step) for (var px = 0; px < w; px += step) {
      if (a(px, py) < 128) continue;
      var kante = a(px - step, py) < 128 || a(px + step, py) < 128 || a(px, py - step) < 128 || a(px, py + step) < 128;
      (kante ? rand : innen).push([px - w / 2 + zufall(-step, step) * .5, py - h / 2 + zufall(-step, step) * .5]);
    }
    // Formen sind Umrisse: dichte Kante, lockere Füllung
    mischen(rand); mischen(innen);
    var q = ch === ":" ? PRO_DOPPELPUNKT : PRO_ZIFFER, nR = Math.round(q * .8), out = rand.slice(0, nR);
    out = out.concat(innen.slice(0, q - out.length));
    var pool = rand.concat(innen), i = 0;
    while (out.length < q && pool.length) { var p = pool[i++ % pool.length]; out.push([p[0] + zufall(-1, 1), p[1] + zufall(-1, 1)]); }
    // von links nach rechts sortiert: der Schwarm sammelt sich als Welle
    out.sort(function (p, q2) { return p[0] - q2[0]; });
    return (cache[key] = out);
  }
  function mischen(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } }
  function zufall(a, b) { return a + Math.random() * (b - a); }

  /* ---------- Teilchen ---------- */
  var P = [], slotStart = [];
  (function () {
    var k = 0;
    for (var s = 0; s < SLOTS; s++) { slotStart[s] = k; k += QUOTE[s]; }
    for (var i = 0; i < N; i++) P.push({
      x: 0, y: 0, tx: 0, ty: 0, fx: 0, fy: 0, mx: 0, my: 0, t0: -1, dur: 1, blur: 0, bz: 0,
      ph: Math.random() * 6.283, sp: zufall(.6, 1.4), farbe: i >= N - AMBIENT ? (Math.random() < .25 ? "gruen" : "gold") : (Math.random() < .12 ? "rose" : "gold"),
      amb: i >= N - AMBIENT, tiefe: zufall(1.6, 4), ax: Math.random(), ay: Math.random(), vx: zufall(-.5, .5), vy: zufall(-.5, .5)
    });
  })();

  /* ---------- Layout: Uhr wandert zwischen ruhigen Plätzen ---------- */
  var PLAETZE = [[.5, .44], [.4, .36], [.6, .4], [.42, .58], [.58, .56]], platz = 0, zeit = "", lay = null, datumAlpha = 0;
  function layout() {
    var fs = Math.round(Math.min(W * .26, H * .42)), cw = fs * .58, colw = fs * .3;
    var breite = cw * 4 + colw, cx = PLAETZE[platz][0] * W, cy = PLAETZE[platz][1] * H;
    cx = Math.max(breite / 2 + 20, Math.min(W - breite / 2 - 20, cx));
    cy = Math.max(fs * .6 + 10, Math.min(H - fs * .6 - 70, cy));
    var x = cx - breite / 2, xs = [];
    for (var s = 0; s < SLOTS; s++) { var bw = s === 2 ? colw : cw; xs.push(x + bw / 2); x += bw; }
    return { fs: fs, cx: cx, cy: cy, xs: xs };
  }
  function ziel(neueZeit, alles, jetzt) {
    var alt = zeit; zeit = neueZeit; lay = layout();
    for (var s = 0; s < SLOTS; s++) {
      var ch = zeit.charAt(s), pts = abtasten(ch, lay.fs), anders = alles || alt.charAt(s) !== ch;
      for (var k = 0; k < QUOTE[s]; k++) {
        var p = P[slotStart[s] + k], t = pts[k];
        var tx = lay.xs[s] + t[0], ty = lay.cy + t[1];
        if (!anders) { p.tx = tx; p.ty = ty; continue; }
        flug(p, tx, ty, jetzt, k / QUOTE[s]);
      }
    }
  }
  // Aufsteigen, unscharf werden, im Bogen zum neuen Platz, dort scharf landen
  function flug(p, tx, ty, jetzt, reihe) {
    p.fx = p.x; p.fy = p.y; p.tx = tx; p.ty = ty;
    var mx = (p.x + tx) / 2, my = (p.y + ty) / 2, d = Math.sqrt((tx - p.x) * (tx - p.x) + (ty - p.y) * (ty - p.y));
    var hub = 60 + d * .35 + Math.random() * 120, w = Math.random() * 6.283;
    p.mx = mx + Math.cos(w) * hub; p.my = my + Math.sin(w) * hub - 40;
    p.t0 = jetzt + reihe * 900 + Math.random() * 500; p.dur = 2200 + Math.random() * 1200;
  }
  function ease(u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }

  /* ---------- Zeichnen ---------- */
  var an = false, nacht = false, raf = 0, letzt = 0, belichtung = 0, blitz = -1e9;
  function frame(jetzt) {
    raf = requestAnimationFrame(frame);
    if (jetzt - letzt < 32) return;          // ~30 Bilder/s reichen und schonen den Akku
    var dt = Math.min(100, jetzt - letzt); letzt = jetzt;
    var zielBel = nacht ? .55 : .9;
    belichtung += (zielBel - belichtung) * Math.min(1, dt / 1500);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    var sek = jetzt / 1000, puls = .5 + .5 * Math.cos((Date.now() % 2000) / 2000 * 6.283);
    for (var i = 0; i < N; i++) {
      var p = P[i], level, alpha, x, y;
      if (p.amb) {
        // Glühwürmchen treiben langsam, weit hinten im Raum: groß, blass, unscharf
        p.vx += (Math.sin(sek * .13 * p.sp + p.ph) * .004); p.vy += (Math.cos(sek * .11 * p.sp + p.ph * 1.3) * .004);
        p.vx *= .995; p.vy *= .995;
        p.ax += p.vx * dt / 60000 * p.sp; p.ay += p.vy * dt / 60000 * p.sp;
        if (p.ax < -.05) p.ax += 1.1; if (p.ax > 1.05) p.ax -= 1.1; if (p.ay < -.05) p.ay += 1.1; if (p.ay > 1.05) p.ay -= 1.1;
        x = p.ax * W; y = p.ay * H; p.x = x; p.y = y;
        level = p.tiefe; alpha = .2 + .8 * Math.pow(.5 + .5 * Math.sin(sek * .7 * p.sp + p.ph), 3);
        alpha *= .55;
      } else {
        if (p.t0 >= 0 && jetzt >= p.t0) {
          var u = Math.min(1, (jetzt - p.t0) / p.dur), e = ease(u), v = 1 - e;
          p.x = v * v * p.fx + 2 * v * e * p.mx + e * e * p.tx;
          p.y = v * v * p.fy + 2 * v * e * p.my + e * e * p.ty;
          p.blur = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 2.6;   // Fokus: unscharf im Flug, scharf bei der Landung
          if (u >= 1) { p.t0 = -1; p.blur = 0; }
        } else if (p.t0 < 0) {
          p.x += (p.tx - p.x) * .2; p.y += (p.ty - p.y) * .2;
        }
        // leises Zittern und Atmen
        x = p.x + Math.sin(sek * 1.3 * p.sp + p.ph) * .9; y = p.y + Math.cos(sek * 1.1 * p.sp + p.ph) * .9;
        level = p.blur; alpha = .62 + .38 * Math.sin(sek * 1.6 * p.sp + p.ph);
        // Doppelpunkt atmet im Sekundentakt
        if (i >= slotStart[2] && i < slotStart[3]) alpha *= .35 + .65 * puls;
        // zur vollen Stunde läuft eine Lichtwelle durch die Ziffern
        var wv = (jetzt - blitz) / 1600 - (x - lay.xs[0]) / (lay.xs[4] - lay.xs[0] + 1);
        if (wv > 0 && wv < 1) alpha += Math.sin(wv * Math.PI) * .9;
      }
      alpha *= belichtung;
      if (alpha <= .01) continue;
      // auf die zwei benachbarten Unschärfestufen aufteilen, damit der Fokus stufenlos zieht
      var l0 = Math.min(3, Math.floor(level)), f = Math.min(1, level - l0), spr = SPR[p.farbe];
      zeichne(spr[l0], STUFEN[l0].a * alpha * (1 - f), x, y);
      if (f > .02) zeichne(spr[l0 + 1], STUFEN[l0 + 1].a * alpha * f, x, y);
    }
    // Datum und Hinweis: leise Schrift unter der Uhr, blendet beim Umziehen aus und ein
    g.globalCompositeOperation = "source-over";
    datumAlpha += ((umzug(jetzt) ? 0 : 1) - datumAlpha) * Math.min(1, dt / 600);
    if (datumAlpha > .02) {
      var d = new Date(), fs2 = Math.round(lay.fs * .12);
      g.globalAlpha = datumAlpha * belichtung * .5; g.fillStyle = "#f4e6cf"; g.textAlign = "center"; g.textBaseline = "top";
      g.font = "300 " + fs2 + "px " + FONT;
      g.fillText(TAGE[d.getDay()] + ", " + d.getDate() + ". " + MONATE[d.getMonth()], lay.cx, lay.cy + lay.fs * .5);
      var hin = hinweis(d);
      if (hin) { g.globalAlpha = datumAlpha * belichtung * .55; g.fillStyle = "#ffbe78"; g.font = "400 " + Math.round(fs2 * .8) + "px " + FONT; g.fillText(hin, lay.cx, lay.cy + lay.fs * .5 + fs2 * 1.6); }
    }
    g.globalAlpha = 1;
  }
  function zeichne(s, a, x, y) { if (a <= .004) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s.c, x - s.h, y - s.h); }
  var umzugBis = 0;
  function umzug(jetzt) { return jetzt < umzugBis; }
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
  function uhrzeit() { var d = new Date(); return (d.getHours() < 10 ? "0" : "") + d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes(); }

  /* ---------- Ein / Aus ---------- */
  var zuletzt = Date.now();
  function beruehrt() { zuletzt = Date.now(); }
  ["touchstart", "mousedown", "keydown"].forEach(function (t) { document.addEventListener(t, beruehrt, true); });
  function nachts(d) { var h = d.getHours(); return VON > BIS ? (h >= VON || h < BIS) : (h >= VON && h < BIS); }
  function blockiert() {
    if (window.tRun) return true;   // Timer läuft
    return !!document.querySelector(".kq.open, .rz-ov.open, .sheet.open");
  }
  function ein() {
    if (an) return; an = true; groesse(); ov.className = "ruhe on";
    var jetzt = performance.now(); letzt = 0; belichtung = 0;
    // Start: alle Punkte kommen als Schwarm von überall her zusammen
    P.forEach(function (p) { if (!p.amb) { p.x = Math.random() * W; p.y = Math.random() * H; } });
    platz = 0; zeit = ""; ziel(uhrzeit(), true, jetzt + 300); umzugBis = jetzt + 3500;
    raf = requestAnimationFrame(frame);
  }
  function aus() { if (!an) return; an = false; ov.className = "ruhe"; cancelAnimationFrame(raf); zuletzt = Date.now(); }
  ov.addEventListener("touchstart", function (e) { e.preventDefault(); e.stopPropagation(); aus(); }, { passive: false });
  ov.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); aus(); });
  window.addEventListener("resize", function () { if (!an) return; groesse(); ziel(zeit, true, performance.now()); });

  var minute = -1;
  setInterval(function () {
    var d = new Date(), test = testTag || testNacht;
    nacht = testNacht || (!testTag && nachts(d));
    if (an) {
      if (blockiert()) { aus(); return; }
      if (d.getMinutes() !== minute) {
        var erste = minute === -1; minute = d.getMinutes();
        if (erste) return;
        var jetzt = performance.now();
        if (minute % 10 === 0) { platz = (platz + 1) % PLAETZE.length; ziel(uhrzeit(), true, jetzt); umzugBis = jetzt + 4000; }
        else ziel(uhrzeit(), false, jetzt);
        if (minute === 0) blitz = jetzt + 3200;
      }
      return;
    }
    minute = -1;
    var ruhe = (Date.now() - zuletzt) / 1000, grenze = test ? 2 : nacht ? NACHT_S : TAG_MIN * 60;
    if (ruhe > grenze && !blockiert()) { minute = d.getMinutes(); ein(); }
  }, 1000);
  window.Ruhe = window.Nachtmodus = { ein: ein, aus: aus, aktiv: function () { return an; } };
})();
