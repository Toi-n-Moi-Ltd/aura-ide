# Aura CLI Reference

**Author: Arun Asok**

The Aura command-line interface is provided by `aura.py`. It handles script execution, the interactive REPL, project scaffolding, package management, testing, profiling, debugging, and language server integration.

---

## Usage

```bash
python aura.py <command> [arguments]
```

---

## Commands

### `run <filename>`

Executes an Aura script file.

```bash
python aura.py run my_program.aura
```

**Behaviour:**
1. Reads the file as UTF-8.
2. Creates an `AuraCompiler` instance with logic checking enabled.
3. Calls `compiler.eval_script(file_contents)`.
4. Each line is processed through the full 5-stage pipeline.
5. Results are printed to stdout. Failures show the `✗` prefix with the relevant error or poison message.

**Exit codes:**
- `0`: All statements executed successfully (or were skipped as poisoned).
- `1`: File not found or unrecoverable error.

---

### `repl`

Starts the interactive Read-Eval-Print Loop with professional developer tooling.

```bash
python aura.py repl
```

**Behaviour:**
- Creates a persistent `AuraCompiler` whose state survives across statements.
- Prompts with `aura❯ ` (colour-coded cyan).
- Each line is compiled and executed immediately.
- Results and errors are printed with `✓`/`✗` indicators.
- Type `exit` or `quit` to leave.
- Supports multi-line blocks (`If`, `While`, `Repeat`, `For each`, `Match`, `Define function`, `Try` — type each line, then type `finish`).

#### Readline Integration

The REPL uses GNU `readline` (or macOS `libedit`) for:
- **Tab completion** of Aura keywords, meta-commands, and live variables/routines declared in the session.
- **Arrow keys** for line editing and history navigation.
- **Persistent history** saved to `~/.aura_history` across sessions.

#### Meta-Commands

Meta-commands start with `:` and provide development tools without affecting program state:

| Command | Description |
|-----------------|-------------------------------------------------|
| `:help` | Show all available meta-commands |
| `:type <var>` | Show a variable's Human Type and current value |
| `:state` | Dump all variables and routines in scope |
| `:clear` | Reset all compiler state (variables, routines, functions) |
| `:history` | Show the last 20 commands entered |
| `:ir <stmt>` | Inspect the full compilation pipeline for a statement without executing it |
| `:time <stmt>` | Execute a statement with sub-millisecond precision timing |

#### `:ir` — Pipeline Inspection

The `:ir` command runs Stages 1–3 (Normalisation → Intent Scoring → IR Emission) and displays results without execution:

```
aura❯ :ir Assign 500 to budget.
  Normalised:  assign 500 to budget.
  Intent:     Assign (95%)
  IR Kind:    ASSIGN
  Type:       NUMBER
  Operands:
    target: budget
    value_expr: 500
```

#### `:time` — Execution Timing

The `:time` command executes a statement and reports the elapsed time:

```
aura❯ :time Sum all prices.
  ✓ sum = 150.0
  ⏱  0.42ms
```

#### Syntax Highlighting

The REPL applies colour-coded output for variable assignments and results.

**Session state:** Variables, routines, functions, and database connections persist for the duration of the session.

---

### `new <project_name>`

Scaffolds a new Aura project directory.

```bash
python aura.py new my_project
```

**Generated structure:**

```
my_project/
├── aura.toml              # Project configuration
├── src/
│   └── main.aura          # Entry point
├── tests/
│   └── test_example.aura  # Example test file
```

**`aura.toml` contents:**

```toml
[project]
name = "my_project"
version = "0.1.0"
author = ""
entry = "src/main.aura"
```

---

### `init`

Initializes an `aura.toml` file in the current directory. The project name defaults to the directory name. Creates a `src/` directory if it doesn't exist.

```bash
python aura.py init
```

---

### `add <package>`

Adds a dependency to the project's `aura.toml` manifest.

```bash
python aura.py add utils
python aura.py add math_helpers>=1.0.0
```

**Behaviour:** Parses version constraints (e.g., `>=1.0.0`) from the package spec. Defaults to `*` (any version) if no constraint is provided.

---

