# Aura User Guide

**Author: Arun Asok**

This is the primary reference for writing programs in Aura, an Intent-Oriented Programming Language (IOPL). Aura replaces traditional syntax with controlled English statements. You describe what you want, and the compiler handles normalisation, intent scoring, type checking, and execution.

---

## Table of Contents

1. [Running Aura](#1-running-aura)
2. [Human Types](#2-human-types)
3. [Variables and Assignment](#3-variables-and-assignment)
4. [Lists](#4-lists)
5. [Records](#5-records)
6. [Tables](#6-tables)
7. [Arithmetic](#7-arithmetic)
8. [Aggregations (Sum, Average, Count)](#8-aggregations)
9. [Sorting and Filtering](#9-sorting-and-filtering)
10. [Conditionals (If/Else)](#10-conditionals)
11. [Show and Display](#11-show-and-display)
12. [Delete](#12-delete)
13. [Logging](#13-logging)
14. [Implicit Looping (Map)](#14-implicit-looping)
15. [Routines (Macros)](#15-routines)
16. [Importing Modules](#16-importing-modules)
17. [Error Handling (Attempt/Catch/Try)](#17-error-handling)
18. [While Loops](#18-while-loops)
19. [Repeat Loops](#19-repeat-loops)
20. [For Each Loops](#20-for-each-loops)
21. [Match (Pattern Matching)](#21-match-pattern-matching)
22. [Functions](#22-functions)
23. [Flow Control (Return, Break, Continue)](#23-flow-control)
24. [Raise (Explicit Errors)](#24-raise)
25. [Time Operations](#25-time-operations)
26. [Database Access (SQLite)](#26-database-access)
27. [JSON Operations](#27-json-operations)
28. [HTTP Requests](#28-http-requests)
29. [File I/O](#29-file-io)
30. [Async Operations](#30-async-operations)
31. [Comments](#31-comments)
32. [Value Resolution](#32-value-resolution)
33. [The Poison System](#33-the-poison-system)

---

## 1. Running Aura

Aura programs are plain text files with the `.aura` extension. Each line is a single instruction written in controlled English.

### Running a script

```bash
python aura.py run my_program.aura
```

### Interactive REPL

```bash
python aura.py repl
```

The REPL preserves state between statements and features **readline integration** with tab-completion for keywords, meta-commands, and declared variables. Command history is saved to `~/.aura_history` across sessions. Type `exit` or `quit` to leave.

Use meta-commands for development workflows:
- `:type <var>` — inspect a variable's Human Type and value.
- `:ir <stmt>` — inspect the full compilation pipeline without execution.
- `:time <stmt>` — execute with sub-millisecond precision timing.
- `:state` — dump all variables and routines in scope.
- `:clear` — reset all compiler state.
- `:history` — show last 20 commands.
- `:help` — show all available meta-commands.

See the **[CLI Reference](cli_reference.md)** for complete details.

### Creating a new project

```bash
python aura.py new my_project
```

This generates a project directory with `aura.toml`, `src/main.aura`, and a `tests/` folder with an example test.

---

## 2. Human Types

Every variable in Aura is tagged with a **Human Type** — a semantic category inferred from context and naming conventions. The compiler uses these types to catch errors before execution.

| Type | What It Represents | Examples |
|------|-------------------|----------|
| `NUMBER` | Integers and floats | `42`, `3.14`, `1500.50` |
| `LABEL` | Text strings | `"Alice"`, `"active"`, `"hello world"` |
| `FLAG` | Boolean values | `True`, `False` |
| `MOMENT` | Points in time | `datetime` objects, `"2026-12-31"` |
| `DURATION` | Time spans | `"3 days"`, `"two weeks"` |
| `ITEM_LIST` | Ordered collections | `[10, 20, 30]`, `[72, 75, 78]` |
| `RECORD` | Key-value dictionaries | `{"name": "Alice", "score": 85}` |
| `TABLE` | Lists of records | `[{"name": "Alice"}, {"name": "Bob"}]` |
| `UNKNOWN` | Not yet resolved | Internal initial state |

### How types are inferred

The compiler infers types from variable names and assigned values:

- Names containing `price`, `cost`, `total`, `count`, `amount`, `rate`, `score`, `salary`, `budget`, `balance`, `quantity`, `age`, `height`, `weight`, `tax`, `discount` → `NUMBER`
- Names containing `name`, `label`, `title`, `status`, `description`, `message`, `owner`, `user` → `LABEL`
- Names containing `is_`, `has_`, `can_`, `should_`, `active`, `enabled`, `valid`, `ready`, `done`, `complete` → `FLAG`
- Names containing `date`, `time`, `deadline`, `created`, `updated`, `start`, `end`, `moment` → `MOMENT`
- Names containing `list`, `items`, `array`, `values`, `data`, `collection`, `temperatures`, `prices`, `scores`, `grades`, `expenses` → `ITEM_LIST`
- Names containing `users`, `records`, `entries`, `rows`, `results`, `employees`, `products`, `orders`, `transactions` → `TABLE`

If the name doesn't match any pattern, the compiler infers from the assigned value directly.

---

## 3. Variables and Assignment

### Creating a variable with an explicit value

```
Create a variable called "budget" with 1000.
Create a variable called "username" with "Alice".
Create a variable called "is_active" with True.
```

### Assigning a value

```
Assign 500 to initial_cost.
Assign "pending" to status.
Set tax_rate to 0.08.
```

### Updating an existing variable

```
Update budget to 2000.
```

The `Update` intent performs an in-place mutation with a `set` operation. The variable must already exist.

---

## 4. Lists

Lists are ordered collections of values, stored as the `ITEM_LIST` type.

### Creating a list

```
Create a list called "prices" with 10, 20, 30, 40, 50.
Create a list called "temperatures" with 72, 75, 78.
```

### Appending to a list

```
Append 60 to prices.
```

### Operations on lists

Lists support aggregations (sum, average, count), sorting, filtering, and implicit map operations. See sections 8, 9, and 14 for details.

---

## 5. Records

Records are key-value dictionaries, stored as the `RECORD` type. Fields are accessed using dot notation.

### Creating a record

```
Create a record called "user" with name as "Alice", age as 30, active as True.
Create record product.
```

The second form creates an empty record. You can then set fields individually:

```
Assign "user.name" to "Alice".
Assign "user.balance" to 1500.50.
```

### Accessing fields

Fields are accessed with dot notation in any expression:

```
Show me user.name.
Add 100 to user.balance.
```

The expression evaluator splits on `.`, looks up the parent variable, and retrieves the nested key from the dictionary.

---

## 6. Tables

Tables are lists of records — analogous to rows in a relational database. Type: `TABLE`.

### Creating a table

```
Create a table called "employees".
```

Tables are typically populated from database queries, JSON imports, or constructed programmatically. They support field-level map operations:

```
Multiply employees.salary of every employee in employees by 1.1.
```

### Iterative conditionals over tables

```
If employees.score is greater than 100, update employees.status to "promoted".
```

This iterates over every record in the table, checking the guard condition against each row's field value, and applying the update where the condition is true.

---

## 7. Arithmetic

Arithmetic operations work on `NUMBER` variables. The result is stored back into the left (target) variable.

```
Add 500 to budget.
Subtract 20 from budget.
Multiply budget by 2.
Divide budget by 4.
```

### Two-operand arithmetic

```
Add 10 to 25.
```

When neither operand is an existing variable, the result is computed but not stored.

### Chained arithmetic

Because each operation stores the result back into the target variable, you can chain:

```
Assign 100 to price.
Multiply price by 0.15.
Add price to total.
```

### Precision

All arithmetic results are rounded to 10 decimal places to eliminate IEEE 754 floating-point artifacts (e.g., `1500.0000000000002` becomes `1500.0`).

---

## 8. Aggregations

### Sum

```
Sum all prices.
Calculate the sum of prices into total.
```

### Average

```
Calculate the average of temperatures into baseline.
```

### Count

```
Count the number of items in prices.
How many items are in prices?
```

Aggregations operate on `ITEM_LIST` variables. The result is stored as a `NUMBER`.

---

## 9. Sorting and Filtering

### Sorting

```
Sort prices by value ascending.
Sort prices by value descending.
```

The sort mutates the list in-place and returns the sorted result.

### Filtering

```
Filter prices where value is greater than 25.
```

The filter creates a new subset of the list based on a numeric threshold condition. Supported conditions: `greater than`, `more than`, `above`, `over`, `less than`, `fewer than`, `below`, `under`.

---

## 10. Conditionals

### Single-line If

```
If budget is greater than 1000, display "Over budget!".
If score is less than 50, update status to "failing".
```

### If/Else

```
If balance is greater than 0, then show me balance, otherwise log "Account empty" to system.
```

### Multi-line If block

```
If score is greater than 90
    Update grade to "A"
    Log "Excellent performance" to system
finish
```

Multi-line blocks are delimited by the condition line at the top and `finish` at the bottom. Each indented line between is a separate statement. The compiler joins them with `;` separators internally.

### Supported comparison operators

| English phrase | Operator |
|---------------|----------|
| `greater than` | `>` |
| `less than` | `<` |
| `greater than or equal to` | `>=` |
| `less than or equal to` | `<=` |
| `equal to`, `equals`, `is` | `==` |
| `not equal to`, `is not` | `!=` |

### Z3 logic verification

When the Z3 solver is installed (`pip install z3-solver`), the compiler pre-validates conditional guards for logical contradictions. If a condition like `x > 100 AND x < 50` is detected, the node is poisoned before execution.

---

## 11. Show and Display

The `Show` intent prints a variable's value, type, and name to standard output.

```
Show me budget.
Display prices.
Show me user.name.
```

### Output format

```
📋 budget = 1000  [NUMBER]
📋 prices = [10, 20, 30, 40, 50]  [ITEM_LIST]
📋 user = {'name': 'Alice', 'score': 85}  [RECORD]
```

For `MOMENT` types, the value is formatted as an ISO timestamp:

```
📋 deadline = 2026-12-31T00:00:00  [MOMENT]
```

---

## 12. Delete

The `Delete` intent removes a variable from the execution state.

```
Delete budget.
Remove old_data.
```

After deletion, any reference to the variable will fail with "Variable not found."

---

## 13. Logging

The `Log` intent writes messages to both `stdout` and the `.aura_logs` file on disk.

```
Log "Application started" to system.
Log budget to system.
```

Each log entry is timestamped:

```
[2026-04-02T15:30:00.123456] AURA_LOG: Application started
```

If the argument is a variable name, the variable's value is resolved and logged. If it's a quoted string, the literal text is logged.

---

## 14. Implicit Looping

Aura detects iteration phrases (`every`, `each`, `all`, `of every`) and automatically constructs `Map` IR nodes. You never write explicit `for` loops.

### Map over a list

```
Multiply prices by 2.
```

When `prices` is an `ITEM_LIST`, this multiplies every element by 2.

### Map over table fields

```
Multiply users.score of every user in users by 2.
```

This iterates over every record in the `users` table and multiplies the `score` field by 2.

### Parallelism

Map operations use Python's `ThreadPoolExecutor` internally. The threading is transparent — you write the same English statement regardless of data size.

---

## 15. Routines

Routines are reusable blocks of logic with their own isolated scope.

### Defining a routine

```
Define routine "CalculateDiscount" for price as
    Multiply price by 0.75
    Assign price to discounted_price
```

The `for price` clause names the input parameter. All variables declared inside the routine body are scoped locally and destroyed when the routine exits.

### Invoking a routine

```
Invoke "CalculateDiscount" on base_price into final_price.
```

The `on base_price` clause passes the value. The `into final_price` clause captures the last computed value from the routine body into the caller's scope.

---

## 16. Importing Modules

External `.aura` files can be loaded at runtime:

```
Import "utilities.aura"
```

This compiles and executes the entire file using the current state. All variables and routines declared in the imported file become available in the caller's scope.

---

## 17. Error Handling

The `Attempt` construct wraps a risky operation in a sandboxed sub-compiler. If the operation fails, the fallback runs instead.

### Single-line Attempt

```
Attempt to connect to database "remote.db".
On failure, Assign "Backup mode activated" to system_state.
```

The sub-compiler creates its own isolated execution context. If the attempt fails, the primary state is preserved and the `On failure` branch executes.

### Multi-line Try/Catch/Finally

For more complex error handling, use the block form:

```
Try
    Connect to database "remote.db"
    Query "SELECT * FROM users" from database into users
Catch as error
    Log "Database failed" to system
    Assign "offline" to db_status
Finally
    Log "Cleanup complete" to system
finish
```

- **`Try`** opens the sandboxed block.
- **`Catch as [var]`** receives the error and executes fallback logic.
- **`Finally`** (optional) runs regardless of success or failure.
- **`finish`** closes the block.

---

## 18. While Loops

The `While` construct repeats a block as long as a condition remains true.

### Single-line

```
While counter is greater than 0, decrease counter by 1.
```

### Multi-line block

```
While counter is greater than 0
    Subtract 1 from counter
    Log counter to system
finish
```

The guard is re-evaluated before each iteration. If the guard can never become false, the compiler caps execution at 10,000 iterations to prevent infinite loops.

**IR Node:** `WHILE_LOOP`

---

## 19. Repeat Loops

The `Repeat` construct runs a block a fixed number of times.

### Single-line

```
Repeat 5 times: Log "hello" to system.
```

### Multi-line block

```
Repeat 10 times
    Add 1 to counter
    Show me counter
finish
```

The loop counter is managed internally. You don't declare or increment it — you just specify the count.

**IR Node:** `REPEAT_LOOP`

---

## 20. For Each Loops

The `For each` construct iterates over every item in an `ITEM_LIST` or `TABLE`.

### Single-line

```
For each name in names, display name.
```

### Multi-line block

```
For each item in inventory
    Multiply item.price by 1.1
    Show me item
finish
```

Inside the block, the iteration variable (e.g., `item`) is bound to the current element. It is scoped to the loop body and destroyed after the loop finishes.

**IR Node:** `FOR_EACH_LOOP`

---

## 21. Match (Pattern Matching)

The `Match` construct is Aura's equivalent of a switch/case statement.

### Single-line

```
Match status: when "active" then log "OK" to system, when "pending" then log "Waiting" to system.
```

### Multi-line block

```
Match status
    when "active" then Log "Active" to system
    when "pending" then Log "Waiting" to system
    otherwise Log "Unknown status" to system
finish
```

- Each `when` clause tests the match target against a value.
- The `otherwise` clause is the default branch (optional).
- Only the first matching `when` clause executes.

**IR Node:** `MATCH`

---

## 22. Functions

Functions are named blocks that accept parameters and can return values. They differ from Routines in that they support multiple parameters and explicit `Return` statements.

### Defining a function

```
Define function calculateTotal taking price, quantity
    Multiply price by quantity
    Return price
finish
```

### Calling a function

```
Call calculateTotal with 25 and 4 into total.
```

The `into [target]` clause captures the return value. If the function doesn't explicitly return, the last computed value is used.

**IR Nodes:** `DEFINE_FUNCTION`, `INVOKE_FUNCTION`

---

## 23. Flow Control (Return, Break, Continue)

These statements control execution within loops and functions.

### Return

Exits the current function or routine and provides a result value:

```
Return result.
```

**IR Node:** `RETURN`

### Break

Exits the innermost loop immediately:

```
While counter is greater than 0
    If counter is equal to 5
        Break
    finish
    Subtract 1 from counter
finish
```

**IR Node:** `BREAK`

### Continue

Skips to the next iteration of the innermost loop:

```
For each item in items
    If item.status is equal to "skip"
        Continue
    finish
    Show me item
finish
```

**IR Node:** `CONTINUE`

---

## 24. Raise (Explicit Errors)

You can raise runtime errors manually:

```
Raise error "Invalid input detected".
```

This creates a `RAISE` IR node. When executed, it triggers the error handling system. If the raise occurs inside a `Try` block, the `Catch` clause receives the error. Otherwise, the node is poisoned.

**IR Node:** `RAISE`

---

## 25. Time Operations

### Capturing the current time

```
Capture current time into start_time.
Get current time into timestamp.
```

This stores a Python `datetime` object as a `MOMENT` variable.

### Computing time deltas

```
Calculate days between start_time and end_time into duration.
```

The result is the absolute number of days between two `MOMENT` variables, stored as a `NUMBER`.

---

## 26. Database Access

Aura connects to SQLite databases using two intents.

### Connecting

```
Connect to database "production.db".
```

This opens an SQLite connection and stores it in a special internal variable (`__db_connection__`).

### Querying

```
Query "SELECT * FROM users WHERE status='active'" from database into active_users.
```

`SELECT` queries return results as a `TABLE` (list of dicts). Non-`SELECT` statements (INSERT, UPDATE, DELETE) are committed directly.

---

## 27. JSON Operations

### Extracting keys

```
Extract "user_id" from records_table into user_ids.
```

If the source is a dict, this extracts the key's value. If the source is a list of dicts, this extracts the key from every dict (implicit mapping).

### Serialising to JSON

```
Serialize users_table to json into json_string.
```

Converts any variable to a pretty-printed JSON string (2-space indent).

---

## 28. HTTP Requests

```
Fetch "https://api.example.com/data" into response_data.
```

Performs a GET request. If the response body is valid JSON, it's parsed into a `RECORD` or `ITEM_LIST`. Otherwise, it's stored as a `LABEL` (raw string).

---

## 29. File I/O

### Reading a file

```
Read file "config.json" into settings.
```

If the file content is valid JSON, it's parsed. Otherwise, it's stored as a `LABEL`.

### Writing to a file

```
Write payload to file "output.json".
```

If the source variable is a dict or list, it's serialised as pretty-printed JSON. Otherwise, it's written as a plain string.

---

## 30. Async Operations

### Running in the background

```
Run "FetchData" in background into task_tracker.
```

Creates an async stub that represents a pending operation.

### Waiting for completion

```
Wait for task_tracker to finish into response_data.
```

Resolves the pending async task and stores the result.

> **Note:** The current implementation uses a stub/mock system. Full async execution with real thread futures is planned for a future release.

---

## 31. Comments

Lines starting with `#` or `//` are treated as comments and ignored by the compiler.

```
# This is a comment
// This is also a comment
Assign 100 to budget.
```

---

## 32. Value Resolution

When the compiler encounters an expression (a variable name, literal, or dotted path), it resolves it through `_eval_expr` in this order:

1. **Quoted strings:** `"hello"` or `'hello'` → stripped and returned as-is.
2. **Dotted paths:** `user.name` → looks up `user` in state, accesses the `name` key from its dict value.
3. **Variable lookup:** `budget` → looks up in the scope chain (local scope first, then global).
4. **Numeric literal:** `42` or `3.14` → parsed as a float.
5. **Fallback:** returned as a raw string.

### Scope chain

Aura uses a scope stack (`AuraState.scopes`). When a routine is invoked, a new scope is pushed. Variable lookup checks the most recent scope first, then walks up to the global scope. When the routine exits, the local scope is popped and all its variables are destroyed.

---

## 33. The Poison System

Aura never crashes on invalid instructions. Instead, the **Semantic Checker** (Stage 4) "poisons" invalid IR nodes. A poisoned node carries a human-readable explanation of what went wrong and is skipped during execution.

### Type poisoning (Stage 4a)

If you try to perform arithmetic on a non-numeric variable:

```
Create a variable called "name" with "Alice".
Divide name by 5.
```

The compiler detects that `name` is a `LABEL` and `Divide` requires `NUMBER` operands. The node is poisoned:

```
☠ POISONED NODE: Cannot divide 'name' — it is a LABEL, not a NUMBER.
Arithmetic requires numeric operands.
```

### Ambiguity poisoning (Stage 2)

If two intents score within the ambiguity band (10% gap):

```
☠ POISONED NODE: Your instruction could mean either 'Filter' (confidence 40%)
or 'Compare' (confidence 38%). Which did you intend?
```

### Logical contradiction poisoning (Stage 4b)

With Z3 installed, the compiler detects impossible conditions:

```
☠ POISONED NODE: LOGICAL CONTRADICTION — these constraints cannot
all be true simultaneously.
```

---

*Created by **Arun Asok***
