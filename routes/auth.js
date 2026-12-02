import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middlewares/auth.js';

const router = Router();

const USERNAME = /^[A-Za-z0-9_-]{3,24}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_COST = 12;

// Used when an email is unknown, so a wrong email takes as long to answer as a wrong password
const DUMMY_HASH = bcrypt.hashSync('frostmoon-dummy-password', BCRYPT_COST);

const limiter = (limit, windowMinutes, message) => rateLimit({
  windowMs: windowMinutes * 60 * 1000,
  limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message },
});
const loginLimiter = limiter(10, 15, 'Too many login attempts. Try again in a few minutes.');
const registerLimiter = limiter(10, 60, 'Too many accounts created from this address. Try again later.');

const publicUser = user => ({ id: user.id, username: user.username, email: user.email });
const signToken = user => jwt.sign({ sub: user.id }, config.jwtSecret, { algorithm: 'HS256', expiresIn: config.jwtExpiresIn });

router.post('/register', registerLimiter, async (req, res) => {
  const { username, email, password } = req.body ?? {};
  const errors = {};

  if (typeof username !== 'string' || !USERNAME.test(username.trim())) {
    errors.username = 'Use 3 to 24 letters, numbers, dashes or underscores.';
  }
  if (typeof email !== 'string' || !EMAIL.test(email.trim()) || email.length > 254) {
    errors.email = 'Enter a valid email address.';
  }
  // bcrypt only reads the first 72 bytes of a password, so longer ones are refused
  if (typeof password !== 'string' || password.length < 8) {
    errors.password = 'Use at least 8 characters.';
  } else if (Buffer.byteLength(password) > 72) {
    errors.password = 'Use at most 72 characters.';
  }
  if (Object.keys(errors).length) {
    return res.status(400).json({ message: 'Please fix the highlighted fields.', errors });
  }

  const cleanName = username.trim();
  try {
    const user = await User.create({
      username: cleanName,
      usernameLower: cleanName.toLowerCase(),
      email: email.trim().toLowerCase(),
      passwordHash: await bcrypt.hash(password, BCRYPT_COST),
    });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const field = error.keyPattern?.email ? 'email' : 'username';
    const message = field === 'email' ? 'That email is already registered.' : 'That username is taken.';
    res.status(409).json({ message, errors: { [field]: message } });
  }
});

router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body ?? {};
  const invalid = () => res.status(401).json({ message: 'Incorrect email or password.' });

  if (typeof email !== 'string' || typeof password !== 'string') return invalid();

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  const matches = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !matches) return invalid();

  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;