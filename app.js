const DATA_INDEX = "data/countries.json";
const DESTINATION_INDEX = "data/destinations.json";
const LEAFLET_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const LEAFLET_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const COUNTRY_POSTERS = {
  brazil: "assets/images/brazil_landscape_1778431496950.png",
  italy: "assets/images/italy_landscape_1778431298565.png",
  japan: "assets/images/japan_landscape_1778431082983.png",
  morocco: "assets/images/morocco_sahara_1778432585109.png",
  "new-zealand": "assets/images/new_zealand_landscape_1778432219680.png",
};
const CATEGORY_POSTERS = {
  architecture: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=900&q=75",
  beaches: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=75",
  city: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=900&q=75",
  cultural: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=900&q=75",
  mountains: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=75",
  natural: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=75",
  wildlife: "https://images.unsplash.com/photo-1474511320723-9a56873867b5?auto=format&fit=crop&w=900&q=75",
};

let countryCache;
let allDestinationCache;
const destinationCache = new Map();

document.addEventListener("DOMContentLoaded", () => {
  setupNav();
  setupSearchForms();
  setupNewsletter();
  setupDemoAuth();
  setupFooter();

  const page = document.body.dataset.page;
  if (page === "home") renderHomePage();
  if (page === "countries") renderCountriesPage();
  if (page === "country") renderCountryPage();
  if (page === "destination") renderDestinationPage();
  if (page === "map") renderMapExplorer();
  if (page === "search") renderSearchPage();
});

function setupNav() {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (!toggle || !links) return;

  toggle.addEventListener("click", () => {
    const isOpen = links.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });
}

function setupSearchForms() {
  document.querySelectorAll("[data-search-form]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = form.querySelector("input[type='search']");
      const query = input?.value.trim();
      if (query) window.location.href = `search.html?q=${encodeURIComponent(query)}`;
    });
  });
}

function setupNewsletter() {
  const form = document.querySelector("[data-newsletter]");
  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    form.innerHTML = `<p class="form-success">Thanks. You are on the Wandr update list.</p>`;
  });
}

function setupDemoAuth() {
  const form = document.querySelector("[data-auth-form]");
  if (!form) return;

  const status = form.querySelector("[data-auth-status]");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") || "traveller").trim();
    const style = String(data.get("travelStyle") || "travel").trim().toLowerCase();

    if (status) {
      status.textContent = `Demo account created for ${name}. Your ${style} profile is ready for this mockup only.`;
      status.classList.add("is-visible");
    }

    form.reset();
  });
}

function setupFooter() {
  const footer = document.querySelector("footer");
  if (!footer) return;

  footer.className = "site-footer";
  footer.innerHTML = `
    <div class="footer-grid">
      <div>
        <h3>Wandr</h3>
        <p>Interactive travel discovery with country guides, destination pages, map pins, and photo galleries.</p>
      </div>
      <div>
        <h4>Explore</h4>
        <a href="index.html">Home</a>
        <a href="countries.html">Countries</a>
        <a href="map.html">Map</a>
      </div>
      <div>
        <h4>Search</h4>
        <a href="search.html?q=beaches">Beaches</a>
        <a href="search.html?q=adventure">Adventure</a>
        <a href="search.html?q=cultural">Cultural sites</a>
      </div>
      <div>
        <h4>About</h4>
        <a href="about.html">About Wandr</a>
        <a href="auth.html">Create demo account</a>
        <a href="about.html#contact">Contact</a>
      </div>
    </div>
  `;
}

async function getCountries() {
  if (!countryCache) {
    const response = await fetch(DATA_INDEX, { cache: "no-store" });
    countryCache = await response.json();
  }
  return countryCache;
}

async function getCountryDestinations(countryId) {
  if (!destinationCache.has(countryId)) {
    const response = await fetch(`data/countries/${countryId}.json`, { cache: "no-store" });
    destinationCache.set(countryId, await response.json());
  }
  return destinationCache.get(countryId);
}

