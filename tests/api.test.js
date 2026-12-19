const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{createHash}=require('node:crypto');
const Database=require('better-sqlite3');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'learnio-api-'));const file=path.join(dir,'test.db');
const net=require('node:net');
async function freePort(){const s=net.createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;await new Promise(r=>s.close(r));return p;}
test('real API, migrations, account permissions, grading questions, classrooms, notifications and backup',async t=>{
    const port=await freePort(),base=`http://127.0.0.1:${port}`;
    const child=spawn(process.execPath,['--require','./tests/mock-ollama.js','server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,NODE_ENV:'test',JWT_SECRET:'test-only-secret-aaaaaaaaaaaaaaaaaaa',DATABASE_PATH:file,PORT:String(port),HOST:'127.0.0.1',OLLAMA_TIMEOUT_MS:'180000',OLLAMA_MAX_TOKENS:'400',AI_FREE_DAILY_LIMIT:'20',AI_PREMIUM_DAILY_LIMIT:'100',APP_ORIGIN:base,ACCOUNT_MAIL_WEBHOOK:'',ACCOUNT_MAIL_KEY:''},stdio:['ignore','pipe','pipe']});
    let logs='';child.stdout.on('data',x=>logs+=x);child.stderr.on('data',x=>logs+=x);let db;
    t.after(async()=>{if(db)db.close();if(child.exitCode===null&&child.signalCode===null){child.kill();await once(child,'exit');}fs.rmSync(dir,{recursive:true,force:true});});
    for(let i=0;i<300;i++){try{if((await fetch(base+'/api/health')).ok)break;}catch{}if(i===299)throw Error(logs);await new Promise(r=>setTimeout(r,50));}
    db=new Database(file);db.pragma('foreign_keys=ON');assert.deepEqual(db.prepare('SELECT version FROM schema_migrations ORDER BY version').all().map(x=>x.version),[1,2,3,4,5,6,7,8,9,10,11,12,13,14]);
    async function call(url,{method='GET',body,cookie,origin}={}){const r=await fetch(base+url,{method,headers:{...(cookie?{cookie}:{}),...(body?{'Content-Type':'application/json'}:{}),...(origin?{origin}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
    async function register(name){const r=await call('/api/auth/register',{method:'POST',body:{name,email:name+'@example.test',password:'test-password-123'}});assert.equal(r.status,201,JSON.stringify(r.data));return {cookie:r.cookie,id:r.data.user.id};}
    const student=await register('student'),teacher=await register('teacher'),other=await register('other'),admin=await register('administrator');
    db.prepare('UPDATE users SET role=? WHERE id=?').run('instructor',teacher.id);db.prepare('UPDATE users SET role=? WHERE id=?').run('instructor',other.id);db.prepare('UPDATE users SET role=? WHERE id=?').run('admin',admin.id);
    assert.equal((await call('/api/auth/me')).status,401);assert.equal((await call('/api/platform/admin/overview',{cookie:student.cookie})).status,403);
    assert.equal((await call('/api/auth/profile',{cookie:student.cookie,method:'PATCH',body:{name:'New Name'},origin:'https://evil.example'})).status,403);
    assert.equal((await call('/api/auth/profile',{cookie:student.cookie,method:'PATCH',body:{name:'New Name'}})).status,200);
    const builtIn=(await call('/api/courses/course-python-fundamentals',{cookie:student.cookie})).data.course;
    assert.equal(builtIn.totalExercises,5);assert.equal(builtIn.lessons.filter(l=>l.exercises.length).length,5);assert.equal(builtIn.progressPercent,0);
    assert.equal(require('../src/database/seedCourseExercises').seedCourseExercises(db),0);
    assert.ok(builtIn.lessons.every(l=>l.content.includes('LEARNING OBJECTIVES')&&l.content.includes('WORKED EXAMPLE')));
    const nextCourse=(await call('/api/courses/course-learnio-python-next-steps',{cookie:student.cookie})).data.course;
    assert.equal(nextCourse.totalExercises,6);assert.equal(nextCourse.lessons.length,6);assert.equal(nextCourse.progressPercent,0);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM exercises WHERE course_id=? AND activity_type='project'").get(nextCourse.id).n,2);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM exercise_test_cases t JOIN exercises e ON e.id=t.exercise_id WHERE e.course_id=?").get(nextCourse.id).n,32);
    assert.deepEqual(require('../src/database/seedCurriculum').seedCurriculum(db),{updated:0,added:0});
    const originalLesson=builtIn.lessons[0];
    db.prepare('UPDATE lessons SET content=? WHERE id=?').run('Legacy instructor notes.',originalLesson.id);
    assert.deepEqual(require('../src/database/seedCurriculum').seedCurriculum(db),{updated:1,added:0});
    const merged=db.prepare('SELECT content FROM lessons WHERE id=?').get(originalLesson.id).content;
    assert.ok(merged.startsWith('Legacy instructor notes.\n\nLEARNIO STUDY GUIDE'));
    assert.deepEqual(require('../src/database/seedCurriculum').seedCurriculum(db),{updated:0,added:0});


    const c=await call('/api/platform/author/courses',{cookie:teacher.cookie,method:'POST',body:{title:'Test course',slug:'test-course',description:'Practice questions',difficulty:'beginner'}});assert.equal(c.status,201,JSON.stringify(c.data));const cid=c.data.id;
    assert.equal((await call('/api/platform/author/courses/'+cid,{cookie:other.cookie,method:'PATCH',body:{title:'No',description:'No',isPublished:true}})).status,404);
    const project={title:'Calculator',description:'Add numbers',type:'project',functionName:'calculate',starterCode:'def calculate(a,b):\n    pass',xpReward:50,cases:[{args:[1,2],expected:3,hidden:false},{args:[3,4],expected:7,hidden:true}]};
    const projectPath='/api/platform/author/courses/'+cid+'/exercises';
    const projects=await Promise.all([call(projectPath,{cookie:teacher.cookie,method:'POST',body:project}),call(projectPath,{cookie:teacher.cookie,method:'POST',body:{...project,title:'  CALCULATOR  '}})]);
    assert.deepEqual(projects.map(r=>r.status).sort(),[201,409]);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM exercises WHERE course_id=? AND lower(title)='calculator'").get(cid).n,1);
    const q=await call('/api/platform/author/courses/'+cid+'/questions',{cookie:teacher.cookie,method:'POST',body:{title:'Choose answer',description:'2 + 2 = ?',type:'choice',options:['3','4'],answer:'4',xpReward:100}});assert.equal(q.status,201,JSON.stringify(q.data));const qid=q.data.id;
    assert.equal((await call('/api/exercises/'+qid,{cookie:student.cookie})).status,404);
    assert.equal((await call('/api/platform/author/courses/'+cid,{cookie:teacher.cookie,method:'PATCH',body:{title:'Test course',description:'Practice questions',isPublished:true}})).status,200);
    const exercise=await call('/api/exercises/'+qid,{cookie:student.cookie});assert.equal(exercise.status,200);assert.deepEqual(exercise.data.exercise.options,['3','4']);assert.equal('answer_json' in exercise.data.exercise,false);
    assert.equal((await call('/api/exercises/'+qid+'/draft',{cookie:student.cookie,method:'PUT',body:{code:'3'}})).status,200);assert.equal((await call('/api/exercises/'+qid,{cookie:student.cookie})).data.draft_code,'3');
    const wrong=await call('/api/exercises/'+qid+'/submit',{cookie:student.cookie,method:'POST',body:{code:'3'}});assert.equal(wrong.status,200,JSON.stringify(wrong.data));assert.equal(wrong.data.status,'failed');assert.equal(wrong.data.xpAwarded,0);
    const right=await call('/api/exercises/'+qid+'/submit',{cookie:student.cookie,method:'POST',body:{code:'4'}});assert.equal(right.status,200,JSON.stringify(right.data));assert.equal(right.data.status,'passed');assert.equal(right.data.xpAwarded,100);
    assert.equal((await call('/api/exercises/'+qid+'/submit',{cookie:student.cookie,method:'POST',body:{code:'4'}})).status,409);
    assert.equal(db.prepare('SELECT SUM(amount) n FROM xp_ledger WHERE user_id=?').get(student.id).n,100);
    const progress=await call('/api/platform/learning',{cookie:student.cookie});assert.equal(progress.data.completedExercises,1);assert.equal(progress.data.achievements.find(x=>x.title==='Code Starter').unlocked,true);
    for(const [courseId,lessonCount] of [['course-javascript-fundamentals',4],['course-java-fundamentals',4],['course-sql-fundamentals',4]]){
        const webCourse=(await call('/api/courses/'+courseId,{cookie:student.cookie})).data.course;
        assert.equal(webCourse.lessons.length,lessonCount,JSON.stringify(webCourse));assert.equal(webCourse.totalExercises,lessonCount*2);
        assert.ok(webCourse.lessons.every(l=>l.content.includes('LEARNIO STUDY GUIDE')&&l.exercises.length===2));
        assert.ok(webCourse.lessons.every(l=>l.content_fa.length>100&&l.title_fa.length>2),'Persian lesson translation');
        assert.ok(webCourse.title_fa.length>2&&webCourse.description_fa.length>10,'Persian course translation');
    }
    assert.ok(builtIn.lessons.every(l=>l.content_fa.includes('راهنمای مطالعه')&&l.content_fa.includes('مثال حل‌شده')));
    assert.ok(nextCourse.lessons.every(l=>l.content_fa.includes('مثال حل‌شده')));
    const jsQuestion=(await call('/api/exercises/learnio-javascript-exercise-introduction',{cookie:student.cookie})).data.exercise;
    assert.ok(jsQuestion.options.includes('const'));assert.equal('answer_json' in jsQuestion,false);
    const jsRight=await call('/api/exercises/learnio-javascript-exercise-introduction/submit',{cookie:student.cookie,method:'POST',body:{code:'const'}});
    assert.equal(jsRight.status,200,JSON.stringify(jsRight.data));assert.equal(jsRight.data.status,'passed');assert.equal(jsRight.data.xpAwarded,30);
    const sqlOutput=await call('/api/exercises/learnio-sql-exercise-aggregation-and-grouping/submit',{cookie:student.cookie,method:'POST',body:{code:'5'}});
    assert.equal(sqlOutput.status,200,JSON.stringify(sqlOutput.data));assert.equal(sqlOutput.data.status,'passed');
    // Real code execution for JavaScript, SQL and Java (Java requires a local JDK).
    const jsCode=await call('/api/exercises/learnio-javascript-code-introduction/submit',{cookie:student.cookie,method:'POST',body:{code:"function greet(name) {\n  return 'Hello, ' + name + '!';\n}"}});
    assert.equal(jsCode.status,200,JSON.stringify(jsCode.data));assert.equal(jsCode.data.status,'passed');assert.equal(jsCode.data.xpAwarded,40);
    const sqlCode=await call('/api/exercises/learnio-sql-code-introduction/submit',{cookie:student.cookie,method:'POST',body:{code:'SELECT name FROM students ORDER BY name;'}});
    assert.equal(sqlCode.status,200,JSON.stringify(sqlCode.data));assert.equal(sqlCode.data.status,'passed');assert.equal(sqlCode.data.xpAwarded,40);
    const javaCode=await call('/api/exercises/learnio-java-code-introduction/submit',{cookie:student.cookie,method:'POST',body:{code:'public class Main { public static void main(String[] args) { System.out.println("Hello, Java!"); } }'}});
    assert.ok([200,503].includes(javaCode.status),'Java runs or reports a missing runtime: '+JSON.stringify(javaCode.data));
    if(javaCode.status===200)assert.equal(javaCode.data.status,'passed');
    assert.deepEqual(require('../src/database/seedWebCurriculum').seedWebCurriculum(db),{addedCourses:0,addedLessons:0,addedExercises:0});
    assert.deepEqual(require('../src/database/seedExtraCurriculum').seedExtraCurriculum(db),{addedCourses:0,addedLessons:0,addedExercises:0});
    assert.deepEqual(require('../src/database/seedProjects').seedProjects(db),{added:0});
    // Extra beginner/intermediate/advanced courses use W3Schools-style guides with franchise themes.
    const extra=(await call('/api/courses?difficulty=advanced',{cookie:student.cookie})).data.courses;
    assert.ok(['course-python-advanced','course-javascript-advanced','course-java-advanced','course-sql-advanced'].every(id=>extra.some(c=>c.id===id)));
    const jsAdv=(await call('/api/courses/course-javascript-advanced',{cookie:student.cookie})).data.course;
    assert.equal(jsAdv.lessons.length,3);assert.equal(jsAdv.totalExercises,6);
    assert.ok(jsAdv.lessons.every(l=>l.content.includes('LEARNIO STUDY GUIDE')&&l.content.includes('WORKED EXAMPLE')&&l.content.includes('COMMON MISTAKES')));
    // Every intermediate and advanced lesson now has a write-and-run code exercise.
    assert.ok(jsAdv.lessons.every(l=>l.exercises[0].activity_type==='code'&&l.exercises.some(e=>e.activity_type==='code')));
    assert.deepEqual(require('../src/database/seedLessonCode').seedLessonCode(db),{added:0});
    for(const cid of ['course-python-advanced','course-javascript-intermediate','course-java-intermediate','course-sql-intermediate','course-sql-advanced']){const cc=(await call('/api/courses/'+cid,{cookie:student.cookie})).data.course;assert.ok(cc.lessons.every(l=>l.exercises[0].activity_type==='code'),cid+' lessons have a code exercise');}
    const learner=await register('learner');
    const runJsObj=await call('/api/exercises/learnio-javascript-intermediate-code-objects/run',{cookie:learner.cookie,method:'POST',body:{code:'function upgradeShip(ship, newSpeed) { return { ...ship, speed: newSpeed }; }'}});assert.equal(runJsObj.status,200,JSON.stringify(runJsObj.data));assert.equal(runJsObj.data.testsPassed,2);assert.equal(runJsObj.data.totalTests,2);
    const runAsync=await call('/api/exercises/learnio-javascript-intermediate-code-async/run',{cookie:learner.cookie,method:'POST',body:{code:'async function countBounties(ids) { const list = await Promise.resolve(ids); return list.length; }'}});assert.equal(runAsync.status,200,JSON.stringify(runAsync.data));assert.equal(runAsync.data.testsPassed,2);
    const runClosure=await call('/api/exercises/learnio-javascript-advanced-code-closures/run',{cookie:learner.cookie,method:'POST',body:{code:'function vaultCheck(code, attempts) { const check = input => input === code; return attempts.map(check); }'}});assert.equal(runClosure.status,200,JSON.stringify(runClosure.data));assert.equal(runClosure.data.testsPassed,2);
    const runSqlWindow=await call('/api/exercises/learnio-sql-intermediate-code-window-functions/run',{cookie:learner.cookie,method:'POST',body:{code:'SELECT class, student, ROW_NUMBER() OVER (PARTITION BY class ORDER BY score DESC) AS position FROM results ORDER BY class, position;'}});assert.equal(runSqlWindow.status,200,JSON.stringify(runSqlWindow.data));assert.equal(runSqlWindow.data.testsPassed,1);
    const runPy=await call('/api/exercises/learnio-python-advanced-code-comprehensions/run',{cookie:learner.cookie,method:'POST',body:{code:'def rich_houses(debts, minimum):\n    return {row["house"]: row["gold"] for row in debts if row["gold"] > minimum}'}});assert.ok([200,503].includes(runPy.status),'Python runs on Docker or local interpreter: '+JSON.stringify(runPy.data));if(runPy.status===200)assert.equal(runPy.data.testsPassed,2);
    const runJava=await call('/api/exercises/learnio-java-intermediate-code-collections/run',{cookie:learner.cookie,method:'POST',body:{code:'import java.util.*; public class Main { public static void main(String[] a) { Set<String> s = new HashSet<>(List.of("Stark","Lannister","Stark")); List<String> l = new ArrayList<>(s); Collections.sort(l); System.out.println(s.size()); System.out.println(l); } }'}});assert.ok([200,503].includes(runJava.status),'Java runs or reports a missing JDK: '+JSON.stringify(runJava.data));if(runJava.status===200)assert.equal(runJava.data.testsPassed,1);
    // Curated projects appear automatically and stay locked until their lesson is completed.
    const projectList=await call('/api/platform/projects',{cookie:student.cookie});assert.equal(projectList.status,200);
    const curated=projectList.data.projects;
    assert.ok(curated.some(p=>p.id==='learnio-project-winterfell-budget'&&p.unlocked===0&&p.prerequisite_lesson));
    assert.ok(curated.some(p=>p.id==='learnio-next-project-score-report'&&p.unlocked===1));
    const loopsLesson=db.prepare("SELECT id FROM lessons WHERE course_id='course-python-fundamentals' ORDER BY position DESC LIMIT 1").get();assert.ok(loopsLesson);
    db.prepare('INSERT INTO user_lesson_progress(user_id,lesson_id) VALUES (?,?)').run(student.id,loopsLesson.id);
    const unlockedProjects=(await call('/api/platform/projects',{cookie:student.cookie})).data.projects;
    assert.equal(unlockedProjects.find(p=>p.id==='learnio-project-winterfell-budget').unlocked,1);
    db.prepare('DELETE FROM user_lesson_progress WHERE user_id=? AND lesson_id=?').run(student.id,loopsLesson.id);
    // XP rewards shop: redeem, spend, equip and reject invalid requests.
    const rewards0=await call('/api/platform/rewards',{cookie:student.cookie});
    assert.equal(rewards0.status,200);assert.equal(rewards0.data.xp,245);assert.ok(rewards0.data.rewards.length>=8);
    assert.equal((await call('/api/platform/rewards/title-explorer/redeem',{cookie:teacher.cookie,method:'POST'})).status,403);
    assert.equal((await call('/api/platform/rewards/no-such-reward/redeem',{cookie:student.cookie,method:'POST'})).status,404);
    assert.equal((await call('/api/platform/rewards/title-learnio-legend/redeem',{cookie:student.cookie,method:'POST'})).status,409);
    const redeem=await call('/api/platform/rewards/title-explorer/redeem',{cookie:student.cookie,method:'POST'});
    assert.equal(redeem.status,200,JSON.stringify(redeem.data));assert.equal(redeem.data.xp,145);assert.equal(redeem.data.activeTitle,'Code Explorer');
    assert.equal(redeem.data.rewards.find(r=>r.id==='title-explorer').owned,true);assert.equal(redeem.data.rewards.find(r=>r.id==='title-explorer').equipped,true);
    assert.equal(db.prepare("SELECT amount FROM xp_ledger WHERE user_id=? AND source_key='reward:title-explorer'").get(student.id).amount,-100);
    assert.equal((await call('/api/platform/rewards/title-explorer/redeem',{cookie:student.cookie,method:'POST'})).status,409);
    const unequip=await call('/api/platform/rewards/title-explorer/equip',{cookie:student.cookie,method:'POST'});
    assert.equal(unequip.status,200);assert.equal(unequip.data.activeTitle,'');
    const equip=await call('/api/platform/rewards/title-explorer/equip',{cookie:student.cookie,method:'POST'});
    assert.equal(equip.status,200);assert.equal(equip.data.activeTitle,'Code Explorer');
    const me=await call('/api/auth/me',{cookie:student.cookie});assert.equal(me.data.user.active_title,'Code Explorer');
    const theme=await call('/api/platform/rewards/theme-aurora/redeem',{cookie:student.cookie,method:'POST'});
    assert.equal(theme.status,409,'145 XP is not enough for the 200 XP theme');
    // Standalone questions and projects are not course progress. Lesson completion alone does not count.
    const lesson=await call('/api/platform/author/courses/'+cid+'/lessons',{cookie:teacher.cookie,method:'POST',body:{title:'Course lesson',content:'Practice arithmetic',position:1}});assert.equal(lesson.status,201);const lid=lesson.data.id;
    const makeQuestion=title=>call('/api/platform/author/courses/'+cid+'/questions',{cookie:teacher.cookie,method:'POST',body:{title,description:'Choose the answer',lessonId:lid,type:'choice',options:['3','4'],answer:'4',xpReward:0}});
    const qa=await makeQuestion('Course question A'),qb=await makeQuestion('Course question B');assert.equal(qa.status,201);assert.equal(qb.status,201);
    const dashboard=async()=> (await call('/api/dashboard',{cookie:student.cookie})).data.courses.find(c=>c.id===cid);
    assert.equal((await dashboard()).totalExercises,2);assert.equal((await dashboard()).progressPercent,0);assert.equal((await dashboard()).enrolled,false);
    assert.equal((await call('/api/courses/'+cid+'/enroll',{cookie:student.cookie,method:'POST'})).status,201);
    assert.equal((await call('/api/dashboard',{cookie:student.cookie})).data.courses.find(c=>c.id===cid).enrolled,true);
    assert.equal((await call('/api/courses/'+cid+'/lessons/'+lid+'/complete',{cookie:student.cookie,method:'POST'})).status,200);assert.equal((await dashboard()).progressPercent,0);
    for(const [q,percent] of [[qa,50],[qb,100]]){
        const result=await call('/api/exercises/'+q.data.id+'/submit',{cookie:student.cookie,method:'POST',body:{code:'4'}});assert.equal(result.data.status,'passed');
        assert.equal((await dashboard()).progressPercent,percent);
        assert.equal((await call('/api/courses/'+cid,{cookie:student.cookie})).data.course.progressPercent,percent);
        assert.equal((await call('/api/courses',{cookie:student.cookie})).data.courses.find(c=>c.id===cid).progressPercent,percent);
    }
    const unlocked=progress.data.achievements.find(x=>x.id==='code-starter');assert.ok(unlocked.unlockedAt);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM user_achievements WHERE user_id=? AND achievement_id='code-starter'").get(student.id).n,1);
    assert.equal((await call('/api/platform/learning',{cookie:student.cookie})).data.achievements.find(x=>x.id==='code-starter').unlockedAt,unlocked.unlockedAt);
    const membershipPath='/api/platform/admin/users/'+student.id+'/membership';
    const readPlan=async()=> (await call('/api/platform/membership',{cookie:student.cookie})).data;
    assert.equal((await readPlan()).plan,'free');assert.equal((await readPlan()).remaining,0);assert.equal((await readPlan()).aiEnabled,false);
    const locked=await call('/api/ai/chat',{cookie:student.cookie,method:'POST',body:{message:'Free plan cannot generate'}});assert.equal(locked.status,403);assert.equal(locked.data.code,'AI_PREMIUM_REQUIRED');
    assert.equal((await call(membershipPath,{cookie:student.cookie,method:'PUT',body:{plan:'premium',days:30}})).status,403);
    assert.equal((await call(membershipPath,{cookie:admin.cookie,method:'PUT',body:{plan:'premium',days:30}})).status,200);assert.equal((await readPlan()).plan,'premium');assert.equal((await readPlan()).remaining,100);assert.equal((await readPlan()).aiEnabled,true);
    db.prepare("UPDATE entitlements SET expires_at=0 WHERE user_id=? AND feature='advanced_ai'").run(student.id);assert.equal((await readPlan()).plan,'free');
    assert.equal((await call(membershipPath,{cookie:admin.cookie,method:'PUT',body:{plan:'free'}})).status,200);assert.equal((await readPlan()).plan,'free');
    // Premium purchase page: fixed price, purchase request, admin approve/reject.
    const offer=await call('/api/platform/premium',{cookie:other.cookie});
    assert.equal(offer.status,200);assert.equal(offer.data.priceToman,189000);assert.equal(offer.data.days,30);assert.equal(offer.data.membership.plan,'free');assert.equal(offer.data.latestRequest,null);
    assert.equal((await call('/api/platform/admin/subscription-requests',{cookie:other.cookie})).status,403);
    const req1=await call('/api/platform/premium/request',{cookie:other.cookie,method:'POST',body:{}});assert.equal(req1.status,201,JSON.stringify(req1.data));assert.equal(req1.data.status,'pending');assert.equal(req1.data.request.price_toman,189000);
    const req2=await call('/api/platform/premium/request',{cookie:other.cookie,method:'POST',body:{}});assert.equal(req2.status,200);assert.equal(req2.data.request.id,req1.data.request.id);
    const reqList=await call('/api/platform/admin/subscription-requests',{cookie:admin.cookie});assert.equal(reqList.status,200);assert.ok(reqList.data.requests.some(r=>r.id===req1.data.request.id&&r.status==='pending'&&r.email==='other@example.test'));
    const approved=await call('/api/platform/admin/subscription-requests/'+req1.data.request.id+'/approve',{cookie:admin.cookie,method:'POST'});assert.equal(approved.status,200);assert.equal(approved.data.status,'approved');
    assert.equal((await call('/api/platform/membership',{cookie:other.cookie})).data.plan,'premium');
    assert.equal((await call('/api/platform/premium/request',{cookie:other.cookie,method:'POST',body:{}})).status,409);
    assert.equal((await call('/api/platform/admin/subscription-requests/'+req1.data.request.id+'/approve',{cookie:admin.cookie,method:'POST'})).status,409);
    assert.equal((await call('/api/platform/admin/subscription-requests/no-such-id/reject',{cookie:admin.cookie,method:'POST'})).status,404);
    const teacherReq=await call('/api/platform/premium/request',{cookie:teacher.cookie,method:'POST',body:{}});assert.equal(teacherReq.status,201);
    const rejected=await call('/api/platform/admin/subscription-requests/'+teacherReq.data.request.id+'/reject',{cookie:admin.cookie,method:'POST'});assert.equal(rejected.status,200);assert.equal(rejected.data.status,'rejected');
    assert.equal((await call('/api/platform/membership',{cookie:teacher.cookie})).data.plan,'free');
    const usageInsert=db.prepare("INSERT INTO ai_usage(user_id,model,prompt_tokens,completion_tokens) VALUES (?,'test',1,1)");
    for(let i=0;i<20;i++)usageInsert.run(student.id);
    assert.equal((await readPlan()).remaining,0);
    assert.equal((await call('/api/ai/chat',{cookie:student.cookie,method:'POST',body:{message:'quota check'}})).status,403);
    assert.equal((await call(membershipPath,{cookie:admin.cookie,method:'PUT',body:{plan:'premium',days:30}})).status,200);
    assert.equal((await readPlan()).remaining,80);
    for(let i=0;i<80;i++)usageInsert.run(student.id);
    assert.equal((await call('/api/ai/chat',{cookie:student.cookie,method:'POST',body:{message:'premium quota check'}})).status,429);
    assert.equal((await call(membershipPath,{cookie:admin.cookie,method:'PUT',body:{plan:'free'}})).status,200);
    db.prepare("DELETE FROM ai_usage WHERE user_id=? AND model='test'").run(student.id);

    const cl=await call('/api/platform/classrooms',{cookie:teacher.cookie,method:'POST',body:{title:'Class A'}});assert.equal(cl.status,201);const classId=cl.data.id;
    assert.equal((await call('/api/platform/classrooms',{cookie:teacher.cookie,method:'POST',body:{title:' class A '}})).status,409);
    assert.equal((await call('/api/platform/classrooms',{cookie:other.cookie,method:'POST',body:{title:'Class A'}})).status,201);
    assert.equal((await call('/api/platform/classrooms/'+classId,{cookie:other.cookie})).status,404);
    assert.equal((await call('/api/platform/classrooms/join',{cookie:student.cookie,method:'POST',body:{code:cl.data.joinCode}})).status,200);
    const assignment=await call('/api/platform/classrooms/'+classId+'/assignments',{cookie:teacher.cookie,method:'POST',body:{title:'Sum',exerciseId:'exercise-add-numbers',dueAt:new Date(Date.now()+3600000).toISOString()}});assert.equal(assignment.status,201,JSON.stringify(assignment.data));
    assert.equal((await call('/api/platform/classrooms/'+classId+'/assignments',{cookie:teacher.cookie,method:'POST',body:{title:' SUM ',exerciseId:'exercise-add-numbers',dueAt:new Date(Date.now()+7200000).toISOString()}})).status,409);
    assert.equal((await call('/api/platform/assignments',{cookie:student.cookie})).data.assignments.length,1);
    assert.equal((await call('/api/platform/classrooms/'+classId+'/assignments/'+assignment.data.id+'/submissions',{cookie:other.cookie})).status,404);
    // Fixture is a recorded submission; deterministic grading remains unchanged by the AI advisory endpoint.
    const submissionId='test-review-submission';
    db.prepare("INSERT INTO assignment_submissions(id,assignment_id,student_id,source_code,status,score) VALUES (?,?,?,?,?,?)").run(submissionId,assignment.data.id,student.id,'def add_numbers(a,b):\n    return a+b','passed',100);
    const reviewPath=`/api/platform/classrooms/${classId}/assignments/${assignment.data.id}/submissions/${submissionId}/ai-review`;
    assert.equal((await call(reviewPath,{cookie:student.cookie,method:'POST'})).status,403);
    assert.equal((await call(reviewPath,{cookie:other.cookie,method:'POST'})).status,404);
    assert.equal((await call(reviewPath,{cookie:teacher.cookie,method:'POST'})).status,403);
    assert.equal((await call('/api/platform/admin/users/'+teacher.id+'/membership',{cookie:admin.cookie,method:'PUT',body:{plan:'premium',days:30}})).status,200);
    const result=await call(reviewPath,{cookie:teacher.cookie,method:'POST'});
    assert.equal(result.status,200,JSON.stringify(result.data));assert.equal(result.data.advisoryOnly,true);assert.equal(result.data.automatedScore,100);assert.equal(result.data.remaining,99);assert.match(result.data.advice,/edge cases/);assert.equal(result.data.feedbackDraft,'Good start; test negative inputs.');
    assert.equal(db.prepare('SELECT score FROM assignment_submissions WHERE id=?').get(submissionId).score,100);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM assignment_reviews WHERE assignment_id=?').get(assignment.data.id).n,0);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM ai_usage WHERE user_id=?').get(teacher.id).n,1);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM audit_events WHERE action='assignment.ai_review' AND target_id=?").get(submissionId).n,1);
    assert.equal((await call(reviewPath.replace(submissionId,'unknown'),{cookie:teacher.cookie,method:'POST'})).status,404);
    db.prepare("UPDATE assignment_submissions SET infrastructure_error=1 WHERE id=?").run(submissionId);
    assert.equal((await call(reviewPath,{cookie:teacher.cookie,method:'POST'})).status,409);
    db.prepare("UPDATE assignment_submissions SET infrastructure_error=0,source_code=? WHERE id=?").run('x'.repeat(6001),submissionId);
    assert.equal((await call(reviewPath,{cookie:teacher.cookie,method:'POST'})).status,413);
    for(let i=0;i<99;i++)usageInsert.run(teacher.id);
    assert.equal((await call(reviewPath,{cookie:teacher.cookie,method:'POST'})).status,429);
    db.prepare("DELETE FROM ai_usage WHERE user_id=? AND model='test'").run(teacher.id);

    db.prepare("UPDATE assignment_submissions SET source_code='SIMULATE_PROVIDER_FAILURE' WHERE id=?").run(submissionId);
    assert.equal((await call(reviewPath,{cookie:teacher.cookie,method:'POST'})).status,502);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM ai_usage WHERE user_id=?').get(teacher.id).n,1);
    db.prepare("UPDATE entitlements SET expires_at=0 WHERE user_id=? AND feature='advanced_ai'").run(teacher.id);
    assert.equal((await call(reviewPath,{cookie:teacher.cookie,method:'POST'})).status,403);

    assert.equal((await call('/api/platform/classrooms/'+classId+'/assignments/'+assignment.data.id+'/feedback',{cookie:teacher.cookie,method:'PUT',body:{studentId:student.id,feedback:'Keep practicing.'}})).status,200);
    const notifications=await call('/api/platform/notifications',{cookie:student.cookie});assert.equal(notifications.data.notifications.length,2);
    assert.equal((await call('/api/platform/notifications/'+notifications.data.notifications[0].id+'/read',{cookie:other.cookie,method:'POST'})).status,404);
    assert.equal((await call('/api/platform/admin/users/'+student.id+'/entitlements',{cookie:admin.cookie,method:'PUT',body:{feature:'advanced_ai',expiresAt:Date.now()+3600000}})).status,200);
    assert.equal((await call('/api/platform/entitlements',{cookie:student.cookie})).data.features.length,1);
    const token='a'.repeat(64);db.prepare('INSERT INTO account_tokens(hash,user_id,purpose,expires_at) VALUES (?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),student.id,'verify',Date.now()+60000);
    assert.equal((await call('/api/auth/email/verify/confirm',{method:'POST',body:{token}})).status,200);assert.equal((await call('/api/auth/email/verify/confirm',{method:'POST',body:{token}})).status,400);
    const unavailable=await call('/api/ai/chat',{cookie:student.cookie,method:'POST',body:{message:'hello'}});assert.equal(unavailable.status,502);assert.equal(unavailable.data.code,'AI_PROVIDER_FAILURE');
    // Tutor role upgrade: 50,000 toman request, admin approve/reject, role changes to instructor.
    const t0=await call('/api/platform/tutor',{cookie:learner.cookie});assert.equal(t0.status,200);assert.equal(t0.data.priceToman,50000);assert.equal(t0.data.role,'student');assert.equal(t0.data.latestRequest,null);
    assert.equal((await call('/api/platform/admin/tutor-requests',{cookie:learner.cookie})).status,403);
    const tr1=await call('/api/platform/tutor/request',{cookie:learner.cookie,method:'POST',body:{}});assert.equal(tr1.status,201,JSON.stringify(tr1.data));assert.equal(tr1.data.request.price_toman,50000);
    const tr2=await call('/api/platform/tutor/request',{cookie:learner.cookie,method:'POST',body:{}});assert.equal(tr2.status,200);assert.equal(tr2.data.request.id,tr1.data.request.id);
    assert.equal((await call('/api/platform/tutor/request',{cookie:teacher.cookie,method:'POST',body:{}})).status,409);
    const tList=await call('/api/platform/admin/tutor-requests',{cookie:admin.cookie});assert.ok(tList.data.requests.some(r=>r.id===tr1.data.request.id&&r.status==='pending'));
    const tApproved=await call('/api/platform/admin/tutor-requests/'+tr1.data.request.id+'/approve',{cookie:admin.cookie,method:'POST'});assert.equal(tApproved.status,200);assert.equal(tApproved.data.role,'instructor');
    assert.equal((await call('/api/auth/me',{cookie:learner.cookie})).data.user.role,'instructor');
    assert.equal((await call('/api/platform/tutor/request',{cookie:learner.cookie,method:'POST',body:{}})).status,409);
    assert.equal((await call('/api/platform/admin/tutor-requests/'+tr1.data.request.id+'/approve',{cookie:admin.cookie,method:'POST'})).status,409);
    assert.equal((await call('/api/platform/admin/tutor-requests/no-such-id/reject',{cookie:admin.cookie,method:'POST'})).status,404);
    const tr3=await call('/api/platform/tutor/request',{cookie:student.cookie,method:'POST',body:{}});assert.equal(tr3.status,201);
    const tRejected=await call('/api/platform/admin/tutor-requests/'+tr3.data.request.id+'/reject',{cookie:admin.cookie,method:'POST'});assert.equal(tRejected.status,200);assert.equal(tRejected.data.role,'student');
    assert.equal((await call('/api/auth/me',{cookie:student.cookie})).data.user.role,'student');
    // Animated gifts: spend XP, send to another learner, reject bad input.
    db.prepare('UPDATE users SET xp=300 WHERE id=?').run(learner.id);
    const g0=await call('/api/platform/gifts',{cookie:learner.cookie});assert.equal(g0.status,200);assert.equal(g0.data.xp,300);assert.ok(g0.data.gifts.length>=185);assert.ok(g0.data.gifts.every(g=>g.emoji&&g.animation&&g.art&&g.art.includes('<svg')&&g.bg&&g.category&&g.franchise&&g.description));assert.deepEqual(g0.data.categories,['Movies & TV','Video games','Anime & animation']);assert.notEqual(g0.data.gifts.find(g=>g.id==='gift-elden-ring').art,g0.data.gifts.find(g=>g.id==='gift-one-ring').art);
    assert.equal((await call('/api/platform/gifts/no-such-gift/send',{cookie:learner.cookie,method:'POST',body:{email:'student@example.test'}})).status,404);
    // A learner can buy a gift for their own collection.
    const selfGift=await call('/api/platform/gifts/gift-golden-runes/send',{cookie:learner.cookie,method:'POST',body:{email:'learner@example.test',message:'Mine'}});
    assert.equal(selfGift.status,200,JSON.stringify(selfGift.data));assert.equal(selfGift.data.xp,210);assert.equal(selfGift.data.sentCount,1);assert.equal(selfGift.data.received[0].giftId,'gift-golden-runes');assert.equal(selfGift.data.received[0].senderId,learner.id);
    assert.equal((await call('/api/platform/gifts/gift-golden-runes/send',{cookie:learner.cookie,method:'POST',body:{email:'nobody@example.test'}})).status,404);
    const sentGift=await call('/api/platform/gifts/gift-golden-runes/send',{cookie:learner.cookie,method:'POST',body:{email:'student@example.test',message:'For the Night Watch'}});
    assert.equal(sentGift.status,200,JSON.stringify(sentGift.data));assert.equal(sentGift.data.xp,120);assert.equal(sentGift.data.sentCount,2);
    assert.equal((await call('/api/platform/gifts/gift-elden-ring/send',{cookie:learner.cookie,method:'POST',body:{email:'student@example.test'}})).status,409);
    const studentGifts=await call('/api/platform/gifts',{cookie:student.cookie});assert.equal(studentGifts.data.received.length,1);assert.equal(studentGifts.data.received[0].giftId,'gift-golden-runes');assert.equal(studentGifts.data.received[0].senderName,'learner');assert.equal(studentGifts.data.received[0].message,'For the Night Watch');assert.equal(studentGifts.data.received[0].featured,0);
    // Profile showcase: only the recipient can feature a received gift; toggle works.
    const giftEntryId=studentGifts.data.received[0].id;
    assert.equal((await call('/api/platform/gifts/received/'+giftEntryId+'/feature',{cookie:learner.cookie,method:'POST'})).status,404);
    const featured=await call('/api/platform/gifts/received/'+giftEntryId+'/feature',{cookie:student.cookie,method:'POST'});assert.equal(featured.status,200);assert.equal(featured.data.received[0].featured,1);
    const unfeatured=await call('/api/platform/gifts/received/'+giftEntryId+'/feature',{cookie:student.cookie,method:'POST'});assert.equal(unfeatured.status,200);assert.equal(unfeatured.data.received[0].featured,0);
    const profileState=await call('/api/platform/profile',{cookie:student.cookie});assert.equal(profileState.status,200);assert.equal(profileState.data.user.id,student.id);assert.equal(profileState.data.tutor.role,'student');
    assert.equal(db.prepare('SELECT SUM(amount) n FROM xp_ledger WHERE user_id=?').get(learner.id).n,-180);
    // Email verification: a 6-digit code is sent to the account email; wrong codes fail; the right code verifies.
    const codeReq=await call('/api/auth/email/verify/request',{cookie:other.cookie,method:'POST',body:{}});
    assert.equal(codeReq.status,200,JSON.stringify(codeReq.data));assert.match(codeReq.data.devCode,/^\d{6}$/);assert.equal(codeReq.data.sent,false);
    const wrongCode=String((Number(codeReq.data.devCode)+1)%1000000).padStart(6,'0');
    assert.equal((await call('/api/auth/email/verify/confirm-code',{cookie:other.cookie,method:'POST',body:{code:wrongCode}})).status,400);
    const codeOk=await call('/api/auth/email/verify/confirm-code',{cookie:other.cookie,method:'POST',body:{code:codeReq.data.devCode}});
    assert.equal(codeOk.status,200,JSON.stringify(codeOk.data));assert.equal(codeOk.data.verified,true);
    assert.ok((await call('/api/auth/me',{cookie:other.cookie})).data.user.email_verified_at);
    // Level system: lifetime XP sets the level; each level-up grants a timed XP boost (2x for 1 hour at level 2).
    const leveler=await register('leveler');
    db.prepare('UPDATE users SET xp=299, lifetime_xp=299, level=1 WHERE id=?').run(leveler.id);
    const lq1=await call('/api/platform/author/courses/'+cid+'/questions',{cookie:teacher.cookie,method:'POST',body:{title:'Level up quiz one',description:'2 + 2 = ?',type:'choice',options:['3','4'],answer:'4',xpReward:10}});assert.equal(lq1.status,201,JSON.stringify(lq1.data));
    const lv1=await call('/api/exercises/'+lq1.data.id+'/submit',{cookie:leveler.cookie,method:'POST',body:{code:'4'}});assert.equal(lv1.status,200,JSON.stringify(lv1.data));
    assert.equal(lv1.data.xpAwarded,10);assert.equal(lv1.data.levelUp,true);assert.equal(lv1.data.level,2);assert.equal(lv1.data.levelReward.multiplier,2);assert.equal(lv1.data.levelReward.hours,1);assert.equal(lv1.data.levelReward.label,'2× XP for 1 hour');
    const lq2=await call('/api/platform/author/courses/'+cid+'/questions',{cookie:teacher.cookie,method:'POST',body:{title:'Level up quiz two',description:'3 + 1 = ?',type:'choice',options:['3','4'],answer:'4',xpReward:10}});assert.equal(lq2.status,201);
    const lv2=await call('/api/exercises/'+lq2.data.id+'/submit',{cookie:leveler.cookie,method:'POST',body:{code:'4'}});assert.equal(lv2.status,200,JSON.stringify(lv2.data));
    assert.equal(lv2.data.xpAwarded,20);assert.equal(lv2.data.xpMultiplier,2);assert.equal(lv2.data.level,2);assert.equal(lv2.data.levelUp,false);
    const levels=await call('/api/platform/levels',{cookie:leveler.cookie});assert.equal(levels.status,200,JSON.stringify(levels.data));
    assert.equal(levels.data.level,2);assert.equal(levels.data.lifetimeXp,329);assert.equal(levels.data.boost.multiplier,2);assert.equal(levels.data.progress.nextLevelXp,900);assert.equal(levels.data.rewards[0].label,'2× XP for 1 hour');assert.equal(levels.data.rewards[1].label,'2× XP for 2 hours');
    const dash=await call('/api/dashboard',{cookie:leveler.cookie});assert.equal(dash.data.stats.level,2);assert.equal(dash.data.stats.levelProgress.level,2);assert.equal(dash.data.stats.boost.multiplier,2);
    // Spending XP keeps the level (it is based on lifetime XP).
    const spend=await call('/api/platform/rewards/title-explorer/redeem',{cookie:leveler.cookie,method:'POST'});assert.equal(spend.status,200,JSON.stringify(spend.data));assert.equal(spend.data.level,2);
    assert.equal((await call('/api/auth/logout',{cookie:student.cookie,method:'POST'})).status,200);assert.equal((await call('/api/auth/me',{cookie:student.cookie})).status,401);
    assert.equal(db.pragma('integrity_check',{simple:true}),'ok');const backup=path.join(dir,'backup.db');await db.backup(backup);const restored=new Database(backup,{readonly:true});try{assert.equal(restored.prepare('SELECT COUNT(*) n FROM users').get().n,8);assert.equal(restored.pragma('integrity_check',{simple:true}),'ok');}finally{restored.close();}
});
