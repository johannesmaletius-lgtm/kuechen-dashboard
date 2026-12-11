/* Gradzeichen-Männchen: Das "°" ist der Kopf, darunter die passende Kleidung.
   Blick auf die nächsten ~12 Stunden (Idee: WeatherDrobe).
   Kleidung.ausOpenMeteo(om) -> { outfit: "winter"|"pulli"|"sommer"|"heiss", schirm, wetterJetzt: "regen"|"schnee"|null }
   Kleidung.svg(outfit, schirm) -> SVG-Text */
var Kleidung = (function () {
  var INK = "#fbf7f0", AMBER = "#ffc36b", AMBER2 = "#e9a23b", CORAL = "#ff8a6b", LILA = "#c4a8ff", MINT = "#8fe3b0",
      STROH = "#f0d590", SCHIRM = "#7fb2ff", SCHIRM2 = "#5b8fe6", SHADE = "rgba(28,24,48,.28)";

  function plan(h, d) {
    var tMin = Infinity, tMax = -Infinity, pMax = 0, mm = 0, snow = false;
    h.forEach(function (x) {
      tMin = Math.min(tMin, x.t); tMax = Math.max(tMax, x.t);
      pMax = Math.max(pMax, x.p || 0); mm += x.mm || 0;
      if ((x.code >= 71 && x.code <= 77) || x.code === 85 || x.code === 86) snow = true;
    });
    var outfit = tMin < 8 ? "winter" : tMax < 20 ? "pulli" : tMax < 28 ? "sommer" : "heiss";
    return { outfit: outfit, schirm: !snow && (pMax >= 50 || mm >= 1) };
  }

  function wetterJetzt(code) {
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "schnee";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return "regen";
    return null;
  }

  function svg(outfit, schirm) {
    var s = '<svg viewBox="-6 -34 92 144" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">';
    var armR = schirm ? 'M41 34 L49 44 L52 40' : 'M41 34 L46 60';

    // Schirm (hinter allem)
    if (schirm) s += '<path d="M52 42 L52 -16" stroke="' + INK + '" stroke-width="2.4" fill="none"/>' +
      '<path d="M52 44 q0 6 -5 6" stroke="' + INK + '" stroke-width="2.4" fill="none"/>' +
      '<path d="M20 -14 Q52 -50 84 -14 Q76 -21 68 -14 Q60 -21 52 -14 Q44 -21 36 -14 Q28 -21 20 -14Z" fill="' + SCHIRM + '"/>' +
      '<path d="M52 -32 Q43 -24 36 -14 M52 -32 Q61 -24 68 -14" stroke="' + SCHIRM2 + '" stroke-width="1.6" fill="none"/>' +
      '<circle cx="52" cy="-33" r="1.8" fill="' + INK + '"/>';

    // Beine
    if (outfit === "heiss") s += '<path d="M24 74 L23 98 M36 74 L37 98" stroke="' + INK + '" stroke-width="3.2" fill="none"/>' +
      '<path d="M18.5 61 H41.5 L43 76 H32.5 L30 71 L27.5 76 H17Z" fill="' + CORAL + '"/><path d="M19 65 H41" stroke="#fff" stroke-width="1.5" opacity=".7"/>';
    else s += '<path d="M24 64 L23 98 M36 64 L37 98" stroke="' + INK + '" stroke-width="4.4" fill="none"/>';

    // Oberkörper + Arme
    if (outfit === "winter") {
      s += '<path d="M19 33 L13 61 M' + (schirm ? '41 33 L49 44 L52 41' : '41 33 L47 61') + '" stroke="' + INK + '" stroke-width="7.5" fill="none"/>' +
        '<path d="M19 30 Q30 26 41 30 L45 67 Q30 71 15 67Z" fill="' + INK + '"/>' +
        '<path d="M17.4 42 Q30 45 42.6 42 M16.2 54 Q30 57 43.8 54 M30 30 V69" stroke="' + SHADE + '" stroke-width="1.6" fill="none"/>' +
        '<path d="M19.5 27.5 Q30 32.5 40.5 27.5 L40.5 32 Q30 37.5 19.5 32Z" fill="' + CORAL + '"/>' +
        '<path d="M33 32 L35.5 47 L40 46 L37 31.5Z" fill="' + CORAL + '"/>';
    } else if (outfit === "pulli") {
      s += '<path d="M19 33 L14 60 M' + (schirm ? '41 33 L49 44 L52 41' : '41 33 L46 60') + '" stroke="' + LILA + '" stroke-width="6" fill="none"/>' +
        '<path d="M19 30 Q30 27 41 30 L43 64 Q30 66.5 17 64Z" fill="' + LILA + '"/>' +
        '<path d="M17.3 60 Q30 62.5 42.7 60 M24 30.2 Q30 33.5 36 30.2" stroke="' + SHADE + '" stroke-width="1.6" fill="none"/>';
    } else {
      var col = outfit === "heiss" ? INK : MINT;
      s += '<path d="M15 42 L14 60 M' + (schirm ? '45 42 L49 44 L52 41' : '45 42 L46 60') + '" stroke="' + INK + '" stroke-width="3.2" fill="none"/>' +
        '<path d="M19 30 Q30 27 41 30 L47.5 39.5 L42 43.5 L41.5 63 Q30 65 18.5 63 L18 43.5 L12.5 39.5Z" fill="' + col + '"/>' +
        '<path d="M24.5 30 Q30 33.5 35.5 30" stroke="' + SHADE + '" stroke-width="1.5" fill="none"/>';
    }

    // Kopf = das Gradzeichen
    s += '<circle cx="30" cy="14" r="11" stroke="' + INK + '" stroke-width="3.6" fill="none"/>';
    if (outfit === "heiss") s += '<rect x="22.5" y="11.5" width="6.5" height="4.2" rx="1.6" fill="' + INK + '"/><rect x="31" y="11.5" width="6.5" height="4.2" rx="1.6" fill="' + INK + '"/>';

    // Kopfbedeckung
    if (outfit === "winter") s += '<path d="M17.5 12 Q17.5 -4 30 -4 Q42.5 -4 42.5 12Z" fill="' + AMBER + '"/>' +
      '<rect x="16.5" y="8" width="27" height="6.5" rx="3.2" fill="' + AMBER2 + '"/><circle cx="30" cy="-6" r="4" fill="' + INK + '"/>';
    else if (outfit === "pulli" || outfit === "sommer") s += '<path d="M18.5 10 Q19 -2 30 -2 Q41 -2 41.5 10Z" fill="' + AMBER + '"/>' +
      '<path d="M38.5 9.2 Q49 8.6 53 11.6 Q46 13.6 38.5 11.6Z" fill="' + AMBER2 + '"/><circle cx="30" cy="-2.2" r="1.6" fill="' + AMBER2 + '"/>';
    else s += '<path d="M20.5 7.5 Q21.5 -6 30 -6 Q38.5 -6 39.5 7.5Z" fill="' + STROH + '"/>' +
      '<ellipse cx="30" cy="7.8" rx="19" ry="3.8" fill="' + STROH + '"/><rect x="21" y="3.2" width="18" height="3.4" fill="' + CORAL + '"/>';

    return s + '</svg>';
  }

  return {
    ausOpenMeteo: function (om, stunden) {
      var h = om.hourly, now = Date.now() - 3600000, rows = [];
      for (var i = 0; i < h.time.length && rows.length < (stunden || 12); i++) {
        if (new Date(h.time[i]).getTime() < now) continue;
        rows.push({ t: h.apparent_temperature[i], p: h.precipitation_probability[i], mm: h.precipitation[i], code: h.weather_code[i] });
      }
      var r = plan(rows);
      r.wetterJetzt = wetterJetzt(om.current.weather_code);
      return r;
    },
    svg: svg, _plan: plan
  };
})();
