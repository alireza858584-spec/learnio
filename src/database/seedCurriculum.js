const curriculum = require('./pythonCurriculum.json');
const FUNDAMENTALS = 'course-python-fundamentals';
const NEXT = 'course-learnio-python-next-steps';
const marker = 'LEARNIO STUDY GUIDE';
const defaults = [
    'Python executes instructions from top to bottom. Use print() to display a value.\n\nprint("Hello, Python!")',
    'A variable names a value. Python determines the type from that value.\n\nname = "Ada"\nage = 20\nprint(name, age)',
    'Use +, -, *, and / to perform arithmetic. Functions can return a computed result.\n\ndef add_numbers(a, b):\n    return a + b',
    'Use if and else to select a branch depending on a Boolean expression.\n\nif age >= 18:\n    print("Adult")\nelse:\n    print("Minor")',
    'Use a for loop to repeat work over values in an iterable.\n\nfor i in range(3):\n    print(i)'
];
function seedCurriculum(db) {
    return db.transaction(() => {
        const findLesson = db.prepare('SELECT id,content FROM lessons WHERE course_id=? AND id IN (?,?) ORDER BY CASE WHEN id=? THEN 0 ELSE 1 END LIMIT 1');
        const update = db.prepare('UPDATE lessons SET content=? WHERE id=?');
        let updated=0, added=0;
        curriculum.fundamentals.forEach((lesson,i) => {
            const canonical='lesson-python-'+lesson.slug, fallback='seed-lesson-'+lesson.slug;
            const row=findLesson.get(FUNDAMENTALS,canonical,fallback,canonical);
            if(!row || row.content.includes(marker)) return;
            // Preserve instructor-edited or legacy lesson content, replacing only the known short defaults.
            const content=(!row.content.trim()||row.content===defaults[i])?lesson.content:row.content+'\n\n'+lesson.content;
            update.run(content,row.id);updated++;
        });
        const slug='python-next-steps';
        const existing=db.prepare('SELECT id,slug FROM courses WHERE id=? OR slug=?').all(NEXT,slug);
        if(existing.some(row=>row.id!==NEXT||row.slug!==slug)) return {updated,added};
        db.prepare(`INSERT OR IGNORE INTO courses(id,title,slug,description,language,difficulty,is_published) VALUES (?,?,?,?,'python','intermediate',1)`).run(NEXT,'Python Next Steps',slug,'Build practical Python skills with functions, strings, collections, debugging, structured data and a capstone project.');
        const insertLesson=db.prepare('INSERT OR IGNORE INTO lessons(id,course_id,title,content,position) VALUES (?,?,?,?,?)');
        const insertExercise=db.prepare(`INSERT INTO exercises(id,course_id,lesson_id,title,description,language,function_name,starter_code,xp_reward,time_limit_ms,memory_limit_mb,is_published,activity_type) VALUES (?,?,?,?,?,'python',?,?,?,3000,128,1,?)`);
        const insertCase=db.prepare('INSERT INTO exercise_test_cases(id,exercise_id,input_json,expected_json,is_hidden,position) VALUES (?,?,?,?,?,?)');
        function activity(id,lessonId,item,type){
            if(db.prepare('SELECT 1 FROM exercises WHERE id=? OR (course_id=? AND lower(trim(title))=lower(trim(?)))').get(id,NEXT,item.title))return;
            insertExercise.run(id,NEXT,lessonId,item.title,item.description,item.functionName,item.starterCode,type==='project'?150:60,type);
            item.cases.forEach((c,i)=>insertCase.run(id+'-case-'+(i+1),id,JSON.stringify(c.args),JSON.stringify(c.expected),Number(c.hidden),i+1));
            added++;
        }
        curriculum.nextSteps.forEach((lesson,i)=>{
            const id='learnio-next-lesson-'+lesson.slug;
            insertLesson.run(id,NEXT,lesson.title,lesson.content,i+1);
            if(db.prepare('SELECT 1 FROM lessons WHERE id=? AND course_id=?').get(id,NEXT))activity('learnio-next-exercise-'+lesson.slug,id,lesson.exercise,'code');
        });
        activity('learnio-next-project-score-report',null,curriculum.project,'project');
        return {updated,added};
    })();
}
module.exports={seedCurriculum};
