const fs = require("fs");
const https = require("https");
const path = require("path");

const rootDir = __dirname;
const destinationsFile = path.join(rootDir, "data", "destinations.json");
const countriesDir = path.join(rootDir, "data", "countries");
const cacheFile = path.join(rootDir, "data", "image-cache.json");
const unresolvedFile = path.join(rootDir, "data", "image-unresolved.json");
const requestDelayMs = 250;

const COUNTRY_POSTER_IMAGES = {
  brazil: "assets/images/brazil_landscape_1778431496950.png",
  italy: "assets/images/italy_landscape_1778431298565.png",
  japan: "assets/images/japan_landscape_1778431082983.png",
  morocco: "assets/images/morocco_sahara_1778432585109.png",
  "new-zealand": "assets/images/new_zealand_landscape_1778432219680.png",
};

const MANUAL_IMAGES = {
  "ubud-rice-terraces":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/Rice_terraces%2C_Ubud%2C_Bali.jpg/960px-Rice_terraces%2C_Ubud%2C_Bali.jpg",
  "borobudur-temple": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/Pradaksina.jpg/1024px-Pradaksina.jpg",
  "komodo-national-park":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Komodo_Islands.jpg/960px-Komodo_Islands.jpg",
  "pink-beach-komodo":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Pink_Beach%2C_Padar_Island%2C_Komodo_National_Park.jpg/960px-Pink_Beach%2C_Padar_Island%2C_Komodo_National_Park.jpg",
  "sydney-opera-house":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/Sydney_Opera_House_Sails.jpg/960px-Sydney_Opera_House_Sails.jpg",
  "christ-the-redeemer":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/Cristo_Redentor_-_Rio_de_Janeiro%2C_Brasil.jpg/960px-Cristo_Redentor_-_Rio_de_Janeiro%2C_Brasil.jpg",
  "eiffel-tower":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/Tour_Eiffel_Wikimedia_Commons.jpg/640px-Tour_Eiffel_Wikimedia_Commons.jpg",
  "mount-fuji":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Mount_Fuji_from_Hotel_Mt_Fuji_1999-11-13.jpg/960px-Mount_Fuji_from_Hotel_Mt_Fuji_1999-11-13.jpg",
  "grand-canyon":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/USA_09847_Grand_Canyon_Luca_Galuzzi_2007.jpg/960px-USA_09847_Grand_Canyon_Luca_Galuzzi_2007.jpg",
};

const manualByName = new Map(
  Object.entries(MANUAL_IMAGES).map(([id, image]) => [normalizeKey(id.replaceAll("-", " ")), image]),
);

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeJson(file, data) {
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getJson(url, retries = 3) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await getJsonOnce(url);
    } catch (error) {
      lastError = error;
      if (attempt < retries) await sleep(2500 * (attempt + 1));
    }
  }
  throw lastError;
}

function getJsonOnce(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { "User-Agent": "WandrTravelApp/1.0 (local image population)" } }, (response) => {
        let data = "";
        response.on("data", (chunk) => {
          data += chunk;
        });
        response.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch (error) {
            reject(new Error(`Invalid JSON from ${url}: ${error.message}; response=${data.slice(0, 120)}`));
          }
        });
      })
      .on("error", reject);
  });
}

function wikiUrl(endpoint, params) {
  const searchParams = new URLSearchParams({ format: "json", origin: "*", ...params });
  return `${endpoint}?${searchParams.toString()}`;
}

async function wikipediaImage(query) {
  if (process.env.USE_WIKIPEDIA_API !== "1") return null;
  const url = wikiUrl("https://en.wikipedia.org/w/api.php", {
    action: "query",
    generator: "search",
    gsrsearch: query,
    gsrlimit: "1",
    prop: "pageimages",
    piprop: "thumbnail|original",
    pithumbsize: "960",
  });
  let json;
  try {
    json = await getJson(url);
  } catch {
    return null;
  }
  const page = Object.values(json.query?.pages || {})[0];
  return page?.thumbnail?.source || page?.original?.source || null;
}

async function commonsImage(query) {
  const url = wikiUrl("https://commons.wikimedia.org/w/api.php", {
    action: "query",
    generator: "search",
    gsrsearch: query,
    gsrnamespace: "6",
    gsrlimit: "1",
    prop: "imageinfo",
    iiprop: "url",
    iiurlwidth: "960",
  });
  let json;
  try {
    json = await getJson(url);
  } catch {
    return null;
  }
  const page = Object.values(json.query?.pages || {})[0];
  return page?.imageinfo?.[0]?.thumburl || page?.imageinfo?.[0]?.url || null;
}

function normalizeKey(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function cityHighlightQuery(destination) {
  return `${destination.name.replace(/\s+City Highlights$/i, "")}, ${destination.countryName || ""}`.trim();
}

function queriesFor(destination) {
  if (destination.id && MANUAL_IMAGES[destination.id]) return [];
  if (manualByName.has(normalizeKey(destination.name))) return [];

  const country = destination.countryName || destination.country || "";
  const baseName = destination.name || "";
  const queries = [];

  if (/City Highlights$/i.test(baseName)) {
    queries.push(cityHighlightQuery(destination));
  } else {
    queries.push(`${baseName} ${country}`.trim());
    queries.push(baseName);
  }

  if (destination.address) queries.push(`${destination.address} ${country}`.trim());
  return [...new Set(queries.filter(Boolean))];
}

async function resolveImage(destination, cache, unresolved) {
  if (destination.image || destination.poster) return destination.image || destination.poster;
  if (destination.id && MANUAL_IMAGES[destination.id]) return MANUAL_IMAGES[destination.id];
  const manualNameImage = manualByName.get(normalizeKey(destination.name));
  if (manualNameImage) return manualNameImage;
  if (COUNTRY_POSTER_IMAGES[destination.countryId]) return COUNTRY_POSTER_IMAGES[destination.countryId];

  const queries = queriesFor(destination);
  for (const query of queries) {
    if (!(query in cache)) {
      cache[query] = (await wikipediaImage(query)) || (await commonsImage(query));
      await sleep(requestDelayMs);
    }
    if (cache[query]) return cache[query];
  }

  unresolved.push({
    id: destination.id,
    name: destination.name,
    countryName: destination.countryName,
    category: destination.category,
    attemptedQueries: queries,
  });
  return null;
}

async function populateList(items, cache, unresolved) {
  let updated = 0;
  for (const destination of items) {
    const image = await resolveImage(destination, cache, unresolved);
    if (image && destination.image !== image) {
      destination.image = image;
      updated += 1;
    }
  }
  return updated;
}

async function main() {
  const cache = fs.existsSync(cacheFile) ? readJson(cacheFile) : {};
  const unresolved = [];

  const destinations = readJson(destinationsFile);
  const destinationUpdates = await populateList(destinations, cache, unresolved);
  writeJson(destinationsFile, destinations);

  let countryUpdates = 0;
  for (const file of fs.readdirSync(countriesDir).filter((name) => name.endsWith(".json"))) {
    const fullPath = path.join(countriesDir, file);
    const items = readJson(fullPath);
    countryUpdates += await populateList(items, cache, unresolved);
    writeJson(fullPath, items);
  }

  writeJson(cacheFile, cache);
  writeJson(unresolvedFile, unresolved);

  console.log(`Updated ${destinationUpdates} destination index records.`);
  console.log(`Updated ${countryUpdates} country destination records.`);
  console.log(`Unresolved image records: ${unresolved.length}.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
