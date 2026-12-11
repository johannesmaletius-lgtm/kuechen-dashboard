# Küchen-Dashboard

- `index.html` – Dashboard fürs Küchen-iPad (Uhr, Wetter, Busse, Einkauf, Musik)
- `einkauf/` – Einkaufslisten-App fürs Handy (zum Home-Bildschirm hinzufügbar, funktioniert auch im Funkloch)

Die Einkaufsliste ist nur mit dem geheimen Einladungslink erreichbar.

Ideen aus [KitchenOwl](https://github.com/TomBursch/kitchenowl) (Open Source):
- Umfang des Artikelkatalogs (`shared/katalog.js`)
- Gang-Reihenfolge aus der Abhak-Reihenfolge lernen und "Passt dazu"-Vorschläge (`shared/lernen.js`)

Fürs Dashboard außerdem:
- Unwetterwarnungen des DWD über [Bright Sky](https://github.com/jdemaeyer/brightsky) (`shared/wetterplus.js`)
- Regen in den nächsten zwei Stunden, Pollen, UV und Luft über [Open-Meteo](https://github.com/open-meteo/open-meteo)
- Nachtmodus nach dem Vorbild von [MagicMirror²](https://github.com/MagicMirrorOrg/MagicMirror) (`shared/nacht.js`)
- Feiertage in Bayern, berechnet wie in [date-holidays](https://github.com/commenthol/date-holidays) (`shared/feiertage.js`)
