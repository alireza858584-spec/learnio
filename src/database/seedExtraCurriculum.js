// Intermediate and advanced courses with W3Schools-style study guides and
// worked examples themed around famous films, series and games.
// Idempotent: stable IDs and title checks prevent duplicates. Existing data is never overwritten.
const { randomUUID } = require('node:crypto');

function guide(lesson, lang) {
    const codeFence = lang === 'html' ? 'html' : lang;
    return [
        'LEARNIO STUDY GUIDE',
        '',
        'LEARNING OBJECTIVES',
        '',
        ...lesson.objectives.map(item => '- ' + item),
        '',
        'CORE CONCEPTS',
        '',
        lesson.concept,
        '',
        'WORKED EXAMPLE — ' + lesson.exampleTitle,
        '',
        '```' + codeFence,
        lesson.example,
        '```',
        '',
        'EXPECTED OUTPUT',
        '',
        '```text',
        lesson.output,
        '```',
        '',
        'COMMON MISTAKES',
        '',
        ...lesson.mistakes.map(item => '- ' + item),
        '',
        'PRACTICE',
        '',
        lesson.practice
    ].join('\n');
}

const courses = [
    {
        id: 'course-python-advanced', slug: 'python-advanced', language: 'python', difficulty: 'advanced',
        title: 'Python Advanced: The Iron Bank of Code',
        description: 'Master comprehensions, decorators, context managers and object-oriented design with examples from Game of Thrones, Star Wars and Elden Ring.',
        lessons: [
            {
                slug: 'comprehensions', title: 'Comprehensions and Generators: The Iron Bank Ledger', exampleTitle: 'Iron Bank Debt Filter',
                objectives: ['Write list, set and dictionary comprehensions.', 'Create lazy generators with yield.', 'Choose loops, comprehensions or generators for real tasks.'],
                concept: 'A comprehension builds a new collection from an iterable in one expression. A generator function uses yield and produces values one at a time, so it can process large ledgers without loading every row into memory. W3Schools groups these under "Python Comprehensions", "Lambda" and "Iterators"; real courses add generator functions because they keep memory flat.',
                example: 'debts = [{"house": "Stark", "gold": 120}, {"house": "Lannister", "gold": 900}, {"house": "Frey", "gold": 15}]\npaid = {row["house"]: row["gold"] for row in debts if row["gold"] > 100}\n\ndef total_gold(rows):\n    for row in rows:\n        yield row["gold"]\n\nprint(paid)\nprint(sum(total_gold(debts)))',
                output: "{'Stark': 120, 'Lannister': 900}\n1035",
                mistakes: ['Using a list comprehension when the result is huge and a generator would save memory.', 'Forgetting that a generator can be iterated only once.'],
                practice: 'Build a dictionary of houses with more than 50 gold, then write a generator that yields only the house names.',
                quiz: { q: 'Which expression returns a dictionary of house names and their gold?', options: ['{row["house"]: row["gold"] for row in debts}', '[row["house"] for row in debts]', 'tuple(row for row in debts)', 'set(debts["house"])'], answer: '{row["house"]: row["gold"] for row in debts}' }
            },
            {
                slug: 'decorators', title: 'Decorators and Context Managers: Guards of the Citadel', exampleTitle: 'Timed Spell Casting',
                objectives: ['Wrap a function with a decorator.', 'Use with-blocks to manage resources safely.', 'Write a small context manager class.'],
                concept: 'A decorator is a function that takes a function and returns a new function. It adds behavior such as logging, timing or access checks without editing the original function. A context manager runs setup code in __enter__ and cleanup code in __exit__, so files and locks close even when an error occurs. These patterns come from the Python standard library and are standard in every production codebase.',
                example: 'import time\nfrom functools import wraps\n\ndef timed(fn):\n    @wraps(fn)\n    def wrapper(*args, **kwargs):\n        start = time.perf_counter()\n        result = fn(*args, **kwargs)\n        print(fn.__name__, "took", round(time.perf_counter() - start, 4), "s")\n        return result\n    return wrapper\n\n@timed\ndef cast_fireball(power):\n    return power * 2\n\nprint(cast_fireball(21))',
                output: 'cast_fireball took 0.0000 s\n42',
                mistakes: ['Forgetting @wraps(fn), which hides the original function name.', 'Using a decorator without returning the wrapper function.'],
                practice: 'Write a decorator that prints "Access granted" before calling a function and returns its result.',
                quiz: { q: 'What must a decorator return?', options: ['A wrapper function', 'The original function unchanged', 'None', 'A context manager'], answer: 'A wrapper function' }
            },
            {
                slug: 'classes', title: 'Classes and Dataclasses: Build Your Own Elden Ring Boss', exampleTitle: 'Boss with Health and Damage',
                objectives: ['Design a class with attributes and methods.', 'Use dataclasses to remove boilerplate.', 'Use inheritance for specialized enemies.'],
                concept: 'A class bundles data and behavior. __init__ sets up each object, methods change state and properties compute values. A dataclass generates __init__, __repr__ and equality from typed fields. Inheritance lets a subclass reuse a base class and change one behavior. Model real systems before writing game or business logic.',
                example: 'from dataclasses import dataclass\n\n@dataclass\nclass Boss:\n    name: str\n    health: int\n    damage: int\n\n    def take_hit(self, amount):\n        self.health = max(0, self.health - amount)\n        return self.health\n\nmargit = Boss("Margit, the Fell Omen", 100, 25)\nprint(margit.take_hit(40))\nprint(margit.name)',
                output: '60\nMargit, the Fell Omen',
                mistakes: ['Defining mutable lists as plain class attributes shared by every instance.', 'Calling a method without an instance when it needs self.'],
                practice: 'Add a method is_defeated() that returns True when health reaches 0.',
                quiz: { q: 'What does the @dataclass decorator generate?', options: ['__init__ and __repr__ methods', 'A database table', 'A new thread', 'A decorator for functions'], answer: '__init__ and __repr__ methods' }
            }
        ]
    },
    {
        id: 'course-javascript-intermediate', slug: 'javascript-intermediate', language: 'javascript', difficulty: 'intermediate',
        title: 'JavaScript Intermediate: The Tatooine Data Trail',
        description: 'Work with objects, arrays, JSON, the DOM and asynchronous code using examples from Star Wars, Game of Thrones and Elden Ring.',
        lessons: [
            {
                slug: 'objects', title: 'Objects, Destructuring and JSON: Millennium Falcon Spec Sheet', exampleTitle: 'Read Ship Specs',
                objectives: ['Create and update nested objects.', 'Use destructuring and spread safely.', 'Convert between objects and JSON.'],
                concept: 'Objects store named key/value pairs. Destructuring pulls fields into variables, spread copies objects and arrays, and JSON.stringify/JSON.parse move data between a program and a server or localStorage. W3Schools covers these under "JavaScript Objects", "Destructuring" and "JSON".',
                example: 'const falcon = { name: "Millennium Falcon", crew: ["Han", "Chewbacca"], speed: 1050 };\nconst { name, crew: [pilot] } = falcon;\nconst copy = { ...falcon, speed: 1200 };\nconsole.log(name, pilot, copy.speed);\nconsole.log(JSON.parse(\'{"parsecs": 12}\').parsecs);',
                output: 'Millennium Falcon Han 1200\n12',
                mistakes: ['Using = to copy an object; it copies only the reference.', 'Calling JSON.parse on plain text that is not valid JSON.'],
                practice: 'Create an object for a Star Wars ship, copy it with spread, change its speed, and log the original speed.',
                quiz: { q: 'Which method turns an object into a JSON string?', options: ['JSON.stringify(obj)', 'JSON.parse(obj)', 'Object.keys(obj)', 'String(obj)'], answer: 'JSON.stringify(obj)' }
            },
            {
                slug: 'arrays-and-dom', title: 'Array Methods and the DOM: The Wall Watchlist', exampleTitle: 'Render the Watchlist',
                objectives: ['Use map, filter and reduce on arrays.', 'Select elements and update text safely.', 'React to button clicks with addEventListener.'],
                concept: 'map changes every item, filter keeps matching items and reduce combines a list into one value. The DOM API selects elements with querySelector, creates nodes with createElement and attaches handlers with addEventListener. Prefer textContent for user data so HTML cannot be injected.',
                example: 'const rangers = [{ name: "Jon", alive: true }, { name: "Olly", alive: false }];\nconst alive = rangers.filter(r => r.alive).map(r => r.name);\nconsole.log(alive);\nconst total = [12, 8, 15].reduce((sum, n) => sum + n, 0);\nconsole.log(total);',
                output: "['Jon']\n35",
                mistakes: ['Using innerHTML with user text, which enables script injection.', 'Forgetting that filter and map return new arrays.'],
                practice: 'Given an array of runners, return only those with speed above 10 and join their names with commas.',
                quiz: { q: 'Which array method keeps only items that pass a test?', options: ['filter', 'map', 'reduce', 'push'], answer: 'filter' }
            },
            {
                slug: 'async', title: 'Promises and Async/Await: The Mandalorian Delivery Queue', exampleTitle: 'Fetch Bounty Data',
                objectives: ['Explain the event loop order for a simple promise.', 'Use async and await with try/catch.', 'Run requests in parallel with Promise.all.'],
                concept: 'A Promise represents a value that arrives later. async marks a function that always returns a Promise, and await pauses only that function until the Promise settles. Wrap await in try/catch to handle network errors. Promise.all starts several tasks at once and waits for all of them.',
                example: 'async function loadBounties() {\n  try {\n    const res = await fetch("/api/bounties");\n    if (!res.ok) throw new Error("Request failed");\n    const data = await res.json();\n    console.log(data.length);\n  } catch (error) {\n    console.log("Error:", error.message);\n  }\n}',
                output: 'Error: Request failed',
                mistakes: ['Forgetting await, which uses the Promise object instead of its value.', 'Using async callback functions inside forEach when you need to wait for results.'],
                practice: 'Write an async function that fetches two URLs with Promise.all and returns both response objects.',
                quiz: { q: 'What does await do inside an async function?', options: ['Pauses the function until the Promise settles', 'Blocks the whole browser', 'Converts a Promise to a string', 'Runs the Promise twice'], answer: 'Pauses the function until the Promise settles' }
            }
        ]
    },
    {
        id: 'course-javascript-advanced', slug: 'javascript-advanced', language: 'javascript', difficulty: 'advanced',
        title: 'JavaScript Advanced: Shadows of the Closures',
        description: 'Deepen your JavaScript with closures, prototypes, classes, modules and robust error handling, with themes from The Matrix, Star Wars and Elden Ring.',
        lessons: [
            {
                slug: 'closures', title: 'Closures and Scope: The Many Faces of Scope', exampleTitle: 'Private Counter',
                objectives: ['Predict variable scope with let and const.', 'Use closures to keep private state.', 'Explain why closures keep data alive.'],
                concept: 'A closure is a function that remembers variables from its outer lexical scope even after that scope returns. Closures power counters, memoization and module patterns. Use let and const for block scope and avoid var inside loops when creating callbacks.',
                example: 'function createRuneCounter() {\n  let total = 0;\n  return {\n    add(points) { total += points; return total; },\n    read() { return total; }\n  };\n}\nconst runes = createRuneCounter();\nrunes.add(50);\nconsole.log(runes.read());',
                output: '50',
                mistakes: ['Declaring a loop variable with var and capturing the final value in every callback.', 'Assuming a closure copies the value; it captures the variable binding.'],
                practice: 'Write a closure that stores a 4-digit vault code and exposes check(input) returning true or false.',
                quiz: { q: 'What is a closure?', options: ['A function that keeps access to outer variables', 'A CSS animation', 'A type of array', 'A promise state'], answer: 'A function that keeps access to outer variables' }
            },
            {
                slug: 'classes-and-prototypes', title: 'Classes and Prototypes: Jedi Order Hierarchy', exampleTitle: 'Jedi and Padawan',
                objectives: ['Define classes with constructors and methods.', 'Extend a class with super and override methods.', 'Understand prototype inheritance.'],
                concept: 'JavaScript classes are syntax over prototype-based inheritance. Methods live on the prototype, so every instance shares them. A subclass calls super() before using this and can override methods. Static members belong to the class itself, not instances.',
                example: 'class Jedi {\n  constructor(name, midichlorians) {\n    this.name = name;\n    this.midichlorians = midichlorians;\n  }\n  rank() { return "Padawan"; }\n}\nclass Master extends Jedi {\n  rank() { return "Jedi Master"; }\n}\nconst yoda = new Master("Yoda", 17700);\nconsole.log(yoda.name, yoda.rank());',
                output: 'Yoda Jedi Master',
                mistakes: ['Using this before calling super() in a constructor.', 'Recreating the same method inside every instance instead of on the prototype.'],
                practice: 'Add a Sith class that extends Jedi and overrides rank() to return "Sith Lord".',
                quiz: { q: 'Which keyword must run before using this in a subclass constructor?', options: ['super()', 'static', 'extends', 'export'], answer: 'super()' }
            },
            {
                slug: 'modules-and-errors', title: 'Modules, Errors and Boundaries: The Matrix Reloaded', exampleTitle: 'Validate Input with Custom Errors',
                objectives: ['Split code into ES modules.', 'Throw and catch custom error classes.', 'Design clear error boundaries at API and UI edges.'],
                concept: 'ES modules use export and import to keep code reusable and testable. Custom Error subclasses make failures easy to classify, and catch blocks should handle expected failures without hiding bugs. Validate untrusted input at the boundary before it enters core logic.',
                example: 'class ValidationError extends Error {\n  constructor(field) {\n    super("Invalid " + field);\n    this.name = "ValidationError";\n  }\n}\nfunction parseLevel(input) {\n  const level = Number(input);\n  if (!Number.isInteger(level) || level < 1) throw new ValidationError("level");\n  return level;\n}\ntry { parseLevel("abc"); } catch (error) { console.log(error.name, error.message); }',
                output: 'ValidationError Invalid level',
                mistakes: ['Catching errors and doing nothing, which hides failures.', 'Throwing plain strings instead of Error objects.'],
                practice: 'Create an error class for not enough runes and throw it when a balance is below a price.',
                quiz: { q: 'Which statement exports a function from an ES module?', options: ['export function run() {}', 'exports.run = run', 'module.export = run', 'import function run() {}'], answer: 'export function run() {}' }
            }
        ]
    },
    {
        id: 'course-java-intermediate', slug: 'java-intermediate', language: 'java', difficulty: 'intermediate',
        title: 'Java Intermediate: The Seven Kingdoms of Objects',
        description: 'Learn Java collections, interfaces, inheritance and exceptions with practical examples themed around Game of Thrones and Harry Potter.',
        lessons: [
            {
                slug: 'collections', title: 'Collections: The Great Houses of ArrayList and HashMap', exampleTitle: 'House Roster',
                objectives: ['Choose ArrayList, HashSet or HashMap for a task.', 'Iterate collections with for-each.', 'Sort a list with Comparator.'],
                concept: 'Java collections store groups of objects. ArrayList keeps order and allows duplicates, HashSet keeps unique values, and HashMap maps keys to values. Pick the structure from the operations you need instead of defaulting to arrays.',
                example: 'import java.util.*;\n\npublic class Houses {\n  public static void main(String[] args) {\n    HashMap<String, Integer> points = new HashMap<>();\n    points.put("Stark", 40);\n    points.put("Lannister", 55);\n    points.put("Stark", 60);\n    List<String> names = new ArrayList<>(points.keySet());\n    Collections.sort(names);\n    System.out.println(names + " total=" + points.get("Stark"));\n  }\n}',
                output: '[Lannister, Stark] total=60',
                mistakes: ['Using == to compare boxed Integer or String values instead of equals().', 'Modifying a list while iterating over it with a for-each loop.'],
                practice: 'Store house names in a HashSet, add a duplicate, and print the size.',
                quiz: { q: 'Which Java collection stores unique values only?', options: ['HashSet', 'ArrayList', 'LinkedList', 'String'], answer: 'HashSet' }
            },
            {
                slug: 'inheritance', title: 'Inheritance and Interfaces: The Succession Line', exampleTitle: 'Characters with a Common Interface',
                objectives: ['Extend a class with inheritance.', 'Implement an interface contract.', 'Prefer composition when inheritance is not an is-a relation.'],
                concept: 'A class inherits fields and methods from a parent class with extends. An interface declares behavior that classes must implement, which lets unrelated classes share a contract. Program to the interface so callers do not depend on concrete classes.',
                example: 'interface Fighter { String attack(); }\n\nclass Knight implements Fighter {\n  public String attack() { return "Sword strike"; }\n}\n\nclass Archer implements Fighter {\n  public String attack() { return "Arrow volley"; }\n}\n\npublic class Battle {\n  public static void main(String[] args) {\n    Fighter[] army = { new Knight(), new Archer() };\n    for (Fighter f : army) System.out.println(f.attack());\n  }\n}',
                output: 'Sword strike\nArrow volley',
                mistakes: ['Forgetting the @Override annotation and mistyping a method signature.', 'Hiding a superclass field with a new field of the same name.'],
                practice: 'Add a Mage class that implements Fighter and returns "Fireball".',
                quiz: { q: 'Which keyword lets a Java class inherit from another class?', options: ['extends', 'implements', 'inherits', 'super'], answer: 'extends' }
            },
            {
                slug: 'exceptions', title: 'Exceptions: Catch the Golden Snitch Safely', exampleTitle: 'Guard a Risky Operation',
                objectives: ['Distinguish checked and unchecked exceptions.', 'Use try, catch and finally blocks.', 'Create a custom exception class.'],
                concept: 'An exception signals that a method could not complete normally. Checked exceptions must be declared or caught; unchecked exceptions usually show programming errors. Catch only the exceptions you can handle and let others propagate.',
                example: 'class EmptyVaultException extends Exception {\n  EmptyVaultException(String message) { super(message); }\n}\n\npublic class Vault {\n  static int withdraw(int balance, int amount) throws EmptyVaultException {\n    if (amount > balance) throw new EmptyVaultException("Not enough gold");\n    return balance - amount;\n  }\n  public static void main(String[] args) {\n    try { System.out.println(withdraw(10, 20)); }\n    catch (EmptyVaultException e) { System.out.println(e.getMessage()); }\n  }\n}',
                output: 'Not enough gold',
                mistakes: ['Catching Exception broadly and ignoring the error.', 'Using exceptions for normal branching in loops.'],
                practice: 'Write a method that throws an exception when the inventory list is empty.',
                quiz: { q: 'Which block always runs after try and catch?', options: ['finally', 'final', 'else', 'throw'], answer: 'finally' }
            }
        ]
    },
    {
        id: 'course-java-advanced', slug: 'java-advanced', language: 'java', difficulty: 'advanced',
        title: 'Java Advanced: Streams Across the Seven Kingdoms',
        description: 'Use generics, streams, threads and file handling with examples from Star Wars clone armies and Game of Thrones archives.',
        lessons: [
            {
                slug: 'generics-streams', title: 'Generics and Streams: The Clone Army Pipeline', exampleTitle: 'Filter and Transform a List',
                objectives: ['Write a generic method with type parameters.', 'Use stream filter, map and collect.', 'Avoid side effects in stream pipelines.'],
                concept: 'Generics let classes and methods work with many types while keeping compile-time safety. The Stream API processes collections with a pipeline: a source, zero or more intermediate operations and one terminal operation. Streams do not change the source collection.',
                example: 'import java.util.*;\nimport java.util.stream.*;\n\npublic class Clones {\n  static <T> List<T> keep(List<T> items, java.util.function.Predicate<T> test) {\n    return items.stream().filter(test).collect(Collectors.toList());\n  }\n  public static void main(String[] args) {\n    List<Integer> batch = List.of(4, 9, 12, 7);\n    System.out.println(keep(batch, n -> n > 6));\n  }\n}',
                output: '[9, 12, 7]',
                mistakes: ['Reusing one stream after a terminal operation; it throws IllegalStateException.', 'Modifying the source list inside a stream operation.'],
                practice: 'Write a stream that maps a list of names to their lengths and collects the result.',
                quiz: { q: 'Which stream method returns a List from a stream?', options: ['collect(Collectors.toList())', 'filter()', 'forEarch()', 'push()'], answer: 'collect(Collectors.toList())' }
            },
            {
                slug: 'threads', title: 'Threads and Concurrency: Order 66 Race Conditions', exampleTitle: 'Two Workers and a Shared Counter',
                objectives: ['Create tasks with Runnable and Thread.', 'Protect shared state with synchronization.', 'Use ExecutorService to manage threads.'],
                concept: 'Threads run tasks at the same time. Shared mutable state needs protection, or two threads can read and write the same value at once. Use synchronized or atomic classes for small critical sections, and use ExecutorService instead of creating threads by hand in application code.',
                example: 'import java.util.concurrent.atomic.AtomicInteger;\n\npublic class CloneCount {\n  public static void main(String[] args) throws Exception {\n    AtomicInteger count = new AtomicInteger();\n    Runnable task = () -> count.incrementAndGet();\n    Thread a = new Thread(task);\n    Thread b = new Thread(task);\n    a.start(); b.start();\n    a.join(); b.join();\n    System.out.println(count.get());\n  }\n}',
                output: '2',
                mistakes: ['Calling run() instead of start(), which runs on the current thread.', 'Updating a plain int from several threads without synchronization.'],
                practice: 'Create two threads that each add 100 to an AtomicInteger and print the result after join.',
                quiz: { q: 'Which call waits for a thread to finish?', options: ['join()', 'wait()', 'sleep()', 'stop()'], answer: 'join()' }
            },
            {
                slug: 'files', title: 'Files and Serialization: The Citadel Archives', exampleTitle: 'Read and Write a Text File',
                objectives: ['Read a file with Files.readAllLines.', 'Write a file with Files.writeString.', 'Always close resources with try-with-resources.'],
                concept: 'The java.nio.file package provides simple static methods for reading and writing files. Use Path and Files with UTF-8 explicitly. try-with-resources closes readers, writers and streams automatically, even after an exception.',
                example: 'import java.nio.file.*;\nimport java.util.*;\n\npublic class Archive {\n  public static void main(String[] args) throws Exception {\n    Path file = Path.of("archive.txt");\n    Files.writeString(file, "Winter is coming\\nThe North remembers");\n    List<String> lines = Files.readAllLines(file);\n    System.out.println(lines.size() + " lines");\n  }\n}',
                output: '2 lines',
                mistakes: ['Forgetting to close a stream in a long-running server.', 'Ignoring character encoding when reading files from other systems.'],
                practice: 'Write a method that reads a file and returns the number of lines that contain the word "dragon".',
                quiz: { q: 'Which class provides static helpers to read and write files in modern Java?', options: ['java.nio.file.Files', 'java.lang.System', 'java.util.Random', 'java.io.PrintWriter only'], answer: 'java.nio.file.Files' }
            }
        ]
    },
    {
        id: 'course-sql-intermediate', slug: 'sql-intermediate', language: 'sql', difficulty: 'intermediate',
        title: 'SQL Intermediate: The Great Game of Queries',
        description: 'Use subqueries, CASE expressions, conditional aggregation and window functions with examples from Game of Thrones houses.',
        lessons: [
            {
                slug: 'subqueries', title: 'Subqueries and CTEs: The Wall Watchlist', exampleTitle: 'Houses with High Spending',
                objectives: ['Write scalar and IN subqueries.', 'Use WITH to organize a query as a CTE.', 'Read nested queries from the inside out.'],
                concept: 'A subquery is a query inside another query. A common table expression (CTE) with WITH names a temporary result so you can reuse it and keep complex logic readable. W3Schools calls these "SQL Subqueries" and modern engines also support CTEs.',
                example: 'WITH totals AS (\n  SELECT house_id, SUM(gold) AS spent\n  FROM alliances\n  GROUP BY house_id\n)\nSELECT h.name, t.spent\nFROM houses h\nJOIN totals t ON t.house_id = h.id\nWHERE t.spent > (SELECT AVG(spent) FROM totals)\nORDER BY t.spent DESC;',
                output: 'Lannister|900\nStark|300',
                mistakes: ['Returning multiple columns from a scalar subquery used with =.', 'Repeating the same subquery instead of using a CTE.'],
                practice: 'Use a CTE to list students whose score is above the class average.',
                quiz: { q: 'Which keyword starts a common table expression?', options: ['WITH', 'CREATE', 'FROM', 'USING'], answer: 'WITH' }
            },
            {
                slug: 'case-aggregation', title: 'CASE and Conditional Aggregation: House Scoreboard', exampleTitle: 'Count Wins and Losses',
                objectives: ['Use CASE inside SELECT.', 'Combine CASE with SUM to count conditions.', 'Group results by category.'],
                concept: 'CASE returns a value based on conditions, like if/else for SQL. Placing CASE inside SUM or COUNT lets one query produce several counts, which is faster and clearer than scanning the table many times.',
                example: 'SELECT house,\n  SUM(CASE WHEN result = \'win\' THEN 1 ELSE 0 END) AS wins,\n  SUM(CASE WHEN result = \'loss\' THEN 1 ELSE 0 END) AS losses,\n  COUNT(*) AS battles\nFROM battles\nGROUP BY house\nORDER BY wins DESC;',
                output: 'Stark|3|1|4\nLannister|2|2|4',
                mistakes: ['Omitting ELSE 0 and receiving NULL in sums.', 'Forgetting GROUP BY for the non-aggregated column.'],
                practice: 'Count players who scored at least 80 and players who scored below 80 in one query.',
                quiz: { q: 'What does CASE WHEN ... THEN ... ELSE ... END do?', options: ['Returns a value based on conditions', 'Creates a new table', 'Sorts the result', 'Deletes matching rows'], answer: 'Returns a value based on conditions' }
            },
            {
                slug: 'window-functions', title: 'Window Functions: Rankings of the Realm', exampleTitle: 'Rank Students per Course',
                objectives: ['Use ROW_NUMBER and RANK with OVER.', 'Partition data into groups.', 'Compare row-level values with aggregates without collapsing rows.'],
                concept: 'A window function computes a value across a set of rows related to the current row. OVER (PARTITION BY ... ORDER BY ...) defines that window. Unlike GROUP BY, window functions keep every row in the result.',
                example: 'SELECT course, student, score,\n  RANK() OVER (PARTITION BY course ORDER BY score DESC) AS position\nFROM results\nORDER BY course, position;',
                output: 'sql|Ada|95|1\nsql|Sara|88|2\npython|Ali|91|1',
                mistakes: ['Adding GROUP BY when window functions do not need it.', 'Using RANK when ties must get different numbers; use ROW_NUMBER instead.'],
                practice: 'Write a query that numbers students from 1 inside each class ordered by score descending.',
                quiz: { q: 'Which clause defines the window for RANK()?', options: ['OVER (PARTITION BY ... ORDER BY ...)', 'GROUP BY', 'WHERE', 'HAVING'], answer: 'OVER (PARTITION BY ... ORDER BY ...)' }
            }
        ]
    },
    {
        id: 'course-sql-advanced', slug: 'sql-advanced', language: 'sql', difficulty: 'advanced',
        title: 'SQL Advanced: Vaults, Indexes and Triggers',
        description: 'Learn indexes, transactions, isolation, views and triggers with themes from the Iron Bank and the Citadel.',
        lessons: [
            {
                slug: 'indexes', title: 'Indexes and Query Plans: The Weirwood Network', exampleTitle: 'Index a Lookup Column',
                objectives: ['Explain how a B-tree index speeds lookups.', 'Read a basic EXPLAIN QUERY PLAN.', 'Avoid indexing every column blindly.'],
                concept: 'An index stores a sorted copy of one or more columns so the database can find rows without scanning the full table. Indexes speed up SELECT and slow down writes because each write updates the index. Use EXPLAIN to confirm the planner uses the index.',
                example: 'CREATE INDEX idx_submissions_user ON submissions(user_id, created_at);\nEXPLAIN QUERY PLAN\nSELECT * FROM submissions\nWHERE user_id = 7\nORDER BY created_at DESC\nLIMIT 10;',
                output: 'SEARCH submissions USING INDEX idx_submissions_user (user_id=?)',
                mistakes: ['Wrapping an indexed column in a function inside WHERE, which can disable the index.', 'Creating duplicate indexes on the same columns.'],
                practice: 'Create an index on students(email) and explain why a query filtering by email is faster.',
                quiz: { q: 'What is the main cost of adding an index?', options: ['Writes become slower because the index must be updated', 'SELECT queries always return wrong rows', 'The table is locked forever', 'The database file is deleted'], answer: 'Writes become slower because the index must be updated' }
            },
            {
                slug: 'transactions', title: 'Transactions and Locking: The Iron Bank Vault', exampleTitle: 'Transfer Gold Atomically',
                objectives: ['Wrap related writes in BEGIN and COMMIT.', 'Roll back on failure.', 'Understand why atomicity matters for money and inventory.'],
                concept: 'A transaction groups statements into one atomic unit. If any statement fails, ROLLBACK restores the previous state, so other sessions never see half-finished work. Use transactions around money transfers, order creation and inventory updates.',
                example: 'BEGIN TRANSACTION;\nUPDATE accounts SET balance = balance - 100 WHERE id = 1;\nUPDATE accounts SET balance = balance + 100 WHERE id = 2;\nCOMMIT;',
                output: 'Account 1 lost 100 and account 2 gained 100 together.',
                mistakes: ['Forgetting COMMIT so changes stay uncommitted.', 'Leaving a transaction open while waiting for user input, which blocks other writers.'],
                practice: 'Write a transaction that moves 5 runes from one inventory row to another and rolls back if the balance goes below zero.',
                quiz: { q: 'Which statement undoes changes in an open transaction?', options: ['ROLLBACK', 'COMMIT', 'SAVEPOINT', 'DELETE'], answer: 'ROLLBACK' }
            },
            {
                slug: 'views-triggers', title: 'Views and Triggers: The Citadel Library', exampleTitle: 'A View and an Audit Trigger',
                objectives: ['Create a view to reuse a query.', 'Create a trigger that keeps an audit log.', 'Use views for read models, not for hiding access checks.'],
                concept: 'A view is a saved SELECT treated like a read-only table. A trigger runs SQL automatically after INSERT, UPDATE or DELETE, which is useful for audit logs and derived counters. Views do not enforce security; access control still belongs in application permissions.',
                example: 'CREATE VIEW top_students AS\nSELECT name, score FROM students WHERE score >= 90;\n\nCREATE TABLE score_audit (student_id INTEGER, old_score INTEGER, new_score INTEGER);\nCREATE TRIGGER trg_score_update AFTER UPDATE OF score ON students\nBEGIN\n  INSERT INTO score_audit VALUES (NEW.id, OLD.score, NEW.score);\nEND;',
                output: 'View and trigger created. Score changes are logged.',
                mistakes: ['Assuming a view can receive parameters like a function.', 'Writing heavy logic in triggers that is hard to trace during debugging.'],
                practice: 'Create a view that lists only active courses and explain when the view reflects updated rows.',
                quiz: { q: 'When does an AFTER UPDATE trigger run?', options: ['After the row update completes', 'Before the table is created', 'Only during SELECT', 'Only when a transaction rolls back'], answer: 'After the row update completes' }
            }
        ]
    }
];

