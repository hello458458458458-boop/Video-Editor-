import React, { useState } from "react";
import {
  Film,
  Undo2,
  Redo2,
  Save,
  Download,
  FolderOpen,
  FilePlus2,
  Check,
  RotateCcw,
  ArrowLeft,
} from "lucide-react";
import type { AspectRatio } from "../types/editor";
import type { ViewportTier } from "../engine/responsive";

interface TopBarProps {
  projectName: string;
  aspectRatio: AspectRatio;
  canUndo: boolean;
  canRedo: boolean;
  saving: boolean;
  lastSavedAt: number | null;
  viewportTier?: ViewportTier;
  mobileBackTitle?: string;
  onMobileBack?: () => void;
  onRenameProject: (name: string) => void;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSaveProject: () => void;
  onNewProject: () => void;
  onResetWorkspace: () => void;
  onOpenSettings: () => void;
  onOpenExport: () => void;
}

const ASPECT_OPTIONS: { value: AspectRatio; label: string }[] = [
  { value: "16:9", label: "16:9" },
  { value: "9:16", label: "9:16" },
  { value: "1:1", label: "1:1" },
  { value: "4:5", label: "4:5" },
];

export const TopBar: React.FC<TopBarProps> = ({
  projectName,
  aspectRatio,
  canUndo,
  canRedo,
  saving,
  lastSavedAt,
  viewportTier = "desktop",
  mobileBackTitle = "Projects & Settings",
  onMobileBack,
  onRenameProject,
  onChangeAspectRatio,
  onUndo,
  onRedo,
  onSaveProject,
  onNewProject,
  onResetWorkspace,
  onOpenSettings,
  onOpenExport,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(projectName);

  const commitRename = () => {
    const trimmed = draft.trim() || "Untitled Project";
    onRenameProject(trimmed);
    setDraft(trimmed);
    setEditing(false);
  };

  const isMobile = viewportTier === "mobile";

  if (isMobile) {
    return (
      <header className="h-12 shrink-0 bg-[#14161B] border-b border-[#232732] px-1.5 flex items-center justify-between gap-1 select-none pt-safe">
        {/* Left: Back button + editable Project Name */}
        <div className="flex items-center gap-1 min-w-0 flex-1">
          <button
            type="button"
            onClick={onMobileBack || onOpenSettings}
            title={mobileBackTitle}
            aria-label={mobileBackTitle}
            className="w-10 h-10 rounded-lg text-[#D2D6E0] hover:text-white active:bg-[#232834] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {editing ? (
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") {
                  setDraft(projectName);
                  setEditing(false);
                }
              }}
              aria-label="Project name"
              className="h-8 min-w-0 flex-1 max-w-[140px] px-2 rounded bg-[#0E0F12] border border-[#2F80ED] text-xs font-medium text-white outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraft(projectName);
                setEditing(true);
              }}
              title="Tap to rename project"
              className="h-9 px-1.5 rounded text-xs font-semibold text-[#F1F3F5] hover:bg-[#1B1F29] truncate text-left min-w-0 flex-1 cursor-text"
            >
              {projectName}
            </button>
          )}
        </div>

        {/* Right: Undo, Redo, Save, Export */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo"
            aria-label="Undo"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#C2C7D2] hover:text-white active:bg-[#232834] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo"
            aria-label="Redo"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#C2C7D2] hover:text-white active:bg-[#232834] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onSaveProject}
            title={saving ? "Saving..." : lastSavedAt ? "Saved locally" : "Save Project"}
            aria-label="Save project"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#C2C7D2] hover:text-white active:bg-[#232834] relative cursor-pointer transition-colors"
          >
            {lastSavedAt && !saving ? (
              <Check className="w-4 h-4 text-[#4ADE80]" />
            ) : (
              <Save className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            className="h-9 px-2.5 ml-0.5 rounded-lg bg-[#2F80ED] active:bg-[#2566BF] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </header>
    );
  }

  return (
    <header className="h-12 shrink-0 bg-[#14161B] border-b border-[#232732] px-2.5 lg:px-3 flex items-center justify-between gap-2 select-none">
      {/* Left: Brand + Project Title */}
      <div className="flex items-center gap-2 lg:gap-2.5 min-w-0">
        <div className="flex items-center gap-2 pr-2 lg:pr-2.5 border-r border-[#262B37] shrink-0">
          <div className="w-6 h-6 rounded bg-[#2F80ED] flex items-center justify-center">
            <Film className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-sm font-bold tracking-tight text-white">EDITLY</span>
        </div>

        <div className="flex items-center gap-1.5 min-w-0">
          {editing ? (
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") {
                  setDraft(projectName);
                  setEditing(false);
                }
              }}
              className="h-7 px-2 rounded bg-[#0E0F12] border border-[#2F80ED] text-xs font-medium text-white outline-none w-36 lg:w-44"
            />
          ) : (
            <button
              onClick={() => {
                setDraft(projectName);
                setEditing(true);
              }}
              title="Click to rename project"
              className="h-7 px-2 rounded-md text-xs font-medium text-[#E6E9F0] hover:bg-[#1B1F29] transition-colors truncate max-w-[140px] lg:max-w-[240px] cursor-text"
            >
              {projectName}
            </button>
          )}

          <button
            onClick={onNewProject}
            title="New project"
            className="h-7 px-2 rounded-md text-[11px] font-medium text-[#9AA3B5] hover:text-white hover:bg-[#1B1F29] flex items-center gap-1 transition-colors cursor-pointer shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">New</span>
          </button>

          <button
            onClick={onResetWorkspace}
            title="Reset workspace layout and view"
            className="h-7 px-2 rounded-md text-[11px] font-medium text-[#9AA3B5] hover:text-white hover:bg-[#1B1F29] flex items-center gap-1 transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Center: Undo/Redo + Aspect Ratio */}
      <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
        <div className="flex items-center gap-0.5 bg-[#0E0F12] border border-[#232732] rounded p-0.5">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="w-7 h-6 rounded flex items-center justify-center text-[#C2C7D2] hover:bg-[#1D212B] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            className="w-7 h-6 rounded flex items-center justify-center text-[#C2C7D2] hover:bg-[#1D212B] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center bg-[#0E0F12] border border-[#232732] rounded p-0.5">
          {ASPECT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onChangeAspectRatio(opt.value)}
              className={`h-6 px-1.5 lg:px-2 rounded text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                aspectRatio === opt.value
                  ? "bg-[#242B3A] text-white"
                  : "text-[#8B93A5] hover:text-[#D8DCE6]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Save, Projects, Export */}
      <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
        <button
          onClick={onSaveProject}
          title="Save project locally (Ctrl+S)"
          className="h-7 px-2 lg:px-2.5 rounded bg-[#1B1F29] hover:bg-[#242A37] border border-[#2A303E] text-[11px] font-medium text-[#E5E9F0] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {lastSavedAt && !saving ? (
            <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span className="hidden lg:inline">{saving ? "Saving..." : lastSavedAt ? "Saved" : "Save"}</span>
        </button>

        <button
          onClick={onOpenSettings}
          title="Projects & Settings"
          className="h-7 px-2 lg:px-2.5 rounded bg-[#1B1F29] hover:bg-[#242A37] border border-[#2A303E] text-[11px] font-medium text-[#C8CDD8] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Projects</span>
        </button>

        <button
          onClick={onOpenExport}
          className="h-7 px-2.5 lg:px-3 rounded bg-[#2F80ED] hover:bg-[#2670D4] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
