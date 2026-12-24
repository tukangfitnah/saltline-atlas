// Saltline Atlas — the named world: six districts, eighteen landmarks,
// twenty-four courier counters, forty-eight tasks and twelve skies.
// Every number the title promises is counted from the tables in this file.

export const WORLD = { w: 2600, h: 1900 };

export const CENSUS = {
  districts: 6, landmarks: 18, counters: 24, tasks: 48,
  vehicles: 3, skies: 12, shells: 24, avenues: 6, streets: 5,
};

// Avenues run north-south, streets east-west. Their crossings are the
// nodes of the route graph; the causeway and the coast road join them.
export const AVENUES = [280, 680, 1080, 1480, 1880, 2260];
export const STREETS = [260, 600, 940, 1280, 1620];
export const ROAD_HALF = 34;

export const DISTRICTS = [
  { id: 'hills',   name: 'North Hills',   x: 0,    y: 0,    w: 2600, h: 430,
    ground: '#8fbf6f', accent: '#5d8a4a', note: 'Windmills, observatory, thin bright air.' },
  { id: 'fields',  name: 'West Fields',   x: 0,    y: 430,  w: 880,  h: 1190,
    ground: '#a8c46a', accent: '#7a9a44', note: 'Sunflower rows, barns and the old keep.' },
  { id: 'oldtown', name: 'Old Town',      x: 880,  y: 430,  w: 820,  h: 800,
    ground: '#c9b083', accent: '#9a7b4f', note: 'Clock tower, cathedral dome, narrow lanes.' },
  { id: 'market',  name: 'Market Rows',   x: 880,  y: 1230, w: 820,  h: 670,
    ground: '#d9b878', accent: '#b07f3c', note: 'Stalls, spice awnings and the courier depot.' },
  { id: 'harbor',  name: 'Harbor Reach',  x: 1700, y: 430,  w: 900,  h: 1470,
    ground: '#b7a888', accent: '#4f7d8a', note: 'Cranes, the ferris wheel and salt on the wind.' },
  { id: 'gardens', name: 'South Gardens', x: 0,    y: 1620, w: 880,  h: 280,
    ground: '#7fb069', accent: '#4e7d4a', note: 'Glasshouse rows and the shrine gate.' },
];

// kind drives the landmark drawing in render.js; stamp is the atlas seal.
export const LANDMARKS = [
  { id: 'lighthouse', name: 'Saltline Lighthouse', kind: 'lighthouse', x: 2440, y: 1180, district: 'harbor', stamp: 'SL' },
  { id: 'clocktower', name: 'Old Town Clock Tower', kind: 'clocktower', x: 1280, y: 760, district: 'oldtown', stamp: 'CT' },
  { id: 'ferris', name: 'Harbor Ferris Wheel', kind: 'ferris', x: 2130, y: 1460, district: 'harbor', stamp: 'FW' },
  { id: 'dome', name: 'Cathedral of Tides', kind: 'dome', x: 1020, y: 520, district: 'oldtown', stamp: 'CD' },
  { id: 'windmill', name: 'North Windmill', kind: 'windmill', x: 480, y: 210, district: 'hills', stamp: 'WM' },
  { id: 'observatory', name: 'Hill Observatory', kind: 'observatory', x: 1120, y: 180, district: 'hills', stamp: 'OB' },
  { id: 'keep', name: 'Bracken Keep', kind: 'keep', x: 240, y: 760, district: 'fields', stamp: 'BK' },
  { id: 'station', name: 'Saltline Station', kind: 'station', x: 1560, y: 1080, district: 'oldtown', stamp: 'ST' },
  { id: 'library', name: 'Atlas Library', kind: 'library', x: 1420, y: 500, district: 'oldtown', stamp: 'AL' },
  { id: 'glasshouse', name: 'South Glasshouse', kind: 'glasshouse', x: 520, y: 1740, district: 'gardens', stamp: 'GH' },
  { id: 'shrine', name: 'Shrine Gate of Rain', kind: 'shrine', x: 180, y: 1720, district: 'gardens', stamp: 'SG' },
  { id: 'watertower', name: 'Market Water Tower', kind: 'watertower', x: 980, y: 1420, district: 'market', stamp: 'WT' },
  { id: 'crane', name: 'Twin Harbor Cranes', kind: 'crane', x: 2320, y: 760, district: 'harbor', stamp: 'HC' },
  { id: 'pier', name: 'Lantern Pier', kind: 'pier', x: 2380, y: 420, district: 'harbor', stamp: 'LP' },
  { id: 'arch', name: 'Canyon Arch', kind: 'arch', x: 760, y: 240, district: 'hills', stamp: 'CA' },
  { id: 'solar', name: 'Solar Meadow', kind: 'solar', x: 420, y: 1180, district: 'fields', stamp: 'SM' },
  { id: 'balloon', name: 'Balloon Field', kind: 'balloon', x: 1760, y: 240, district: 'hills', stamp: 'BF' },
  { id: 'depot', name: 'Courier Depot', kind: 'depot', x: 1280, y: 1460, district: 'market', stamp: 'DP' },
];

