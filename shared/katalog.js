/* Artikel-Katalog: Emoji + Gang im Supermarkt für bekannte Produkte.
   Umfang angelehnt an die Artikelvorlagen von KitchenOwl (Open Source, github.com/TomBursch/kitchenowl),
   Gänge und Emojis selbst sortiert. Format je Gang: "Name Emoji, Name Emoji, ..."
   Nur Emojis bis iOS 15, damit das iPad sie anzeigen kann.
   Unbekannte Artikel bekommen das Symbol ihres Gangs bzw. den Einkaufswagen. */
var KATEGORIEN = {
  obst: "Obst & Gemüse", brot: "Brot & Gebäck", kuehl: "Milch, Käse & Eier", fleisch: "Fleisch, Fisch & Veggie",
  tk: "Tiefkühl", vorrat: "Nudeln, Reis & Konserven", fruehstueck: "Frühstück, Kaffee & Tee", backen: "Öl, Gewürze & Backen",
  snacks: "Süßes & Snacks", getraenke: "Getränke", haushalt: "Haushalt", drogerie: "Drogerie & Gesundheit", sonst: "Sonstiges"
};
var KAT_EMOJI = {
  obst: "🥬", brot: "🥖", kuehl: "🧀", fleisch: "🥩", tk: "❄️", vorrat: "🥫", fruehstueck: "☕", backen: "🧂",
  snacks: "🍫", getraenke: "🥤", haushalt: "🧽", drogerie: "🧴", sonst: "🛒"
};
var KAT_REIHENFOLGE = ["obst","brot","kuehl","fleisch","tk","vorrat","fruehstueck","backen","snacks","getraenke","haushalt","drogerie","sonst"];

