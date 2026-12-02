// The Frostmoon rules the server needs to check a character sheet.
// Keep these lists in step with character.html on the front end.

export const STATS = ['str', 'dex', 'con', 'wis', 'int', 'cha'];

export const SKILLS = {
  str: ['Athletics', 'Maintenance'],
  dex: ['Acrobatics', 'Sleight of Hand', 'Stealth', 'Operate Vehicle'],
  wis: ['Animal Handling', 'Insight', 'Medicine', 'Perception', 'Survival'],
  int: ['Arcana', 'History', 'Investigation', 'Nature', 'Religion'],
  cha: ['Deception', 'Intimidation', 'Performance', 'Persuasion'],
};
export const ALL_SKILLS = Object.values(SKILLS).flat();

// armor is the heaviest class the role can wear: 1 Light, 2 Medium, 3 Heavy
export const ARMOR = ['Light', 'Medium', 'Heavy'];
export const ROLES = {
  Frontline: { armor: 3 },
  Support: { armor: 1 },
  Martial: { armor: 2 },
  Agile: { armor: 1 },
  Magic: { armor: 1 },
  Charmer: { armor: 1 },
};

export const RACES = {
  'Hyur': { lifeSlots: 3 },
  'Elezen': {},
  'Miqo’te': {},
  'Lalafell': {},
  'Roegadyn': {},
  'Au Ra': {},
  'Viera': {},
  'Hrothgar': { armorBonus: 1 },
  'Garlean Pureblood': { noRole: 'Magic' },
  'Lupin': {},
};

// needsPick marks professions that grant a skill of the player's choice
export const LIFE_PROFESSIONS = {
  'Devotee of the Twelve': { needsPick: true },
  'Archeologist': {}, 'The Bloodsands Fighter': {}, 'Charlatan': {}, 'Grand Company Guard': {},
  'Scholar': {}, 'Sharlyan Graduate': {}, 'Studium': {}, 'Courtesan': {}, 'Dancer': {},
  'Merchant': {}, 'Traveler': {}, 'Fisher': {}, 'Gambler': {}, 'Hired Hand': {},
  'Rogue': {}, 'Doctor': {}, 'Private Eye': {}, 'Investigator': {}, 'Pirate': {},
  'Magitek Engineer': {}, 'Pilot': {}, 'Hunter': {},
  'Wild Card': { needsPick: true },
};

export const ELEMENTS = ['Fire', 'Water', 'Lightning', 'Earth', 'Ice', 'Wind', 'Light', 'Dark'];
export const RESISTANCE_LEVELS = ['neutral', 'resistant', 'immune', 'weak', 'vulnerable'];

// Spell Point cost of each ability tag
export const TAGS = {
  'Damage': 1, 'Heal': 1, 'Area of Effect': 1, 'Damage Type': 1, 'Multi-Attack': 1, 'Summon': 3,
  'Esuna': 1, 'Help!': 1, 'Shield': 1, 'Reinforce': 1, 'Boost': 1, 'Reflect': 1, 'Sunder': 1,
  'Taunt': 1, 'Berserk': 1, 'Blind': 1, 'Stun': 1, 'Knockback': 2, 'Damage over Time': 1,
  // Placeholder for effects no other tag covers. Officers approve the effect described in the ability.
  'Custom': 1,
};
export const TAGS_BLOCKED_WITH_AOE = ['Multi-Attack', 'Stun', 'Knockback'];

export const LIMITS = {
  statPoints: 30,
  freeSkillPoints: 5,
  abilitySp: 5,
  abilities: 20,
  tagsPerAbility: 12,
  portraitLength: 300_000,
  thumbLength: 30_000,
};