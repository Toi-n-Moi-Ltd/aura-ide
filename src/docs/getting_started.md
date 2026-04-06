# Getting Started with Aura

Welcome to Aura! This guide will take you from installation to running your first Intent-Oriented application.

---

## 1. Installation

### Prerequisites

- **Python 3.10+** (required)
- **z3-solver** (optional — enables formal logic verification via Z3)

### Installing

Clone the repository and set up a virtual environment:

```bash
git clone https://github.com/aura-lang/aura.git
cd aura
python3 -m venv .venv
source .venv/bin/activate
pip install z3-solver   # optional but recommended
```

Verify your installation:
```bash
python aura.py version
```

---

## 2. Bootstrapping Your First Project

Aura is an ecosystem, not just a compiler. To ensure uniform project structure, Aura relies on the CLI to bootstrap codebases.

Create a new directory for your service:
```bash
python aura.py new billing_service
cd billing_service
```

### Understanding the Boilerplate
Your project directory now contains:
- `aura.toml`: The configuration manifest defining version constraints, entry points, and module dependencies.
- `src/main.aura`: The primary application entry point.
- `tests/`: A scaffolded directory specifically designed for evaluating your logic.

---

## 3. Writing Your First Aura Script

Open `src/main.aura` in your editor. Unlike C++ or Python, Aura scripts are structured conversational intents.

```text
# src/main.aura

Log "Initializing Billing Service..." to system.

Create a variable called "base_cost" with 150.
Create a variable called "tax_rate" with 0.08.

Calculate the product of base_cost and tax_rate into tax_amount.
Calculate the sum of base_cost and tax_amount into final_total.

If final_total is greater than 160, display "Premium Tier Reached!".
Show me final_total.
```

---

## 4. Running Your Application

You execute Aura scripts using the integrated standard runner. The runner completely encapsulates memory evaluation and compiler generation.

```bash
python aura.py run src/main.aura
```

### Expected Output
```text
Premium Tier Reached!
162.0
```
*(You will also find `Initializing Billing Service...` gracefully preserved inside your internal `.aura_logs` stream, preventing it from polluting `stdout`).*

---

## 5. The REPL: Interactive State Exploration

While building complex semantic mapping tasks, it helps to test statements line by line. Start the REPL (Read-Evaluate-Print Loop):

```bash
python aura.py repl
```

The REPL features **readline integration** with tab-completion for keywords, meta-commands, and declared variables. Command history is saved to `~/.aura_history` and persists across sessions.

Inside the REPL, state is preserved entirely between executions:
```text
aura❯ Create a list called "temperatures" with 72, 75, 78.
  ✓ Created
aura❯ Calculate the average of temperatures into baseline.
  ✓ baseline = 75.0
aura❯ :type baseline
  baseline: NUMBER = 75.0
aura❯ Show me baseline.
  ✓ 📋 baseline = 75.0  [NUMBER]
```

Type `:help` to see all available meta-commands, including `:ir` for pipeline inspection and `:time` for execution timing. See the **[CLI Reference](cli_reference.md)** for full details.

---

## Next Steps

You've successfully authored your first intents!

- Read the **[User Guide](user_guide.md)** to understand dynamic human typing, loops, functions, and pattern matching.
- Read the **[Standard Library](standard_library.md)** to see built-in operators available for complex logic manipulation.
- Read the **[CLI Reference](cli_reference.md)** for the full command-line interface, REPL meta-commands, and developer tooling.
- Read the **[Training Manual](training_manual.md)** for a structured lesson-by-lesson walkthrough.
- Read the **[Best Practices](best_practices.md)** to write clean, maintainable Aura programs.
- Read the **[Contributing Guide](contributing.md)** to learn how to add new intents and extend the language.

---

*Created by **Arun Asok***
