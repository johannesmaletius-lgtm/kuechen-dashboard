/* Partikel-Kugel: tausende weiße Punkte formen eine drehende, pulsierende Kugel auf Schwarz.
   Sie schlägt wie ein Herz (doppelter Schlag) und verformt sich wellig wie eine sprechende KI-Stimme.
   Normal: Hintergrund schwarz, die Kugel läuft ruhig und gedimmt hinter den Karten.
   Ruhebildschirm (shared/ruhe.js): die Kugel ist groß und hell; jede Minute ist sie 55 s Kugel,
   dann wirbeln die Punkte für 5 s zur Uhrzeit (genau zum Minutenwechsel) und zurück. Das Datum steht klein unten.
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
    '.ruhe .rd{font-size:min(2.6vw,4vh)}' +
    '@media (max-width:700px){body::before{background:#000 !important}}';
  document.head.appendChild(st);

  var scene = document.querySelector(".scene");
  if (!scene) { scene = document.createElement("div"); scene.className = "scene"; document.body.insertBefore(scene, document.body.firstChild); }
  var cv = document.createElement("canvas"); cv.className = "kugel";
  scene.appendChild(cv);
  var ctx = cv.getContext("2d");

  /* ---------- Punkte ---------- */
  var N = 9000, P = new Float32Array(N * 4), C = new Float32Array(N * 3), T = new Float32Array(N * 2), i, b;
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
  for (i = 0; i < N; i++) {
    var u = Math.random() * 2 - 1;
    if (i < N * 0.14) u = (Math.random() < .5 ? -1 : 1) * (1 - Math.pow(Math.random(), 2) * 0.22); // etwas dichter an den Polen
    var t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), r = 1 + gauss() * 0.035;
    P[i * 4] = s * Math.cos(t) * r; P[i * 4 + 1] = u * r; P[i * 4 + 2] = s * Math.sin(t) * r; P[i * 4 + 3] = Math.random() * 6.283;
    C[i * 3] = 0.2 + Math.random() * 0.8; C[i * 3 + 1] = Math.random() * 6.283; C[i * 3 + 2] = 0.7 + Math.random() * 0.9; // Wirbelbahn
  }
  var B = 7, bx = [], by = [], bs = [], bn = new Int32Array(B);
  for (b = 0; b < B; b++) { bx.push(new Float32Array(N)); by.push(new Float32Array(N)); bs.push(new Float32Array(N)); }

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
  var oc = document.createElement("canvas"), ox = oc.getContext("2d"), tBreite = 1, tHoehe = 1, zielText = "";
  function ziele(text) {
    if (text === zielText) return; zielText = text;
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
    for (var k = 0; k < N; k++) {
      var q = ((Math.random() * n) | 0) * 2;
      T[k * 2] = pts[q] + (Math.random() - .5) * 1.6; T[k * 2 + 1] = pts[q + 1] + (Math.random() - .5) * 1.6;
    }
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function glatt(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }

  /* Takt nach der echten Uhr: ab 58,6 s wirbelt es zur neuen Uhrzeit, 0–5 s steht sie, bis 6,4 s zurück zur Kugel */
  var UEBER = 1.4, STEHT = 5;
  var mixAlt = 0;
  function uhrAnteil() {
    var d = new Date(), sek = d.getSeconds() + d.getMilliseconds() / 1000, k = 0;
    if (sek >= 60 - UEBER) k = glatt((sek - (60 - UEBER)) / UEBER);
    else if (sek < STEHT) k = 1;
    else if (sek < STEHT + UEBER) k = 1 - glatt((sek - STEHT) / UEBER);
    if (k > 0) { var z = new Date(d.getTime() + UEBER * 1000 + 100); ziele(pad(z.getHours()) + ":" + pad(z.getMinutes())); }
    return k;
  }

  /* Herzschlag: doppelter Schlag (bumm-bumm), dann Pause */
  function herz(sek, takt) {
    var p = (sek % takt) / takt, a = (p - 0.04) / 0.05, c = (p - 0.24) / 0.065;
    return Math.exp(-a * a) + 0.65 * Math.exp(-c * c);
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
    mixAlt = mix;
    var wirbel = Math.sin(Math.PI * mix);       // mitten im Übergang am stärksten durcheinander

    var nacht = imRuhe && document.querySelector(".ruhe.nacht");
    var schlag = herz(sek, imRuhe ? 1.05 : 1.4);
    // Stimme: unregelmäßig an- und abschwellend wie Sprechen
    var stimme = (0.5 + 0.5 * Math.sin(sek * 0.7) * Math.sin(sek * 1.9 + 1)) * (0.55 + 0.45 * Math.abs(Math.sin(sek * 7.3) * Math.sin(sek * 3.1 + 2)));
    var staerke = imRuhe ? 1 : 0.55;
    var m = Math.min(W, H);
    var R = (imRuhe ? 0.36 : 0.33) * m * (1 + schlag * 0.065 * staerke);
    var hell = (imRuhe ? (nacht ? 0.5 : 1) : 0.6) * (1 + schlag * 0.3 * staerke);
    var cx = W / 2, cy = H * (imRuhe ? 0.46 : 0.5);
    winkel += dt * (imRuhe ? 0.00011 : 0.00006);
    var cw = Math.cos(winkel), sw = Math.sin(winkel), tz = sek * 1.1;
    var sc = Math.min(0.8 * W / tBreite, 0.42 * H / tHoehe), wr = 0.42 * Math.max(W, H);

    ctx.clearRect(0, 0, W, H);
    // weiches Leuchten im Inneren, schlägt mit
    if (mix < 1) {
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.25);
      var ga = (0.05 + 0.1 * schlag) * (1 - mix) * (nacht ? 0.5 : 1) * staerke;
      g.addColorStop(0, "rgba(170,215,255," + ga + ")"); g.addColorStop(0.6, "rgba(120,170,255," + ga * 0.35 + ")"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(cx - R * 1.3, cy - R * 1.3, R * 2.6, R * 2.6);
    }

    for (b = 0; b < B; b++) bn[b] = 0;
    for (i = 0; i < N; i++) {
      var o = i * 4, x = P[o], y = P[o + 1], z = P[o + 2], ph = P[o + 3];
      var x1 = x * cw + z * sw, z1 = -x * sw + z * cw;     // Drehung um die Hochachse
      var y2 = y * cn - z1 * sn, z2 = y * sn + z1 * cn;    // leicht nach vorn geneigt
      // Verformung: langsame Beulen + Sprachwellen, die über die Kugel laufen
      var def = 0.055 * Math.sin(3 * x + sek * 1.3) * Math.sin(2.5 * y + sek * 0.9 + z * 2)
              + stimme * 0.075 * Math.sin(9 * y2 - sek * 6) * (1 - Math.abs(y2) * 0.6)
              + schlag * 0.03 * Math.sin(ph * 3);
      var rr0 = 1 + def * staerke;
      var fun = 0.75 + 0.25 * Math.sin(tz + ph);
      var a = (0.35 + 0.65 * (z2 + 1) / 2) * fun * (1 + Math.max(0, def) * 2.5);
      var px = cx + x1 * R * rr0, py = cy + y2 * R * rr0, gr = (z2 > 0.5 && ph < 1.1 ? 2 : 1.35);
      if (mix > 0) {
        var dx = cx + T[i * 2] * sc, dy = cy + T[i * 2 + 1] * sc, da = 0.85 + 0.15 * fun;
        var c3 = i * 3, w = C[c3 + 1] + sek * C[c3 + 2] * 2.2, rw = C[c3] * wr * wirbel;
        px = px + (dx - px) * mix + Math.cos(w) * rw;
        py = py + (dy - py) * mix + Math.sin(w) * rw * 0.7;
        a = a + (da - a) * mix + wirbel * 0.15;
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
  }
  groesse();
  requestAnimationFrame(bild);
})();
