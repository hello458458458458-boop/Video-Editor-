import React from "react";
import { Plus, Copy, Trash2 } from "lucide-react";
import { TEXT_PRESETS, type TextStyle, type TimelineClip } from "../../types/editor";
import { GOOGLE_FONTS_LIBRARY, loadGoogleFont } from "../../engine/fontsLibrary";

interface TextPanelProps {
  selectedClip: TimelineClip | null;
  onAddTextPreset: (style: TextStyle) => void;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
  onDuplicateSelected?: () => void;
  onDeleteSelected?: () => void;
}

export const TextPanel: React.FC<TextPanelProps> = ({
  selectedClip,
  onAddTextPreset,
  onUpdateClip,
  onDuplicateSelected,
  onDeleteSelected,
}) => {
  const isTextSelected = selectedClip?.type === "text" && Boolean(selectedClip.text);

  const updateText = (patch: Partial<TextStyle>) => {
    if (!selectedClip || !selectedClip.text) return;
    const nextText = { ...selectedClip.text, ...patch };
    onUpdateClip(selectedClip.id, {
      name: selectedClip.customName
        ? selectedClip.name
        : nextText.content.trim().slice(0, 24) || "Text Overlay",
      text: nextText,
    });
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Clean text presets */}
        <div className="grid grid-cols-2 gap-2">
          {TEXT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                void loadGoogleFont(preset.style.fontFamily);
                onAddTextPreset({ ...preset.style });
              }}
              className="group h-16 rounded-md border border-[#232732] bg-[#161920] hover:border-[#3A4357] hover:bg-[#1B1F29] px-2 flex flex-col items-center justify-center relative transition-colors cursor-pointer"
            >
              <span
                className="text-xs truncate max-w-full"
                style={{
                  fontFamily: preset.style.fontFamily,
                  color: preset.style.color,
                  fontWeight: preset.style.bold ? 700 : 400,
                  fontStyle: preset.style.italic ? "italic" : "normal",
                }}
              >
                {preset.preview}
              </span>
              <span className="text-[10px] text-[#7D8597] mt-1">{preset.label}</span>
              <Plus className="w-3 h-3 text-[#60A5FA] absolute top-1.5 right-1.5 opacity-80 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>

        {/* Minimal selected text quick edit (full styling lives in floating canvas toolbar) */}
        {isTextSelected && selectedClip?.text && (
          <div className="pt-3 border-t border-[#20242E] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#C2C7D2]">Selected text</span>
              <div className="flex items-center gap-1">
                {onDuplicateSelected && (
                  <button
                    type="button"
                    onClick={onDuplicateSelected}
                    title="Duplicate (Ctrl+D)"
                    className="w-6 h-6 rounded-md bg-[#1A1E26] hover:bg-[#232936] text-[#9AA3B5] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                )}
                {onDeleteSelected && (
                  <button
                    type="button"
                    onClick={onDeleteSelected}
                    title="Delete (Del)"
                    className="w-6 h-6 rounded-md bg-[#1A1E26] hover:bg-[#4A1E24] text-[#FCA5A5] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            <textarea
              rows={2}
              value={selectedClip.text.content}
              onChange={(e) => updateText({ content: e.target.value })}
              placeholder="Type text..."
              className="w-full rounded-md bg-[#0D0E12] border border-[#252A36] focus:border-[#2F80ED] px-2.5 py-1.5 text-xs text-white outline-none resize-none"
            />

            <select
              value={selectedClip.text.fontFamily}
              aria-label="Font family"
              onChange={(e) => {
                const fam = e.target.value;
                void loadGoogleFont(fam);
                updateText({ fontFamily: fam });
              }}
              className="w-full h-8 rounded-md bg-[#0D0E12] border border-[#252A36] focus:border-[#2F80ED] px-2 text-xs text-[#E5E9F0] outline-none"
            >
              {GOOGLE_FONTS_LIBRARY.map((f) => (
                <option key={f.family} value={f.family}>
                  {f.family}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
};
