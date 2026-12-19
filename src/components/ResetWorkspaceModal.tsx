import React from "react";
import { RotateCcw, X } from "lucide-react";

interface ResetWorkspaceModalProps {
  onCancel: () => void;
  onConfirm: () => void;
}

export const ResetWorkspaceModal: React.FC<ResetWorkspaceModalProps> = ({
  onCancel,
  onConfirm,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-workspace-title"
        className="w-full max-w-sm rounded-lg bg-[#14161B] border border-[#2A2F3B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[#232732] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-[#60A5FA]" />
            <h2 id="reset-workspace-title" className="text-sm font-semibold text-white">
              Reset Workspace Layout?
            </h2>
          </div>
          <button
            onClick={onCancel}
            aria-label="Cancel reset"
            className="w-9 h-9 sm:w-7 sm:h-7 rounded flex items-center justify-center text-[#8B93A5] hover:text-white hover:bg-[#1E222B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs text-[#C2C7D2] leading-relaxed">
          <p>
            This will restore all panels to their default sizes and expand any collapsed areas immediately without affecting your project, media, or timeline clips.
          </p>
          <ul className="space-y-1 text-[11px] text-[#8B93A5] pl-4 list-disc">
            <li>Left sidebar width → 68 px</li>
            <li>Media library width → 280 px</li>
            <li>Right inspector width → 268 px</li>
            <li>Bottom timeline height → 268 px</li>
            <li>Expand all collapsed panels</li>
          </ul>
        </div>

        <div className="px-4 py-3 border-t border-[#232732] bg-[#111318] flex items-center justify-end gap-2">
          <button
            onClick={onCancel}
            className="h-10 sm:h-8 px-3.5 rounded text-xs font-medium text-[#C2C7D2] hover:text-white hover:bg-[#1E222B] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="h-10 sm:h-8 px-4 rounded bg-[#2F80ED] hover:bg-[#2670D4] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Reset Workspace
          </button>
        </div>
      </div>
    </div>
  );
};
