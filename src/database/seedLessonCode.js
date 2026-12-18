// Coding exercises for every intermediate and advanced lesson.
// Each lesson gets a real code exercise so learners write the code and run it
// instead of only answering a multiple-choice question.
// Idempotent: stable IDs and title checks prevent duplicates.

const activities = [
    // ---------- Python Advanced ----------
    {
        id: 'learnio-python-advanced-code-comprehensions', courseId: 'course-python-advanced', lessonId: 'learnio-python-advanced-lesson-comprehensions',
        language: 'python', functionName: 'rich_houses', title: 'Iron Bank Debt Filter', xpReward: 50,
        description: 'Use a dictionary comprehension to return {house: gold} for every row whose gold is greater than minimum.',
        starterCode: 'def rich_houses(debts, minimum):\n    # Build a dictionary of houses with gold greater than minimum\n    return {}',
        cases: [
            { args: [[{ house: 'Stark', gold: 120 }, { house: 'Lannister', gold: 900 }, { house: 'Frey', gold: 15 }], 100], expected: { Stark: 120, Lannister: 900 }, hidden: 0 },
            { args: [[], 50], expected: {}, hidden: 0 },
            { args: [[{ house: 'Greyjoy', gold: 50 }, { house: 'Arryn', gold: 51 }], 50], expected: { Arryn: 51 }, hidden: 1 },
            { args: [[{ house: 'Martell', gold: 10 }], 100], expected: {}, hidden: 1 }
        ]
    },
    {
        id: 'learnio-python-advanced-code-decorators', courseId: 'course-python-advanced', lessonId: 'learnio-python-advanced-lesson-decorators',
        language: 'python', functionName: 'cast_fireball', title: 'Boosted Spell Decorator', xpReward: 50,
        description: 'Write a decorator named boost(fn) that returns a wrapper adding 10 to the result of fn. Apply @boost to cast_fireball(power), which returns power * 2.',
        starterCode: 'def boost(fn):\n    def wrapper(*args, **kwargs):\n        # Call fn and add 10 to its result\n        return fn(*args, **kwargs)\n    return wrapper\n\n@boost\ndef cast_fireball(power):\n    return power * 2',
        cases: [
            { args: [5], expected: 20, hidden: 0 },
            { args: [21], expected: 52, hidden: 0 },
            { args: [0], expected: 10, hidden: 1 },
            { args: [-4], expected: 2, hidden: 1 }
        ]
    },
    {
        id: 'learnio-python-advanced-code-classes', courseId: 'course-python-advanced', lessonId: 'learnio-python-advanced-lesson-classes',
        language: 'python', functionName: 'boss_report', title: 'Elden Ring Boss Class', xpReward: 50,
        description: 'Create a class Boss with __init__(self, name, health, damage), take_hit(amount) that lowers health but never below 0, and is_defeated() that returns True when health is 0. Then complete boss_report(name, health, hit) to create a Boss, call take_hit(hit) and return [boss.health, boss.is_defeated()].',
        starterCode: 'class Boss:\n    def __init__(self, name, health, damage):\n        self.name = name\n        self.health = health\n        self.damage = damage\n\n    def take_hit(self, amount):\n        # Reduce health but never below 0\n        pass\n\n    def is_defeated(self):\n        # Return True when health is 0\n        pass\n\ndef boss_report(name, health, hit):\n    boss = Boss(name, health, 25)\n    boss.take_hit(hit)\n    return [boss.health, boss.is_defeated()]',
        cases: [
            { args: ['Margit', 100, 40], expected: [60, false], hidden: 0 },
            { args: ['Godrick', 50, 80], expected: [0, true], hidden: 0 },
            { args: ['Rennala', 120, 120], expected: [0, true], hidden: 1 },
            { args: ['Radahn', 80, 10], expected: [70, false], hidden: 1 }
        ]
    },

    // ---------- JavaScript Intermediate ----------
    {
        id: 'learnio-javascript-intermediate-code-objects', courseId: 'course-javascript-intermediate', lessonId: 'learnio-javascript-intermediate-lesson-objects',
        language: 'javascript', functionName: 'upgradeShip', title: 'Copy the Falcon Spec Sheet', xpReward: 50,
        description: 'Write upgradeShip(ship, newSpeed) that returns a copy of the ship object with speed set to newSpeed. Use the spread operator so the original object keeps its old speed.',
        starterCode: 'function upgradeShip(ship, newSpeed) {\n  // Copy the ship with spread and set the new speed\n}',
        cases: [
            { args: [{ name: 'Millennium Falcon', speed: 1050 }, 1200], expected: { name: 'Millennium Falcon', speed: 1200 }, hidden: 0 },
            { args: [{ name: 'X-Wing', speed: 100 }, 150], expected: { name: 'X-Wing', speed: 150 }, hidden: 0 },
            { args: [{ speed: 5 }, 5], expected: { speed: 5 }, hidden: 1 },
            { args: [{ name: 'Ghost', crew: 1, speed: 900 }, 950], expected: { name: 'Ghost', crew: 1, speed: 950 }, hidden: 1 }
        ]
    },
    {
        id: 'learnio-javascript-intermediate-code-arrays-and-dom', courseId: 'course-javascript-intermediate', lessonId: 'learnio-javascript-intermediate-lesson-arrays-and-dom',
        language: 'javascript', functionName: 'fastRunners', title: 'Wall Watchlist Filter', xpReward: 50,
        description: 'Write fastRunners(runners, minSpeed). Use filter and map to return the names of runners with speed greater than minSpeed, joined with commas.',
        starterCode: 'function fastRunners(runners, minSpeed) {\n  // Keep runners faster than minSpeed, map to names, then join with commas\n}',
        cases: [
            { args: [[{ name: 'Jon', speed: 12 }, { name: 'Sam', speed: 7 }, { name: 'Arya', speed: 15 }], 10], expected: 'Jon,Arya', hidden: 0 },
            { args: [[], 10], expected: '', hidden: 0 },
            { args: [[{ name: 'Ghost', speed: 10 }], 10], expected: '', hidden: 1 },
            { args: [[{ name: 'Nymeria', speed: 11 }, { name: 'Grey Wind', speed: 14 }], 10], expected: 'Nymeria,Grey Wind', hidden: 1 }
        ]
    },
    {
        id: 'learnio-javascript-intermediate-code-async', courseId: 'course-javascript-intermediate', lessonId: 'learnio-javascript-intermediate-lesson-async',
        language: 'javascript', functionName: 'countBounties', title: 'Await the Bounty Queue', xpReward: 50,
        description: 'Write an async function countBounties(ids) that awaits Promise.resolve(ids) and returns the number of ids in the list.',
        starterCode: 'async function countBounties(ids) {\n  // Await the ids, then return how many there are\n}',
        cases: [
            { args: [[1, 2, 3]], expected: 3, hidden: 0 },
            { args: [[]], expected: 0, hidden: 0 },
            { args: [[7]], expected: 1, hidden: 1 },
            { args: [[1, 2, 3, 4, 5]], expected: 5, hidden: 1 }
        ]
    },

    // ---------- JavaScript Advanced ----------
    {
        id: 'learnio-javascript-advanced-code-closures', courseId: 'course-javascript-advanced', lessonId: 'learnio-javascript-advanced-lesson-closures',
        language: 'javascript', functionName: 'vaultCheck', title: 'Private Vault Code', xpReward: 50,
        description: 'Write vaultCheck(code, attempts). Define a closure check(input) inside it that keeps access to code, then return an array with the result of check for every attempt.',
        starterCode: 'function vaultCheck(code, attempts) {\n  // Define check(input) so it keeps access to code, then map attempts\n}',
        cases: [
            { args: ['1234', ['0000', '1234', '1234']], expected: [false, true, true], hidden: 0 },
            { args: ['0000', []], expected: [], hidden: 0 },
            { args: ['open', ['open', 'close', 'open']], expected: [true, false, true], hidden: 1 },
            { args: ['7', ['7']], expected: [true], hidden: 1 }
        ]
    },
    {
        id: 'learnio-javascript-advanced-code-classes-and-prototypes', courseId: 'course-javascript-advanced', lessonId: 'learnio-javascript-advanced-lesson-classes-and-prototypes',
        language: 'javascript', functionName: 'rankReport', title: 'Jedi Order Ranks', xpReward: 50,
        description: 'Complete the class Master so it extends Jedi and overrides rank() to return "Jedi Master". Then complete rankReport(name) to return [new Jedi(name).rank(), new Master(name).rank()].',
        starterCode: 'class Jedi {\n  constructor(name) {\n    this.name = name;\n  }\n  rank() {\n    return "Padawan";\n  }\n}\n\nclass Master extends Jedi {\n  // Override rank()\n}\n\nfunction rankReport(name) {\n  // Return [Jedi rank, Master rank] for this name\n}',
        cases: [
            { args: ['Yoda'], expected: ['Padawan', 'Jedi Master'], hidden: 0 },
            { args: ['Anakin'], expected: ['Padawan', 'Jedi Master'], hidden: 0 },
            { args: ['Luke'], expected: ['Padawan', 'Jedi Master'], hidden: 1 },
            { args: ['Ahsoka'], expected: ['Padawan', 'Jedi Master'], hidden: 1 }
        ]
    },
    {
        id: 'learnio-javascript-advanced-code-modules-and-errors', courseId: 'course-javascript-advanced', lessonId: 'learnio-javascript-advanced-lesson-modules-and-errors',
        language: 'javascript', functionName: 'parseLevel', title: 'Validate Input with Custom Errors', xpReward: 50,
        description: 'Create a ValidationError class that extends Error. Write parseLevel(input): convert input with Number(); if it is not a positive integer, throw new ValidationError("level"); otherwise return the level. Catch the error inside parseLevel and return { ok: false, error: "Invalid level" } for bad input, or { ok: true, level } for valid input.',
        starterCode: 'class ValidationError extends Error {\n  constructor(field) {\n    super("Invalid " + field);\n    this.name = "ValidationError";\n  }\n}\n\nfunction parseLevel(input) {\n  try {\n    // Validate the input and return { ok: true, level }\n  } catch (error) {\n    // Return { ok: false, error: error.message }\n  }\n}',
        cases: [
            { args: ['5'], expected: { ok: true, level: 5 }, hidden: 0 },
            { args: ['abc'], expected: { ok: false, error: 'Invalid level' }, hidden: 0 },
            { args: ['0'], expected: { ok: false, error: 'Invalid level' }, hidden: 1 },
            { args: ['2.5'], expected: { ok: false, error: 'Invalid level' }, hidden: 1 },
            { args: ['10'], expected: { ok: true, level: 10 }, hidden: 1 }
        ]
    },

    // ---------- Java Intermediate ----------
    {
        id: 'learnio-java-intermediate-code-collections', courseId: 'course-java-intermediate', lessonId: 'learnio-java-intermediate-lesson-collections',
        language: 'java', functionName: null, title: 'House Roster with HashSet', xpReward: 50,
        description: 'Add "Stark", "Lannister" and "Stark" to a HashSet<String>. Copy the names into an ArrayList, sort it with Collections.sort, then print the size on the first line and the sorted list on the second line.',
        starterCode: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Add the houses to a HashSet, then sort and print\n    }\n}',
        cases: [
            { args: [], expected: '2\n[Lannister, Stark]', hidden: 0 },
            { args: [], expected: '2\n[Lannister, Stark]', hidden: 1 }
        ]
    },
    {
        id: 'learnio-java-intermediate-code-inheritance', courseId: 'course-java-intermediate', lessonId: 'learnio-java-intermediate-lesson-inheritance',
        language: 'java', functionName: null, title: 'Fighters with a Common Interface', xpReward: 50,
        description: 'Create an interface Fighter with String attack(). Implement Knight ("Sword strike"), Archer ("Arrow volley") and Mage ("Fireball"). In main, print the attack of a Knight, an Archer and a Mage, one per line, in that order.',
        starterCode: 'interface Fighter { String attack(); }\n\nclass Knight implements Fighter {\n    public String attack() { return "Sword strike"; }\n}\n\npublic class Main {\n    public static void main(String[] args) {\n        // Print Knight, Archer and Mage attacks\n    }\n}',
        cases: [
            { args: [], expected: 'Sword strike\nArrow volley\nFireball', hidden: 0 },
            { args: [], expected: 'Sword strike\nArrow volley\nFireball', hidden: 1 }
        ]
    },
    {
        id: 'learnio-java-intermediate-code-exceptions', courseId: 'course-java-intermediate', lessonId: 'learnio-java-intermediate-lesson-exceptions',
        language: 'java', functionName: null, title: 'Catch the Golden Snitch Safely', xpReward: 50,
        description: 'Create class EmptyVaultException extends Exception. Write static int withdraw(int balance, int amount) throws EmptyVaultException that throws new EmptyVaultException("Not enough gold") when amount > balance, otherwise returns balance - amount. In main, try withdraw(10, 20) and print the message in the catch block, then print withdraw(20, 5).',
        starterCode: 'class EmptyVaultException extends Exception {\n    EmptyVaultException(String message) { super(message); }\n}\n\npublic class Main {\n    static int withdraw(int balance, int amount) throws EmptyVaultException {\n        // Throw EmptyVaultException when amount is greater than balance\n        return 0;\n    }\n\n    public static void main(String[] args) {\n        // Try withdraw(10, 20), catch and print the message, then print withdraw(20, 5)\n    }\n}',
        cases: [
            { args: [], expected: 'Not enough gold\n15', hidden: 0 },
            { args: [], expected: 'Not enough gold\n15', hidden: 1 }
        ]
    },

    // ---------- Java Advanced ----------
    {
        id: 'learnio-java-advanced-code-generics-streams', courseId: 'course-java-advanced', lessonId: 'learnio-java-advanced-lesson-generics-streams',
        language: 'java', functionName: null, title: 'Clone Army Stream Pipeline', xpReward: 50,
        description: 'Create List<String> names = List.of("Luke", "Leia", "Han", "Obi-Wan", "Yoda"). Use a stream to keep names with length at least 4, convert them to upper case, sort them and collect them into a list. Print the resulting list.',
        starterCode: 'import java.util.*;\nimport java.util.stream.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        List<String> names = List.of("Luke", "Leia", "Han", "Obi-Wan", "Yoda");\n        // filter length >= 4, map toUpperCase, sorted, collect toList, print\n    }\n}',
        cases: [
            { args: [], expected: '[LEIA, LUKE, OBI-WAN, YODA]', hidden: 0 },
            { args: [], expected: '[LEIA, LUKE, OBI-WAN, YODA]', hidden: 1 }
        ]
    },
    {
        id: 'learnio-java-advanced-code-threads', courseId: 'course-java-advanced', lessonId: 'learnio-java-advanced-lesson-threads',
        language: 'java', functionName: null, title: 'Two Workers and a Shared Counter', xpReward: 50,
        description: 'Create an AtomicInteger count. Start two threads that each add 100 to count using a loop. Wait for both threads with join(), then print count.get().',
        starterCode: 'import java.util.concurrent.atomic.AtomicInteger;\n\npublic class Main {\n    public static void main(String[] args) throws Exception {\n        AtomicInteger count = new AtomicInteger();\n        // Start two threads that each add 100, join them, then print count.get()\n    }\n}',
        cases: [
            { args: [], expected: '200', hidden: 0 },
            { args: [], expected: '200', hidden: 1 }
        ]
    },
    {
        id: 'learnio-java-advanced-code-files', courseId: 'course-java-advanced', lessonId: 'learnio-java-advanced-lesson-files',
        language: 'java', functionName: null, title: 'Citadel Archive Search', xpReward: 50,
        description: 'Write the three lines "Winter is coming", "The North remembers" and "A dragon flies" to archive.txt with Files.writeString. Read all lines with Files.readAllLines, count the lines that contain "dragon" ignoring case, and print that count.',
        starterCode: 'import java.nio.file.*;\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) throws Exception {\n        Path file = Path.of("archive.txt");\n        // Write the three lines, read them back, count lines containing dragon\n    }\n}',
        cases: [
            { args: [], expected: '1', hidden: 0 },
            { args: [], expected: '1', hidden: 1 }
        ]
    },

    // ---------- SQL Intermediate ----------
    {
        id: 'learnio-sql-intermediate-code-subqueries', courseId: 'course-sql-intermediate', lessonId: 'learnio-sql-intermediate-lesson-subqueries',
        language: 'sql', functionName: null, title: 'Students Above Average', xpReward: 50,
        description: 'Use a subquery or a CTE to return the names of students whose score is above the class average, ordered by score from highest to lowest.',
        starterCode: 'SELECT name\nFROM students\nWHERE score > (SELECT ...)\nORDER BY ...;',
        cases: [
            { args: [["CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT, score INTEGER)", "INSERT INTO students (name, score) VALUES ('Ada', 88), ('Sara', 95), ('John', 70)"]], expected: [['Sara'], ['Ada']], hidden: 0 },
            { args: [["CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT, score INTEGER)", "INSERT INTO students (name, score) VALUES ('Ali', 60), ('Mina', 90), ('Reza', 75), ('Sara', 80)"]], expected: [['Mina'], ['Sara']], hidden: 1 }
        ]
    },
    {
        id: 'learnio-sql-intermediate-code-case-aggregation', courseId: 'course-sql-intermediate', lessonId: 'learnio-sql-intermediate-lesson-case-aggregation',
        language: 'sql', functionName: null, title: 'House Scoreboard with CASE', xpReward: 50,
        description: 'From the players table, return one row with two columns: the number of players with score at least 80, then the number of players with score below 80. Use SUM with CASE.',
        starterCode: 'SELECT\n  SUM(CASE WHEN ... THEN 1 ELSE 0 END),\n  SUM(CASE WHEN ... THEN 1 ELSE 0 END)\nFROM players;',
        cases: [
            { args: [["CREATE TABLE players (name TEXT, score INTEGER)", "INSERT INTO players VALUES ('A', 90), ('B', 80), ('C', 60), ('D', 40)"]], expected: [[2, 2]], hidden: 0 },
            { args: [["CREATE TABLE players (name TEXT, score INTEGER)", "INSERT INTO players VALUES ('X', 100), ('Y', 10), ('Z', 20)"]], expected: [[1, 2]], hidden: 1 }
        ]
    },
    {
        id: 'learnio-sql-intermediate-code-window-functions', courseId: 'course-sql-intermediate', lessonId: 'learnio-sql-intermediate-lesson-window-functions',
        language: 'sql', functionName: null, title: 'Rank Students per Class', xpReward: 50,
        description: 'From the results table, return class, student and the position of the student inside each class ordered by score from highest to lowest. Use ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...). Order the result by class, then position.',
        starterCode: 'SELECT class, student,\n  ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...) AS position\nFROM results\nORDER BY class, position;',
        cases: [
            { args: [["CREATE TABLE results (class TEXT, student TEXT, score INTEGER)", "INSERT INTO results VALUES ('sql', 'Ada', 95), ('sql', 'Sara', 88), ('python', 'Ali', 91)"]], expected: [['python', 'Ali', 1], ['sql', 'Ada', 1], ['sql', 'Sara', 2]], hidden: 0 },
            { args: [["CREATE TABLE results (class TEXT, student TEXT, score INTEGER)", "INSERT INTO results VALUES ('js', 'Mina', 70), ('js', 'Reza', 90), ('js', 'Ali', 80)"]], expected: [['js', 'Reza', 1], ['js', 'Ali', 2], ['js', 'Mina', 3]], hidden: 1 }
        ]
    },

    // ---------- SQL Advanced ----------
    {
        id: 'learnio-sql-advanced-code-indexes', courseId: 'course-sql-advanced', lessonId: 'learnio-sql-advanced-lesson-indexes',
        language: 'sql', functionName: null, title: 'Index-Friendly Lookup', xpReward: 50,
        description: 'The submissions table has an index on (user_id, created_at). Return id and score of submissions with user_id = 7, newest created_at first, limited to 10 rows. Keep user_id alone in the filter so the database can use the index.',
        starterCode: 'SELECT id, score\nFROM submissions\nWHERE ...\nORDER BY ...\nLIMIT ...;',
        cases: [
            { args: [["CREATE TABLE submissions (id INTEGER PRIMARY KEY, user_id INTEGER, score INTEGER, created_at TEXT)", "CREATE INDEX idx_submissions_user ON submissions(user_id, created_at)", "INSERT INTO submissions VALUES (1, 7, 95, '2026-01-01'), (2, 8, 70, '2026-01-02'), (3, 7, 88, '2026-01-03'), (4, 7, 60, '2026-01-02')"]], expected: [[3, 88], [4, 60], [1, 95]], hidden: 0 },
            { args: [["CREATE TABLE submissions (id INTEGER PRIMARY KEY, user_id INTEGER, score INTEGER, created_at TEXT)", "CREATE INDEX idx_submissions_user ON submissions(user_id, created_at)", "INSERT INTO submissions VALUES (1, 7, 50, '2026-02-01'), (2, 7, 70, '2026-02-03'), (3, 9, 99, '2026-02-03')"]], expected: [[2, 70], [1, 50]], hidden: 1 }
        ]
    },
    {
        id: 'learnio-sql-advanced-code-transactions', courseId: 'course-sql-advanced', lessonId: 'learnio-sql-advanced-lesson-transactions',
        language: 'sql', functionName: null, title: 'Iron Bank Transfer Preview', xpReward: 50,
        description: 'Return id and the balance after moving 100 from account 1 to account 2, ordered by id. Use CASE inside SELECT so both accounts change together in one query.',
        starterCode: 'SELECT id,\n  CASE WHEN id = 1 THEN balance - 100\n       WHEN id = 2 THEN balance + 100\n       ELSE balance END AS balance\nFROM accounts\nORDER BY id;',
        cases: [
            { args: [["CREATE TABLE accounts (id INTEGER PRIMARY KEY, balance INTEGER)", "INSERT INTO accounts VALUES (1, 500), (2, 200), (3, 50)"]], expected: [[1, 400], [2, 300], [3, 50]], hidden: 0 },
            { args: [["CREATE TABLE accounts (id INTEGER PRIMARY KEY, balance INTEGER)", "INSERT INTO accounts VALUES (1, 100), (2, 0)"]], expected: [[1, 0], [2, 100]], hidden: 1 }
        ]
    },
    {
        id: 'learnio-sql-advanced-code-views-triggers', courseId: 'course-sql-advanced', lessonId: 'learnio-sql-advanced-lesson-views-triggers',
        language: 'sql', functionName: null, title: 'Active Courses View Query', xpReward: 50,
        description: 'The active_courses view lists id, title and active for every course. Write a query that returns the title of active courses (active = 1), sorted alphabetically by title.',
        starterCode: 'SELECT title\nFROM active_courses\nWHERE ...\nORDER BY ...;',
        cases: [
            { args: [["CREATE TABLE active_courses (id INTEGER PRIMARY KEY, title TEXT, active INTEGER)", "INSERT INTO active_courses VALUES (1, 'Python', 1), (2, 'Java', 0), (3, 'SQL', 1)"]], expected: [['Python'], ['SQL']], hidden: 0 },
            { args: [["CREATE TABLE active_courses (id INTEGER PRIMARY KEY, title TEXT, active INTEGER)", "INSERT INTO active_courses VALUES (1, 'Go', 0), (2, 'Rust', 1)"]], expected: [['Rust']], hidden: 1 }
        ]
    }
];

