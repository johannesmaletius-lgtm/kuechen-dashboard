/* Gemeinsame Einkaufsliste: Speicher + Synchronisierung.
   - Mit Supabase-Zugang (config.js) UND Listen-Code (Einladungslink ?liste=...) wird synchronisiert.
   - Sonst läuft alles lokal auf diesem Gerät.
   - Jede Änderung wirkt sofort auf dem Bildschirm und landet in einer Warteschlange.
     Ohne Netz (Funkloch im Supermarkt) wartet sie dort und wird später nachgeschickt.
   Drei Listen (gruppe): wg, nm (Paar 1), ja (Paar 2). Namen kommen aus shared/privat.js (nicht im Code).
   Artikel: { id, name, spec, status: "needed"|"recent", vielleicht, gruppe, updated_at, von, anzahl } */
function paarName(i) { return (PRIVAT.paare[i] || []).join(" & ") || "Paar " + (i + 1); }
function paarKurz(i) { return (PRIVAT.paare[i] || []).map(function (n) { return String(n).charAt(0); }).join(" & ") || "P" + (i + 1); }
var GRUPPEN = [
  { id: "wg", name: "WG", kurz: "WG" },
  { id: "nm", name: paarName(0), kurz: paarKurz(0) },
  { id: "ja", name: paarName(1), kurz: paarKurz(1) }
];
var PERSONEN = PRIVAT.personen;

