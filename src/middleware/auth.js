const jwt = require('jsonwebtoken');
const db = require('../database');

function authenticate(req, res, next) {
    const token = req.cookies?.learnio_token;

    if (!token) {
        return res.status(401).json({
            error: 'Authentication required'
        });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET, {issuer:'learnio', algorithms:['HS256']});

        const user = db.prepare(`
            SELECT id, name, email, role, xp, level, email_verified_at, active_theme, active_title
            FROM users
            WHERE id = ? AND account_status = 'active'
        `).get(payload.sub);

        if (!user || !payload.jti || !db.prepare('SELECT 1 FROM sessions WHERE id=? AND user_id=? AND expires_at>?').get(payload.jti,payload.sub,Date.now())) {
            return res.status(401).json({
                error: 'Invalid session'
            });
        }

        req.user = user;
        req.sessionId = payload.jti;
        next();
    } catch {
        return res.status(401).json({
            error: 'Invalid or expired session'
        });
    }
}

module.exports = { authenticate };
