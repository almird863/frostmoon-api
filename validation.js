import {
  STATS, ALL_SKILLS, ARMOR, ROLES, RACES, LIFE_PROFESSIONS, ELEMENTS, RESISTANCE_LEVELS,
  TAGS, TAGS_BLOCKED_WITH_AOE, LIMITS,
} from './gameData.js';

const PORTRAIT = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

// Checks a character sheet sent by the front end.
//   errors:   the data is malformed, so it is rejected (HTTP 400)
//   problems: the data is well-formed but breaks a game rule. It is still saved, so
//             half-finished sheets are not lost, and the problems are returned to show.
//   value:    a cleaned copy containing only the fields we know about
export function validateCharacter(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: { body: 'Send the character as a JSON object.' }, problems: [], value: null };
  }

  const errors = {};
  const value = {};

  // Sheets send numbers as text ("5"), so whole numbers are accepted either way
  function integer(key, min, max, fallback) {
    let raw = input[key];
    if (raw === undefined || raw === '' || raw === null) {
      if (fallback === undefined) { errors[key] = 'This is required.'; return; }
      value[key] = fallback;
      return;
    }
    if (typeof raw === 'string' && raw.trim() !== '') raw = Number(raw);
    if (!Number.isInteger(raw) || raw < min || raw > max) {
      errors[key] = `Use a whole number from ${min} to ${max}.`;
      return;
    }
    value[key] = raw;
  }

  function text(key, max, { trim = true } = {}) {
    const raw = input[key] ?? '';
    if (typeof raw !== 'string') { errors[key] = 'This must be text.'; return; }
    if (raw.length > max) { errors[key] = `Use at most ${max} characters.`; return; }
    value[key] = trim ? raw.trim() : raw;
  }

  function oneOf(key, allowed, fallback) {
    const raw = input[key] ?? fallback;
    if (raw === undefined) { errors[key] = 'This is required.'; return; }
    if (!allowed.includes(raw)) { errors[key] = 'That is not a valid choice.'; return; }
    value[key] = raw;
  }

  text('charName', 60);
  oneOf('race', Object.keys(RACES));
  oneOf('role', Object.keys(ROLES));
  oneOf('armor', ARMOR);
  oneOf('roleBonus', STATS, 'str');
  oneOf('raceBonus', STATS, 'str');
  oneOf('racePick', ['', ...ALL_SKILLS], '');

  STATS.forEach(stat => integer('stat_' + stat, 0, 10));
  ALL_SKILLS.forEach(skill => integer('skill_' + skill, 0, 5, 0));

  [1, 2, 3].forEach(slot => {
    oneOf('life' + slot, ['', ...Object.keys(LIFE_PROFESSIONS)], '');
    oneOf('life' + slot + 'pick', ['', ...ALL_SKILLS], '');
  });
  ELEMENTS.forEach(element => oneOf('res_' + element, RESISTANCE_LEVELS, 'neutral'));

  integer('hp', 0, 999, null);
  integer('sp', 0, 999, null);
  integer('uw', 0, 3, 0);
  integer('lg', 0, 3, 0);

  text('boon', 100);
  text('turn0', 2000, { trim: false });
  text('limitBreak', 2000, { trim: false });
  text('notes', 10000, { trim: false });

  const portrait = input.portrait ?? '';
  if (portrait !== '' && (typeof portrait !== 'string' || portrait.length > LIMITS.portraitLength || !PORTRAIT.test(portrait))) {
    errors.portrait = 'The portrait must be a small JPEG, PNG or WebP image.';
  } else {
    value.portrait = portrait;
  }

  // A tiny copy of the portrait for the roster list. It only exists when there is a portrait.
  const thumb = value.portrait ? (input.portraitThumb ?? '') : '';
  if (thumb !== '' && (typeof thumb !== 'string' || thumb.length > LIMITS.thumbLength || !PORTRAIT.test(thumb))) {
    errors.portraitThumb = 'The portrait thumbnail must be a very small JPEG, PNG or WebP image.';
  } else {
    value.portraitThumb = thumb;
  }

  value.abilities = cleanAbilities(input.abilities, errors);

  if (Object.keys(errors).length) return { errors, problems: [], value: null };
  return { errors: {}, problems: findRuleProblems(value), value };
}

