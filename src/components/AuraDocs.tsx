import { useState, useMemo } from 'react';
import { marked } from 'marked';

// Import updated documentation (Vite raw imports)
import gettingStarted from '../docs/getting_started.md?raw';
import languageRef from '../docs/language_reference.md?raw';
import userGuide from '../docs/user_guide.md?raw';
import cliRef from '../docs/cli_reference.md?raw';
import stdLib from '../docs/standard_library.md?raw';
import techArch from '../docs/technical_architecture.md?raw';
import bestPractices from '../docs/best_practices.md?raw';
import trainingManual from '../docs/training_manual.md?raw';
import contributing from '../docs/contributing.md?raw';

interface DocEntry {
  id: string;
  title: string;
  icon: string;
  content: string;
  category: string;
}

const DOCS: DocEntry[] = [
  { id: 'getting-started', title: 'Getting Started', icon: '🚀', content: gettingStarted, category: 'Basics' },
  { id: 'language-ref', title: 'Language Reference', icon: '📖', content: languageRef, category: 'Basics' },
  { id: 'user-guide', title: 'User Guide', icon: '📘', content: userGuide, category: 'Basics' },
  { id: 'cli-ref', title: 'CLI Reference', icon: '⌨️', content: cliRef, category: 'Tools' },
  { id: 'std-lib', title: 'Standard Library', icon: '📦', content: stdLib, category: 'Tools' },
  { id: 'tech-arch', title: 'Technical Architecture', icon: '🏗️', content: techArch, category: 'Advanced' },
  { id: 'best-practices', title: 'Best Practices', icon: '✨', content: bestPractices, category: 'Advanced' },
  { id: 'training-manual', title: 'Training Manual', icon: '🎓', content: trainingManual, category: 'Learning' },
  { id: 'contributing', title: 'Contributing', icon: '🤝', content: contributing, category: 'Community' },
];

const CATEGORIES = ['Basics', 'Tools', 'Advanced', 'Learning', 'Community'];

export default function AuraDocs() {
  const [activeDoc, setActiveDoc] = useState('getting-started');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDocs = useMemo(() => {
    if (!searchQuery.trim()) return DOCS;
    const q = searchQuery.toLowerCase();
    return DOCS.filter(
      d => d.title.toLowerCase().includes(q) || d.content.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const currentDoc = DOCS.find(d => d.id === activeDoc);
  const renderedContent = useMemo(() => {
    if (!currentDoc) return '';
    return marked.parse(currentDoc.content, { async: false }) as string;
  }, [currentDoc]);

  return (
    <div className="animate-fade-in" style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      {/* Sidebar */}
      <div className="glass-subtle" style={{
        width: 240,
        minWidth: 240,
        borderRight: '1px solid rgba(255,255,255,0.04)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Search */}
        <div style={{ padding: '14px 12px 10px' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search docs…"
            style={{
              width: '100%',
              padding: '8px 10px',
              fontSize: 12,
              background: 'rgba(10, 14, 26, 0.6)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 6,
              color: '#e2e8f0',
              outline: 'none',
              transition: 'border-color 0.2s',
            }}
            onFocus={(e) => { e.target.style.borderColor = 'rgba(16, 185, 129, 0.3)'; }}
            onBlur={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.06)'; }}
          />
        </div>

        {/* Doc List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px 12px' }}>
          {CATEGORIES.map(cat => {
            const catDocs = filteredDocs.filter(d => d.category === cat);
            if (catDocs.length === 0) return null;
            return (
              <div key={cat} style={{ marginBottom: 12 }}>
                <div style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: '#475569',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase' as const,
                  padding: '4px 8px',
                  marginBottom: 2,
                }}>
                  {cat}
                </div>
                {catDocs.map(doc => {
                  const isActive = doc.id === activeDoc;
                  return (
                    <button
                      key={doc.id}
                      onClick={() => setActiveDoc(doc.id)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '7px 10px',
                        fontSize: 12,
                        fontWeight: isActive ? 600 : 400,
                        color: isActive ? '#34d399' : '#94a3b8',
                        background: isActive ? 'rgba(16, 185, 129, 0.08)' : 'transparent',
                        border: isActive ? '1px solid rgba(16, 185, 129, 0.15)' : '1px solid transparent',
                        borderRadius: 6,
                        cursor: 'pointer',
                        textAlign: 'left' as const,
                        transition: 'all 0.2s',
                        marginBottom: 1,
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                          e.currentTarget.style.color = '#e2e8f0';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.color = '#94a3b8';
                        }
                      }}
                    >
                      <span style={{ fontSize: 14 }}>{doc.icon}</span>
                      <span>{doc.title}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto', padding: '24px 36px 48px' }}>
        {currentDoc ? (
          <div className="prose-aura animate-fade-in" key={currentDoc.id}>
            <div
              dangerouslySetInnerHTML={{ __html: renderedContent }}
            />
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#475569' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📚</div>
            <div>No document selected</div>
          </div>
        )}
      </div>
    </div>
  );
}
