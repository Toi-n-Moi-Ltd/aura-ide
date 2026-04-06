# Aura Standard Library Reference

**Author: Arun Asok**

Aura's standard library is the set of built-in capabilities available without importing any modules. Everything documented here is always available at runtime.

---

## Table of Contents

1. [Core Operations](#1-core-operations)
2. [Collection Operations](#2-collection-operations)
3. [Record Operations](#3-record-operations)
4. [Table Operations](#4-table-operations)
5. [I/O Operations](#5-io-operations)
6. [Time Operations](#6-time-operations)
7. [Data Format Operations](#7-data-format-operations)
8. [Database Operations](#8-database-operations)
9. [Network Operations](#9-network-operations)
10. [Control Flow Operations](#10-control-flow-operations)
11. [Async Operations](#11-async-operations)

---

## 1. Core Operations

### Assign

Declares or overwrites a variable in the current scope.

```
Create a variable called "name" with "Alice".
Assign 42 to count.
Set status to "active".
```

**Behaviour:** If the variable exists, its value and type are overwritten. If it doesn't exist, it's created in the current scope (local scope inside routines, global scope otherwise).

### Update

Mutates an existing variable in-place.

```
Update budget to 2000.
```

**Behaviour:** Applies a `set` operation by default. The variable must already exist.

### Delete

Removes a variable from the state entirely.

```
Delete old_variable.
Remove temp_data.
```

**Behaviour:** After deletion, any reference to the variable will fail to resolve.

---

## 2. Collection Operations

### Create List

```
Create a list called "scores" with 85, 92, 78, 95, 88.
```

**Return type:** `ITEM_LIST`
**Element types:** All elements are parsed as floats. Non-numeric strings are stored as-is.

### Sum

```
Sum all scores.
Calculate the sum of scores into total.
```

**Return type:** `NUMBER`
**Behaviour:** Computes the sum of all numeric elements in the list. If an `into` target is specified, the result is stored in that variable.

### Average

```
Calculate the average of scores into mean.
```

**Return type:** `NUMBER`
**Formula:** `sum(list) / len(list)`

### Count

```
Count the number of items in scores.
How many items are in scores?
```

**Return type:** `NUMBER`
**Return value:** The length of the list.

### Sort

```
Sort scores ascending.
Sort scores by value descending.
```

**Behaviour:** Mutates the list in-place. Default direction is `ascending`.

### Filter

```
Filter scores where value is greater than 85.
```

**Return type:** `ITEM_LIST` (filtered subset)
**Supported conditions:** `greater than`, `more than`, `above`, `over`, `less than`, `fewer than`, `below`, `under`

---

## 3. Record Operations

### Create Record

```
Create a record called "user" with name as "Alice", age as 30, active as True.
Create record settings.
```

**Return type:** `RECORD`
**Fields:** Defined inline as `key as value` pairs, separated by commas. An empty record can be created without fields.

### Field Access (Dot Notation)

```
Show me user.name.
Assign "user.age" to 31.
Add 1000 to user.salary.
```

**Behaviour:** The expression evaluator splits on `.`, looks up the parent in state, and accesses the nested dict key.

---

## 4. Table Operations

### Create Table

```
Create a table called "employees".
```

**Return type:** `TABLE` (empty list, ready to receive records)

### Map Over Table Fields

```
Multiply employees.salary of every employee in employees by 1.1.
```

**Behaviour:** Iterates over every record in the table. For each record, the specified field is multiplied by the operand. Uses `ThreadPoolExecutor` for parallelism.

### Conditional Iteration

```
If employees.score is greater than 100, update employees.status to "promoted".
```

**Behaviour:** Checks each record's field against the condition. Updates matching records.

---

## 5. I/O Operations

### Show / Display

```
Show me budget.
Display user.name.
```

**Output format:** `📋 name = value  [TYPE]`
**Special formatting:** `MOMENT` types are formatted as ISO strings. `RECORD` and `TABLE` types are printed as dicts/lists.

### Log

```
Log "Application started" to system.
Log error_message to system.
```

**Behaviour:** Writes to both stdout and `.aura_logs` file. Each entry is timestamped with ISO format.

### File Read

```
Read file "config.json" into settings.
```

**Behaviour:** Reads the file as UTF-8. If the content is valid JSON, it's parsed into a `RECORD` or `ITEM_LIST`. Otherwise, stored as a `LABEL`.

### File Write

```
Write payload to file "output.json".
```

**Behaviour:** If the variable is a dict or list, it's serialised as pretty-printed JSON (2-space indent). Otherwise, written as a plain string.

---

## 6. Time Operations

### Capture Current Time

```
Capture current time into start.
Get current time into timestamp.
```

**Return type:** `MOMENT` (Python `datetime` object)

### Calculate Days Between

```
Calculate days between start and end into duration.
```

**Return type:** `NUMBER`
**Return value:** Absolute number of days between two `MOMENT` variables (as a float).

---

## 7. Data Format Operations

### Extract (JSON Key)

```
Extract "user_id" from records into user_ids.
```

**Behaviour:**
- If source is a `RECORD` (dict): extracts the key's value.
- If source is a `TABLE` (list of dicts): extracts the key from every dict (implicit mapping).

### Serialize to JSON

```
Serialize data to json into json_string.
```

**Return type:** `LABEL`
**Behaviour:** Pretty-prints with 2-space indentation. Handles dicts, lists, and other JSON-serialisable Python objects.

---

## 8. Database Operations

### Connect

```
Connect to database "app.db".
```

**Behaviour:** Opens an SQLite connection. The connection is stored internally as `__db_connection__`.

### Query

```
Query "SELECT * FROM users WHERE active=1" from database into active_users.
```

**Return type:** `TABLE` for SELECT queries.
**Behaviour:** SELECT queries return results as a list of dicts. Non-SELECT statements (INSERT, UPDATE, DELETE) are committed immediately; the return value is the number of affected rows.

---

## 9. Network Operations

### HTTP GET

```
Fetch "https://api.example.com/data" into response.
```

**Return type:** Depends on response body.
- Valid JSON → `RECORD` or `ITEM_LIST`
- Non-JSON → `LABEL` (raw string)

**Behaviour:** Uses Python's `urllib.request`. Follows redirects. Timeout behaviour is system-default.

---

## 10. Control Flow Operations

### Conditional (If/Else)

```
If score is greater than 90, display "Excellent".
If score is greater than 50, then show me score, otherwise log "Low" to system.
```

See the Language Reference for the full operator table.

### Multi-line If Block

```
If score is greater than 90
    Update grade to "A"
    Log "Top mark" to system
finish
```

### While Loop

```
While counter is greater than 0
    Subtract 1 from counter
    Log counter to system
finish
```

### Repeat Loop

```
Repeat 10 times
    Add 1 to counter
    Show me counter
finish
```

### For Each Loop

```
For each item in inventory
    Multiply item.price by 1.1
    Show me item
finish
```

### Match (Pattern Matching)

```
Match status
    when "active" then Log "Active" to system
    when "pending" then Log "Waiting" to system
    otherwise Log "Unknown status" to system
finish
```

### Define Function

```
Define function calculateTotal taking price, quantity
    Multiply price by quantity
    Return price
finish
```

### Call Function

```
Call calculateTotal with 25 and 4 into total.
```

### Define Routine

```
Define routine "ProcessItem" for item as
    Multiply item by 1.1
    Assign item to processed
```

### Invoke Routine

```
Invoke "ProcessItem" on raw_value into result.
```

### Return

```
Return result.
```

### Break / Continue

```
Break.
Continue.
```

### Raise

```
Raise error "Invalid input detected".
```

### Import Module

```
Import "helpers.aura"
```

### Attempt/Catch

```
Attempt to connect to database "remote.db".
On failure, Assign "Offline mode" to status.
```

### Try/Catch/Finally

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

## 11. Async Operations

### Run in Background

```
Run "FetchData" in background into task.
```

**Return:** An async stub stored in the target variable.

### Wait for Completion

```
Wait for task to finish into result.
```

**Behaviour:** Resolves the async stub and stores the final value.

> **Status:** The current implementation uses mocked stubs. True thread-pool async execution is planned for a future release.

---

*Created by **Arun Asok***
