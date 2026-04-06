/**
 * Dev API Server — mirrors Electron IPC for browser-mode development.
 * Started automatically by the 'dev' script alongside Vite.
 */
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3456;

function getAuraDir() {
  return path.join(__dirname, '..', 'Aura Language');
}

function getAuraScript() {
  return path.join(getAuraDir(), 'aura.py');
}

// POST /api/run — execute an Aura script
app.post('/api/run', (req, res) => {
  const { scriptContent, pythonPath } = req.body;
  const pyBinary = pythonPath && pythonPath.trim() !== '' ? pythonPath : 'python3';
  const auraDir = getAuraDir();
  const auraScriptPath = getAuraScript();

  if (!fs.existsSync(auraScriptPath)) {
    return res.json({ code: -1, output: '', error: 'Cannot find aura.py at: ' + auraScriptPath });
  }

  const tempFile = path.join(os.tmpdir(), `temp_run_${Date.now()}.aura`);
  fs.writeFileSync(tempFile, scriptContent);

  const child = spawn(pyBinary, [auraScriptPath, 'run', tempFile], { cwd: auraDir });

  let stdout = '';
  let stderr = '';

  child.stdout.on('data', (data) => { stdout += data.toString(); });
  child.stderr.on('data', (data) => { stderr += data.toString(); });

  child.on('close', (code) => {
    try { fs.unlinkSync(tempFile); } catch (_) {}
    res.json({ code, output: stdout, stderr });
  });

  child.on('error', (err) => {
    try { fs.unlinkSync(tempFile); } catch (_) {}
    res.json({ code: -1, output: '', error: err.message });
  });
});

// POST /api/inspect — run compiler pipeline inspection
app.post('/api/inspect', (req, res) => {
  const { statement, pythonPath } = req.body;
  const pyBinary = pythonPath && pythonPath.trim() !== '' ? pythonPath : 'python3';
  const auraDir = getAuraDir();
  const auraScriptPath = getAuraScript();

  if (!fs.existsSync(auraScriptPath)) {
    return res.json({ success: false, error: 'Cannot find aura.py at: ' + auraScriptPath });
  }

  const child = spawn(pyBinary, [auraScriptPath, 'inspect', statement], { cwd: auraDir });

  let stdout = '';
  let stderr = '';

  child.stdout.on('data', (data) => { stdout += data.toString(); });
  child.stderr.on('data', (data) => { stderr += data.toString(); });

  child.on('close', (code) => {
    if (code === 0 && stdout.trim()) {
      try {
        const result = JSON.parse(stdout.trim());
        res.json({ success: true, data: result });
      } catch (_) {
        res.json({ success: false, error: 'Failed to parse pipeline output: ' + stdout.substring(0, 500) });
      }
    } else {
      res.json({ success: false, error: stderr || `Process exited with code ${code}` });
    }
  });

  child.on('error', (err) => {
    res.json({ success: false, error: err.message });
  });
});

app.listen(PORT, () => {
  console.log(`⚡ Aura Dev API running on http://localhost:${PORT}`);
});
