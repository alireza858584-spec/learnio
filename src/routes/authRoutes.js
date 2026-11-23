const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const { z } = require('zod');

const db = require('../database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const registerSchema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(72)
});

const loginSchema = z.object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(72)
});

function issueToken(userId, res) {
    const token = jwt.sign(
        { sub: userId },
        process.env.JWT_SECRET,
        { expiresIn: '2h', issuer: 'learnio' }
    );

    res.cookie('learnio_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 2 * 60 * 60 * 1000
    });
}

function publicUser(user) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        xp: user.xp,
        level: user.level
    };
}

router.post('/register', async (req, res, next) => {
    try {
        const parsed = registerSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                error: 'Invalid registration data',
                details: parsed.error.issues.map(issue => ({
                    field: issue.path.join('.'),
                    message: issue.message
                }))
            });
        }

        const { name, email, password } = parsed.data;
        const normalizedEmail = email.toLowerCase();

        const existing = db.prepare(
            'SELECT id FROM users WHERE email = ?'
        ).get(normalizedEmail);

        if (existing) {
            return res.status(409).json({
                error: 'An account with this email already exists'
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const id = randomUUID();

        db.prepare(`
            INSERT INTO users (id, name, email, password_hash, role)
            VALUES (?, ?, ?, ?, 'student')
        `).run(id, name, normalizedEmail, passwordHash);

        const user = db.prepare(`
            SELECT id, name, email, role, xp, level
            FROM users WHERE id = ?
        `).get(id);

        issueToken(id, res);

        res.status(201).json({
            message: 'Account created successfully',
            user: publicUser(user)
        });
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({
                error: 'An account with this email already exists'
            });
        }
        next(error);
    }
});

router.post('/login', async (req, res, next) => {
    try {
        const parsed = loginSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                error: 'Invalid login data'
            });
        }

        const email = parsed.data.email.toLowerCase();

        const user = db.prepare(`
            SELECT id, name, email, password_hash, role, xp, level
            FROM users WHERE email = ?
        `).get(email);

        if (!user || !(await bcrypt.compare(
            parsed.data.password,
            user.password_hash
        ))) {
            return res.status(401).json({
                error: 'Invalid email or password'
            });
        }

        issueToken(user.id, res);

        res.json({
            message: 'Login successful',
            user: publicUser(user)
        });
    } catch (error) {
        next(error);
    }
});

router.get('/me', authenticate, (req, res) => {
    res.json({ user: req.user });
});

router.post('/logout', (req, res) => {
    res.clearCookie('learnio_token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/'
    });

    res.json({ message: 'Logged out successfully' });
});

module.exports = router;