var KATALOG = (function () {
  var roh = {
    obst: "Äpfel 🍎, Bananen 🍌, Zitronen 🍋, Limetten 🍋, Orangen 🍊, Mandarinen 🍊, Clementinen 🍊, Grapefruit 🍊, Trauben 🍇, Erdbeeren 🍓, " +
      "Himbeeren 🍓, Heidelbeeren 🫐, Kirschen 🍒, Birnen 🍐, Pfirsiche 🍑, Nektarinen 🍑, Aprikosen 🍑, Pflaumen 🍑, Kiwi 🥝, Mango 🥭, " +
      "Ananas 🍍, Melone 🍈, Wassermelone 🍉, Kokosnuss 🥥, Datteln 🌴, Avocado 🥑, Tomaten 🍅, Cocktailtomaten 🍅, Gurke 🥒, Zucchini 🥒, " +
      "Salat 🥬, Eisbergsalat 🥬, Feldsalat 🥬, Rucola 🥬, Spinat 🥬, Babyspinat 🥬, Pak Choi 🥬, Weißkohl 🥬, Rotkohl 🥬, Wirsing 🥬, " +
      "Rosenkohl 🥬, Grünkohl 🥬, Chinakohl 🥬, Karotten 🥕, Kartoffeln 🥔, Süßkartoffeln 🍠, Zwiebeln 🧅, Rote Zwiebeln 🧅, Frühlingszwiebeln 🧅, Schalotten 🧅, " +
      "Knoblauch 🧄, Paprika 🫑, Spitzpaprika 🫑, Chili 🌶️, Brokkoli 🥦, Blumenkohl 🥦, Pilze 🍄, Champignons 🍄, Aubergine 🍆, Mais 🌽, " +
      "Lauch 🥬, Sellerie 🥬, Staudensellerie 🥬, Kohlrabi 🥬, Fenchel 🥬, Rote Bete 🥬, Radieschen 🥬, Spargel 🥬, Kürbis 🎃, Erbsen 🫘, " +
      "Bohnen 🫘, Ingwer 🌱, Kräuter 🌿, Basilikum 🌿, Petersilie 🌿, Schnittlauch 🌿, Koriander 🌿, Minze 🌿, Dill 🌿, Rosmarin 🌿, " +
      "Thymian 🌿, Suppengrün 🥕, Oliven 🫒, Sprossen 🌱",
    brot: "Brot 🍞, Vollkornbrot 🍞, Bauernbrot 🍞, Toast 🍞, Brötchen 🥖, Semmeln 🥖, Baguette 🥖, Ciabatta 🥖, Brezen 🥨, Croissants 🥐, " +
      "Laugengebäck 🥨, Knäckebrot 🍞, Fladenbrot 🫓, Tortillas 🫓, Wraps 🫓, Burgerbrötchen 🍔, Hot-Dog-Brötchen 🌭, Kuchen 🍰, Zwieback 🍞",
    kuehl: "Milch 🥛, H-Milch 🥛, Hafermilch 🥛, Sojamilch 🥛, Butter 🧈, Margarine 🧈, Käse 🧀, Gouda 🧀, Emmentaler 🧀, Bergkäse 🧀, " +
      "Parmesan 🧀, Geriebener Käse 🧀, Scheibenkäse 🧀, Feta 🧀, Hirtenkäse 🧀, Mozzarella 🧀, Burrata 🧀, Halloumi 🧀, Camembert 🧀, Ricotta 🧀, " +
      "Mascarpone 🧀, Frischkäse 🧀, Hüttenkäse 🧀, Joghurt 🥣, Griechischer Joghurt 🥣, Skyr 🥣, Quark 🥣, Pudding 🍮, Eier 🥚, Sahne 🥛, " +
      "Kochsahne 🥛, Schmand 🥣, Crème fraîche 🥣, Saure Sahne 🥣, Buttermilch 🥛, Kefir 🥛, Hummus 🥣, Tzatziki 🥣, Pesto 🌿, Obatzda 🧀, " +
      "Blätterteig 🥐, Pizzateig 🍕, Gnocchi 🥔, Spätzle 🍝, Maultaschen 🥟, Tortellini 🥟",
    fleisch: "Hähnchen 🍗, Hähnchenbrust 🍗, Putenbrust 🍗, Hackfleisch 🥩, Rindfleisch 🥩, Schweinefleisch 🥩, Steak 🥩, Schnitzel 🥩, Gulasch 🥩, Bratwurst 🌭, " +
      "Weißwürste 🌭, Wiener 🌭, Wurst 🌭, Leberkäse 🥩, Salami 🍕, Schinken 🥓, Speck 🥓, Schinkenwürfel 🥓, Aufschnitt 🥓, Fisch 🐟, " +
      "Lachs 🐟, Thunfisch 🐟, Garnelen 🦐, Tofu 🧊, Räuchertofu 🧊, Veggie-Hack 🌱, Falafel 🧆, Veggie-Aufschnitt 🌱",
    tk: "Pizza 🍕, TK-Gemüse 🥦, TK-Spinat 🥬, TK-Erbsen 🫘, TK-Beeren 🫐, Pommes 🍟, Kroketten 🥔, Fischstäbchen 🐟, Eis 🍦, Eiswürfel 🧊, " +
      "Rahmspinat 🥬, Kräuter TK 🌿, Brezen TK 🥨, Aufbackbrötchen 🥖",
    vorrat: "Nudeln 🍝, Spaghetti 🍝, Penne 🍝, Fusilli 🍝, Tagliatelle 🍝, Lasagneplatten 🍝, Glasnudeln 🍜, Mie-Nudeln 🍜, Reisnudeln 🍜, Ramen 🍜, " +
      "Reis 🍚, Basmatireis 🍚, Risottoreis 🍚, Couscous 🍚, Bulgur 🍚, Quinoa 🍚, Linsen 🫘, Rote Linsen 🫘, Kichererbsen 🫘, Kidneybohnen 🫘, " +
      "Weiße Bohnen 🫘, Mais Dose 🌽, Dosentomaten 🥫, Passierte Tomaten 🥫, Gehackte Tomaten 🥫, Tomatenmark 🥫, Tomatensoße 🥫, Kokosmilch 🥥, Thunfisch Dose 🐟, Brühe 🥣, " +
      "Gemüsebrühe 🥣, Suppe 🥫, Gewürzgurken 🥒, Sauerkraut 🥬, Apfelmus 🍎, Salsa 🫙, Currypaste 🫙, Sojasoße 🫙, Semmelbrösel 🍞, Kartoffelpüree 🥔, " +
      "Knödel 🥔, Fertiggericht 🥫",
    fruehstueck: "Müsli 🥣, Haferflocken 🥣, Cornflakes 🥣, Granola 🥣, Honig 🍯, Marmelade 🍓, Nutella 🍫, Erdnussbutter 🥜, Ahornsirup 🍯, Kaffee ☕, " +
      "Kaffeebohnen ☕, Espresso ☕, Kaffeepads ☕, Kapseln ☕, Tee 🍵, Früchtetee 🍵, Grüner Tee 🍵, Kakao ☕, Milchschaum ☕",
    backen: "Mehl 🌾, Zucker 🧂, Puderzucker 🧂, Brauner Zucker 🧂, Vanillezucker 🧂, Backpulver 🧂, Hefe 🧂, Speisestärke 🌾, Kakaopulver 🍫, Kuvertüre 🍫, " +
      "Salz 🧂, Pfeffer 🧂, Salz & Pfeffer 🧂, Gewürze 🧂, Paprikapulver 🧂, Currypulver 🧂, Kreuzkümmel 🧂, Zimt 🧂, Muskat 🧂, Oregano 🌿, " +
      "Chiliflocken 🌶️, Taco-Gewürz 🌮, Italienische Kräuter 🌿, Lorbeer 🌿, Öl 🫒, Olivenöl 🫒, Sonnenblumenöl 🫒, Rapsöl 🫒, Sesamöl 🫒, Essig 🫙, " +
      "Balsamico 🫙, Ketchup 🍅, Senf 🌭, Süßer Senf 🌭, Mayo 🥚, Remoulade 🥚, Grillsoße 🍖, Sriracha 🌶️, Tabasco 🌶️, Brühwürfel 🧂, " +
      "Nüsse 🥜, Mandeln 🥜, Walnüsse 🥜, Haselnüsse 🥜, Pinienkerne 🥜, Sonnenblumenkerne 🌻, Rosinen 🍇, Backpapier 📜, Gelatine 🧂, Sesam 🧂",
    snacks: "Schokolade 🍫, Kekse 🍪, Butterkekse 🍪, Chips 🥔, Tortilla-Chips 🌮, Erdnussflips 🥜, Salzstangen 🥨, Erdnüsse 🥜, Studentenfutter 🥜, Popcorn 🍿, " +
      "Gummibärchen 🐻, Süßigkeiten 🍬, Bonbons 🍬, Kaugummi 🍬, Müsliriegel 🍫, Reiswaffeln 🍘, Waffeln 🧇, Lebkuchen 🍪, Plätzchen 🍪, Marzipan 🍬",
    getraenke: "Wasser 💧, Sprudel 💧, Stilles Wasser 💧, Saft 🧃, Orangensaft 🧃, Apfelsaft 🧃, Apfelschorle 🧃, Cola 🥤, Spezi 🥤, Limo 🥤, " +
      "Eistee 🧋, Energy Drink 🥤, Sirup 🧃, Bier 🍺, Helles 🍺, Weißbier 🍺, Radler 🍺, Alkoholfreies Bier 🍺, Wein 🍷, Rotwein 🍷, " +
      "Weißwein 🥂, Rosé 🍷, Sekt 🍾, Prosecco 🍾, Aperol 🍹, Gin 🍸, Tonic 🥤, Wodka 🍸, Rum 🥃, Whisky 🥃, Glühwein 🍷, Pfand zurück ♻️",
    haushalt: "Klopapier 🧻, Küchenrolle 🧻, Taschentücher 🤧, Servietten 🧻, Spülmittel 🧴, Spülmaschinentabs 🧼, Spülmaschinensalz 🧂, Klarspüler 🧴, Schwämme 🧽, Spültücher 🧽, " +
      "Waschmittel 🧺, Weichspüler 🧺, Allzweckreiniger 🧴, Badreiniger 🧴, WC-Reiniger 🚽, Glasreiniger 🧴, Entkalker 🧴, Müllbeutel 🗑️, Biobeutel 🗑️, Gelbe Säcke 🗑️, " +
      "Alufolie 📦, Frischhaltefolie 📦, Gefrierbeutel 📦, Batterien 🔋, Glühbirne 💡, Kerzen 🕯️, Streichhölzer 🔥, Feuerzeug 🔥, Grillkohle 🔥, " +
      "Blumenerde 🪴, Klebeband 📦",
    drogerie: "Zahnpasta 🪥, Zahnbürste 🪥, Zahnseide 🪥, Mundspülung 🪥, Duschgel 🧴, Shampoo 🧴, Spülung 🧴, Seife 🧼, Handseife 🧼, Deo 🧴, " +
      "Bodylotion 🧴, Handcreme 🧴, Sonnencreme 🧴, Rasierer 🪒, Rasierschaum 🪒, Wattepads ⚪, Wattestäbchen ⚪, Tampons 🌸, Binden 🌸, Abschminktücher 🧴, " +
      "Pflaster 🩹, Ibuprofen 💊, Paracetamol 💊, Vitamine 💊, Hustenbonbons 🍬, Nasenspray 💊, Kondome 📦, Haargummis 🎀"
  };
  var out = [];
  KAT_REIHENFOLGE.forEach(function (kat) {
    if (!roh[kat]) return;
    roh[kat].split(", ").forEach(function (t) {
      var i = t.lastIndexOf(" ");
      out.push([t.slice(0, i), t.slice(i + 1), kat]);
    });
  });
  return out;
})();

