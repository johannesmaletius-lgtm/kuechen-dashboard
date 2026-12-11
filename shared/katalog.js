/* Artikel-Katalog: Emoji + Kategorie für bekannte Produkte.
   Unbekannte Artikel bekommen automatisch das Einkaufswagen-Symbol. */
var KATALOG = [
  // Obst & Gemüse
  ["Äpfel","🍎","obst"],["Bananen","🍌","obst"],["Zitronen","🍋","obst"],["Orangen","🍊","obst"],["Trauben","🍇","obst"],
  ["Erdbeeren","🍓","obst"],["Avocado","🥑","obst"],["Tomaten","🍅","obst"],["Gurke","🥒","obst"],["Salat","🥬","obst"],
  ["Karotten","🥕","obst"],["Kartoffeln","🥔","obst"],["Zwiebeln","🧅","obst"],["Knoblauch","🧄","obst"],["Paprika","🫑","obst"],
  ["Brokkoli","🥦","obst"],["Pilze","🍄","obst"],["Mais","🌽","obst"],["Kräuter","🌿","obst"],["Ingwer","🫚","obst"],
  // Brot & Backwaren
  ["Brot","🍞","brot"],["Brötchen","🥖","brot"],["Brezen","🥨","brot"],["Toast","🍞","brot"],["Croissants","🥐","brot"],
  // Kühlregal
  ["Milch","🥛","kuehl"],["Hafermilch","🥛","kuehl"],["Butter","🧈","kuehl"],["Käse","🧀","kuehl"],["Joghurt","🥣","kuehl"],
  ["Eier","🥚","kuehl"],["Sahne","🥛","kuehl"],["Quark","🥣","kuehl"],["Frischkäse","🧀","kuehl"],["Mozzarella","🧀","kuehl"],
  ["Schinken","🥓","kuehl"],["Wurst","🌭","kuehl"],["Hähnchen","🍗","kuehl"],["Hackfleisch","🥩","kuehl"],["Fisch","🐟","kuehl"],["Tofu","🧊","kuehl"],
  // Vorrat
  ["Nudeln","🍝","vorrat"],["Reis","🍚","vorrat"],["Mehl","🌾","vorrat"],["Zucker","🧂","vorrat"],["Salz","🧂","vorrat"],
  ["Öl","🫒","vorrat"],["Essig","🫙","vorrat"],["Tomatensoße","🥫","vorrat"],["Dosentomaten","🥫","vorrat"],["Müsli","🥣","vorrat"],
  ["Haferflocken","🥣","vorrat"],["Honig","🍯","vorrat"],["Marmelade","🍓","vorrat"],["Nutella","🍫","vorrat"],["Kaffee","☕","vorrat"],
  ["Tee","🍵","vorrat"],["Gewürze","🧂","vorrat"],["Brühe","🥣","vorrat"],
  // Getränke
  ["Wasser","💧","getraenke"],["Saft","🧃","getraenke"],["Bier","🍺","getraenke"],["Wein","🍷","getraenke"],["Cola","🥤","getraenke"],
  // Süßes & Snacks
  ["Schokolade","🍫","snacks"],["Chips","🥔","snacks"],["Kekse","🍪","snacks"],["Eis","🍦","snacks"],["Nüsse","🥜","snacks"],
  // Tiefkühl
  ["Pizza","🍕","tk"],["TK-Gemüse","🥦","tk"],["Pommes","🍟","tk"],
  // Haushalt & Drogerie
  ["Klopapier","🧻","haushalt"],["Küchenrolle","🧻","haushalt"],["Spülmittel","🧴","haushalt"],["Spülmaschinentabs","🧼","haushalt"],
  ["Waschmittel","🧺","haushalt"],["Müllbeutel","🗑️","haushalt"],["Alufolie","📦","haushalt"],["Batterien","🔋","haushalt"],
  ["Zahnpasta","🪥","haushalt"],["Duschgel","🧴","haushalt"],["Shampoo","🧴","haushalt"],["Deo","🧴","haushalt"],["Taschentücher","🤧","haushalt"]
  ,// für die Rezepte
  ["Penne","🍝","vorrat"],["Spaghetti","🍝","vorrat"],["Tortillas","🫓","brot"],["Kidneybohnen","🫘","vorrat"],["Passierte Tomaten","🥫","vorrat"],
  ["Tomatenmark","🥫","vorrat"],["Parmesan","🧀","kuehl"],["Geriebener Käse","🧀","kuehl"],["Schmand","🥣","kuehl"],["Basilikum","🌿","obst"],
  ["Staudensellerie","🥬","obst"],["Limetten","🍋","obst"],["Salsa","🫙","vorrat"],["Wodka","🍸","getraenke"],["Rotwein","🍷","getraenke"],
  ["Chiliflocken","🌶️","vorrat"],["Kreuzkümmel","🧂","vorrat"],["Oregano","🌿","vorrat"],["Taco-Gewürz","🌮","vorrat"],["Salz & Pfeffer","🧂","vorrat"]
];

var KATEGORIEN = {
  obst: "Obst & Gemüse", brot: "Brot & Gebäck", kuehl: "Kühlregal", vorrat: "Vorrat", getraenke: "Getränke",
  snacks: "Süßes & Snacks", tk: "Tiefkühl", haushalt: "Haushalt & Drogerie", sonst: "Sonstiges"
};
var KAT_REIHENFOLGE = ["obst","brot","kuehl","vorrat","getraenke","snacks","tk","haushalt","sonst"];

var SCHNELL = ["Milch","Brot","Eier","Butter","Käse","Bananen","Tomaten","Nudeln","Kaffee","Klopapier","Joghurt","Äpfel"];

function katalogInfo(name) {
  var n = String(name).trim().toLowerCase();
  for (var i = 0; i < KATALOG.length; i++) if (KATALOG[i][0].toLowerCase() === n) return { emoji: KATALOG[i][1], kat: KATALOG[i][2], name: KATALOG[i][0] };
  for (var j = 0; j < KATALOG.length; j++) {
    var k = KATALOG[j][0].toLowerCase();
    if (n.indexOf(k) !== -1 || (n.length > 3 && k.indexOf(n) === 0)) return { emoji: KATALOG[j][1], kat: KATALOG[j][2], name: null };
  }
  return { emoji: "🛒", kat: "sonst", name: null };
}
function katalogSuche(text) {
  var n = String(text).trim().toLowerCase();
  if (!n) return [];
  return KATALOG.filter(function (k) { return k[0].toLowerCase().indexOf(n) === 0; }).slice(0, 6).map(function (k) { return k[0]; });
}
