// Animated collectible gifts inspired by famous films, series and games.
// Gifts cost XP and are sent to another learner or added to your own collection.
const { randomUUID } = require('node:crypto');

const svg = inner => `<svg viewBox="0 0 120 80" width="104" height="70" role="img" aria-hidden="true" focusable="false">${inner}</svg>`;

const catalog = [
    {
        id: 'gift-iron-throne', name: 'Iron Throne', franchise: 'Game of Thrones', emoji: '👑', animation: 'float', description: 'A miniature throne for the ruler of the Seven Kingdoms.', priceXp: 120,
        art: svg(`<defs><linearGradient id="itG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e8f0"/><stop offset="1" stop-color="#475569"/></linearGradient></defs><path d="M60 6 L66 16 L74 10 L76 22 L86 18 L84 30 L94 30 L88 40 L82 40 L82 74 L38 74 L38 40 L32 40 L26 30 L36 30 L34 18 L44 22 L46 10 L54 16 Z" fill="url(#itG)" stroke="#1e293b" stroke-width="1.5"/><rect x="44" y="42" width="32" height="7" fill="#b91c1c"/><path d="M40 58 H80 M40 64 H80" stroke="#1e293b" stroke-width="2"/><path d="M52 42 h3 v7 h-3 z M65 42 h3 v7 h-3 z" fill="#e2e8f0" opacity=".7"/>`)
    },
    {
        id: 'gift-dragon-egg', name: 'Dragon Egg', franchise: 'Game of Thrones', emoji: '🐉', animation: 'pulse', description: 'A warm egg from the age of dragons.', priceXp: 180,
        art: svg(`<defs><radialGradient id="deG" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#ffb38a"/><stop offset=".55" stop-color="#b3261e"/><stop offset="1" stop-color="#4a0d0d"/></radialGradient></defs><ellipse cx="60" cy="44" rx="24" ry="30" fill="url(#deG)" stroke="#3b0a0a" stroke-width="2"/><path d="M46 30 l5 4 l-3 5 M68 26 l6 5 l-4 4 M55 48 l6 3 l-4 6 M74 46 l5 4 l-4 5 M42 50 l5 4 l-3 5" stroke="#ffd7a8" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/><path d="M38 62 q22 10 44 0" stroke="#ffb26b" stroke-width="2" fill="none" opacity=".6"/>`)
    },
    {
        id: 'gift-night-king-crown', name: 'Night King Crown', franchise: 'Game of Thrones', emoji: '❄️', animation: 'glow', description: 'Ice that never melts, even in summer.', priceXp: 150,
        art: svg(`<defs><linearGradient id="nkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0f7ff"/><stop offset="1" stop-color="#3b82f6"/></linearGradient></defs><path d="M28 62 L34 28 L44 44 L50 14 L60 40 L70 10 L76 40 L86 26 L92 62 Z" fill="url(#nkG)" stroke="#bfe9ff" stroke-width="2" stroke-linejoin="round"/><path d="M28 62 H92" stroke="#dbeafe" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="54" r="4" fill="#ffffff" opacity=".9"/><path d="M40 62 l4 -8 l4 8 M72 62 l4 -8 l4 8" stroke="#93c5fd" stroke-width="1.5" fill="none" opacity=".7"/>`)
    },
    {
        id: 'gift-lightsaber', name: 'Lightsaber', franchise: 'Star Wars', emoji: '⚔️', animation: 'glow', description: 'A glowing blade for defenders of the galaxy.', priceXp: 160,
        art: svg(`<defs><linearGradient id="lsG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#38bdf8"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#38bdf8"/></linearGradient><filter id="lsB" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"/></filter></defs><rect x="60" y="4" width="14" height="46" rx="7" fill="#38bdf8" opacity=".7" filter="url(#lsB)"/><rect x="63" y="7" width="6" height="40" rx="3" fill="url(#lsG)"/><rect x="56" y="44" width="20" height="6" rx="2" fill="#94a3b8" stroke="#475569" stroke-width="1.5"/><rect x="59" y="50" width="14" height="26" rx="3" fill="#cbd5e1" stroke="#475569" stroke-width="1.5"/><rect x="62" y="56" width="8" height="4" fill="#ef4444"/><circle cx="66" cy="67" r="2.5" fill="#22c55e"/>`)
    },
    {
        id: 'gift-millennium-falcon', name: 'Millennium Falcon', franchise: 'Star Wars', emoji: '🚀', animation: 'fly', description: 'The fastest ship in the fleet. Never tell her the odds.', priceXp: 200,
        art: svg(`<path d="M18 40 Q18 22 48 22 Q84 22 98 34 Q108 40 100 48 Q86 58 52 58 Q28 58 18 48 Z" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/><path d="M64 22 Q80 24 88 32 L70 36 Z" fill="#94a3b8"/><path d="M14 40 L40 36 L40 46 L14 46 Z" fill="#94a3b8" stroke="#64748b" stroke-width="1.5"/><path d="M40 36 L52 40 L52 44 L40 46 Z" fill="#475569"/><circle cx="86" cy="38" r="6" fill="#7dd3fc" stroke="#334155" stroke-width="1.5"/><circle cx="30" cy="42" r="3" fill="#f97316"/><circle cx="66" cy="48" r="2.5" fill="#94a3b8"/><path d="M100 42 L114 40 M100 46 L114 50" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round" opacity=".8"/>`)
    },
    {
        id: 'gift-grogu', name: 'Grogu', franchise: 'Star Wars', emoji: '👽', animation: 'bounce', description: 'A small friend with a big connection to the Force.', priceXp: 220,
        art: svg(`<ellipse cx="28" cy="40" rx="16" ry="9" fill="#6bbf59" stroke="#2f6b2a" stroke-width="2" transform="rotate(-18 28 40)"/><ellipse cx="92" cy="40" rx="16" ry="9" fill="#6bbf59" stroke="#2f6b2a" stroke-width="2" transform="rotate(18 92 40)"/><ellipse cx="60" cy="42" rx="23" ry="22" fill="#7fd16a" stroke="#2f6b2a" stroke-width="2"/><ellipse cx="50" cy="42" rx="7" ry="8" fill="#111827"/><circle cx="52" cy="39" r="2" fill="#fff"/><ellipse cx="70" cy="42" rx="7" ry="8" fill="#111827"/><circle cx="72" cy="39" r="2" fill="#fff"/><path d="M54 56 Q60 60 66 56" stroke="#2f6b2a" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M35 68 Q60 58 85 68 L89 78 L31 78 Z" fill="#a16207"/>`)
    },
    {
        id: 'gift-elden-ring', name: 'Elden Ring', franchise: 'Elden Ring', emoji: '💍', animation: 'pulse', description: 'A shattered ring that promises a new age.', priceXp: 250,
        art: svg(`<defs><linearGradient id="erG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#92400e"/></linearGradient></defs><circle cx="60" cy="42" r="34" fill="#f59e0b" opacity=".12"/><g fill="none" stroke="url(#erG)" stroke-width="6" stroke-linecap="round"><path d="M60 14 A26 26 0 0 1 84 30"/><path d="M88 40 A26 26 0 0 1 76 60"/><path d="M64 66 A26 26 0 0 1 36 58"/><path d="M32 42 A26 26 0 0 1 46 20"/></g><path d="M60 26 V54 M48 38 H72 M60 26 l-6 -8 M60 26 l8 -6" stroke="#fde68a" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M44 42 l6 -4 M72 36 l6 6" stroke="#92400e" stroke-width="2"/>`)
    },
    {
        id: 'gift-golden-runes', name: 'Golden Runes', franchise: 'Elden Ring', emoji: '✨', animation: 'float', description: 'Shining runes to power up your journey.', priceXp: 90,
        art: svg(`<defs><radialGradient id="grG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fef08a"/><stop offset="1" stop-color="#b45309"/></radialGradient></defs><circle cx="60" cy="42" r="28" fill="#fbbf24" opacity=".15"/><g fill="url(#grG)" stroke="#fde68a" stroke-width="1.5"><circle cx="42" cy="34" r="9"/><circle cx="68" cy="28" r="7"/><circle cx="78" cy="48" r="10"/><circle cx="52" cy="56" r="8"/><circle cx="32" cy="52" r="5"/></g><g stroke="#78350f" stroke-width="2" fill="none" stroke-linecap="round"><path d="M38 34 h8 M42 30 v8"/><path d="M64 26 l4 4 l4 -4"/><path d="M73 48 h10 M78 43 v10"/><path d="M48 56 l4 -4 l4 4"/></g><g fill="#fef9c3"><path d="M96 16 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z"/><path d="M22 20 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 z"/><path d="M56 8 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 z"/></g>`)
    },
    {
        id: 'gift-mimic-chest', name: 'Mimic Chest', franchise: 'Elden Ring', emoji: '🧰', animation: 'shake', description: 'A treasure chest with teeth. Open with care.', priceXp: 110,
        art: svg(`<rect x="28" y="46" width="64" height="26" rx="4" fill="#8b5a2b" stroke="#3f2a14" stroke-width="2"/><path d="M28 46 L34 26 Q36 20 44 20 H76 Q84 20 86 26 L92 46 Z" fill="#a16207" stroke="#3f2a14" stroke-width="2"/><rect x="34" y="25" width="52" height="5" rx="2" fill="#d4a373" opacity=".6"/><path d="M36 46 L42 40 L46 46 L51 39 L56 46 L61 39 L66 46 L71 39 L76 46 L80 40 L84 46 Z" fill="#fff7ed" stroke="#3f2a14" stroke-width="1"/><path d="M52 54 Q60 64 68 54 Z" fill="#e11d48"/><rect x="56" y="33" width="8" height="10" rx="2" fill="#facc15" stroke="#854d0e"/><path d="M28 56 H92" stroke="#3f2a14" stroke-width="2" opacity=".5"/>`)
    },
    {
        id: 'gift-one-ring', name: 'The One Ring', franchise: 'The Lord of the Rings', emoji: '💍', animation: 'spin', description: 'One ring to rule the gift collection.', priceXp: 200,
        art: svg(`<defs><radialGradient id="orG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff6a00" stop-opacity=".45"/><stop offset="1" stop-color="#ff6a00" stop-opacity="0"/></radialGradient><linearGradient id="orBand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#facc15"/><stop offset="1" stop-color="#a16207"/></linearGradient></defs><circle cx="60" cy="42" r="36" fill="url(#orG)"/><ellipse cx="60" cy="44" rx="28" ry="22" fill="none" stroke="url(#orBand)" stroke-width="10" transform="rotate(-18 60 44)"/><ellipse cx="60" cy="44" rx="28" ry="22" fill="none" stroke="#7c2d12" stroke-width="1.5" transform="rotate(-18 60 44)"/><path d="M36 37 q5 -4 10 0 M48 31 q5 4 10 0 M62 29 q5 -4 10 1 M76 33 q4 4 8 2" stroke="#fffbeb" stroke-width="1.6" fill="none" opacity=".85"/><path d="M42 53 q5 4 10 0 M56 58 q5 -4 10 0 M70 54 q5 4 9 -1" stroke="#fffbeb" stroke-width="1.6" fill="none" opacity=".85"/><path d="M18 14 q10 8 8 20 M102 66 q-10 -8 -8 -20" stroke="#fb923c" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/>`)
    },
    {
        id: 'gift-sorting-hat', name: 'Sorting Hat', franchise: 'Harry Potter', emoji: '🎩', animation: 'bounce', description: 'It knows which house you belong to.', priceXp: 130,
        art: svg(`<path d="M60 8 Q72 26 84 42 Q94 52 90 64 H30 Q26 52 36 42 Q48 26 60 8 Z" fill="#6b4423" stroke="#3b2412" stroke-width="2"/><path d="M36 42 Q60 34 84 42 Q60 50 36 42 Z" fill="#4a2f18"/><ellipse cx="48" cy="58" rx="5" ry="3.5" fill="#1f1308"/><ellipse cx="72" cy="58" rx="5" ry="3.5" fill="#1f1308"/><path d="M52 67 Q60 73 68 65" stroke="#1f1308" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M52 16 Q58 30 54 42" stroke="#8b5e34" stroke-width="2" fill="none"/><path d="M28 64 Q60 58 92 64 L94 72 H26 Z" fill="#3b2412"/>`)
    },
    {
        id: 'gift-ocarina', name: 'Ocarina of Time', franchise: 'The Legend of Zelda', emoji: '🎵', animation: 'float', description: 'Play a song and bend time itself.', priceXp: 140,
        art: svg(`<defs><linearGradient id="ocG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#60a5fa"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient></defs><path d="M24 36 Q30 22 50 24 Q76 26 96 34 Q104 40 98 50 Q86 62 58 58 Q36 56 26 48 Q20 42 24 36 Z" fill="url(#ocG)" stroke="#1e3a8a" stroke-width="2"/><path d="M34 40 Q52 34 84 40" stroke="#bfdbfe" stroke-width="2" fill="none" opacity=".8"/><circle cx="44" cy="42" r="4" fill="#0f172a"/><circle cx="58" cy="38" r="4" fill="#0f172a"/><circle cx="72" cy="40" r="4" fill="#0f172a"/><circle cx="60" cy="50" r="4" fill="#0f172a"/><path d="M24 34 L14 30 L18 40 Z" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1.5"/><path d="M82 46 l5 6 l5 -6 z" fill="#facc15"/>`)
    }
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
    const received = db.prepare(`SELECT g.id,g.gift_id AS giftId,g.message,g.created_at AS createdAt,g.sender_id AS senderId,u.name AS senderName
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

module.exports = { catalog, findGift, giftState, sendGift };