/* Andere Wörter für dasselbe (klein geschrieben) */
var SYNONYME = {
  "apfel": "Äpfel", "banane": "Bananen", "zitrone": "Zitronen", "limette": "Limetten", "orange": "Orangen", "mandarine": "Mandarinen",
  "weintrauben": "Trauben", "erdbeere": "Erdbeeren", "blaubeeren": "Heidelbeeren", "birne": "Birnen", "tomate": "Tomaten",
  "cherrytomaten": "Cocktailtomaten", "salatgurke": "Gurke", "möhren": "Karotten", "möhre": "Karotten", "karotte": "Karotten",
  "rüebli": "Karotten", "kartoffel": "Kartoffeln", "erdäpfel": "Kartoffeln", "zwiebel": "Zwiebeln", "lauchzwiebeln": "Frühlingszwiebeln",
  "paprikaschote": "Paprika", "peperoni": "Chili", "chilischote": "Chili", "champignon": "Champignons", "zucchino": "Zucchini",
  "porree": "Lauch", "rote beete": "Rote Bete", "semmel": "Semmeln", "breze": "Brezen", "brezel": "Brezen", "brezn": "Brezen",
  "croissant": "Croissants", "toastbrot": "Toast", "ei": "Eier", "joghurt natur": "Joghurt", "sahne zum kochen": "Kochsahne",
  "schlagsahne": "Sahne", "creme fraiche": "Crème fraîche", "hähnchenfleisch": "Hähnchen", "huhn": "Hähnchen", "hühnchen": "Hähnchen",
  "hack": "Hackfleisch", "gehacktes": "Hackfleisch", "wiener würstchen": "Wiener", "würstchen": "Wiener", "weißwurst": "Weißwürste",
  "würste": "Wurst", "lachsfilet": "Lachs", "shrimps": "Garnelen", "pasta": "Nudeln", "spagetti": "Spaghetti", "lasagne": "Lasagneplatten",
  "basmati": "Basmatireis", "kokosnussmilch": "Kokosmilch", "paniermehl": "Semmelbrösel", "sojasauce": "Sojasoße", "tomatensauce": "Tomatensoße",
  "nudelsoße": "Tomatensoße", "marmelade": "Marmelade", "konfitüre": "Marmelade", "kaffeepulver": "Kaffee",
  "kakaopulver backen": "Kakaopulver", "pfefferkörner": "Pfeffer", "olivenoel": "Olivenöl", "oel": "Öl", "speiseöl": "Öl",
  "mayonnaise": "Mayo", "barbecuesoße": "Grillsoße", "bbq-soße": "Grillsoße", "schoko": "Schokolade", "schokolade zartbitter": "Schokolade",
  "haribo": "Gummibärchen", "chips paprika": "Chips", "mineralwasser": "Sprudel", "sprudelwasser": "Sprudel", "wasser mit kohlensäure": "Sprudel",
  "o-saft": "Orangensaft", "apfelschorle": "Apfelschorle", "limonade": "Limo", "fanta": "Limo", "sprite": "Limo", "spezi": "Spezi",
  "pils": "Bier", "weißbier": "Weißbier", "weizen": "Weißbier", "red bull": "Energy Drink", "toilettenpapier": "Klopapier",
  "wc-papier": "Klopapier", "küchenpapier": "Küchenrolle", "zewa": "Küchenrolle", "tempos": "Taschentücher", "tempo": "Taschentücher",
  "spüli": "Spülmittel", "geschirrspülmittel": "Spülmittel", "tabs": "Spülmaschinentabs", "spültabs": "Spülmaschinentabs",
  "schwamm": "Schwämme", "mülltüten": "Müllbeutel", "müllsäcke": "Müllbeutel", "gelber sack": "Gelbe Säcke", "alu": "Alufolie",
  "frischhaltefolie": "Frischhaltefolie", "zahncreme": "Zahnpasta", "deodorant": "Deo", "duschbad": "Duschgel", "sonnenmilch": "Sonnencreme",
  "ibu": "Ibuprofen", "schmerztabletten": "Ibuprofen", "pflaster": "Pflaster", "veggie hack": "Veggie-Hack", "sojahack": "Veggie-Hack"
};

