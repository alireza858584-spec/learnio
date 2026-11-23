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
        const payload = jwt.verify(token, process.env.JWT_SECRET);

        const user = db.prepare(`
            SELECT id, name, email, role, xp, level
            FROM users
            WHERE id = ?
        `).get(payload.sub);

        if (!user) {
            return res.status(401).json({
                error: 'Invalid session'
            });
        }

        req.user = user;
        next();
    } catch {
        return res.status(401).json({
            error: 'Invalid or expired session'
        });
    }
}

module.exports = { authenticate };
