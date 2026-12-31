import React, { useState } from 'react';
import { Code2, Save } from 'lucide-react';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { useApp } from '../../context/AppContext';
import { StudentLayout } from '../../layouts/StudentLayout';
import type { Language } from '../../types';

export const StudentSettings: React.FC = () => {
  const { editorSettings, updateEditorSettings } = useApp();
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <StudentLayout
      title="Workspace Settings"
      subtitle="Customize your Monaco Editor defaults for the coding workspace"
    >
      <div className="max-w-2xl rounded-2xl border-2 border-black bg-white p-6 neo-shadow">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-[#8EE3C3]">
            <Code2 className="w-5 h-5 text-black" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Monaco Editor Preferences</h2>
            <p className="text-xs text-black/65">
              Changes apply immediately when you open any problem workspace
            </p>
          </div>
        </div>

        {saved && (
          <div className="mb-4 rounded-xl border-2 border-black bg-[#8EE3C3] p-3 text-xs font-bold">
            Editor preferences saved for this session!
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider">
                Default Language
              </label>
              <select
                value={editorSettings.defaultLanguage}
                onChange={(e) =>
                  updateEditorSettings({ defaultLanguage: e.target.value as Language })
                }
                className="rounded-xl border-2 border-black bg-white px-3.5 py-2.5 text-sm font-semibold"
              >
                <option value="Python">Python</option>
                <option value="JavaScript">JavaScript</option>
                <option value="C">C</option>
                <option value="C++">C++</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider">
                Font Size (px)
              </label>
              <select
                value={editorSettings.fontSize}
                onChange={(e) =>
                  updateEditorSettings({ fontSize: Number(e.target.value) })
                }
                className="rounded-xl border-2 border-black bg-white px-3.5 py-2.5 text-sm font-semibold"
              >
                <option value={12}>12 px</option>
                <option value={14}>14 px (Default)</option>
                <option value={16}>16 px</option>
                <option value={18}>18 px</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider">
                Tab Size
              </label>
              <select
                value={editorSettings.tabSize}
                onChange={(e) =>
                  updateEditorSettings({ tabSize: Number(e.target.value) })
                }
                className="rounded-xl border-2 border-black bg-white px-3.5 py-2.5 text-sm font-semibold"
              >
                <option value={2}>2 spaces</option>
                <option value={4}>4 spaces</option>
              </select>
            </div>

            <div className="flex items-center gap-6 pt-5">
              <label className="inline-flex items-center gap-2 text-sm font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editorSettings.wordWrap}
                  onChange={(e) =>
                    updateEditorSettings({ wordWrap: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#FFA033]"
                />
                Word Wrap
              </label>

              <label className="inline-flex items-center gap-2 text-sm font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editorSettings.minimap}
                  onChange={(e) =>
                    updateEditorSettings({ minimap: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#FFA033]"
                />
                Minimap
              </label>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <PrimaryButton type="submit" icon={<Save className="w-4 h-4" />}>
              Save Preferences
            </PrimaryButton>
          </div>
        </form>
      </div>
    </StudentLayout>
  );
};
