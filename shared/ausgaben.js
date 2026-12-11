/* Ausgaben teilen (Idee wie in KitchenOwl/Splitwise).
   Eine Ausgabe: { id, gruppe, art: "ausgabe"|"ausgleich", wer (hat bezahlt), betrag_cent, was, fuer: [Namen], von, created_at }
   - "ausgabe": wird gleichmäßig auf alle in fuer verteilt.
   - "ausgleich": wer hat fuer[0] Geld zurückgegeben.
   Ohne Netz landen neue Einträge in einer Warteschlange und werden später gesendet (gleiche ID = kein Doppel). */
var MITGLIEDER = { wg: ["Person 1", "Person 2", "Person 3", "Person 4"], nm: ["Person 3", "Person 4"], ja: ["Person 1", "Person 2"] };

var Ausgaben = (function () {
  var cfg = window.EINKAUF_CONFIG || {};
  var CACHE = "einkauf.ausgaben.v1", OUT = "einkauf.ausgaben.out.v1", LOKAL = "einkauf.ausgaben.lokal.v1";
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function online() { return Einkauf.online(); }
  function rpc(fn, args) {
    return fetch(cfg.url.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
      method: "POST", headers: { "apikey": cfg.key, "Content-Type": "application/json" }, body: JSON.stringify(args)
    }).then(function (r) {
      if (!r.ok) { var e = new Error("HTTP " + r.status); e.status = r.status; throw e; }
      return r.status === 204 ? null : r.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }
  function uuid() {
    var h = "0123456789abcdef", s = "";
    for (var i = 0; i < 36; i++) {
      if (i === 8 || i === 13 || i === 18 || i === 23) s += "-";
      else if (i === 14) s += "4";
      else if (i === 19) s += h.charAt(8 + Math.floor(Math.random() * 4));
      else s += h.charAt(Math.floor(Math.random() * 16));
    }
    return s;
  }

  var server = (function () { var c = jget(CACHE, null); return c && c.code === Einkauf.code() ? c.list : []; })();
  var out = jget(OUT, []), fehler = null, listeners = [];

  function alle() {
    if (!online()) return jget(LOKAL, []);
    var weg = {}, l = server.slice();
    out.forEach(function (o) { if (o.t === "weg") weg[o.id] = 1; });
    out.forEach(function (o) { if (o.t === "neu" && !l.some(function (x) { return x.id === o.a.id; })) l.unshift(o.a); });
    return l.filter(function (x) { return !weg[x.id]; }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; });
  }
  function emit() { var l = alle(); listeners.forEach(function (fn) { fn(l, { fehler: fehler, wartet: out.length }); }); }

  var sendet = null;
  function senden() {
    if (!online() || sendet) return sendet || Promise.resolve();
    function weiter() {
      if (!out.length) return Promise.resolve();
      var o = out[0], a = o.a, p;
      if (o.t === "neu") p = rpc("einkauf_ausgabe_neu", { p_code: Einkauf.code(), p_id: a.id, p_wer: a.wer, p_betrag_cent: a.betrag_cent, p_was: a.was,
        p_fuer: a.fuer, p_gruppe: a.gruppe, p_art: a.art, p_von: a.von, p_zeit: a.created_at });
      else p = rpc("einkauf_ausgabe_loeschen", { p_code: Einkauf.code(), p_id: o.id });
      return p.then(function () { out.shift(); jset(OUT, out); return weiter(); }, function (e) {
        if (e && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) { out.shift(); jset(OUT, out); return weiter(); }
        throw e;
      });
    }
    sendet = weiter().then(function () { sendet = null; return laden(); }, function (e) { sendet = null; fehler = e; emit(); });
    return sendet;
  }
  function laden() {
    if (!online()) { emit(); return Promise.resolve(); }
    if (out.length && !sendet) return senden();
    return rpc("einkauf_ausgaben_liste", { p_code: Einkauf.code() }).then(function (l) {
      server = l || []; fehler = null; jset(CACHE, { code: Einkauf.code(), list: server }); emit();
    }, function (e) { fehler = e; emit(); });
  }

  /* ---------- Rechnen (alles in Cent, damit nichts verloren geht) ---------- */
  function anteile(a) {
    var fuer = a.fuer.slice().sort(), n = fuer.length, je = Math.floor(a.betrag_cent / n), rest = a.betrag_cent - je * n, o = {};
    fuer.forEach(function (p, i) { o[p] = je + (i < rest ? 1 : 0); });   // Rest-Cent fair reihum
    return o;
  }
  function salden(list) {
    var s = {};
    MITGLIEDER.wg.forEach(function (p) { s[p] = 0; });
    (list || []).forEach(function (a) {
      s[a.wer] = (s[a.wer] || 0) + a.betrag_cent;
      var an = anteile(a); for (var p in an) s[p] = (s[p] || 0) - an[p];
    });
    return s;   // + = bekommt Geld, − = schuldet
  }
  /* möglichst wenige Überweisungen: größter Schuldner zahlt an größten Gläubiger */
  function ausgleich(s) {
    var plus = [], minus = [], z = [];
    for (var p in s) { if (s[p] > 0) plus.push({ p: p, v: s[p] }); else if (s[p] < 0) minus.push({ p: p, v: -s[p] }); }
    while (plus.length && minus.length) {
      plus.sort(function (a, b) { return b.v - a.v; }); minus.sort(function (a, b) { return b.v - a.v; });
      var g = plus[0], sch = minus[0], v = Math.min(g.v, sch.v);
      z.push({ von: sch.p, an: g.p, cent: v });
      g.v -= v; sch.v -= v;
      if (!g.v) plus.shift(); if (!sch.v) minus.shift();
    }
    return z;
  }
  function euro(c, vorzeichen) {
    var neg = c < 0, a = Math.abs(c), s = Math.floor(a / 100) + "," + ("0" + a % 100).slice(-2);
    s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " €";
    return (neg ? "−" : vorzeichen && c > 0 ? "+" : "") + s;
  }
  /* "12,5" / "12.50" / "12" / "1.234,56" -> Cent, sonst null */
  function cent(text) {
    var t = String(text || "").replace(/[€\s]/g, "");
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, "");
    t = t.replace(",", ".");
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
    var c = Math.round(parseFloat(t) * 100);
    return c >= 1 && c <= 10000000 ? c : null;
  }

  return {
    salden: salden, ausgleich: ausgleich, anteile: anteile, euro: euro, cent: cent, alle: alle, laden: laden,
    wartet: function () { return out.length; },
    subscribe: function (fn) {
      listeners.push(fn); fn(alle(), { fehler: null, wartet: out.length }); laden();
      window.addEventListener("online", function () { senden(); });
    },
    neu: function (a) {
      a = { id: uuid(), gruppe: a.gruppe || "wg", art: a.art || "ausgabe", wer: a.wer, betrag_cent: a.betrag_cent, was: String(a.was || "").slice(0, 120),
            fuer: a.fuer, von: Einkauf.ich() || "", created_at: new Date().toISOString() };
      if (!online()) { var l = jget(LOKAL, []); l.unshift(a); jset(LOKAL, l); emit(); return Promise.resolve(a); }
      out.push({ t: "neu", a: a }); jset(OUT, out); emit();
      return senden().then(function () { return a; });
    },
    loeschen: function (id) {
      if (!online()) { jset(LOKAL, jget(LOKAL, []).filter(function (x) { return x.id !== id; })); emit(); return Promise.resolve(); }
      var vorher = out.length;
      out = out.filter(function (o) { return !(o.t === "neu" && o.a.id === id); });   // noch nicht gesendet: einfach verwerfen
      if (out.length === vorher) out.push({ t: "weg", id: id });
      jset(OUT, out); emit();
      return senden();
    }
  };
})();
