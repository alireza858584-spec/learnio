const definitions = [
    {id:'code-starter',title:'Code Starter',description:'Complete your first exercise.',metric:'completedExercises',target:1},
    {id:'practice-pro',title:'Practice Pro',description:'Complete 5 different exercises.',metric:'completedExercises',target:5},
    {id:'xp-collector',title:'XP Collector',description:'Earn 1,000 XP.',metric:'xp',target:1000},
    {id:'seven-day-streak',title:'7-Day Streak',description:'Learn on 7 consecutive UTC days.',metric:'longestStreak',target:7},
    {id:'project-builder',title:'Project Builder',description:'Complete your first project.',metric:'completedProjects',target:1}
];
function streaks(days, now=new Date()) {
    const valid=[...new Set(days)].filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=now.toISOString().slice(0,10)).sort();
    const seen=new Set(valid);let longestStreak=0,run=0,previous;
    for(const day of valid){const n=Date.parse(day+'T00:00:00Z');run=previous!==undefined&&n-previous===86400000?run+1:1;longestStreak=Math.max(longestStreak,run);previous=n;}
    const today=new Date(now);today.setUTCHours(0,0,0,0);
    if(!seen.has(today.toISOString().slice(0,10)))today.setUTCDate(today.getUTCDate()-1);
    let streak=0;while(seen.has(today.toISOString().slice(0,10))){streak++;today.setUTCDate(today.getUTCDate()-1);}
    return {streak,longestStreak};
}
function syncAchievements(db,userId){
    return db.transaction(()=>{
        const user=db.prepare('SELECT xp,level FROM users WHERE id=?').get(userId);
        const counts=db.prepare(`SELECT COUNT(CASE WHEN e.activity_type<>'project' THEN 1 END) AS completedExercises, COUNT(CASE WHEN e.activity_type='project' THEN 1 END) AS completedProjects FROM user_exercise_progress p JOIN exercises e ON e.id=p.exercise_id WHERE p.user_id=? AND p.completed_at IS NOT NULL`).get(userId);
        const days=db.prepare(`SELECT DISTINCT day FROM (SELECT date(completed_at) AS day FROM user_lesson_progress WHERE user_id=? UNION SELECT date(completed_at) FROM user_exercise_progress WHERE user_id=? AND completed_at IS NOT NULL UNION SELECT date(created_at) FROM exercise_submissions WHERE user_id=? AND status='passed') WHERE day IS NOT NULL`).all(userId,userId,userId).map(x=>x.day);
        const stats={...user,...counts,...streaks(days)};
        const insert=db.prepare('INSERT OR IGNORE INTO user_achievements(user_id,achievement_id) VALUES (?,?)');
        for(const a of definitions)if(stats[a.metric]>=a.target)insert.run(userId,a.id);
        const dates=new Map(db.prepare('SELECT achievement_id,unlocked_at FROM user_achievements WHERE user_id=?').all(userId).map(x=>[x.achievement_id,x.unlocked_at]));
        return {...stats,achievements:definitions.map(a=>({...a,progress:dates.has(a.id)?a.target:Math.min(stats[a.metric],a.target),unlocked:dates.has(a.id),unlockedAt:dates.get(a.id)||null}))};
    })();
}
module.exports={streaks,syncAchievements};
