const express = require('express');
const { randomUUID, randomBytes } = require('node:crypto');
const {z} = require('zod');
const db = require('../database');
const {syncAchievements}=require('../services/learningAchievements');
const {getMembership}=require('../services/membership');
const {authenticate} = require('../middleware/auth');
const {gradeSubmission} = require('../services/gradingService');
const {rateLimit} = require('express-rate-limit');
const {reviewSubmission}=require('../services/instructorAiReview');
const {listRewards,redeemReward,equipReward}=require('../services/rewards');
const {getSubscriptionState,requestSubscription,listSubscriptionRequests,resolveSubscriptionRequest}=require('../services/subscription');
const {getTutorState,requestTutorUpgrade,listTutorRequests,resolveTutorRequest}=require('../services/tutorUpgrade');
const {giftState,sendGift,toggleFeaturedGift,findGift}=require('../services/gifts');
const {levelProgress,activeBoost,rewardTable}=require('../services/levels');
const router = express.Router();
router.use(authenticate);
const role = (...roles) => (req,res,next) => roles.includes(req.user.role) ? next() : res.status(403).json({error:'Permission denied.'});
const student=role('student'), teacher=role('instructor','admin'), admin=role('admin');
const text = max=>z.string().trim().min(1).max(max);
const id = text(100);
const notFound = res=>res.status(404).json({error:'Resource not found.'});
const invalid = res=>res.status(400).json({error:'Invalid request data.'});
const parse = (schema,req,res)=>{const p=schema.safeParse(req.body); if(!p.success){invalid(res);return null;}return p.data;};
function classroom(req) {return db.prepare('SELECT * FROM classrooms WHERE id=? AND instructor_id=?').get(req.params.id,req.user.id);}
function audit(actor,action,target){db.prepare('INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,?,?)').run(actor,action,target);}
function notify(user,message){db.prepare('INSERT INTO notifications(id,user_id,message) VALUES (?,?,?)').run(randomUUID(),user,message);}
router.get('/learning',student,(req,res)=>res.json(syncAchievements(db,req.user.id)));
router.get('/rewards',student,(req,res)=>res.json(listRewards(db,req.user.id)));
router.post('/rewards/:id/redeem',student,rateLimit({windowMs:60000,limit:20,keyGenerator:req=>req.user.id}),(req,res,next)=>{
    try{res.json(redeemReward(db,req.user.id,req.params.id));}catch(error){if(error.status&&[404,409].includes(error.status))return res.status(error.status).json({error:error.message});next(error);}
});
router.post('/rewards/:id/equip',student,(req,res,next)=>{
    try{res.json(equipReward(db,req.user.id,req.params.id));}catch(error){if(error.status&&[404,409].includes(error.status))return res.status(error.status).json({error:error.message});next(error);}
});
router.get('/projects',student,(req,res)=>res.json({projects:db.prepare(`SELECT e.id,e.title,e.description,e.xp_reward,e.language,u.lesson_id,c.id AS course_id,c.title AS course_title,c.difficulty,l.title AS prerequisite_lesson,CASE WHEN u.lesson_id IS NULL OR lp.completed_at IS NOT NULL THEN 1 ELSE 0 END AS unlocked,p.completed_at FROM exercises e JOIN courses c ON c.id=e.course_id LEFT JOIN project_unlocks u ON u.exercise_id=e.id LEFT JOIN lessons l ON l.id=u.lesson_id LEFT JOIN user_lesson_progress lp ON lp.lesson_id=u.lesson_id AND lp.user_id=? LEFT JOIN user_exercise_progress p ON p.exercise_id=e.id AND p.user_id=? WHERE e.activity_type='project' AND e.is_published=1 AND c.is_published=1 AND (e.id LIKE 'learnio-project-%' OR e.id='learnio-next-project-score-report') ORDER BY c.difficulty,e.title LIMIT 100`).all(req.user.id,req.user.id)}));
router.get('/notifications',(req,res)=>res.json({notifications:db.prepare('SELECT id,message,created_at,read_at FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100').all(req.user.id)}));
router.post('/notifications/:id/read',(req,res)=>{
    const r=db.prepare('UPDATE notifications SET read_at=COALESCE(read_at,CURRENT_TIMESTAMP) WHERE id=? AND user_id=?').run(req.params.id,req.user.id);if(!r.changes)return notFound(res);res.json({ok:true});
});
router.get('/classrooms',teacher,(req,res)=>res.json({classrooms:db.prepare(`SELECT c.*, (SELECT COUNT(*) FROM classroom_members m WHERE m.classroom_id=c.id) studentCount,(SELECT COUNT(*) FROM assignments a WHERE a.classroom_id=c.id) assignmentCount FROM classrooms c WHERE instructor_id=? ORDER BY created_at DESC LIMIT 100`).all(req.user.id)}));
router.post('/classrooms',teacher,(req,res)=>{
    const p=parse(z.object({title:text(120)}),req,res);if(!p)return;
    const classroomId=randomUUID(),joinCode=randomBytes(12).toString('hex');
    db.prepare('INSERT INTO classrooms(id,instructor_id,title,join_code) VALUES (?,?,?,?)').run(classroomId,req.user.id,p.title,joinCode);res.status(201).json({id:classroomId,joinCode});
});
router.post('/classrooms/join',student,rateLimit({windowMs:60000,limit:10,keyGenerator:req=>req.user.id}),(req,res)=>{
    const p=parse(z.object({code:z.string().regex(/^[a-f0-9]{24}$/)}),req,res);if(!p)return;
    const c=db.prepare('SELECT id,title,instructor_id FROM classrooms WHERE join_code=?').get(p.code);if(!c)return notFound(res);
    db.transaction(()=>{const r=db.prepare('INSERT OR IGNORE INTO classroom_members(classroom_id,student_id) VALUES (?,?)').run(c.id,req.user.id);if(r.changes)notify(c.instructor_id,'A student joined '+c.title);})();res.json({id:c.id,title:c.title});
});
router.get('/classrooms/:id',teacher,(req,res)=>{
    const c=classroom(req);if(!c)return notFound(res);
    const students=db.prepare(`SELECT u.id,u.name,m.joined_at,(SELECT COUNT(*) FROM assignment_submissions s JOIN assignments a ON a.id=s.assignment_id WHERE a.classroom_id=m.classroom_id AND s.student_id=u.id AND s.status='passed') AS passedSubmissions FROM classroom_members m JOIN users u ON u.id=m.student_id WHERE m.classroom_id=? ORDER BY u.name LIMIT 250`).all(c.id);
    const assignments=db.prepare('SELECT id,title,exercise_id,due_at FROM assignments WHERE classroom_id=? ORDER BY due_at LIMIT 250').all(c.id);
    res.json({classroom:c,students,assignments});
});
router.post('/classrooms/:id/assignments',teacher,(req,res)=>{
    const c=classroom(req);if(!c)return notFound(res);
    const customSchema=z.object({description:text(5000),functionName:z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,63}$/),starterCode:z.string().max(20000).default(''),language:z.enum(['python','javascript']).default('python'),testCases:z.array(z.object({args:z.array(z.json()).max(20),expected:z.json(),hidden:z.boolean().default(false)})).min(1).max(25)});
    const p=parse(z.object({title:text(160),dueAt:z.string().datetime({offset:true}),exerciseId:id.optional(),custom:customSchema.optional()}),req,res);if(!p)return;
    if(!p.exerciseId===!p.custom)return res.status(400).json({error:'Provide either an exercise or custom assignment details.'});
    if(!Number.isFinite(Date.parse(p.dueAt))||Date.parse(p.dueAt)<=Date.now())return invalid(res);
    let exerciseId=p.exerciseId;
    if(p.exerciseId){
        const ex=db.prepare(`SELECT e.id,e.is_published,e.language,e.activity_type,e.course_id,c.is_published AS course_published FROM exercises e JOIN courses c ON c.id=e.course_id WHERE e.id=?`).get(p.exerciseId);if(!ex||ex.is_published!==1||ex.language!=='python'||!['code','project'].includes(ex.activity_type))return res.status(404).json({error:'Exercise not found or not published. Create an exercise first in one of your courses.'});let allowed=req.user.role==='admin'||ex.course_published===1;if(!allowed){const owner=db.prepare('SELECT 1 FROM course_owners WHERE course_id=? AND owner_id=?').get(ex.course_id,req.user.id);if(owner)allowed=true;}if(!allowed)return res.status(404).json({error:'Exercise not found or not published. Create an exercise first in one of your courses.'});
    }
    const assignmentId=randomUUID();
    db.transaction(()=>{
        if(p.custom){
            const customCourseId='custom-course-'+req.user.id;
            db.prepare(`INSERT OR IGNORE INTO courses(id,title,slug,description,difficulty,is_published) VALUES (?,?,?,?,?,0)`).run(customCourseId,'Custom assignments',('custom-'+req.user.id).toLowerCase(),'Private assignments created by the instructor.','beginner');
            db.prepare('INSERT OR IGNORE INTO course_owners(course_id,owner_id) VALUES (?,?)').run(customCourseId,req.user.id);
            exerciseId=randomUUID();
            const exerciseTitle=(p.title+' · '+assignmentId.slice(0,8)).slice(0,160);
            db.prepare(`INSERT INTO exercises(id,course_id,lesson_id,title,description,language,function_name,starter_code,xp_reward,is_published,activity_type) VALUES (?,?,NULL,?,?,?,?,?,0,0,'code')`).run(exerciseId,customCourseId,exerciseTitle,p.custom.description,p.custom.language,p.custom.functionName,p.custom.starterCode);
            const stmt=db.prepare('INSERT INTO exercise_test_cases(id,exercise_id,input_json,expected_json,is_hidden,position) VALUES (?,?,?,?,?,?)');
            p.custom.testCases.forEach((t,i)=>stmt.run(randomUUID(),exerciseId,JSON.stringify(t.args),JSON.stringify(t.expected),Number(Boolean(t.hidden)),i+1));
        }
        db.prepare('INSERT INTO assignments(id,classroom_id,exercise_id,title,due_at) VALUES (?,?,?,?,?)').run(assignmentId,c.id,exerciseId,p.title,new Date(p.dueAt).toISOString());
        for(const member of db.prepare('SELECT student_id FROM classroom_members WHERE classroom_id=?').all(c.id))notify(member.student_id,'New assignment: '+p.title);
    })();
    res.status(201).json({id:assignmentId,exerciseId});
});
router.get('/assignments',student,(req,res)=>res.json({assignments:db.prepare(`SELECT a.id,a.title,a.due_at,c.title AS classroom,e.title AS exercise,e.description,e.starter_code,e.language,r.feedback,(SELECT MAX(score) FROM assignment_submissions s WHERE s.assignment_id=a.id AND s.student_id=m.student_id AND s.status<>'running') bestScore FROM assignments a JOIN classroom_members m ON m.classroom_id=a.classroom_id JOIN classrooms c ON c.id=a.classroom_id JOIN exercises e ON e.id=a.exercise_id LEFT JOIN assignment_reviews r ON r.assignment_id=a.id AND r.student_id=m.student_id WHERE m.student_id=? ORDER BY a.due_at LIMIT 100`).all(req.user.id)}));
router.post('/assignments/:id/submit',student,rateLimit({windowMs:60000,limit:5,keyGenerator:req=>req.user.id}),async(req,res,next)=>{
    const p=parse(z.object({code:z.string().min(1).max(20000)}),req,res);if(!p)return;
    const a=db.prepare(`SELECT a.id AS assignment_id,a.due_at,e.* FROM assignments a JOIN classroom_members m ON m.classroom_id=a.classroom_id JOIN exercises e ON e.id=a.exercise_id WHERE a.id=? AND m.student_id=?`).get(req.params.id,req.user.id);if(!a)return notFound(res);
    if(Date.parse(a.due_at)<=Date.now())return res.status(409).json({error:'Assignment deadline passed.'});
    const sid=randomUUID();const accepted=db.transaction(()=>{const count=db.prepare('SELECT COUNT(*) n FROM assignment_submissions WHERE assignment_id=? AND student_id=? AND infrastructure_error=0').get(a.assignment_id,req.user.id).n;if(count>=3||db.prepare("SELECT 1 FROM assignment_submissions WHERE assignment_id=? AND student_id=? AND status='running'").get(a.assignment_id,req.user.id))return false;db.prepare("INSERT INTO assignment_submissions(id,assignment_id,student_id,source_code,status) VALUES (?,?,?,?,'running')").run(sid,a.assignment_id,req.user.id,p.code);return true;})();if(!accepted)return res.status(429).json({error:'Submission in progress or attempt limit reached.'});
    try{const g=await gradeSubmission(a,p.code);const score=Math.round(100*g.passed/g.total);db.prepare('UPDATE assignment_submissions SET status=?,score=? WHERE id=?').run(g.status,score,sid);res.json({status:g.status,score,publicResults:g.publicResults});}catch(error){db.prepare("UPDATE assignment_submissions SET status='error',infrastructure_error=1 WHERE id=? AND status='running'").run(sid);next(error);}
});
router.get('/classrooms/:id/assignments/:assignmentId/submissions',teacher,(req,res)=>{
    const c=classroom(req);if(!c)return notFound(res);
    if(!db.prepare('SELECT 1 FROM assignments WHERE id=? AND classroom_id=?').get(req.params.assignmentId,c.id))return notFound(res);
    res.json({submissions:db.prepare(`SELECT s.id,s.student_id,u.name,s.status,s.score,s.source_code,s.created_at,s.infrastructure_error FROM assignment_submissions s JOIN users u ON u.id=s.student_id WHERE assignment_id=? ORDER BY s.created_at DESC LIMIT 100`).all(req.params.assignmentId)});
});
router.post('/classrooms/:id/assignments/:assignmentId/submissions/:submissionId/ai-review',teacher,rateLimit({windowMs:600000,limit:10,keyGenerator:req=>req.user.id}),async(req,res,next)=>{
    try{res.json(await reviewSubmission(db,req.user,{classId:req.params.id,assignmentId:req.params.assignmentId,submissionId:req.params.submissionId,sessionId:req.sessionId}));}
    catch(e){if(e.code&&[403,404,409,413,429,502,503,504].includes(e.status))return res.status(e.status).json({error:e.message,code:e.code});next(e);}
});
router.put('/classrooms/:id/assignments/:assignmentId/feedback',teacher,(req,res)=>{
    const c=classroom(req);if(!c)return notFound(res);const p=parse(z.object({studentId:id,feedback:text(4000)}),req,res);if(!p)return;
    if(!db.prepare(`SELECT 1 FROM assignments a JOIN classroom_members m ON m.classroom_id=a.classroom_id WHERE a.id=? AND a.classroom_id=? AND m.student_id=?`).get(req.params.assignmentId,c.id,p.studentId))return notFound(res);
    db.transaction(()=>{db.prepare(`INSERT INTO assignment_reviews(assignment_id,student_id,feedback) VALUES (?,?,?) ON CONFLICT(assignment_id,student_id) DO UPDATE SET feedback=excluded.feedback,updated_at=CURRENT_TIMESTAMP`).run(req.params.assignmentId,p.studentId,p.feedback);notify(p.studentId,'Your instructor provided assignment feedback.');})();res.json({ok:true});
});
function canEdit(user,courseId){return Boolean(db.prepare(`SELECT c.id FROM courses c LEFT JOIN course_owners o ON o.course_id=c.id WHERE c.id=? AND (?='admin' OR o.owner_id=?)`).get(courseId,user.role,user.id));}
router.get('/author/courses',teacher,(req,res)=>res.json({courses:db.prepare(`SELECT c.* FROM courses c LEFT JOIN course_owners o ON o.course_id=c.id WHERE (?='admin' OR o.owner_id=?) AND c.id NOT LIKE 'custom-course-%' ORDER BY c.title LIMIT 100`).all(req.user.role,req.user.id)}));
router.get('/author/exercises',teacher,(req,res)=>res.json({exercises:db.prepare(`SELECT DISTINCT e.id,e.title,c.title AS course_title FROM exercises e JOIN courses c ON c.id=e.course_id WHERE e.is_published=1 AND e.language='python' AND e.activity_type IN ('code','project') ORDER BY c.title,e.title LIMIT 500`).all()}));
router.post('/author/courses',teacher,(req,res)=>{
    const p=parse(z.object({title:text(160),description:text(4000),slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),difficulty:z.enum(['beginner','intermediate','advanced'])}),req,res);if(!p)return;const courseId=randomUUID();
    if(db.prepare('SELECT 1 FROM courses WHERE slug=?').get(p.slug))return res.status(409).json({error:'Course slug exists.'});
    db.transaction(()=>{db.prepare('INSERT INTO courses(id,title,slug,description,difficulty) VALUES (?,?,?,?,?)').run(courseId,p.title,p.slug,p.description,p.difficulty);db.prepare('INSERT INTO course_owners(course_id,owner_id) VALUES (?,?)').run(courseId,req.user.id);})();res.status(201).json({id:courseId});
});
router.patch('/author/courses/:id',teacher,(req,res)=>{
    if(!canEdit(req.user,req.params.id))return notFound(res);const p=parse(z.object({title:text(160),description:text(4000),isPublished:z.boolean()}),req,res);if(!p)return;
    db.prepare('UPDATE courses SET title=?,description=?,is_published=? WHERE id=?').run(p.title,p.description,Number(p.isPublished),req.params.id);res.json({ok:true});
});
router.post('/author/courses/:id/lessons',teacher,(req,res)=>{
    if(!canEdit(req.user,req.params.id))return notFound(res);const p=parse(z.object({title:text(160),content:text(15000),position:z.number().int().min(0).max(10000)}),req,res);if(!p)return;const lessonId=randomUUID();
    if(db.prepare('SELECT 1 FROM lessons WHERE course_id=? AND position=?').get(req.params.id,p.position))return res.status(409).json({error:'Lesson position already exists.'});
    db.prepare('INSERT INTO lessons(id,course_id,title,content,position) VALUES (?,?,?,?,?)').run(lessonId,req.params.id,p.title,p.content,p.position);res.status(201).json({id:lessonId});
});
router.post('/author/courses/:id/exercises',teacher,(req,res)=>{
    if(!canEdit(req.user,req.params.id))return notFound(res);
    const p=parse(z.object({title:text(160),description:text(5000),lessonId:id.optional(),type:z.enum(['code','project']),functionName:z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,63}$/),starterCode:z.string().max(20000),xpReward:z.number().int().min(0).max(1000),cases:z.array(z.object({args:z.array(z.json()).max(20),expected:z.json(),hidden:z.boolean()})).min(1).max(25)}),req,res);if(!p)return;
    if(p.lessonId&&!db.prepare('SELECT 1 FROM lessons WHERE id=? AND course_id=?').get(p.lessonId,req.params.id))return invalid(res);
    if(!p.cases.some(c=>!c.hidden)||!p.cases.some(c=>c.hidden))return invalid(res);
    const exerciseId=randomUUID();db.transaction(()=>{db.prepare(`INSERT INTO exercises(id,course_id,lesson_id,title,description,function_name,starter_code,xp_reward,is_published,activity_type) VALUES (?,?,?,?,?,?,?,?,1,?)`).run(exerciseId,req.params.id,p.lessonId||null,p.title,p.description,p.functionName,p.starterCode,p.xpReward,p.type);const stmt=db.prepare('INSERT INTO exercise_test_cases(id,exercise_id,input_json,expected_json,is_hidden,position) VALUES (?,?,?,?,?,?)');p.cases.forEach((c,i)=>stmt.run(randomUUID(),exerciseId,JSON.stringify(c.args),JSON.stringify(c.expected),Number(c.hidden),i+1));})();res.status(201).json({id:exerciseId});
});
router.post('/author/courses/:id/questions',teacher,(req,res)=>{
    if(!canEdit(req.user,req.params.id))return notFound(res);
    const p=parse(z.object({title:text(160),description:text(5000),lessonId:id.optional(),type:z.enum(['choice','output']),options:z.array(text(500)).max(10),answer:text(500),xpReward:z.number().int().min(0).max(1000)}),req,res);if(!p)return;
    if(p.lessonId&&!db.prepare('SELECT 1 FROM lessons WHERE id=? AND course_id=?').get(p.lessonId,req.params.id))return invalid(res);
    if(p.type==='choice'&&(p.options.length<2||new Set(p.options).size!==p.options.length||!p.options.includes(p.answer)))return invalid(res);
    if(p.type==='output'&&p.options.length)return invalid(res);
    const eid=randomUUID();db.transaction(()=>{db.prepare('INSERT INTO exercises(id,course_id,lesson_id,title,description,xp_reward,is_published,activity_type) VALUES (?,?,?,?,?,?,1,?)').run(eid,req.params.id,p.lessonId||null,p.title,p.description,p.xpReward,p.type);db.prepare('INSERT INTO exercise_questions(exercise_id,options_json,answer_json) VALUES (?,?,?)').run(eid,JSON.stringify(p.options),JSON.stringify(p.answer));})();res.status(201).json({id:eid});
});
router.get('/admin/overview',admin,(req,res)=>{
    const count=table=>db.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n;
    const roleRows=db.prepare('SELECT role,COUNT(*) n FROM users GROUP BY role').all();const usersByRole={student:0,instructor:0,admin:0};for(const r of roleRows)usersByRole[r.role]=r.n;
    const disabledUsers=db.prepare("SELECT COUNT(*) n FROM users WHERE account_status='disabled'").get().n;
    const pendingPremium=db.prepare("SELECT COUNT(*) n FROM subscription_requests WHERE status='pending'").get().n;
    const pendingTutor=db.prepare("SELECT COUNT(*) n FROM tutor_requests WHERE status='pending'").get().n;
    const openTickets=db.prepare("SELECT COUNT(*) n FROM support_tickets WHERE status='open'").get().n;
    const recentUsers=db.prepare('SELECT id,name,email,role,account_status,created_at FROM users ORDER BY created_at DESC, id DESC LIMIT 8').all();
    res.json({users:count('users'),courses:count('courses'),classrooms:count('classrooms'),submissions:count('exercise_submissions'),assignmentSubmissions:count('assignment_submissions'),usersByRole,disabledUsers,pendingPremium,pendingTutor,openTickets,recentUsers,aiUsage:db.prepare('SELECT COALESCE(SUM(prompt_tokens),0) promptTokens,COALESCE(SUM(completion_tokens),0) completionTokens FROM ai_usage').get(),audit:db.prepare('SELECT action,target_id,created_at FROM audit_events ORDER BY id DESC LIMIT 50').all()});
});
router.get('/admin/users',admin,(req,res)=>{
    const offset=Number(req.query.offset||0);if(!Number.isSafeInteger(offset)||offset<0)return invalid(res);
    const q=typeof req.query.q==='string'?req.query.q.trim().slice(0,100):'';
    const pattern='%'+q.replace(/[\\%_]/g,c=>'\\'+c)+'%';
    const where="WHERE (?='' OR name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\')";
    const users=db.prepare(`SELECT id,name,email,role,account_status FROM users ${where} ORDER BY created_at,id LIMIT 50 OFFSET ?`).all(q,pattern,pattern,offset);
    const total=db.prepare(`SELECT COUNT(*) n FROM users ${where}`).get(q,pattern,pattern).n;
    res.json({users,total,q});
});
router.patch('/admin/users/:id',admin,(req,res)=>{
    if(req.params.id===req.user.id)return res.status(409).json({error:'Cannot modify your own administrative access.'});
    const p=parse(z.object({role:z.enum(['student','instructor','admin']),status:z.enum(['active','disabled'])}),req,res);if(!p)return;
    const target=db.prepare('SELECT id FROM users WHERE id=?').get(req.params.id);if(!target)return notFound(res);
    db.transaction(()=>{db.prepare('UPDATE users SET role=?,account_status=? WHERE id=?').run(p.role,p.status,target.id);db.prepare('DELETE FROM sessions WHERE user_id=?').run(target.id);audit(req.user.id,'account.updated',target.id);})();res.json({ok:true});
});
router.put('/admin/users/:id/entitlements',admin,(req,res)=>{
    const p=parse(z.object({feature:z.enum(['advanced_ai','premium_courses','advanced_reports']),expiresAt:z.number().int().nonnegative()}),req,res);if(!p)return;
    if(!db.prepare('SELECT 1 FROM users WHERE id=?').get(req.params.id))return notFound(res);
    db.transaction(()=>{db.prepare('INSERT INTO entitlements(user_id,feature,expires_at) VALUES (?,?,?) ON CONFLICT(user_id,feature) DO UPDATE SET expires_at=excluded.expires_at').run(req.params.id,p.feature,p.expiresAt);audit(req.user.id,'entitlement.updated',req.params.id);})();res.json({ok:true});
});
router.get('/membership',(req,res)=>{res.set('Cache-Control','no-store, no-cache, must-revalidate, private');res.json(getMembership(db,req.user.id));});
router.get('/premium',(req,res)=>res.json({...getSubscriptionState(db,req.user.id),membership:getMembership(db,req.user.id)}));
router.post('/premium/request',rateLimit({windowMs:60000,limit:5,keyGenerator:req=>req.user.id}),(req,res,next)=>{
    const days=Number(req.body&&req.body.days)||30;
    if(![30,90].includes(days))return res.status(400).json({error:'Invalid plan.'});
    try{const result=requestSubscription(db,req.user.id,days);res.status(result.created?201:200).json({...result,status:result.request.status});}
    catch(error){if(error.status&&[404,409].includes(error.status))return res.status(error.status).json({error:error.message,code:error.code});next(error);}
});
router.get('/admin/subscription-requests',admin,(req,res)=>res.json({requests:listSubscriptionRequests(db)}));
for(const action of ['approve','reject'])router.post('/admin/subscription-requests/:id/'+action,admin,(req,res,next)=>{
    try{res.json(resolveSubscriptionRequest(db,req.user.id,req.params.id,action));}
    catch(error){if(error.status&&[404,409].includes(error.status))return res.status(error.status).json({error:error.message});next(error);}
});
router.get('/tutor',(req,res)=>res.json(getTutorState(db,req.user.id)));
router.post('/tutor/request',rateLimit({windowMs:60000,limit:5,keyGenerator:req=>req.user.id}),(req,res,next)=>{
    try{const result=requestTutorUpgrade(db,req.user.id);res.status(result.created?201:200).json({...result,status:result.request.status});}
    catch(error){if(error.status&&[404,409].includes(error.status))return res.status(error.status).json({error:error.message,code:error.code});next(error);}
});
router.get('/admin/tutor-requests',admin,(req,res)=>res.json({requests:listTutorRequests(db)}));
for(const action of ['approve','reject'])router.post('/admin/tutor-requests/:id/'+action,admin,(req,res,next)=>{
    try{res.json(resolveTutorRequest(db,req.user.id,req.params.id,action));}
    catch(error){if(error.status&&[404,409].includes(error.status))return res.status(error.status).json({error:error.message});next(error);}
});
router.get('/levels',(req,res)=>{
    const user=db.prepare('SELECT xp,level,lifetime_xp FROM users WHERE id=?').get(req.user.id);
    if(!user)return notFound(res);
    const lifetime=Number(user.lifetime_xp)||0;
    res.json({xp:Number(user.xp)||0,lifetimeXp:lifetime,level:Number(user.level)||1,progress:levelProgress(lifetime),boost:activeBoost(db,req.user.id),rewards:rewardTable(10)});
});
router.get('/profile',(req,res)=>{
    const user=db.prepare('SELECT id,name,email,role,xp,level,lifetime_xp,active_title,active_theme,email_verified_at,created_at FROM users WHERE id=?').get(req.user.id);
    if(!user)return notFound(res);
    res.json({user,tutor:getTutorState(db,req.user.id),levels:{progress:levelProgress(Number(user.lifetime_xp)||0),boost:activeBoost(db,req.user.id)}});
});
router.get('/gifts',(req,res)=>res.json(giftState(db,req.user.id)));
router.post('/gifts/received/:id/feature',rateLimit({windowMs:60000,limit:30,keyGenerator:req=>req.user.id}),(req,res,next)=>{
    try{res.json(toggleFeaturedGift(db,req.user.id,req.params.id));}
    catch(error){if(error.status&&[404,409].includes(error.status))return res.status(error.status).json({error:error.message,code:error.code});next(error);}
});
router.post('/gifts/:id/send',rateLimit({windowMs:60000,limit:10,keyGenerator:req=>req.user.id}),(req,res,next)=>{
    const p=parse(z.object({email:z.string().trim().email().max(254),message:z.string().trim().max(140).optional()}),req,res);if(!p)return;
    try{res.json(sendGift(db,req.user.id,req.params.id,p.email,p.message||''));}
    catch(error){if(error.status&&[404,409].includes(error.status))return res.status(error.status).json({error:error.message,code:error.code});next(error);}
});
router.get('/admin/users/:id/membership',admin,(req,res)=>{
    if(!db.prepare('SELECT 1 FROM users WHERE id=?').get(req.params.id))return notFound(res);
    res.json(getMembership(db,req.params.id));
});
router.put('/admin/users/:id/membership',admin,(req,res)=>{
    const p=parse(z.discriminatedUnion('plan',[z.object({plan:z.literal('free')}).strict(),z.object({plan:z.literal('premium'),days:z.number().int().min(1).max(365)}).strict()]),req,res);if(!p)return;
    if(!db.prepare('SELECT 1 FROM users WHERE id=?').get(req.params.id))return notFound(res);
    getMembership(db,req.params.id); // Validate quota configuration before changing access.
    db.transaction(()=>{
        if(p.plan==='free')db.prepare("DELETE FROM entitlements WHERE user_id=? AND feature='advanced_ai'").run(req.params.id);
        else db.prepare("INSERT INTO entitlements(user_id,feature,expires_at) VALUES (?,'advanced_ai',?) ON CONFLICT(user_id,feature) DO UPDATE SET expires_at=excluded.expires_at").run(req.params.id,Date.now()+p.days*86400000);
        audit(req.user.id,'membership.'+p.plan,req.params.id);
    })();
    res.json(getMembership(db,req.params.id));
});
router.get('/entitlements',(req,res)=>res.json({features:db.prepare('SELECT feature,expires_at FROM entitlements WHERE user_id=? AND expires_at>?').all(req.user.id,Date.now()),paymentsEnabled:false}));
// SQLite rejects duplicates atomically, including concurrent requests. Do not expose SQL errors.
// Friends and leaderboard
router.get('/friends',(req,res)=>{
    const uid=req.user.id;
    const userCols='id,name,email,role,xp,level,active_title,active_theme,created_at';
    const friends=db.prepare(`SELECT f.id AS friendship_id,u.id,u.name,u.email,u.role,u.xp,u.level,u.active_title,u.active_theme FROM friendships f JOIN users u ON (u.id=CASE WHEN f.requester_id=? THEN f.addressee_id ELSE f.requester_id END) WHERE (f.requester_id=? OR f.addressee_id=?) AND f.status='accepted' ORDER BY u.name`).all(uid,uid,uid);
    const incoming=db.prepare(`SELECT f.id AS request_id, u.id,u.name,u.email,u.xp,u.level,u.active_title FROM friendships f JOIN users u ON u.id=f.requester_id WHERE f.addressee_id=? AND f.status='pending' ORDER BY f.created_at DESC`).all(uid);
    const outgoing=db.prepare(`SELECT f.id AS request_id, u.id,u.name,u.email,u.xp,u.level,u.active_title FROM friendships f JOIN users u ON u.id=f.addressee_id WHERE f.requester_id=? AND f.status='pending' ORDER BY f.created_at DESC`).all(uid);
    res.json({friends,incoming,outgoing});
});
router.post('/friends/request',rateLimit({windowMs:60000,limit:20,keyGenerator:req=>req.user.id}),(req,res)=>{
    const p=parse(z.object({email:z.string().trim().email().max(254).optional(),userId:z.string().trim().max(100).optional()}),req,res);if(!p)return;
    let target=null;
    if(p.email) target=db.prepare('SELECT id,name,email FROM users WHERE lower(email)=lower(?)').get(p.email);
    else if(p.userId) target=db.prepare('SELECT id,name,email FROM users WHERE id=?').get(p.userId);
    if(!target)return notFound(res);
    if(target.id===req.user.id)return res.status(400).json({error:'You cannot add yourself.'});
    // existing either direction
    const existing=db.prepare('SELECT id,status,requester_id,addressee_id FROM friendships WHERE (requester_id=? AND addressee_id=?) OR (requester_id=? AND addressee_id=?)').get(req.user.id,target.id,target.id,req.user.id);
    if(existing){
        if(existing.status==='accepted') return res.json({ok:true,alreadyFriends:true});
        if(existing.status==='pending'){
            // if reverse pending, accept
            if(existing.requester_id===target.id && existing.addressee_id===req.user.id){
                db.prepare("UPDATE friendships SET status='accepted',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(existing.id);
                notify(existing.requester_id,'Your friend request was accepted.');
                return res.json({ok:true,accepted:true});
            }
            return res.status(409).json({error:'Friend request already pending.'});
        }
        return res.status(409).json({error:'Friendship exists.'});
    }
    const fid=randomUUID();
    db.prepare('INSERT INTO friendships(id,requester_id,addressee_id,status) VALUES (?,?,?,?)').run(fid,req.user.id,target.id,'pending');
    notify(target.id, (req.user.name||'Someone')+' sent you a friend request.');
    res.status(201).json({id:fid,ok:true});
});
router.post('/friends/:id/accept',(req,res)=>{
    const f=db.prepare('SELECT * FROM friendships WHERE id=?').get(req.params.id);
    if(!f||f.addressee_id!==req.user.id)return notFound(res);
    if(f.status!=='pending')return res.status(409).json({error:'Request is not pending.'});
    db.prepare("UPDATE friendships SET status='accepted',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(f.id);
    notify(f.requester_id,'Your friend request was accepted.');
    res.json({ok:true});
});
router.post('/friends/:id/decline',(req,res)=>{
    const f=db.prepare('SELECT * FROM friendships WHERE id=?').get(req.params.id);
    if(!f||f.addressee_id!==req.user.id)return notFound(res);
    db.prepare('DELETE FROM friendships WHERE id=?').run(f.id);
    res.json({ok:true});
});
router.delete('/friends/:id',(req,res)=>{
    const f=db.prepare('SELECT * FROM friendships WHERE id=?').get(req.params.id);
    if(!f|| (f.requester_id!==req.user.id && f.addressee_id!==req.user.id))return notFound(res);
    db.prepare('DELETE FROM friendships WHERE id=?').run(f.id);
    res.json({ok:true});
});
router.get('/leaderboard',(req,res)=>{
    const scope=req.query.scope==='friends'?'friends':'global';
    const limit=Math.min(100,Math.max(1,Number(req.query.limit)||10));
    let rows;
    if(scope==='friends'){
        const ids=[req.user.id].concat(db.prepare(`SELECT CASE WHEN requester_id=? THEN addressee_id ELSE requester_id END AS fid FROM friendships WHERE (requester_id=? OR addressee_id=?) AND status='accepted'`).all(req.user.id,req.user.id,req.user.id).map(r=>r.fid));
        rows=db.prepare(`SELECT id,name,xp,level,lifetime_xp,active_title FROM users WHERE id IN (${ids.map(()=>'?').join(',')}) ORDER BY lifetime_xp DESC, xp DESC, name ASC LIMIT ?`).all(...ids,limit);
    } else {
        rows=db.prepare('SELECT id,name,xp,level,lifetime_xp,active_title FROM users WHERE account_status=\'active\' ORDER BY lifetime_xp DESC, xp DESC, name ASC LIMIT ?').all(limit);
    }
    const ranked=rows.map((r,i)=>({rank:i+1,id:r.id,name:r.name,xp:Number(r.xp)||0,level:Number(r.level)||1,lifetimeXp:Number(r.lifetime_xp)||0,activeTitle:r.active_title}));
    res.json({scope,leaderboard:ranked});
});
router.get('/users/:id/profile',(req,res)=>{
    const user=db.prepare('SELECT id,name,email,role,xp,level,lifetime_xp,active_title,active_theme,email_verified_at,created_at FROM users WHERE id=?').get(req.params.id);
    if(!user)return notFound(res);
    const tutor=getTutorState(db,req.params.id);
    const featured=db.prepare(`SELECT ug.id,ug.gift_id,ug.sender_id,ug.recipient_id,ug.message,ug.created_at,u.name AS senderName FROM user_gifts ug JOIN users u ON u.id=ug.sender_id WHERE ug.recipient_id=? AND ug.id IN (SELECT gift_entry_id FROM profile_gifts WHERE user_id=?) ORDER BY ug.created_at DESC LIMIT 6`).all(req.params.id,req.params.id);
    const gifts=featured.map(r=>{const g=findGift(r.gift_id);return {id:r.id,giftId:r.gift_id,senderId:r.sender_id,senderName:r.senderName,recipientId:r.recipient_id,message:r.message,createdAt:r.created_at,featured:true,gift:g?{name:g.name,franchise:g.franchise,animation:g.animation,bg:g.bg,priceXp:g.priceXp}:{name:r.gift_id}};});
    let achievements=[];
    try{achievements=syncAchievements(db,req.params.id).achievements;}catch(e){}
    let ownedTitles=[];
    try{ownedTitles=listRewards(db,req.params.id).rewards.filter(r=>r.owned && r.type==='title').map(r=>r.name);}catch(e){}
    res.json({user,levels:{progress:levelProgress(Number(user.lifetime_xp)||0),boost:activeBoost(db,req.params.id)},tutor,gifts,achievements,ownedTitles});
});

// Support tickets
router.get('/support/tickets',(req,res)=>{
    const rows=db.prepare('SELECT id,subject,category,message,status,admin_reply,replied_at,action_taken,receipt_name,receipt_data,created_at,updated_at FROM support_tickets WHERE user_id=? ORDER BY created_at DESC LIMIT 100').all(req.user.id);
    res.json({tickets:rows});
});
router.post('/support/tickets',rateLimit({windowMs:60000,limit:10,keyGenerator:req=>req.user.id}),(req,res)=>{
    const p=parse(z.object({subject:text(120),category:z.enum(['general','premium','tutor','technical']).default('general'),message:text(4000),receiptName:z.string().trim().max(200).nullable().optional(),receiptData:z.string().max(3000000).nullable().optional()}),req,res);if(!p)return;
    const id=randomUUID();
    db.prepare('INSERT INTO support_tickets(id,user_id,subject,category,message,receipt_name,receipt_data) VALUES (?,?,?,?,?,?,?)').run(id,req.user.id,p.subject,p.category,p.message,p.receiptName||null,p.receiptData||null);
    notify(req.user.id,'Support ticket created.');
    res.status(201).json({id});
});
router.get('/support/tickets/:id',(req,res)=>{
    const t=db.prepare('SELECT id,subject,category,message,status,admin_reply,replied_at,action_taken,receipt_name,receipt_data,created_at,updated_at FROM support_tickets WHERE id=? AND user_id=?').get(req.params.id,req.user.id);
    if(!t)return notFound(res);
    res.json({ticket:t});
});
router.get('/admin/support-tickets',admin,(req,res)=>{
    const rows=db.prepare(`SELECT s.id,s.subject,s.category,s.message,s.status,s.admin_reply,s.replied_at,s.action_taken,s.receipt_name,s.receipt_data,s.created_at,s.updated_at,u.id AS user_id,u.name,u.email,u.role FROM support_tickets s JOIN users u ON u.id=s.user_id ORDER BY s.created_at DESC LIMIT 200`).all();
    res.json({tickets:rows});
});
router.post('/admin/support-tickets/:id/reply',admin,(req,res)=>{
    const p=parse(z.object({reply:text(4000),action:z.enum(['none','close','premium','tutor']).default('none'),days:z.number().int().refine(v=>v===30||v===90).optional()}),req,res);if(!p)return;
    const ticket=db.prepare('SELECT * FROM support_tickets WHERE id=?').get(req.params.id);if(!ticket)return notFound(res);
    if(ticket.status==='closed' && p.action!=='none') return res.status(409).json({error:'Ticket is already closed.'});
    const now=new Date().toISOString();
    db.transaction(()=>{
        db.prepare('UPDATE support_tickets SET admin_reply=?,replied_at=?,replied_by=?,action_taken=?,status=?,updated_at=? WHERE id=?').run(p.reply,now,req.user.id,p.action==='none'?ticket.action_taken:p.action,p.action==='close'||p.action==='premium'||p.action==='tutor'?'closed':'open',now,ticket.id);
        if(p.action==='premium'){
            const days=p.days||30;
            db.prepare("INSERT INTO entitlements(user_id,feature,expires_at) VALUES (?,'advanced_ai',?) ON CONFLICT(user_id,feature) DO UPDATE SET expires_at=excluded.expires_at").run(ticket.user_id,Date.now()+days*86400000);
            audit(req.user.id,'support.premium_activated',ticket.user_id);
            notify(ticket.user_id,'Premium activated via support ticket.');
        }
        if(p.action==='tutor'){
            db.prepare('UPDATE users SET role=? WHERE id=?').run('instructor',ticket.user_id);
            db.prepare('DELETE FROM sessions WHERE user_id=?').run(ticket.user_id);
            audit(req.user.id,'support.tutor_activated',ticket.user_id);
            notify(ticket.user_id,'Your role was changed to Tutor via support ticket. Sign in again.');
        }
        notify(ticket.user_id,'Support ticket reply: '+p.reply.slice(0,80));
        audit(req.user.id,'support.reply',ticket.id);
    })();
    res.json({ok:true});
});

router.use((err,req,res,next)=>{
    const messages={
        learnio_duplicate_classroom:'A classroom with this name already exists.',
        learnio_duplicate_assignment:'An assignment with this title already exists in this classroom.',
        learnio_duplicate_activity:'An exercise or project with this title already exists in this course.'
    };
    if(err.code==='SQLITE_CONSTRAINT_TRIGGER' && Object.hasOwn(messages,err.message))
        return res.status(409).json({error:messages[err.message]});
    next(err);
});
module.exports=router;
