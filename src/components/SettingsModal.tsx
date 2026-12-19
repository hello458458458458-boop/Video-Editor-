import React from "react";
import { X, FolderOpen, Trash2, FilePlus2, RotateCcw } from "lucide-react";
import type { ProjectData, StudioSettings } from "../types/editor";
import { formatTimecode, getProjectDuration } from "../engine/timelineLogic";

interface SettingsModalProps {
  currentProjectId: string;
  recentProjects: ProjectData[];
  settings: StudioSettings;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onOpenProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onNewProject: () => void;
  onResetWorkspace: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  currentProjectId,
  recentProjects,
  settings,
  onUpdateSettings,
  onOpenProject,
  onDeleteProject,
  onNewProject,
  onResetWorkspace,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg rounded-t-2xl sm:rounded-lg bg-[#14161B] border border-[#2A2F3B] shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] pb-safe animate-sheet-up">
        <div className="px-4 py-3 border-b border-[#232732] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-white">Projects & Settings</h2>
            <p className="text-[11px] text-[#7D8597]">
              Projects and imported media are saved locally using IndexedDB.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg sm:rounded flex items-center justify-center text-[#8B93A5] hover:text-white hover:bg-[#1E222B] cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-5">
          {/* Recent projects */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#E5E9F0]">Recent Local Projects</h3>
              <button
                onClick={() => {
                  onNewProject();
                  onClose();
                }}
                className="h-6 px-2 rounded bg-[#2F80ED] hover:bg-[#2670D4] text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer"
              >
                <FilePlus2 className="w-3 h-3" />
                <span>New Project</span>
              </button>
            </div>

            {recentProjects.length === 0 ? (
              <p className="text-[11px] text-[#7D8597] rounded border border-dashed border-[#2A303E] p-3">
                No saved projects yet. Click Save in the top bar or enable autosave below.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {recentProjects.map((proj) => {
                  const isCurrent = proj.id === currentProjectId;
                  return (
                    <div
                      key={proj.id}
                      className={`rounded border px-3 py-2 flex items-center justify-between gap-3 ${
                        isCurrent
                          ? "border-[#2F80ED] bg-[#182233]"
                          : "border-[#252A36] bg-[#101217]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F1F3F5] truncate">
                          {proj.name}
                          {isCurrent && (
                            <span className="ml-2 text-[10px] font-normal text-[#60A5FA]">
                              Open
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-[#7D8597] tabular-nums mt-0.5">
                          {proj.aspectRatio} · {formatTimecode(getProjectDuration(proj.clips))} ·{" "}
                          {proj.clips.length} clips · Updated{" "}
                          {new Date(proj.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!isCurrent && (
                          <button
                            onClick={() => {
                              onOpenProject(proj.id);
                              onClose();
                            }}
                            className="h-6 px-2 rounded bg-[#202634] hover:bg-[#2C3548] text-[11px] text-[#E5E9F0] flex items-center gap-1 cursor-pointer"
                          >
                            <FolderOpen className="w-3 h-3" />
                            <span>Open</span>
                          </button>
                        )}
                        <button
                          onClick={() => onDeleteProject(proj.id)}
                          title="Delete project"
                          className="w-6 h-6 rounded text-[#9AA3B5] hover:text-[#FCA5A5] hover:bg-[#3A1A1F] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Studio preferences */}
          <div className="pt-3 border-t border-[#232732] space-y-3">
            <h3 className="text-xs font-semibold text-[#E5E9F0]">Editor Preferences</h3>

            <div className="flex items-center justify-between text-xs">
              <span className="text-[#C2C7D2]">Autosave to IndexedDB</span>
              <input
                type="checkbox"
                checked={settings.autosaveEnabled}
                onChange={(e) => onUpdateSettings({ autosaveEnabled: e.target.checked })}
                className="accent-[#2F80ED] w-4 h-4 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-[#C2C7D2]">Autosave interval (seconds)</span>
              <input
                type="number"
                min={5}
                max={120}
                value={settings.autosaveIntervalSec}
                onChange={(e) =>
                  onUpdateSettings({
                    autosaveIntervalSec: Math.max(5, Math.min(120, parseInt(e.target.value, 10) || 15)),
                  })
                }
                className="w-20 h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 font-mono text-xs tabular-nums text-white outline-none"
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-[#C2C7D2]">Default image clip duration (s)</span>
              <input
                type="number"
                min={1}
                max={30}
                value={settings.defaultImageDuration}
                onChange={(e) =>
                  onUpdateSettings({
                    defaultImageDuration: Math.max(1, Math.min(30, parseInt(e.target.value, 10) || 5)),
                  })
                }
                className="w-20 h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 font-mono text-xs tabular-nums text-white outline-none"
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-[#C2C7D2]">Workspace panel layout</span>
              <button
                onClick={() => {
                  onClose();
                  onResetWorkspace();
                }}
                className="h-7 px-2.5 rounded bg-[#1E232E] hover:bg-[#2A3140] border border-[#2F3647] text-[11px] font-medium text-[#E5E9F0] flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Workspace</span>
              </button>
            </div>
          </div>

          {/* Shortcuts reference */}
          <div className="pt-3 border-t border-[#232732] space-y-1.5">
            <h3 className="text-xs font-semibold text-[#E5E9F0]">Keyboard Shortcuts</h3>
            <div className="grid grid-cols-2 gap-y-1 gap-x-4 text-[11px] text-[#9AA3B5]">
              <div className="flex justify-between">
                <span>Play / Pause</span>
                <span className="font-mono text-[#E5E9F0]">Space</span>
              </div>
              <div className="flex justify-between">
                <span>Split Clip</span>
                <span className="font-mono text-[#E5E9F0]">S</span>
              </div>
              <div className="flex justify-between">
                <span>Delete Clip</span>
                <span className="font-mono text-[#E5E9F0]">Del</span>
              </div>
              <div className="flex justify-between">
                <span>Save Project</span>
                <span className="font-mono text-[#E5E9F0]">Ctrl+S</span>
              </div>
              <div className="flex justify-between">
                <span>Undo</span>
                <span className="font-mono text-[#E5E9F0]">Ctrl+Z</span>
              </div>
              <div className="flex justify-between">
                <span>Redo</span>
                <span className="font-mono text-[#E5E9F0]">Ctrl+Shift+Z</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
