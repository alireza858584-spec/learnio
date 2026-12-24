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
    password: z.string().min(8).max(72).refine(p=>Buffer.byteLength(p)<=72)
});

const loginSchema = z.object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(72)
});

function issueToken(userId, res) {
    const sessionId = randomUUID();
    db.prepare('DELETE FROM sessions WHERE expires_at<=?').run(Date.now());
    db.prepare('INSERT INTO sessions(id,user_id,expires_at) VALUES (?,?,?)').run(sessionId,userId,Date.now()+7200000);
    const token = jwt.sign(
        { sub: userId },
        process.env.JWT_SECRET,
        { expiresIn: '2h', issuer: 'learnio', jwtid:sessionId, algorithm:'HS256' }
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
        level: user.level,
        email_verified_at: user.email_verified_at || null,
        active_theme: user.active_theme || '',
        active_title: user.active_title || ''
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
            SELECT id, name, email, role, xp, level, email_verified_at, active_theme, active_title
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
            SELECT id, name, email, password_hash, role, xp, level, account_status, email_verified_at, active_theme, active_title
            FROM users WHERE email = ?
        `).get(email);

        if (!user || user.account_status !== 'active' || !(await bcrypt.compare(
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
    try {
        const payload=jwt.verify(req.cookies?.learnio_token || '',process.env.JWT_SECRET,{issuer:'learnio',algorithms:['HS256']});
        db.prepare('DELETE FROM sessions WHERE id=? AND user_id=?').run(payload.jti,payload.sub);
    } catch { /* expired or missing cookie */ }
    res.clearCookie('learnio_token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/'
    });

    res.json({ message: 'Logged out successfully' });
});

router.patch('/profile', authenticate, (req,res)=>{
    const parsed=z.object({name:z.string().trim().min(2).max(80)}).safeParse(req.body);
    if(!parsed.success)return res.status(400).json({error:'Invalid profile.'});
    db.prepare('UPDATE users SET name=? WHERE id=?').run(parsed.data.name,req.user.id);
    res.json({name:parsed.data.name});
});
router.post('/password', authenticate, async (req,res,next)=>{
    try {
        const parsed=z.object({currentPassword:z.string().min(1).max(72),newPassword:registerSchema.shape.password}).safeParse(req.body);
        if(!parsed.success)return res.status(400).json({error:'Invalid password data.'});
        const old=db.prepare('SELECT password_hash FROM users WHERE id=?').get(req.user.id);
        if(!await bcrypt.compare(parsed.data.currentPassword,old.password_hash))return res.status(403).json({error:'Incorrect current password.'});
        const hash=await bcrypt.hash(parsed.data.newPassword,12);
        const changed=db.transaction(()=>{
            const result=db.prepare('UPDATE users SET password_hash=? WHERE id=? AND password_hash=?').run(hash,req.user.id,old.password_hash);
            if(result.changes) { db.prepare('DELETE FROM sessions WHERE user_id=?').run(req.user.id); }
            return result.changes;
        })();
        if(!changed)return res.status(409).json({error:'Password changed concurrently. Sign in again.'});
        res.clearCookie('learnio_token',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/'});
        res.json({message:'Password changed. Sign in again.'});
    }catch(error){next(error);}
});

module.exports = router;
