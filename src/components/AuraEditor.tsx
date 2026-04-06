import { useRef, useEffect } from 'react';
import * as monaco from 'monaco-editor';

// ── Aura Language Definition (v3.0.0 - Industrialized) ──
const AURA_LANGUAGE_ID = 'aura';

monaco.languages.register({ id: AURA_LANGUAGE_ID });

monaco.languages.setMonarchTokensProvider(AURA_LANGUAGE_ID, {
  defaultToken: 'source',
  ignoreCase: true,
  keywords: [
    // Intent verbs
    'Set', 'Display', 'Create', 'Calculate', 'Check', 'Compare',
    'Add', 'Remove', 'Update', 'Delete', 'Sort', 'Filter', 'Find',
    'Convert', 'Append', 'Insert', 'Read', 'Write', 'Import',
    'Call', 'Define', 'Return', 'Yield', 'Raise', 'Export',
    // Control flow
    'If', 'Otherwise', 'Else', 'While', 'Repeat', 'For', 'each',
    'Match', 'When', 'Finish', 'Break', 'Continue', 'Try', 'Catch', 'Finally',
    // Type system
    'as', 'to', 'with', 'from', 'by', 'in', 'is', 'not',
    'a', 'an', 'the', 'of', 'and', 'or', 'then', 'than',
    'greater', 'less', 'equal', 'between', 'above', 'below',
    // Data
    'list', 'number', 'text', 'boolean', 'true', 'false',
    'nothing', 'empty', 'null', 'integer', 'decimal',
    // Functions
    'function', 'generator', 'called', 'named', 'using',
    'that', 'takes', 'returns', 'given',
  ],
  typeKeywords: [
    'Number', 'Text', 'Boolean', 'List', 'Map', 'Dictionary',
    'Integer', 'Decimal', 'Float', 'String', 'Character',
    'Any', 'Nothing', 'Void', 'Array',
  ],
  operators: [
    'plus', 'minus', 'times', 'divided', 'modulo',
    'sum', 'difference', 'product', 'quotient', 'remainder',
    'power', 'square root', 'absolute',
  ],
  brackets: [
    { open: '(', close: ')', token: 'delimiter.parenthesis' },
    { open: '[', close: ']', token: 'delimiter.square' },
    { open: '{', close: '}', token: 'delimiter.curly' },
  ],
  tokenizer: {
    root: [
      // Meta-commands (:ir, :env, :trace, :stats, :debug, :type, :safe, :logic)
      [/^:[a-zA-Z]+/, 'keyword.meta'],
      // Comments
      [/\/\/.*$/, 'comment'],
      [/Note:.*$/, 'comment'],
      [/#.*$/, 'comment'],
      // Strings
      [/"([^"\\]|\\.)*"/, 'string'],
      [/'([^'\\]|\\.)*'/, 'string'],
      // Numbers
      [/\b\d+(\.\d+)?\b/, 'number'],
      // Type keywords
      [/\b(Number|Text|Boolean|List|Map|Dictionary|Integer|Decimal|Float|String|Character|Any|Nothing|Void|Array)\b/, 'type'],
      // Operators
      [/\b(plus|minus|times|divided|modulo|sum|difference|product|quotient|remainder|power)\b/, 'operator.word'],
      // Keywords
      [/\b(Set|Display|Create|Calculate|Check|Compare|Add|Remove|Update|Delete|Sort|Filter|Find|Convert|Append|Insert|Read|Write|Import|Call|Define|Return|Yield|Raise|Export)\b/, 'keyword.verb'],
      [/\b(If|Otherwise|Else|While|Repeat|For|each|Match|When|Finish|Break|Continue|Try|Catch|Finally)\b/, 'keyword.control'],
      [/\b(function|generator|called|named|using|that|takes|returns|given)\b/, 'keyword.function'],
      [/\b(true|false|nothing|empty|null)\b/, 'constant'],
      [/\b(as|to|with|from|by|in|is|not|a|an|the|of|and|or|then|than|greater|less|equal|between|above|below)\b/, 'keyword.connector'],
      // Identifiers
      [/\b[a-zA-Z_]\w*\b/, 'identifier'],
    ],
  },
});