### `remove <package>`

Removes a dependency from the project's `aura.toml` manifest.

```bash
python aura.py remove utils
```

---

### `deps`

Displays the project's dependency tree.

```bash
python aura.py deps
```

**Example output:**

```
📦 my_project v0.1.0
  ├── utils *
  └── math_helpers >=1.0.0
```

---

### `test`

Runs all `.aura` test files in the test directory.

```bash
python aura.py test
python aura.py test --dir custom_tests
```

**Options:**
- `--dir <path>`: Specify the test directory (default: `tests/`)

**Behaviour:** Finds all files matching `test_*.aura` in the directory, compiles and executes each one, and reports pass/fail results.

**Example output:**

```
  ✓ test_arithmetic.aura
  ✓ test_conditionals.aura
  ✗ test_edge_cases.aura: Type mismatch

✗ 2/3 tests passed.
```

---

### `profile <filename>`

Profiles an Aura script for performance analysis.

```bash
python aura.py profile my_program.aura
```

**Requires:** `aura_profiler` module.

---

### `debug <filename>`

Runs an Aura script in debug mode with step-through capabilities.

```bash
python aura.py debug my_program.aura
```

**Requires:** `aura_debugger` module.

---

### `lsp`

Starts the Aura Language Server Protocol server for editor integration.

```bash
python aura.py lsp
python aura.py lsp --tcp --port 2087
```

**Options:**
- `--tcp`: Use TCP transport instead of stdio (useful for debugging).
- `--port <n>`: TCP port number (default: `2087`).

**Requires:** `pygls` package (`pip install pygls`).

---

### `version`

Prints the Aura version string.

```bash
python aura.py version
```

```
Aura Language Platform v1.0.0. Author: Arun Asok
```

---

## Command Summary

| Command | Description |
|---------|-------------|
| `repl` | Start the interactive REPL |
| `run <file>` | Execute a script |
| `new <name>` | Create a new project |
| `init` | Initialize in current directory |
| `add <pkg>` | Add a dependency |
| `remove <pkg>` | Remove a dependency |
| `deps` | Show dependency tree |
| `test` | Run test suite |
| `profile <file>` | Profile a script |
| `debug <file>` | Debug a script |
| `lsp` | Start language server |
| `version` | Print version |

---

## Environment

### Python Version

Aura requires Python 3.10 or later.

### Dependencies

- **Required:** None (stdlib only for core operations).
- **Optional:** `z3-solver` — enables formal logic verification at Stage 4b.
- **Optional:** `pygls` — required for the Language Server Protocol server.
- **Optional:** `readline` — automatically used on Linux/macOS for REPL tab-completion and history (built-in on most systems).

### Log File

All `Log` statements write to `.aura_logs` in the current working directory. The file is created if it doesn't exist, and appended to on subsequent runs.

### REPL History File

The REPL saves command history to `~/.aura_history`. History persists across sessions and can be navigated with the up/down arrow keys.

---

## Examples

### Run a simple script

```bash
python aura.py run examples/hello.aura
```

### Interactive session with meta-commands

```bash
$ python aura.py repl
╔══════════════════════════════════════════╗
║  Aura Language Platform v1.0.0           ║
║  Author: Arun Asok                       ║
╚══════════════════════════════════════════╝
Type 'exit' to quit. ':help' for commands. Tab for autocomplete.

aura❯ Assign 100 to x.
  ✓ x = 100.0
aura❯ Add 50 to x.
  ✓ Added 50.0 to 'x' → 150.0
aura❯ :type x
  x: NUMBER = 150.0
aura❯ :ir Show me x.
  Normalised:  show me x.
  Intent:     Show (95%)
  IR Kind:    SHOW
  Type:       NUMBER
  Operands:
    target: x
aura❯ :time Show me x.
  ✓ 📋 x = 150.0  [NUMBER]
  ⏱  0.28ms
aura❯ exit
Goodbye.
```

### Manage a project

```bash
python aura.py new invoice_processor
cd invoice_processor
python aura.py add math_helpers
python aura.py deps
python aura.py run src/main.aura
python aura.py test
```

---

*Created by **Arun Asok***
