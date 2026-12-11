/* Gesetzliche Feiertage in Bayern (Regensburg, also mit Mariä Himmelfahrt), für jedes Jahr berechnet.
   Idee wie die Open-Source-Bibliothek date-holidays; Ostern nach der Gaußschen Osterformel. */
var Feiertage = (function () {
  function ostern(j) {
    var a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
        g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
        l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
        monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(j, monat - 1, tag, 12);
  }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  var cache = {};
  function jahr(j) {
    if (cache[j]) return cache[j];
    var o = ostern(j), m = {};
    function plus(n) { var d = new Date(o); d.setDate(o.getDate() + n); return iso(d); }
    function fest(mm, tt) { return j + "-" + mm + "-" + tt; }
    m[fest("01", "01")] = "Neujahr";
    m[fest("01", "06")] = "Heilige Drei Könige";
    m[plus(-2)] = "Karfreitag";
    m[plus(0)] = "Ostersonntag";
    m[plus(1)] = "Ostermontag";
    m[fest("05", "01")] = "Tag der Arbeit";
    m[plus(39)] = "Christi Himmelfahrt";
    m[plus(49)] = "Pfingstsonntag";
    m[plus(50)] = "Pfingstmontag";
    m[plus(60)] = "Fronleichnam";
    m[fest("08", "15")] = "Mariä Himmelfahrt";
    m[fest("10", "03")] = "Tag der Deutschen Einheit";
    m[fest("11", "01")] = "Allerheiligen";
    m[fest("12", "25")] = "1. Weihnachtstag";
    m[fest("12", "26")] = "2. Weihnachtstag";
    return (cache[j] = m);
  }
  /* auch schöne Tage ohne Feiertag, die man an der Küchenwand gern sieht */
  var BESONDERS = { "12-24": "Heiligabend", "12-31": "Silvester", "12-06": "Nikolaus", "02-14": "Valentinstag", "10-31": "Halloween" };
  function name(d) { return jahr(d.getFullYear())[iso(d)] || ""; }
  return {
    ostern: ostern, jahr: jahr, name: name,
    istFeiertag: function (d) { return !!name(d); },
    /* Text für die Datumszeile: heute / morgen / in den nächsten Tagen */
    hinweis: function (jetzt) {
      jetzt = jetzt || new Date();
      for (var i = 0; i <= 3; i++) {
        var d = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + i, 12);
        var n = name(d), b = BESONDERS[iso(d).slice(5)];
        var wann = i === 0 ? "Heute" : i === 1 ? "Morgen" : "Am " + ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"][d.getDay()];
        if (n) return { text: wann + ": " + n, feiertag: true, heute: i === 0 };
        if (b && i <= 1) return { text: wann + ": " + b, feiertag: false, heute: i === 0 };
      }
      return null;
    }
  };
})();
