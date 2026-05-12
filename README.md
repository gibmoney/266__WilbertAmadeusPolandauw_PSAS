# Wandr Travel Explorer

A basic static travel exploration website built with HTML, CSS, JavaScript, Leaflet, OpenStreetMap tiles, and local JSON files.

## Pages

- `index.html` - landing page with global search, featured countries, map preview, editor picks, feature highlights, and newsletter CTA.
- `countries.html` - A-Z directory of 195 countries with continent filtering.
- `country.html?id=japan` - dynamic country detail page.
- `destination.html?id=fushimi-inari` - dynamic destination detail page.
- `map.html` - full world map explorer.
- `search.html?q=kyoto` - search results with filters.
- `about.html` - static project and data notes.

## Data

Country metadata lives in `data/countries.json`. Each country has one destination
file in `data/countries/`, for example `data/countries/japan.json`.

## Run Locally

Serve the folder with a static local server:

```powershell
python -m http.server 5500
```

Then open `http://localhost:5500`.