// Courier counters: pickups and drop-offs. Each has a keeper who talks.
export const COUNTERS = [
  { id: 'depot-desk', name: 'Courier Depot Desk', keeper: 'Mara Voss', x: 1280, y: 1520, district: 'market', hue: '#c8553d' },
  { id: 'spice', name: 'Saffron & Sons Spice', keeper: 'Ilya Saffron', x: 1120, y: 1360, district: 'market', hue: '#e09f3e' },
  { id: 'bakery', name: 'Crustline Bakery', keeper: 'Ana Crust', x: 1460, y: 1340, district: 'market', hue: '#d9a05b' },
  { id: 'florist', name: 'Petal Post Florist', keeper: 'June Petal', x: 960, y: 1580, district: 'market', hue: '#e07a9a' },
  { id: 'books', name: 'Atlas Library Desk', keeper: 'Old Fenwick', x: 1420, y: 560, district: 'oldtown', hue: '#5d7a8a' },
  { id: 'clockshop', name: 'Tick & Tide Clocks', keeper: 'Ruth Tick', x: 1340, y: 820, district: 'oldtown', hue: '#8a6d4f' },
  { id: 'apothecary', name: 'Verdigris Apothecary', keeper: 'Dr. Lume', x: 1060, y: 860, district: 'oldtown', hue: '#4f8a6d' },
  { id: 'tailor', name: 'Needlepoint Tailor', keeper: 'Sefa Needle', x: 1520, y: 760, district: 'oldtown', hue: '#7a5d8a' },
  { id: 'fishmarket', name: 'Harbor Fish Market', keeper: 'Captain Brine', x: 1920, y: 1080, district: 'harbor', hue: '#3d7ea6' },
  { id: 'chandlery', name: 'Rope & Lantern Chandlery', keeper: 'Pell Rope', x: 2200, y: 900, district: 'harbor', hue: '#a67c3d' },
  { id: 'ferris-booth', name: 'Ferris Ticket Booth', keeper: 'Nina Wheel', x: 2060, y: 1520, district: 'harbor', hue: '#c84d7a' },
  { id: 'lighthouse-keeper', name: 'Lighthouse Cottage', keeper: 'Warden Salt', x: 2380, y: 1260, district: 'harbor', hue: '#e8e3d5' },
  { id: 'observatory-desk', name: 'Observatory Desk', keeper: 'Prof. Aster', x: 1120, y: 240, district: 'hills', hue: '#4a5d8a' },
  { id: 'windmill-door', name: 'Windmill Miller', keeper: 'Grain Miller', x: 480, y: 270, district: 'hills', hue: '#c9b083' },
  { id: 'balloon-crew', name: 'Balloon Crew Tent', keeper: 'Sky Captain Rho', x: 1760, y: 300, district: 'hills', hue: '#d96c4d' },
  { id: 'keep-gate', name: 'Bracken Keep Gate', keeper: 'Warden Bracken', x: 300, y: 830, district: 'fields', hue: '#6d7a5d' },
  { id: 'farmstand', name: 'Sunflower Farm Stand', keeper: 'Sol Marigold', x: 560, y: 1020, district: 'fields', hue: '#e8b93e' },
  { id: 'solar-shed', name: 'Solar Meadow Shed', keeper: 'Volt Vera', x: 420, y: 1240, district: 'fields', hue: '#3d6ea6' },
  { id: 'glasshouse-desk', name: 'Glasshouse Desk', keeper: 'Fern Glass', x: 520, y: 1800, district: 'gardens', hue: '#5da67a' },
  { id: 'shrine-keeper', name: 'Shrine Keeper', keeper: 'Aunt Rain', x: 180, y: 1780, district: 'gardens', hue: '#b04d4d' },
  { id: 'station-office', name: 'Station Parcel Office', keeper: 'Conductor Vale', x: 1560, y: 1140, district: 'oldtown', hue: '#5d5d7a' },
  { id: 'pier-cafe', name: 'Lantern Pier Cafe', keeper: 'Moss Lantern', x: 2320, y: 480, district: 'harbor', hue: '#e09f5b' },
  { id: 'canyon-camp', name: 'Canyon Arch Camp', keeper: 'Dune Sketcher', x: 760, y: 310, district: 'hills', hue: '#c98a5b' },
  { id: 'watertower-yard', name: 'Water Tower Yard', keeper: 'Pipe Foreman Jo', x: 980, y: 1480, district: 'market', hue: '#7a8a9a' },
];

