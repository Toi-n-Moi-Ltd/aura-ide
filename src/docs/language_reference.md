# Aura Language Reference

**Author: Arun Asok**

This is the definitive reference for every intent, operator, and IR node kind supported by the Aura compiler. Each entry documents the exact syntax patterns, the IR node produced, the expected operands, and the execution behaviour.

---

## Table of Contents

1. [Intent System Overview](#1-intent-system-overview)
2. [Full Intent Catalogue](#2-full-intent-catalogue)
3. [IR Node Kinds](#3-ir-node-kinds)
4. [Human Type Compatibility Matrix](#4-human-type-compatibility-matrix)
5. [Synonym Map](#5-synonym-map)
6. [Reserved Keywords](#6-reserved-keywords)

---

## 1. Intent System Overview

Every line of Aura source code is processed through these resolution steps:

1. **Normalisation:** Lowercasing, whitespace cleanup, quoted-string isolation, synonym mapping.
2. **Intent Scoring:** Each registered `IntentSpec` is scored by keyword overlap and regex pattern match. The highest-scoring intent is selected.
3. **Ambiguity Check:** If the top two intent scores are within 10% of each other (`AMBIGUITY_BAND`), the node is poisoned with a clarification request.
4. **Clarification Threshold:** If the top score is below 40% (`CLARIFICATION_THRESHOLD`), the compiler asks the user to rephrase.

### IntentSpec Structure

Each intent is defined by:
- **`name`**: Internal identifier (e.g., `"CreateVariable"`, `"Arithmetic"`, `"Conditional"`)
- **`keywords`**: Set of words that contribute to the base score.
- **`patterns`**: List of compiled regex patterns. The compiler iterates through them; the first match wins.
- **`required_context`**: Variables that must exist in state for this intent to be valid (increases specificity).
- **`produces_type`**: The `HumanType` that this intent's result will carry.
- **`wrapper_for`**: If set, this intent wraps sub-intents (e.g., `Attempt_Catch` wraps any inner statement). Wrapper intents bypass the ambiguity band check.

---

## 2. Full Intent Catalogue

### CreateVariable (Assign)

Creates or overwrites a variable.

| Syntax | Example |
|--------|---------|
| `Create a variable called "[name]" with [value].` | `Create a variable called "budget" with 1000.` |
| `Assign [value] to [name].` | `Assign 500 to price.` |
| `Set [name] to [value].` | `Set status to "active".` |

**Keywords:** `assign`, `set`, `create`, `variable`, `declare`, `store`, `save`, `put`, `define`
**IR Node:** `ASSIGN`
**Operands:** `target` (variable name), `value_expr` (the value expression)

---

### Update

Mutates an existing variable with an arithmetic operation or direct set.

| Syntax | Example |
|--------|---------|
| `Update [name] to [value].` | `Update budget to 2000.` |
| `Increase [name] by [value].` | `Increase budget by 500.` |
| `Decrease [name] by [value].` | `Decrease budget by 200.` |
| `Increase [name] by [n]%.` | `Increase salary by 10%.` |

**Keywords:** `update`, `change`, `modify`, `increase`, `decrease`
**IR Node:** `UPDATE`
**Operands:** `target`, `operation` (one of: `add`, `subtract`, `multiply`, `set`), `operand`

---

### Arithmetic (Add / Subtract / Multiply / Divide)

Performs arithmetic. The result is stored back into the target variable.

| Intent | Syntax | Example |
|--------|--------|---------|
| Add | `Add [value] to [target].` | `Add 500 to budget.` |
| Subtract | `Subtract [value] from [target].` | `Subtract 20 from budget.` |
| Multiply | `Multiply [target] by [value].` | `Multiply budget by 2.` |
| Divide | `Divide [target] by [value].` | `Divide budget by 4.` |

**IR Nodes:** `ADD`, `SUBTRACT`, `MULTIPLY`, `DIVIDE`
**Operands:** `left` (target variable), `right` (operand value), `operator`
**Precision:** Results are rounded to 10 decimal places.

---

### Sum

Computes the sum of an `ITEM_LIST`.

| Syntax | Example |
|--------|---------|
| `Sum all [list].` | `Sum all prices.` |
| `Calculate the sum of [list] into [target].` | `Calculate the sum of prices into total.` |

**Keywords:** `sum`, `total`, `aggregate`
**IR Node:** `SUM`
**Operands:** `target` (list variable), `implicit_loop`

---

### Mean (Average)

Computes the average of an `ITEM_LIST`.

| Syntax | Example |
|--------|---------|
| `Calculate the average of [list] into [target].` | `Calculate the average of temps into baseline.` |

**Keywords:** `average`, `mean`, `calculate`
**IR Node:** `MEAN`
**Operands:** `target` (list variable), `implicit_loop`

---

### Count

Counts elements in a list or collection.

| Syntax | Example |
|--------|---------|
| `Count the number of items in [list].` | `Count the number of items in prices.` |
| `How many items are in [list]?` | `How many items are in prices?` |

**Keywords:** `count`, `how many`, `number of`, `length`
**IR Node:** `COUNT`
**Operands:** `target` (the collection to count)

---

### Sort

Sorts a list in-place.

| Syntax | Example |
|--------|---------|
| `Sort [list] ascending.` | `Sort prices ascending.` |
| `Sort [list] by value descending.` | `Sort prices by value descending.` |

**Keywords:** `sort`, `order`, `arrange`, `rank`
**IR Node:** `SORT`
**Operands:** `target`, `key`, `direction` (`ascending` or `descending`), `implicit_loop`

---

### Filter

Creates a subset of a list based on a numeric threshold.

| Syntax | Example |
|--------|---------|
| `Filter [list] where value is greater than [n].` | `Filter prices where value is greater than 25.` |

**Keywords:** `filter`, `select`, `where`, `only`, `keep`, `remove`
**IR Node:** `FILTER`
**Operands:** `target`, `condition`, `implicit_loop`

Supported condition phrases: `greater than`, `more than`, `above`, `over`, `less than`, `fewer than`, `below`, `under`.

---

### Show / Display

Prints a variable's name, value, and type to stdout.

| Syntax | Example |
|--------|---------|
| `Show me [variable].` | `Show me budget.` |
| `Display [variable].` | `Display user.name.` |

**Keywords:** `show`, `display`, `print`, `output`, `reveal`, `view`
**IR Node:** `SHOW`
**Operands:** `target`
**Output format:** `📋 name = value  [TYPE]`

---

### Delete / Remove

Removes a variable from state.

| Syntax | Example |
|--------|---------|
| `Delete [variable].` | `Delete budget.` |
| `Remove [variable].` | `Remove old_data.` |

**Keywords:** `delete`, `remove`, `drop`, `destroy`, `clear`, `erase`, `purge`
**IR Node:** `DELETE`
**Operands:** `target`

---

### Log

Writes a message to both stdout and `.aura_logs`.

| Syntax | Example |
|--------|---------|
| `Log "[message]" to system.` | `Log "Starting up" to system.` |
| `Log [variable] to system.` | `Log budget to system.` |

**Keywords:** `log`, `record`, `trace`, `audit`
**IR Node:** `LOGGING`
**Operands:** `message`

---

### Compare

Evaluates a comparison and returns a boolean result.

| Syntax | Example |
|--------|---------|
| `Compare [a] to [b].` | `Compare budget to limit.` |
| `Is [a] greater than [b]?` | `Is score greater than 90?` |

**Keywords:** `compare`, `check`, `is`, `whether`
**IR Node:** `COMPARE`
**Operands:** `left`, `operator` (`>`, `<`, `>=`, `<=`, `==`, `!=`), `right`

---

### Conditional (If/Else)

Evaluates a guard condition and branches.

| Syntax | Example |
|--------|---------|
| `If [var] is [op] [val], [action].` | `If budget is greater than 1000, display "Over budget".` |
| `If [var] is [op] [val], then [a], otherwise [b].` | `If score is greater than 50, then show me score, otherwise log "Low" to system.` |

**Keywords:** `if`, `when`, `whenever`, `case`, `should`, `suppose`
**IR Node:** `CONDITIONAL`
**Operands:** `guard_text`, `guard_left`, `guard_op`, `guard_right`, `then_text`, `else_text`

Multi-line blocks use `finish` as the closing delimiter:
```
If score is greater than 90
    Update grade to "A"
    Log "Excellent" to system
finish
```

---

### CreateList

Creates a new `ITEM_LIST` variable.

| Syntax | Example |
|--------|---------|
| `Create a list called "[name]" with [items].` | `Create a list called "prices" with 10, 20, 30.` |

**Keywords:** `create`, `list`, `array`
**IR Node:** `CREATE_LIST`
**Operands:** `name`, `items`

---

### CreateRecord

Creates a new `RECORD` variable.

| Syntax | Example |
|--------|---------|
| `Create a record called "[name]" with [fields].` | `Create a record called "user" with name as "Alice", age as 30.` |
| `Create record [name].` | `Create record product.` |

**Keywords:** `create`, `record`, `object`
**IR Node:** `CREATE_RECORD`
**Operands:** `target`

---

### CreateTable

Creates a new empty `TABLE` variable.

| Syntax | Example |
|--------|---------|
| `Create a table called "[name]".` | `Create a table called "employees".` |

**Keywords:** `create`, `table`, `dataset`
**IR Node:** `CREATE_TABLE`
**Operands:** `target`

---

### Map

Applies a transform to every element in a list or every field in a table's records.

| Syntax | Example |
|--------|---------|
| `Multiply [table.field] of every [x] in [table] by [n].` | `Multiply users.score of every user in users by 2.` |

**Keywords:** `every`, `each`, `all` (detected by the IREmitter for implicit loop insertion)
**IR Node:** `MAP`
**Operands:** `target`, `operation` (`multiply`, `divide`, `add`, `subtract`), `operand`, `implicit_loop`

---

### DefineRoutine

Declares a reusable block of logic with its own scope.

| Syntax | Example |
|--------|---------|
| `Define routine "[name]" for [param] as [body]` | See Routines section in User Guide. |

**IR Node:** `DEFINE_ROUTINE`
**Operands:** `routine_name`, `param_name`, `body` (list of IR nodes)

---

### InvokeRoutine

Executes a previously defined routine.

| Syntax | Example |
|--------|---------|
| `Invoke "[name]" on [arg] into [target].` | `Invoke "CalculateDiscount" on base_price into final_price.` |

**IR Node:** `INVOKE_ROUTINE`
**Operands:** `routine_name`, `arg_name`, `target`

---

### Import

Loads and executes an external `.aura` file.

| Syntax | Example |
|--------|---------|
| `Import "[file]"` | `Import "utilities.aura"` |

**IR Node:** `IMPORT`
**Operands:** `module`

---

### Attempt/Catch

Sandboxed error handling.

| Syntax | Example |
|--------|---------|
| `Attempt to [statement]. On failure, [fallback].` | `Attempt to connect to database "bad.db". On failure, Assign "offline" to status.` |

**IR Node:** `ATTEMPT_CATCH`
**Operands:** `attempt_text`, `else_body` (fallback IR nodes)

Multi-line Try/Catch/Finally blocks:
```
Try
    Connect to database "remote.db"
    Query "SELECT * FROM users" from database into users
Catch as error
    Log "Database failed" to system
Finally
    Log "Cleanup complete" to system
finish
```

---

### While Loop

Repeats a block while a condition remains true.

| Syntax | Example |
|--------|---------|
| `While [condition], [body].` | `While counter is greater than 0, decrease counter by 1.` |

**IR Node:** `WHILE_LOOP`
**Operands:** `guard_text`, `guard_left`, `guard_op`, `guard_right`, `body_text`

Multi-line block:
```
While counter is greater than 0
    Subtract 1 from counter
    Log counter to system
finish
```

---

### Repeat Loop

Repeats a block a fixed number of times.

| Syntax | Example |
|--------|---------|
| `Repeat [n] times: [body].` | `Repeat 5 times: Log "hello" to system.` |

**IR Node:** `REPEAT_LOOP`
**Operands:** `count`, `body_text`

Multi-line block:
```
Repeat 10 times
    Add 1 to counter
    Show me counter
finish
```

---

### For Each

Iterates over every item in a collection.

| Syntax | Example |
|--------|---------|
| `For each [item] in [collection], [body].` | `For each name in names, display name.` |

**IR Node:** `FOR_EACH_LOOP`
**Operands:** `item_var`, `collection`, `body_text`

Multi-line block:
```
For each item in inventory
    Multiply item.price by 1.1
    Show me item
finish
```

---

### Match

Pattern matching (switch/case equivalent).

| Syntax | Example |
|--------|---------|
| `Match [var]: when [val] then [action], ...` | `Match status: when "active" then log "OK" to system, when "pending" then log "Waiting" to system.` |

**IR Node:** `MATCH`
**Operands:** `match_target`, `cases` (list of `{condition, body}` pairs), `otherwise`

Multi-line block:
```
Match status
    when "active" then Log "Active" to system
    when "pending" then Log "Waiting" to system
    otherwise Log "Unknown status" to system
finish
```

---

### Define Function

Defines a named function with parameters.

| Syntax | Example |
|--------|---------|
| `Define function [name] taking [params] as [body]` | `Define function add taking a, b as return a plus b` |

**IR Node:** `DEFINE_FUNCTION`
**Operands:** `function_name`, `params`, `body_text`

Multi-line block:
```
Define function calculateTotal taking price, quantity
    Multiply price by quantity
    Return price
finish
```

---

### Call Function

Invokes a previously defined function.

| Syntax | Example |
|--------|---------|
| `Call [name] with [args] into [target].` | `Call add with 3 and 5 into result.` |

**IR Node:** `INVOKE_FUNCTION`
**Operands:** `function_name`, `args`, `target`

---

### Return

Returns a value from a function or routine.

| Syntax | Example |
|--------|---------|
| `Return [value].` | `Return result.` |

**IR Node:** `RETURN`
**Operands:** `value`

---

### Break

Exits the current loop immediately.

| Syntax | Example |
|--------|---------|
| `Break.` | `Break.` |

**IR Node:** `BREAK`
**Operands:** (none)

---

### Continue

Skips to the next iteration of the current loop.

| Syntax | Example |
|--------|---------|
| `Continue.` | `Continue.` |

**IR Node:** `CONTINUE`
**Operands:** (none)

---

### Raise

Raises a runtime error manually.

| Syntax | Example |
|--------|---------|
| `Raise error "[message]".` | `Raise error "Invalid input detected".` |

**IR Node:** `RAISE`
**Operands:** `error_type`, `message`

---

### Database

SQLite database operations.

| Syntax | Example |
|--------|---------|
| `Connect to database "[path]".` | `Connect to database "app.db".` |
| `Query "[sql]" from database into [target].` | `Query "SELECT * FROM users" from database into users.` |

**IR Node:** `DATABASE_QUERY`
**Operands:** `action` (`connect` or `query`), `db_path` or `query`, `target`

---

### HTTPRequest

Performs an HTTP GET request.

| Syntax | Example |
|--------|---------|
| `Fetch "[url]" into [target].` | `Fetch "https://api.example.com/data" into response.` |

**IR Node:** `HTTP_REQUEST`
**Operands:** `url`, `target`

---

### JSON

JSON extraction and serialisation.

| Syntax | Example |
|--------|---------|
| `Extract "[key]" from [source] into [target].` | `Extract "name" from users into names.` |
| `Serialize [source] to json into [target].` | `Serialize data to json into json_str.` |

**IR Node:** `JSON_OP`
**Operands:** `action` (`extract` or `serialize`), `key`, `source`, `target`

---

### FileIO

File read/write operations.

| Syntax | Example |
|--------|---------|
| `Read file "[path]" into [target].` | `Read file "config.json" into settings.` |
| `Write [source] to file "[path]".` | `Write payload to file "output.json".` |

**IR Node:** `FILE_IO`
**Operands:** `action` (`read` or `write`), `file`, `target` or `source`

---

### Time

Time capture and delta computation.

| Syntax | Example |
|--------|---------|
| `Capture current time into [target].` | `Capture current time into start.` |
| `Calculate days between [t1] and [t2] into [target].` | `Calculate days between start and end into duration.` |

**IR Node:** `TIME`
**Operands:** `action` (`now` or `delta_days`), `target`, `t1`, `t2`

---

### AsyncRun / AsyncWait

Async operation stubs.

| Syntax | Example |
|--------|---------|
| `Run "[routine]" in background into [future].` | `Run "FetchData" in background into tracker.` |
| `Wait for [future] to finish into [target].` | `Wait for tracker to finish into result.` |

**IR Node:** `ASYNC_RUN`, `ASYNC_WAIT`
**Operands:** `routine_name`, `target` / `future_name`, `target`

---

## 3. IR Node Kinds

Complete enumeration of all IR node kinds in `IRNodeKind`:

```
# Data Creation
ASSIGN          CREATE_LIST     CREATE_RECORD   CREATE_TABLE

# Aggregation
SUM             MEAN            COUNT

# Collection Operations
FILTER          MAP             SORT

# Display
SHOW

# Mutation
DELETE

# Arithmetic
ADD             SUBTRACT        MULTIPLY        DIVIDE

# Control Flow
COMPARE         CONDITIONAL

# Variable Mutation
UPDATE

# System Operations
HTTP_REQUEST    FILE_IO         TIME            LOGGING
DATABASE_QUERY  JSON_OP

# Advanced Capabilities
DEFINE_ROUTINE  INVOKE_ROUTINE  IMPORT          ATTEMPT_CATCH
ASYNC_RUN       ASYNC_WAIT

# Industrial Control Flow (Phase 2)
WHILE_LOOP      REPEAT_LOOP     FOR_EACH_LOOP   MATCH
DEFINE_FUNCTION INVOKE_FUNCTION LAMBDA          RETURN
BREAK           CONTINUE        YIELD           RAISE

# Special
POISONED        # Semantic safety violation — halts logically
```

---

## 4. Human Type Compatibility Matrix

The Semantic Checker enforces these rules at Stage 4a:

| Operation | Required Type(s) | Poisoned If |
|-----------|------------------|-------------|
| Add, Subtract, Multiply, Divide | `NUMBER` on both operands | Either operand is `LABEL`, `FLAG`, `MOMENT` |
| Sum, Mean | `ITEM_LIST` | Target is not a list |
| Sort | `ITEM_LIST` | Target is not sortable |
| Filter | `ITEM_LIST` or `TABLE` | Target has no numeric elements |
| Compare | Any (falls back to string comparison) | — |
| Conditional | Any (guard is evaluated numerically if possible) | — |
| Map | `ITEM_LIST` or `TABLE` | Target is a scalar |
| While Loop | Guard evaluates to `FLAG` | Guard cannot be evaluated |
| For Each | Collection must be `ITEM_LIST` or `TABLE` | Target is not iterable |

---

## 5. Synonym Map

The Normaliser canonicalises these synonyms before intent scoring:

| Input Words | Canonical Form |
|-------------|---------------|
| `make`, `build`, `generate`, `construct`, `produce`, `craft` | `create` |
| `put`, `place`, `store`, `save`, `write` | `assign` |
| `remove`, `erase`, `purge`, `destroy`, `wipe`, `clear` | `delete` |
| `show`, `display`, `print`, `output`, `reveal`, `view`, `see` | `show` |
| `modify`, `change`, `alter`, `adjust`, `revise`, `edit` | `update` |
| `compute`, `evaluate`, `process`, `figure`, `determine` | `calculate` |
| `fetch`, `get`, `retrieve`, `obtain`, `pull`, `grab`, `request`, `download`, `load` | `fetch` |
| `link`, `join`, `attach`, `couple`, `bind` | `connect` |
| `run`, `execute`, `invoke`, `call`, `start`, `launch`, `begin`, `perform`, `trigger` | `run` |
| `halt`, `stop`, `end`, `terminate`, `abort`, `cancel`, `kill`, `cease` | `stop` |
| `big`, `large`, `huge`, `enormous`, `massive`, `giant` | `large` |
| `tiny`, `small`, `little`, `minor`, `slight`, `minimal` | `small` |

> **Note:** Dotted paths (e.g., `car.make`) are protected from synonym replacement. The normaliser replaces them with temporary placeholders before canonicalisation, then restores them after.

---

## 6. Reserved Keywords

These words have special meaning in the Aura compiler and should not be used as variable names:

`if`, `then`, `else`, `otherwise`, `finish`, `attempt`, `on failure`, `try`, `catch`, `finally`, `define`, `routine`, `function`, `invoke`, `call`, `import`, `run`, `wait`, `background`, `into`, `to`, `from`, `by`, `of`, `every`, `each`, `all`, `called`, `named`, `with`, `as`, `and`, `or`, `not`, `is`, `are`, `the`, `a`, `an`, `while`, `repeat`, `times`, `for`, `in`, `match`, `when`, `return`, `break`, `continue`, `yield`, `raise`, `error`

---

*Created by **Arun Asok***
