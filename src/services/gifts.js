// Animated collectible gifts inspired by famous films, series, games and anime.
// Gifts cost XP and are sent to another learner or added to your own collection.
const { randomUUID } = require('node:crypto');
const { catalog, categories } = require('./giftCatalog');

function findGift(id) {
    return catalog.find(item => item.id === id) || null;
}

function fail(message, status, code) {
    return Object.assign(new Error(message), { status, code });
}

function giftState(db, userId) {
    const user = db.prepare('SELECT xp FROM users WHERE id=?').get(userId);
    if (!user) throw fail('User not found.', 404);
    const received = db.prepare(`SELECT g.id,g.gift_id AS giftId,g.message,g.created_at AS createdAt,g.sender_id AS senderId,u.name AS senderName,
        CASE WHEN pg.gift_entry_id IS NOT NULL THEN 1 ELSE 0 END AS featured
        FROM user_gifts g JOIN users u ON u.id=g.sender_id
        LEFT JOIN profile_gifts pg ON pg.gift_entry_id=g.id AND pg.user_id=g.recipient_id
        WHERE g.recipient_id=? ORDER BY g.created_at DESC, g.rowid DESC LIMIT 100`).all(userId);
    const sent = db.prepare('SELECT COUNT(*) n FROM user_gifts WHERE sender_id=?').get(userId).n;
    return { xp: Number(user.xp) || 0, gifts: catalog, categories, received, sentCount: sent };
}

function sendGift(db, senderId, giftId, recipientEmail, message = '') {
    const gift = findGift(giftId);
    if (!gift) throw fail('Gift not found.', 404);
    return db.transaction(() => {
        const sender = db.prepare('SELECT id,name,email,xp FROM users WHERE id=?').get(senderId);
        if (!sender) throw fail('User not found.', 404);
        const recipient = db.prepare("SELECT id,name FROM users WHERE email=? COLLATE NOCASE AND account_status='active'").get(recipientEmail);
        if (!recipient) throw fail('No active learner uses this email address.', 404);
        if (Number(sender.xp) < gift.priceXp) throw fail('Not enough XP for this gift.', 409, 'NOT_ENOUGH_XP');
        const self = recipient.id === senderId;
        const entryId = randomUUID();
        db.prepare('INSERT INTO xp_ledger(user_id, source_key, amount) VALUES (?, ?, ?)').run(senderId, 'gift:' + entryId, -gift.priceXp);
        db.prepare('UPDATE users SET xp = xp - ?, level = MAX(level, 1 + CAST((xp - ?) / 1000 AS INTEGER)) WHERE id = ?').run(gift.priceXp, gift.priceXp, senderId);
        db.prepare('INSERT INTO user_gifts(id,gift_id,sender_id,recipient_id,message) VALUES (?,?,?,?,?)').run(entryId, gift.id, senderId, recipient.id, message);
        db.prepare('INSERT INTO notifications(id,user_id,message) VALUES (?,?,?)').run(randomUUID(), recipient.id, self ? `You added a ${gift.name} gift to your collection.` : `${sender.name || 'A learner'} sent you a ${gift.name} gift.`);
        return giftState(db, senderId);
    }).immediate();
}

function toggleFeaturedGift(db, userId, entryId) {
    return db.transaction(() => {
        const entry = db.prepare('SELECT id FROM user_gifts WHERE id=? AND recipient_id=?').get(entryId, userId);
        if (!entry) throw fail('Gift not found in your collection.', 404);
        const existing = db.prepare('SELECT 1 FROM profile_gifts WHERE user_id=? AND gift_entry_id=?').get(userId, entryId);
        if (existing) {
            db.prepare('DELETE FROM profile_gifts WHERE user_id=? AND gift_entry_id=?').run(userId, entryId);
        } else {
            const count = db.prepare('SELECT COUNT(*) n FROM profile_gifts WHERE user_id=?').get(userId).n;
            if (count >= 6) throw fail('You can show up to 6 gifts on your profile.', 409, 'PROFILE_GIFTS_LIMIT');
            db.prepare('INSERT INTO profile_gifts(user_id,gift_entry_id) VALUES (?,?)').run(userId, entryId);
        }
        return giftState(db, userId);
    }).immediate();
}

module.exports = { catalog, findGift, giftState, sendGift, toggleFeaturedGift };
