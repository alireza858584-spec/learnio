// Animated collectible gifts inspired by famous films, series and games.
// Gifts cost XP and are sent from one learner to another, similar to chat gifts.
const { randomUUID } = require('node:crypto');

const catalog = [
    { id: 'gift-iron-throne', name: 'Iron Throne', franchise: 'Game of Thrones', emoji: '👑', animation: 'float', description: 'A miniature throne for the ruler of the Seven Kingdoms.', priceXp: 120 },
    { id: 'gift-dragon-egg', name: 'Dragon Egg', franchise: 'Game of Thrones', emoji: '🐉', animation: 'pulse', description: 'A warm egg from the age of dragons.', priceXp: 180 },
    { id: 'gift-night-king-crown', name: 'Night King Crown', franchise: 'Game of Thrones', emoji: '❄️', animation: 'glow', description: 'Ice that never melts, even in summer.', priceXp: 150 },
    { id: 'gift-lightsaber', name: 'Lightsaber', franchise: 'Star Wars', emoji: '⚔️', animation: 'glow', description: 'A glowing blade for defenders of the galaxy.', priceXp: 160 },
    { id: 'gift-millennium-falcon', name: 'Millennium Falcon', franchise: 'Star Wars', emoji: '🚀', animation: 'fly', description: 'The fastest ship in the fleet. Never tell her the odds.', priceXp: 200 },
    { id: 'gift-grogu', name: 'Grogu', franchise: 'Star Wars', emoji: '👽', animation: 'bounce', description: 'A small friend with a big connection to the Force.', priceXp: 220 },
    { id: 'gift-elden-ring', name: 'Elden Ring', franchise: 'Elden Ring', emoji: '💍', animation: 'pulse', description: 'A shattered ring that promises a new age.', priceXp: 250 },
    { id: 'gift-golden-runes', name: 'Golden Runes', franchise: 'Elden Ring', emoji: '✨', animation: 'float', description: 'Shining runes to power up your journey.', priceXp: 90 },
    { id: 'gift-mimic-chest', name: 'Mimic Chest', franchise: 'Elden Ring', emoji: '🧰', animation: 'shake', description: 'A treasure chest with teeth. Open with care.', priceXp: 110 },
    { id: 'gift-one-ring', name: 'The One Ring', franchise: 'The Lord of the Rings', emoji: '💍', animation: 'spin', description: 'One ring to rule the gift collection.', priceXp: 200 },
    { id: 'gift-sorting-hat', name: 'Sorting Hat', franchise: 'Harry Potter', emoji: '🎩', animation: 'bounce', description: 'It knows which house you belong to.', priceXp: 130 },
    { id: 'gift-ocarina', name: 'Ocarina of Time', franchise: 'The Legend of Zelda', emoji: '🎵', animation: 'float', description: 'Play a song and bend time itself.', priceXp: 140 }
];

function findGift(id) {
    return catalog.find(item => item.id === id) || null;
}

function fail(message, status, code) {
    return Object.assign(new Error(message), { status, code });
}

function giftState(db, userId) {
    const user = db.prepare('SELECT xp FROM users WHERE id=?').get(userId);
    if (!user) throw fail('User not found.', 404);
    const received = db.prepare(`SELECT g.id,g.gift_id AS giftId,g.message,g.created_at AS createdAt,u.name AS senderName
        FROM user_gifts g JOIN users u ON u.id=g.sender_id
        WHERE g.recipient_id=? ORDER BY g.created_at DESC, g.rowid DESC LIMIT 100`).all(userId);
    const sent = db.prepare('SELECT COUNT(*) n FROM user_gifts WHERE sender_id=?').get(userId).n;
    return { xp: Number(user.xp) || 0, gifts: catalog, received, sentCount: sent };
}

function sendGift(db, senderId, giftId, recipientEmail, message = '') {
    const gift = findGift(giftId);
    if (!gift) throw fail('Gift not found.', 404);
    return db.transaction(() => {
        const sender = db.prepare('SELECT id,name,email,xp FROM users WHERE id=?').get(senderId);
        if (!sender) throw fail('User not found.', 404);
        const recipient = db.prepare("SELECT id,name FROM users WHERE email=? COLLATE NOCASE AND account_status='active'").get(recipientEmail);
        if (!recipient) throw fail('No active learner uses this email address.', 404);
        if (recipient.id === senderId) throw fail('You cannot send a gift to yourself.', 409);
        if (Number(sender.xp) < gift.priceXp) throw fail('Not enough XP for this gift.', 409, 'NOT_ENOUGH_XP');
        const entryId = randomUUID();
        db.prepare('INSERT INTO xp_ledger(user_id, source_key, amount) VALUES (?, ?, ?)').run(senderId, 'gift:' + entryId, -gift.priceXp);
        db.prepare('UPDATE users SET xp = xp - ?, level = MAX(level, 1 + CAST((xp - ?) / 1000 AS INTEGER)) WHERE id = ?').run(gift.priceXp, gift.priceXp, senderId);
        db.prepare('INSERT INTO user_gifts(id,gift_id,sender_id,recipient_id,message) VALUES (?,?,?,?,?)').run(entryId, gift.id, senderId, recipient.id, message);
        db.prepare('INSERT INTO notifications(id,user_id,message) VALUES (?,?,?)').run(randomUUID(), recipient.id, `${sender.name || 'A learner'} sent you a ${gift.name} gift.`);
        return giftState(db, senderId);
    }).immediate();
}

module.exports = { catalog, findGift, giftState, sendGift };
