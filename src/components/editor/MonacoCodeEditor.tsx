import React, { useRef } from 'react';
import Editor, { type Monaco } from '@monaco-editor/react';
import { useApp } from '../../context/AppContext';
import type { Language } from '../../types';
import { getMonacoLanguage } from '../../utils/helpers';
import { LoadingSkeleton } from '../common/LoadingSkeleton';

export interface EditorProctoringConfig {
  enabled: boolean;
  blockCopy?: boolean;
  blockPaste?: boolean;
  blockCut?: boolean;
  blockShortcuts?: boolean;
  onViolation?: (
    type: 'COPY_ATTEMPT' | 'PASTE_ATTEMPT' | 'CUT_ATTEMPT' | 'RESTRICTED_SHORTCUT',
    detail: string
  ) => void;
}

interface MonacoCodeEditorProps {
  language: Language;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  height?: string;
  onRun?: () => void;
  onSubmit?: () => void;
  onCursorChange?: (line: number, column: number) => void;
  proctoring?: EditorProctoringConfig;
}

let suggestionsRegistered = false;

function registerAutocompleteSuggestions(monaco: Monaco) {
  if (suggestionsRegistered) return;
  suggestionsRegistered = true;

  const { CompletionItemKind, CompletionItemInsertTextRule } = monaco.languages;

  monaco.languages.registerCompletionItemProvider('python', {
    provideCompletionItems: (model: Parameters<Parameters<Monaco['languages']['registerCompletionItemProvider']>[1]['provideCompletionItems']>[0], position: Parameters<Parameters<Monaco['languages']['registerCompletionItemProvider']>[1]['provideCompletionItems']>[1]) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      const items = [
        {
          label: 'def',
          kind: CompletionItemKind.Snippet,
          insertText: 'def ${1:solve}(${2:nums}):\n    ${3:pass}',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Define a Python function',
        },
        {
          label: 'ifmain',
          kind: CompletionItemKind.Snippet,
          insertText: 'if __name__ == "__main__":\n    ${1:main()}',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Standard Python entry point',
        },
        {
          label: 'input_int',
          kind: CompletionItemKind.Snippet,
          insertText: '${1:n} = int(input().strip())',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Read a single integer from stdin',
        },
        {
          label: 'input_list',
          kind: CompletionItemKind.Snippet,
          insertText: '${1:nums} = list(map(int, input().split()))',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Read space-separated integers into a list',
        },
        {
          label: 'stdin_all',
          kind: CompletionItemKind.Snippet,
          insertText: 'import sys\ndata = sys.stdin.read().strip().split()\n${1:}',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Read all tokens from stdin quickly',
        },
        {
          label: 'for_range',
          kind: CompletionItemKind.Snippet,
          insertText: 'for ${1:i} in range(${2:n}):\n    ${3:pass}',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'For loop over range(n)',
        },
        {
          label: 'for_enum',
          kind: CompletionItemKind.Snippet,
          insertText: 'for ${1:idx}, ${2:val} in enumerate(${3:nums}):\n    ${4:pass}',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Loop with index and value using enumerate()',
        },
        {
          label: 'counter',
          kind: CompletionItemKind.Snippet,
          insertText: 'from collections import Counter\nfreq = Counter(${1:nums})',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Frequency map using collections.Counter',
        },
        {
          label: 'deque',
          kind: CompletionItemKind.Snippet,
          insertText: 'from collections import deque\nq = deque([${1:}])',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Double-ended queue for BFS / sliding window',
        },
        {
          label: 'heapq',
          kind: CompletionItemKind.Snippet,
          insertText: 'import heapq\nheap = []\nheapq.heappush(heap, ${1:item})',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Min-heap priority queue',
        },
        {
          label: 'defaultdict',
          kind: CompletionItemKind.Snippet,
          insertText: 'from collections import defaultdict\ngraph = defaultdict(${1:list})',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Dictionary with default factory',
        },
        {
          label: 'print_space',
          kind: CompletionItemKind.Snippet,
          insertText: 'print(*${1:ans})',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Print list elements separated by spaces',
        },
        {
          label: 'list_comp',
          kind: CompletionItemKind.Snippet,
          insertText: '[${1:x} for ${2:x} in ${3:items}]',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Python list comprehension',
        },
      ];
      return {
        suggestions: items.map((item) => ({ ...item, range })),
      };
    },
  });

  monaco.languages.registerCompletionItemProvider('javascript', {
    provideCompletionItems: (model: Parameters<Parameters<Monaco['languages']['registerCompletionItemProvider']>[1]['provideCompletionItems']>[0], position: Parameters<Parameters<Monaco['languages']['registerCompletionItemProvider']>[1]['provideCompletionItems']>[1]) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      const items = [
        {
          label: 'fs_stdin',
          kind: CompletionItemKind.Snippet,
          insertText:
            "const fs = require('fs');\nconst tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);\n",
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Read all stdin tokens in Node.js',
        },
        {
          label: 'sort_num',
          kind: CompletionItemKind.Snippet,
          insertText: '${1:arr}.sort((a, b) => a - b)',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Numeric ascending sort',
        },
        {
          label: 'new_map',
          kind: CompletionItemKind.Snippet,
          insertText: 'const ${1:seen} = new Map();',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Create a JavaScript Map',
        },
      ];
      return { suggestions: items.map((item) => ({ ...item, range })) };
    },
  });

  monaco.languages.registerCompletionItemProvider('cpp', {
    provideCompletionItems: (model: Parameters<Parameters<Monaco['languages']['registerCompletionItemProvider']>[1]['provideCompletionItems']>[0], position: Parameters<Parameters<Monaco['languages']['registerCompletionItemProvider']>[1]['provideCompletionItems']>[1]) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      const items = [
        {
          label: 'fast_io',
          kind: CompletionItemKind.Snippet,
          insertText: 'ios::sync_with_stdio(false);\ncin.tie(nullptr);',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Fast C++ stdin/stdout',
        },
        {
          label: 'vec_int',
          kind: CompletionItemKind.Snippet,
          insertText: 'vector<int> ${1:nums}(${2:n});\nfor (int i = 0; i < ${2:n}; i++) cin >> ${1:nums}[i];',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Read integer vector from cin',
        },
        {
          label: 'sort_vec',
          kind: CompletionItemKind.Snippet,
          insertText: 'sort(${1:nums}.begin(), ${1:nums}.end());',
          insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Sort C++ vector ascending',
        },
      ];
      return { suggestions: items.map((item) => ({ ...item, range })) };
    },
  });
}

