// Curated practical projects. Each project opens automatically after the learner
// completes its prerequisite lesson. Projects are real build tasks, not single
// lesson exercises, and are graded by the same sandbox runners as code activities.
const projects = [
    {
        id: 'learnio-project-winterfell-budget', courseId: 'course-python-fundamentals', lessonId: 'lesson-python-loops', fallbackLessonId: 'seed-lesson-loops',
        language: 'python', title: 'Winterfell Household Budget', functionName: 'budget_left', xpReward: 150,
        description: 'Real project: build the core function of a household budget planner for Winterfell. Write budget_left(income, expenses) where income is a number and expenses is a list of amounts. Return the gold left after paying every expense. If expenses cost more than the income, return a negative number so the planner can warn the steward.',
        starterCode: 'def budget_left(income, expenses):\n    # Total every expense, then subtract it from income.\n    pass',
        cases: [
            { args: [100, [20, 30]], expected: 50, hidden: false },
            { args: [50, []], expected: 50, hidden: false },
            { args: [80, [40, 40, 20]], expected: -20, hidden: true },
            { args: [500, [120, 130, 50]], expected: 200, hidden: true }
        ]
    },
    {
        id: 'learnio-project-elden-ring-runes', courseId: 'course-learnio-python-next-steps', lessonId: 'learnio-next-lesson-dictionaries',
        language: 'python', title: 'Elden Ring Rune Ledger', functionName: 'total_runes', xpReward: 180,
        description: 'Real project: build the ledger function for a Tarnished rune tracker. Write total_runes(records) that receives a list of dictionaries like {"boss": "Margit", "runes": 1200, "lost": false}. Return the total runes kept by the player. Ignore records where lost is true. Missing runes count as 0.',
        starterCode: 'def total_runes(records):\n    # Add kept runes, skip lost ones.\n    pass',
        cases: [
            { args: [[{ boss: 'Margit', runes: 1200, lost: false }, { boss: 'Godrick', runes: 20000, lost: true }, { boss: 'Rennala', runes: 4000, lost: false }]], expected: 5200, hidden: false },
            { args: [[]], expected: 0, hidden: false },
            { args: [[{ boss: 'Tree Sentinel', runes: 300, lost: false }, { boss: 'Unknown', lost: false }]], expected: 300, hidden: true },
            { args: [[{ boss: 'Radahn', runes: 70000, lost: true }]], expected: 0, hidden: true }
        ]
    },
    {
        id: 'learnio-project-death-star-roster', courseId: 'course-javascript-fundamentals', lessonId: 'learnio-javascript-lesson-functions-and-arrays',
        language: 'javascript', title: 'Death Star Fleet Roster', functionName: 'strongestShip', xpReward: 160,
        description: 'Real project: build the ranking function for an Imperial fleet dashboard. Write strongestShip(ships) that receives an array of objects like { name: "TIE Fighter", power: 40 }. Return the name of the ship with the highest power. If two ships tie, return the one that appears first. Return an empty string for an empty fleet.',
        starterCode: 'function strongestShip(ships) {\n  // Find the ship with the highest power.\n}',
        cases: [
            { args: [[{ name: 'TIE Fighter', power: 40 }, { name: 'Star Destroyer', power: 95 }, { name: 'Shuttle', power: 20 }]], expected: 'Star Destroyer', hidden: false },
            { args: [[]], expected: '', hidden: false },
            { args: [[{ name: 'Falcon', power: 70 }, { name: 'Bomber', power: 70 }]], expected: 'Falcon', hidden: true },
            { args: [[{ name: 'Scout', power: 10 }]], expected: 'Scout', hidden: true }
        ]
    },
    {
        id: 'learnio-project-tatooine-shop', courseId: 'course-javascript-intermediate', lessonId: 'learnio-javascript-intermediate-lesson-objects',
        language: 'javascript', title: 'Tatooine Droid Shop Cart', functionName: 'cartTotal', xpReward: 170,
        description: 'Real project: build the checkout function for a droid parts shop in Mos Eisley. Write cartTotal(items, discountPercent) where items is an array like { price: 100, qty: 2 } and discountPercent is a whole number from 0 to 100. Return the total price after the discount, rounded to the nearest whole number. An empty cart costs 0.',
        starterCode: 'function cartTotal(items, discountPercent) {\n  // Sum price * qty, then apply the discount.\n}',
        cases: [
            { args: [[{ price: 100, qty: 2 }, { price: 50, qty: 1 }], 10], expected: 225, hidden: false },
            { args: [[], 25], expected: 0, hidden: false },
            { args: [[{ price: 80, qty: 3 }], 0], expected: 240, hidden: true },
            { args: [[{ price: 33, qty: 1 }], 50], expected: 17, hidden: true }
        ]
    },
    {
        id: 'learnio-project-hogwarts-points', courseId: 'course-sql-fundamentals', lessonId: 'learnio-sql-lesson-aggregation-and-grouping',
        language: 'sql', title: 'Hogwarts House Points Report', functionName: null, xpReward: 170,
        description: 'Real project: build the end-of-term report for Hogwarts. Tables houses(id, name) and points(id, house_id, amount) exist. Write one SELECT query that returns each house name and its total points as total, highest total first. Use JOIN and GROUP BY. Return only houses that have at least one points row.',
        starterCode: 'SELECT ...\nFROM houses h\nJOIN points p ON ...\nGROUP BY ...\nORDER BY ...;',
        cases: [
            { args: [[
                'CREATE TABLE houses (id INTEGER PRIMARY KEY, name TEXT)',
                'CREATE TABLE points (id INTEGER PRIMARY KEY, house_id INTEGER, amount INTEGER)',
                "INSERT INTO houses VALUES (1, 'Gryffindor'), (2, 'Slytherin'), (3, 'Ravenclaw'), (4, 'Hufflepuff')",
                'INSERT INTO points VALUES (1, 1, 70), (2, 1, 100), (3, 2, 150), (4, 3, 90)'
            ]], expected: [['Slytherin', 150], ['Gryffindor', 170], ['Ravenclaw', 90]].sort((a, b) => b[1] - a[1]), hidden: false },
            { args: [[
                'CREATE TABLE houses (id INTEGER PRIMARY KEY, name TEXT)',
                'CREATE TABLE points (id INTEGER PRIMARY KEY, house_id INTEGER, amount INTEGER)',
                "INSERT INTO houses VALUES (1, 'Gryffindor'), (2, 'Slytherin')",
                'INSERT INTO points VALUES (1, 2, 40), (2, 2, 10), (3, 1, 25)'
            ]], expected: [['Slytherin', 50], ['Gryffindor', 25]], hidden: true }
        ]
    }
];

