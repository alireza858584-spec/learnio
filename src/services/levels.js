// Account level is based on lifetime earned XP, so spending XP never lowers it.
// Every level-up grants a temporary XP multiplier reward.
const { randomUUID } = require('node:crypto');

const XP_STEP = 300;
const MAX_REWARD_LEVEL = 12;

// Level L starts at XP_STEP * (L-1) * L / 2: level 2 at 300, level 3 at 900, level 4 at 1800...
function thresholdForLevel(level) {
    const l = Math.max(1, Math.floor(Number(level) || 1));
    return XP_STEP * (l - 1) * l / 2;
}

function levelForXp(totalXp) {
    const x = Math.max(0, Number(totalXp) || 0);
    return Math.max(1, Math.floor((1 + Math.sqrt(1 + (8 * x) / XP_STEP)) / 2));
}

// Level 2: 2x XP for 1 hour, level 3: 2x XP for 2 hours, level 4: 3x XP for 3 hours...
function rewardForLevel(level) {
    const l = Math.floor(Number(level) || 0);
    if (l < 2) return null;
    const multiplier = l < 4 ? 2 : l < 6 ? 3 : l < 8 ? 4 : 5;
    const hours = Math.min(24, l - 1);
    return { multiplier, hours, label: `${multiplier}× XP for ${hours} hour${hours === 1 ? '' : 's'}` };
}

function levelProgress(totalXp) {
    const total = Math.max(0, Number(totalXp) || 0);
    const level = levelForXp(total);
    const start = thresholdForLevel(level);
    const next = thresholdForLevel(level + 1);
    return {
        level,
        totalXp: total,
        currentLevelXp: start,
        nextLevelXp: next,
        xpIntoLevel: total - start,
        xpNeeded: Math.max(0, next - total),
        percent: next > start ? Math.max(0, Math.min(100, Math.round(((total - start) / (next - start)) * 100))) : 100,
        nextReward: rewardForLevel(level + 1)
    };
}

function rewardTable(throughLevel = MAX_REWARD_LEVEL) {
    const rows = [];
    for (let level = 2; level <= throughLevel; level++) {
        const reward = rewardForLevel(level);
        rows.push({ level, thresholdXp: thresholdForLevel(level), ...reward });
    }
    return rows;
}

function activeBoost(db, userId, now = Date.now()) {
    const rows = db.prepare('SELECT level,multiplier,hours,expires_at FROM xp_boosts WHERE user_id=? AND expires_at>?').all(userId, now);
    if (!rows.length) return null;
    const best = rows.reduce((a, b) => (b.multiplier > a.multiplier || (b.multiplier === a.multiplier && b.expires_at > a.expires_at) ? b : a));
    return { multiplier: best.multiplier, hours: best.hours, sourceLevel: best.level, expiresAt: best.expires_at };
}

function grantLevelRewards(db, userId, fromLevel, toLevel, now = Date.now()) {
    const rewards = [];
    for (let level = fromLevel + 1; level <= toLevel; level++) {
        const reward = rewardForLevel(level);
        if (!reward) continue;
        const expiresAt = now + reward.hours * 3600000;
        db.prepare('INSERT INTO xp_boosts(id,user_id,level,multiplier,hours,starts_at,expires_at) VALUES (?,?,?,?,?,?,?)')
            .run(randomUUID(), userId, level, reward.multiplier, reward.hours, now, expiresAt);
        rewards.push({ level, ...reward, expiresAt });
    }
    return rewards;
}

// Add earned XP inside the caller's transaction. Applies the active boost,
// records the ledger entry, updates lifetime XP/level and grants level rewards.
function applyEarnedXp(db, userId, baseXp, sourceKey, now = Date.now()) {
    const user = db.prepare('SELECT xp, level, lifetime_xp FROM users WHERE id=?').get(userId);
    if (!user) throw Object.assign(new Error('User not found.'), { status: 404 });
    const boost = activeBoost(db, userId, now);
    const multiplier = boost ? boost.multiplier : 1;
    const base = Math.max(0, Number(baseXp) || 0);
    const awarded = Math.round(base * multiplier);
    const entry = db.prepare('INSERT OR IGNORE INTO xp_ledger(user_id, source_key, amount) VALUES (?,?,?)').run(userId, sourceKey, awarded);
    const lifetimeBefore = Math.max(Number(user.lifetime_xp) || 0, 0);
    if (!entry.changes) {
        return {
            awarded: 0, baseXp: base, multiplier, boost, previousLevel: Number(user.level) || 1,
            level: Number(user.level) || 1, levelUp: false, levelRewards: [],
            totalXp: Number(user.xp) || 0, lifetimeXp: lifetimeBefore,
            levelProgress: levelProgress(lifetimeBefore), activeBoost: boost
        };
    }
    const lifetime = lifetimeBefore + awarded;
    const previousLevel = Number(user.level) || 1;
    const level = levelForXp(lifetime);
    const levelRewards = level > previousLevel ? grantLevelRewards(db, userId, previousLevel, level, now) : [];
    db.prepare('UPDATE users SET xp = xp + ?, lifetime_xp = ?, level = ? WHERE id = ?').run(awarded, lifetime, level, userId);
    return {
        awarded, baseXp: base, multiplier, boost, previousLevel, level,
        levelUp: level > previousLevel, levelRewards,
        totalXp: (Number(user.xp) || 0) + awarded, lifetimeXp: lifetime,
        levelProgress: levelProgress(lifetime), activeBoost: activeBoost(db, userId, now)
    };
}

module.exports = {
    XP_STEP, thresholdForLevel, levelForXp, rewardForLevel, levelProgress,
    rewardTable, activeBoost, grantLevelRewards, applyEarnedXp
};
