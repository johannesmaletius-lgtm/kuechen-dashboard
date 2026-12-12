/* Partikel-Kugel: tausende weiße Punkte formen eine langsam drehende Kugel auf Schwarz.
   Normal: Hintergrund schwarz, die Kugel läuft ruhig hinter den Karten.
   Ruhebildschirm (shared/ruhe.js): die Kugel wird groß und hell, die Uhr steht klein in ihrer Mitte.
   Zum Ausprobieren: ?ruhe bzw. ?nacht. */
(function () {
  var st = document.createElement("style");
  st.textContent = '' +
    'html{background:#000 !important}' +
    '.scene .s1,.scene .s2,.scene .s3,.scene .s4,.scene .beam{display:none}' +
    '.kugel{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;display:block}' +
    '.ruhe .rb{position:relative;z-index:1}' +
    '.ruhe .rz{font-size:min(15vw,24vh)}' +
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

  /* ---------- Malen ---------- */
  var winkel = 0, letzt = 0, NEIG = 0.38;
  var cn = Math.cos(NEIG), sn = Math.sin(NEIG);
  function bild(jetzt) {
    requestAnimationFrame(bild);
    if (document.hidden) return;
    if (jetzt - letzt < 33) return;            // ~30 Bilder/s reichen
    var dt = Math.min(100, jetzt - letzt); letzt = jetzt;
    ort();
    if (!W) groesse();

    var nacht = imRuhe && document.querySelector(".ruhe.nacht");
    var m = Math.min(W, H);
    var R = (imRuhe ? 0.44 : 0.34) * m * (1 + Math.sin(jetzt / 4200) * 0.012);
    var hell = imRuhe ? (nacht ? 0.5 : 1) : 0.6;
    var cx = W / 2, cy = H / 2;
    winkel += dt * (imRuhe ? 0.00009 : 0.00006);
    var cw = Math.cos(winkel), sw = Math.sin(winkel), tz = jetzt / 900;

    for (b = 0; b < B; b++) bn[b] = 0;
    for (var i = 0; i < N; i++) {
      var o = i * 4, x = P[o], y = P[o + 1], z = P[o + 2];
      var x1 = x * cw + z * sw, z1 = -x * sw + z * cw;     // Drehung um die Hochachse
      var y2 = y * cn - z1 * sn, z2 = y * sn + z1 * cn;    // leicht nach vorn geneigt
      var a = 0.35 + 0.65 * (z2 + 1) / 2;
      a *= 0.75 + 0.25 * Math.sin(tz + P[o + 3]);          // leichtes Funkeln
      var k = Math.min(B - 1, (a * B) | 0), n = bn[k]++;
      bx[k][n] = cx + x1 * R; by[k][n] = cy + y2 * R;
      bs[k][n] = (z2 > 0.5 && P[o + 3] < 1.1 ? 2 : 1.35) * dpr;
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
  groesse();
  requestAnimationFrame(bild);
})();