// ── Aura Theme — Premium Dark ──
monaco.editor.defineTheme('aura-dark-premium', {
  base: 'vs-dark',
  inherit: false,
  rules: [
    { token: 'source', foreground: 'CBD5E1' },
    { token: 'comment', foreground: '4A5568', fontStyle: 'italic' },
    { token: 'string', foreground: 'A78BFA' },
    { token: 'number', foreground: 'F59E0B' },
    { token: 'keyword.verb', foreground: '10B981', fontStyle: 'bold' },
    { token: 'keyword.control', foreground: '22D3EE', fontStyle: 'bold' },
    { token: 'keyword.connector', foreground: '64748B' },
    { token: 'keyword.function', foreground: 'EC4899' },
    { token: 'keyword.meta', foreground: 'F59E0B', fontStyle: 'bold' },
    { token: 'constant', foreground: 'FB923C', fontStyle: 'bold' },
    { token: 'type', foreground: '38BDF8', fontStyle: 'italic' },
    { token: 'operator.word', foreground: 'FBBF24' },
    { token: 'identifier', foreground: 'E2E8F0' },
    { token: 'delimiter', foreground: '64748B' },
  ],
  colors: {
    'editor.background': '#0C1021',
    'editor.foreground': '#CBD5E1',
    'editor.lineHighlightBackground': '#151D3520',
    'editor.selectionBackground': '#10B98125',
    'editor.inactiveSelectionBackground': '#10B98115',
    'editorLineNumber.foreground': '#334155',
    'editorLineNumber.activeForeground': '#10B981',
    'editorCursor.foreground': '#10B981',
    'editor.selectionHighlightBackground': '#10B98110',
    'editorBracketMatch.border': '#10B98140',
    'editorBracketMatch.background': '#10B98110',
    'editorIndentGuide.background': '#1E293B30',
    'editorIndentGuide.activeBackground': '#10B98130',
    'editorGutter.background': '#0C1021',
    'editorOverviewRuler.border': '#0C1021',
    'scrollbar.shadow': '#00000000',
    'scrollbarSlider.background': '#94A3B815',
    'scrollbarSlider.hoverBackground': '#94A3B830',
    'scrollbarSlider.activeBackground': '#94A3B845',
    'minimap.background': '#0C1021',
  },
});

interface AuraEditorProps {
  value: string;
  onChange: (value: string) => void;
}

export default function AuraEditor({ value, onChange }: AuraEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const editor = monaco.editor.create(containerRef.current, {
      value,
      language: AURA_LANGUAGE_ID,
      theme: 'aura-dark-premium',
      fontSize: 14,
      fontFamily: "'JetBrains Mono', 'SF Mono', 'Cascadia Code', 'Fira Code', monospace",
      lineHeight: 22,
      letterSpacing: 0.3,
      padding: { top: 16, bottom: 16 },
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      automaticLayout: true,
      wordWrap: 'on',
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
      smoothScrolling: true,
      renderWhitespace: 'selection',
      fontLigatures: true,
      bracketPairColorization: { enabled: true },
      guides: {
        bracketPairs: true,
        indentation: true,
        highlightActiveIndentation: true,
      },
      overviewRulerLanes: 0,
      hideCursorInOverviewRuler: true,
      renderLineHighlight: 'line',
      contextmenu: true,
      suggestOnTriggerCharacters: true,
      quickSuggestions: true,
    });

    editorRef.current = editor;

    editor.onDidChangeModelContent(() => {
      onChange(editor.getValue());
    });

    return () => {
      editor.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync value from parent (e.g. when loading a file)
  useEffect(() => {
    if (editorRef.current && editorRef.current.getValue() !== value) {
      editorRef.current.setValue(value);
    }
  }, [value]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 0,
        overflow: 'hidden',
      }}
    />
  );
}