var SCHNELL = ["Milch","Brot","Eier","Butter","Käse","Bananen","Tomaten","Nudeln","Kaffee","Klopapier","Joghurt","Äpfel","Zwiebeln","Brezen"];

/* ---------- Suche ---------- */
var KatalogIntern = (function () {
  function norm(s) {
    return String(s || "").trim().toLowerCase()
      .replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss").replace(/­/g, "")
      .replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u").replace(/[^a-z0-9& ]/g, " ").replace(/\s+/g, " ").trim();
  }
  /* einfache Grundform: Pluralendungen weg */
  function stamm(s) { return s.replace(/(en|n|e|s|er)$/, ""); }
  var exakt = {}, stammIdx = {}, namen = [];
  KATALOG.forEach(function (k, i) {
    var n = norm(k[0]); namen.push(n);
    if (exakt[n] === undefined) exakt[n] = i;
    var st = stamm(n); if (stammIdx[st] === undefined) stammIdx[st] = i;
  });
  var syn = {};
  Object.keys(SYNONYME).forEach(function (k) { syn[norm(k)] = SYNONYME[k].replace(/­/g, ""); });
  function index(name) {
    var n = norm(name);
    if (exakt[n] !== undefined) return exakt[n];
    if (syn[n]) { var z = norm(syn[n]); if (exakt[z] !== undefined) return exakt[z]; }
    var st = stamm(n);
    if (st.length > 2 && stammIdx[st] !== undefined) return stammIdx[st];
    return -1;
  }
  return { norm: norm, stamm: stamm, index: index, syn: syn, namen: namen, cache: {} };
})();

