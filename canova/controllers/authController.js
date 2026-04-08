const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const { v4: uuid } = require('uuid');
const DB     = require('../config/db');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// ── POST /api/auth/register ─────────────────────────────────
exports.register = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email and password are required.' });

    if (DB.users.find(u => u.email === email.toLowerCase()))
      return res.status(409).json({ success: false, message: 'Email already registered.' });

    if (password.length < 6)
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });

    const hashed = await bcrypt.hash(password, 12);
    const user = {
      id:        uuid(),
      name:      name.trim(),
      email:     email.toLowerCase().trim(),
      password:  hashed,
      phone:     phone || null,
      role:      DB.users.length === 0 ? 'admin' : 'customer', // first user becomes admin
      addresses: [],
      createdAt: new Date().toISOString()
    };

    DB.users.push(user);
    DB.save();

    const token = signToken(user.id);
    const { password: _, ...safeUser } = user;

    res.status(201).json({ success: true, token, data: safeUser });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// ── POST /api/auth/login ────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password required.' });

    const user = DB.users.find(u => u.email === email.toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    const token = signToken(user.id);
    const { password: _, ...safeUser } = user;

    res.json({ success: true, token, data: safeUser });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// ── GET /api/auth/me ────────────────────────────────────────
exports.getMe = (req, res) => {
  const { password: _, ...safeUser } = req.user;
  res.json({ success: true, data: safeUser });
};

// ── PUT /api/auth/me ────────────────────────────────────────
exports.updateMe = async (req, res) => {
  try {
    const { name, phone, currentPassword, newPassword } = req.body;
    const user = DB.users.find(u => u.id === req.user.id);

    if (name)  user.name  = name.trim();
    if (phone) user.phone = phone;

    if (newPassword) {
      if (!currentPassword)
        return res.status(400).json({ success: false, message: 'Current password required.' });
      if (!(await bcrypt.compare(currentPassword, user.password)))
        return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
      if (newPassword.length < 6)
        return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
      user.password = await bcrypt.hash(newPassword, 12);
    }

    DB.save();
    const { password: _, ...safeUser } = user;
    res.json({ success: true, data: safeUser });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// ── POST /api/auth/address ──────────────────────────────────
exports.addAddress = (req, res) => {
  const { label, line1, city, state, pincode } = req.body;
  if (!line1 || !city || !pincode)
    return res.status(400).json({ success: false, message: 'line1, city, pincode required.' });

  const user = DB.users.find(u => u.id === req.user.id);
  const addr = { id: uuid(), label: label || 'Home', line1, city, state: state || '', pincode };
  user.addresses.push(addr);
  DB.save();

  res.status(201).json({ success: true, data: addr });
};