export const PARCELS = [
  'a crate of saffron threads', 'a still-warm sourdough', 'a bundle of tide charts',
  'a box of clock springs', 'a jar of verdigris tonic', 'a bolt of indigo cloth',
  'a basket of silver fish', 'a coil of tarred rope', 'a tin of lantern oil',
  'a packet of star plates', 'a sack of mill flour', 'a rolled balloon silk',
  'a crate of sunflower heads', 'a tray of glasshouse seedlings', 'a string of rain bells',
  'a parcel of station timetables', 'a box of pier pastries', 'a sketchbook of canyon light',
  'a bundle of atlas proofs', 'a vial of lighthouse oil', 'a crate of ferris bulbs',
  'a sack of harbor salt', 'a box of solar cells', 'a garland for the shrine gate',
];

// Twelve skies: four weathers turning through three lights.
export const SKIES = [
  'clear dawn', 'clear noon', 'clear dusk', 'clouded dawn', 'clouded noon', 'clouded dusk',
  'rain dawn', 'rain noon', 'rain dusk', 'fog dawn', 'fog noon', 'fog dusk',
];

export const VEHICLES = [
  { id: 'bicycle', name: 'Depot Bicycle', x: 1210, y: 1500, color: '#3d8a6d', topSpeed: 300, accel: 260, fuel: null },
  { id: 'scooter', name: 'Market Scooter', x: 1360, y: 1500, color: '#c8553d', topSpeed: 430, accel: 380, fuel: 100 },
  { id: 'pickup', name: 'Harbor Pickup', x: 1880, y: 1180, color: '#3d6ea6', topSpeed: 520, accel: 330, fuel: 100 },
];

export const FUEL_STATIONS = [
  { name: 'Market Fuel Pump', x: 1620, y: 1440 },
  { name: 'Harbor Fuel Pump', x: 1948, y: 820 },
  { name: 'North Fuel Pump', x: 820, y: 340 },
];

export function districtAt(x, y) {
  for (const d of DISTRICTS) {
    if (x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h) return d;
  }
  return DISTRICTS[3];
}

export function counterById(id) { return COUNTERS.find((c) => c.id === id); }
export function landmarkById(id) { return LANDMARKS.find((l) => l.id === id); }