export const MonacoCodeEditor: React.FC<MonacoCodeEditorProps> = ({
  language,
  value,
  onChange,
  readOnly = false,
  height = '100%',
  onRun,
  onSubmit,
  onCursorChange,
  proctoring,
}) => {
  const { editorSettings } = useApp();
  const onRunRef = useRef(onRun);
  const onSubmitRef = useRef(onSubmit);
  const proctoringRef = useRef(proctoring);
  onRunRef.current = onRun;
  onSubmitRef.current = onSubmit;
  proctoringRef.current = proctoring;

  return (
    <div className="h-full w-full overflow-hidden bg-white">
      <Editor
        height={height}
        language={getMonacoLanguage(language)}
        value={value}
        onChange={(val) => onChange(val ?? '')}
        theme={editorSettings.theme ?? 'vs'}
        beforeMount={(monaco) => registerAutocompleteSuggestions(monaco)}
        onMount={(editor, monaco) => {
          editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
            onRunRef.current?.();
          });
          editor.addCommand(
            monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter,
            () => {
              onSubmitRef.current?.();
            }
          );
          editor.onDidChangeCursorPosition((e) => {
            onCursorChange?.(e.position.lineNumber, e.position.column);
          });

          // Exam proctoring hooks inside Monaco (never interferes with normal practice or Tab/Undo/Redo)
          editor.onKeyDown((e) => {
            const cfg = proctoringRef.current;
            if (!cfg?.enabled) return;
            const mod = e.ctrlKey || e.metaKey;
            const keyCode = e.keyCode;

            if (mod && keyCode === monaco.KeyCode.KeyC && cfg.blockCopy) {
              e.preventDefault();
              e.stopPropagation();
              cfg.onViolation?.('COPY_ATTEMPT', 'editor_shortcut_copy');
            } else if (mod && keyCode === monaco.KeyCode.KeyV && cfg.blockPaste) {
              e.preventDefault();
              e.stopPropagation();
              cfg.onViolation?.('PASTE_ATTEMPT', 'editor_shortcut_paste');
            } else if (mod && keyCode === monaco.KeyCode.KeyX && (cfg.blockCut ?? cfg.blockShortcuts)) {
              e.preventDefault();
              e.stopPropagation();
              cfg.onViolation?.('CUT_ATTEMPT', 'editor_shortcut_cut');
            } else if (
              cfg.blockShortcuts &&
              (keyCode === monaco.KeyCode.F12 ||
                (mod && e.shiftKey && keyCode === monaco.KeyCode.KeyI))
            ) {
              e.preventDefault();
              e.stopPropagation();
              cfg.onViolation?.(
                'RESTRICTED_SHORTCUT',
                keyCode === monaco.KeyCode.F12 ? 'F12' : 'Ctrl+Shift+I'
              );
            }
          });

          const domNode = editor.getDomNode();
          if (domNode) {
            domNode.addEventListener(
              'copy',
              (ev) => {
                const cfg = proctoringRef.current;
                if (!cfg?.enabled || !cfg.blockCopy) return;
                ev.preventDefault();
                ev.stopPropagation();
                cfg.onViolation?.('COPY_ATTEMPT', 'editor_clipboard_copy');
              },
              true
            );
            domNode.addEventListener(
              'paste',
              (ev) => {
                const cfg = proctoringRef.current;
                if (!cfg?.enabled || !cfg.blockPaste) return;
                ev.preventDefault();
                ev.stopPropagation();
                cfg.onViolation?.('PASTE_ATTEMPT', 'editor_clipboard_paste');
              },
              true
            );
            domNode.addEventListener(
              'cut',
              (ev) => {
                const cfg = proctoringRef.current;
                if (!cfg?.enabled || !(cfg.blockCut ?? cfg.blockShortcuts)) return;
                ev.preventDefault();
                ev.stopPropagation();
                cfg.onViolation?.('CUT_ATTEMPT', 'editor_clipboard_cut');
              },
              true
            );
            domNode.addEventListener(
              'contextmenu',
              (ev) => {
                const cfg = proctoringRef.current;
                if (!cfg?.enabled) return;
                if (cfg.blockCopy || cfg.blockPaste) {
                  ev.preventDefault();
                }
              },
              true
            );
          }
        }}
        loading={
          <div className="p-4">
            <LoadingSkeleton rows={4} />
          </div>
        }
        options={{
          readOnly,
          contextmenu: proctoring?.enabled && (proctoring.blockCopy || proctoring.blockPaste) ? false : true,
          fontSize: editorSettings.fontSize,
          tabSize: editorSettings.tabSize,
          wordWrap: editorSettings.wordWrap ? 'on' : 'off',
          minimap: { enabled: editorSettings.minimap },
          fontFamily: "'JetBrains Mono', monospace",
          fontLigatures: true,
          scrollBeyondLastLine: false,
          automaticLayout: true,
          padding: { top: 14, bottom: 14 },
          lineNumbersMinChars: 3,
          renderLineHighlight: 'line',
          quickSuggestions: { other: true, comments: false, strings: true },
          suggestOnTriggerCharacters: true,
          acceptSuggestionOnEnter: 'on',
          snippetSuggestions: 'top',
          tabCompletion: 'on',
          wordBasedSuggestions: 'currentDocument',
          parameterHints: { enabled: true },
          autoClosingBrackets: 'always',
          autoClosingQuotes: 'always',
          autoIndent: 'full',
          bracketPairColorization: { enabled: true },
          formatOnPaste: true,
          smoothScrolling: true,
          cursorBlinking: 'smooth',
        }}
      />
    </div>
  );
};