function seedExtraCurriculum(db) {
    return db.transaction(() => {
        let addedCourses = 0, addedLessons = 0, addedExercises = 0;
        const findCourse = db.prepare('SELECT id, slug FROM courses WHERE id = ? OR slug = ?');
        const insertCourse = db.prepare('INSERT OR IGNORE INTO courses (id, title, slug, description, language, difficulty, is_published) VALUES (?, ?, ?, ?, ?, ?, 1)');
        const insertLesson = db.prepare('INSERT OR IGNORE INTO lessons (id, course_id, title, content, position) VALUES (?, ?, ?, ?, ?)');
        const findExercise = db.prepare('SELECT 1 FROM exercises WHERE id = ? OR (course_id = ? AND lower(trim(title)) = lower(trim(?)))');
        const insertExercise = db.prepare('INSERT INTO exercises (id, course_id, lesson_id, title, description, language, xp_reward, is_published, activity_type) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)');
        const insertQuestion = db.prepare('INSERT INTO exercise_questions (exercise_id, options_json, answer_json) VALUES (?, ?, ?)');
        for (const course of courses) {
            const existing = findCourse.all(course.id, course.slug);
            if (existing.some(row => row.id !== course.id || row.slug !== course.slug)) continue;
            if (!existing.length) {
                insertCourse.run(course.id, course.title, course.slug, course.description, course.language, course.difficulty);
                addedCourses++;
            }
            course.lessons.forEach((lesson, index) => {
                const lessonId = `learnio-${course.language}-${course.difficulty}-lesson-${lesson.slug}`;
                const result = insertLesson.run(lessonId, course.id, lesson.title, guide(lesson, course.language), index + 1);
                if (result.changes) addedLessons++;
                const exerciseId = `learnio-${course.language}-${course.difficulty}-exercise-${lesson.slug}`;
                if (!findExercise.get(exerciseId, course.id, lesson.quiz.q)) {
                    insertExercise.run(exerciseId, course.id, lessonId, lesson.quiz.q, 'Choose the correct answer.', course.language, 40, 'choice');
                    insertQuestion.run(exerciseId, JSON.stringify(lesson.quiz.options), JSON.stringify(lesson.quiz.answer));
                    addedExercises++;
                }
            });
        }
        return { addedCourses, addedLessons, addedExercises };
    })();
}

module.exports = { seedExtraCurriculum };
