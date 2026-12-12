/* Listen-Auswahl (WG / Paar 1 / Paar 2, Namen aus shared/privat.js) und
   Nachfragen aus dem Supermarkt an die Küche. */
var GruppenUI = (function () {
  var css = '' +
    '.gsw{display:inline-flex;background:rgba(255,255,255,.1);border-radius:999px;padding:4px;gap:2px}' +
    '.gsw button{font:inherit;font-size:15px;font-weight:600;border:0;border-radius:999px;padding:8px 14px;background:none;color:rgba(251,247,240,.65);white-space:nowrap}' +
    '.gsw button.on{background:#fbf7f0;color:#1c1b22}' +
    '.kq{position:fixed;inset:0;z-index:40;background:rgba(12,10,20,.78);display:none;align-items:center;justify-content:center;padding:20px}' +
    '.kq.open{display:flex}' +
    '.kq-box{background:#26223a;color:#fbf7f0;border-radius:30px;padding:26px;width:100%;max-width:820px;animation:kqIn .35s cubic-bezier(.2,.8,.2,1)}' +
    '@keyframes kqIn{from{transform:translateY(30px) scale(.96);opacity:0}}' +
    '.kq-h{font-size:30px;font-weight:700;letter-spacing:-.3px}.kq-s{font-size:17px;color:rgba(251,247,240,.6);margin:4px 0 18px}' +
    '.kq-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}' +
    '.kq-it{background:rgba(255,255,255,.08);border-radius:22px;padding:14px;text-align:center}' +
    '.kq-it .e{font-size:44px}.kq-it .n{font-size:17px;font-weight:600;margin:4px 0 10px}' +
    '.kq-it .bt{display:flex;gap:6px}.kq-it button{flex:1;font:inherit;font-size:16px;font-weight:700;border:0;border-radius:14px;padding:11px 0}' +
    '.kq-it .da{background:#8fe3b0;color:#123}.kq-it .no{background:#ff8a6b;color:#fff}' +
    '.kq-later{margin-top:18px;font:inherit;font-size:15px;border:0;background:none;color:rgba(251,247,240,.6)}';
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- Umschalter ---------- */
  function mount(el, onChange) {
    function draw() {
      var g = Einkauf.gruppe();
      el.innerHTML = '<div class="gsw">' + GRUPPEN.map(function (x) {
        return '<button data-g="' + x.id + '" class="' + (x.id === g ? "on" : "") + '">' + esc(x.name) + '</button>';
      }).join("") + '</div>';
    }
    el.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button[data-g]") : null; if (!b) return;
      Einkauf.setGruppe(b.getAttribute("data-g")); draw(); if (onChange) onChange();
    });
    draw();
    return draw;
  }

  /* ---------- Küche: Nachfragen anzeigen (nur auf dem iPad einschalten) ---------- */
  function kueche(opts) {
    opts = opts || {};
    var ov = document.createElement("div"); ov.className = "kq"; document.body.appendChild(ov);
    var aktiv = null, spaeter = {}, gesehen = {};
    function offeneArtikel(f) {
      return (f.artikel || []).map(Einkauf.byId).filter(function (it) { return it && it.status === "needed" && it.vielleicht; });
    }
    function draw() {
      if (!aktiv) { ov.className = "kq"; return; }
      var bekannt = (aktiv.artikel || []).map(Einkauf.byId).filter(Boolean);
      if (!bekannt.length) { ov.className = "kq"; return; }   // Liste noch nicht geladen – kurz warten
      var items = offeneArtikel(aktiv);
      if (!items.length) { Einkauf.frageErledigt(aktiv.id); aktiv = null; ov.className = "kq"; if (opts.onClose) opts.onClose(); return; }
      var gname = (GRUPPEN.filter(function (g) { return g.id === aktiv.gruppe; })[0] || {}).name || "";
      ov.innerHTML = '<div class="kq-box"><div class="kq-h">🛒 ' + esc(aktiv.von) + ' ist einkaufen</div>' +
        '<div class="kq-s">… und fragt: Haben wir das noch da? (' + esc(gname) + ')</div><div class="kq-grid">' +
        items.map(function (it) {
          return '<div class="kq-it"><div class="e">' + katalogInfo(it.name).emoji + '</div><div class="n">' + esc(it.name) + '</div>' +
            '<div class="bt"><button class="da" data-da="' + it.id + '">✓ Da</button><button class="no" data-no="' + it.id + '">✗ Fehlt</button></div></div>';
        }).join("") + '</div><button class="kq-later" data-later="1">Später</button></div>';
      ov.className = "kq open";
    }
    ov.addEventListener("click", function (e) {
      var t = e.target;
      if (t.getAttribute("data-da")) { Einkauf.bought(t.getAttribute("data-da")).then(draw); t.closest(".kq-it").style.opacity = .3; }
      else if (t.getAttribute("data-no")) { Einkauf.sure(t.getAttribute("data-no")).then(draw); t.closest(".kq-it").style.opacity = .3; }
      else if (t.getAttribute("data-later")) { spaeter[aktiv.id] = 1; aktiv = null; draw(); }
      if (opts.onTouch) opts.onTouch();
    });
    function poll() {
      if (document.hidden) return;
      Einkauf.fragenOffen().then(function (list) {
        list = (list || []).filter(function (f) { return !spaeter[f.id]; });
        if (aktiv && !list.some(function (f) { return f.id === aktiv.id; })) aktiv = null;
        if (!aktiv && list.length) {
          aktiv = list[0];
          if (!gesehen[aktiv.id]) { gesehen[aktiv.id] = 1; if (opts.onNew) opts.onNew(aktiv); }
        }
        draw();
      }).catch(function () {});
    }
    poll(); setInterval(poll, 4000);
  }

  return { mount: mount, kueche: kueche };
})();