async function getAllDestinations() {
  if (!allDestinationCache) {
    const response = await fetch(DESTINATION_INDEX, { cache: "no-store" });
    allDestinationCache = await response.json();
  }
  return allDestinationCache;
}

async function renderHomePage() {
  const countries = await getCountries();
  const destinations = await getAllDestinations();
  const featuredIds = ["japan", "indonesia", "france", "italy"];
  const picks = ["fushimi-inari", "ubud-rice-terraces", "eiffel-tower", "grand-canyon"];

  renderCards(
    "#featured-countries",
    featuredIds
      .map((id) => countries.find((country) => country.id === id))
      .filter(Boolean)
      .map(countryCard),
  );

  renderCards(
    "#editor-picks",
    picks
      .map((id) => destinations.find((destination) => destination.id === id))
      .filter(Boolean)
      .map(destinationCard),
  );

  createLeafletMap("home-map", {
    center: [18, 18],
    zoom: 2,
    markers: destinations.filter((destination) => picks.includes(destination.id)),
  });
}

async function renderCountriesPage() {
  const countries = await getCountries();
  const destinationCounts = countDestinationsByCountry(await getAllDestinations());
  const regionSelect = document.querySelector("#continent-filter");
  const list = document.querySelector("#countries-list");
  const alphabet = document.querySelector("#alphabet-nav");

  if (!list || !alphabet || !regionSelect) return;

  alphabet.innerHTML = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    .split("")
    .map((letter) => `<a href="#letter-${letter}">${letter}</a>`)
    .join("");

  const render = () => {
    const region = regionSelect.value;
    const filtered = (region === "all" ? countries : countries.filter((country) => country.region === region)).map(
      (country) => withDestinationCount(country, destinationCounts),
    );
    const grouped = groupBy(filtered, (country) => country.name[0].toUpperCase());

    list.innerHTML = Object.keys(grouped)
      .sort()
      .map(
        (letter) => `
          <section class="country-group" id="letter-${letter}">
            <h2>${letter}</h2>
            <div class="card-grid">${grouped[letter].map(countryCard).join("")}</div>
          </section>
        `,
      )
      .join("");
  };

  regionSelect.addEventListener("change", render);
  render();
}

async function renderCountryPage() {
  const countryId = getParam("id") || "japan";
  const countries = await getCountries();
  const country = countries.find((item) => item.id === countryId);
  const destinations = country ? await getCountryDestinations(country.id) : [];
  const destinationCount = destinations.length;

  if (!country) {
    renderMissing("#country-root", "Country not found", "Try the countries directory instead.");
    return;
  }

  document.title = `${country.name} | Wandr`;
  document.querySelector("#country-root").innerHTML = `
    <section class="detail-hero">
      <img class="detail-flag" src="${country.flag}" alt="${escapeHtml(country.name)} flag" />
      <div>
        <p class="breadcrumb"><a href="countries.html">Countries</a> / ${escapeHtml(country.name)}</p>
        <h1>${escapeHtml(country.name)}</h1>
        <p>${escapeHtml(country.intro)}</p>
      </div>
    </section>
    <section class="fact-grid">
      ${fact("Capital", country.capital)}
      ${fact("Language", country.language || "Varies")}
      ${fact("Currency", country.currency || "Varies")}
      ${fact("Best time to visit", country.bestTime)}
    </section>
    <section class="section-block">
      <div class="section-heading left">
        <h2>Tourist destinations</h2>
        <p>Selected places to start exploring ${escapeHtml(country.name)}.</p>
      </div>
      <div class="card-grid">${destinations.map((destination) => destinationCard({ ...destination, countryId: country.id, countryName: country.name })).join("")}</div>
    </section>
    <section class="section-block">
      <div id="country-map" class="map large-map"></div>
    </section>
  `;

  createLeafletMap("country-map", {
    center: [country.lat, country.lng],
    zoom: destinationCount > 1 ? 5 : 6,
    markers: destinations.map((destination) => ({ ...destination, countryId: country.id, countryName: country.name })),
    fitMarkers: true,
  });
}

