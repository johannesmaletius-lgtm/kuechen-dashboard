/* Lernt aus dem Kauf-Protokoll (wer hat wann was abgehakt):
   - Reihenfolge der Gänge im Laden: aus der Reihenfolge, in der abgehakt wird.
     Verfahren wie in KitchenOwl (github.com/TomBursch/kitchenowl, backend/app/jobs/item_ordering.py):
     Vorgänger-Matrix mit Abklingfaktor, danach "topologisch" sortiert.
   - "Passt dazu": Paare, die oft im selben Einkauf landen (Assoziationsregeln mit Lift, ebenfalls nach KitchenOwl).
   - "Bald fällig?": Artikel, die regelmäßig gekauft werden und deren übliche Pause vorbei ist.
   Eintrag im Protokoll: { name, gruppe, von, at } */
var Lernen = (function () {
  var PAUSE_MIN = 45;   // mehr als 45 Minuten zwischen zwei Häkchen = neuer Einkauf

  function zeit(e) { return new Date(e.at).getTime(); }

  /* Einkäufe: pro Person nach Zeitlücken getrennt */
  function einkaeufe(log) {
    var proPerson = {}, out = [];
    (log || []).slice().sort(function (a, b) { return zeit(a) - zeit(b); }).forEach(function (e) {
      var p = e.von || "?", l = proPerson[p];
      if (!l || zeit(e) - l.ende > PAUSE_MIN * 60000) { l = proPerson[p] = { von: p, start: zeit(e), ende: zeit(e), namen: [] }; out.push(l); }
      l.ende = zeit(e);
      if (l.namen.indexOf(e.name) === -1) l.namen.push(e.name);
    });
    return out;
  }

  /* ---------- Reihenfolge (KitchenOwl ItemSort) ---------- */
  function sortiere(folgen, decay) {
    decay = decay || 0.75;
    var idx = {}, namen = [], m = [];
    folgen.forEach(function (lst) {
      lst.forEach(function (x) {
        if (idx[x] === undefined) {
          idx[x] = namen.length; namen.push(x);
          m.forEach(function (row) { row.push(0); });
          var r = []; for (var i = 0; i < namen.length; i++) r.push(0); m.push(r);
        }
      });
      var kosten = (1 - decay) / lst.length;
      lst.forEach(function (x, i) {
        var row = m[idx[x]];
        for (var j = 0; j < row.length; j++) row[j] *= decay;
        for (var k = 0; k < i; k++) row[idx[lst[k]]] += kosten;
      });
    });
    var mtx = m.map(function (r) { return r.slice(); }), order = [];
    for (var it = 0; it < mtx.length; it++) {
      var costs = mtx.map(function (r) { return r.reduce(function (a, b) { return a + b; }, 0); }), min = 0;
      for (var c = 1; c < costs.length; c++) if (costs[c] < costs[min]) min = c;
      order.push(min);
      mtx.forEach(function (r) { r[min] = 0; });
      mtx[min][min] = 2;
    }
    return order.map(function (i) { return namen[i]; });
  }

  /* Gang-Reihenfolge; null, solange zu wenig gelernt ist */
  function gaenge(log, ich, standard) {
    var alle = einkaeufe(log), eigene = alle.filter(function (e) { return e.von === ich; });
    var basis = eigene.length >= 3 ? eigene : alle;
    var folgen = basis.map(function (e) {
      var k = []; e.namen.forEach(function (n) { var kat = katalogInfo(n).kat; if (k.indexOf(kat) === -1) k.push(kat); }); return k;
    }).filter(function (k) { return k.length >= 2; });
    if (folgen.length < 2) return null;
    var gelernt = sortiere(folgen);
    // nie gesehene Gänge an ihrer gewohnten Stelle einsortieren
    var out = gelernt.slice();
    standard.forEach(function (k, i) {
      if (out.indexOf(k) !== -1) return;
      var pos = 0;
      for (var j = i - 1; j >= 0; j--) { var p = out.indexOf(standard[j]); if (p !== -1) { pos = p + 1; break; } }
      out.splice(pos, 0, k);
    });
    return { reihenfolge: out, einkaeufe: folgen.length };
  }

  /* ---------- Passt dazu ---------- */
  function dazu(log, aufListe, max) {
    var koerbe = einkaeufe(log).map(function (e) { return e.namen.map(function (n) { return n.toLowerCase(); }); }).filter(function (k) { return k.length >= 2; });
    var N = koerbe.length; if (N < 4) return [];
    var einzel = {}, paar = {}, echt = {};
    (log || []).forEach(function (e) { echt[e.name.toLowerCase()] = e.name; });
    koerbe.forEach(function (k) {
      k.forEach(function (a) { einzel[a] = (einzel[a] || 0) + 1; });
      k.forEach(function (a) { k.forEach(function (b) { if (a !== b) paar[a + "\u0001" + b] = (paar[a + "\u0001" + b] || 0) + 1; }); });
    });
    var drauf = {}; (aufListe || []).forEach(function (n) { drauf[n.toLowerCase()] = 1; });
    var score = {};
    Object.keys(paar).forEach(function (key) {
      var t = key.split("\u0001"), a = t[0], b = t[1], n = paar[key];
      if (!drauf[a] || drauf[b] || n < Math.max(3, N * 0.05)) return;
      var conf = n / einzel[a], lift = conf / (einzel[b] / N);
      if (conf < 0.45 || lift < 2) return;
      score[b] = Math.max(score[b] || 0, conf * Math.min(lift, 4));
    });
    return Object.keys(score).sort(function (a, b) { return score[b] - score[a]; }).slice(0, max || 6).map(function (k) { return echt[k]; });
  }

  /* ---------- Bald fällig? ---------- */
  function faellig(log, aufListe, jetzt, max) {
    jetzt = jetzt || Date.now();
    var tage = {}, echt = {}, drauf = {};
    (aufListe || []).forEach(function (n) { drauf[n.toLowerCase()] = 1; });
    (log || []).forEach(function (e) {
      var k = e.name.toLowerCase(); echt[k] = e.name;
      var t = zeit(e), l = tage[k] = tage[k] || [];
      if (!l.length || t - l[l.length - 1] > 12 * 3600000) l.push(t);   // mehrmals am selben Tag = ein Kauf
      else l[l.length - 1] = t;
    });
    var out = [];
    Object.keys(tage).forEach(function (k) {
      var l = tage[k].sort(function (a, b) { return a - b; });
      if (drauf[k] || l.length < 4) return;
      var abst = []; for (var i = 1; i < l.length; i++) abst.push(l[i] - l[i - 1]);
      abst.sort(function (a, b) { return a - b; });
      var median = abst[Math.floor(abst.length / 2)], seit = jetzt - l[l.length - 1];
      // nur regelmäßige Käufe: mittlere Abweichung vom Median höchstens 40 %
      var abw = abst.reduce(function (s, x) { return s + Math.abs(x - median); }, 0) / abst.length;
      if (abw > median * 0.4) return;
      if (median < 36 * 3600000 || median > 45 * 86400000) return;   // täglich oder seltener als alle 6 Wochen: nicht vorschlagen
      var reif = seit / median;
      if (reif >= 0.85 && reif < 3) out.push({ n: echt[k], r: reif });
    });
    out.sort(function (a, b) { return Math.abs(a.r - 1.1) - Math.abs(b.r - 1.1); });
    return out.slice(0, max || 6).map(function (x) { return x.n; });
  }

  return { einkaeufe: einkaeufe, sortiere: sortiere, gaenge: gaenge, dazu: dazu, faellig: faellig };
})();
