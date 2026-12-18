// Shared per-user lock for Tutor and instructor review in this single-process deployment.
const pendingUsers = new Set();
module.exports = {pendingUsers};
