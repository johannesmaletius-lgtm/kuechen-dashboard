/* Wetter-Extras fürs Dashboard, alles aus offenen Quellen:
   - Unwetterwarnungen des DWD über Bright Sky (Open Source, api.brightsky.dev)
   - "Regen ab 17:45": Kurzfrist-Vorhersage in 15-Minuten-Schritten (Open-Meteo minutely_15, wie in Breezy Weather)
   - Pollen, UV und Luftqualität (Open-Meteo Air Quality, CAMS Europa)
   Nur ES5, läuft auf dem alten iPad. */
var WetterPlus = (function () {
  var css = '' +
    '.wwarn{display:none;align-items:center;gap:8px;margin-top:8px;font-size:17px;font-weight:600;line-height:1.3}' +
    '.wwarn.on{display:flex}.wwarn i{font-style:normal;width:10px;height:10px;border-radius:50%;flex:none}' +
    '.wwarn small{font-weight:400;color:var(--soft);font-size:15px}' +
    '.wside{margin-left:auto;align-self:center;display:flex;flex-direction:column;gap:8px;align-items:flex-end;max-width:46%}' +
    '@media (orientation:portrait),(max-width:700px){.wtop{flex-wrap:wrap}.wside{flex:1 1 100%;margin-left:0;flex-direction:row;flex-wrap:wrap;align-items:flex-start;max-width:none}}' +
    '.wpill{display:inline-flex;align-items:center;gap:8px;background:var(--glass);border-radius:999px;padding:8px 14px;font-size:16px;white-space:nowrap}' +
    '.wpill b{font-weight:600}.wpill small{color:var(--soft);font-size:14px}' +
    '.wpill.warn{white-space:normal;text-align:left;border-radius:16px;max-width:420px}' +
    '.wdot{width:10px;height:10px;border-radius:50%;flex:none;display:inline-block}';
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function hhmm(d) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  var TAGE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

  /* ---------- Regen in den nächsten 2 Stunden ---------- */
  // w = Open-Meteo-Antwort mit minutely_15=precipitation,snowfall
  function regen(w, jetzt) {
    var m = w && w.minutely_15; if (!m || !m.time || !m.precipitation) return null;
    jetzt = jetzt || new Date();
    var slots = [];
    for (var i = 0; i < m.time.length; i++) {
      var t = new Date(m.time[i]);
      if (t.getTime() + 15 * 60000 <= jetzt.getTime()) continue;   // schon vorbei
      slots.push({ t: t, p: m.precipitation[i] || 0, s: (m.snowfall && m.snowfall[i]) || 0 });
      if (slots.length >= 8) break;   // 2 Stunden
    }
    if (!slots.length) return null;
    function nass(x) { return x.p >= 0.1; }
    var schnee = slots.some(function (x) { return x.s > 0 && nass(x); }), wort = schnee ? "Schnee" : "Regen";
    var max = Math.max.apply(null, slots.map(function (x) { return x.p; }));
    var art = max >= 1.5 ? (schnee ? "Starker Schneefall" : "Kräftiger Regen") : max < 0.4 ? (schnee ? "Leichter Schneefall" : "Leichter Regen") : wort;
    if (nass(slots[0])) {
      for (var j = 1; j < slots.length - 1; j++) if (!nass(slots[j]) && !nass(slots[j + 1])) return { text: wort + " hört gegen " + hhmm(slots[j].t) + " auf", nass: true };
      return { text: art + " hält an", nass: true };
    }
    for (var k = 1; k < slots.length; k++) if (nass(slots[k])) {
      var min = Math.round((slots[k].t - jetzt) / 60000);
      return { text: min <= 10 ? art + " gleich" : art + " ab ca. " + hhmm(slots[k].t), nass: false, bald: min <= 45 };
    }
    return null;
  }

  /* ---------- Unwetterwarnungen (DWD über Bright Sky) ---------- */
  var FARBE = { minor: "#ffd84d", moderate: "#ff9f43", severe: "#ff5e57", extreme: "#c56cf0" };   // wie die DWD-Warnstufen
  var RANG = { minor: 1, moderate: 2, severe: 3, extreme: 4 };
  function schoen(s) { return String(s || "").toLowerCase().replace(/(^|[\s-])([a-zäöü])/g, function (a, b, c) { return b + c.toUpperCase(); }); }
  function warnungen(lat, lon) {
    return fetch("https://api.brightsky.dev/alerts?lat=" + lat + "&lon=" + lon).then(function (r) { return r.json(); }).then(function (d) {
      var jetzt = Date.now();
      return (d.alerts || []).filter(function (a) {
        return a.response_type !== "allclear" && (!a.expires || new Date(a.expires).getTime() > jetzt);
      }).sort(function (a, b) { return (RANG[b.severity] || 0) - (RANG[a.severity] || 0); }).map(function (a) {
        var bis = a.expires ? new Date(a.expires) : null, ab = a.onset ? new Date(a.onset) : null, zeit = "";
        if (ab && ab.getTime() > jetzt + 30 * 60000) zeit = "ab " + (ab.toDateString() === new Date().toDateString() ? "" : TAGE[ab.getDay()] + " ") + hhmm(ab) + " Uhr";
        else if (bis) zeit = "bis " + (bis.toDateString() === new Date().toDateString() ? "" : TAGE[bis.getDay()] + " ") + hhmm(bis) + " Uhr";
        return { titel: schoen(a.event_de || a.event_en), zeit: zeit, farbe: FARBE[a.severity] || FARBE.minor, stufe: a.severity,
                 headline: a.headline_de || "", text: a.description_de || "" };
      });
    });
  }

  /* ---------- Pollen, UV, Luft ---------- */
  var POLLEN = [["birch_pollen", "Birke", 10, 50], ["alder_pollen", "Erle", 10, 50], ["grass_pollen", "Gräser", 10, 50],
                ["mugwort_pollen", "Beifuß", 5, 20], ["ragweed_pollen", "Ambrosia", 5, 20]];
  function luft(lat, lon) {
    var url = "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=" + lat + "&longitude=" + lon +
      "&hourly=european_aqi,uv_index," + POLLEN.map(function (p) { return p[0]; }).join(",") + "&timezone=Europe%2FBerlin&forecast_days=1";
    return fetch(url).then(function (r) { return r.json(); }).then(function (d) {
      var h = d.hourly || {}, n = (h.time || []).length, jetzt = new Date(), idx = 0;
      for (var i = 0; i < n; i++) if (new Date(h.time[i]) <= jetzt) idx = i;
      function maxVon(k) { var a = (h[k] || []).filter(function (x) { return x !== null && x !== undefined; }); return a.length ? Math.max.apply(null, a) : null; }
      var pollen = [];
      POLLEN.forEach(function (p) {
        var v = maxVon(p[0]); if (v === null || v < 1) return;
        pollen.push({ name: p[1], wert: v, stufe: v >= p[3] ? 3 : v >= p[2] ? 2 : 1 });
      });
      pollen.sort(function (a, b) { return b.stufe - a.stufe || b.wert - a.wert; });
      return { aqi: h.european_aqi ? h.european_aqi[idx] : null, uv: maxVon("uv_index"), pollen: pollen };
    });
  }
  function aqiText(a) { return a === null || a === undefined ? null : a <= 20 ? ["sehr gut", "#8fe3b0"] : a <= 40 ? ["gut", "#8fe3b0"] : a <= 60 ? ["mäßig", "#ffd84d"] : a <= 80 ? ["schlecht", "#ff9f43"] : ["sehr schlecht", "#ff5e57"]; }
  function uvText(u) { return u === null || u === undefined ? null : u < 3 ? ["niedrig", "#8fe3b0"] : u < 6 ? ["mäßig", "#ffd84d"] : u < 8 ? ["hoch", "#ff9f43"] : ["sehr hoch", "#ff5e57"]; }
  var STUFE = ["", "gering", "mäßig", "hoch"], STUFE_F = ["", "#8fe3b0", "#ffd84d", "#ff9f43"];

  /* HTML für die rechte Spalte auf der Wetter-Seite */
  function seitenHtml(warn, l) {
    var h = "";
    (warn || []).slice(0, 2).forEach(function (w) {
      h += '<div class="wpill warn"><span class="wdot" style="background:' + w.farbe + '"></span><span><b>' + esc(w.titel) + '</b> <small>' + esc(w.zeit) + '</small></span></div>';
    });
    if (l) {
      var u = uvText(l.uv), a = aqiText(l.aqi);
      if (l.pollen.length) {
        var top = l.pollen.slice(0, 2);
        h += '<div class="wpill"><span class="wdot" style="background:' + STUFE_F[top[0].stufe] + '"></span><b>Pollen</b> <small>' +
          esc(top.map(function (p) { return p.name + " " + STUFE[p.stufe]; }).join(" · ")) + '</small></div>';
      }
      if (u && l.uv >= 1) h += '<div class="wpill"><span class="wdot" style="background:' + u[1] + '"></span><b>UV ' + Math.round(l.uv) + '</b> <small>' + u[0] + '</small></div>';
      if (a) h += '<div class="wpill"><span class="wdot" style="background:' + a[1] + '"></span><b>Luft</b> <small>' + a[0] + '</small></div>';
    }
    return h;
  }
  /* eine Zeile für die Übersicht */
  function warnZeile(el, warn) {
    if (!warn || !warn.length) { el.className = "wwarn"; el.innerHTML = ""; return; }
    var w = warn[0];
    el.innerHTML = '<i style="background:' + w.farbe + '"></i><span>' + esc(w.titel) + ' <small>' + esc(w.zeit) + (warn.length > 1 ? " · +" + (warn.length - 1) + " weitere" : "") + '</small></span>';
    el.className = "wwarn on";
  }

  return { regen: regen, warnungen: warnungen, luft: luft, seitenHtml: seitenHtml, warnZeile: warnZeile };
})();
