import { useState, useRef, useEffect, useCallback } from 'react';
import './App.css';
import AuraEditor from './components/AuraEditor';
import AuraDocs from './components/AuraDocs';
import CompilerPanel from './components/CompilerPanel';
import { runAuraScript } from './auraApi';

const DEFAULT_CODE = `// Welcome to Aura IDE — Intent-Oriented Programming
// Try writing natural language statements below:

Set greeting to "Hello, Aura!"
Display greeting

Create a list called colors with "emerald", "cyan", "violet"
Display colors

Set x to 42
Set y to 18
Calculate the sum of x and y
Display "The answer is" and the sum of x and y

If x is greater than 10 then display "x is large"
`;

type Panel = 'editor' | 'compiler' | 'docs' | 'settings';

interface NavItem {
  id: Panel;
  icon: string;
  label: string;
  shortcut: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'editor', icon: '⌘', label: 'Editor', shortcut: '⌘1' },
  { id: 'compiler', icon: '◎', label: 'Compiler', shortcut: '⌘2' },
  { id: 'docs', icon: '📖', label: 'Docs', shortcut: '⌘3' },
  { id: 'settings', icon: '⚙', label: 'Settings', shortcut: '⌘4' },
];

export default function App() {
  const [activePanel, setActivePanel] = useState<Panel>('editor');
  const [code, setCode] = useState(DEFAULT_CODE);
  const [consoleOutput, setConsoleOutput] = useState<Array<{ type: 'stdout' | 'stderr' | 'system'; text: string }>>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [pythonPath, setPythonPath] = useState('python3');
  const [consoleSplit, setConsoleSplit] = useState(280);
  const consoleRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  // Auto-scroll console
  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [consoleOutput]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.key === '1') { e.preventDefault(); setActivePanel('editor'); }
        if (e.key === '2') { e.preventDefault(); setActivePanel('compiler'); }
        if (e.key === '3') { e.preventDefault(); setActivePanel('docs'); }
        if (e.key === '4') { e.preventDefault(); setActivePanel('settings'); }
        if (e.key === 'Enter') { e.preventDefault(); runCode(); }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, pythonPath]);

  const addOutput = useCallback((type: 'stdout' | 'stderr' | 'system', text: string) => {
    setConsoleOutput(prev => [...prev, { type, text }]);
  }, []);

  const runCode = useCallback(async () => {
    if (isRunning) return;
    setIsRunning(true);
    setConsoleOutput([]);
    addOutput('system', `▶ Running Aura script…\n`);

    try {
      const result = await runAuraScript(
        { scriptContent: code, pythonPath },
        (data: string) => addOutput('stdout', data),
        (data: string) => addOutput('stderr', data),
      );
      addOutput('system', `\n— Process exited with code ${result.code} —`);
    } catch (e: unknown) {
      addOutput('stderr', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setIsRunning(false);
    }
  }, [code, pythonPath, isRunning, addOutput]);

  // Console resize handler
  const onResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    const startY = e.clientY;
    const startHeight = consoleSplit;

    const onMove = (ev: MouseEvent) => {
      if (!isDragging.current) return;
      const delta = startY - ev.clientY;
      setConsoleSplit(Math.max(100, Math.min(500, startHeight + delta)));
    };

    const onUp = () => {
      isDragging.current = false;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [consoleSplit]);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', background: '#0a0e1a' }}>
      {/* ── Sidebar ── */}
      <div className="glass-strong" style={{
        width: 60,
        minWidth: 60,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        borderRight: '1px solid rgba(255,255,255,0.04)',
        zIndex: 10,
      }}>
        {/* Logo */}
        <div className="drag-region" style={{
          width: '100%',
          padding: '18px 0 14px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <div className="no-drag" style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: 'linear-gradient(135deg, #10b981, #06b6d4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            fontWeight: 800,
            color: '#0a0e1a',
            boxShadow: '0 0 20px rgba(16, 185, 129, 0.2)',
          }}>
            A
          </div>
        </div>

        {/* Nav items */}
        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 4 }}>
          {NAV_ITEMS.map(item => {
            const isActive = activePanel === item.id;
            return (
              <div key={item.id} className="tooltip-wrapper no-drag" data-tooltip={`${item.label} (${item.shortcut})`}>
                <button
                  onClick={() => setActivePanel(item.id)}
                  style={{
                    width: 40,
                    height: 40,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 18,
                    background: isActive ? 'rgba(16, 185, 129, 0.12)' : 'transparent',
                    border: 'none',
                    borderRadius: 10,
                    cursor: 'pointer',
                    color: isActive ? '#34d399' : '#64748b',
                    transition: 'all 0.2s',
                    position: 'relative',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                      e.currentTarget.style.color = '#e2e8f0';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#64748b';
                    }
                  }}
                >
                  {isActive && (
                    <div style={{
                      position: 'absolute',
                      left: -10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 3,
                      height: 20,
                      borderRadius: '0 2px 2px 0',
                      background: '#10b981',
                      boxShadow: '0 0 8px rgba(16, 185, 129, 0.5)',
                    }} />
                  )}
                  {item.icon}
                </button>
              </div>
            );
          })}
        </nav>

        {/* Version badge */}
        <div style={{
          padding: '12px 0 16px',
          fontSize: 9,
          color: '#334155',
          fontWeight: 600,
          letterSpacing: '0.05em',
          textAlign: 'center',
        }}>
          v3.0
        </div>
      </div>

      {/* ── Main Content ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <div className="glass drag-region" style={{
          height: 44,
          minHeight: 44,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          borderBottom: '1px solid rgba(255,255,255,0.04)',
        }}>
          <div className="no-drag" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9' }}>
              {NAV_ITEMS.find(n => n.id === activePanel)?.label || 'Editor'}
            </span>
            <span style={{
              fontSize: 10,
              padding: '2px 8px',
              borderRadius: 10,
              background: 'rgba(16, 185, 129, 0.1)',
              color: '#34d399',
              fontWeight: 600,
            }}>
              Aura v3.0.0
            </span>
          </div>
          
          <div className="no-drag" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {activePanel === 'editor' && (
              <button
                onClick={runCode}
                disabled={isRunning}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 14px',
                  fontSize: 12,
                  fontWeight: 600,
                  background: isRunning ? 'rgba(16, 185, 129, 0.1)' : 'linear-gradient(135deg, #10b981, #059669)',
                  color: isRunning ? '#64748b' : 'white',
                  border: 'none',
                  borderRadius: 6,
                  cursor: isRunning ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s',
                  boxShadow: isRunning ? 'none' : '0 2px 8px rgba(16, 185, 129, 0.2)',
                }}
              >
                <span>{isRunning ? '⟳' : '▶'}</span>
                <span>{isRunning ? 'Running…' : 'Run'}</span>
                {!isRunning && <span style={{ fontSize: 10, opacity: 0.7 }}>⌘↵</span>}
              </button>
            )}
          </div>
        </div>

        {/* Gradient accent line */}
        <div className="gradient-accent" style={{ height: 2, minHeight: 2 }} />

        {/* Panel Content */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {activePanel === 'editor' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              {/* Editor */}
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <AuraEditor value={code} onChange={setCode} />
              </div>

              {/* Resize handle */}
              <div
                onMouseDown={onResizeStart}
                style={{
                  height: 6,
                  minHeight: 6,
                  cursor: 'row-resize',
                  background: 'rgba(255,255,255,0.02)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(16, 185, 129, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
              >
                <div style={{ width: 40, height: 2, borderRadius: 1, background: 'rgba(255,255,255,0.08)' }} />
              </div>

              {/* Console */}
              <div className="glass-subtle" style={{
                height: consoleSplit,
                minHeight: 100,
                maxHeight: 500,
                display: 'flex',
                flexDirection: 'column',
                borderTop: '1px solid rgba(255,255,255,0.04)',
              }}>
                {/* Console header */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 14px',
                  borderBottom: '1px solid rgba(255,255,255,0.04)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8' }}>Console</span>
                    {consoleOutput.length > 0 && (
                      <span style={{
                        fontSize: 9,
                        padding: '1px 6px',
                        borderRadius: 8,
                        background: 'rgba(255,255,255,0.04)',
                        color: '#64748b',
                        fontWeight: 600,
                      }}>
                        {consoleOutput.length}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setConsoleOutput([])}
                    style={{
                      fontSize: 10,
                      padding: '2px 8px',
                      background: 'transparent',
                      border: '1px solid rgba(255,255,255,0.06)',
                      borderRadius: 4,
                      color: '#64748b',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; e.currentTarget.style.color = '#94a3b8'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#64748b'; }}
                  >
                    Clear
                  </button>
                </div>

                {/* Console output */}
                <div
                  ref={consoleRef}
                  style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '8px 14px',
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 12,
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {consoleOutput.length === 0 ? (
                    <span style={{ color: '#334155', fontStyle: 'italic' }}>
                      Press ⌘↵ or click Run to execute your Aura script…
                    </span>
                  ) : (
                    consoleOutput.map((line, i) => (
                      <div
                        key={i}
                        style={{
                          color: line.type === 'stdout' ? '#e2e8f0'
                            : line.type === 'stderr' ? '#f87171'
                            : '#64748b',
                          fontStyle: line.type === 'system' ? 'italic' : 'normal',
                        }}
                      >
                        {line.text}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {activePanel === 'compiler' && <CompilerPanel />}
          {activePanel === 'docs' && <AuraDocs />}

          {activePanel === 'settings' && (
            <div className="animate-fade-in" style={{ padding: '32px 36px', maxWidth: 600 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#f1f5f9', margin: '0 0 6px' }}>Settings</h2>
              <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 28px' }}>Configure your Aura IDE environment</p>

              {/* Python Path */}
              <div style={{ marginBottom: 24 }}>
                <label style={{
                  display: 'block',
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#94a3b8',
                  marginBottom: 8,
                  letterSpacing: '0.03em',
                }}>
                  Python Binary Path
                </label>
                <input
                  type="text"
                  value={pythonPath}
                  onChange={(e) => setPythonPath(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    fontSize: 13,
                    fontFamily: "'JetBrains Mono', monospace",
                    background: 'rgba(10, 14, 26, 0.6)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 8,
                    color: '#e2e8f0',
                    outline: 'none',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={(e) => { e.target.style.borderColor = 'rgba(16, 185, 129, 0.4)'; }}
                  onBlur={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                />
                <p style={{ fontSize: 11, color: '#475569', marginTop: 6, lineHeight: 1.5 }}>
                  Path to python3 binary that has z3-solver installed. The Aura compiler is located relative to this IDE.
                </p>
              </div>

              {/* Keyboard Shortcuts */}
              <div style={{ marginBottom: 24 }}>
                <label style={{
                  display: 'block',
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#94a3b8',
                  marginBottom: 12,
                  letterSpacing: '0.03em',
                }}>
                  Keyboard Shortcuts
                </label>
                <div style={{
                  background: 'rgba(10, 14, 26, 0.4)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 8,
                  overflow: 'hidden',
                }}>
                  {[
                    ['⌘ 1', 'Switch to Editor'],
                    ['⌘ 2', 'Switch to Compiler'],
                    ['⌘ 3', 'Switch to Docs'],
                    ['⌘ 4', 'Switch to Settings'],
                    ['⌘ ↵', 'Run Script'],
                  ].map(([key, action], i) => (
                    <div key={i} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 14px',
                      borderBottom: i < 4 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                      fontSize: 12,
                    }}>
                      <span style={{ color: '#94a3b8' }}>{action}</span>
                      <kbd style={{
                        fontSize: 11,
                        padding: '1px 8px',
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: 4,
                        color: '#64748b',
                        fontFamily: "'JetBrains Mono', monospace",
                      }}>
                        {key}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>

              {/* About */}
              <div className="glass-subtle" style={{
                padding: '16px 18px',
                borderRadius: 10,
                marginTop: 20,
              }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9', marginBottom: 4 }}>
                  Aura IDE
                </div>
                <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.6 }}>
                  Intent-Oriented Programming Environment<br />
                  Compiler v3.0.0 • Built with Electron + React + Monaco<br />
                  Author: Arun Asok
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Status Bar */}
        <div style={{
          height: 24,
          minHeight: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          borderTop: '1px solid rgba(255,255,255,0.04)',
          background: 'rgba(10, 14, 26, 0.6)',
          fontSize: 10,
          color: '#475569',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#10b981',
                boxShadow: '0 0 6px rgba(16, 185, 129, 0.5)',
              }} />
              Ready
            </span>
            <span>Aura v3.0.0</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span>UTF-8</span>
            <span>IOPL</span>
          </div>
        </div>
      </div>
    </div>
  );
}
