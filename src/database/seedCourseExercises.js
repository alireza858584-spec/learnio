// Original Learnio Python exercises. Restore missing built-in content without changing existing rows.
const courseId='course-python-fundamentals';
const activities = [
  {
    "id": "exercise-python-conditionals",
    "lesson_id": "lesson-python-conditionals",
    "title": "Number Checker",
    "description": "Complete check_number(number). Return positive if the number is greater than zero, negative if it is less than zero, or zero if it equals zero.",
    "language": "python",
    "function_name": "check_number",
    "starter_code": "def check_number(number):\n    # Check whether the number is positive, negative, or zero\n    pass",
    "xp_reward": 40,
    "time_limit_ms": 3000,
    "memory_limit_mb": 128,
    "cases": [
      {
        "id": "exercise-python-conditionals-test-1",
        "input_json": "[5]",
        "expected_json": "\"positive\"",
        "is_hidden": 0,
        "position": 1
      },
      {
        "id": "exercise-python-conditionals-test-2",
        "input_json": "[-3]",
        "expected_json": "\"negative\"",
        "is_hidden": 0,
        "position": 2
      },
      {
        "id": "exercise-python-conditionals-test-3",
        "input_json": "[0]",
        "expected_json": "\"zero\"",
        "is_hidden": 0,
        "position": 3
      },
      {
        "id": "exercise-python-conditionals-test-4",
        "input_json": "[100]",
        "expected_json": "\"positive\"",
        "is_hidden": 1,
        "position": 4
      },
      {
        "id": "exercise-python-conditionals-test-5",
        "input_json": "[-100]",
        "expected_json": "\"negative\"",
        "is_hidden": 1,
        "position": 5
      }
    ]
  },
  {
    "id": "exercise-python-greeting",
    "lesson_id": "lesson-python-introduction",
    "title": "Greeting Program",
    "description": "Complete the greet function. It receives a name and returns a greeting in the format: Hello, Alex!",
    "language": "python",
    "function_name": "greet",
    "starter_code": "def greet(name):\n    # Return a greeting for the given name\n    pass",
    "xp_reward": 30,
    "time_limit_ms": 3000,
    "memory_limit_mb": 128,
    "cases": [
      {
        "id": "exercise-python-greeting-test-1",
        "input_json": "[\"Alex\"]",
        "expected_json": "\"Hello, Alex!\"",
        "is_hidden": 0,
        "position": 1
      },
      {
        "id": "exercise-python-greeting-test-2",
        "input_json": "[\"Learnio\"]",
        "expected_json": "\"Hello, Learnio!\"",
        "is_hidden": 0,
        "position": 2
      },
      {
        "id": "exercise-python-greeting-test-3",
        "input_json": "[\"Python\"]",
        "expected_json": "\"Hello, Python!\"",
        "is_hidden": 1,
        "position": 3
      },
      {
        "id": "exercise-python-greeting-test-4",
        "input_json": "[\"Student\"]",
        "expected_json": "\"Hello, Student!\"",
        "is_hidden": 1,
        "position": 4
      }
    ]
  },
  {
    "id": "exercise-python-loops",
    "lesson_id": "lesson-python-loops",
    "title": "Even Numbers",
    "description": "Complete get_even_numbers(). Use a loop to generate and return a list of all even numbers between 1 and 20, including 20.",
    "language": "python",
    "function_name": "get_even_numbers",
    "starter_code": "def get_even_numbers():\n    # Use a loop to collect even numbers from 1 to 20\n    pass",
    "xp_reward": 45,
    "time_limit_ms": 3000,
    "memory_limit_mb": 128,
    "cases": [
      {
        "id": "exercise-python-loops-test-1",
        "input_json": "[]",
        "expected_json": "[2,4,6,8,10,12,14,16,18,20]",
        "is_hidden": 0,
        "position": 1
      },
      {
        "id": "exercise-python-loops-test-2",
        "input_json": "[]",
        "expected_json": "[2,4,6,8,10,12,14,16,18,20]",
        "is_hidden": 1,
        "position": 2
      }
    ]
  },
  {
    "id": "exercise-python-operators",
    "lesson_id": "lesson-python-operators",
    "title": "Basic Calculations",
    "description": "Complete calculate_operations(a, b). Return a list containing the sum, difference (a minus b), product, and remainder (a modulo b), in that exact order. The second number will never be zero.",
    "language": "python",
    "function_name": "calculate_operations",
    "starter_code": "def calculate_operations(a, b):\n    # Return [sum, difference, product, remainder]\n    pass",
    "xp_reward": 40,
    "time_limit_ms": 3000,
    "memory_limit_mb": 128,
    "cases": [
      {
        "id": "exercise-python-operators-test-1",
        "input_json": "[10,3]",
        "expected_json": "[13,7,30,1]",
        "is_hidden": 0,
        "position": 1
      },
      {
        "id": "exercise-python-operators-test-2",
        "input_json": "[8,2]",
        "expected_json": "[10,6,16,0]",
        "is_hidden": 0,
        "position": 2
      },
      {
        "id": "exercise-python-operators-test-3",
        "input_json": "[-5,2]",
        "expected_json": "[-3,-7,-10,1]",
        "is_hidden": 1,
        "position": 3
      },
      {
        "id": "exercise-python-operators-test-4",
        "input_json": "[20,6]",
        "expected_json": "[26,14,120,2]",
        "is_hidden": 1,
        "position": 4
      }
    ]
  },
  {
    "id": "exercise-python-variables",
    "lesson_id": "lesson-python-variables",
    "title": "Personal Profile",
    "description": "Complete describe_person(name, age). It receives a string name and an integer age, then returns a sentence in this format: Alex is 20 years old.",
    "language": "python",
    "function_name": "describe_person",
    "starter_code": "def describe_person(name, age):\n    # Return a sentence containing the name and age\n    pass",
    "xp_reward": 35,
    "time_limit_ms": 3000,
    "memory_limit_mb": 128,
    "cases": [
      {
        "id": "exercise-python-variables-test-1",
        "input_json": "[\"Alex\",20]",
        "expected_json": "\"Alex is 20 years old.\"",
        "is_hidden": 0,
        "position": 1
      },
      {
        "id": "exercise-python-variables-test-2",
        "input_json": "[\"Sara\",25]",
        "expected_json": "\"Sara is 25 years old.\"",
        "is_hidden": 0,
        "position": 2
      },
      {
        "id": "exercise-python-variables-test-3",
        "input_json": "[\"John\",18]",
        "expected_json": "\"John is 18 years old.\"",
        "is_hidden": 1,
        "position": 3
      },
      {
        "id": "exercise-python-variables-test-4",
        "input_json": "[\"Mina\",30]",
        "expected_json": "\"Mina is 30 years old.\"",
        "is_hidden": 1,
        "position": 4
      }
    ]
  }
];
function seedCourseExercises(db) {
    const findLesson=db.prepare('SELECT id FROM lessons WHERE course_id=? AND id IN (?,?) ORDER BY CASE WHEN id=? THEN 0 ELSE 1 END LIMIT 1');
    const findExercise=db.prepare('SELECT id FROM exercises WHERE id=?');
    const findTitle=db.prepare('SELECT id FROM exercises WHERE course_id=? AND lower(trim(title))=lower(trim(?))');
    const insert=db.prepare(`INSERT INTO exercises(id,course_id,lesson_id,title,description,language,function_name,starter_code,xp_reward,time_limit_ms,memory_limit_mb,is_published,activity_type) VALUES (?,?,?,?,?,?,?,?,?,?,?,1,'code')`);
    const insertCase=db.prepare('INSERT INTO exercise_test_cases(id,exercise_id,input_json,expected_json,is_hidden,position) VALUES (?,?,?,?,?,?)');
    return db.transaction(()=>{
        let added=0;
        for(const e of activities){
            // Do not overwrite existing content, reassign custom lessons, or duplicate a custom activity.
            if(findExercise.get(e.id)||findTitle.get(courseId,e.title))continue;
            const fallback=e.lesson_id.replace('lesson-python-','seed-lesson-');
            const lesson=findLesson.get(courseId,e.lesson_id,fallback,e.lesson_id);
            if(!lesson)continue;
            insert.run(e.id,courseId,lesson.id,e.title,e.description,e.language,e.function_name,e.starter_code,e.xp_reward,e.time_limit_ms,e.memory_limit_mb);
            for(const t of e.cases)insertCase.run(t.id,e.id,t.input_json,t.expected_json,t.is_hidden,t.position);
            added++;
        }
        return added;
    })();
}
module.exports={seedCourseExercises};