/* Eigene Zuordnungen (Gang/Emoji) für unbekannte Artikel, nur auf diesem Gerät */
var KatalogEigen = {
  KEY: "einkauf.eigen.v1",
  get: function () { try { return JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { return {}; } },
  set: function (name, kat) {
    var m = this.get(); m[KatalogIntern.norm(name)] = kat; KatalogIntern.cache = {};
    try { localStorage.setItem(this.KEY, JSON.stringify(m)); } catch (e) {}
  }
};

function katalogInfo(name) {
  var c = KatalogIntern.cache[name];
  if (!c) { c = katalogInfoNeu(name); KatalogIntern.cache[name] = c; }
  return { emoji: c.emoji, kat: c.kat, name: c.name };
}
function katalogInfoNeu(name) {
  var i = KatalogIntern.index(name);
  if (i >= 0) return { emoji: KATALOG[i][1], kat: KATALOG[i][2], name: KATALOG[i][0] };
  var eigen = KatalogEigen.get()[KatalogIntern.norm(name)];
  if (eigen && KATEGORIEN[eigen]) return { emoji: KAT_EMOJI[eigen], kat: eigen, name: null };
  // zusammengesetzte Wörter: "Bio-Milch", "Vollmilch", "Tomaten passiert"
  var n = KatalogIntern.norm(name), best = -1, bestLen = 0;
  for (var j = 0; j < KATALOG.length; j++) {
    var k = KatalogIntern.namen[j], st = KatalogIntern.stamm(k);
    if (k.length > 2 && k.length > bestLen && (n.indexOf(k) !== -1 || (st.length > 3 && n.indexOf(st) !== -1))) { best = j; bestLen = k.length; }
  }
  if (best >= 0) return { emoji: KATALOG[best][1], kat: KATALOG[best][2], name: null };
  return { emoji: "🛒", kat: "sonst", name: null };
}

/* Tippfehler-Abstand (Damerau-Levenshtein), bricht ab, sobald er größer als max wird */
function katalogAbstand(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  var d = [], i, j;
  for (i = 0; i <= a.length; i++) { d[i] = [i]; }
  for (j = 1; j <= b.length; j++) d[0][j] = j;
  for (i = 1; i <= a.length; i++) {
    var rowMin = 99;
    for (j = 1; j <= b.length; j++) {
      var c = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      if (d[i][j] < rowMin) rowMin = d[i][j];
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/* Treffer für die Eingabe, bester zuerst. extra = weitere Namen (z. B. schon mal gekaufte eigene Artikel). */
function katalogSuche(text, extra) {
  var n = KatalogIntern.norm(text);
  if (!n) return [];
  var seen = {}, res = [];
  function push(name, score) {
    var k = name.toLowerCase();
    if (seen[k]) { if (score > seen[k].s) seen[k].s = score; return; }
    seen[k] = { n: name, s: score }; res.push(seen[k]);
  }
  var roh = String(text).trim().toLowerCase();
  function score(name) {
    var x = KatalogIntern.norm(name);
    if (x === n) return 100;
    if (name.toLowerCase().indexOf(roh) === 0) return 85 - Math.min(name.length - roh.length, 20);
    if (x.indexOf(n) === 0) return 80 - Math.min(x.length - n.length, 20);
    if ((" " + x).indexOf(" " + n) !== -1) return 60;
    if (n.length >= 3 && x.indexOf(n) !== -1) return 40;
    // Tippfehler: "Jogurt", "Spagetti", "Tomatn" – ganzes Wort oder Wortanfang
    if (n.length >= 4) {
      var max = n.length >= 8 ? 2 : 1;
      if (katalogAbstand(n, x, max) <= max) return 35;
      if (x.length > n.length && katalogAbstand(n, x.slice(0, n.length), max) <= max) return 25;
    }
    return 0;
  }
  Object.keys(KatalogIntern.syn).forEach(function (s) { if (s.indexOf(n) === 0) push(KatalogIntern.syn[s], s === n ? 95 : 70); });
  (extra || []).forEach(function (name) { var s = score(name); if (s) push(name, s + 2); });
  KATALOG.forEach(function (k) { var s = score(k[0]); if (s) push(k[0], s); });
  res.sort(function (a, b) { return b.s - a.s || a.n.length - b.n.length; });
  return res.slice(0, 12).map(function (r) { return r.n; });
}

/* Eindeutiger Tippfehler bei einem ganzen Wort -> richtiger Katalogname, sonst null ("Jogurt" -> "Joghurt") */
function katalogKorrigiere(text) {
  var n = KatalogIntern.norm(text);
  if (n.length < 4 || KatalogIntern.index(text) >= 0) return null;
  var max = n.length >= 8 ? 2 : 1, best = null, bestD = 99, zweiter = 99;
  for (var i = 0; i < KATALOG.length; i++) {
    var d = katalogAbstand(n, KatalogIntern.namen[i], max);
    if (d < bestD) { zweiter = bestD; bestD = d; best = KATALOG[i][0]; } else if (d < zweiter) zweiter = d;
  }
  return bestD <= max && zweiter > bestD ? best : null;
}
