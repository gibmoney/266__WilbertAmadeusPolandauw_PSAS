const fs = require('fs');
const path = require('path');

const destinationsFile = path.join(__dirname, 'data', 'destinations.json');
const outFile = path.join(__dirname, 'data', 'map-destinations.json');

const destinations = JSON.parse(fs.readFileSync(destinationsFile, 'utf8'));

const allDestinations = destinations
  .filter(d => Number.isFinite(Number(d.lat)) && Number.isFinite(Number(d.lng)))
  .map(d => ({
    id: d.id,
    name: d.name,
    countryName: d.countryName,
    lat: Number(d.lat),
    lng: Number(d.lng),
    type: Number(d.rating) >= 4.7 ? 'popular' : 'hidden',
    category: d.category
  }));

fs.writeFileSync(outFile, JSON.stringify(allDestinations, null, 2));
console.log(`Extracted ${allDestinations.length} map destinations to ${outFile}`);
