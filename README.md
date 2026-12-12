# Küchen-Dashboard

- `index.html` – Dashboard fürs Küchen-iPad (Uhr, Wetter, Busse, Einkauf, Musik)
- `einkauf/` – Einkaufslisten-App fürs Handy (zum Home-Bildschirm hinzufügbar, funktioniert auch im Funkloch)

Die Einkaufsliste ist nur mit dem geheimen Einladungslink erreichbar.

Ideen aus [KitchenOwl](https://github.com/TomBursch/kitchenowl) (Open Source):
- Umfang des Artikelkatalogs (`shared/katalog.js`)
- Gang-Reihenfolge aus der Abhak-Reihenfolge lernen und "Passt dazu"-Vorschläge (`shared/lernen.js`)

Strichcode-Scanner in der Handy-App (`einkauf/scanner.js`), wie bei Bring:
- Erkennung mit [barcode-detector](https://github.com/Sec-ant/barcode-detector) und [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) (MIT, liegt in `einkauf/vendor/`, Lizenzen in `LIZENZEN.txt`)
- Produktdaten aus [Open Food Facts](https://world.openfoodfacts.org), Open Beauty Facts und Open Products Facts; es wird nur die Strichcode-Nummer abgefragt

Aussehen der Handy-App:
- 3D-Emojis aus [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) von Microsoft (MIT, über [@lobehub/fluent-emoji-3d](https://github.com/lobehub/fluent-emoji)), liegen in `einkauf/emoji/`, werden von `einkauf/emoji3d.js` automatisch statt der System-Emojis gezeigt
- Symbole in den Knöpfen aus [Lucide](https://lucide.dev) (ISC)
- App-Icon und Startbildschirme (`einkauf/start/`) aus den Fluent-3D-Emojis auf einer Glasfläche im Glas-Stil zusammengesetzt

Fürs Dashboard außerdem:
- Unwetterwarnungen des DWD über [Bright Sky](https://github.com/jdemaeyer/brightsky) (`shared/wetterplus.js`)
- Regen in den nächsten zwei Stunden, Pollen, UV und Luft über [Open-Meteo](https://github.com/open-meteo/open-meteo)
- Ruhebildschirm (nach 30 Minuten ohne Berühren, nachts nach 2 Minuten): nur Uhrzeit und Datum, groß und abgedunkelt im Glas-Stil, Idee zum Nachtmodus von [MagicMirror²](https://github.com/MagicMirrorOrg/MagicMirror) (`shared/ruhe.js`, zum Ausprobieren `?ruhe` bzw. `?nacht`)
- Partikel-Kugel (`shared/kugel.js`): schwarzer Hintergrund mit langsam drehender Punkt-Kugel, pulsiert wie ein Herz und verformt sich wie eine sprechende Stimme; im Ruhebildschirm groß, jede Minute 55 s Kugel und 5 s Uhrzeit aus Punkten
- Feiertage in Bayern, berechnet wie in [date-holidays](https://github.com/commenthol/date-holidays) (`shared/feiertage.js`)
