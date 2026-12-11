/* Gemeinsame Einkaufsliste: Speicher + Synchronisierung.
   - Mit Supabase-Zugang (config.js) UND Listen-Code (Einladungslink ?liste=...) wird synchronisiert.
   - Sonst läuft alles lokal auf diesem Gerät.
   Drei Listen (gruppe): wg, nm (Paar 1), ja (Paar 2).
   Artikel: { id, name, spec, status: "needed"|"recent", vielleicht, gruppe, updated_at } */
var GRUPPEN = [
  { id: "wg", name: "WG", kurz: "WG" },
  { id: "nm", name: "Paar 1", kurz: "N & M" },
  { id: "ja", name: "Paar 2", kurz: "J & A" }
];
var PERSONEN = ["Person 1", "Person 2", "Person 3", "Person 4"];

var Einkauf = (function () {
  var cfg = window.EINKAUF_CONFIG || {};
  var LOCAL_KEY = "einkauf.local.v1", CODE_KEY = "einkauf.code", GRUPPE_KEY = "einkauf.gruppe", ICH_KEY = "einkauf.ich";

  (function grabCode() {
    var m = /[?&]liste=([A-Za-z0-9_-]{16,})/.exec(location.search);
    if (m) {
      try { localStorage.setItem(CODE_KEY, m[1]); } catch (e) {}
      if (history.replaceState) history.replaceState(null, "", location.pathname);
    }
  })();
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ""; localStorage.setItem(k, v); } catch (e) { return ""; } }
  function code() { return ls(CODE_KEY); }
  function online() { return !!(cfg.url && cfg.key && code()); }
  function gruppe() { var g = ls(GRUPPE_KEY); return g === "nm" || g === "ja" ? g : "wg"; }

  /* ---------- Supabase ---------- */
  function rpc(fn, args) {
    return fetch(cfg.url.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
      method: "POST", headers: { "apikey": cfg.key, "Content-Type": "application/json" }, body: JSON.stringify(args)
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.status === 204 ? null : r.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }
  var remote = {
    list: function () { return rpc("einkauf_liste", { p_code: code() }); },
    add: function (name, spec, vielleicht) { return rpc("einkauf_hinzu", { p_code: code(), p_name: name, p_spec: spec || "", p_vielleicht: !!vielleicht, p_gruppe: gruppe() }); },
    setStatus: function (id, status) { return rpc("einkauf_status", { p_code: code(), p_id: id, p_status: status }); },
    setSpec: function (id, spec) { return rpc("einkauf_spec", { p_code: code(), p_id: id, p_spec: spec || "" }); },
    remove: function (id) { return rpc("einkauf_loeschen", { p_code: code(), p_id: id }); }
  };

  /* ---------- Lokal ---------- */
  function lget() { try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || []; } catch (e) { return []; } }
  function lset(a) { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(a)); } catch (e) {} }
  function uid() { return "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function now() { return new Date().toISOString(); }
  function upd(id, fn) { var a = lget(); a.forEach(function (it) { if (it.id === id) { fn(it); it.updated_at = now(); } }); lset(a); return Promise.resolve(); }
  var local = {
    list: function () { return Promise.resolve(lget().map(function (i) { i.gruppe = i.gruppe || "wg"; return i; })); },
    add: function (name, spec, vielleicht) {
      var a = lget(), n = name.trim(), g = gruppe(), f = null;
      a.forEach(function (it) { if ((it.gruppe || "wg") === g && it.name.toLowerCase() === n.toLowerCase()) f = it; });
      if (f) { f.vielleicht = (f.status === "needed" && !f.vielleicht) ? false : !!vielleicht; f.status = "needed"; f.spec = spec || f.spec || ""; f.updated_at = now(); }
      else a.push({ id: uid(), name: n, spec: spec || "", status: "needed", vielleicht: !!vielleicht, gruppe: g, updated_at: now() });
      lset(a); return Promise.resolve();
    },
    setStatus: function (id, status) { return upd(id, function (it) { it.status = status; it.vielleicht = false; }); },
    setSpec: function (id, spec) { return upd(id, function (it) { it.spec = spec || ""; }); },
    remove: function (id) { lset(lget().filter(function (it) { return it.id !== id; })); return Promise.resolve(); }
  };
  function store() { return online() ? remote : local; }

  /* ---------- Beobachten ---------- */
  var listeners = [], all = [], timer = null, lastError = null;
  function view() { var g = gruppe(); return all.filter(function (i) { return (i.gruppe || "wg") === g; }); }
  function emit() { listeners.forEach(function (fn) { fn(view(), { online: online(), error: lastError, gruppe: gruppe(), alle: all }); }); }
  function refresh() {
    return store().list().then(function (items) { all = items || []; lastError = null; emit(); }).catch(function (e) { lastError = e; emit(); });
  }
  function act(p) { return p.then(refresh, function (e) { lastError = e; emit(); return refresh(); }); }

  return {
    online: online, code: code, gruppe: gruppe, refresh: refresh,
    setGruppe: function (g) { ls(GRUPPE_KEY, g); emit(); },
    ich: function (n) { if (n === undefined) return ls(ICH_KEY); ls(ICH_KEY, n); },
    subscribe: function (fn, intervalMs) {
      listeners.push(fn); refresh();
      if (!timer) {
        timer = setInterval(function () { if (!document.hidden) refresh(); }, intervalMs || (online() ? 4000 : 15000));
        document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
        window.addEventListener("storage", function (e) { if (e.key === LOCAL_KEY) refresh(); });
      }
    },
    add: function (name, spec, vielleicht) { name = String(name || "").trim(); if (!name) return Promise.resolve(); return act(store().add(name, spec, vielleicht)); },
    addMany: function (list) {
      var s = store(), p = Promise.resolve();
      list.forEach(function (x) { p = p.then(function () { return s.add(x.name, x.spec, x.vielleicht); }); });
      return act(p);
    },
    bought: function (id) { return act(store().setStatus(id, "recent")); },
    sure: function (id) { return act(store().setStatus(id, "needed")); },
    need: function (id) { return act(store().setStatus(id, "needed")); },
    setSpec: function (id, spec) { return act(store().setSpec(id, spec)); },
    remove: function (id) { return act(store().remove(id)); },
    byId: function (id) { for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return null; },
    inviteLink: function (base) { return online() ? (base || location.href.split("?")[0]) + "?liste=" + code() : ""; },

    /* ---------- Nachfragen an die Küche ---------- */
    frage: function (ids) {
      if (!online()) return Promise.reject(new Error("offline"));
      return rpc("einkauf_frage", { p_code: code(), p_von: ls(ICH_KEY) || "Jemand", p_gruppe: gruppe(), p_ids: ids });
    },
    fragenOffen: function () { return online() ? rpc("einkauf_fragen_offen", { p_code: code() }) : Promise.resolve([]); },
    frageErledigt: function (id) { return online() ? rpc("einkauf_frage_erledigt", { p_code: code(), p_id: id }) : Promise.resolve(); }
  };
})();
