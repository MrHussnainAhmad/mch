const express = require('express');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const User = require('../models/User');
const Server = require('../models/Server');
const { nodeEnv, jwtSecret, adminEmails, clientUrl } = require('../config/env');
const { requireAuth } = require('../middleware/auth');
const { hashPassword, verifyPassword } = require('../utils/password');
const { sendEmail } = require('../utils/mailer');
const { welcomeEmail } = require('../utils/emailTemplates');

const router = express.Router();

const signupSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(8),
  confirmPassword: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const deleteAccountSchema = z.object({
  confirmText: z.string(),
  action: z.enum(['delete', 'donate']).optional(),
});

function setAuthCookie(res, payload) {
  const token = jwt.sign(payload, jwtSecret, { expiresIn: '7d' });
  res.cookie('authToken', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: nodeEnv === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  });
}

function isAdminEmail(email) {
  return adminEmails.includes(email.toLowerCase());
}

router.post('/signup', async (req, res, next) => {
  try {
    const data = signupSchema.parse(req.body);
    if (data.password !== data.confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    const email = data.email.toLowerCase();
    if (isAdminEmail(email)) {
      return res.status(403).json({ message: 'Admin accounts cannot be created via signup' });
    }

    const exists = await User.findOne({ email }).lean();
    if (exists) return res.status(409).json({ message: 'Email is already registered' });

    const user = await User.create({
      name: data.name.trim(),
      email,
      passwordHash: hashPassword(data.password),
      avatar: '',
      role: 'user',
    });

    const payload = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      role: user.role,
    };

    setAuthCookie(res, payload);

    const welcome = welcomeEmail({ name: user.name, dashboardUrl: `${clientUrl}/dashboard` });
    await sendEmail({ to: user.email, ...welcome }).catch((err) => {
      console.error('[email] welcome send failed:', err.message);
    });

    res.status(201).json({ user: payload });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const email = data.email.toLowerCase();
    if (isAdminEmail(email)) {
      return res.status(403).json({ message: 'Use /admin/login for admin access' });
    }

    const user = await User.findOne({ email });
    if (!user || !verifyPassword(data.password, user.passwordHash)) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const payload = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      role: user.role,
    };

    setAuthCookie(res, payload);
    res.json({ user: payload });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const email = data.email.toLowerCase();
    if (!isAdminEmail(email)) {
      return res.status(403).json({ message: 'Not an allowed admin email' });
    }

    const user = await User.findOne({ email });
    if (!user || !verifyPassword(data.password, user.passwordHash)) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin role missing. Run the admin seed script.' });
    }

    const payload = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      role: user.role,
    };

    setAuthCookie(res, payload);
    res.json({ user: payload });
  } catch (error) {
    next(error);
  }
});

router.get('/me', (req, res) => {
  const token = req.cookies?.authToken || req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.json({ user: null });
  }

  try {
    const payload = jwt.verify(token, jwtSecret);
    return res.json({ user: payload });
  } catch {
    return res.json({ user: null });
  }
});

router.get('/profile', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    const activeServers = await Server.find({
      userId: user._id,
      status: { $in: ['Payment Received', 'Processing', 'Creating Server', 'Installing', 'Deploying', 'Almost Ready', 'ACTIVE', 'Complete'] },
    })
      .sort({ createdAt: -1 })
      .limit(2)
      .populate('planId')
      .lean();

    const currentActivePlans = activeServers.map((server) => ({
      serverId: server._id.toString(),
      serverName: server.serverName,
      status: server.status,
      planName: server.planId?.name || 'Unknown',
    }));

    res.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
      currentActivePlans,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/delete-account', requireAuth, async (req, res, next) => {
  try {
    const { confirmText, action } = deleteAccountSchema.parse(req.body);
    if (confirmText.trim().toLowerCase() !== 'delete') {
      return res.status(400).json({ message: 'Type "delete" to confirm account deletion' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const activeServers = await Server.find({
      userId: user._id,
      status: { $in: ['Payment Received', 'Processing', 'Creating Server', 'Installing', 'Deploying', 'Almost Ready', 'ACTIVE', 'Complete'] },
    }).populate('planId');

    if (activeServers.length > 0 && !action) {
      return res.status(409).json({
        message: `You have active plan(s): ${activeServers.map((s) => s.planId?.name || s.serverName).slice(0, 3).join(', ')}`,
        requiresAction: true,
      });
    }

    if (activeServers.length > 0 && action) {
      const intent = action === 'donate' ? 'donate' : 'delete';
      await Server.updateMany(
        { _id: { $in: activeServers.map((s) => s._id) } },
        { $set: { accountClosureIntent: intent } }
      );
    }

    await User.deleteOne({ _id: user._id });

    res.clearCookie('authToken', {
      httpOnly: true,
      sameSite: 'lax',
      secure: nodeEnv === 'production',
    });

    res.json({ success: true, hadActivePlans: activeServers.length > 0, action: action || null });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('authToken', {
    httpOnly: true,
    sameSite: 'lax',
    secure: nodeEnv === 'production',
  });
  res.json({ success: true });
});

module.exports = router;
