// XP reward shop. Spending XP is recorded in xp_ledger so it is auditable and idempotent.
const catalog = [
    { id: 'title-explorer', type: 'title', name: 'Code Explorer', name_fa: 'کاوشگر کد', description: 'A starter title for new learners.', cost: 100, value: 'Code Explorer' },
    { id: 'title-bug-hunter', type: 'title', name: 'Bug Hunter', name_fa: 'شکارچی باگ', description: 'Show that you track down bugs.', cost: 200, value: 'Bug Hunter' },
    { id: 'title-algorithm-ace', type: 'title', name: 'Algorithm Ace', name_fa: 'استاد الگوریتم', description: 'A title for strong problem solvers.', cost: 350, value: 'Algorithm Ace' },
    { id: 'title-learnio-legend', type: 'title', name: 'Learnio Legend', name_fa: 'افسانه لرنیو', description: 'The highest title in the shop.', cost: 600, value: 'Learnio Legend' },
    { id: 'theme-aurora', type: 'theme', name: 'Aurora Theme', name_fa: 'پوسته شفق', description: 'Teal and violet colors for the whole site.', cost: 200, value: 'aurora' },
    { id: 'theme-sunset', type: 'theme', name: 'Sunset Theme', name_fa: 'پوسته غروب', description: 'Warm orange and gold colors.', cost: 250, value: 'sunset' },
    { id: 'theme-forest', type: 'theme', name: 'Forest Theme', name_fa: 'پوسته جنگل', description: 'Fresh green colors for focused study.', cost: 250, value: 'forest' },
    { id: 'theme-ocean', type: 'theme', name: 'Ocean Theme', name_fa: 'پوسته اقیانوس', description: 'Calm blue colors for late-night coding.', cost: 300, value: 'ocean' },
    { id: 'title-warden-north', type: 'title', name: 'Warden of the North', name_fa: 'نگهبان شمال', description: 'A Game of Thrones title for steady defenders of the codebase.', cost: 300, value: 'Warden of the North' },
    { id: 'title-jedi-master', type: 'title', name: 'Jedi Master', name_fa: 'استاد جدای', description: 'A Star Wars title for calm problem solvers.', cost: 400, value: 'Jedi Master' },
    { id: 'title-elden-lord', type: 'title', name: 'Elden Lord', name_fa: 'ارباب الدن رینگ', description: 'An Elden Ring title for learners who never give up.', cost: 500, value: 'Elden Lord' },
    { id: 'title-hogwarts-prefect', type: 'title', name: 'Hogwarts Prefect', name_fa: 'مفتش هاگوارتز', description: 'A Harry Potter title for helpful classmates.', cost: 250, value: 'Hogwarts Prefect' },
    { id: 'theme-winterfell', type: 'theme', name: 'Winterfell Theme', name_fa: 'پوسته وینترفل', description: 'Cold blue and steel colors from Game of Thrones.', cost: 320, value: 'winterfell' },
    { id: 'theme-tatooine', type: 'theme', name: 'Tatooine Theme', name_fa: 'پوسته تاتویین', description: 'Desert gold and binary-sun orange from Star Wars.', cost: 320, value: 'tatooine' },
    { id: 'theme-lands-between', type: 'theme', name: 'The Lands Between Theme', name_fa: 'پوسته سرزمین‌های میانی', description: 'Ancient gold and ash from Elden Ring.', cost: 350, value: 'landsbetween' },
    { id: 'theme-matrix', type: 'theme', name: 'Matrix Theme', name_fa: 'پوسته ماتریکس', description: 'Green terminal glow for late-night hackers.', cost: 360, value: 'matrix' }
];

function findReward(rewardId) {
    return catalog.find(item => item.id === rewardId) || null;
}

function listRewards(db, userId) {
    const user = db.prepare('SELECT xp, level, active_theme, active_title FROM users WHERE id = ?').get(userId);
    if (!user) throw Object.assign(new Error('User not found.'), { status: 404 });
    const owned = new Map(db.prepare('SELECT reward_id, redeemed_at FROM user_rewards WHERE user_id = ?').all(userId).map(row => [row.reward_id, row.redeemed_at]));
    return {
        xp: Number(user.xp) || 0,
        level: Number(user.level) || 1,
        activeTheme: user.active_theme || '',
        activeTitle: user.active_title || '',
        rewards: catalog.map(item => {
            const isOwned = owned.has(item.id);
            const equipped = item.type === 'theme' ? user.active_theme === item.value : user.active_title === item.value;
            return { ...item, owned: isOwned, equipped: isOwned && equipped, redeemedAt: owned.get(item.id) || null };
        })
    };
}

function redeemReward(db, userId, rewardId) {
    const reward = findReward(rewardId);
    if (!reward) throw Object.assign(new Error('Reward not found.'), { status: 404 });
    return db.transaction(() => {
        const user = db.prepare('SELECT xp, level FROM users WHERE id = ?').get(userId);
        if (!user) throw Object.assign(new Error('User not found.'), { status: 404 });
        if (db.prepare('SELECT 1 FROM user_rewards WHERE user_id = ? AND reward_id = ?').get(userId, reward.id)) {
            throw Object.assign(new Error('Reward already owned.'), { status: 409 });
        }
        if (Number(user.xp) < reward.cost) {
            throw Object.assign(new Error('Not enough XP for this reward.'), { status: 409 });
        }
        const entry = db.prepare('INSERT OR IGNORE INTO xp_ledger(user_id, source_key, amount) VALUES (?, ?, ?)').run(userId, 'reward:' + reward.id, -reward.cost);
        if (!entry.changes) throw Object.assign(new Error('Reward already redeemed.'), { status: 409 });
        // Spending XP never lowers the level; level is based on lifetime earned XP.
        db.prepare('UPDATE users SET xp = xp - ? WHERE id = ?').run(reward.cost, userId);
        db.prepare('INSERT INTO user_rewards(user_id, reward_id) VALUES (?, ?)').run(userId, reward.id);
        // Equip the new reward immediately so the learner sees it.
        if (reward.type === 'theme') db.prepare('UPDATE users SET active_theme = ? WHERE id = ?').run(reward.value, userId);
        else db.prepare('UPDATE users SET active_title = ? WHERE id = ?').run(reward.value, userId);
        return listRewards(db, userId);
    }).immediate();
}

function equipReward(db, userId, rewardId) {
    const reward = findReward(rewardId);
    if (!reward) throw Object.assign(new Error('Reward not found.'), { status: 404 });
    return db.transaction(() => {
        if (!db.prepare('SELECT 1 FROM user_rewards WHERE user_id = ? AND reward_id = ?').get(userId, reward.id)) {
            throw Object.assign(new Error('Redeem this reward before equipping it.'), { status: 409 });
        }
        const user = db.prepare('SELECT active_theme, active_title FROM users WHERE id = ?').get(userId);
        if (reward.type === 'theme') {
            const next = user.active_theme === reward.value ? '' : reward.value;
            db.prepare('UPDATE users SET active_theme = ? WHERE id = ?').run(next, userId);
        } else {
            const next = user.active_title === reward.value ? '' : reward.value;
            db.prepare('UPDATE users SET active_title = ? WHERE id = ?').run(next, userId);
        }
        return listRewards(db, userId);
    }).immediate();
}

module.exports = { catalog, findReward, listRewards, redeemReward, equipReward };
