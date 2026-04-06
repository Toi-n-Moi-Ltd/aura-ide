# Contributing to Aura

**Author: Arun Asok**

Thank you for your interest in contributing to Aura! This guide explains the project's architecture and the process for adding new language features.

---

## 1. Project Organization

The codebase is split across several modules:

| File | Purpose |
|------|---------|
| `aura_core.py` | Core compiler: Normaliser, IntentParser, IREmitter, SemanticChecker, PythonExecutor |
| `aura_types.py` | Algebraic type system: unification, subtyping, parameterized types |
| `aura_env.py` | Lexical environment chain: closures, scoping, bindings |
| `aura_errors.py` | Structured error taxonomy: severity levels, error codes, source locations |
| `aura_grammar.py` | Grammar pre-validator: block balance, nesting, structural checks |
| `aura_logic.py` | Z3-based formal logic verification: FOL translation, consistency checking |
| `aura.py` | CLI entry point: `run`, `repl`, `new`, `init`, `add`, `remove`, `deps`, `test`, `profile`, `debug`, `lsp`, `version` |

### Five-Stage Pipeline

Every statement flows through five stages:

1. **Normaliser** — Canonicalises English input (synonyms, whitespace, dotted paths).
2. **IntentParser** — Scores against registered `IntentSpec` definitions, selects best match.
3. **IREmitter** — Converts intent result into a typed `IRNode`.
4. **SemanticChecker** — Validates type compatibility, poisons invalid nodes.
5. **PythonExecutor** — Dispatches IR nodes to handler methods.

When industrial extensions are available (`aura_types`, `aura_env`, `aura_errors`, `aura_grammar`), the compiler gains algebraic type annotations, lexical scoping, structured errors, and grammar pre-validation.

---

## 2. Adding a New Intent (Language Command)

To add a new command (for example, `ReadFile`), you must define the translation pipeline across all five stages.

### Step A: Define the IR Node Kind

In `aura_core.py`, find the `IRNodeKind` enum and add your node identifier:

```python
class IRNodeKind(Enum):
    # ... existing entries ...
    READ_FILE = auto()   # "Read file 'config.json' into settings"
```

### Step B: Create an Intent Specification

In the `IntentParser` class, find the `_default_intents()` method. Add a new `IntentSpec`:

```python
IntentSpec(
    name="ReadFile",
    keywords={"read", "file", "load", "content"},
    patterns=[
        re.compile(r"read\s+file\s+(.+)\s+into\s+(.+)")
    ],
    required_context=[],
    produces_type=HumanType.LABEL,
)
```

**Key rules:**
- Use word-boundary regex (`\b`) to prevent substring false positives.
- The `keywords` set should not overlap heavily with existing intents — check the ambiguity band.
- Set `produces_type` to the Human Type your intent's result will carry.

### Step C: Add an Emitter Method

In the `IREmitter` class, add a method that converts the `IntentResult` into an `IRNode`:

```python
def _emit_read_file(self, result: IntentResult, normalised: str) -> IRNode:
    file_path = result.matches[0].strip().strip('"').strip("'")
    target_var = result.matches[1].strip()
    return IRNode(
        kind=IRNodeKind.READ_FILE,
        result_type=HumanType.LABEL,
        operands={"action": "read", "file": file_path, "target": target_var},
        source_text=normalised,
        explanation=f"Read file '{file_path}' into variable '{target_var}'",
    )
```

Then register it in the emitter's dispatch dict:

```python
self._emitters["ReadFile"] = self._emit_read_file
```

### Step D: Add an Executor Handler

In the `PythonExecutor` class, add the handler method:

```python
def _exec_read_file(self, node: IRNode) -> ExecutionResult:
    file_path = node.operands.get("file", "")
    target = node.operands.get("target", "")

    with open(file_path, "r") as f:
        data = f.read()

    self.state.declare(target, HumanType.LABEL, value=data)
    return ExecutionResult(success=True, value=data, node_kind=node.kind)
```

Then register it in the executor's dispatch dict:

```python
self._handlers[IRNodeKind.READ_FILE] = self._exec_read_file
```

### Step E: Add Semantic Safety Rules (Optional)

If your intent has type constraints, add a check in `SemanticChecker._check_node()`:

```python
if node.kind == IRNodeKind.READ_FILE:
    target = node.operands.get("target", "")
    # Ensure target name doesn't conflict, etc.
```

---

## 3. Adding a New Block Type

If your intent needs multi-line block support (`opener...finish`), modify `eval_script()` in the `AuraCompiler` class:

1. Add a detection condition for your opener (e.g., `lower.startswith("readblock")`).
2. Collect body lines until `finish`.
3. Join body lines with ` ; ` and construct the combined statement.

See the existing block handlers (`while`, `repeat`, `for each`, `match`, `define function`, `try`) in `eval_script()` for examples.

---

## 4. Testing

### Running the test suite

Unit tests (via pytest):

```bash
python -m pytest test_aura_core.py -v
```

Integration tests (via the Aura test runner):

```bash
python aura.py test --dir tests
```

The Aura test runner finds all `test_*.aura` files in the specified directory, compiles and executes each, and reports pass/fail results.

### Writing tests

Tests should follow the existing pattern in `test_aura_core.py`:

```python
def test_read_file(compiler, tmp_path):
    test_file = tmp_path / "test.txt"
    test_file.write_text("hello world")

    result = compiler.compile_and_execute(f'Read file "{test_file}" into content.')
    assert result.success
    assert result.value == "hello world"
```

### Ambiguity testing

When adding a new intent, always verify it doesn't create ambiguity with existing intents:

```python
def test_read_file_no_ambiguity(compiler):
    """Ensure ReadFile doesn't collide with other file intents."""
    node, verdict = compiler.compile_to_ir('Read file "test.txt" into data.')
    assert not node.poisoned
    assert node.kind == IRNodeKind.READ_FILE
```

### REPL-based debugging

Use the REPL's `:ir` meta-command to quickly inspect how a new intent is parsed without writing a test:

```
aura❯ :ir Read file "test.txt" into data.
  Normalised:  read file "test.txt" into data.
  Intent:     ReadFile (95%)
  IR Kind:    READ_FILE
  ...
```

---

## 5. Pull Request Checklist

Before submitting:

- [ ] New `IRNodeKind` entry added
- [ ] `IntentSpec` defined with keywords and patterns
- [ ] Emitter method added and registered
- [ ] Executor handler added and registered
- [ ] Semantic safety rules added (if applicable)
- [ ] Unit tests pass: `python -m pytest test_aura_core.py -v`
- [ ] Integration tests pass: `python aura.py test --dir tests`
- [ ] No ambiguity regressions with existing intents
- [ ] Documentation updated in `docs/language_reference.md` and `docs/user_guide.md`

---

*Created by **Arun Asok***