function seedLessonCode(db) {
    return db.transaction(() => {
        let added = 0;
        const findLesson = db.prepare('SELECT 1 FROM lessons WHERE id = ? AND course_id = ?');
        const findExercise = db.prepare('SELECT 1 FROM exercises WHERE id = ? OR (course_id = ? AND lower(trim(title)) = lower(trim(?)))');
        const insertExercise = db.prepare(`INSERT INTO exercises (id, course_id, lesson_id, title, description, language, function_name, starter_code, xp_reward, time_limit_ms, memory_limit_mb, is_published, activity_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 3000, 128, 1, 'code')`);
        const insertCase = db.prepare('INSERT INTO exercise_test_cases (id, exercise_id, input_json, expected_json, is_hidden, position) VALUES (?, ?, ?, ?, ?, ?)');
        for (const item of activities) {
            if (!findLesson.get(item.lessonId, item.courseId)) continue;
            if (findExercise.get(item.id, item.courseId, item.title)) continue;
            insertExercise.run(item.id, item.courseId, item.lessonId, item.title, item.description, item.language, item.functionName, item.starterCode, item.xpReward);
            item.cases.forEach((testCase, index) => insertCase.run(
                `${item.id}-case-${index + 1}`,
                item.id,
                JSON.stringify(testCase.args),
                JSON.stringify(testCase.expected),
                Number(testCase.hidden),
                index + 1
            ));
            added++;
        }
        return { added };
    })();
}

module.exports = { seedLessonCode, activities };
