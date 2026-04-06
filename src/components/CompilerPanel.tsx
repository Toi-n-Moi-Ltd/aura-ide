import { useState, useRef, useEffect } from 'react';
import { compileInspect } from '../auraApi';

interface StageOutput {
  stage: number;
  name: string;
  status: 'pass' | 'fail' | 'warning';
  duration_ms: number;
  output: Record<string, unknown>;
}

interface InspectResult {
  version: string;
  utterance: string;
  total_ms: number;
  stages: StageOutput[];
}

const STAGE_ICONS = ['✦', '◎', '⬡', '◈', '▶'];
const STAGE_COLORS: Record<string, { bg: string; text: string; border: string; glow: string }> = {
  pass: { bg: 'rgba(16, 185, 129, 0.08)', text: '#34d399', border: 'rgba(16, 185, 129, 0.3)', glow: 'rgba(16, 185, 129, 0.15)' },
  fail: { bg: 'rgba(239, 68, 68, 0.08)', text: '#f87171', border: 'rgba(239, 68, 68, 0.3)', glow: 'rgba(239, 68, 68, 0.15)' },
  warning: { bg: 'rgba(245, 158, 11, 0.08)', text: '#fbbf24', border: 'rgba(245, 158, 11, 0.3)', glow: 'rgba(245, 158, 11, 0.15)' },
};