async function renderDestinationPage() {
  const destinationId = getParam("id") || "fushimi-inari";
  const countries = await getCountries();
  const destinations = await getAllDestinations();
  const destination = destinations.find((item) => item.id === destinationId);
  const country = destination ? countries.find((item) => item.id === destination.countryId) : null;
  const galleryImages = destination ? destinationGalleryImages(destination, destinations) : [];

  if (!destination || !country) {
    renderMissing("#destination-root", "Destination not found", "Try searching for another place.");
    return;
  }

  document.title = `${destination.name} | Wandr`;
  document.querySelector("#destination-root").innerHTML = `
    <section class="detail-hero">
      <div>
        <p class="breadcrumb"><a href="countries.html">Countries</a> / <a href="country.html?id=${country.id}">${escapeHtml(country.name)}</a></p>
        <h1>${escapeHtml(destination.name)}</h1>
        <p>${escapeHtml(destination.description)}</p>
      </div>
      <div class="rating-card">
        <span>Visitor rating</span>
        <strong>${Number(destination.rating).toFixed(1)}</strong>
      </div>
    </section>
    <section class="detail-grid">
      <article>
        <h2>Description</h2>
        <p>${escapeHtml(destination.description)}</p>
      </article>
      <article>
        <h2>Practical info</h2>
        <ul class="clean-list">
          <li><strong>Opening hours:</strong> ${escapeHtml(destination.openingHours)}</li>
          <li><strong>Entry fee:</strong> ${escapeHtml(destination.entryFee)}</li>
          <li><strong>Address:</strong> ${escapeHtml(destination.address)}</li>
        </ul>
      </article>
      <article>
        <h2>Nearby attractions</h2>
        <ul class="clean-list">${destination.nearby.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </article>
      <article>
        <h2>Tips from travellers</h2>
        <ul class="clean-list">${destination.tips.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </article>
    </section>
    <section class="section-block">
      <div id="destination-map" class="map large-map"></div>
    </section>
    <section class="section-block photo-gallery">
      <h2>Photo gallery</h2>
      <div>${galleryImages.map((image) => galleryImageCard(image, destination)).join("")}</div>
    </section>
  `;

  createLeafletMap("destination-map", {
    center: [destination.lat, destination.lng],
    zoom: 14,
    markers: [destination],
  });
}

async function renderMapExplorer() {
  const countries = await getCountries();
  const destinations = ensureCountryDestinationCoverage(await getAllDestinations(), countries);
  const categorySelect = document.querySelector("#map-category");
  let explorerMap;
  let layer;
  let visibleDestinations = [];

  const renderVisibleWorldMarkers = () => {
    if (!explorerMap || !layer) return;

    layer.clearLayers();
    visibleDestinations.forEach((destination) => {
      worldMarkerPositions(explorerMap, destination).forEach(([lat, lng]) => {
        L.marker([lat, lng])
          .bindPopup(`
            <strong>${escapeHtml(destination.name)}</strong><br />
            ${escapeHtml(destination.countryName)}<br />
            <a href="destination.html?id=${destination.id}">View details</a>
          `)
          .addTo(layer);
      });
    });
  };

  const draw = () => {
    const category = categorySelect.value;
    visibleDestinations = (
      category === "all" ? destinations : destinations.filter((destination) => destination.category === category)
    ).filter(hasValidCoordinates);

    if (!explorerMap) {
      explorerMap = L.map("explorer-map", { worldCopyJump: true }).setView([18, 18], 2);
      L.tileLayer(LEAFLET_TILE_URL, { maxZoom: 19, attribution: LEAFLET_ATTRIBUTION }).addTo(explorerMap);
      layer = L.layerGroup().addTo(explorerMap);
      explorerMap.on("moveend zoomend", renderVisibleWorldMarkers);
    }

    renderVisibleWorldMarkers();

    const countryCount = new Set(visibleDestinations.map((destination) => destination.countryId).filter(Boolean)).size;
    document.querySelector("#map-count").textContent = `${visibleDestinations.length} destinations shown across ${countryCount} countries`;
    if (visibleDestinations.length > 1) {
      explorerMap.fitBounds(L.latLngBounds(visibleDestinations.map((destination) => [destination.lat, destination.lng])), {
        padding: [48, 48],
      });
    } else if (visibleDestinations.length === 1) {
      explorerMap.setView([visibleDestinations[0].lat, visibleDestinations[0].lng], 8);
    }
  };

  categorySelect.addEventListener("change", draw);
  draw();
}