function seedProjects(db) {
    return db.transaction(() => {
        let added = 0;
        const findLesson = db.prepare('SELECT id FROM lessons WHERE id=? AND course_id=?');
        const findExercise = db.prepare('SELECT 1 FROM exercises WHERE id=?');
        const insertExercise = db.prepare(`INSERT INTO exercises (id, course_id, lesson_id, title, description, language, function_name, starter_code, xp_reward, is_published, activity_type) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, 1, 'project')`);
        const insertUnlock = db.prepare('INSERT OR IGNORE INTO project_unlocks(exercise_id, lesson_id) VALUES (?, ?)');
        const insertCase = db.prepare('INSERT INTO exercise_test_cases (id, exercise_id, input_json, expected_json, is_hidden, position) VALUES (?, ?, ?, ?, ?, ?)');
        for (const project of projects) {
            const lesson = findLesson.get(project.lessonId, project.courseId) || (project.fallbackLessonId && findLesson.get(project.fallbackLessonId, project.courseId));
            if (!lesson || findExercise.get(project.id)) continue;
            insertExercise.run(project.id, project.courseId, project.title, project.description, project.language, project.functionName, project.starterCode, project.xpReward);
            insertUnlock.run(project.id, lesson.id);
            project.cases.forEach((testCase, index) => insertCase.run(
                `${project.id}-case-${index + 1}`, project.id,
                JSON.stringify(testCase.args), JSON.stringify(testCase.expected), Number(testCase.hidden), index + 1
            ));
            added++;
        }
        return { added };
    })();
}

module.exports = { seedProjects, projects };
