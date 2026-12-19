import React from "react";
import {
  FolderOpen,
  Music,
  Type,
  Smile,
  Sparkles,
  Sliders,
  ArrowLeftRight,
  Layers,
  Clapperboard,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { SidebarTab } from "../types/editor";

interface SidebarNavProps {
  activeTab: SidebarTab;
  onSelectTab: (tab: SidebarTab) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  width?: number;
  variant?: "sidebar" | "bottom";
  hasOpenMobileSheet?: boolean;
}

const DESKTOP_NAV_ITEMS: { id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "media", label: "Media", icon: FolderOpen },
  { id: "audio", label: "Audio", icon: Music },
  { id: "text", label: "Text", icon: Type },
  { id: "stickers", label: "Stickers", icon: Smile },
  { id: "effects", label: "Effects", icon: Sparkles },
  { id: "filters", label: "Filters", icon: Sliders },
  { id: "transitions", label: "Transitions", icon: ArrowLeftRight },
  { id: "animations", label: "Animate", icon: Clapperboard },
  { id: "layers", label: "Layers", icon: Layers },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeTab,
  onSelectTab,
  collapsed = false,
  onToggleCollapse,
  width = 68,
  variant = "sidebar",
  hasOpenMobileSheet = false,
}) => {
  if (variant === "bottom") {
    return (
      <nav
        aria-label="Mobile editing tools"
        className="w-full shrink-0 bg-[#14161B]/95 backdrop-blur-md border-t border-[#232732] select-none pb-safe z-30"
      >
        <div className="flex items-stretch overflow-x-auto no-scrollbar px-1 py-1 gap-0.5">
          {DESKTOP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = hasOpenMobileSheet && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-w-[54px] flex-1 h-[50px] px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-[#1D283D] text-[#60A5FA]"
                    : "text-[#9AA3B5] active:bg-[#1E2330] active:text-white"
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="text-[10px] font-medium leading-none tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    );
  }

  if (collapsed) {
    return (
      <nav
        aria-label="Editing categories collapsed"
        className="w-[28px] shrink-0 bg-[#14161B] border-r border-[#232732] flex flex-col items-center py-2 select-none"
      >
        <button
          onClick={onToggleCollapse}
          title="Expand navigation sidebar"
          aria-label="Expand navigation sidebar"
          className="w-6 h-8 rounded bg-[#1A1D24] hover:bg-[#232834] text-[#9AA3B5] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </nav>
    );
  }

  const showLabels = width >= 62;

  return (
    <nav
      aria-label="Editing categories"
      style={{ width }}
      className="shrink-0 bg-[#14161B] border-r border-[#232732] flex flex-col items-center py-2 gap-1 select-none overflow-y-auto overflow-x-hidden"
    >
      {DESKTOP_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onSelectTab(item.id)}
            title={item.label}
            className={`w-[calc(100%-8px)] py-2 rounded-md flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
              active
                ? "bg-[#1D283D] text-[#60A5FA]"
                : "text-[#8B93A5] hover:text-[#E5E9F0] hover:bg-[#1B1F28]"
            }`}
          >
            <Icon className="w-[18px] h-[18px] shrink-0" />
            {showLabels && (
              <span className="text-[10px] font-medium leading-none tracking-tight truncate max-w-full px-1">
                {item.label}
              </span>
            )}
          </button>
        );
      })}

      {onToggleCollapse && (
        <button
          onClick={onToggleCollapse}
          title="Collapse navigation sidebar"
          aria-label="Collapse navigation sidebar"
          className="mt-auto w-[calc(100%-8px)] py-1.5 rounded text-[#6E7685] hover:text-white hover:bg-[#1B1F28] flex items-center justify-center cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      )}
    </nav>
  );
};
