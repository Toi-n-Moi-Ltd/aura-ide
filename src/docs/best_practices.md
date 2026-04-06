# Aura Best Practices

**Author: Arun Asok**

This document collects practical recommendations for writing clear, maintainable Aura programs.

---

## 1. Naming Conventions

### Use names the compiler understands

The type inference engine reads variable names to assign Human Types. Pick names that align with the inference table:

| Want this type | Use names with | Examples |
|---------------|----------------|----------|
| `NUMBER` | `price`, `cost`, `total`, `count`, `amount`, `rate`, `score`, `salary`, `budget`, `balance`, `quantity`, `age`, `tax`, `discount` | `total_cost`, `monthly_salary`, `item_count` |
| `LABEL` | `name`, `label`, `title`, `status`, `description`, `message` | `user_name`, `order_status`, `error_message` |
| `FLAG` | `is_`, `has_`, `can_`, `active`, `enabled`, `valid`, `ready`, `done` | `is_active`, `has_permission`, `can_edit` |
| `ITEM_LIST` | `list`, `items`, `array`, `values`, `data`, `scores`, `prices`, `grades` | `price_list`, `exam_scores`, `daily_temperatures` |

Bad names that cause confusion:
- `x` — no type hint. The compiler uses `UNKNOWN`.
- `info` — too vague. Use `user_info_label` or `info_message` to hint at `LABEL`.
- `stuff` — the compiler can't infer anything.

### Be explicit over clever

```
# Good
Create a variable called "monthly_budget" with 5000.

# Unclear — the compiler infers correctly from the value,
# but the name isn't informative
Create a variable called "x" with 5000.
```

---

## 2. One Action Per Line

Each line is one instruction. Don't concatenate unrelated operations with commas or conjunctions.

```
# Good
Assign 100 to price.
Multiply price by 1.08.
Show me price.

# Bad — this is not a single Aura statement
Assign 100 to price and then multiply it by 1.08 and display it.
```

The compiler processes exactly one intent per line. Complex sentences will either parse incorrectly or trigger the ambiguity detector.

---

## 3. Use Comments to Document Intent

Aura supports `#` and `//` comments. Use them to explain the business logic behind an instruction.

```
# Apply the standard 8% sales tax
Multiply price by 1.08.

# Round down to the nearest cent (handled by Aura's precision system)
Show me price.
```

---

## 4. Variable Lifecycle

### Declare before use

The compiler does forward-resolution — if a variable doesn't exist when referenced, the expression evaluator falls back to treating the name as a raw string. This can produce unexpected results.

```
# Good
Assign 500 to base_price.
Add 50 to base_price.

# Problem — "base_price" is treated as a string literal, not a number
Add 50 to base_price.
Assign 500 to base_price.
```

### Clean up when done

Use `Delete` to remove variables you no longer need:

```
Delete temp_calculation.
```

This keeps the state clean, especially in long scripts where variable name collisions can occur.

---

## 5. Conditional Style

### Prefer single-line for simple branches

```
If balance is less than 0, log "Overdrawn!" to system.
```

### Use multi-line blocks for complex logic

```
If score is greater than 90
    Update grade to "A"
    Update status to "honor_roll"
    Log "Student achieved honors" to system
finish
```

### Always include the `finish` keyword

Forgetting `finish` causes the compiler to treat subsequent lines as part of the block body. This leads to confusing behaviour.

---

## 6. Routine Design

### Keep routines focused

A routine should do one thing. If you need multiple transformations, write multiple routines.

```
# Good — each routine has one purpose
Define routine "ApplyDiscount" for price as
    Multiply price by 0.85
    Assign price to discounted

Define routine "ApplyTax" for price as
    Multiply price by 1.08
    Assign price to taxed

# Bad — too much happening in one routine
Define routine "ProcessPrice" for price as
    Multiply price by 0.85
    Multiply price by 1.08
    Add 5 to price
    Subtract 2 from price
    Assign price to processed
```

### Name routines with verbs

`"CalculateDiscount"`, `"ApplyTax"`, `"ProcessOrder"` — clear about what the routine does.

---

## 7. Error Handling

### Wrap external operations in Attempt blocks

Database connections, file reads, and HTTP requests can fail. Always wrap them:

