/* Strichcode scannen und auf die Liste setzen (wie bei Bring).
   Erkennung: eingebauter BarcodeDetector, sonst barcode-detector/zxing-wasm aus vendor/ (erst beim Öffnen geladen).
   Produktdaten: Open Food Facts, Open Beauty Facts, Open Products Facts (offene Datenbanken, kein Konto nötig).
   Was einmal gescannt wurde, merkt sich das Handy – beim nächsten Mal geht es auch ohne Netz. */
var Scanner = (function () {
  var FORMATE = ["ean_13", "ean_8", "upc_a", "upc_e"];
  var KEY = "einkauf.scans.v1";
  var QUELLEN = ["https://world.openfoodfacts.org", "https://world.openbeautyfacts.org", "https://world.openproductsfacts.org"];
  var FELDER = "product_name,product_name_de,generic_name,generic_name_de,brands,quantity,categories_tags,image_front_small_url";

  /* Kategorien der offenen Datenbanken → Artikel aus unserem Katalog (die genaueste gewinnt) */
  var KAT = {};
  ("milks Milch|whole-milks Milch|semi-skimmed-milks Milch|skimmed-milks Milch|uht-milks H-Milch|oat-based-drinks Hafermilch|oat-milks Hafermilch|soy-based-drinks Sojamilch|soy-milks Sojamilch|" +
   "butters Butter|margarines Margarine|cheeses Käse|goudas Gouda|emmentaler Emmentaler|parmigiano-reggiano Parmesan|grated-cheeses Geriebener Käse|sliced-cheeses Scheibenkäse|" +
   "fetas Feta|feta Feta|mozzarella Mozzarella|camemberts Camembert|ricotta Ricotta|mascarpone Mascarpone|cream-cheeses Frischkäse|cottage-cheeses Hüttenkäse|" +
   "yogurts Joghurt|greek-style-yogurts Griechischer Joghurt|skyrs Skyr|skyr Skyr|quarks Quark|puddings Pudding|eggs Eier|chicken-eggs Eier|" +
   "creams Sahne|whipping-creams Sahne|cooking-creams Kochsahne|sour-creams Saure Sahne|creme-fraiche Crème fraîche|buttermilks Buttermilch|kefir Kefir|" +
   "hummus Hummus|pestos Pesto|puff-pastries Blätterteig|pizza-doughs Pizzateig|gnocchi Gnocchi|tortellini Tortellini|" +
   "breads Brot|wholemeal-breads Vollkornbrot|sliced-breads Toast|sandwich-breads Toast|toasts Toast|baguettes Baguette|croissants Croissants|crispbreads Knäckebrot|" +
   "tortillas Wraps|wraps Wraps|rusks Zwieback|" +
   "chicken-breasts Hähnchenbrust|minced-meats Hackfleisch|ground-beef Hackfleisch|sausages Wurst|salamis Salami|hams Schinken|bacons Speck|" +
   "salmons Lachs|smoked-salmons Lachs|tunas Thunfisch|canned-tunas Thunfisch Dose|shrimps Garnelen|prawns Garnelen|tofu Tofu|fish-fingers Fischstäbchen|" +
   "pizzas Pizza|frozen-pizzas Pizza|frozen-vegetables TK-Gemüse|french-fries Pommes|frozen-fried-potatoes Pommes|ice-creams Eis|ice-cream-tubs Eis|" +
   "pastas Nudeln|dry-pastas Nudeln|spaghetti Spaghetti|penne Penne|fusilli Fusilli|tagliatelle Tagliatelle|lasagna-sheets Lasagneplatten|" +
   "rices Reis|basmati-rices Basmatireis|risotto-rices Risottoreis|arborio-rices Risottoreis|couscous Couscous|bulgur Bulgur|quinoa Quinoa|" +
   "lentils Linsen|red-lentils Rote Linsen|chickpeas Kichererbsen|kidney-beans Kidneybohnen|canned-corn Mais Dose|sweet-corn Mais Dose|" +
   "canned-tomatoes Dosentomaten|peeled-tomatoes Dosentomaten|tomato-passata Passierte Tomaten|sieved-tomatoes Passierte Tomaten|chopped-tomatoes Gehackte Tomaten|" +
   "tomato-pastes Tomatenmark|tomato-concentrates Tomatenmark|tomato-sauces Tomatensoße|coconut-milks Kokosmilch|broths Brühe|bouillons Brühe|vegetable-broths Gemüsebrühe|" +
   "soups Suppe|gherkins Gewürzgurken|pickled-cucumbers Gewürzgurken|sauerkrauts Sauerkraut|apple-compotes Apfelmus|apple-sauces Apfelmus|soy-sauces Sojasoße|" +
   "breadcrumbs Semmelbrösel|mashed-potatoes Kartoffelpüree|potato-dumplings Knödel|" +
   "mueslis Müsli|rolled-oats Haferflocken|oat-flakes Haferflocken|cornflakes Cornflakes|corn-flakes Cornflakes|granolas Granola|honeys Honig|" +
   "jams Marmelade|marmalades Marmelade|hazelnut-spreads Nutella|cocoa-and-hazelnuts-spreads Nutella|peanut-butters Erdnussbutter|maple-syrups Ahornsirup|" +
   "coffees Kaffee|ground-coffees Kaffee|coffee-beans Kaffeebohnen|coffee-capsules Kapseln|coffee-pods Kaffeepads|teas Tee|tea-bags Tee|herbal-teas Tee|" +
   "fruit-teas Früchtetee|green-teas Grüner Tee|cocoa-powders Kakao|instant-chocolate-drinks Kakao|" +
   "flours Mehl|wheat-flours Mehl|sugars Zucker|white-sugars Zucker|powdered-sugars Puderzucker|brown-sugars Brauner Zucker|vanilla-sugars Vanillezucker|" +
   "baking-powders Backpulver|yeasts Hefe|starches Speisestärke|corn-starches Speisestärke|salts Salz|table-salts Salz|black-peppers Pfeffer|cinnamon Zimt|" +
   "vegetable-oils Öl|olive-oils Olivenöl|extra-virgin-olive-oils Olivenöl|sunflower-oils Sonnenblumenöl|rapeseed-oils Rapsöl|sesame-oils Sesamöl|" +
   "vinegars Essig|balsamic-vinegars Balsamico|ketchup Ketchup|tomato-ketchup Ketchup|mustards Senf|mayonnaises Mayo|remoulades Remoulade|barbecue-sauces Grillsoße|" +
   "stock-cubes Brühwürfel|bouillon-cubes Brühwürfel|almonds Mandeln|walnuts Walnüsse|hazelnuts Haselnüsse|pine-nuts Pinienkerne|sunflower-seeds Sonnenblumenkerne|" +
   "raisins Rosinen|sesame-seeds Sesam|" +
   "chocolates Schokolade|milk-chocolates Schokolade|dark-chocolates Schokolade|biscuits Kekse|cookies Kekse|crisps Chips|potato-crisps Chips|tortilla-chips Tortilla-Chips|" +
   "salted-sticks Salzstangen|peanuts Erdnüsse|popcorn Popcorn|gummi-candies Gummibärchen|gummies Gummibärchen|chewing-gum Kaugummi|cereal-bars Müsliriegel|" +
   "rice-cakes Reiswaffeln|puffed-rice-cakes Reiswaffeln|gingerbreads Lebkuchen|marzipan Marzipan|" +
   "waters Wasser|mineral-waters Wasser|spring-waters Wasser|sparkling-waters Sprudel|carbonated-waters Sprudel|still-waters Stilles Wasser|" +
   "juices Saft|fruit-juices Saft|orange-juices Orangensaft|apple-juices Apfelsaft|colas Cola|sodas Limo|iced-teas Eistee|energy-drinks Energy Drink|syrups Sirup|" +
   "beers Bier|wheat-beers Weißbier|shandies Radler|non-alcoholic-beers Alkoholfreies Bier|alcohol-free-beers Alkoholfreies Bier|wines Wein|red-wines Rotwein|" +
   "white-wines Weißwein|rose-wines Rosé|sparkling-wines Sekt|proseccos Prosecco|gins Gin|tonic-water Tonic|vodkas Wodka|rums Rum|whiskies Whisky|mulled-wines Glühwein|" +
   "toothpastes Zahnpasta|toothbrushes Zahnbürste|mouthwashes Mundspülung|shower-gels Duschgel|shampoos Shampoo|hair-conditioners Spülung|conditioners Spülung|" +
   "soaps Seife|hand-soaps Handseife|deodorants Deo|body-lotions Bodylotion|hand-creams Handcreme|sunscreens Sonnencreme|" +
   "dishwashing-liquids Spülmittel|dishwasher-tablets Spülmaschinentabs|laundry-detergents Waschmittel|fabric-softeners Weichspüler|toilet-papers Klopapier")
    .split("|").forEach(function (s) { var i = s.indexOf(" "); KAT[s.slice(0, i)] = s.slice(i + 1); });

  var opt = {}, det = null, detLaden = null, stream = null, laeuft = false, pause = false;
  var letzter = "", letzterT = 0, karte = null, gebaut = false, canvas = null, ctx = null, licht = false;

  function $s(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function basis() { return location.href.replace(/[?#].*$/, "").replace(/[^\/]*$/, ""); }

  /* ---------- Gedächtnis: Strichcode → was wir draus gemacht haben ---------- */
  function gemerkt() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function merke(code, daten) {
    var m = gemerkt(); daten.t = Date.now(); m[code] = daten;
    var ks = Object.keys(m);
    if (ks.length > 400) { ks.sort(function (a, b) { return m[a].t - m[b].t; }); ks.slice(0, ks.length - 400).forEach(function (k) { delete m[k]; }); }
    try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {}
  }

  /* ---------- Produkt nachschlagen ---------- */
  function mitZeit(p, ms) {
    return new Promise(function (ok, nein) {
      var t = setTimeout(function () { nein(new Error("Zeit")); }, ms);
      p.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); nein(e); });
    });
  }
  function holen(code, i) {
    i = i || 0;
    if (i >= QUELLEN.length) return Promise.resolve(null);
    var p = mitZeit(fetch(QUELLEN[i] + "/api/v2/product/" + code + ".json?lc=de&fields=" + FELDER), 8000)
      .then(function (r) { if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) {
        var pr = j && j.status === 1 && j.product;
        if (pr && (pr.product_name_de || pr.product_name || pr.generic_name_de || pr.generic_name)) return produktAus(pr);
        return holen(code, i + 1);
      });
    // Nur die erste Quelle entscheidet über "kein Netz"; fällt eine weitere aus, gilt das Produkt als unbekannt
    return i === 0 ? p : p.then(null, function () { return null; });
  }
  function produktAus(p) {
    var titel = String(p.product_name_de || p.product_name || p.generic_name_de || p.generic_name || "").replace(/\s+/g, " ").trim();
    var marke = String(p.brands || "").split(",")[0].trim();
    var r = { titel: titel, marke: marke, menge: String(p.quantity || "").trim(), bild: p.image_front_small_url || "" };
    r.namen = kandidaten(r, p.categories_tags || [], p.generic_name_de || p.generic_name || "");
    return r;
  }

  /* ---------- Welcher Artikel aus unserem Katalog ist das? ---------- */
  var schluessel = null;
  function katalogSchluessel() {
    if (!schluessel) {
      schluessel = [];
      KATALOG.forEach(function (k, i) { var n = KatalogIntern.namen[i].replace(/ /g, ""); if (n.length >= 4) schluessel.push([n, k[0]]); });
      schluessel.sort(function (a, b) { return b[0].length - a[0].length; });
    }
    return schluessel;
  }
  function ausWort(w) {   // "Vollmilch" → Milch, "Schlagsahne" → Sahne
    var n = KatalogIntern.norm(w).replace(/ /g, "");
    if (n.length < 3 || /^\d/.test(n)) return "";
    var i = KatalogIntern.index(w); if (i >= 0) return KATALOG[i][0];
    if (n.length < 5) return "";
    var s = katalogSchluessel();
    for (var j = 0; j < s.length; j++) { var k = s[j][0]; if (n.length > k.length && n.slice(-k.length) === k) return s[j][1]; }
    return "";
  }
  function ausText(text) {
    // "Milch-Schnitte" ist ein Wort (keine Milch), "Bio-Vollmilch" endet aber auf Milch
    var w = String(text || "").replace(/(\S)-(\S)/g, "$1$2").split(/[^A-Za-zÄÖÜäöüßéè]+/).filter(Boolean), out = [], i, x;
    for (i = 0; i < w.length - 1; i++) { x = KatalogIntern.index(w[i] + " " + w[i + 1]); if (x >= 0 && out.indexOf(KATALOG[x][0]) < 0) out.push(KATALOG[x][0]); }
    for (i = w.length - 1; i >= 0; i--) { x = ausWort(w[i]); if (x && out.indexOf(x) < 0) out.push(x); }   // hinten steht im Deutschen meist das Hauptwort
    return out;
  }
  function kurzTitel(p) {
    var t = p.titel;
    var rest = p.marke && t.toLowerCase().indexOf(p.marke.toLowerCase()) === 0 ? t.slice(p.marke.length).replace(/^[\s\-–:]+/, "") : "";
    if (rest.split(" ").length >= 2) t = rest;   // "Pril Original" bleibt ganz
    if (t.length > 40) t = t.slice(0, 40).replace(/\s+\S*$/, "");
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function kandidaten(p, tags, generisch) {
    var out = [];
    function dazu(n) { if (n && out.indexOf(n) < 0) out.push(n); }
    var kat = "";
    for (var i = tags.length - 1; i >= 0 && !kat; i--) kat = KAT[String(tags[i]).replace(/^en:/, "")] || "";
    var ausName = ausText(p.titel).concat(ausText(generisch));
    // Kategorie zuerst, wenn der Name sie bestätigt oder nichts hergibt – sonst das Hauptwort aus dem Namen
    if (kat && (ausName.indexOf(kat) >= 0 || !ausName.length)) dazu(kat);
    ausName.forEach(dazu); dazu(kat);
    tags.forEach(function (t) { if (/^de:/.test(t)) ausText(t.slice(3).replace(/-/g, " ")).forEach(dazu); });
    out = out.slice(0, 3);
    var kurz = kurzTitel(p);
    if (kurz && out.map(function (n) { return n.toLowerCase(); }).indexOf(kurz.toLowerCase()) < 0) out.push(kurz);
    return out;
  }

  /* ---------- Erkennung ---------- */
  function skript(src) {
    return new Promise(function (ok, nein) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  }
  function detektor() {
    if (det) return Promise.resolve(det);
    if (detLaden) return detLaden;
    var eingebaut = window.BarcodeDetector && window.BarcodeDetector.getSupportedFormats ?
      window.BarcodeDetector.getSupportedFormats().then(function (f) {
        var ok = FORMATE.filter(function (x) { return f.indexOf(x) >= 0; });
        return ok.indexOf("ean_13") >= 0 ? new window.BarcodeDetector({ formats: ok }) : null;
      }, function () { return null; }) : Promise.resolve(null);
    detLaden = eingebaut.then(function (d) {
      if (d) return d;
      return skript(basis() + "vendor/barcode-detector.js").then(function () {
        var api = window.BarcodeDetectionAPI;
        return Promise.resolve(api.prepareZXingModule({
          overrides: { locateFile: function (pfad, prefix) { return /\.wasm$/.test(pfad) ? basis() + "vendor/zxing_reader.wasm" : prefix + pfad; } },
          fireImmediately: true
        })).then(function () { return new api.BarcodeDetector({ formats: FORMATE }); });
      });
    }).then(function (d) { det = d; return d; }, function (e) { detLaden = null; throw e; });
    return detLaden;
  }
  function normCode(c) { c = String(c || "").replace(/\D/g, ""); return c.length === 12 ? "0" + c : c; }

  /* ---------- Oberfläche ---------- */
  function bauen() {
    if (gebaut) return; gebaut = true;
    var ov = document.createElement("div");
    ov.className = "scan-ov"; ov.id = "scanOv";
    ov.innerHTML =
      '<video id="scVideo" muted playsinline autoplay></video>' +
      '<div class="sc-rahmen" id="scRahmen"></div>' +
      '<div class="sc-top"><button class="sc-zu" id="scZu">Fertig</button><button class="sc-licht" id="scLicht" aria-label="Licht">🔦</button></div>' +
      '<div class="sc-hint" id="scHint"></div>' +
      '<div class="sc-unten" id="scUnten"><button id="scFoto">📷 Foto</button><button id="scNummer">Nummer eintippen</button></div>' +
      '<div class="box sc-card" id="scCard"></div>' +
      '<input type="file" accept="image/*" capture="environment" id="scDatei" style="display:none">';
    document.body.appendChild(ov);
    $s("scVideo").setAttribute("playsinline", ""); $s("scVideo").setAttribute("webkit-playsinline", "");
    $s("scZu").addEventListener("click", schliessen);
    $s("scLicht").addEventListener("click", function () { lichtAn(!licht); });
    $s("scFoto").addEventListener("click", function () { $s("scDatei").value = ""; $s("scDatei").click(); });
    $s("scDatei").addEventListener("change", function () { if (this.files && this.files[0]) ausFoto(this.files[0]); });
    $s("scNummer").addEventListener("click", function () {
      var v = prompt("Die Nummer unter dem Strichcode:");
      v = normCode(v);
      if (v.length >= 8 && v.length <= 14) gefunden(v); else if (v) hinweis("Das sind keine 8 bis 13 Ziffern");
    });
    $s("scCard").addEventListener("click", karteKlick);
    $s("scCard").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.target.blur(); karteKlick({ target: { getAttribute: function (a) { return a === "data-sa" ? "add" : null; } } }); } });
    document.addEventListener("visibilitychange", function () {
      if (!$s("scanOv").classList.contains("open")) return;
      if (document.hidden) kameraAus(); else kameraAn();
    });
  }
  function hinweis(t) { $s("scHint").textContent = t; }

  function oeffnen(o) {
    opt = o || {}; bauen();
    $s("scanOv").className = "scan-ov open"; document.body.style.overflow = "hidden"; document.body.classList.add("scannt");
    karteZu(); letzter = ""; hinweis("Kamera startet …");
    kameraAn();
  }
  function schliessen() {
    kameraAus(); karteZu();
    $s("scanOv").className = "scan-ov"; document.body.style.overflow = ""; document.body.classList.remove("scannt");
    if (opt.zu) opt.zu();
  }

  function kameraAn() {
    if (stream) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { ohneKamera("Hier gibt es keinen Kamerazugriff."); return; }
    detektor().catch(function () {});   // Erkennung lädt parallel zur Kamera
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } })
      .then(function (s) {
        if (!$s("scanOv").classList.contains("open") || document.hidden) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        stream = s; var v = $s("scVideo"); v.srcObject = s;
        var p = v.play(); if (p && p.catch) p.catch(function () {});
        $s("scanOv").classList.remove("ohne");
        var tr = s.getVideoTracks()[0], caps = tr && tr.getCapabilities ? tr.getCapabilities() : {};
        $s("scLicht").style.display = caps && caps.torch ? "" : "none"; licht = false;
        hinweis("Strichcode in den Rahmen halten");
        laeuft = true; schleife();
      })
      .catch(function (e) {
        ohneKamera(e && e.name === "NotAllowedError" ? "Die Kamera ist nicht erlaubt. Du kannst sie in den Einstellungen freigeben – oder ein Foto vom Strichcode machen." :
          "Die Kamera lässt sich gerade nicht öffnen. Mach ein Foto vom Strichcode oder tipp die Nummer ein.");
      });
  }
  function ohneKamera(t) { $s("scanOv").classList.add("ohne"); $s("scLicht").style.display = "none"; hinweis(t); }
  function kameraAus() {
    laeuft = false;
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    if (gebaut) $s("scVideo").srcObject = null;
  }
  function lichtAn(an) {
    var tr = stream && stream.getVideoTracks()[0]; if (!tr) return;
    tr.applyConstraints({ advanced: [{ torch: an }] }).then(function () { licht = an; $s("scLicht").className = "sc-licht" + (an ? " an" : ""); }, function () {});
  }

  /* Ausschnitt unter dem Rahmen (plus Rand) aus dem Kamerabild holen – kleiner = schneller */
  function ausschnitt(v) {
    var vw = v.videoWidth, vh = v.videoHeight; if (!vw || !vh) return null;
    var W = window.innerWidth, H = window.innerHeight, sk = Math.max(W / vw, H / vh);
    var ox = (W - vw * sk) / 2, oy = (H - vh * sk) / 2, r = $s("scRahmen").getBoundingClientRect();
    var mx = r.width * .15, my = r.height * .35;
    var sx = Math.max(0, (r.left - mx - ox) / sk), sy = Math.max(0, (r.top - my - oy) / sk);
    var sw = Math.min(vw - sx, (r.width + 2 * mx) / sk), sh = Math.min(vh - sy, (r.height + 2 * my) / sk);
    var f = Math.min(1, 900 / sw);
    if (!canvas) { canvas = document.createElement("canvas"); ctx = canvas.getContext("2d", { willReadFrequently: true }); }
    canvas.width = Math.round(sw * f); canvas.height = Math.round(sh * f);
    ctx.drawImage(v, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    return canvas;
  }
  function schleife() {
    if (!laeuft) return;
    var v = $s("scVideo");
    if (pause || !det || v.readyState < 2) { setTimeout(schleife, det ? 200 : 300); return; }
    var c = ausschnitt(v); if (!c) { setTimeout(schleife, 200); return; }
    det.detect(c).then(function (res) {
      var code = res && res.length ? normCode(res[0].rawValue) : "";
      if (code && !pause && !(code === letzter && Date.now() - letzterT < 3000)) gefunden(code);
      setTimeout(schleife, 90);
    }, function () { setTimeout(schleife, 400); });
  }
  function ausFoto(datei) {
    hinweis("Schaue mir das Foto an …");
    var url = URL.createObjectURL(datei), img = new Image();
    img.onload = function () {
      var f = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      detektor().then(function (d) { return d.detect(c); }).then(function (res) {
        if (res && res.length) gefunden(normCode(res[0].rawValue));
        else hinweis("Auf dem Foto finde ich keinen Strichcode. Nochmal, etwas näher und gerade?");
      }, function () { hinweis("Die Erkennung lädt nicht – kein Netz? Tipp die Nummer ein."); });
    };
    img.onerror = function () { hinweis("Das Foto ließ sich nicht öffnen."); };
    img.src = url;
  }

  /* ---------- Treffer ---------- */
  function gefunden(code) {
    letzter = code; letzterT = Date.now(); pause = true;
    if (navigator.vibrate) navigator.vibrate(30);
    var m = gemerkt()[code];
    if (m && m.p) { zeigeProdukt(code, m.p, m); return; }
    if (m && m.name) { zeigeProdukt(code, { titel: m.name, marke: "", menge: "", bild: "", namen: [m.name] }, m); return; }
    karte = { code: code, art: "laden" }; zeichne();
    holen(code).then(function (p) {
      if (!karte || karte.code !== code) return;
      if (p) zeigeProdukt(code, p, null); else { karte = { code: code, art: "unbekannt" }; zeichne(); }
    }, function () {
      if (!karte || karte.code !== code) return;
      karte = { code: code, art: "offline" }; zeichne();
    });
  }
  function zeigeProdukt(code, p, m) {
    var namen = p.namen && p.namen.length ? p.namen.slice() : [kurzTitel(p) || p.titel];
    if (m && m.name && namen.indexOf(m.name) < 0) namen.unshift(m.name);
    karte = { code: code, art: "produkt", p: p, namen: namen, wahl: m && m.name ? m.name : namen[0], spec: m ? (m.spec || "") : (p.marke || "") };
    zeichne();
  }
  function zeichne() {
    var k = karte, h = "";
    if (!k) return;
    if (k.art === "laden") h = '<h2>Schaue nach …</h2><div class="sub">Strichcode ' + esc(k.code) + '</div><div class="btns"><button data-sa="weg">Abbrechen</button></div>';
    else if (k.art === "produkt") {
      var p = k.p, d = opt.drauf ? opt.drauf(k.wahl) : null;
      h = '<div class="sc-prod">' + (p.bild ? '<img src="' + esc(p.bild) + '" alt="">' : '<div class="sc-ph">' + katalogInfo(k.wahl).emoji + '</div>') +
        '<div><div class="sc-t">' + esc(p.titel || k.wahl) + '</div><div class="sub">' + esc([p.marke, p.menge].filter(Boolean).join(" · ") || "Strichcode " + k.code) + '</div></div></div>' +
        '<label>Auf die Liste als</label><div class="chips">' + k.namen.map(function (n) {
          return '<button data-sn="' + esc(n) + '" class="' + (n === k.wahl ? "on" : "") + '">' + katalogInfo(n).emoji + " " + esc(n) + '</button>';
        }).join("") + '</div>' +
        '<label>Marke oder Notiz</label><input id="scSpec" type="text" value="' + esc(k.spec) + '" placeholder="optional" autocomplete="off">' +
        (d ? '<div class="sc-drauf">Steht schon auf der Liste' + (d.spec ? " (" + esc(d.spec) + ")" : "") + '.</div>' : "") +
        '<div class="btns"><button data-sa="weg">Weiter scannen</button><button class="pri" data-sa="add">' + (d ? "Notiz übernehmen" : "Auf die Liste") + '</button></div>';
    } else {
      h = '<h2>' + (k.art === "offline" ? "Gerade kein Netz" : "Kenne ich noch nicht") + '</h2>' +
        '<div class="sub">' + (k.art === "offline" ? "Sag mir, was es ist – beim nächsten Mal weiß ich's auch ohne Netz." : "Strichcode " + esc(k.code) + " ist in den offenen Produktdatenbanken nicht drin. Was ist es?") + '</div>' +
        '<input id="scName" type="text" placeholder="z. B. Spülmittel" autocomplete="off" enterkeyhint="done">' +
        '<div class="btns"><button data-sa="weg">Weiter scannen</button><button class="pri" data-sa="add">Auf die Liste</button></div>';
    }
    $s("scCard").innerHTML = h; $s("scCard").className = "box sc-card on";
    $s("scUnten").style.visibility = "hidden";
  }
  function karteZu() {
    karte = null; pause = false;
    if (!gebaut) return;
    $s("scCard").className = "box sc-card"; $s("scUnten").style.visibility = "";
  }
  function karteKlick(e) {
    var t = e.target, sn = null, sa = null;
    while (t && t !== $s("scCard") && t.getAttribute) { sn = sn || t.getAttribute("data-sn"); sa = sa || t.getAttribute("data-sa"); t = t.parentNode; }
    if (!karte) return;
    if (sn !== null && karte.art === "produkt") { karte.spec = $s("scSpec").value; karte.wahl = sn; zeichne(); return; }
    if (sa === "weg") { letzterT = Date.now(); karteZu(); return; }
    if (sa !== "add") return;
    var name, spec = "";
    if (karte.art === "produkt") { name = karte.wahl; spec = $s("scSpec").value.trim(); }
    else { name = $s("scName").value.trim(); if (!name) { $s("scName").focus(); return; } }
    var ergebnis = opt.hinzu ? opt.hinzu(name, spec, karte.art === "produkt") : null;
    name = ergebnis && ergebnis.name || name;
    merke(karte.code, karte.art === "produkt" ? { p: karte.p, name: name, spec: spec } : { name: name, spec: spec });
    letzterT = Date.now(); karteZu();
  }

  return { open: oeffnen, close: schliessen, _kandidaten: kandidaten, _ausText: ausText };
})();
