/* Partikel-Kugel: tausende weiße Punkte formen eine langsam drehende Kugel auf Schwarz.
   Normal: Hintergrund schwarz, die Kugel läuft ruhig hinter den Karten.
   Ruhebildschirm (shared/ruhe.js): die Kugel wird groß und hell; zu jeder neuen Minute wirbelt sie auf,
   die Punkte formen die Uhrzeit und werden danach wieder zur Kugel. Das Datum steht klein unten.
   Zum Ausprobieren: ?ruhe bzw. ?nacht. */
(function () {
  var st = document.createElement("style");
  st.textContent = '' +
    'html{background:#000 !important}' +
    '.scene .s1,.scene .s2,.scene .s3,.scene .s4,.scene .beam{display:none}' +
    '.kugel{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;display:block}' +
    '.ruhe .rb{position:relative;z-index:1}' +
    '.ruhe .rz{display:none}' +
    '.ruhe.on{align-items:flex-end}' +
    '.ruhe .rb{margin-bottom:6vh}' +
    '.ruhe .rd{font-size:min(2.6vw,4vh)}' +
    '@media (max-width:700px){body::before{background:#000 !important}}';
  document.head.appendChild(st);

  var scene = document.querySelector(".scene");
  if (!scene) { scene = document.createElement("div"); scene.className = "scene"; document.body.insertBefore(scene, document.body.firstChild); }
  var cv = document.createElement("canvas"); cv.className = "kugel";
  scene.appendChild(cv);
  var ctx = cv.getContext("2d");

  /* ---------- Punkte ---------- */
  var N = 9000, P = new Float32Array(N * 4); // x, y, z, Phase
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
  for (var i = 0; i < N; i++) {
    var u = Math.random() * 2 - 1;
    if (i < N * 0.14) u = (Math.random() < .5 ? -1 : 1) * (1 - Math.pow(Math.random(), 2) * 0.22); // etwas dichter an den Polen
    var t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), r = 1 + gauss() * 0.035;
    P[i * 4] = s * Math.cos(t) * r; P[i * 4 + 1] = u * r; P[i * 4 + 2] = s * Math.sin(t) * r; P[i * 4 + 3] = Math.random() * 6.283;
  }

  var B = 6, bx = [], by = [], bs = [], bn = new Int32Array(B);
  for (var b = 0; b < B; b++) { bx.push(new Float32Array(N)); by.push(new Float32Array(N)); bs.push(new Float32Array(N)); }

  /* ---------- Größe ---------- */
  var W = 0, H = 0, dpr = 1;
  function groesse() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = cv.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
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

  /* ---------- Uhrzeit aus Punkten ----------
     Zu jeder neuen Minute (nur im Ruhebildschirm): Kugel wirbelt auf, Punkte bilden die Uhrzeit,
     bleiben kurz stehen, wirbeln wieder und werden zurück zur Kugel. */
  var C = new Float32Array(N * 3), T = new Float32Array(N * 2), tBreite = 1, tHoehe = 1;
  for (i = 0; i < N; i++) { C[i * 3] = 0.15 + Math.pow(Math.random(), 0.7) * 0.85; C[i * 3 + 1] = Math.random() * 6.283; C[i * 3 + 2] = (0.6 + Math.random() * 0.8) * (Math.random() < .5 ? 1 : 1.15); }
  var oc = document.createElement("canvas"), ox = oc.getContext("2d");
  function ziele(text) {
    var fs = 180; oc.width = 760; oc.height = 240;
    ox.clearRect(0, 0, oc.width, oc.height);
    ox.font = "700 " + fs + 'px ui-rounded,"SF Pro Rounded",-apple-system,"Helvetica Neue",Arial,sans-serif';
    ox.textAlign = "center"; ox.textBaseline = "middle"; ox.fillStyle = "#fff";
    ox.fillText(text, oc.width / 2, oc.height / 2);
    tBreite = ox.measureText(text).width; tHoehe = fs * 0.75;
    var d = ox.getImageData(0, 0, oc.width, oc.height).data, pts = [];
    for (var y = 0; y < oc.height; y += 2) for (var x = 0; x < oc.width; x += 2)
      if (d[(y * oc.width + x) * 4 + 3] > 140) pts.push(x - oc.width / 2, y - oc.height / 2);
    var n = pts.length / 2;
    if (!n) return;
    for (var i = 0; i < N; i++) {
      var q = ((Math.random() * n) | 0) * 2;
      T[i * 2] = pts[q] + (Math.random() - .5) * 1.6; T[i * 2 + 1] = pts[q + 1] + (Math.random() - .5) * 1.6;
    }
  }
  var WIRBEL = 1.7, STEHT = 7, phase = -1, minuteAlt = -1, ruheSeit = 0;
  var D1 = WIRBEL, D2 = 2 * WIRBEL, D3 = 2 * WIRBEL + STEHT, D4 = 3 * WIRBEL + STEHT, D5 = 4 * WIRBEL + STEHT;
  function uhrStart() {
    var d = new Date();
    ziele((d.getHours() < 10 ? "0" : "") + d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes());
    phase = performance.now();
  }
  function glatt(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }

  /* ---------- Malen ---------- */
  var winkel = 0, letzt = 0, NEIG = 0.38;
  var cn = Math.cos(NEIG), sn = Math.sin(NEIG);
  function bild(jetzt) {
    requestAnimationFrame(bild);
    if (document.hidden) return;
    if (jetzt - letzt < 33) return;            // ~30 Bilder/s reichen
    var dt = Math.min(100, jetzt - letzt); letzt = jetzt;
    var warRuhe = imRuhe;
    ort();
    if (!W) groesse();

    // Takt: jede neue Minute (und kurz nach dem Einschlafen) einmal die Uhrzeit
    var min = new Date().getMinutes();
    if (imRuhe) {
      if (!warRuhe) { ruheSeit = jetzt; minuteAlt = min; phase = -1; }
      if (min !== minuteAlt && phase < 0) { minuteAlt = min; uhrStart(); }
      else if (ruheSeit && jetzt - ruheSeit > 2500 && phase < 0) { ruheSeit = 0; uhrStart(); }
    } else { phase = -1; ruheSeit = 0; }
    var t = phase < 0 ? -1 : (jetzt - phase) / 1000;
    if (t > D5) { phase = -1; t = -1; }

    var nacht = imRuhe && document.querySelector(".ruhe.nacht");
    var m = Math.min(W, H);
    var R = (imRuhe ? 0.41 : 0.34) * m * (1 + Math.sin(jetzt / 4200) * 0.012);
    var hell = imRuhe ? (nacht ? 0.5 : 1) : 0.6;
    var cx = W / 2, cy = H * (imRuhe ? 0.46 : 0.5);
    winkel += dt * (imRuhe ? 0.00009 : 0.00006);
    var cw = Math.cos(winkel), sw = Math.sin(winkel), tz = jetzt / 900;
    var sc = Math.min(0.8 * W / tBreite, 0.42 * H / tHoehe), wr = 0.5 * Math.max(W, H), tw = jetzt / 1000;

    for (b = 0; b < B; b++) bn[b] = 0;
    for (var i = 0; i < N; i++) {
      var o = i * 4, x = P[o], y = P[o + 1], z = P[o + 2];
      var x1 = x * cw + z * sw, z1 = -x * sw + z * cw;     // Drehung um die Hochachse
      var y2 = y * cn - z1 * sn, z2 = y * sn + z1 * cn;    // leicht nach vorn geneigt
      var fun = 0.75 + 0.25 * Math.sin(tz + P[o + 3]);     // leichtes Funkeln
      var a = (0.35 + 0.65 * (z2 + 1) / 2) * fun;
      var px = cx + x1 * R, py = cy + y2 * R, gr = (z2 > 0.5 && P[o + 3] < 1.1 ? 2 : 1.35);
      if (t >= 0) {
        // Wirbel: jeder Punkt kreist auf seiner eigenen Bahn, innen schneller
        var c3 = i * 3, rr = C[c3] * wr, w = C[c3 + 1] + tw * C[c3 + 2] * 1.6 / (C[c3] + 0.3);
        var qx = cx + Math.cos(w) * rr, qy = cy + Math.sin(w) * rr * 0.7, qa = 0.6 * fun;
        var dx = cx + T[i * 2] * sc, dy = cy + T[i * 2 + 1] * sc, da = (0.85 + 0.15 * fun);
        var k, ax, ay, aa, ex, ey, ea;
        if (t < D1) { k = glatt(t / WIRBEL); ax = px; ay = py; aa = a; ex = qx; ey = qy; ea = qa; }
        else if (t < D2) { k = glatt((t - D1) / WIRBEL); ax = qx; ay = qy; aa = qa; ex = dx; ey = dy; ea = da; }
        else if (t < D3) { k = 1; ax = ex = dx; ay = ey = dy; aa = ea = da; }
        else if (t < D4) { k = glatt((t - D3) / WIRBEL); ax = dx; ay = dy; aa = da; ex = qx; ey = qy; ea = qa; }
        else { k = glatt((t - D4) / WIRBEL); ax = qx; ay = qy; aa = qa; ex = px; ey = py; ea = a; }
        px = ax + (ex - ax) * k; py = ay + (ey - ay) * k; a = aa + (ea - aa) * k;
      }
      var kb = Math.min(B - 1, (a * B) | 0), n = bn[kb]++;
      bx[kb][n] = px; by[kb][n] = py; bs[kb][n] = gr * dpr;
    }
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fff";
    for (b = 0; b < B; b++) {
      ctx.globalAlpha = hell * (b + 0.5) / B;
      var X = bx[b], Y = by[b], S = bs[b];
      for (var j = 0, c = bn[b]; j < c; j++) ctx.fillRect(X[j], Y[j], S[j], S[j]);
    }
    ctx.globalAlpha = 1;
  }
  window.Kugel = { uhrzeit: uhrStart };
  groesse();
  requestAnimationFrame(bild);
})();