function cleanAbilities(list, errors) {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.length > LIMITS.abilities) {
    errors.abilities = `Send a list of at most ${LIMITS.abilities} abilities.`;
    return [];
  }

  return list.map((ability, index) => {
    const name = typeof ability?.name === 'string' ? ability.name.trim() : '';
    const desc = typeof ability?.desc === 'string' ? ability.desc : '';
    const tags = Array.isArray(ability?.tags) ? ability.tags : [];

    if (name.length > 60 || desc.length > 1000) errors.abilities = `Ability ${index + 1} has a name or description that is too long.`;
    if (tags.length > LIMITS.tagsPerAbility || tags.some(tag => !(tag in TAGS))) {
      errors.abilities = `Ability ${index + 1} has a tag that is not allowed.`;
    }
    return { name, desc, tags };
  });
}

// Game rules a sheet can break while still being a valid, saveable sheet
export function findRuleProblems(c) {
  const problems = [];
  const race = RACES[c.race];
  const role = ROLES[c.role];

  const pointsSpent = STATS.reduce((sum, stat) => sum + c['stat_' + stat], 0);
  if (pointsSpent > LIMITS.statPoints) problems.push(`${pointsSpent} of ${LIMITS.statPoints} stat points are spent.`);

  const freeUsed = ALL_SKILLS.reduce((sum, skill) => sum + c['skill_' + skill], 0);
  if (freeUsed > LIMITS.freeSkillPoints) problems.push(`${freeUsed} of ${LIMITS.freeSkillPoints} free skill points are used.`);

  if (c.life3 && !race.lifeSlots) problems.push('Only Hyur can take a third Life Profession.');
  [1, 2, 3].forEach(slot => {
    const profession = LIFE_PROFESSIONS[c['life' + slot]];
    if (profession?.needsPick && !c['life' + slot + 'pick']) problems.push(`Life Profession ${slot} needs a skill choice.`);
  });

  if (race.noRole === c.role) problems.push(`${c.race} cannot take the ${c.role} role.`);

  const allowedArmor = Math.min(3, role.armor + (race.armorBonus && c.role !== 'Frontline' ? 1 : 0));
  if (ARMOR.indexOf(c.armor) + 1 > allowedArmor) problems.push(`${c.role} cannot wear ${c.armor} armor.`);

  const levels = ELEMENTS.map(element => c['res_' + element]);
  const count = level => levels.filter(value => value === level).length;
  const resistances = count('resistant') + 2 * count('immune');
  const weaknesses = count('weak') + 2 * count('vulnerable');
  if (resistances > 2) problems.push('There are more than two resistances.');
  if (weaknesses !== resistances) problems.push('Every resistance needs a matching weakness.');
  if (count('vulnerable') && !count('immune')) problems.push('Vulnerable can only be taken together with Immune.');

  c.abilities.forEach((ability, index) => {
    const label = ability.name || `Ability ${index + 1}`;
    const cost = ability.tags.reduce((sum, tag) => sum + TAGS[tag], 0);
    if (cost > LIMITS.abilitySp) problems.push(`${label} costs ${cost} SP, over the limit of ${LIMITS.abilitySp}.`);
    if (ability.tags.filter(tag => tag === 'Multi-Attack').length > 2) problems.push(`${label} has Multi-Attack more than twice.`);
    if (ability.tags.includes('Area of Effect') && ability.tags.some(tag => TAGS_BLOCKED_WITH_AOE.includes(tag))) {
      problems.push(`${label} combines Area of Effect with Multi-Attack, Stun or Knockback.`);
    }
  });

  return problems;
}