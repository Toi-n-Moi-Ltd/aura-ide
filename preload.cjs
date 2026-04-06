const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Run an Aura script file
  runAuraScript: (data) => ipcRenderer.invoke('run-aura-script', data),
  onStreamOut: (callback) => ipcRenderer.on('run-stream-out', (_event, value) => callback(value)),
  onStreamErr: (callback) => ipcRenderer.on('run-stream-err', (_event, value) => callback(value)),
  removeStreamListeners: () => {
    ipcRenderer.removeAllListeners('run-stream-out');
    ipcRenderer.removeAllListeners('run-stream-err');
  },
  // Compile-inspect: inspect the 5-stage pipeline for a single statement
  compileInspect: (data) => ipcRenderer.invoke('compile-inspect', data),
});
