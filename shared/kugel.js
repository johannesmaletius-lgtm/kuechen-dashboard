/* Partikel-Kugel: tausende weiße Punkte formen eine langsam drehende Kugel auf Schwarz.
   Die Punkte schweben ganz leicht durcheinander, sonst bleibt alles ruhig.
   Normal: Hintergrund schwarz, die Kugel läuft ruhig und gedimmt hinter den Karten.
   Ruhebildschirm (shared/ruhe.js): die Kugel ist groß und hell; jede Minute ist sie 55 s Kugel,
   dann wirbeln die Punkte für 5 s zur Uhrzeit (genau zum Minutenwechsel) und zurück. Ohne Datum.
   Zum Ausprobieren: ?ruhe bzw. ?nacht. */
(function () {
  var st = document.createElement("style");
  st.textContent = '' +
    'html{background:#000 !important}' +
    '.scene .s1,.scene .s2,.scene .s3,.scene .s4,.scene .beam{display:none}' +
    '.kugel{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;display:block}' +
    '.ruhe .rb{position:relative;z-index:1;margin-bottom:6vh}' +
    '.ruhe .rz{display:none}' +
    '.ruhe.on{align-items:flex-end}' +
    '.ruhe .rd{display:none}' +
    '@media (max-width:700px){body::before{background:#000 !important}}';
  document.head.appendChild(st);

  var scene = document.querySelector(".scene");
  if (!scene) { scene = document.createElement("div"); scene.className = "scene"; document.body.insertBefore(scene, document.body.firstChild); }
  var cv = document.createElement("canvas"); cv.className = "kugel";
  scene.appendChild(cv);
  var ctx = cv.getContext("2d");

  /* ---------- Punkte ---------- */
  var N = 9000, P = new Float32Array(N * 4), C = new Float32Array(N * 3), T = new Float32Array(N * 2), V = new Float32Array(N), i, b;
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
  for (i = 0; i < N; i++) {
    var u = Math.random() * 2 - 1;
    if (i < N * 0.14) u = (Math.random() < .5 ? -1 : 1) * (1 - Math.pow(Math.random(), 2) * 0.22); // etwas dichter an den Polen
    var t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), r = 1 + gauss() * 0.035;
    P[i * 4] = s * Math.cos(t) * r; P[i * 4 + 1] = u * r; P[i * 4 + 2] = s * Math.sin(t) * r; P[i * 4 + 3] = Math.random() * 6.283;
    C[i * 3] = 0.2 + Math.random() * 0.8; C[i * 3 + 1] = Math.random() * 6.283; C[i * 3 + 2] = 0.7 + Math.random() * 0.9; // Wirbelbahn
  }
  var B = 7, bx = [], by = [], bs = [], bn = new Int32Array(B);
  for (b = 0; b < B; b++) { bx.push(new Float32Array(N * 2)); by.push(new Float32Array(N * 2)); bs.push(new Float32Array(N * 2)); }

  /* ---------- Größe ---------- */
  var W = 0, H = 0, dpr = 1;
  function groesse() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rc = cv.getBoundingClientRect();
    W = Math.max(1, Math.round(rc.width * dpr)); H = Math.max(1, Math.round(rc.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  }
  window.addEventListener("resize", function () { setTimeout(groesse, 50); });

  /* ---------- Ort: Hintergrund oder Ruhebildschirm ---------- */
  var imRuhe = false;
  function ort() {
    var ruhe = !!(window.Ruhe && Ruhe.aktiv());
    if (ruhe === imRuhe) return;
    imRuhe = ruhe;
    var ov = document.querySelector(".ruhe");
    if (ruhe && ov) ov.insertBefore(cv, ov.firstChild); else scene.appendChild(cv);
    groesse();
  }

  /* ---------- Uhrzeit als Punkt-Ziele ---------- */
  var lc = document.createElement("canvas"), lx = lc.getContext("2d");
  var oc = document.createElement("canvas"), ox = oc.getContext("2d"), tBreite = 1, tHoehe = 1, zielText = "";
  function ziele(text) {
    if (text === zielText) return; zielText = text;
    var fs = 180; oc.width = 760; oc.height = 240;
    ox.clearRect(0, 0, oc.width, oc.height);
    ox.font = SCHRIFT.replace("FS", fs);
    ox.textAlign = "center"; ox.textBaseline = "middle"; ox.fillStyle = "#fff";
    ox.fillText(text, oc.width / 2, oc.height / 2);
    tBreite = ox.measureText(text).width; tHoehe = fs * 0.75;
    var d = ox.getImageData(0, 0, oc.width, oc.height).data, pts = [];
    for (var y = 0; y < oc.height; y += 2) for (var x = 0; x < oc.width; x += 2)
      if (d[(y * oc.width + x) * 4 + 3] > 140) pts.push(x - oc.width / 2, y - oc.height / 2);
    var n = pts.length / 2;
    if (!n) return;
    for (var k = 0; k < N; k++) {
      var q = ((Math.random() * n) | 0) * 2;
      T[k * 2] = pts[q] + (Math.random() - .5) * 1.6; T[k * 2 + 1] = pts[q + 1] + (Math.random() - .5) * 1.6;
      // Verzögerung: die Ziffern bauen sich von links nach rechts auf
      var xn = Math.max(0, Math.min(1, T[k * 2] / tBreite + 0.5));
      V[k] = VERZ * xn + 0.08 * Math.random();
    }
  }
  var SCHRIFT = '700 FSpx ui-rounded,"SF Pro Rounded",-apple-system,"Helvetica Neue",Arial,sans-serif';
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function glatt(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }

  /* Takt nach der echten Uhr: ab 56,6 s fließt die Kugel zur neuen Uhrzeit, 0–5 s steht sie, bis 8,4 s zurück zur Kugel.
     Übergang: jeder Punkt fliegt auf einer eigenen Bogenbahn, mit Leuchtspur; die Ziffern entstehen von links nach rechts,
     jeder Punkt blitzt beim Ankommen kurz auf und sprüht Funken, dahinter wird die Schrift voll weiß mit heißer Kante.
     Vorher holt die Kugel aus (zieht sich zusammen, glüht), danach wandert ein Glanz über die Uhrzeit,
     zurück läuft alles rückwärts und die Kugel federt nach. */
  var UEBER = 3.4, STEHT = 5, FLUG = 0.5, VERZ = 0.42;
  var SW = 30;
  function uhrAnteil() {
    var d = new Date(), sek = d.getSeconds() + d.getMilliseconds() / 1000, k = 0;
    SW = sek;
    if (sek >= 60 - UEBER) k = (sek - (60 - UEBER)) / UEBER;
    else if (sek < STEHT) k = 1;
    else if (sek < STEHT + UEBER) k = 1 - (sek - STEHT) / UEBER;
    if (k > 0) { var z = new Date(d.getTime() + UEBER * 1000 + 100); ziele(pad(z.getHours()) + ":" + pad(z.getMinutes())); }
    return k;
  }

  /* ---------- Malen ---------- */
  var winkel = 0, letzt = 0, NEIG = 0.38, cn = Math.cos(NEIG), sn = Math.sin(NEIG);
  function bild(jetzt) {
    requestAnimationFrame(bild);
    if (document.hidden) return;
    if (jetzt - letzt < 33) return;            // ~30 Bilder/s reichen
    var dt = Math.min(100, jetzt - letzt); letzt = jetzt;
    ort();
    if (!W) groesse();

    var sek = jetzt / 1000;
    var mix = imRuhe ? uhrAnteil() : 0;
    var nacht = imRuhe && document.querySelector(".ruhe.nacht");
    var m = Math.min(W, H);
    var R = (imRuhe ? 0.29 : 0.33) * m;
    var vor = 0, nach = 0, glanz = -1;
    if (imRuhe) {
      // Ausholen: kurz vor dem Losströmen zieht sich die Kugel zusammen und glüht auf
      var vs = SW - (60 - UEBER - 0.9);
      if (vs > 0 && vs < 0.9 + UEBER * 0.3) vor = vs < 0.9 ? glatt(vs / 0.9) : 1 - glatt((vs - 0.9) / (UEBER * 0.3));
      // Nachfedern: wenn alles zurück ist, schwingt die Kugel kurz nach
      var ns = SW - (STEHT + UEBER);
      if (ns > 0 && ns < 2) nach = Math.sin(ns * 7) * Math.exp(-ns * 2.6);
      // Glanz: einmal wandert ein Lichtstreif über die fertige Uhrzeit
      if (SW > 0.3 && SW < 1.6) glanz = (SW - 0.3) / 1.3;
    }
    R *= 1 - vor * 0.07 + nach * 0.05;
    var hell = imRuhe ? (nacht ? 0.5 : 1) : 0.6;
    var cx = W / 2, cy = H / 2;
    winkel += dt * 0.00006;
    var cw = Math.cos(winkel), sw = Math.sin(winkel), tz = sek * 0.6;
    var sc = Math.min(0.8 * W / tBreite, 0.42 * H / tHoehe), wr = 0.42 * Math.max(W, H);

    var flug = mix > 0 && mix < 1;
    if (flug) { ctx.globalAlpha = 0.3; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; } // Leuchtspuren
    else ctx.clearRect(0, 0, W, H);
    for (b = 0; b < B; b++) bn[b] = 0;
    for (i = 0; i < N; i++) {
      var o = i * 4, x = P[o], y = P[o + 1], z = P[o + 2], ph = P[o + 3];
      var x1 = x * cw + z * sw, z1 = -x * sw + z * cw;     // Drehung um die Hochachse
      var y2 = y * cn - z1 * sn, z2 = y * sn + z1 * cn;    // leicht nach vorn geneigt
      // ganz leichtes Durcheinander: jeder Punkt schwebt langsam um seinen Platz
      var dr = 1 + 0.025 * Math.sin(sek * 0.35 + ph * 5) + 0.015 * Math.sin(sek * 0.21 + ph * 11);
      var fun = 0.8 + 0.2 * Math.sin(tz + ph);
      var a = (0.35 + 0.65 * (z2 + 1) / 2) * fun;
      if (vor > 0) a = Math.min(1, a * (1 + vor * 0.8));
      var px = cx + x1 * R * dr, py = cy + y2 * R * dr, gr = (z2 > 0.5 && ph < 1.1 ? 2 : 1.35);
      if (mix > 0) {
        var k = glatt((mix - V[i]) / FLUG);
        if (k > 0) {
          var dx = cx + T[i * 2] * sc, dy = cy + T[i * 2 + 1] * sc;
          // Bogenbahn über einen kreisenden Zwischenpunkt
          var c3 = i * 3, w = C[c3 + 1] + sek * C[c3 + 2] * 0.6, rc = C[c3] * wr * 0.55;
          var qx = cx + Math.cos(w) * rc, qy = cy + Math.sin(w) * rc * 0.6, u1 = 1 - k;
          px = u1 * u1 * px + 2 * k * u1 * qx + k * k * dx;
          py = u1 * u1 * py + 2 * k * u1 * qy + k * k * dy;
          var blitz = Math.exp(-Math.pow((k - 0.86) / 0.07, 2));   // kurzes Aufblitzen beim Ankommen
          a = (a + (0.9 - a) * k + blitz * 0.9) * (1 - glatt((k - 0.9) / 0.1));
          gr = gr + blitz * 1.6 + Math.sin(Math.PI * k) * 0.5;
        }
        // Funken: manche Punkte sprühen beim Ankommen kleine Funken, die verglühen
        if (i % 4 === 0) {
          var fs = (mix - V[i] - FLUG * 0.88) / 0.13;
          if (fs > 0 && fs < 1) {
            var fw = C[i * 3 + 1] * 3, fd = fs * (14 + 46 * C[i * 3]) * dpr, fa = (1 - fs) * (1 - fs) * 0.95;
            var fb = Math.min(B - 1, (fa * B) | 0), fn = bn[fb]++;
            bx[fb][fn] = cx + T[i * 2] * sc + Math.cos(fw) * fd; by[fb][fn] = cy + T[i * 2 + 1] * sc + Math.sin(fw) * fd - fs * fs * 10 * dpr;
            bs[fb][fn] = 1.1 * dpr;
          }
        }
      }
      var kb = Math.min(B - 1, (a * B) | 0); if (kb < 0) kb = 0;
      var n = bn[kb]++;
      bx[kb][n] = px; by[kb][n] = py; bs[kb][n] = gr * dpr;
    }
    ctx.fillStyle = "#fff";
    for (b = 0; b < B; b++) {
      ctx.globalAlpha = Math.min(1, hell * (b + 0.5) / B);
      var X = bx[b], Y = by[b], S = bs[b];
      for (var j = 0, c = bn[b]; j < c; j++) ctx.fillRect(X[j], Y[j], S[j], S[j]);
    }
    ctx.globalAlpha = 1;
    // volle weiße Schrift, mit weicher Kante genau dort, wo die Punkte gerade ankommen
    var kante = (mix - FLUG - 0.05) / VERZ;
    if (mix > 0 && kante > -0.1) {
      var tb = tBreite * sc, li = cx - tb / 2, ke = li + tb * kante;
      var g = ctx.createLinearGradient(ke - tb * 0.07, 0, ke + tb * 0.02, 0);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.save();
      ctx.globalAlpha = nacht ? 0.55 : 0.96;
      ctx.font = SCHRIFT.replace("FS", (180 * sc).toFixed(1));
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = kante > 1.1 ? "#fff" : g;
      ctx.shadowColor = "rgba(255,255,255," + (mix < 1 ? 0.55 : 0.25) + ")"; ctx.shadowBlur = (mix < 1 ? 34 : 18) * dpr;
      ctx.fillText(zielText, cx, cy);
      // heiße Kante beim Entstehen und Glanzstreif auf der fertigen Uhrzeit: auf eigener Ebene, damit er nur die Schrift trifft
      var bandX = -1, bandB = 0, bandA = 0;
      if (mix < 1 && kante > -0.05 && kante < 1.05) { bandX = ke; bandB = tb * 0.04; bandA = 0.9; }
      else if (glanz >= 0) { bandX = li - tb * 0.2 + glanz * tb * 1.4; bandB = tb * 0.09; bandA = 0.75 * Math.sin(Math.PI * glanz); }
      if (bandX > -1 && bandA > 0) {
        if (lc.width !== W || lc.height !== H) { lc.width = W; lc.height = H; }
        lx.clearRect(0, 0, W, H);
        lx.globalCompositeOperation = "source-over";
        lx.font = ctx.font; lx.textAlign = "center"; lx.textBaseline = "middle"; lx.fillStyle = ctx.fillStyle;
        lx.fillText(zielText, cx, cy);
        lx.globalCompositeOperation = "source-in";
        var gb = lx.createLinearGradient(bandX - bandB, cy - tb * 0.1, bandX + bandB, cy + tb * 0.1);
        gb.addColorStop(0, "rgba(200,230,255,0)"); gb.addColorStop(0.5, "rgba(200,230,255," + bandA + ")"); gb.addColorStop(1, "rgba(200,230,255,0)");
        lx.fillStyle = gb; lx.fillRect(0, 0, W, H);
        ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.globalCompositeOperation = "lighter";
        ctx.drawImage(lc, 0, 0);
      }
      ctx.restore();
    }
  }
  groesse();
  requestAnimationFrame(bild);
})();
