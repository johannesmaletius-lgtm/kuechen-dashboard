/* Ausgaben-Bildschirm der Handy-App (nutzt shared/ausgaben.js und die Stile aus index.html) */
var AusgabenUI = (function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function attr(t, a, stop) { while (t && t !== stop && !(t.getAttribute && t.getAttribute(a) !== null)) t = t.parentNode; return t && t !== stop ? t : null; }

  var css = '' +
    '.au-h{display:flex;align-items:center;gap:10px}.au-h h2{flex:1;font-size:28px;letter-spacing:-.3px}' +
    '.au-card{background:rgba(255,255,255,.07);border-radius:20px;padding:6px 16px;margin-top:14px}' +
    '.au-p{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid rgba(255,255,255,.07);font-size:17px}.au-p:first-child{border-top:0}' +
    '.au-p .av{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.12);text-align:center;line-height:34px;font-weight:700;font-size:15px;flex:none}' +
    '.au-p .nm{flex:1}.au-p .nm small{display:block;font-size:13px;color:rgba(251,247,240,.5)}' +
    '.au-p .bt{font-weight:700;font-variant-numeric:tabular-nums}.au-plus{color:#8fe3b0}.au-minus{color:#ff9a86}.au-null{color:rgba(251,247,240,.45)}' +
    '.au-p.ich .av{background:#fbf7f0;color:#1c1b22}' +
    '.au-t{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid rgba(255,255,255,.07);font-size:16px}.au-t:first-child{border-top:0}' +
    '.au-t .grow{flex:1}.au-t b{font-variant-numeric:tabular-nums}' +
    '.au-t button{font:inherit;font-size:14px;font-weight:600;border:0;border-radius:999px;padding:7px 12px;background:rgba(255,255,255,.14);color:inherit}' +
    '.au-ok{padding:14px 0;color:rgba(251,247,240,.6);font-size:15px}' +
    '.au-add{display:block;width:100%;margin:16px 0 4px;font:inherit;font-size:18px;font-weight:700;border:0;border-radius:18px;padding:15px;background:#fbf7f0;color:#1c1b22}' +
    '.au-mon{margin:22px 2px 6px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:rgba(251,247,240,.42);font-weight:600}' +
    '.au-e{display:flex;align-items:center;gap:12px;padding:11px 2px;border-top:1px solid rgba(255,255,255,.07)}' +
    '.au-e .ic{font-size:22px;width:30px;text-align:center;flex:none}.au-e .grow{flex:1;min-width:0}' +
    '.au-e .w{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.au-e small{display:block;font-size:13px;color:rgba(251,247,240,.5);margin-top:1px}' +
    '.au-e .bt{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.au-e.wartet{opacity:.6}' +
    '.au-betrag{display:flex;align-items:baseline;gap:6px;background:rgba(255,255,255,.14);border-radius:16px;padding:6px 16px}' +
    '.box .au-betrag input,#anBetrag{flex:1;min-width:0;width:auto;font:inherit;font-size:34px;font-weight:700;color:#fbf7f0;background:none;border:0;border-radius:0;outline:none;padding:6px 0;margin:0;-webkit-appearance:none}' +
    '.au-betrag span{font-size:28px;color:rgba(251,247,240,.5)}' +
    '.au-pre{font-size:14px;color:rgba(251,247,240,.6);margin-top:10px;min-height:18px}';
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var ov = document.createElement("div"); ov.className = "kat-ov"; ov.id = "ausOv";
  ov.innerHTML = '<div class="kat-top"><div class="au-h"><h2>Ausgaben</h2><button class="pill" id="ausZu" style="background:#fbf7f0;color:#1c1b22">Fertig</button></div></div><div class="kat-body" id="ausBody"></div>';
  document.body.appendChild(ov);
  var neuSh = document.createElement("div"); neuSh.className = "sheet"; neuSh.id = "ausNeu"; neuSh.style.zIndex = 12;
  neuSh.innerHTML = '<div class="box"><h2 id="anTitel">Ausgabe eintragen</h2><div class="sub" id="anSub">Wird gleichmäßig aufgeteilt.</div>' +
    '<div class="au-betrag"><input id="anBetrag" inputmode="decimal" placeholder="0,00" autocomplete="off"><span>€</span></div>' +
    '<label>Wofür</label><input id="anWas" type="text" placeholder="z. B. Einkauf Rewe" autocomplete="off">' +
    '<label>Wer hat bezahlt</label><div class="chips" id="anWer"></div>' +
    '<label>Für wen</label><div class="chips" id="anGruppen" style="margin-bottom:8px"></div><div class="chips" id="anFuer"></div>' +
    '<div class="au-pre" id="anPre"></div>' +
    '<div class="btns"><button id="anAbbr">Abbrechen</button><button class="pri" id="anOk">Speichern</button></div></div>';
  document.body.appendChild(neuSh);

  var liste = [], status = {}, form = { wer: "", fuer: [], gruppe: "wg" }, onGespeichert = null;
  function name(p) { return p; }
  function fuerText(f, gruppe) {
    var s = f.slice().sort().join(","), alle = MITGLIEDER.wg.slice().sort().join(",");
    if (s === alle) return "für alle";
    for (var g in MITGLIEDER) if (g !== "wg" && MITGLIEDER[g].slice().sort().join(",") === s) return "für " + (GRUPPEN.filter(function (x) { return x.id === g; })[0] || {}).kurz;
    return "für " + f.join(", ");
  }
  function datum(iso) { var d = new Date(iso); return d.getDate() + ". " + ["Jan", "Feb", "März", "Apr", "Mai", "Juni", "Juli", "Aug", "Sep", "Okt", "Nov", "Dez"][d.getMonth()]; }
  function monat(iso) { var d = new Date(iso); return ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"][d.getMonth()] + " " + d.getFullYear(); }

  function render() {
    if (ov.className.indexOf("open") === -1) return;
    var s = Ausgaben.salden(liste), z = Ausgaben.ausgleich(s), ich = Einkauf.ich(), h = "";
    if (!Einkauf.online()) h += '<div class="note on" style="margin-top:10px">Nur auf diesem Handy gespeichert – mit dem Einladungslink verbinden, damit alle dieselben Ausgaben sehen.</div>';
    else if (status.fehler) h += '<div class="note on" style="margin-top:10px"><div><b>Kein Netz.</b> ' + (status.wartet ? "Neue Einträge werden nachgeschickt." : "Du siehst den letzten Stand.") + '</div></div>';
    h += '<div class="au-card">' + MITGLIEDER.wg.map(function (p) {
      var v = s[p] || 0, cls = v > 0 ? "au-plus" : v < 0 ? "au-minus" : "au-null";
      return '<div class="au-p' + (p === ich ? " ich" : "") + '"><div class="av">' + esc(p.charAt(0)) + '</div><div class="nm">' + esc(name(p)) +
        '<small>' + (v > 0 ? "bekommt" : v < 0 ? "schuldet" : "ausgeglichen") + '</small></div><div class="bt ' + cls + '">' + (v ? Ausgaben.euro(v, true) : "0,00 €") + '</div></div>';
    }).join("") + '</div>';
    h += '<div class="au-mon">So gleicht ihr aus</div><div class="au-card">' + (z.length ? z.map(function (t, i) {
      return '<div class="au-t"><span class="grow">' + esc(t.von) + ' → ' + esc(t.an) + '</span><b>' + Ausgaben.euro(t.cent) + '</b><button data-erl="' + i + '">Erledigt</button></div>';
    }).join("") : '<div class="au-ok">Alles ausgeglichen ✓</div>') + '</div>';
    h += '<button class="au-add" id="ausAdd">＋ Ausgabe eintragen</button>';
    var mon = null, out = Ausgaben.wartet();
    liste.forEach(function (a) {
      var m = monat(a.created_at);
      if (m !== mon) { mon = m; h += '<div class="au-mon">' + esc(m) + '</div>'; }
      var aus = a.art === "ausgleich";
      h += '<div class="au-e" data-aid="' + esc(a.id) + '"><div class="ic">' + (aus ? "↔︎" : "🛒") + '</div><div class="grow"><div class="w">' +
        esc(aus ? a.wer + " → " + a.fuer[0] : (a.was || "Ausgabe")) + '</div><small>' +
        esc((aus ? "zurückgezahlt" : a.wer + " · " + fuerText(a.fuer, a.gruppe)) + " · " + datum(a.created_at)) + '</small></div><div class="bt">' + Ausgaben.euro(a.betrag_cent) + '</div></div>';
    });
    if (!liste.length) h += '<div class="au-ok" style="text-align:center;padding:26px 0">Noch keine Ausgaben. Nach dem Einkauf einfach den Betrag eintragen.</div>';
    var y = $("ausBody").scrollTop; $("ausBody").innerHTML = h; $("ausBody").scrollTop = y;
    $("ausAdd").addEventListener("click", function () { neu(); });
  }

  /* ---------- Formular ---------- */
  function drawForm() {
    var c = Ausgaben.cent($("anBetrag").value);
    $("anWer").innerHTML = MITGLIEDER.wg.map(function (p) { return '<button data-wer="' + p + '" class="' + (p === form.wer ? "on" : "") + '">' + p + '</button>'; }).join("");
    $("anGruppen").innerHTML = GRUPPEN.map(function (g) {
      var on = MITGLIEDER[g.id].slice().sort().join() === form.fuer.slice().sort().join();
      return '<button data-gr="' + g.id + '" class="' + (on ? "on" : "") + '">' + esc(g.name) + '</button>';
    }).join("");
    $("anFuer").innerHTML = MITGLIEDER.wg.map(function (p) { return '<button data-fuer="' + p + '" class="' + (form.fuer.indexOf(p) !== -1 ? "on" : "") + '">' + (form.fuer.indexOf(p) !== -1 ? "✓ " : "") + p + '</button>'; }).join("");
    var pre = "";
    if (c && form.fuer.length) {
      var an = Ausgaben.anteile({ betrag_cent: c, fuer: form.fuer }), werte = Object.keys(an).map(function (k) { return an[k]; });
      pre = form.fuer.length === 1 ? (form.fuer[0] === form.wer ? "Nur für dich selbst – ändert nichts am Stand." : form.fuer[0] + " schuldet " + form.wer + " " + Ausgaben.euro(c) + ".")
        : "Je " + Ausgaben.euro(Math.min.apply(null, werte)) + (Math.max.apply(null, werte) !== Math.min.apply(null, werte) ? " (± 1 Cent)" : "") + " pro Person.";
    }
    $("anPre").textContent = pre;
  }
  function neu(vorgabe) {
    vorgabe = vorgabe || {};
    var g = vorgabe.gruppe || Einkauf.gruppe();
    form = { wer: vorgabe.wer || Einkauf.ich() || MITGLIEDER.wg[0], fuer: (vorgabe.fuer || MITGLIEDER[g]).slice(), gruppe: g };
    $("anBetrag").value = ""; $("anWas").value = vorgabe.was || "";
    onGespeichert = vorgabe.fertig || null;
    drawForm(); neuSh.className = "sheet open";
    setTimeout(function () { $("anBetrag").focus(); }, 60);
  }
  neuSh.addEventListener("click", function (e) {
    if (e.target === neuSh) return zu();
    var b;
    if ((b = attr(e.target, "data-wer", neuSh))) form.wer = b.getAttribute("data-wer");
    else if ((b = attr(e.target, "data-gr", neuSh))) { form.gruppe = b.getAttribute("data-gr"); form.fuer = MITGLIEDER[form.gruppe].slice(); }
    else if ((b = attr(e.target, "data-fuer", neuSh))) {
      var p = b.getAttribute("data-fuer"), i = form.fuer.indexOf(p);
      if (i === -1) form.fuer.push(p); else if (form.fuer.length > 1) form.fuer.splice(i, 1);
    } else return;
    drawForm();
  });
  $("anBetrag").addEventListener("input", drawForm);
  function zu() { neuSh.className = "sheet"; if (document.activeElement) document.activeElement.blur(); }
  $("anAbbr").addEventListener("click", zu);
  $("anOk").addEventListener("click", function () {
    var c = Ausgaben.cent($("anBetrag").value);
    if (!c) { toast("Bitte einen Betrag eingeben, z. B. 23,40"); $("anBetrag").focus(); return; }
    if (!form.fuer.length) { toast("Für wen war's?"); return; }
    // Gruppe passend zu den Personen merken (sonst WG)
    var g = "wg"; for (var k in MITGLIEDER) if (MITGLIEDER[k].slice().sort().join() === form.fuer.slice().sort().join()) g = k;
    Ausgaben.neu({ wer: form.wer, betrag_cent: c, was: $("anWas").value.trim() || "Einkauf", fuer: form.fuer, gruppe: g });
    toast(Ausgaben.euro(c) + " eingetragen");
    zu(); if (onGespeichert) onGespeichert();
  });

  /* ---------- Ausgleich & Löschen ---------- */
  $("ausBody").addEventListener("click", function (e) {
    var b = attr(e.target, "data-erl", this);
    if (b) {
      var z = Ausgaben.ausgleich(Ausgaben.salden(liste))[+b.getAttribute("data-erl")]; if (!z) return;
      if (!confirm(z.von + " hat " + z.an + " " + Ausgaben.euro(z.cent) + " gegeben?")) return;
      Ausgaben.neu({ art: "ausgleich", wer: z.von, fuer: [z.an], betrag_cent: z.cent, was: "Ausgleich" });
      toast("Ausgleich eingetragen ✓"); return;
    }
    var row = attr(e.target, "data-aid", this); if (!row) return;
    var a = liste.filter(function (x) { return x.id === row.getAttribute("data-aid"); })[0]; if (!a) return;
    var txt = a.art === "ausgleich" ? a.wer + " → " + a.fuer[0] : (a.was || "Ausgabe");
    if (confirm("„" + txt + "“ über " + Ausgaben.euro(a.betrag_cent) + " löschen?")) { Ausgaben.loeschen(a.id); toast("Gelöscht"); }
  });

  function auf() { ov.className = "kat-ov open"; document.body.style.overflow = "hidden"; Ausgaben.laden(); render(); $("ausBody").scrollTop = 0; }
  function schliessen() { ov.className = "kat-ov"; document.body.style.overflow = ""; }
  $("ausZu").addEventListener("click", schliessen);

  Ausgaben.subscribe(function (l, st) { liste = l; status = st || {}; render(); });
  return { auf: auf, neu: neu, meinSaldo: function () { return Ausgaben.salden(liste)[Einkauf.ich()] || 0; } };
})();
