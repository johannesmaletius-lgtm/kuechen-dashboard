/* Müllkalender unsere Straße (Bezirke entfernt).
   Termine 2026 aus dem Abfallkalender der Stadt. Danach wird der Rhythmus
   (Papier alle 4 Wochen montags, Gelber Sack alle 2 Wochen mittwochs) fortgeschrieben;
   fällt ein Feiertag in dieselbe Woche vor/auf den Abholtag, rutscht der Termin einen Tag nach hinten.
   Restmüll ist für die Straße nicht im Kalender (Sondertour) – sobald der Tag bekannt ist, unten ergänzen. */
(function () {
  var ARTEN = [
    { id: "papier", name: "Papier", farbe: "#6fa8ff", emoji: "📦", rhythmus: 28, basis: "2026-12-14",
      bekannt: ["2026-01-12","2026-02-09","2026-03-09","2026-04-07","2026-05-04","2026-06-01","2026-06-29","2026-07-27","2026-08-24","2026-09-21","2026-10-19","2026-11-16","2026-12-14"] },
    { id: "gelb", name: "Gelber Sack", farbe: "#ffd84d", emoji: "♻️", rhythmus: 14, basis: "2026-12-23",
      bekannt: ["2026-11-25","2026-12-09","2026-12-23"] }
  ];
  // Feiertage Bayern 2027/2028 (für die Verschiebung)
  var FEIERTAGE = ["2027-01-01","2027-01-06","2027-03-26","2027-03-29","2027-05-06","2027-05-17","2027-05-27","2027-08-15","2027-10-03","2027-11-01","2027-12-25","2027-12-26",
    "2028-01-01","2028-01-06","2028-04-14","2028-04-17","2028-05-01","2028-05-25","2028-06-05","2028-06-15","2028-08-15","2028-10-03","2028-11-01","2028-12-25","2028-12-26"];

  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function parse(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function verschieben(d) {
    // Feiertag zwischen Montag dieser Woche und dem Abholtag → einen Tag später
    var mo = new Date(d); mo.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    for (var x = new Date(mo); x <= d; x.setDate(x.getDate() + 1)) {
      if (FEIERTAGE.indexOf(iso(x)) >= 0) { var n = new Date(d); n.setDate(d.getDate() + 1); return n; }
    }
    return d;
  }
  function termine(art, ab, anzahl) {
    var out = [];
    art.bekannt.forEach(function (s) { var d = parse(s); if (d >= ab) out.push({ datum: d, sicher: true }); });
    var d = parse(art.basis);
    while (out.length < anzahl) {
      d = new Date(d); d.setDate(d.getDate() + art.rhythmus);
      var v = verschieben(d);
      if (v >= ab) out.push({ datum: v, sicher: false });
    }
    return out.slice(0, anzahl);
  }
  window.Muell = {
    ARTEN: ARTEN,
    /* nächste Abholung je Art, sortiert nach Datum */
    naechste: function (jetzt) {
      jetzt = jetzt || new Date();
      var heute = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate(), 0);
      // nach 12 Uhr ist die heutige Abholung vorbei
      if (jetzt.getHours() >= 12) heute.setDate(heute.getDate() + 1);
      return ARTEN.map(function (a) {
        var t = termine(a, heute, 1)[0];
        var tage = Math.round((new Date(t.datum.getFullYear(), t.datum.getMonth(), t.datum.getDate()) - new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate())) / 86400000);
        return { art: a, datum: t.datum, sicher: t.sicher, tage: tage };
      }).sort(function (a, b) { return a.datum - b.datum; });
    }
  };
})();
