export type CharacterId =
  | 'julius'
  | 'adri'
  | 'geri'
  | 'rossy'
  | 'pak'
  | 'bicho'
  | 'miki'
  | 'albert'
  | 'more'
  | 'serch'
  | 'kik';

export type AttackBehavior =
  | 'venom_dart'
  | 'spit_glob'
  | 'spore_lob'
  | 'siren_pulse'
  | 'maple_shuriken'
  | 'shell_ricochet'
  | 'seismic_slab'
  | 'sonar_pierce'
  | 'pebble_gatling'
  | 'tennis_smash'
  | 'needle_spread';

export type SpecialBehavior =
  | 'venom_fan'
  | 'spit_barrage'
  | 'spore_nova'
  | 'siren_flash'
  | 'maple_barrage'
  | 'roly_roll'
  | 'rhino_charge'
  | 'tidal_wave'
  | 'burrow_pop'
  | 'grand_slam'
  | 'mega_puff';

export interface CharacterSpec {
  id: CharacterId;
  name: string;
  species: string;
  title: string;
  greeting: string;
  accentHex: string;
  secondaryHex: string;
  maxHp: number;
  moveSpeed: number;
  fireRate: number; // seconds between primary shots
  projectileSpeed: number;
  damage: number;
  projectileRadius: number;
  attackName: string;
  attackDesc: string;
  attackBehavior: AttackBehavior;
  specialName: string;
  specialDesc: string;
  specialBehavior: SpecialBehavior;
  specialCooldown: number;
}

