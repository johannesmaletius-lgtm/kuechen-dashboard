/* Private Einstellungen (Namen, Haltestellen, weitere Wetter-Orte).
   Stehen absichtlich NICHT im Code, weil das Repository öffentlich ist.
   Einmal pro Gerät den privaten Einrichtungslink öffnen (…/#privat=…):
   die Werte landen im localStorage dieses Geräts, der Link verschwindet aus der Adresszeile.
   Ohne Einrichtung gelten neutrale Platzhalter. */
var PRIVAT = (function () {
  var KEY = "privat.v1";
  var STANDARD = {
    personen: ["Person 1", "Person 2", "Person 3", "Person 4"],
    paare: [],
    haltestellen: [],
    orte: []
  };
  try {
    var m = /[#&]privat=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (m) {
      var b64 = m[1].replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      var json = decodeURIComponent(Array.prototype.map.call(atob(b64), function (c) {
        return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(""));
      JSON.parse(json);
      localStorage.setItem(KEY, json);
      if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    }
  } catch (e) {}
  var p = {};
  try { p = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  Object.keys(STANDARD).forEach(function (k) { if (!Array.isArray(p[k])) p[k] = STANDARD[k]; });
  return p;
})();
