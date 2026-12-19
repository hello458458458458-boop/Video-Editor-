import React from "react";
import {
  FolderOpen,
  Music,
  Type,
  Sticker,
  Sparkles,
  ArrowLeftRight,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Zap,
  Layers,
} from "lucide-react";
import type { SidebarTab } from "../types/editor";

interface SidebarNavProps {
  activeTab: SidebarTab;
  onSelectTab: (tab: SidebarTab) => void;
  width: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mediaPanelCollapsed: boolean;
  onExpandMediaPanel: () => void;
}

const NAV_ITEMS: Array<{ id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "media", label: "Media", icon: FolderOpen },
  { id: "audio", label: "Audio", icon: Music },
  { id: "text", label: "Text", icon: Type },
  { id: "stickers", label: "Stickers", icon: Sticker },
  { id: "effects", label: "Effects", icon: Sparkles },
  { id: "transitions", label: "Transit", icon: ArrowLeftRight },
  { id: "filters", label: "Filters", icon: SlidersHorizontal },
  { id: "animations", label: "Animate", icon: Zap },
  { id: "layers", label: "Layers", icon: Layers },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeTab,
  onSelectTab,
  width,
  collapsed,
  onToggleCollapse,
  mediaPanelCollapsed,
  onExpandMediaPanel,
}) => {
  if (collapsed) {
    return (
      <nav
        aria-label="Collapsed workspace tools"
        className="w-7 h-full shrink-0 bg-[#101217] flex flex-col items-center py-2 select-none"
      >
        <button
          onClick={onToggleCollapse}
          title="Expand left sidebar"
          aria-label="Expand left sidebar"
          className="w-5 h-7 rounded flex items-center justify-center text-[#8B93A5] hover:text-white hover:bg-[#1E222B] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </nav>
    );
  }

  const isWide = width >= 108;
  const isCompact = width < 62;

  return (
    <nav
      aria-label="Workspace tools"
      className="w-full h-full bg-[#101217] flex flex-col py-2 select-none overflow-hidden"
    >
      <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col items-center gap-1.5 px-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                if (mediaPanelCollapsed) onExpandMediaPanel();
              }}
              title={item.id === "transitions" ? "Transitions" : item.label}
              className={`w-full rounded-md flex items-center transition-colors cursor-pointer ${
                isWide
                  ? "flex-row justify-start gap-2.5 px-2.5 py-2"
                  : isCompact
                    ? "flex-col justify-center py-2.5"
                    : "flex-col justify-center gap-1 py-2"
              } ${
                active
                  ? "bg-[#1D2433] text-[#60A5FA]"
                  : "text-[#8B93A5] hover:text-[#E5E9F0] hover:bg-[#171A21]"
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              {!isCompact && (
                <span
                  className={`${
                    isWide ? "text-xs" : "text-[10px]"
                  } font-medium leading-none tracking-[0.01em] whitespace-nowrap truncate`}
                >
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Collapse button docked cleanly at bottom */}
      <div className="pt-2 px-1 border-t border-[#1D212B] flex justify-center shrink-0">
        <button
          onClick={onToggleCollapse}
          title="Collapse left sidebar"
          aria-label="Collapse left sidebar"
          className={`h-7 rounded flex items-center justify-center gap-1.5 text-[#7D8597] hover:text-white hover:bg-[#1A1E27] transition-colors cursor-pointer ${
            isWide ? "w-full px-2.5 justify-start" : "w-9"
          }`}
        >
          <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
          {isWide && <span className="text-[11px] font-medium whitespace-nowrap">Collapse</span>}
        </button>
      </div>
    </nav>
  );
};
