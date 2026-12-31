import React from 'react';
import Editor from '@monaco-editor/react';
import { useApp } from '../../context/AppContext';
import type { Language } from '../../types';
import { getMonacoLanguage } from '../../utils/helpers';
import { LoadingSkeleton } from '../common/LoadingSkeleton';

interface MonacoCodeEditorProps {
  language: Language;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  height?: string;
}

export const MonacoCodeEditor: React.FC<MonacoCodeEditorProps> = ({
  language,
  value,
  onChange,
  readOnly = false,
  height = '100%',
}) => {
  const { editorSettings } = useApp();

  return (
    <div className="h-full w-full overflow-hidden bg-white">
      <Editor
        height={height}
        language={getMonacoLanguage(language)}
        value={value}
        onChange={(val) => onChange(val ?? '')}
        theme="vs"
        loading={
          <div className="p-4">
            <LoadingSkeleton rows={4} />
          </div>
        }
        options={{
          readOnly,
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
        }}
      />
    </div>
  );
};
