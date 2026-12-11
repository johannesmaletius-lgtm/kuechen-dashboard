/* Spotify-Steuerung über die offizielle Web-API (Anmeldung per PKCE, kein Server nötig).
   Voraussetzung: eine kostenlose "App" im Spotify-Developer-Dashboard; deren Client-ID kommt in config.js.
   Steuern (Play/Pause/Weiter/Lautstärke/Gerät) geht nur mit Spotify Premium. Anzeigen geht immer. */
var Spotify = (function () {
  var CID = (window.EINKAUF_CONFIG || {}).spotifyClientId || "";
  var KEY = "spotify.tok", VER = "spotify.ver";
  var SCOPES = "user-read-playback-state user-modify-playback-state user-read-currently-playing";
  function redirect() { return location.origin + location.pathname; }
  function tok() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
  function saveTok(t) {
    var old = tok() || {};
    localStorage.setItem(KEY, JSON.stringify({ a: t.access_token, r: t.refresh_token || old.r, exp: Date.now() + (t.expires_in - 60) * 1000 }));
  }
  function b64url(buf) { var s = "", b = new Uint8Array(buf); for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function rnd(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return b64url(a).slice(0, n); }
  function form(o) { return Object.keys(o).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(o[k]); }).join("&"); }
  function tokenReq(body) {
    return fetch("https://accounts.spotify.com/api/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form(body) })
      .then(function (r) { if (!r.ok) throw new Error("token " + r.status); return r.json(); }).then(saveTok);
  }

  /* Rückkehr von der Spotify-Anmeldung (?code=...) */
  var ready = Promise.resolve();
  (function () {
    var m = /[?&]code=([^&]+)/.exec(location.search), ver = localStorage.getItem(VER);
    if (m && ver && CID) {
      if (history.replaceState) history.replaceState(null, "", location.pathname);
      ready = tokenReq({ grant_type: "authorization_code", code: decodeURIComponent(m[1]), redirect_uri: redirect(), client_id: CID, code_verifier: ver })
        .then(function () { localStorage.removeItem(VER); }).catch(function () {});
    }
  })();

  function access() {
    var t = tok(); if (!t) return Promise.reject(new Error("login"));
    if (Date.now() < t.exp) return Promise.resolve(t.a);
    return tokenReq({ grant_type: "refresh_token", refresh_token: t.r, client_id: CID }).then(function () { return tok().a; });
  }
  function api(method, path, body) {
    return access().then(function (a) {
      return fetch("https://api.spotify.com/v1" + path, { method: method, headers: { "Authorization": "Bearer " + a, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    }).then(function (r) {
      if (r.status === 401) { localStorage.removeItem(KEY); throw new Error("login"); }
      if (r.status === 204 || r.status === 202) return null;
      if (!r.ok) return r.json().then(function (j) { var e = new Error((j.error && j.error.reason) || ("HTTP " + r.status)); e.status = r.status; throw e; }, function () { throw new Error("HTTP " + r.status); });
      return r.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }

  return {
    konfiguriert: function () { return !!CID; },
    angemeldet: function () { return !!tok(); },
    ready: function () { return ready; },
    login: function () {
      var ver = rnd(64); localStorage.setItem(VER, ver);
      crypto.subtle.digest("SHA-256", new TextEncoder().encode(ver)).then(function (h) {
        location.href = "https://accounts.spotify.com/authorize?" + form({ response_type: "code", client_id: CID, scope: SCOPES, redirect_uri: redirect(),
          code_challenge_method: "S256", code_challenge: b64url(h) });
      });
    },
    logout: function () { localStorage.removeItem(KEY); },
    state: function () { return api("GET", "/me/player?additional_types=episode"); },
    devices: function () { return api("GET", "/me/player/devices").then(function (d) { return (d && d.devices) || []; }); },
    play: function () { return api("PUT", "/me/player/play"); },
    pause: function () { return api("PUT", "/me/player/pause"); },
    next: function () { return api("POST", "/me/player/next"); },
    prev: function () { return api("POST", "/me/player/previous"); },
    volume: function (v) { return api("PUT", "/me/player/volume?volume_percent=" + Math.max(0, Math.min(100, Math.round(v)))); },
    transfer: function (id) { return api("PUT", "/me/player", { device_ids: [id], play: true }); }
  };
})();
