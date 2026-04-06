/**
 * Aura API bridge — uses Electron IPC when available, falls back to
 * the dev HTTP server (proxied via Vite at /api).
 */

interface RunResult {
  code: number;
  output: string;
  stderr?: string;
  error?: string;
}

interface InspectResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getElectronAPI(): any {
  // @ts-ignore
  return window.electronAPI;
}

export function isElectron(): boolean {
  return !!getElectronAPI();
}

/**
 * Run an Aura script and stream output via callbacks.
 */
export async function runAuraScript(
  opts: { scriptContent: string; pythonPath: string },
  onStdout: (data: string) => void,
  onStderr: (data: string) => void,
): Promise<{ code: number }> {
  const api = getElectronAPI();

  if (api) {
    // Electron path
    api.removeStreamListeners();
    api.onStreamOut(onStdout);
    api.onStreamErr(onStderr);
    const result = await api.runAuraScript(opts);
    return { code: result.code };
  }

  // Web fallback — HTTP POST
  const res = await fetch('/api/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(opts),
  });
  const data: RunResult = await res.json();

  if (data.error) {
    onStderr(data.error);
    return { code: -1 };
  }
  if (data.output) onStdout(data.output);
  if (data.stderr) onStderr(data.stderr);
  return { code: data.code };
}

/**
 * Inspect a single Aura statement through the 5-stage pipeline.
 */
export async function compileInspect(
  opts: { statement: string; pythonPath: string },
): Promise<InspectResult> {
  const api = getElectronAPI();

  if (api?.compileInspect) {
    return api.compileInspect(opts);
  }

  // Web fallback — HTTP POST
  const res = await fetch('/api/inspect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(opts),
  });
  return res.json();
}
