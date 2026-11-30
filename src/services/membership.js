// Only the advanced_ai entitlement currently has a working premium benefit.
// Payment is intentionally not simulated. Administrators grant time-limited access.
function dailyLimits(env=process.env){
    // Free access is always zero, including when a legacy environment variable is set.
    const free=0,premium=Number(env.AI_PREMIUM_DAILY_LIMIT||100);
    if(!Number.isSafeInteger(premium)||premium<1||premium>1000)throw Object.assign(new Error('AI limit configuration invalid.'),{status:503});
    return {free,premium};
}
function getMembership(db,userId,now=Date.now()){
    const limits=dailyLimits();
    const grant=db.prepare("SELECT expires_at FROM entitlements WHERE user_id=? AND feature='advanced_ai' AND expires_at>?").get(userId,now);
    const plan=grant?'premium':'free';
    const used=db.prepare("SELECT COUNT(*) AS n FROM ai_usage WHERE user_id=? AND date(created_at)=date('now')").get(userId).n;
    return {plan,aiEnabled:plan==='premium',expiresAt:grant?.expires_at||null,limits,used,remaining:Math.max(0,limits[plan]-used),paymentsEnabled:false};
}
module.exports={dailyLimits,getMembership};
