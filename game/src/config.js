// Moonlit Tackle — data tables: species, spots, baits, gear, orders, feats.
// Every number the balance leans on lives here so a season patch is one file.

export const W = 1024;
export const H = 640;
export const WATER_Y = 318;

export const PHASES = [
  { id: 'dawn',  name: 'Dawn',  sky: ['#2b3a67', '#e88ca0', '#ffd9a0'], sun: '#ffdf9e', sunY: 250, light: 0.72 },
  { id: 'day',   name: 'Day',   sky: ['#3f8fd2', '#8fd0ee', '#dff6ff'], sun: '#fff3b0', sunY: 84,  light: 1.0 },
  { id: 'dusk',  name: 'Dusk',  sky: ['#31245e', '#b84a6e', '#ff9e5e'], sun: '#ffb36b', sunY: 262, light: 0.66 },
  { id: 'night', name: 'Night', sky: ['#060b26', '#12224d', '#1d3a63'], sun: '#f4f1de', sunY: 92,  light: 0.42 },
];

// depth: 0 surface, 1 mid, 2 deep. pull: how hard it fights. tell: nibble style.
export const SPECIES = [
  { id: 'sprat',    name: 'Lantern Sprat',   depth: 0, size: 0.5, pull: 0.35, coins: 6,   body: '#ffd166', fin: '#f4a261', spots: [0, 1],    phases: [0, 1, 2, 3], bait: 'crumb', rarity: 'common', tell: 'quick triple taps' },
  { id: 'perch',    name: 'Reed Perch',      depth: 1, size: 0.8, pull: 0.55, coins: 12,  body: '#7fc97f', fin: '#2e7d5b', spots: [0, 1],    phases: [0, 1, 2],    bait: 'worm',  rarity: 'common', tell: 'steady bobbing' },
  { id: 'koi',      name: 'Ember Koi',       depth: 0, size: 1.0, pull: 0.7,  coins: 26,  body: '#ff8c42', fin: '#d1495b', spots: [0],       phases: [0, 2],       bait: 'crumb', rarity: 'uncommon', tell: 'slow circling rise' },
  { id: 'eel',      name: 'Velvet Eel',      depth: 2, size: 1.1, pull: 0.85, coins: 30,  body: '#5e548e', fin: '#9f86c0', spots: [0, 2],    phases: [2, 3],       bait: 'worm',  rarity: 'uncommon', tell: 'one long drag' },
  { id: 'snapper',  name: 'Coral Snapper',   depth: 1, size: 1.0, pull: 0.8,  coins: 34,  body: '#ef476f', fin: '#ffd166', spots: [1, 2],    phases: [1, 2],       bait: 'shrimp', rarity: 'uncommon', tell: 'hard sideways knock' },
  { id: 'ray',      name: 'Moon Ray',        depth: 2, size: 1.5, pull: 1.15, coins: 58,  body: '#8ecae6', fin: '#219ebc', spots: [2],       phases: [3],          bait: 'shrimp', rarity: 'rare', tell: 'silent, then weight' },
  { id: 'pike',     name: 'Glass Pike',      depth: 1, size: 1.25, pull: 1.05, coins: 52, body: '#caf0f8', fin: '#00b4d8', spots: [0, 2],    phases: [0, 1],       bait: 'lure',  rarity: 'rare', tell: 'flash, pause, strike' },
  { id: 'catfish',  name: 'Old Mudwhisker',  depth: 2, size: 1.6, pull: 1.25, coins: 74,  body: '#6b705c', fin: '#3f4238', spots: [0, 2],    phases: [2, 3],       bait: 'worm',  rarity: 'rare', tell: 'sinks the float deep' },
  { id: 'tuna',     name: 'Comet Tuna',      depth: 1, size: 1.45, pull: 1.35, coins: 88,  body: '#4361ee', fin: '#4cc9f0', spots: [2],       phases: [1],          bait: 'lure',  rarity: 'rare', tell: 'line screams sideways' },
  { id: 'gilded',   name: 'Gilded Carp',     depth: 0, size: 1.2, pull: 0.95, coins: 120, body: '#f9c74f', fin: '#f3722c', spots: [0, 1],    phases: [0],          bait: 'crumb', rarity: 'legendary', tell: 'gold ripple, no nibble' },
  { id: 'ghost',    name: 'Ghost Sturgeon',  depth: 2, size: 1.9, pull: 1.6,  coins: 180, body: '#e0e1dd', fin: '#778da9', spots: [2],       phases: [3],          bait: 'shrimp', rarity: 'legendary', tell: 'the water goes still' },
  { id: 'boot',     name: 'Soggy Boot',      depth: 2, size: 0.7, pull: 0.2,  coins: 1,   body: '#7f5539', fin: '#5e503f', spots: [0, 1, 2], phases: [0, 1, 2, 3], bait: 'any',   rarity: 'junk', tell: 'dead weight' },
];

export const SPOTS = [
  { id: 'mangrove', name: 'Mangrove Shallows', depthMax: 1, blurb: 'Calm roots. Koi rise at dawn & dusk.', hue: '#1d7874' },
  { id: 'jetty',    name: 'Lantern Jetty',     depthMax: 2, blurb: 'Lamp light pulls sprat all night.', hue: '#b5651d' },
  { id: 'channel',  name: 'Deep Channel',      depthMax: 2, blurb: 'Big water. Big tempers. Moon rays.', hue: '#274690' },
];

export const BAITS = [
  { id: 'crumb',  name: 'Crumb',  cost: 0,  blurb: 'Surface nibblers love it' },
  { id: 'worm',   name: 'Worm',   cost: 2,  blurb: 'Perch, eel & old whiskers' },
  { id: 'shrimp', name: 'Shrimp', cost: 5,  blurb: 'Snapper, ray, ghost' },
  { id: 'lure',   name: 'Lure',   cost: 8,  blurb: 'Pike & comet tuna chase flash' },
];

export const GEAR = [
  { id: 'rod',  name: 'Rod',  tiers: ['Bamboo', 'Willow Flex', 'Carbon Arc', 'Moonbeam'], blurb: 'cast farther, bend deeper' },
  { id: 'reel', name: 'Reel', tiers: ['Hand spool', 'Brass clicker', 'Tide-drag', 'Star-drag'], blurb: 'reel faster, tension forgives' },
  { id: 'line', name: 'Line', tiers: ['Twine', 'Braided silk', 'Ghost braid', 'Diamond thread'], blurb: 'survive red-line surges' },
];
export const GEAR_COST = [0, 60, 140, 300];

export const ORDERS = [
  { text: 'Innkeeper: 3 fish before dark', kind: 'count', need: 3, reward: 30 },
  { text: 'Market stall: earn 90c of fish', kind: 'coins', need: 90, reward: 40 },
  { text: 'Collector: one rare or better', kind: 'rare', need: 1, reward: 60 },
  { text: 'Ferry crew: 5 fish, any size', kind: 'count', need: 5, reward: 45 },
  { text: 'Lantern keeper: a night catch', kind: 'night', need: 1, reward: 50 },
];

export const FEATS = [
  'First cast', 'Perfect hook', 'Ten in the log', 'Rare catch',
  'Legendary catch', 'Full dex page', 'Beat the order', 'Three-day streak',
];

export const DEPTH_NAMES = ['Surface', 'Mid-water', 'Deep'];
export const CASTS_PER_DAY = 12;
export const RARITY_RANK = { junk: 0, common: 1, uncommon: 2, rare: 3, legendary: 4 };
