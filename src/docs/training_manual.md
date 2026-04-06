# Aura Training Manual

**Author: Arun Asok**

This manual is a structured walkthrough for developers getting started with Aura. Each lesson builds on the previous one, progressing from basic variable declarations to advanced patterns like routines, error handling, and table operations.

---

## Table of Contents

1. [Lesson 1: Hello World — Logging and Variables](#lesson-1-hello-world)
2. [Lesson 2: Working with Numbers](#lesson-2-working-with-numbers)
3. [Lesson 3: Lists and Aggregations](#lesson-3-lists-and-aggregations)
4. [Lesson 4: Records and Field Access](#lesson-4-records-and-field-access)
5. [Lesson 5: Conditionals](#lesson-5-conditionals)
6. [Lesson 6: Tables and Implicit Looping](#lesson-6-tables-and-implicit-looping)
7. [Lesson 7: Routines and Modules](#lesson-7-routines-and-modules)
8. [Lesson 8: Loops (While, Repeat, For Each)](#lesson-8-loops)
9. [Lesson 9: Functions and Pattern Matching](#lesson-9-functions-and-pattern-matching)
10. [Lesson 10: Error Handling and Try/Catch](#lesson-10-error-handling)
11. [Lesson 11: Database and JSON Operations](#lesson-11-database-and-json)
12. [Lesson 12: Flow Control (Return, Break, Continue, Raise)](#lesson-12-flow-control)
13. [Lesson 13: Understanding Poison Diagnostics](#lesson-13-understanding-poison-diagnostics)

---

## Lesson 1: Hello World

Every Aura program is a sequence of controlled English statements, one per line.

### Your first script

Create a file called `hello.aura`:

```
# hello.aura
Log "Hello from Aura!" to system.
Create a variable called "greeting" with "Welcome to Aura".
Show me greeting.
```

Run it:

```bash
python aura.py run hello.aura
```

**Tip:** You can also experiment line-by-line in the REPL (`python aura.py repl`). The REPL features tab-completion and persistent history — see the [CLI Reference](cli_reference.md) for details.

**What happens:**
1. `Log` writes the message to both stdout and the `.aura_logs` file with a timestamp.
2. `Create a variable` declares `greeting` as a `LABEL` type with the value `"Welcome to Aura"`.
3. `Show me greeting` prints: `📋 greeting = 'Welcome to Aura'  [LABEL]`

### Key takeaway

Lines starting with `#` are comments. Every other line is an instruction processed through the full 5-stage compiler pipeline.

---

## Lesson 2: Working with Numbers

### Declaring numeric variables

```
Assign 1000 to budget.
Assign 0.08 to tax_rate.
```

The compiler infers `budget` as `NUMBER` from the numeric value, and `tax_rate` as `NUMBER` from the name pattern (`rate`).

### Arithmetic

```
Assign 1000 to budget.
Add 500 to budget.
Subtract 200 from budget.
Multiply budget by 1.1.
Show me budget.
```

Each arithmetic operation stores the result back into the target variable. After this script, `budget` equals `(1000 + 500 - 200) * 1.1 = 1430.0`.

### Precision

All arithmetic is rounded to 10 decimal places. You won't see floating-point artifacts like `1430.0000000000002`.

---

## Lesson 3: Lists and Aggregations

### Creating lists

```
Create a list called "scores" with 85, 92, 78, 95, 88.
```

This creates an `ITEM_LIST` variable: `[85.0, 92.0, 78.0, 95.0, 88.0]`.

### Aggregations

```
Sum all scores.
Calculate the average of scores into mean_score.
Count the number of items in scores.
Show me mean_score.
```

- `Sum all scores` computes `438.0` and stores it.
- `Calculate the average` computes `87.6` and stores it in `mean_score`.
- `Count` returns `5`.

### Sorting

```
Sort scores by value descending.
Show me scores.
```

Output: `📋 scores = [95.0, 92.0, 88.0, 85.0, 78.0]  [ITEM_LIST]`

### Filtering

```
Filter scores where value is greater than 85.
```

Returns `[92.0, 95.0, 88.0]`.

---

## Lesson 4: Records and Field Access

### Creating a record with fields

```
Create a record called "employee" with name as "Alice", department as "Engineering", salary as 85000.
```

This creates a `RECORD`: `{"name": "Alice", "department": "Engineering", "salary": 85000.0}`.

### Accessing fields

```
Show me employee.name.
Show me employee.salary.
```

Output:
```
📋 employee.name = 'Alice'
📋 employee.salary = 85000.0
```

### Modifying record fields

```
Assign "employee.salary" to 90000.
```

Or use arithmetic on the field directly:

```
Multiply employee.salary by 1.1.
```

---

## Lesson 5: Conditionals

### Single-line conditional

```
Assign 75 to score.
If score is greater than 70, display "Passing grade!".
```

### If/Else

```
Assign 45 to score.
If score is greater than 50, then show me score, otherwise log "Below threshold" to system.
```

### Multi-line block

```
Assign 95 to score.

If score is greater than 90
    Update grade to "A"
    Log "Top performer" to system
    Show me grade
finish
```

The `finish` keyword closes the block. Each indented line is a separate statement.

### Comparison operators

Use English phrases: `greater than`, `less than`, `equal to`, `greater than or equal to`, `less than or equal to`, `not equal to`.

---

## Lesson 6: Tables and Implicit Looping

### Setting up a table

Tables are lists of records. The simplest way to create one is via database queries or programmatic construction:

```
Create a table called "employees".
```

Then populate it (typically from a database query or import). For this lesson, assume `employees` contains:

```
[
  {"name": "Alice", "score": 45, "status": "pending"},
  {"name": "Bob",   "score": 80, "status": "active"},
  {"name": "Charlie", "score": 30, "status": "pending"}
]
```

### Map over table fields

```
Multiply employees.score of every employee in employees by 2.
```

After this operation, scores become `[90, 160, 60]`.

### Conditional iteration over tables

```
If employees.score is greater than 100, update employees.status to "promoted".
```

This checks each record individually. Bob's score (160) exceeds 100, so his status becomes `"promoted"`. Alice and Charlie remain `"pending"`.

### Displaying results

```
Show me employees.
```

Output:
```
📋 employees = [{'name': 'Alice', 'score': 90, 'status': 'pending'}, {'name': 'Bob', 'score': 160, 'status': 'promoted'}, {'name': 'Charlie', 'score': 60, 'status': 'pending'}]  [TABLE]
```

---

## Lesson 7: Routines and Modules

### Defining a routine

```
Define routine "ApplyTax" for amount as
    Multiply amount by 1.08
    Assign amount to taxed_amount
```

The `for amount` clause creates a local parameter. Everything inside the routine runs in an isolated scope.

### Invoking a routine

```
Assign 500 to base_price.
Invoke "ApplyTax" on base_price into final_price.
Show me final_price.
```

The value of `base_price` is passed as `amount`. The routine multiplies it by 1.08. The last value computed (stored in `taxed_amount`) is captured into `final_price` in the caller's scope.

### Importing external modules

Create a file `math_helpers.aura`:

```
# math_helpers.aura
Define routine "Double" for x as
    Multiply x by 2
    Assign x to doubled
```

Then use it:

```
Import "math_helpers.aura"
Assign 50 to value.
Invoke "Double" on value into result.
Show me result.
```

---

## Lesson 8: Loops

Aura provides three loop constructs for different iteration patterns.

### While loop

```
Assign 5 to counter.
While counter is greater than 0
    Log counter to system.
    Subtract 1 from counter.
finish
Show me counter.
```

**What happens:** The body repeats as long as `counter > 0`. After the loop, `counter` is `0`. A safety cap of 10,000 iterations prevents infinite loops.

### Repeat loop

```
Assign 0 to total.
Repeat 5 times
    Add 10 to total
finish
Show me total.
```

**What happens:** The body runs exactly 5 times. After the loop, `total` is `50`.

### For each loop

```
Create a list called "names" with "Alice", "Bob", "Charlie".
For each name in names
    Log name to system
finish
```

**What happens:** The loop variable `name` is bound to each element in turn. Inside the block, you can use `name` like any other variable.

---

## Lesson 9: Functions and Pattern Matching

### Defining and calling functions

Functions accept multiple parameters and can explicitly return values:

```
Define function greetUser taking name, greeting
    Log greeting to system
    Log name to system
    Return name
finish

Call greetUser with "Alice" and "Hello" into result.
Show me result.
```

Functions differ from Routines (Lesson 7) in that they support multiple parameters and explicit `Return` statements.

### Pattern matching with Match

The `Match` construct is Aura's equivalent of a switch/case:

```
Assign "active" to status.
Match status
    when "active" then Log "System is running" to system
    when "pending" then Log "Waiting for approval" to system
    otherwise Log "Unknown status" to system
finish
```

Only the first matching `when` clause executes. The `otherwise` is the default branch.

---

## Lesson 10: Error Handling

### The Attempt construct

Wrap risky operations in an `Attempt` block:

```
Attempt to connect to database "nonexistent.db".
On failure, Assign "Database unavailable — using defaults" to status.
Show me status.
```

If the database connection fails, the fallback assigns a default status message instead of crashing the program.

### Try/Catch/Finally blocks

For more complex error handling, use the block form:

```
Try
    Connect to database "app.db"
    Query "SELECT * FROM users" from database into users
    Show me users
Catch as error
    Log "Database operation failed" to system
    Assign "offline" to db_status
Finally
    Log "Cleanup complete" to system
finish
```

- **Try** runs the risky operations.
- **Catch** receives the error and runs fallback logic.
- **Finally** always runs, regardless of success or failure.

### When to use error handling

- Database connections that might fail.
- File reads where the file might not exist.
- Any operation with external dependencies.

---

## Lesson 11: Database and JSON

### SQLite workflow

```
Connect to database "company.db".
Query "SELECT name, salary FROM employees WHERE department='Engineering'" from database into eng_team.
Show me eng_team.
```

The query results are stored as a `TABLE` (list of dicts). Each dict has keys matching the column names.

### JSON operations

```
Extract "name" from eng_team into engineer_names.
Serialize eng_team to json into json_export.
Show me engineer_names.
Show me json_export.
```

`Extract` pulls a single key from each dict in the table (implicit mapping). `Serialize` converts the table into a formatted JSON string.

---

## Lesson 12: Flow Control

### Return

Inside a function or routine, `Return` exits early and provides the result:

```
Define function findFirst taking items
    For each item in items
        If item is greater than 90
            Return item
        finish
    finish
    Return 0
finish
```

### Break

Exits the innermost loop immediately:

```
Assign 0 to counter.
While counter is less than 100
    Add 1 to counter
    If counter is equal to 10
        Break
    finish
finish
Show me counter.
```

After `Break`, `counter` is `10`.

### Continue

Skips to the next iteration:

```
Create a list called "scores" with 50, 90, 30, 85, 20.
For each score in scores
    If score is less than 50
        Continue
    finish
    Log score to system
finish
```

Only scores ≥ 50 are logged.

### Raise

Raises an error explicitly:

```
Assign -5 to quantity.
If quantity is less than 0
    Raise error "Quantity cannot be negative"
finish
```

If inside a `Try` block, the `Catch` clause receives the error. Otherwise, the node is poisoned.

---

## Lesson 13: Understanding Poison Diagnostics

Aura prevents harmful operations by "poisoning" invalid nodes during compilation.

### Type mismatch

```
Create a variable called "title" with "Project Alpha".
Multiply title by 5.
```

Output:
```
✗ Failure: ☠ POISONED NODE: Cannot multiply 'title' — it is a LABEL, not a NUMBER.
Arithmetic requires numeric operands.
```

### Ambiguity

If the compiler can't decide between two intents:

```
✗ Failure: ☠ POISONED NODE: Your instruction could mean either 'Filter' (confidence 40%)
or 'Compare' (confidence 38%). Which did you intend?
```

**Fix:** Rephrase the instruction to be more specific. Use explicit keywords like `filter`, `compare`, `show`, etc.

### Logical contradiction (with Z3)

```
Assign 5 to x.
If x is greater than 10, show me x.
```

With Z3 installed, the compiler detects that `x = 5` and `x > 10` cannot both be true. The conditional node is flagged as a contradiction.

### How to debug poisoned nodes

1. **Read the poison message** — it tells you exactly what went wrong.
2. **Inspect variable types** — use `:type <var>` in the REPL to see the Human Type and current value.
3. **Inspect the pipeline** — use `:ir <statement>` in the REPL to see how the compiler normalises, scores, and emits your statement without executing it.
4. **View all state** — use `:state` in the REPL to dump all variables and routines currently in scope.
5. **Rephrase ambiguous instructions** — use more specific keywords like `filter`, `compare`, `show`, etc.
6. **Ensure numeric operations** target numeric variables.

See the [CLI Reference](cli_reference.md) for all available REPL meta-commands.

---

## Next Steps

You've completed the Training Manual! Continue with:

- [User Guide](user_guide.md) — comprehensive reference for all language features.
- [CLI Reference](cli_reference.md) — full CLI and REPL meta-command documentation.
- [Standard Library](standard_library.md) — built-in modules for collections, IO, HTTP, databases, and more.
- [Best Practices](best_practices.md) — patterns for clean, maintainable Aura programs.
- [Contributing](contributing.md) — how to add new intents and extend the language.

---

*Created by **Arun Asok***
