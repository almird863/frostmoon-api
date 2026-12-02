import { Router } from 'express';
import crypto from 'node:crypto';
import { Character } from '../models/Character.js';
import { requireAuth } from '../middlewares/auth.js';
import { validateCharacter } from '../validation.js';

const router = Router();
router.use(requireAuth);

const MAX_CHARACTERS_PER_USER = 50;
const ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

// The shape the front end expects: the sheet's fields plus id and a millisecond "updated"
const toClient = doc => ({ ...doc.data, id: doc._id, updated: doc.updatedAt.getTime() });

const notFound = res => res.status(404).json({ message: 'Character not found.' });

// Saves a validated sheet. Shared by create (POST) and save (PUT).
async function saveCharacter(req, res, id, isNew) {
  const { errors, problems, value } = validateCharacter(req.body);
  if (Object.keys(errors).length) {
    return res.status(400).json({ message: 'Some fields are not valid.', errors });
  }

  const existing = await Character.findById(id).select('owner');
  if (existing && !existing.owner.equals(req.user._id)) return notFound(res);
  if (!existing && await Character.countDocuments({ owner: req.user._id }) >= MAX_CHARACTERS_PER_USER) {
    return res.status(409).json({ message: `You can keep up to ${MAX_CHARACTERS_PER_USER} characters.` });
  }

  try {
    const doc = await Character.findOneAndUpdate(
      { _id: id, owner: req.user._id },
      { $set: { name: value.charName, race: value.race, role: value.role, hasPortrait: Boolean(value.portrait), problems, data: value } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    res.status(isNew || !existing ? 201 : 200).json({ character: toClient(doc), problems });
  } catch (error) {
    // The id already belongs to someone else's character
    if (error.code === 11000) return notFound(res);
    throw error;
  }
}

// List: a short summary of each of your characters, newest first (no portraits, to keep it light)
router.get('/', async (req, res) => {
  const docs = await Character.find({ owner: req.user._id })
    .select('name race role hasPortrait problems updatedAt')
    .sort({ updatedAt: -1 });

  res.json({
    characters: docs.map(doc => ({
      id: doc._id,
      charName: doc.name,
      race: doc.race,
      role: doc.role,
      hasPortrait: doc.hasPortrait,
      problems: doc.problems.length,
      updated: doc.updatedAt.getTime(),
    })),
  });
});

// Create with an id made by the server
router.post('/', (req, res) => saveCharacter(req, res, crypto.randomUUID(), true));

router.get('/:id', async (req, res) => {
  const doc = await Character.findOne({ _id: req.params.id, owner: req.user._id });
  if (!doc) return notFound(res);
  res.json({ character: toClient(doc), problems: doc.problems });
});

// Create or replace with an id made by the sheet. This is what character.js calls on every save.
router.put('/:id', (req, res) => {
  if (!ID_PATTERN.test(req.params.id)) {
    return res.status(400).json({ message: 'That is not a valid character id.' });
  }
  return saveCharacter(req, res, req.params.id, false);
});

router.delete('/:id', async (req, res) => {
  const result = await Character.deleteOne({ _id: req.params.id, owner: req.user._id });
  if (!result.deletedCount) return notFound(res);
  res.status(204).end();
});

export default router;