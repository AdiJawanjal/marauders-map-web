export const HOUSES = [
  {
    id: 'crimson',
    name: 'House of Crimson Ember',
    motto: 'Daring & Chivalry',
    accent: '#8b1e1e',
    bgTint: 'rgba(139, 30, 30, 0.12)',
  },
  {
    id: 'emerald',
    name: 'House of Emerald Serpent',
    motto: 'Cunning & Ambition',
    accent: '#1b5e3a',
    bgTint: 'rgba(27, 94, 58, 0.12)',
  },
  {
    id: 'sapphire',
    name: 'House of Sapphire Quill',
    motto: 'Wit & Wisdom',
    accent: '#1e3a6e',
    bgTint: 'rgba(30, 58, 110, 0.12)',
  },
  {
    id: 'amber',
    name: 'House of Amber Hearth',
    motto: 'Loyalty & Steadfastness',
    accent: '#9a6515',
    bgTint: 'rgba(154, 101, 21, 0.14)',
  },
];

export const SPIRIT_ANIMALS = [
  { id: 'stag', name: 'Spectral Stag', footprint: 'hoof', trait: 'Swift & Noble' },
  { id: 'dog', name: 'Grim Hound', footprint: 'paw', trait: 'Fierce & Loyal' },
  { id: 'wolf', name: 'Moonlit Wolf', footprint: 'paw', trait: 'Pack Wanderer' },
  { id: 'owl', name: 'Barn Owl', footprint: 'talon', trait: 'Silent Watcher' },
  { id: 'cat', name: 'Midnight Cat', footprint: 'paw', trait: 'Clever & Nimble' },
  { id: 'phoenix', name: 'Ashen Phoenix', footprint: 'talon', trait: 'Radiant & Rare' },
  { id: 'fox', name: 'Copper Fox', footprint: 'paw', trait: 'Wily Explorer' },
  { id: 'marauder', name: 'Cloaked Traveler', footprint: 'boot', trait: 'Classic Steps' },
];

export const INK_COLORS = [
  { id: 'sepia', name: 'Quill Sepia', hex: '#2b1d12' },
  { id: 'crimson', name: 'Dragonblood Ink', hex: '#7f1d1d' },
  { id: 'indigo', name: 'Astral Indigo', hex: '#1e3a6e' },
  { id: 'forest', name: 'Forbidden Moss', hex: '#1d4d32' },
  { id: 'plum', name: 'Nightshade Plum', hex: '#4c1d57' },
  { id: 'bronze', name: 'Burnished Bronze', hex: '#7c4a12' },
];

export const RANDOM_ALIASES = [
  'Moony',
  'Padfoot',
  'Prongs',
  'Starling',
  'Thornquill',
  'Nightjar',
  'Vesper',
  'Bramble',
  'Ashenvale',
  'Rook',
  'Kestrel',
  'Silveroak',
];

export const DEMO_MARAUDERS_SEED = [
  {
    id: 'demo-remus',
    name: 'Remus Lupin',
    house: 'crimson',
    spiritAnimal: 'wolf',
    inkColor: '#2b1d12',
    bearingOffset: 0.4,
    speed: 0.000045,
    radius: 0.0028,
  },
  {
    id: 'demo-sirius',
    name: 'Sirius Black',
    house: 'crimson',
    spiritAnimal: 'dog',
    inkColor: '#1e3a6e',
    bearingOffset: 2.1,
    speed: 0.000058,
    radius: 0.0036,
  },
  {
    id: 'demo-minerva',
    name: 'Prof. McGonagall',
    house: 'emerald',
    spiritAnimal: 'cat',
    inkColor: '#1d4d32',
    bearingOffset: 3.9,
    speed: 0.000038,
    radius: 0.0022,
  },
  {
    id: 'demo-luna',
    name: 'Luna Lovegood',
    house: 'sapphire',
    spiritAnimal: 'owl',
    inkColor: '#4c1d57',
    bearingOffset: 5.2,
    speed: 0.000042,
    radius: 0.0031,
  },
];

export const DEFAULT_PROFILE = {
  name: 'Wandering Marauder',
  house: 'crimson',
  spiritAnimal: 'stag',
  inkColor: '#7f1d1d',
  sorted: false,
};

export function getHouseById(id) {
  return HOUSES.find((h) => h.id === id) || HOUSES[0];
}

export function getSpiritById(id) {
  return SPIRIT_ANIMALS.find((s) => s.id === id) || SPIRIT_ANIMALS[0];
}
