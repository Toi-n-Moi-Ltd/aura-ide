const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: 'Aura IDE',
    titleBarStyle: 'hiddenInset',
    vibrancy: 'under-window',
    backgroundColor: '#0a0e1a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // check if dev or prod
  const isDev = process.env.NODE_ENV === 'development';

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Resolve Aura directory
function getAuraDir() {
  return path.join(__dirname, '..', 'Aura Language');
}

function getAuraScript() {
  return path.join(getAuraDir(), 'aura.py');
}

// IPC Handler: Run Aura File
ipcMain.handle('run-aura-script', async (event, { scriptContent, pythonPath }) => {
  return new Promise((resolve) => {
    const fs = require('fs');
    const os = require('os');
    const tempFile = path.join(os.tmpdir(), `temp_run_${Date.now()}.aura`);
    fs.writeFileSync(tempFile, scriptContent);

    const pyBinary = pythonPath && pythonPath.trim() !== '' ? pythonPath : 'python3';
    const auraDir = getAuraDir();
    const auraScriptPath = getAuraScript();
    
    if (!fs.existsSync(auraScriptPath)) {
      event.sender.send('run-stream-err', 'Cannot find aura.py at: ' + auraScriptPath);
      resolve({ code: -1, output: '' });
      return;
    }
    
    const child = spawn(pyBinary, [auraScriptPath, 'run', tempFile], { cwd: auraDir });

    let output = '';
    
    child.stdout.on('data', (data) => {
      output += data.toString();
      event.sender.send('run-stream-out', data.toString());
    });

    child.stderr.on('data', (data) => {
      output += data.toString();
      event.sender.send('run-stream-err', data.toString());
    });

    child.on('close', (code) => {
      try { fs.unlinkSync(tempFile); } catch (e) {}
      resolve({ code, output });
    });
    
    child.on('error', (err) => {
      event.sender.send('run-stream-err', err.message + '\n(Make sure Aura is installed globally!)');
      resolve({ code: -1, output: err.message });
    });
  });
});

// IPC Handler: Compile Inspect (Pipeline Visualizer)
ipcMain.handle('compile-inspect', async (event, { statement, pythonPath }) => {
  return new Promise((resolve) => {
    const fs = require('fs');
    const pyBinary = pythonPath && pythonPath.trim() !== '' ? pythonPath : 'python3';
    const auraDir = getAuraDir();
    const auraScriptPath = getAuraScript();
    
    if (!fs.existsSync(auraScriptPath)) {
      resolve({ success: false, error: 'Cannot find aura.py at: ' + auraScriptPath });
      return;
    }
    
    const child = spawn(pyBinary, [auraScriptPath, 'inspect', statement], { cwd: auraDir });

    let stdout = '';
    let stderr = '';
    
    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      if (code === 0 && stdout.trim()) {
        try {
          const result = JSON.parse(stdout.trim());
          resolve({ success: true, data: result });
        } catch (e) {
          resolve({ success: false, error: 'Failed to parse pipeline output: ' + stdout.substring(0, 500) });
        }
      } else {
        resolve({ success: false, error: stderr || `Process exited with code ${code}` });
      }
    });
    
    child.on('error', (err) => {
      resolve({ success: false, error: err.message });
    });
  });
});
