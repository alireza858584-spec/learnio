// Premium subscription purchase requests. No payment gateway is connected yet:
// a learner requests the plan and an administrator activates it after payment.
const { randomUUID } = require('node:crypto');

const PREMIUM_PRICE_TOMAN = 189000;
const PREMIUM_DAYS = 30;

function fail(message, status, code) {
    return Object.assign(new Error(message), { status, code });
}

function isPremium(db, userId, now = Date.now()) {
    return Boolean(db.prepare("SELECT 1 FROM entitlements WHERE user_id=? AND feature='advanced_ai' AND expires_at>?").get(userId, now));
}

function latestRequest(db, userId) {
    return db.prepare('SELECT id,status,price_toman,created_at,resolved_at FROM subscription_requests WHERE user_id=? ORDER BY created_at DESC, rowid DESC LIMIT 1').get(userId) || null;
}

function getSubscriptionState(db, userId) {
    return { priceToman: PREMIUM_PRICE_TOMAN, days: PREMIUM_DAYS, latestRequest: latestRequest(db, userId) };
}

function requestSubscription(db, userId, now = Date.now()) {
    return db.transaction(() => {
        const user = db.prepare('SELECT id,name,email FROM users WHERE id=?').get(userId);
        if (!user) throw fail('User not found.', 404);
        if (isPremium(db, userId, now)) throw fail('Premium is already active for this account.', 409, 'ALREADY_PREMIUM');
        const pending = db.prepare("SELECT id,status,price_toman,created_at,resolved_at FROM subscription_requests WHERE user_id=? AND status='pending' ORDER BY created_at DESC LIMIT 1").get(userId);
        if (pending) return { created: false, request: pending, priceToman: PREMIUM_PRICE_TOMAN, days: PREMIUM_DAYS };
        const id = randomUUID();
        db.prepare('INSERT INTO subscription_requests(id,user_id,price_toman) VALUES (?,?,?)').run(id, userId, PREMIUM_PRICE_TOMAN);
        const admins = db.prepare("SELECT id FROM users WHERE role='admin' AND account_status='active'").all();
        const notify = db.prepare('INSERT INTO notifications(id,user_id,message) VALUES (?,?,?)');
        for (const admin of admins) notify.run(randomUUID(), admin.id, `New Premium subscription request from ${user.name || user.email}.`);
        return { created: true, request: latestRequest(db, userId), priceToman: PREMIUM_PRICE_TOMAN, days: PREMIUM_DAYS };
    }).immediate();
}

function listSubscriptionRequests(db) {
    return db.prepare(`SELECT r.id,r.status,r.price_toman,r.created_at,r.resolved_at,u.id AS user_id,u.name,u.email
        FROM subscription_requests r JOIN users u ON u.id=r.user_id
        ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.created_at DESC, r.rowid DESC LIMIT 100`).all();
}

function resolveSubscriptionRequest(db, adminId, requestId, action, now = Date.now()) {
    return db.transaction(() => {
        const request = db.prepare('SELECT id,user_id,status FROM subscription_requests WHERE id=?').get(requestId);
        if (!request) throw fail('Request not found.', 404);
        if (request.status !== 'pending') throw fail('This request was already handled.', 409);
        const notify = db.prepare('INSERT INTO notifications(id,user_id,message) VALUES (?,?,?)');
        const audit = db.prepare('INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,?,?)');
        if (action === 'approve') {
            const existing = db.prepare("SELECT expires_at FROM entitlements WHERE user_id=? AND feature='advanced_ai'").get(request.user_id);
            const base = existing && existing.expires_at > now ? existing.expires_at : now;
            const expiresAt = base + PREMIUM_DAYS * 86400000;
            db.prepare("INSERT INTO entitlements(user_id,feature,expires_at) VALUES (?,'advanced_ai',?) ON CONFLICT(user_id,feature) DO UPDATE SET expires_at=excluded.expires_at").run(request.user_id, expiresAt);
            db.prepare("UPDATE subscription_requests SET status='approved',resolved_at=?,resolved_by=? WHERE id=?").run(new Date(now).toISOString(), adminId, request.id);
            notify.run(randomUUID(), request.user_id, `Your Premium subscription is active until ${new Date(expiresAt).toISOString().slice(0, 10)}.`);
            audit.run(adminId, 'subscription.approved', request.id);
            return { id: request.id, status: 'approved', userId: request.user_id, expiresAt };
        }
        db.prepare("UPDATE subscription_requests SET status='rejected',resolved_at=?,resolved_by=? WHERE id=?").run(new Date(now).toISOString(), adminId, request.id);
        notify.run(randomUUID(), request.user_id, 'Your Premium subscription request was rejected. Contact the administrator for help.');
        audit.run(adminId, 'subscription.rejected', request.id);
        return { id: request.id, status: 'rejected', userId: request.user_id, expiresAt: null };
    }).immediate();
}

module.exports = { PREMIUM_PRICE_TOMAN, PREMIUM_DAYS, getSubscriptionState, requestSubscription, listSubscriptionRequests, resolveSubscriptionRequest };
