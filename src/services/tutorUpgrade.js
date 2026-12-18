// Tutor role upgrade requests. The learner pays 50,000 toman offline and an
// administrator changes the role from student to instructor after payment.
const { randomUUID } = require('node:crypto');

const TUTOR_PRICE_TOMAN = 50000;

function fail(message, status, code) {
    return Object.assign(new Error(message), { status, code });
}

function latestRequest(db, userId) {
    return db.prepare('SELECT id,status,price_toman,created_at,resolved_at FROM tutor_requests WHERE user_id=? ORDER BY created_at DESC, rowid DESC LIMIT 1').get(userId) || null;
}

function getTutorState(db, userId) {
    const user = db.prepare('SELECT role FROM users WHERE id=?').get(userId);
    if (!user) throw fail('User not found.', 404);
    return { priceToman: TUTOR_PRICE_TOMAN, role: user.role, latestRequest: latestRequest(db, userId) };
}

function requestTutorUpgrade(db, userId) {
    return db.transaction(() => {
        const user = db.prepare('SELECT id,name,email,role FROM users WHERE id=?').get(userId);
        if (!user) throw fail('User not found.', 404);
        if (user.role !== 'student') throw fail('Only student accounts can upgrade to Tutor.', 409, 'ALREADY_TUTOR');
        const pending = db.prepare("SELECT id,status,price_toman,created_at,resolved_at FROM tutor_requests WHERE user_id=? AND status='pending' ORDER BY created_at DESC LIMIT 1").get(userId);
        if (pending) return { created: false, request: pending, priceToman: TUTOR_PRICE_TOMAN };
        const id = randomUUID();
        db.prepare('INSERT INTO tutor_requests(id,user_id,price_toman) VALUES (?,?,?)').run(id, userId, TUTOR_PRICE_TOMAN);
        const admins = db.prepare("SELECT id FROM users WHERE role='admin' AND account_status='active'").all();
        const notify = db.prepare('INSERT INTO notifications(id,user_id,message) VALUES (?,?,?)');
        for (const admin of admins) notify.run(randomUUID(), admin.id, `New Tutor upgrade request from ${user.name || user.email}.`);
        return { created: true, request: latestRequest(db, userId), priceToman: TUTOR_PRICE_TOMAN };
    }).immediate();
}

function listTutorRequests(db) {
    return db.prepare(`SELECT r.id,r.status,r.price_toman,r.created_at,r.resolved_at,u.id AS user_id,u.name,u.email
        FROM tutor_requests r JOIN users u ON u.id=r.user_id
        ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.created_at DESC, r.rowid DESC LIMIT 100`).all();
}

function resolveTutorRequest(db, adminId, requestId, action) {
    return db.transaction(() => {
        const request = db.prepare('SELECT id,user_id,status FROM tutor_requests WHERE id=?').get(requestId);
        if (!request) throw fail('Request not found.', 404);
        if (request.status !== 'pending') throw fail('This request was already handled.', 409);
        const notify = db.prepare('INSERT INTO notifications(id,user_id,message) VALUES (?,?,?)');
        const audit = db.prepare('INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,?,?)');
        if (action === 'approve') {
            const user = db.prepare('SELECT role FROM users WHERE id=?').get(request.user_id);
            if (!user || user.role !== 'student') throw fail('This account is no longer a student.', 409);
            db.prepare("UPDATE users SET role='instructor' WHERE id=? AND role='student'").run(request.user_id);
            db.prepare("UPDATE tutor_requests SET status='approved',resolved_at=CURRENT_TIMESTAMP,resolved_by=? WHERE id=?").run(adminId, request.id);
            notify.run(randomUUID(), request.user_id, 'Your Tutor upgrade is approved. Sign in again to open the Instructor panel.');
            audit.run(adminId, 'tutor.approved', request.id);
            return { id: request.id, status: 'approved', userId: request.user_id, role: 'instructor' };
        }
        db.prepare("UPDATE tutor_requests SET status='rejected',resolved_at=CURRENT_TIMESTAMP,resolved_by=? WHERE id=?").run(adminId, request.id);
        notify.run(randomUUID(), request.user_id, 'Your Tutor upgrade request was rejected. Contact the administrator for help.');
        audit.run(adminId, 'tutor.rejected', request.id);
        return { id: request.id, status: 'rejected', userId: request.user_id, role: 'student' };
    }).immediate();
}

module.exports = { TUTOR_PRICE_TOMAN, getTutorState, requestTutorUpgrade, listTutorRequests, resolveTutorRequest };
