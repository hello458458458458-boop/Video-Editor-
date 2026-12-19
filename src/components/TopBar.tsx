import React, { useState, useRef, useEffect } from "react";
import {
  Undo2,
  Redo2,
  Save,
  Download,
  Settings,
  FilePlus2,
  Film,
  Check,
  RotateCcw,
} from "lucide-react";

interface TopBarProps {
  projectName: string;
  onRenameProject: (name: string) => void;
  onNewProject: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onSaveProject: () => void;
  saveStatus: "saved" | "saving" | "unsaved" | "error";
  lastSavedAt: number | null;
  onOpenExport: () => void;
  onOpenSettings: () => void;
  onResetWorkspace: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  projectName,
  onRenameProject,
  onNewProject,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onSaveProject,
  saveStatus,
  lastSavedAt,
  onOpenExport,
  onOpenSettings,
  onResetWorkspace,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(projectName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftName(projectName);
  }, [projectName]);

  useEffect(() => {
    if (editingName) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editingName]);

  const commitRename = () => {
    const cleaned = draftName.trim();
    if (cleaned && cleaned !== projectName) {
      onRenameProject(cleaned);
    } else {
      setDraftName(projectName);
    }
    setEditingName(false);
  };

  const formattedSave = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <header className="h-11 shrink-0 bg-[#111318] border-b border-[#1E222C] px-3 flex items-center justify-between gap-4 select-none">
      {/* Left: Brand & Project Name */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 shrink-0 pr-2.5 border-r border-[#1F232E]">
          <div className="w-6 h-6 rounded-md bg-[#2F80ED] flex items-center justify-center shadow-sm">
            <Film className="w-3.5 h-3.5 text-white" strokeWidth={2.2} />
          </div>
          <span className="text-[13px] font-bold tracking-[0.06em] text-white whitespace-nowrap">
            EDITLY
          </span>
        </div>

        <button
          onClick={onNewProject}
          title="New Project"
          className="flex items-center gap-1.5 h-7 px-2 rounded-md text-xs font-medium text-[#B8C0D0] hover:text-white hover:bg-[#1B1F29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">New</span>
        </button>

        <div className="min-w-0 flex items-center gap-2">
          {editingName ? (
            <input
              ref={inputRef}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") {
                  setDraftName(projectName);
                  setEditingName(false);
                }
              }}
              className="h-7 px-2 bg-[#0B0C10] border border-[#2F80ED] rounded-md text-xs font-medium text-white outline-none w-44 sm:w-56"
              aria-label="Project name"
            />
          ) : (
            <button
              onClick={() => setEditingName(true)}
              title="Click to rename project"
              className="h-7 px-2 rounded-md text-xs font-medium text-[#E6E9F0] hover:bg-[#1B1F29] transition-colors truncate max-w-[180px] sm:max-w-[260px] cursor-text"
            >
              {projectName}
            </button>
          )}
          <span className="hidden lg:inline text-[11px] text-[#6E7789] tabular-nums whitespace-nowrap">
            {saveStatus === "saving"
              ? "· Saving..."
              : saveStatus === "error"
                ? "· Save failed"
                : saveStatus === "unsaved"
                  ? "· Unsaved"
                  : formattedSave
                    ? `· Saved ${formattedSave}`
                    : ""}
          </span>
        </div>
      </div>

      {/* Right: History, Save, Settings, Export */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="flex items-center border-r border-[#232732] pr-2 mr-1 gap-0.5">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="h-7 w-7 flex items-center justify-center rounded text-[#C2C7D2] hover:text-white hover:bg-[#1E222B] disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            className="h-7 w-7 flex items-center justify-center rounded text-[#C2C7D2] hover:text-white hover:bg-[#1E222B] disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={onSaveProject}
          title="Save Project Locally (Ctrl+S)"
          className="h-7 px-2.5 flex items-center gap-1.5 rounded text-xs font-medium text-[#D2D6E0] hover:text-white bg-[#1B1F27] hover:bg-[#232833] border border-[#2B303D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {saveStatus === "saved" && lastSavedAt ? (
            <Check className="w-3.5 h-3.5 text-[#34D399]" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span className="hidden md:inline">Save</span>
        </button>

        <button
          onClick={onResetWorkspace}
          title="Reset Workspace Layout"
          aria-label="Reset Workspace"
          className="h-7 px-2.5 flex items-center gap-1.5 rounded text-xs font-medium text-[#C2C7D2] hover:text-white hover:bg-[#1E222B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Reset Workspace</span>
        </button>

        <button
          onClick={onOpenSettings}
          title="Projects & Settings"
          aria-label="Settings"
          className="h-7 px-2.5 flex items-center gap-1.5 rounded text-xs font-medium text-[#C2C7D2] hover:text-white hover:bg-[#1E222B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Settings</span>
        </button>

        <button
          onClick={onOpenExport}
          className="h-7 px-3 flex items-center gap-1.5 rounded text-xs font-semibold text-white bg-[#2F80ED] hover:bg-[#2670D4] transition-colors whitespace-nowrap shrink-0 ml-1 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
