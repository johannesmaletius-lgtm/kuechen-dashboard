/* Rezepte + Rezept-Fenster (wird von Dashboard und Handy-App benutzt).
   v: true = "haben wir meistens" -> landet als "nochmal nachschauen" auf der Liste.
   Eigene Rezepte einfach unten anhängen. */
var REZEPTE = [
  { id: "wodka", name: "Wodka-Pasta", emoji: "🍝", farbe: "#e9566a", zeit: "25 Min", zutaten: [
    { n: "Penne", m: "250 g" }, { n: "Sahne", m: "200 ml" }, { n: "Tomatenmark", m: "1 Tube" }, { n: "Parmesan", m: "50 g" }, { n: "Basilikum" },
    { n: "Wodka", m: "1 Schuss", v: true }, { n: "Zwiebeln", m: "1", v: true }, { n: "Knoblauch", m: "2 Zehen", v: true },
    { n: "Butter", v: true }, { n: "Chiliflocken", v: true }, { n: "Öl", v: true }, { n: "Salz & Pfeffer", v: true } ] },
  { id: "chili", name: "Chili con Carne", emoji: "🌶️", farbe: "#c8432f", zeit: "45 Min", zutaten: [
    { n: "Hackfleisch", m: "500 g" }, { n: "Kidneybohnen", m: "1 Dose" }, { n: "Mais", m: "1 Dose" }, { n: "Dosentomaten", m: "2 Dosen" },
    { n: "Paprika", m: "1" }, { n: "Reis", v: true }, { n: "Zwiebeln", m: "2", v: true }, { n: "Knoblauch", m: "2 Zehen", v: true },
    { n: "Tomatenmark", v: true }, { n: "Kreuzkümmel", v: true }, { n: "Chiliflocken", v: true }, { n: "Öl", v: true }, { n: "Salz & Pfeffer", v: true } ] },
  { id: "bolo", name: "Bolognese", emoji: "🍅", farbe: "#d9673b", zeit: "60 Min", zutaten: [
    { n: "Spaghetti", m: "500 g" }, { n: "Hackfleisch", m: "500 g" }, { n: "Passierte Tomaten", m: "2 Pck" }, { n: "Karotten", m: "2" },
    { n: "Staudensellerie", m: "2 Stangen" }, { n: "Parmesan" }, { n: "Rotwein", m: "1 Glas", v: true }, { n: "Zwiebeln", m: "1", v: true },
    { n: "Knoblauch", m: "2 Zehen", v: true }, { n: "Tomatenmark", v: true }, { n: "Oregano", v: true }, { n: "Öl", v: true }, { n: "Salz & Pfeffer", v: true } ] },
  { id: "tacos", name: "Tacos", emoji: "🌮", farbe: "#e9a23b", zeit: "30 Min", zutaten: [
    { n: "Tortillas", m: "8" }, { n: "Hackfleisch", m: "500 g" }, { n: "Salat" }, { n: "Tomaten", m: "3" }, { n: "Geriebener Käse" },
    { n: "Schmand" }, { n: "Avocado", m: "2" }, { n: "Limetten", m: "2" }, { n: "Salsa" },
    { n: "Zwiebeln", m: "1", v: true }, { n: "Taco-Gewürz", v: true }, { n: "Öl", v: true } ] }
];

