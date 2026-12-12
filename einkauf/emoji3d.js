/* 3D-Emojis: Microsoft Fluent Emoji (MIT, github.com/microsoft/fluentui-emoji),
   als WebP aus @lobehub/fluent-emoji-3d (MIT). Ersetzt in der Einkaufs-App und im
   Dashboard die System-Emojis durch Bilder aus einkauf/emoji/. Unbekannte Emojis bleiben Text. */
var EMOJI3D = {"📰":"1f4f0","🚌":"1f68c","🎓":"1f393","🛒":"1f6d2","🗑️":"1f5d1","🗑":"1f5d1","🎵":"1f3b5","🍳":"1f373","🏠":"1f3e0","⛅":"26c5","🎧":"1f3a7","☀️":"2600","☀":"2600","🌙":"1f319","🌤️":"1f324","🌤":"1f324","☁️":"2601","☁":"2601","🌦️":"1f326","🌦":"1f326","🌧️":"1f327","🌧":"1f327","🌨️":"1f328","🌨":"1f328","❄️":"2744","❄":"2744","⛈️":"26c8","⛈":"26c8","🌡️":"1f321","🌡":"1f321","🌂":"1f302","💧":"1f4a7","🎉":"1f389","🥬":"1f96c","🥖":"1f956","🧀":"1f9c0","🥩":"1f969","🥫":"1f96b","☕":"2615","🧂":"1f9c2","🍫":"1f36b","🥤":"1f964","🧽":"1f9fd","🧴":"1f9f4","🍎":"1f34e","🍌":"1f34c","🍋":"1f34b","🍊":"1f34a","🍇":"1f347","🍓":"1f353","🫐":"1fad0","🍒":"1f352","🍐":"1f350","🍑":"1f351","🥝":"1f95d","🥭":"1f96d","🍍":"1f34d","🍈":"1f348","🍉":"1f349","🥥":"1f965","🌴":"1f334","🥑":"1f951","🍅":"1f345","🥒":"1f952","🥕":"1f955","🥔":"1f954","🍠":"1f360","🧅":"1f9c5","🧄":"1f9c4","🫑":"1fad1","🌶️":"1f336","🌶":"1f336","🥦":"1f966","🍄":"1f344","🍆":"1f346","🌽":"1f33d","🎃":"1f383","🫘":"1fad8","🌱":"1f331","🌿":"1f33f","🫒":"1fad2","🍞":"1f35e","🥨":"1f968","🥐":"1f950","🫓":"1fad3","🍔":"1f354","🌭":"1f32d","🍰":"1f370","🥛":"1f95b","🧈":"1f9c8","🥣":"1f963","🍮":"1f36e","🥚":"1f95a","🍕":"1f355","🍝":"1f35d","🥟":"1f95f","🍗":"1f357","🥓":"1f953","🐟":"1f41f","🦐":"1f990","🧊":"1f9ca","🧆":"1f9c6","🍟":"1f35f","🍦":"1f366","🍜":"1f35c","🍚":"1f35a","🫙":"1fad9","🍯":"1f36f","🥜":"1f95c","🍵":"1f375","🌾":"1f33e","🌮":"1f32e","🍖":"1f356","🌻":"1f33b","📜":"1f4dc","🍪":"1f36a","🍿":"1f37f","🐻":"1f43b","🍬":"1f36c","🍘":"1f358","🧇":"1f9c7","🧃":"1f9c3","🧋":"1f9cb","🍺":"1f37a","🍷":"1f377","🥂":"1f942","🍾":"1f37e","🍹":"1f379","🍸":"1f378","🥃":"1f943","♻️":"267b","♻":"267b","🧻":"1f9fb","🤧":"1f927","🧼":"1f9fc","🧺":"1f9fa","🚽":"1f6bd","📦":"1f4e6","🔋":"1f50b","💡":"1f4a1","🕯️":"1f56f","🕯":"1f56f","🔥":"1f525","🪴":"1fab4","🪥":"1faa5","🪒":"1fa92","⚪":"26aa","🌸":"1f338","🩹":"1fa79","💊":"1f48a","🎀":"1f380","📲":"1f4f2","🔔":"1f514","🤝":"1f91d","⭐":"2b50","⏳":"23f3","📋":"1f4cb","🔗":"1f517","🔌":"1f50c","🔦":"1f526","📷":"1f4f7"};
if (typeof document !== "undefined") (function () {
  var basis = ((document.currentScript && document.currentScript.src) || "").replace(/[^/]*$/, "") + "emoji/";
  var re = /(\p{Extended_Pictographic}(?!\uFE0E)(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?)*)/gu;
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, OPTION: 1, TITLE: 1 };
  function tausche(node) {
    if (node.parentNode.namespaceURI !== "http://www.w3.org/1999/xhtml") return;
    var t = node.nodeValue; re.lastIndex = 0;
    if (!re.test(t)) return;
    var teile = t.split(re), frag = document.createDocumentFragment(), geaendert = false;
    teile.forEach(function (s, i) {
      if (!s) return;
      var f = i % 2 ? EMOJI3D[s] || EMOJI3D[s.replace(/\uFE0F/g, "")] : null;
      if (f) {
        var img = document.createElement("img");
        img.className = "fe"; img.src = basis + f + ".webp"; img.alt = s; img.draggable = false; img.decoding = "async";
        frag.appendChild(img); geaendert = true;
      } else frag.appendChild(document.createTextNode(s));
    });
    if (geaendert) node.parentNode.replaceChild(frag, node);
  }
  function lauf(root) {
    if (root.nodeType === 3) { if (root.parentNode && !SKIP[root.parentNode.nodeName]) tausche(root); return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, liste = [];
    while ((n = w.nextNode())) if (!SKIP[n.parentNode.nodeName]) liste.push(n);
    liste.forEach(tausche);
  }
  function start() {
    lauf(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "characterData") lauf(m.target);
        else for (var i = 0; i < m.addedNodes.length; i++) lauf(m.addedNodes[i]);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
