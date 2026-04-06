# Aura Technical Architecture

**Author: Arun Asok**

This document describes the internal architecture of the Aura compiler. It covers the five-stage pipeline, the data structures that flow between stages, and the design decisions behind each component. The compiler also performs optional grammar pre-validation (block balance checking) when the `aura_grammar` module is available.

---

## Table of Contents

1. [Pipeline Overview](#1-pipeline-overview)
2. [Stage 1: Normalisation](#2-stage-1-normalisation)
3. [Stage 2: Intent Scoring](#3-stage-2-intent-scoring)
4. [Stage 3: IR Emission](#4-stage-3-ir-emission)
5. [Stage 4a: Semantic Safety](#5-stage-4a-semantic-safety)
6. [Stage 4b: Logic Verification (Z3)](#6-stage-4b-logic-verification)
7. [Stage 5: Execution](#7-stage-5-execution)
8. [AuraState and Scope Management](#8-aurastate-and-scope-management)
9. [AuraCompiler Orchestration](#9-auracompiler-orchestration)
10. [Block Compilation Flow](#10-block-compilation-flow)

---

## 1. Pipeline Overview

The Aura compiler processes each line of source code through five sequential stages:

```
┌──────────────┐    ┌───────────────┐    ┌──────────────┐    ┌────────────────┐    ┌──────────────┐
│  Stage 1     │    │   Stage 2     │    │   Stage 3    │    │   Stage 4      │    │   Stage 5    │
│  Normalise   │───▶│  Intent Score │───▶│   Emit IR    │───▶│  Safety Check  │───▶│   Execute    │
│  (Normaliser)│    │ (IntentParser)│    │  (IREmitter) │    │(SemanticChecker│    │(PythonExec.) │
└──────────────┘    └───────────────┘    └──────────────┘    │ + Z3 Logic)    │    └──────────────┘
                                                             └────────────────┘
```

**Input:** A single line of controlled English text.
**Output:** An `ExecutionResult` containing success/failure status, computed value, human-readable output, and the IR node kind.

### Design principles

1. **No silent guessing.** If the compiler can't determine the intent with at least 40% confidence, it asks the user to rephrase.
2. **No crashes.** Invalid operations produce "poisoned" nodes with human-readable explanations, not stack traces.
3. **Human types over machine types.** Variables are tagged with cognitive categories (NUMBER, LABEL, FLAG) rather than `int`, `str`, `bool`.
4. **Implicit looping.** Iteration phrases trigger automatic Map/Filter nodes — the user never writes a `for` loop.

---

## 2. Stage 1: Normalisation

**Class:** `Normaliser`
**Method:** `normalise(utterance: str) -> str`

The normaliser transforms raw user input into a canonical form suitable for intent scoring. It performs these operations in order:

### 2.1 String Literal Isolation

Quoted strings (double or single quotes) are extracted and replaced with hash-based placeholders (`__QUOTED_abc123__`). This prevents the content inside string literals from being matched by keyword scoring or synonym replacement.

### 2.2 Lowercasing

The entire string is lowercased (except the contents of isolated string literals, which are restored after normalisation).

### 2.3 Whitespace Normalisation

Multiple spaces, tabs, and inconsistent whitespace are collapsed to single spaces. Leading/trailing whitespace is trimmed.

### 2.4 Dotted Path Protection

Dotted field references (e.g., `user.name`, `car.make`) are detected via regex and replaced with temporary placeholders before synonym canonicalisation. This prevents words like `make` in `car.make` from being incorrectly replaced with `create`.

### 2.5 Synonym Canonicalisation

Common verb synonyms are mapped to canonical forms. For example:
- `build`, `generate`, `construct` → `create`
- `remove`, `erase`, `purge` → `delete`
- `modify`, `change`, `alter` → `update`

### 2.6 Math Operator Normalisation

Common mathematical notation is homogenised:
- `+` → `add`
- `-` → `subtract`
- `*`, `×` → `multiply`
- `/`, `÷` → `divide`

### 2.7 Restoration

Dotted path placeholders and quoted string placeholders are restored to their original values.

---

## 3. Stage 2: Intent Scoring

**Class:** `IntentParser`
**Method:** `parse(normalised_text: str) -> IntentResult`

The parser evaluates the normalised text against all registered `IntentSpec` definitions and selects the best match.

### 3.1 Scoring Algorithm

For each intent, two scores are computed:

**Keyword Score:**
The parser counts how many of the intent's keywords appear in the text (using word-boundary regex to prevent substring matches like `count` inside `discount`). The score is the fraction of matched keywords out of the total keyword set.

**Pattern Score:**
The parser tries each regex pattern defined for the intent. If a pattern matches, the score is set to a high confidence value (typically 0.95). The matched groups are captured as operand values.

The final score is the weighted combination of keyword and pattern scores. Pattern matches dominate because they capture structural syntax precisely.

### 3.2 Entity Detection

The parser also detects entities in the text — existing variable names, numeric literals, and quoted strings. These are matched using word-boundary regex (`\b`) to prevent substring false positives (e.g., `count` in `account`).

### 3.3 Ambiguity Detection

After scoring, the parser compares the top two intent scores:

- If `top_score < CLARIFICATION_THRESHOLD (0.40)`: The intent is unclear. A clarification request is returned.
- If `top_score - second_score <= AMBIGUITY_BAND (0.10)`: Two intents are too close in confidence. The node is poisoned with a diagnostic showing both candidates and their scores.
- **Wrapper bypass:** Intents marked as `wrapper_for` (like `Attempt`) bypass ambiguity checking because they intentionally encapsulate sub-intents.

### 3.4 IntentResult Structure

```python
@dataclass
class IntentResult:
    name: str              # e.g., "Assign", "Add", "Conditional"
    confidence: float      # 0.0 – 1.0
    matches: list[str]     # Regex capture groups
    operands: dict         # Extracted operand values
    needs_clarification: bool
    alternatives: list     # Other candidate intents (for diagnostics)
```

---

## 4. Stage 3: IR Emission

**Class:** `IREmitter`
**Method:** `emit(intent: IntentResult, normalised_text: str) -> IRNode`

The emitter converts an `IntentResult` into a typed Intermediate Representation node.

### 4.1 IRNode Structure

```python
@dataclass
class IRNode:
    kind: IRNodeKind          # Enum: ASSIGN, ADD, CONDITIONAL, etc.
    result_type: HumanType    # The expected output type
    operands: dict[str, Any]  # Key-value pairs of operand data
    body: list[IRNode]        # Sub-nodes (for routines, loops, functions)
    else_body: list[IRNode]   # Else-branch nodes (for conditionals, catch/finally)
    source_text: str          # Original utterance for traceability
    explanation: str          # Human-readable description of what this node does
    poisoned: bool = False    # True if the node has been flagged as invalid
    poison_reason: str = ""   # Human-readable explanation of the error
    type_info: Any = None     # AlgebraicType (if industrial extensions loaded)
    error_info: Any = None    # Structured AuraError (if available)
```

### 4.2 Implicit Loop Detection

The emitter inspects the normalised text for iteration phrases:
- `every`, `each`, `all`, `of every`

When detected, the emitter generates a `MAP` node instead of a simple arithmetic node. For example:

```
multiply users.score of every user in users by 2
```

The emitter detects `of every` and `in users`, parses the field reference `users.score`, and produces:

```python
IRNode(
    kind=IRNodeKind.MAP,
    operands={
        "target": "users.score",
        "operation": "multiply",
        "operand": "2",
        "implicit_loop": True
    }
)
```

### 4.3 Conditional Parsing

The emitter extracts guard conditions from conditional statements:

```
if budget is greater than 1000, then display "Over budget", otherwise log "OK" to system
```

Parsed into:
- `guard_left`: `budget`
- `guard_op`: `>`
- `guard_right`: `1000`
- `then_text`: `display "Over budget"`
- `else_text`: `log "OK" to system`

---

## 5. Stage 4a: Semantic Safety

**Class:** `SemanticChecker`
**Method:** `check(node: IRNode) -> SafetyVerdict`

The semantic checker validates type compatibility before execution.

### 5.1 Type Compatibility Rules

The checker enforces these constraints:

| Operation | Required Operand Types | Error If |
|-----------|----------------------|----------|
| Arithmetic (Add, Subtract, Multiply, Divide) | Both operands must resolve to `NUMBER` | Either is `LABEL`, `FLAG`, or `MOMENT` |
| Aggregate (Sum, Average) | Target must be `ITEM_LIST` | Target is a scalar |
| Sort | Target must be `ITEM_LIST` | Target is not a collection |
| Map | Target must be `ITEM_LIST` or `TABLE` | Target is a scalar |

### 5.2 Node Poisoning

When a type violation is detected, the checker sets:
- `node.poisoned = True`
- `node.poison_reason = "human-readable explanation"`

The poisoned node is not executed in Stage 5. Instead, the executor returns a failed `ExecutionResult` containing the poison reason.

### 5.3 SafetyVerdict Structure

```python
@dataclass
class SafetyVerdict:
    is_safe: bool
    violations: list[str]      # Human-readable violation descriptions
    logic_verdict: LogicVerdict  # Result from Z3 check (Stage 4b)
```

---

## 6. Stage 4b: Logic Verification

**Module:** `aura_logic.py`
**Classes:** `FOLTranslator`, `ConsistencyChecker`

When the Z3 SMT solver is installed (`pip install z3-solver`), the compiler performs formal logic verification on conditional guards and comparison operations.

### 6.1 FOL Translation

The `FOLTranslator` converts Aura comparison expressions into Z3 symbolic assertions. Variables are mapped to Z3 `Real` or `Bool` types based on their `HumanType`:

- `NUMBER` → `z3.Real`
- `FLAG` → `z3.Bool`
- Other types → skipped (no Z3 representation)

### 6.2 Consistency Checking

The `ConsistencyChecker` accumulates assertions as the program is compiled. When a new conditional is encountered, it checks whether the combined assertion set is satisfiable:

- **SAT (satisfiable):** The constraints are consistent. Execution proceeds.
- **UNSAT (unsatisfiable):** There is a logical contradiction. The node is poisoned with a formal proof explanation.

### 6.3 Direct Assertion Checks

The checker also supports direct Z3 assertion testing via `check_assertion_directly(*assertions)`, used for scenarios like:

```python
# Can x = 5 AND x > 10 simultaneously?
x = Real("x")
verdict = checker.check_assertion_directly(x == 5, x > 10)
# verdict.is_consistent = False → CONTRADICTION PROVEN
```

### 6.4 LogicVerdict Structure

```python
@dataclass
class LogicVerdict:
    is_consistent: bool
    proof_method: str         # "z3_smt", "unsat_core", etc.
    explanation: str          # Human-readable
    counterexample: dict      # Witness values (if SAT)
```

---

## 7. Stage 5: Execution

**Class:** `PythonExecutor`
**Method:** `execute(node: IRNode) -> ExecutionResult`

The executor dispatches each IR node to a handler method based on `node.kind`. If the node is poisoned, execution is skipped immediately with a failed result.

### 7.1 Dispatch Table

The executor maps `IRNodeKind` to handler methods:

```python
# Data Creation
IRNodeKind.ASSIGN        → _exec_assign()
IRNodeKind.CREATE_LIST   → _exec_create_list()
IRNodeKind.CREATE_RECORD → _exec_create_record()
IRNodeKind.CREATE_TABLE  → _exec_create_table()

# Aggregation
IRNodeKind.SUM           → _exec_sum()
IRNodeKind.MEAN          → _exec_mean()
IRNodeKind.COUNT         → _exec_count()

# Collection Operations
IRNodeKind.FILTER        → _exec_filter()
IRNodeKind.MAP           → _exec_map()
IRNodeKind.SORT          → _exec_sort()

# Display & Mutation
IRNodeKind.SHOW          → _exec_show()
IRNodeKind.DELETE        → _exec_delete()

# Arithmetic
IRNodeKind.ADD           → _exec_add()        → _exec_binary_op(op=+)
IRNodeKind.SUBTRACT      → _exec_subtract()   → _exec_binary_op(op=-)
IRNodeKind.MULTIPLY      → _exec_multiply()   → _exec_binary_op(op=*)
IRNodeKind.DIVIDE        → _exec_divide()     → _exec_binary_op(op=/)

# Control Flow
IRNodeKind.COMPARE       → _exec_compare()
IRNodeKind.CONDITIONAL   → _exec_conditional()
IRNodeKind.UPDATE        → _exec_update()

# System Operations
IRNodeKind.LOGGING       → _exec_log()
IRNodeKind.DATABASE_QUERY → _exec_database()
IRNodeKind.HTTP_REQUEST  → _exec_http_request()
IRNodeKind.JSON_OP       → _exec_json()
IRNodeKind.FILE_IO       → _exec_file_io()
IRNodeKind.TIME          → _exec_time()

# Advanced Capabilities
IRNodeKind.DEFINE_ROUTINE  → _exec_define_routine()
IRNodeKind.INVOKE_ROUTINE  → _exec_invoke_routine()
IRNodeKind.IMPORT          → _exec_import()
IRNodeKind.ATTEMPT_CATCH   → _exec_attempt_catch()
IRNodeKind.ASYNC_RUN       → _exec_async_run()
IRNodeKind.ASYNC_WAIT      → _exec_async_wait()

# Industrial Control Flow (Phase 2)
IRNodeKind.WHILE_LOOP      → _exec_while_loop()
IRNodeKind.REPEAT_LOOP     → _exec_repeat_loop()
IRNodeKind.FOR_EACH_LOOP   → _exec_for_each_loop()
IRNodeKind.MATCH           → _exec_match()
IRNodeKind.DEFINE_FUNCTION → _exec_define_function()
IRNodeKind.INVOKE_FUNCTION → _exec_invoke_function()
IRNodeKind.LAMBDA          → _exec_lambda()
IRNodeKind.RETURN          → _exec_return()
IRNodeKind.BREAK           → _exec_break()
IRNodeKind.CONTINUE        → _exec_continue()
IRNodeKind.YIELD           → _exec_yield()
IRNodeKind.RAISE           → _exec_raise()
```

### 7.2 Expression Evaluation

The `_eval_expr(expr)` method resolves values:

1. Strip surrounding quotes → return literal string.
2. Check for dotted path (`user.name`) → look up parent variable, access dict key.
3. Look up variable name in state → return its value.
4. Try parsing as float → return numeric value.
5. Fallback → return raw string.

### 7.3 Implicit Parallelism

Map operations (`_exec_map`) use `concurrent.futures.ThreadPoolExecutor` to process list elements in parallel. Each list element is processed by a worker thread, and the results are collected in order.

### 7.4 Recursive Branch Execution

Conditional branches (`then_text`, `else_text`) are executed via a callback to `AuraCompiler.compile_and_execute()`. This allows branch bodies to contain any valid Aura statement, not just predefined operations. Branches containing `;` are split into multiple statements.

### 7.5 ExecutionResult Structure

```python
@dataclass
class ExecutionResult:
    success: bool
    value: Any = None          # The computed value
    output: str = ""           # Human-readable output string
    error: str = ""            # Error message (if success=False)
    node_kind: IRNodeKind      # Which IR node type produced this result
```

---

## 8. AuraState and Scope Management

**Class:** `AuraState`

### 8.1 Scope Stack

The state maintains a stack of scopes: `scopes: list[dict[str, Variable]]`. The first element is the global scope. Additional scopes are pushed when routines are invoked.

```python
state.push_scope()   # Enter routine: new local scope
state.pop_scope()    # Exit routine: destroy local variables
```

### 8.2 Variable Lookup

`state.lookup(name)` searches from the most recent scope backward to the global scope. The first match wins.

### 8.3 Variable Declaration

`state.declare(name, human_type, value=...)` writes to the **current** (most recent) scope. This is the only correct way to persist variables — direct assignment to `state.variables` writes to a transient merged dictionary and the change is lost.

### 8.4 The `variables` Property

`state.variables` returns a merged view of all scopes (global first, locals override). This is read-only for lookup purposes. Never assign to `state.variables[key]` directly.

### 8.5 Type Inference

`state.infer_type_from_name(name)` uses naming conventions to guess the type of a new variable. See the Human Types section in the User Guide for the full mapping table.

---

## 9. AuraCompiler Orchestration

**Class:** `AuraCompiler`

The compiler ties all five stages together.

### 9.1 Constructor

```python
AuraCompiler(enable_logic_checker=True, state=None)
```

Creates instances of `Normaliser`, `IntentParser`, `IREmitter`, `SemanticChecker`, and `PythonExecutor`. If `enable_logic_checker=True` and Z3 is installed, it also creates a `ConsistencyChecker`.

### 9.2 `compile_and_execute(utterance)`

Runs the full 5-stage pipeline on a single line. Returns an `ExecutionResult`.

### 9.3 `eval_script(script_text)`

Evaluates a multi-line script. Splits by newlines, skips comments and blank lines, and detects block structures. Supported block types:

| Block Opener | Closer | Description |
|-------------|--------|-------------|
| `if ...` (without `,` or `then`) | `finish` | Multi-line conditional with optional else |
| `while ...` | `finish` | Condition-based loop |
| `repeat N times` | `finish` | Fixed-count loop |
| `for each ... in ...` | `finish` | Collection iteration |
| `match ...` | `finish` | Pattern matching with `when`/`otherwise` |
| `define function ...` | `finish` | Function definition |
| `try` | `finish` | Try/Catch/Finally block |

Each block collects body lines between the opener and `finish`, joins them with ` ; ` separators, and compiles the combined statement.

### 9.4 Grammar Pre-Validation

When the `aura_grammar` module is available, `eval_script()` runs `validate_script()` before compilation. The grammar validator checks:

- **Block balance:** Every opener has a matching `finish`.
- **Nesting correctness:** Blocks don't interleave improperly.
- **Structural validity:** Well-formed `when`/`otherwise` clauses in `match` blocks.

Grammar errors are reported as diagnostics but don't prevent compilation — they serve as early warnings.

### 9.5 `compile_to_ir(utterance)`

Runs Stages 1–4 without executing. Returns `(IRNode, SafetyVerdict)`. Used for inspection and testing.

### 9.6 Recursive Callback

`self.executor.compiler_eval_callback = self.compile_and_execute` — this callback allows the executor to recursively compile and execute branch text in conditionals, loop bodies, and match arms.

---

## 10. Block Compilation Flow

### 10.1 Multi-line If Blocks

The `eval_script()` method detects multi-line `If` blocks:

1. A line starting with `if ` that doesn't contain `,` or `then` is treated as the start of a block.
2. Subsequent lines are collected until a `finish` line is encountered.
3. Lines starting with `else` or `otherwise` split the body into then-branch and else-branch.
4. The body lines are joined with ` ; ` separators.
5. The combined string is compiled as: `{condition}, then {body}` (with optional `, otherwise {else_body}`).

### 10.2 While Loop Blocks

1. A line starting with `while ` that doesn't contain `,` is the block opener.
2. Body lines are collected until `finish`.
3. The condition is re-evaluated before each iteration.
4. A 10,000-iteration safety cap prevents infinite loops.

### 10.3 Repeat Loop Blocks

1. A line matching `repeat N times` opens the block.
2. Body lines are collected until `finish`.
3. The body is executed exactly N times.

### 10.4 For Each Blocks

1. A line starting with `for each [item] in [collection]` opens the block.
2. Body lines are collected until `finish`.
3. For each element, the iteration variable is bound in a local scope.

### 10.5 Match Blocks

1. A line starting with `match [target]` opens the block.
2. Lines starting with `when [value] then [body]` define branches.
3. An optional `otherwise [body]` provides the default case.
4. `finish` closes the block.

### 10.6 Function Definition Blocks

1. A line starting with `define function [name] taking [params]` opens the block.
2. Body lines are collected until `finish`.
3. The function is stored in state with its parameter list and body.

### 10.7 Try/Catch/Finally Blocks

1. A line starting with `try` opens the block.
2. Lines between `try` and `catch` form the try-body.
3. Lines between `catch as [var]` and `finally` (or `finish`) form the catch-body.
4. Lines between `finally` and `finish` form the finally-body (always executed).

### 10.8 Routine Body Compilation

When `Define routine` is parsed, the IR emitter captures the block body as a list of IR nodes. When `Invoke routine` is executed:

1. A new scope is pushed.
2. The parameter variable is declared in the local scope.
3. Each body node is executed sequentially.
4. The last computed value is stored into the caller's target variable.
5. The local scope is popped.

### 10.9 Import Compilation

`Import "file.aura"` reads the file, creates a new `AuraCompiler` instance sharing the same `AuraState`, and calls `eval_script()` on the file contents. This means all variables and routines declared in the imported file become available in the caller's state.

### 10.10 Attempt/Catch Compilation

`Attempt to [statement]` creates a new `AuraCompiler` with `enable_logic_checker=False` and the current state. The attempt text is compiled and executed in this sub-compiler. If it fails, the `else_body` (fallback) nodes are executed instead.

---

*Created by **Arun Asok***