async function renderSearchPage() {
  const rawQuery = getParam("q") || "";
  const query = normalizeSearch(rawQuery);
  const countries = await getCountries();
  const destinations = await getAllDestinations();
  const formInput = document.querySelector("#search-page-input");
  const results = document.querySelector("#search-results");
  const label = document.querySelector("#search-label");

  if (formInput) formInput.value = rawQuery;

  const render = () => {
    const regions = checkedValues("continent-filter");
    const categories = checkedValues("category-filter");
    const ratings = checkedValues("rating-filter").map(Number);
    const minRating = ratings.length ? Math.max(...ratings) : 0;

    const countryResults = countries
      .filter((country) => includesText(searchableCountryText(country), query))
      .filter((country) => !regions.length || regions.includes(country.region))
      .map(countryCard);

    const destinationResults = destinations
      .filter((destination) => includesText(searchableDestinationText(destination), query))
      .filter((destination) => !regions.length || regions.includes(destination.countryRegion))
      .filter((destination) => !categories.length || categories.includes(destination.category))
      .filter((destination) => Number(destination.rating) >= minRating)
      .map(destinationCard);

    const cards = [...countryResults, ...destinationResults];
    label.textContent = rawQuery ? `Results for "${rawQuery}"` : "All searchable places";
    results.innerHTML = cards.length
      ? cards.join("")
      : `<div class="empty-state"><h2>Nothing found</h2><p>Try a country, city, region, season, or category such as Kyoto, Japan, hidden, cultural, or beach.</p></div>`;
  };

  document.querySelectorAll(".search-filter input").forEach((input) => input.addEventListener("change", render));
  render();
}

function createLeafletMap(elementId, options) {
  if (!window.L) return;

  const element = document.getElementById(elementId);
  if (!element) return;

  const map = L.map(element).setView(options.center, options.zoom);
  L.tileLayer(LEAFLET_TILE_URL, { maxZoom: 19, attribution: LEAFLET_ATTRIBUTION }).addTo(map);

  const markers = (options.markers || []).filter(hasValidCoordinates);
  const layer = L.layerGroup().addTo(map);
  markers.forEach((destination) => {
    L.marker([destination.lat, destination.lng])
      .bindPopup(`
        <strong>${escapeHtml(destination.name)}</strong><br />
        ${escapeHtml(destination.countryName || "")}<br />
        <a href="destination.html?id=${destination.id}">View details</a>
      `)
      .addTo(layer);
  });

  if (options.fitMarkers && markers.length > 1) {
    map.fitBounds(L.latLngBounds(markers.map((marker) => [marker.lat, marker.lng])), { padding: [40, 40] });
  }

  return map;
}

