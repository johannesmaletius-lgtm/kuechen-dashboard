/* Offline-Fähigkeit der Einkaufs-App: Dateien kommen frisch aus dem Netz,
   bei schlechtem Empfang (> 2,5 s) oder ohne Netz aus dem Zwischenspeicher.
   Die Liste selbst (Supabase) geht nicht über diesen Speicher. */
var CACHE = "einkauf-v12";
var DATEIEN = ["./", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./scanner.js", "./emoji3d.js",
  "../config.js", "../shared/privat.js", "../shared/katalog.js", "../shared/einkauf.js", "../shared/lernen.js", "../shared/rezepte.js", "../shared/gruppen.js"];

/* 3D-Emojis (Liste in emoji3d.js) gleich mit speichern, damit sie auch im Funkloch da sind */
importScripts("./emoji3d.js");
Object.keys(EMOJI3D).forEach(function (k) { var f = "./emoji/" + EMOJI3D[k] + ".webp"; if (DATEIEN.indexOf(f) === -1) DATEIEN.push(f); });

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(DATEIEN); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  var ausNetz = fetch(req).then(function (res) {
    if (res && res.ok) { var kopie = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, kopie); }); }
    return res;
  });
  var ausSpeicher = caches.match(req, { ignoreSearch: true });
  e.respondWith(new Promise(function (resolve) {
    var fertig = false;
    function nimm(r) { if (!fertig && r) { fertig = true; resolve(r); } }
    ausNetz.then(nimm, function () { ausSpeicher.then(function (r) { nimm(r || Response.error()); }); });
    setTimeout(function () { ausSpeicher.then(nimm); }, 2500);
  }));
});
