const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID, randomBytes, createHash } = require('crypto');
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
            SELECT id, name, email, role, xp, level, active_theme, active_title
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
            SELECT id, name, email, password_hash, role, xp, level, account_status, active_theme, active_title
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
            if(result.changes) { db.prepare('DELETE FROM sessions WHERE user_id=?').run(req.user.id); db.prepare("DELETE FROM account_tokens WHERE user_id=? AND purpose='reset'").run(req.user.id); }
            return result.changes;
        })();
        if(!changed)return res.status(409).json({error:'Password changed concurrently. Sign in again.'});
        res.clearCookie('learnio_token',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/'});
        res.json({message:'Password changed. Sign in again.'});
    }catch(error){next(error);}
});
const {sendAccountLink}=require('../services/accountMail');
const tokenHash=value=>createHash('sha256').update(value).digest('hex');
async function issueAccountLink(user,purpose){
    const token=randomBytes(32).toString('hex'), hash=tokenHash(token);
    db.transaction(()=>{
        db.prepare('DELETE FROM account_tokens WHERE user_id=? AND purpose=?').run(user.id,purpose);
        db.prepare('INSERT INTO account_tokens(hash,user_id,purpose,expires_at) VALUES (?,?,?,?)').run(hash,user.id,purpose,Date.now()+(purpose==='reset'?1800000:86400000));
    })();
    try{await sendAccountLink({email:user.email,purpose,token});}catch(error){db.prepare('DELETE FROM account_tokens WHERE hash=?').run(hash);throw error;}
}
router.post('/password/reset/request',async(req,res,next)=>{
    try{
        const parsed=z.object({email:z.string().trim().email().max(254)}).safeParse(req.body);
        if(!parsed.success)return res.status(400).json({error:'Invalid email.'});
        if(!process.env.ACCOUNT_MAIL_WEBHOOK||!process.env.ACCOUNT_MAIL_KEY||!process.env.APP_ORIGIN)return res.status(503).json({error:'Account email delivery is not configured.'});
        const user=db.prepare("SELECT id,email FROM users WHERE email=? AND account_status='active'").get(parsed.data.email.toLowerCase());
        if(user){try{await issueAccountLink(user,'reset');}catch{console.error('Account reset delivery failed');}}
        res.json({message:'If an eligible account exists, a reset link will be sent.'});
    }catch(error){next(error);}
});
router.post('/password/reset/confirm',async(req,res,next)=>{
    try{
        const parsed=z.object({token:z.string().regex(/^[a-f0-9]{64}$/),newPassword:registerSchema.shape.password}).safeParse(req.body);
        if(!parsed.success)return res.status(400).json({error:'Invalid reset data.'});
        const hash=tokenHash(parsed.data.token);const newHash=await bcrypt.hash(parsed.data.newPassword,12);
        const ok=db.transaction(()=>{
            const row=db.prepare("SELECT t.user_id FROM account_tokens t JOIN users u ON u.id=t.user_id WHERE t.hash=? AND t.purpose='reset' AND t.expires_at>? AND u.account_status='active'").get(hash,Date.now());if(!row)return false;
            db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(newHash,row.user_id);
            db.prepare('DELETE FROM sessions WHERE user_id=?').run(row.user_id);
            db.prepare("DELETE FROM account_tokens WHERE user_id=? AND purpose='reset'").run(row.user_id);return true;
        })();
        if(!ok)return res.status(400).json({error:'Invalid or expired link.'});res.json({message:'Password reset. Sign in again.'});
    }catch(error){next(error);}
});
router.post('/email/verify/request',authenticate,async(req,res,next)=>{
    try{const user=db.prepare('SELECT id,email,email_verified_at FROM users WHERE id=?').get(req.user.id);if(user.email_verified_at)return res.json({message:'Email already verified.'});await issueAccountLink(user,'verify');res.json({message:'Verification link sent.'});}catch(error){next(error);}
});
router.post('/email/verify/confirm',(req,res)=>{
    const parsed=z.object({token:z.string().regex(/^[a-f0-9]{64}$/)}).safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Invalid verification token.'});
    const hash=tokenHash(parsed.data.token);const ok=db.transaction(()=>{const row=db.prepare("SELECT t.user_id FROM account_tokens t JOIN users u ON u.id=t.user_id WHERE t.hash=? AND t.purpose='verify' AND t.expires_at>? AND u.account_status='active'").get(hash,Date.now());if(!row)return false;db.prepare('UPDATE users SET email_verified_at=CURRENT_TIMESTAMP WHERE id=?').run(row.user_id);db.prepare("DELETE FROM account_tokens WHERE user_id=? AND purpose='verify'").run(row.user_id);return true;})();if(!ok)return res.status(400).json({error:'Invalid or expired link.'});res.json({message:'Email verified.'});
});
module.exports = router;