export const CHARACTERS: CharacterSpec[] = [
  {
    id: 'julius',
    name: 'Julius',
    species: 'Scorpion',
    title: 'Venom Tail Striker',
    greeting: 'Hagas lo que hagas, quitate las bragas',
    accentHex: '#ea580c',
    secondaryHex: '#84cc16',
    maxHp: 105,
    moveSpeed: 9.6,
    fireRate: 0.34,
    projectileSpeed: 31,
    damage: 17,
    projectileRadius: 0.36,
    attackName: 'Venom Stinger Bolt',
    attackDesc: 'Launches acid-green venom darts that inflict brief poison burn.',
    attackBehavior: 'venom_dart',
    specialName: 'Pincer Shock-Snap',
    specialDesc: 'Unleashes a wide 3-bolt venomous spread fan.',
    specialBehavior: 'venom_fan',
    specialCooldown: 5.5,
  },
  {
    id: 'adri',
    name: 'Adri',
    species: 'Vila Camel',
    title: 'Pride of Vila Village',
    greeting: 'Soy el camello de Vila!',
    accentHex: '#d97706',
    secondaryHex: '#38bdf8',
    maxHp: 125,
    moveSpeed: 8.9,
    fireRate: 0.42,
    projectileSpeed: 27,
    damage: 21,
    projectileRadius: 0.48,
    attackName: 'Vila Spit Glob',
    attackDesc: 'Blasts bubbly foam globs from Vila with heavy knockback.',
    attackBehavior: 'spit_glob',
    specialName: 'Vila Fiesta Barrage',
    specialDesc: 'Rapid 5-glob burst that pushes rivals back across the arena.',
    specialBehavior: 'spit_barrage',
    specialCooldown: 6.0,
  },
  {
    id: 'geri',
    name: 'Geri',
    species: 'Magic Mushroom',
    title: 'Mystic Spore Sorcerer',
    greeting: 'Viva Milei, el orden y la ley',
    accentHex: '#9333ea',
    secondaryHex: '#22d3ee',
    maxHp: 115,
    moveSpeed: 8.8,
    fireRate: 0.5,
    projectileSpeed: 22,
    damage: 22,
    projectileRadius: 0.48,
    attackName: 'Mystic Spore Orb',
    attackDesc: 'Arcs glowing psychedelic spore pods that burst into a magic cloud.',
    attackBehavior: 'spore_lob',
    specialName: 'Psychedelic Spore Nova',
    specialDesc: 'Springs up and releases a 360-degree ring of 8 glowing magic spore bombs.',
    specialBehavior: 'spore_nova',
    specialCooldown: 6.5,
  },
  {
    id: 'rossy',
    name: 'Rossy',
    species: 'Police Pig',
    title: 'Precinct Patrol Officer',
    greeting: 'Aturis malfactor!',
    accentHex: '#2563eb',
    secondaryHex: '#f472b6',
    maxHp: 120,
    moveSpeed: 9.1,
    fireRate: 0.28,
    projectileSpeed: 34,
    damage: 15,
    projectileRadius: 0.34,
    attackName: 'Siren Pulse Blaster',
    attackDesc: 'Alternating red-and-blue stun bolts that slow fleeing rivals.',
    attackBehavior: 'siren_pulse',
    specialName: 'Patrol Flashbang Cone',
    specialDesc: 'Blasts a wide cone of shockwave rings that slow and shove foes.',
    specialBehavior: 'siren_flash',
    specialCooldown: 5.5,
  },
  {
    id: 'pak',
    name: 'Pak',
    species: 'Canadian Giraffe',
    title: 'Maple Sweater Marksman',
    greeting: "Je m'apelle miki es yo me llamo paco",
    accentHex: '#b91c1c',
    secondaryHex: '#facc15',
    maxHp: 110,
    moveSpeed: 9.5,
    fireRate: 0.38,
    projectileSpeed: 39,
    damage: 22,
    projectileRadius: 0.4,
    attackName: 'Maple Leaf Snipe',
    attackDesc: 'High-speed spinning maple leaves that deal crisp ranged damage.',
    attackBehavior: 'maple_shuriken',
    specialName: 'Northern Maple Volley',
    specialDesc: 'Whips his long neck to launch a precision 3-leaf maple burst.',
    specialBehavior: 'maple_barrage',
    specialCooldown: 5.5,
  },
  {
    id: 'bicho',
    name: 'Javi',
    species: 'Bicho Bola',
    title: 'Armored Ricochet Roller',
    greeting: 'Yo tengo 3 picinas',
    accentHex: '#4f46e5',
    secondaryHex: '#38bdf8',
    maxHp: 115,
    moveSpeed: 9.8,
    fireRate: 0.36,
    projectileSpeed: 30,
    damage: 18,
    projectileRadius: 0.42,
    attackName: 'Shell Ricochet Disc',
    attackDesc: 'Fires armored shell discs that bounce off arena bunkers and walls.',
    attackBehavior: 'shell_ricochet',
    specialName: 'Roly-Poly Turbo Roll',
    specialDesc: 'Curls into an armored sphere and rockets forward, smashing foes.',
    specialBehavior: 'roly_roll',
    specialCooldown: 6.0,
  },
  {
    id: 'miki',
    name: 'Miki',
    species: 'Rhino',
    title: 'Headbutt Horn Juggernaut',
    greeting: 'Este juego también me lo desgravo',
    accentHex: '#64748b',
    secondaryHex: '#f59e0b',
    maxHp: 155,
    moveSpeed: 8.4,
    fireRate: 0.48,
    projectileSpeed: 24,
    damage: 30,
    projectileRadius: 0.72,
    attackName: 'Horn Headbutt Smash',
    attackDesc: 'Lunges forward striking with a crushing headbutt & horn shockwave.',
    attackBehavior: 'seismic_slab',
    specialName: 'Rhino Stampede Charge',
    specialDesc: 'Charges forward head-first and slams an arena-shaking shockwave.',
    specialBehavior: 'rhino_charge',
    specialCooldown: 6.2,
  },
  {
    id: 'albert',
    name: 'Albert',
    species: 'US Bald Eagle',
    title: 'Stars & Stripes Swooper',
    greeting: 'Mi cuarto hijo se parecerá a mi!',
    accentHex: '#1d4ed8',
    secondaryHex: '#ef4444',
    maxHp: 105,
    moveSpeed: 10.3,
    fireRate: 0.3,
    projectileSpeed: 38,
    damage: 17,
    projectileRadius: 0.4,
    attackName: 'Star-Spangled Bolt',
    attackDesc: 'Launches piercing red-white-blue star bolts straight through rivals.',
    attackBehavior: 'sonar_pierce',
    specialName: 'Liberty Swoop Volley',
    specialDesc: 'Unleashes a wide 5-star patriotic fan while swooping swiftly back.',
    specialBehavior: 'tidal_wave',
    specialCooldown: 5.5,
  },
  {
    id: 'more',
    name: 'More',
    species: 'Meerkat (Suricato)',
    title: 'Desert Pebble Sprinter',
    greeting: 'Eyes on the lookout!',
    accentHex: '#b45309',
    secondaryHex: '#fbbf24',
    maxHp: 95,
    moveSpeed: 10.7,
    fireRate: 0.16,
    projectileSpeed: 35,
    damage: 9,
    projectileRadius: 0.26,
    attackName: 'Pebble Rapid Slingshot',
    attackDesc: 'Blistering rapid-fire stream of stinging desert pebbles.',
    attackBehavior: 'pebble_gatling',
    specialName: 'Burrow Ambush Pop',
    specialDesc: 'Darts forward in a sand burst and fires a 6-pebble spread.',
    specialBehavior: 'burrow_pop',
    specialCooldown: 5.0,
  },
  {
    id: 'serch',
    name: 'Serch',
    species: 'Racket Chicken (Gallina)',
    title: 'Court Smash Champion',
    greeting: 'Si quieres mi padre le mete el audio',
    accentHex: '#16a34a',
    secondaryHex: '#facc15',
    maxHp: 105,
    moveSpeed: 9.7,
    fireRate: 0.32,
    projectileSpeed: 36,
    damage: 19,
    projectileRadius: 0.34,
    attackName: 'Ace Tennis Smash',
    attackDesc: 'Whips a tennis racket to rocket bouncing neon tennis balls & smack close foes.',
    attackBehavior: 'tennis_smash',
    specialName: 'Grand Slam Volley',
    specialDesc: 'Launches 3 blazing topspin tennis balls that bounce with extra power.',
    specialBehavior: 'grand_slam',
    specialCooldown: 5.5,
  },
  {
    id: 'kik',
    name: 'Kik',
    species: 'Pufferfish (Pez Globo)',
    title: 'Spiky Balloon Bomber',
    greeting: 'Cuidado! Soy Fat-kik!',
    accentHex: '#eab308',
    secondaryHex: '#fb7185',
    maxHp: 125,
    moveSpeed: 9.0,
    fireRate: 0.44,
    projectileSpeed: 30,
    damage: 11,
    projectileRadius: 0.28,
    attackName: 'Triple Spine Volley',
    attackDesc: 'Puffs up and fires a tight 3-needle burst of golden spines.',
    attackBehavior: 'needle_spread',
    specialName: 'Mega Puff Detonation',
    specialDesc: 'Inflates huge and erupts 12 radial spines in every direction.',
    specialBehavior: 'mega_puff',
    specialCooldown: 6.0,
  },
];

export const CHARACTER_MAP: Record<CharacterId, CharacterSpec> = CHARACTERS.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<CharacterId, CharacterSpec>,
);