function ConfidenceBar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100);
  const color = pct >= 70 ? '#10b981' : pct >= 40 ? '#f59e0b' : '#ef4444';
  return (
    <div style={{ marginBottom: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2, color: '#94a3b8' }}>
        <span>{label}</span>
        <span style={{ color, fontWeight: 600 }}>{pct}%</span>
      </div>
      <div className="confidence-bar">
        <div className="confidence-fill" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${color}88)` }} />
      </div>
    </div>
  );
}

function StageCard({ stage, index }: { stage: StageOutput; index: number }) {
  const [expanded, setExpanded] = useState(true);
  const colors = STAGE_COLORS[stage.status];

  return (
    <div
      className="animate-stage-enter"
      style={{
        animationDelay: `${index * 0.1}s`,
        background: colors.bg,
        border: `1px solid ${colors.border}`,
        borderRadius: 10,
        padding: '12px 16px',
        marginBottom: 10,
        cursor: 'pointer',
        transition: 'all 0.2s',
        boxShadow: `0 0 15px ${colors.glow}`,
      }}
      onClick={() => setExpanded(!expanded)}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 18, opacity: 0.8 }}>{STAGE_ICONS[index] || '●'}</span>
          <div>
            <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' as const }}>
              STAGE {stage.stage}
            </span>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#f1f5f9' }}>{stage.name}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{
            fontSize: 10,
            fontFamily: "'JetBrains Mono', monospace",
            color: '#64748b',
            background: 'rgba(255,255,255,0.04)',
            padding: '2px 8px',
            borderRadius: 4,
          }}>
            {stage.duration_ms}ms
          </span>
          <span style={{
            fontSize: 11,
            fontWeight: 700,
            color: colors.text,
            background: `${colors.text}15`,
            padding: '2px 10px',
            borderRadius: 10,
            textTransform: 'uppercase' as const,
            letterSpacing: '0.05em',
          }}>
            {stage.status}
          </span>
          <span style={{ fontSize: 12, color: '#475569', transform: expanded ? 'rotate(90deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>▶</span>
        </div>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div style={{
          marginTop: 12,
          paddingTop: 10,
          borderTop: `1px solid ${colors.border}`,
          fontSize: 12,
          fontFamily: "'JetBrains Mono', monospace",
          color: '#94a3b8',
          lineHeight: 1.6,
          animation: 'fade-in 0.2s ease-out',
        }}>
          {renderStageDetails(stage)}
        </div>
      )}
    </div>
  );
}

function renderStageDetails(stage: StageOutput) {
  const o = stage.output;

  switch (stage.stage) {
    case 1: // Normalisation
      return (
        <div>
          <div style={{ marginBottom: 6 }}>
            <span style={{ color: '#64748b' }}>Input: </span>
            <span style={{ color: '#e2e8f0' }}>"{o.original as string}"</span>
          </div>
          <div style={{ marginBottom: 6 }}>
            <span style={{ color: '#64748b' }}>Normalised: </span>
            <span style={{ color: '#34d399' }}>"{o.normalised as string}"</span>
          </div>
          {Array.isArray(o.replacements) && o.replacements.length > 0 && (
            <div>
              <span style={{ color: '#64748b' }}>Synonyms: </span>
              <span style={{ color: '#a78bfa' }}>{(o.replacements as string[]).join(', ')}</span>
            </div>
          )}
        </div>
      );

    case 2: // Intent Scoring
      return (
        <div>
          <div style={{ marginBottom: 8 }}>
            <span style={{ color: '#64748b' }}>Selected: </span>
            <span style={{ color: '#22d3ee', fontWeight: 600 }}>{o.selected_intent as string}</span>
          </div>
          {Array.isArray(o.candidates) && (o.candidates as Array<{ intent: string; confidence: number; selected: boolean }>).map((c, i) => (
            <ConfidenceBar key={i} value={c.confidence} label={`${c.selected ? '● ' : ''}${c.intent}`} />
          ))}
        </div>
      );

    case 3: // IR Emission
      return (
        <div>
          <div style={{ marginBottom: 4 }}>
            <span style={{ color: '#64748b' }}>Kind: </span>
            <span style={{ color: '#f59e0b', fontWeight: 600 }}>{o.ir_kind as string}</span>
          </div>
          <div style={{ marginBottom: 4 }}>
            <span style={{ color: '#64748b' }}>Type: </span>
            <span style={{ color: '#a78bfa' }}>{o.result_type as string}</span>
          </div>
          {o.explanation != null ? (
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: '#64748b' }}>Explanation: </span>
              <span style={{ color: '#e2e8f0' }}>{String(o.explanation)}</span>
            </div>
          ) : null}
          {o.poisoned != null && o.poisoned ? (
            <div style={{ color: '#f87171', marginTop: 6 }}>
              ⚠ Poisoned: {String(o.poison_reason)}
            </div>
          ) : null}
          {o.operands != null && typeof o.operands === 'object' && Object.keys(o.operands as Record<string, unknown>).length > 0 ? (
            <details style={{ marginTop: 6 }}>
              <summary style={{ cursor: 'pointer', color: '#64748b', fontSize: 11 }}>Operands</summary>
              <pre style={{ margin: '4px 0', padding: 8, background: 'rgba(0,0,0,0.3)', borderRadius: 6, fontSize: 11, overflow: 'auto' }}>
                {JSON.stringify(o.operands, null, 2)}
              </pre>
            </details>
          ) : null}
        </div>
      );

    case 4: // Semantic Safety
      return (
        <div>
          <div style={{ marginBottom: 4 }}>
            <span style={{ color: '#64748b' }}>Safe: </span>
            <span style={{ color: o.is_safe ? '#34d399' : '#f87171', fontWeight: 600 }}>
              {o.is_safe ? '✓ Yes' : '✗ No'}
            </span>
          </div>
          {o.logic != null && (
            <div style={{ marginTop: 6, padding: 8, background: 'rgba(139, 92, 246, 0.08)', borderRadius: 6, border: '1px solid rgba(139, 92, 246, 0.2)' }}>
              <div style={{ color: '#a78bfa', fontSize: 10, fontWeight: 600, letterSpacing: '0.05em', marginBottom: 4 }}>Z3 LOGIC CHECK</div>
              <div style={{ color: (o.logic as Record<string, unknown>).consistent ? '#34d399' : '#f87171' }}>
                {(o.logic as Record<string, unknown>).consistent ? '✓ Consistent' : '✗ Inconsistent'}
              </div>
            </div>
          )}
          {Array.isArray(o.violations) && (o.violations as string[]).length > 0 && (
            <div style={{ marginTop: 6, color: '#f87171' }}>
              Violations: {(o.violations as string[]).join(', ')}
            </div>
          )}
        </div>
      );

    case 5: // Execution
      return (
        <div>
          <div style={{ marginBottom: 4 }}>
            <span style={{ color: '#64748b' }}>Success: </span>
            <span style={{ color: o.success ? '#34d399' : '#f87171', fontWeight: 600 }}>
              {o.success ? '✓' : '✗'}
            </span>
          </div>
          {o.output != null && (
            <div style={{ marginTop: 6, padding: 8, background: 'rgba(0,0,0,0.3)', borderRadius: 6 }}>
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' as const }}>
                {typeof o.output === 'string' ? o.output : JSON.stringify(o.output, null, 2)}
              </pre>
            </div>
          )}
          {o.error != null && (
            <div style={{ marginTop: 6, color: '#f87171' }}>Error: {String(o.error)}</div>
          )}
        </div>
      );

    default:
      return <pre style={{ margin: 0 }}>{JSON.stringify(o, null, 2)}</pre>;
  }
}

const EXAMPLE_STATEMENTS = [
  'Set x to 42',
  'Display "Hello, Aura!"',
  'Create a list called colors with "red", "blue", "green"',
  'If x is greater than 10 then display "big"',
  'Calculate the sum of x and 100',
];

export default function CompilerPanel() {
  const [statement, setStatement] = useState('');
  const [result, setResult] = useState<InspectResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleInspect = async (input?: string) => {
    const text = input || statement;
    if (!text.trim()) return;
    
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await compileInspect({ statement: text, pythonPath: '' });
      if (res.success) {
        setResult(res.data as InspectResult);
      } else {
        setError(res.error || 'Unknown error');
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        background: 'rgba(15, 22, 41, 0.4)',
      }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 18 }}>🔬</span>
          Compiler Pipeline Inspector
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: 12, color: '#64748b' }}>
          Type an Aura statement to visualize the 5-stage compilation pipeline
        </p>
      </div>

      {/* Input */}
      <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            ref={inputRef}
            type="text"
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleInspect()}
            placeholder='Try: Set x to 42'
            style={{
              flex: 1,
              padding: '10px 14px',
              fontSize: 13,
              fontFamily: "'JetBrains Mono', monospace",
              background: 'rgba(10, 14, 26, 0.6)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 8,
              color: '#e2e8f0',
              outline: 'none',
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = 'rgba(16, 185, 129, 0.4)';
              e.target.style.boxShadow = '0 0 12px rgba(16, 185, 129, 0.1)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = 'rgba(255,255,255,0.08)';
              e.target.style.boxShadow = 'none';
            }}
          />
          <button
            onClick={() => handleInspect()}
            disabled={loading || !statement.trim()}
            style={{
              padding: '10px 20px',
              fontSize: 13,
              fontWeight: 600,
              background: loading ? 'rgba(16, 185, 129, 0.15)' : 'linear-gradient(135deg, #10b981, #059669)',
              color: loading ? '#64748b' : 'white',
              border: 'none',
              borderRadius: 8,
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              whiteSpace: 'nowrap' as const,
            }}
          >
            {loading ? '⟳ Running…' : '▶ Inspect'}
          </button>
        </div>

        {/* Example buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          <span style={{ fontSize: 11, color: '#475569', lineHeight: '24px' }}>Try:</span>
          {EXAMPLE_STATEMENTS.map((ex, i) => (
            <button
              key={i}
              onClick={() => { setStatement(ex); handleInspect(ex); }}
              style={{
                fontSize: 11,
                padding: '3px 10px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 14,
                color: '#94a3b8',
                cursor: 'pointer',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap' as const,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(16, 185, 129, 0.1)';
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                e.currentTarget.style.color = '#34d399';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                e.currentTarget.style.color = '#94a3b8';
              }}
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 20px' }}>
        {error && (
          <div className="animate-fade-in" style={{
            padding: '12px 16px',
            background: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            borderRadius: 8,
            color: '#f87171',
            fontSize: 12,
            fontFamily: "'JetBrains Mono', monospace",
          }}>
            {error}
          </div>
        )}

        {loading && !result && (
          <div style={{ textAlign: 'center', padding: 40, color: '#475569' }}>
            <div style={{ fontSize: 28, marginBottom: 12, animation: 'spin-slow 2s linear infinite', display: 'inline-block' }}>◎</div>
            <div style={{ fontSize: 13 }}>Running 5-stage pipeline…</div>
          </div>
        )}

        {result && (
          <div className="animate-fade-in">
            {/* Summary */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
              padding: '10px 14px',
              background: 'rgba(15, 22, 41, 0.4)',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.04)',
            }}>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{result.utterance}</span>
              </div>
              <div style={{ display: 'flex', gap: 12, fontSize: 11, color: '#64748b' }}>
                <span>v{result.version}</span>
                <span>⏱ {result.total_ms}ms total</span>
                <span>{result.stages.filter(s => s.status === 'pass').length}/{result.stages.length} passed</span>
              </div>
            </div>

            {/* Pipeline Arrow Flow */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
              {result.stages.map((s, i) => {
                const c = STAGE_COLORS[s.status];
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{
                      fontSize: 10,
                      padding: '3px 10px',
                      borderRadius: 12,
                      background: c.bg,
                      color: c.text,
                      border: `1px solid ${c.border}`,
                      fontWeight: 600,
                      whiteSpace: 'nowrap' as const,
                    }}>
                      {s.name}
                    </span>
                    {i < result.stages.length - 1 && (
                      <span style={{ color: '#334155', fontSize: 12 }}>→</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Stage Cards */}
            {result.stages.map((stage, i) => (
              <StageCard key={i} stage={stage} index={i} />
            ))}
          </div>
        )}

        {!result && !loading && !error && (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#334155' }}>
            <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.4 }}>🔬</div>
            <div style={{ fontSize: 14, fontWeight: 500, color: '#475569' }}>Ready to inspect</div>
            <div style={{ fontSize: 12, marginTop: 6, color: '#334155' }}>
              Enter an Aura statement above to see its 5-stage compilation pipeline
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