var Rezepte = (function () {
  var css = '' +
    '.tile.maybe{background:transparent;border:2px dashed rgba(255,255,255,.45);box-shadow:none;color:var(--ink)}' +
    '.tile.maybe .e{opacity:.85}.tile .mb{display:flex;gap:6px;margin-top:6px}' +
    '.tile{min-width:0}.tile .n{word-break:normal;overflow-wrap:anywhere;-webkit-hyphens:auto;hyphens:auto}.tile .mb button{font:inherit;font-size:13px;font-weight:600;border:0;border-radius:999px;padding:5px 10px;white-space:nowrap;background:rgba(255,255,255,.16);color:inherit}' +
    '.tile .mb button.k{background:#ff8a6b;color:#fff}' +
    '.rz-ov{position:fixed;inset:0;z-index:30;background:rgba(12,10,20,.72);display:none;align-items:center;justify-content:center;padding:16px}' +
    '.rz-ov.open{display:flex}' +
    '.rz-box{background:#26223a;color:#fbf7f0;border-radius:28px;width:100%;max-width:760px;max-height:100%;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:22px}' +
    '.rz-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}.rz-head h2{font-size:26px}' +
    '.rz-x{font:inherit;font-size:22px;border:0;background:rgba(255,255,255,.1);color:inherit;border-radius:999px;width:42px;height:42px}' +
    '.rz-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}' +
    '.rz-card{border-radius:22px;padding:18px 14px;color:#fff;text-align:left;border:0;font:inherit;box-shadow:0 8px 22px rgba(0,0,0,.25)}' +
    '.rz-card .e{font-size:42px}.rz-card .n{font-size:18px;font-weight:700;margin-top:8px}.rz-card .z{font-size:13px;opacity:.85;margin-top:2px}' +
    '.rz-list{list-style:none;margin:6px 0 16px}.rz-list li{display:flex;align-items:center;gap:10px;padding:9px 2px;border-top:1px solid rgba(255,255,255,.1);font-size:17px}' +
    '.rz-list li .m{margin-left:auto;color:rgba(251,247,240,.6);font-size:15px}' +
    '.rz-list li.v{color:rgba(251,247,240,.62)}.rz-list li.v .tag{font-size:12px;border:1.5px dashed rgba(255,255,255,.45);border-radius:999px;padding:2px 8px}' +
    '.rz-legend{font-size:14px;color:rgba(251,247,240,.6);margin-bottom:14px;line-height:1.4}' +
    '.rz-go{width:100%;font:inherit;font-size:19px;font-weight:700;border:0;border-radius:18px;padding:16px;background:#fbf7f0;color:#1c1b22}' +
    '.rz-back{font:inherit;font-size:15px;border:0;background:none;color:rgba(251,247,240,.7);padding:0;margin-bottom:8px}';
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var ov = document.createElement("div"); ov.className = "rz-ov";
  ov.innerHTML = '<div class="rz-box" id="rzBox"></div>';
  document.body.appendChild(ov);
  var box = ov.firstChild, onDone = null;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function liste() {
    box.innerHTML = '<div class="rz-head"><h2>Was kochen wir?</h2><button class="rz-x" data-a="x">✕</button></div><div class="rz-grid">' +
      REZEPTE.map(function (r) {
        return '<button class="rz-card" data-r="' + r.id + '" style="background:linear-gradient(160deg,' + r.farbe + ',' + r.farbe + 'bb)"><div class="e">' + r.emoji +
          '</div><div class="n">' + esc(r.name) + '</div><div class="z">' + r.zeit + ' · ' + r.zutaten.length + ' Zutaten</div></button>';
      }).join("") + '</div>';
  }
  function detail(id) {
    var r = REZEPTE.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    var fest = r.zutaten.filter(function (z) { return !z.v; }), viel = r.zutaten.filter(function (z) { return z.v; });
    function li(z) { return '<li class="' + (z.v ? "v" : "") + '">' + katalogInfo(z.n).emoji + ' ' + esc(z.n) + (z.v ? ' <span class="tag">meist da</span>' : '') + '<span class="m">' + esc(z.m || "") + '</span></li>'; }
    box.innerHTML = '<button class="rz-back" data-a="back">‹ Alle Rezepte</button><div class="rz-head"><h2>' + r.emoji + ' ' + esc(r.name) + '</h2><button class="rz-x" data-a="x">✕</button></div>' +
      '<div class="rz-legend">Kommt fest auf die Liste: ' + fest.length + ' Zutaten. Die gestrichelten (' + viel.length + ') habt ihr meistens – die landen als „nochmal nachschauen“ drauf.</div>' +
      '<ul class="rz-list">' + fest.map(li).join("") + viel.map(li).join("") + '</ul>' +
      '<button class="rz-go" data-go="' + r.id + '">Heute kochen → auf die Liste</button>';
  }
  ov.addEventListener("click", function (e) {
    var t = e.target; if (t === ov) return close();
    while (t && t !== ov && !(t.getAttribute && (t.getAttribute("data-r") || t.getAttribute("data-a") || t.getAttribute("data-go")))) t = t.parentNode;
    if (!t || t === ov) return;
    if (t.getAttribute("data-a") === "x") return close();
    if (t.getAttribute("data-a") === "back") return liste();
    if (t.getAttribute("data-r")) return detail(t.getAttribute("data-r"));
    if (t.getAttribute("data-go")) {
      var r = REZEPTE.filter(function (x) { return x.id === t.getAttribute("data-go"); })[0];
      Einkauf.addMany(r.zutaten.map(function (z) { return { name: z.n, spec: z.v ? "" : (z.m || ""), vielleicht: !!z.v }; }));
      close(); if (onDone) onDone(r);
    }
  });
  function close() { ov.className = "rz-ov"; }

  return {
    open: function (cb) { onDone = cb || null; liste(); ov.className = "rz-ov open"; box.scrollTop = 0; },
    /* Kachel für "nochmal nachschauen" */
    maybeTile: function (it) {
      return '<div class="tile maybe" data-id="' + esc(it.id) + '"><div class="e">' + katalogInfo(it.name).emoji + '</div><div class="n">' + esc(it.name) +
        '</div><div class="mb"><button data-act="da">✓ Da</button><button class="k" data-act="kauf">🛒</button></div></div>';
    },
    /* Klick auf Da/Kaufen auswerten; true = erledigt */
    maybeClick: function (e) {
      var b = e.target; if (!b.getAttribute || !b.getAttribute("data-act")) return false;
      var t = b; while (t && !(t.classList && t.classList.contains("tile"))) t = t.parentNode;
      if (!t) return false;
      var id = t.getAttribute("data-id");
      if (b.getAttribute("data-act") === "da") { t.classList.add("gone"); setTimeout(function () { Einkauf.bought(id); }, 180); }
      else Einkauf.sure(id);
      return true;
    }
  };
})();
