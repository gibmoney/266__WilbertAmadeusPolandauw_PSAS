const fs = require('fs');
const path = require('path');

const countriesDir = path.join(__dirname, 'data', 'countries');

function capitalize(str) {
  return str.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function generateDestinations(countryName, count, existingIds) {
  const templates = [
    {
      id_suffix: 'national-museum',
      name: `National Museum of ${countryName}`,
      category: 'cultural',
      description: `A deep dive into the rich history and heritage of ${countryName}.`,
      rating: 4.5,
      openingHours: '9:00 AM - 5:00 PM',
      entryFee: 'Ticket required',
      address: `Central City, ${countryName}`,
      tips: ['Book tickets in advance', 'Guided tours available'],
      nearby: ['City Center', 'Main Square']
    },
    {
      id_suffix: 'historical-center',
      name: `Historical Center of ${countryName}`,
      category: 'city',
      description: `Explore the vibrant and historical heart of ${countryName}.`,
      rating: 4.6,
      openingHours: 'Open 24 hours',
      entryFee: 'Free',
      address: `Old Town, ${countryName}`,
      tips: ['Wear comfortable walking shoes', 'Great for photography'],
      nearby: ['Local Cafes', 'Boutique Shops']
    },
    {
      id_suffix: 'nature-reserve',
      name: `${countryName} Nature Reserve`,
      category: 'natural',
      description: `Discover the breathtaking natural beauty and wildlife of ${countryName}.`,
      rating: 4.8,
      openingHours: 'Sunrise to Sunset',
      entryFee: 'Park pass required',
      address: `National Park Area, ${countryName}`,
      tips: ['Bring binoculars', 'Stay on marked trails'],
      nearby: ['Visitor Center', 'Scenic Viewpoints']
    },
    {
      id_suffix: 'coastal-retreat',
      name: `${countryName} Coastal Retreat`,
      category: 'beach',
      description: `Relax and enjoy the stunning coastlines and pristine waters of ${countryName}.`,
      rating: 4.7,
      openingHours: 'Open 24 hours',
      entryFee: 'Free',
      address: `Coastal Region, ${countryName}`,
      tips: ['Bring sunscreen', 'Best visited during summer'],
      nearby: ['Seafood Restaurants', 'Promenade']
    }
  ];

  const newDests = [];
  let templateIndex = 0;

  while (newDests.length < count && templateIndex < templates.length) {
    const t = templates[templateIndex];
    const newId = `${countryName.toLowerCase().replace(/ /g, '-')}-${t.id_suffix}`;
    
    if (!existingIds.includes(newId)) {
      newDests.push({
        id: newId,
        name: t.name,
        lat: 0, // placeholder
        lng: 0, // placeholder
        category: t.category,
        description: t.description,
        rating: t.rating,
        openingHours: t.openingHours,
        entryFee: t.entryFee,
        address: t.address,
        tips: t.tips,
        nearby: t.nearby
      });
    }
    templateIndex++;
  }

  return newDests;
}

try {
  const files = fs.readdirSync(countriesDir);
  
  files.forEach(file => {
    if (!file.endsWith('.json')) return;
    
    const filePath = path.join(countriesDir, file);
    const countryName = capitalize(file.replace('.json', ''));
    
    let data = [];
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      data = JSON.parse(content);
    } catch (e) {
      console.error(`Error reading ${file}:`, e.message);
      return;
    }
    
    let modified = false;
    
    if (!Array.isArray(data)) {
      data = [];
    }

    // if user wants exactly 3 destinations
    if (data.length > 3) {
      data = data.slice(0, 3);
      modified = true;
    } else if (data.length < 3) {
      const existingIds = data.map(d => d.id);
      const missingCount = 3 - data.length;
      const newDests = generateDestinations(countryName, missingCount, existingIds);
      data = data.concat(newDests);
      modified = true;
    }
    
    if (modified) {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
      console.log(`Updated ${file} to have exactly 3 destinations.`);
    }
  });
  
  console.log("Done updating all country databases.");
} catch (err) {
  console.error("Failed to process countries directory:", err);
}