```
Attempt to connect to database "production.db".
On failure, Log "Database connection failed — switching to local mode" to system.
```

### Don't use Attempt for logic errors

If a variable doesn't exist or has the wrong type, that's a program design issue, not a runtime error. Fix the code rather than catching it.

### Prefer Try/Catch/Finally for complex error handling

For operations with cleanup requirements, use the block form:

```
Try
    Connect to database "production.db"
    Query "SELECT * FROM orders" from database into orders
Catch as error
    Log "Database unavailable" to system
    Assign "offline" to mode
Finally
    Log "Connection attempt complete" to system
finish
```

---

## 8. Loop Best Practices

### Prefer `For each` over `While` for collections

```
# Good — clear intent
For each order in orders
    Log order to system
finish

# Unnecessary complexity
Assign 0 to i.
While i is less than order_count
    # manual indexing not supported
finish
```

### Watch the iteration cap

While and Repeat loops have a safety cap of 10,000 iterations. If you need more, break the work into batches.

### Use Break to exit early

If you're searching for a value, `Break` out once found:

```
For each item in items
    If item is equal to target
        Assign item to found
        Break
    finish
finish
```

---

## 9. Functions vs Routines

### Use Functions for multi-parameter operations

Functions support multiple parameters and explicit `Return`:

```
Define function calculateTotal taking price, quantity
    Multiply price by quantity
    Return price
finish
```

### Use Routines for single-parameter transformations

Routines take exactly one argument and are simpler:

```
Define routine "ApplyTax" for amount as
    Multiply amount by 1.08
    Assign amount to taxed
```

### Name with verbs

`"CalculateDiscount"`, `"ApplyTax"`, `"ProcessOrder"` — clear about what the function does.

---

## 10. Match over If-Chains

### Prefer Match for value dispatch

```
# Good
Match status
    when "active" then Log "Running" to system
    when "paused" then Log "Paused" to system
    otherwise Log "Unknown" to system
finish

# Bad — verbose and error-prone
If status is equal to "active", log "Running" to system.
If status is equal to "paused", log "Paused" to system.
```

### Always include `otherwise`

The `otherwise` clause handles unexpected values and prevents silent failures.

---

## 11. Performance Considerations

### Lists and Map operations

Map operations use thread pools internally. For small lists (under 1000 elements), the overhead of threading is negligible. For very large datasets, consider breaking operations into batches.

### Database queries

Write specific SQL queries rather than fetching entire tables:

```
# Good
Query "SELECT name, salary FROM employees WHERE department='Engineering'" from database into eng_team.

# Wasteful — fetches everything, then filters in Aura
Query "SELECT * FROM employees" from database into all_employees.
Filter all_employees where department is equal to "Engineering".
```

### Avoid unnecessary Show statements in production

`Show` writes to stdout on every call. In scripts processing thousands of records, this creates significant I/O overhead. Use `Log` for critical messages only.

---

## 12. Project Structure

### File organisation

```
my_project/
├── aura.toml           # Project metadata
├── src/
│   ├── main.aura       # Entry point
│   ├── helpers.aura    # Shared routines
│   └── config.aura     # Configuration variables
├── tests/
│   ├── test_core.aura
│   └── test_edge.aura
└── data/
    └── sample.db
```

### Use imports for modularity

Break large programs into multiple `.aura` files:

```
# main.aura
Import "helpers.aura"
Import "config.aura"

Assign 1000 to base_price.
Invoke "ApplyDiscount" on base_price into final_price.
Show me final_price.
```

---

## 13. Debugging Workflow

1. **Read the poison message.** It tells you exactly what the compiler objected to.
2. **Check variable types.** Use `:type <var>` in the REPL to see the Human Type and current value.
3. **Inspect the pipeline.** Use `:ir <statement>` in the REPL to see how the compiler normalises, scores, and emits your statement without executing it.
4. **Check variable existence.** Use `:state` in the REPL to dump all variables and routines currently in scope.
5. **Simplify.** Break complex lines into smaller steps to isolate the problem.
6. **Use the REPL.** Test individual statements interactively before adding them to a script.
7. **Profile execution.** Use `:time <statement>` to measure per-statement performance.

```bash
python aura.py repl
```

See the **[CLI Reference](cli_reference.md)** for all REPL meta-commands.

---

*Created by **Arun Asok***