var Einkauf = (function () {
  var cfg = window.EINKAUF_CONFIG || {};
  var LOCAL_KEY = "einkauf.local.v1", CODE_KEY = "einkauf.code", GRUPPE_KEY = "einkauf.gruppe", ICH_KEY = "einkauf.ich",
      CACHE_KEY = "einkauf.cache.v1", OUT_KEY = "einkauf.outbox.v1", LOG_KEY = "einkauf.log.v1", VERLAUF_KEY = "einkauf.verlauf.v1";

  (function grabCode() {
    var m = /[?&]liste=([A-Za-z0-9_-]{16,})/.exec(location.search);
    if (m) {
      try {
        if (localStorage.getItem(CODE_KEY) !== m[1]) { localStorage.removeItem(OUT_KEY); localStorage.removeItem(CACHE_KEY); }
        localStorage.setItem(CODE_KEY, m[1]);
      } catch (e) {}
      if (history.replaceState) history.replaceState(null, "", location.pathname);
    }
  })();
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ""; localStorage.setItem(k, v); } catch (e) { return ""; } }
  function jget(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? def : v; } catch (e) { return def; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function code() { return ls(CODE_KEY); }
  function online() { return !!(cfg.url && cfg.key && code()); }
  function gruppe() { var g = ls(GRUPPE_KEY); return g === "nm" || g === "ja" ? g : "wg"; }
  function now() { return new Date().toISOString(); }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function low(s) { return String(s || "").trim().toLowerCase(); }

  /* ---------- Supabase ---------- */
  function rpc(fn, args) {
    return fetch(cfg.url.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
      method: "POST", headers: { "apikey": cfg.key, "Content-Type": "application/json" }, body: JSON.stringify(args)
    }).then(function (r) {
      if (!r.ok) { var e = new Error("HTTP " + r.status); e.status = r.status; throw e; }
      return r.status === 204 ? null : r.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }

  /* ---------- Änderungen (gleiche Regeln wie auf dem Server) ---------- */
  function finde(list, op) {
    var i;
    if (op.id) for (i = 0; i < list.length; i++) if (list[i].id === op.id) return list[i];
    if (op.name) for (i = 0; i < list.length; i++) if ((list[i].gruppe || "wg") === op.gruppe && low(list[i].name) === low(op.name)) return list[i];
    return null;
  }
  function anwenden(list, op) {
    var f = finde(list, op);
    if (op.t === "add") {
      if (f) {
        f.vielleicht = (f.status === "needed" && !f.vielleicht) ? false : !!op.vielleicht;
        if (f.status !== "needed") f.von = op.von || "";
        f.status = "needed"; f.spec = op.spec || f.spec || ""; f.updated_at = op.ts;
      } else {
        list.push({ id: op.tid, name: op.name, spec: op.spec || "", status: "needed", vielleicht: !!op.vielleicht,
          gruppe: op.gruppe, updated_at: op.ts, von: op.von || "", anzahl: 0 });
      }
    } else if (!f) {
      return list;
    } else if (op.t === "status") {
      if (f.status === "needed" && op.status === "recent") f.anzahl = (f.anzahl || 0) + 1;
      f.status = op.status; f.vielleicht = false; f.updated_at = op.ts;
    } else if (op.t === "spec") {
      f.spec = op.spec || ""; f.updated_at = op.ts;
    } else if (op.t === "remove") {
      list.splice(list.indexOf(f), 1);
    }
    return list;
  }
  function kopie(list) { return (list || []).map(function (i) { var o = {}; for (var k in i) o[k] = i[k]; o.gruppe = o.gruppe || "wg"; return o; }); }

  /* ---------- Zustand ---------- */
  var server = online() ? (jget(CACHE_KEY, null) || {}) : {};
  server = server.code === code() ? server.items || [] : [];
  var outbox = online() ? jget(OUT_KEY, []) : [];
  var all = [], listeners = [], timer = null, lastError = null, netzweg = false;

  function berechnen() {
    if (!online()) { all = kopie(jget(LOCAL_KEY, [])); return; }
    var l = kopie(server);
    outbox.forEach(function (op) { anwenden(l, op); });
    all = l;
  }
  function view() { var g = gruppe(); return all.filter(function (i) { return (i.gruppe || "wg") === g; }); }
  function emit() {
    berechnen();
    var st = { online: online(), error: lastError, offline: netzweg, pending: outbox.length, gruppe: gruppe(), alle: all };
    listeners.forEach(function (fn) { try { fn(view(), st); } catch (e) { if (window.console) console.error(e); } });
  }

  /* ---------- Senden ---------- */
  var erledigt = 0, sendet = null, retryT = null;
  function serverOp(op) {
    var a = { p_code: code() };
    if (op.t === "add") {
      a.p_name = op.name; a.p_spec = op.spec || ""; a.p_vielleicht = !!op.vielleicht; a.p_gruppe = op.gruppe; a.p_von = op.von || "";
      return rpc("einkauf_hinzu", a);
    }
    var f = op.id && op.id.charAt(0) !== "t" ? { id: op.id } : finde(server, { name: op.name, gruppe: op.gruppe });
    if (!f) return Promise.resolve();       // Artikel gibt es auf dem Server nicht (mehr)
    a.p_id = f.id;
    if (op.t === "status") { a.p_status = op.status; a.p_von = op.von || ""; return rpc("einkauf_status", a); }
    if (op.t === "spec") { a.p_spec = op.spec || ""; return rpc("einkauf_spec", a); }
    return rpc("einkauf_loeschen", a);
  }
  function holen() { return rpc("einkauf_liste", { p_code: code() }).then(function (items) { server = items || []; jset(CACHE_KEY, { code: code(), items: server }); }); }
  function senden() {
    if (!online()) return Promise.resolve();
    if (sendet) return sendet;
    function weiter() {
      if (!outbox.length) return Promise.resolve();
      var op = outbox[0];
      var vorher = op.t !== "add" && op.id && op.id.charAt(0) === "t" ? holen() : Promise.resolve();  // neue Artikel brauchen die Server-ID
      return vorher.then(function () { return serverOp(op); }).then(function () {
        outbox.shift(); jset(OUT_KEY, outbox); erledigt++; return weiter();
      }, function (e) {
        if (e && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) {  // kaputte Änderung: verwerfen
          outbox.shift(); jset(OUT_KEY, outbox); erledigt++; return weiter();
        }
        throw e;
      });
    }
    sendet = weiter().then(function () { sendet = null; return refresh(); }, function (e) {
      sendet = null; lastError = e; netzweg = true; emit();
      clearTimeout(retryT); retryT = setTimeout(senden, 8000);
    });
    return sendet;
  }
  function refresh() {
    if (!online()) { lastError = null; emit(); return Promise.resolve(); }
    if (outbox.length && !sendet) return senden();
    var stand = erledigt;
    return holen().then(function () {
      if (stand !== erledigt) return refresh();   // während des Ladens wurde etwas gesendet: nochmal holen
      lastError = null; netzweg = false; emit();
    }, function (e) { lastError = e; netzweg = true; emit(); });
  }

  function aendern(ops) {
    var ts = now();
    ops.forEach(function (op) { op.ts = ts; if (op.t === "status") op.von = ls(ICH_KEY); if (op.t === "add") { op.tid = uid(online() ? "t" : "l"); op.gruppe = op.gruppe || gruppe(); op.von = op.von === undefined ? ls(ICH_KEY) : op.von; } });
    if (online()) {
      ops.forEach(function (op) { if (op.t !== "add") { var f = finde(all, { id: op.id }); if (f) { op.name = f.name; op.gruppe = f.gruppe || "wg"; } } });
      outbox = outbox.concat(ops); jset(OUT_KEY, outbox);
      emit();
      return senden();
    }
    var l = jget(LOCAL_KEY, []), log = jget(LOG_KEY, []);
    ops.forEach(function (op) {
      var f = op.t === "status" ? finde(l, op) : null;
      if (f && f.status === "needed" && !f.vielleicht && op.status === "recent") log.push({ name: f.name, gruppe: f.gruppe || "wg", von: op.von || "", at: op.ts });
      anwenden(l, op);
    });
    jset(LOCAL_KEY, l); jset(LOG_KEY, log.slice(-3000)); emit();
    return Promise.resolve();
  }
  function byId(id) { for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return null; }

  berechnen();
  return {
    online: online, code: code, gruppe: gruppe, refresh: refresh,
    setGruppe: function (g) { ls(GRUPPE_KEY, g); emit(); },
    ich: function (n) { if (n === undefined) return ls(ICH_KEY); ls(ICH_KEY, n); },
    pending: function () { return outbox.length; },
    subscribe: function (fn, intervalMs) {
      listeners.push(fn);
      if (all.length || !online()) fn(view(), { online: online(), error: null, offline: false, pending: outbox.length, gruppe: gruppe(), alle: all });
      refresh();
      if (!timer) {
        timer = setInterval(function () { if (!document.hidden) refresh(); }, intervalMs || (online() ? 4000 : 15000));
        document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
        window.addEventListener("online", function () { refresh(); });
        window.addEventListener("pageshow", function () { refresh(); });
        window.addEventListener("storage", function (e) { if (e.key === LOCAL_KEY) emit(); });
      }
    },
    /* gruppeX optional: in eine andere Liste hinzufügen */
    add: function (name, spec, vielleicht, gruppeX) {
      name = String(name || "").trim(); if (!name) return Promise.resolve();
      return aendern([{ t: "add", name: name, spec: spec || "", vielleicht: !!vielleicht, gruppe: gruppeX }]);
    },
    addMany: function (list) {
      return aendern(list.filter(function (x) { return String(x.name || "").trim(); }).map(function (x) {
        return { t: "add", name: String(x.name).trim(), spec: x.spec || "", vielleicht: !!x.vielleicht };
      }));
    },
    bought: function (id) { return aendern([{ t: "status", id: id, status: "recent" }]); },
    sure: function (id) { return aendern([{ t: "status", id: id, status: "needed" }]); },
    need: function (id) { return aendern([{ t: "status", id: id, status: "needed" }]); },
    setSpec: function (id, spec) { return aendern([{ t: "spec", id: id, spec: spec }]); },
    remove: function (id) { return aendern([{ t: "remove", id: id }]); },
    /* Umbenennen oder in eine andere Liste schieben = neu anlegen + alten löschen */
    verschieben: function (id, neuerName, neueGruppe) {
      var it = byId(id); if (!it) return Promise.resolve();
      var n = String(neuerName || it.name).trim(), g = neueGruppe || it.gruppe || "wg";
      if (!n || (low(n) === low(it.name) && g === (it.gruppe || "wg"))) return Promise.resolve();
      return aendern([
        { t: "add", name: n, spec: it.spec || "", vielleicht: !!it.vielleicht, gruppe: g, von: it.von || "" },
        { t: "remove", id: id }
      ]);
    },
    byId: byId,
    /* Kauf-Protokoll der letzten Monate (für Lernen.js); höchstens alle 10 Minuten neu vom Server */
    verlauf: function (frisch) {
      if (!online()) return Promise.resolve(jget(LOG_KEY, []));
      var c = jget(VERLAUF_KEY, null);
      if (c && c.code === code() && !frisch && Date.now() - c.t < 600000) return Promise.resolve(c.log);
      return rpc("einkauf_verlauf", { p_code: code() }).then(function (log) {
        log = log || []; jset(VERLAUF_KEY, { code: code(), t: Date.now(), log: log }); return log;
      }, function () { return c && c.code === code() ? c.log : []; });
    },
    inviteLink: function (base) { return online() ? (base || location.href.split("?")[0]) + "?liste=" + code() : ""; },

    /* ---------- Nachfragen an die Küche ---------- */
    frage: function (ids) {
      if (!online()) return Promise.reject(new Error("offline"));
      var namen = ids.map(function (id) { var it = byId(id); return it ? { id: id, name: it.name, gruppe: it.gruppe || "wg" } : null; }).filter(Boolean);
      return senden().then(function () {
        var echte = namen.map(function (x) { if (x.id.charAt(0) !== "t") return x.id; var f = finde(server, x); return f ? f.id : null; }).filter(Boolean);
        if (!echte.length) throw new Error("leer");
        return rpc("einkauf_frage", { p_code: code(), p_von: ls(ICH_KEY) || "Jemand", p_gruppe: gruppe(), p_ids: echte });
      });
    },
    fragenOffen: function () { return online() ? rpc("einkauf_fragen_offen", { p_code: code() }) : Promise.resolve([]); },
    frageErledigt: function (id) { return online() ? rpc("einkauf_frage_erledigt", { p_code: code(), p_id: id }) : Promise.resolve(); }
  };
})();