function ensureCountryDestinationCoverage(destinations, countries) {
  const coveredCountryIds = new Set(destinations.filter(hasValidCoordinates).map((destination) => destination.countryId));
  const fallbackDestinations = countries
    .filter((country) => !coveredCountryIds.has(country.id))
    .filter((country) => Number.isFinite(Number(country.lat)) && Number.isFinite(Number(country.lng)))
    .map((country) => ({
      id: `${country.id}-map-pin`,
      name: `${country.name} Travel Highlights`,
      lat: Number(country.lat),
      lng: Number(country.lng),
      category: "city",
      description: `A starter map pin for exploring tourist destinations in ${country.name}.`,
      rating: 4.2,
      openingHours: "Varies by attraction",
      entryFee: "Varies",
      address: `${country.capital}, ${country.name}`,
      tips: ["Use this as a starting point", "Check local travel details before visiting"],
      nearby: ["City center", "Local landmarks"],
      countryId: country.id,
      countryName: country.name,
      countryRegion: country.region,
      countryFlag: country.flag,
    }));

  return [...destinations, ...fallbackDestinations];
}

function hasValidCoordinates(destination) {
  const lat = Number(destination.lat);
  const lng = Number(destination.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
}

function worldMarkerPositions(map, destination) {
  const lat = Number(destination.lat);
  const lng = Number(destination.lng);
  const bounds = map.getBounds();
  const startCopy = Math.floor((bounds.getWest() - lng) / 360) - 1;
  const endCopy = Math.ceil((bounds.getEast() - lng) / 360) + 1;
  const positions = [];

  for (let copy = startCopy; copy <= endCopy; copy += 1) {
    positions.push([lat, lng + copy * 360]);
  }

  return positions;
}

function countDestinationsByCountry(destinations) {
  return destinations.reduce((counts, destination) => {
    counts.set(destination.countryId, (counts.get(destination.countryId) || 0) + 1);
    return counts;
  }, new Map());
}

function withDestinationCount(country, destinationCounts) {
  return {
    ...country,
    destinationCount: destinationCounts.get(country.id) || country.destinationCount || 0,
  };
}

function countryCard(country) {
  const count = Number(country.destinationCount) || 0;
  const label = count === 1 ? "destination" : "destinations";

  return `
    <a class="info-card country-card" href="country.html?id=${country.id}">
      <img src="${country.flag}" alt="${escapeHtml(country.name)} flag" />
      <div>
        <h3>${escapeHtml(country.name)}</h3>
        <p>${escapeHtml(country.region)} &middot; ${count} ${label}</p>
      </div>
    </a>
  `;
}
function destinationCard(destination) {
  const poster = destinationPosterUrl(destination);
  const posterFallback = CATEGORY_POSTERS[destination.category] || CATEGORY_POSTERS.city;
  const location = destination.countryName || destination.address || "Destination";
  const summary = destination.description ? `<p class="destination-summary">${escapeHtml(destination.description)}</p>` : "";
  const rating = Number(destination.rating);

  return `
    <a class="info-card destination-card" href="destination.html?id=${destination.id}">
      <div class="destination-poster">
        <img src="${escapeHtml(poster)}" alt="${escapeHtml(destination.name)} travel scene" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(posterFallback)}';" />
        <span class="category-badge">${escapeHtml(formatCategory(destination.category))}</span>
      </div>
      <div class="destination-card-body">
        <div class="destination-card-top">
          <h3>${escapeHtml(destination.name)}</h3>
          <div class="destination-rating" aria-label="${rating.toFixed(1)} out of 5 rating">
            <span class="rating-stars" aria-hidden="true">${ratingStars(rating)}</span>
            <strong>${rating.toFixed(1)}</strong>
          </div>
        </div>
        <p class="destination-location">${escapeHtml(location)}</p>
        ${summary}
      </div>
    </a>
  `;
}

function fact(label, value) {
  return `
    <article>
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value || "Not listed")}</strong>
    </article>
  `;
}

function renderCards(selector, cards) {
  const target = document.querySelector(selector);
  if (target) target.innerHTML = cards.join("");
}

function renderMissing(selector, title, message) {
  const target = document.querySelector(selector);
  if (target) {
    target.innerHTML = `<section class="empty-state page-empty"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p></section>`;
  }
}

function groupBy(items, getter) {
  return items.reduce((groups, item) => {
    const key = getter(item);
    groups[key] ||= [];
    groups[key].push(item);
    return groups;
  }, {});
}

function checkedValues(name) {
  return [...document.querySelectorAll(`input[name='${name}']:checked`)].map((input) => input.value);
}

function includesText(value, query) {
  const normalizedQuery = normalizeSearch(query);
  return !normalizedQuery || normalizeSearch(value).includes(normalizedQuery);
}

function searchableCountryText(country) {
  return [
    country.name,
    country.region,
    country.capital,
    country.language,
    country.currency,
    country.bestTime,
    country.intro,
    "country",
    "destination",
    "travel",
    country.bestTime ? "seasonal season best time" : "",
  ].join(" ");
}

function searchableDestinationText(destination) {
  return [
    destination.name,
    destination.countryName,
    destination.countryRegion,
    destination.category,
    formatCategory(destination.category),
    destination.description,
    destination.address,
    destination.openingHours,
    destination.entryFee,
    destination.tips,
    destination.nearby,
    destinationKeywordText(destination),
  ]
    .flat()
    .join(" ");
}

function destinationKeywordText(destination) {
  const category = normalizeSearch(destination.category);
  const keywords = ["destination", "travel", "tourist", "place"];

  if (category === "beaches") keywords.push("beach", "coast", "island", "summer");
  if (["mountains", "natural", "wildlife", "beaches"].includes(category)) {
    keywords.push("adventure", "outdoor", "nature", "scenic");
  }
  if (["cultural", "architecture", "city"].includes(category)) {
    keywords.push("culture", "heritage", "historic", "landmark");
  }
  if (Number(destination.rating) >= 4.7) keywords.push("popular", "top", "best", "featured");
  if (Number(destination.rating) < 4.7 || category === "natural") keywords.push("hidden", "gem", "quiet");
  if (String(destination.openingHours || "").toLowerCase().includes("seasonal") || category === "mountains") {
    keywords.push("seasonal", "season");
  }

  return keywords.join(" ");
}

function destinationPosterUrl(destination) {
  return (
    destination.image ||
    destination.poster ||
    COUNTRY_POSTERS[destination.countryId] ||
    CATEGORY_POSTERS[destination.category] ||
    CATEGORY_POSTERS.city
  );
}

function destinationGalleryImages(destination, destinations) {
  const sameCountryImages = destinations
    .filter((item) => item.countryId === destination.countryId)
    .map((item) => item.image || item.poster)
    .filter(isRemoteImageUrl);
  const categoryFallback = CATEGORY_POSTERS[destination.category] || CATEGORY_POSTERS.city;
  const fallbackImages = [
    categoryFallback,
    ...Object.values(CATEGORY_POSTERS),
  ].filter(isRemoteImageUrl);
  const destinationImages = [destination.image, destination.poster, ...(destination.gallery || [])].filter(isRemoteImageUrl);
  const images = [...destinationImages, ...sameCountryImages, ...fallbackImages];
  return [...new Set(images)].slice(0, 3);
}

function isRemoteImageUrl(url) {
  return /^https?:\/\//i.test(String(url || ""));
}

function galleryImageCard(image, destination) {
  const fallback = CATEGORY_POSTERS[destination.category] || CATEGORY_POSTERS.city;
  return `
    <figure>
      <img src="${escapeHtml(image)}" alt="${escapeHtml(destination.name)} travel photo" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(fallback)}';" />
      <figcaption>${escapeHtml(destination.name)}</figcaption>
    </figure>
  `;
}

function ratingStars(rating) {
  const rounded = Math.round(Number(rating));
  return Array.from({ length: 5 }, (_, index) => (index < rounded ? "&#9733;" : "&#9734;")).join("");
}

function formatCategory(category) {
  return String(category || "destination")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function normalizeSearch(value) {
  return String(value ?? "")
    .toLowerCase()
    .replaceAll("&", " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
