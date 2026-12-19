import React, { useEffect, useRef } from "react";
import {
  Pencil,
  Copy,
  Clipboard,
  ClipboardPaste,
  Trash2,
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
  Lock,
  Unlock,
  Group,
  Ungroup,
  Type,
  Eye,
  EyeOff,
} from "lucide-react";
import type { TimelineClip } from "../types/editor";

export interface ContextMenuState {
  x: number;
  y: number;
  clipId: string;
}

interface ContextMenuProps {
  menu: ContextMenuState;
  clip: TimelineClip;
  multiCount: number;
  canPaste: boolean;
  canUngroup: boolean;
  isLocked: boolean;
  onClose: () => void;
  onEditText?: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDelete: () => void;
  onReorderLayer: (action: "forward" | "backward" | "front" | "back") => void;
  onToggleLock: () => void;
  onToggleVisible: () => void;
  onGroup?: () => void;
  onUngroup?: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  menu,
  clip,
  multiCount,
  canPaste,
  canUngroup,
  isLocked,
  onClose,
  onEditText,
  onRename,
  onDuplicate,
  onCopy,
  onPaste,
  onDelete,
  onReorderLayer,
  onToggleLock,
  onToggleVisible,
  onGroup,
  onUngroup,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const isVisual = clip.type !== "audio";
  const isText = clip.type === "text";
  const isVisible = clip.visible !== false;

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const left = Math.min(window.innerWidth - 204, Math.max(8, menu.x));
  const top = Math.min(window.innerHeight - 360, Math.max(8, menu.y));

  const Item: React.FC<{
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    shortcut?: string;
    danger?: boolean;
    disabled?: boolean;
    onClick: () => void;
  }> = ({ icon: Icon, label, shortcut, danger, disabled, onClick }) => (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        onClick();
        onClose();
      }}
      className={`w-full px-2.5 py-1.5 text-left text-[11px] flex items-center justify-between gap-2 rounded transition-colors ${
        disabled
          ? "opacity-40 cursor-not-allowed text-[#6E7685]"
          : danger
            ? "text-[#FCA5A5] hover:bg-[#4A1E24] hover:text-white cursor-pointer"
            : "text-[#D8DCE6] hover:bg-[#232A38] hover:text-white cursor-pointer"
      }`}
    >
      <span className="flex items-center gap-2 min-w-0">
        <Icon className="w-3.5 h-3.5 shrink-0 opacity-85" />
        <span className="truncate">{label}</span>
      </span>
      {shortcut && <span className="text-[9px] font-mono text-[#6E7685] shrink-0">{shortcut}</span>}
    </button>
  );

  return (
    <div
      ref={ref}
      role="menu"
      style={{ left, top }}
      className="fixed z-50 w-48 max-h-[calc(100dvh-16px)] overflow-y-auto rounded-md bg-[#161922] border border-[#2C3344] shadow-2xl p-1 select-none"
    >
      {isText && onEditText && !isLocked && (
        <Item icon={Type} label="Edit Text" shortcut="2×Click" onClick={onEditText} />
      )}
      <Item icon={Pencil} label="Rename" onClick={onRename} />

      <div className="my-1 h-px bg-[#252B38]" />

      <Item
        icon={Copy}
        label={multiCount > 1 ? `Duplicate (${multiCount})` : "Duplicate"}
        shortcut="Ctrl+D"
        onClick={onDuplicate}
      />
      <Item icon={Clipboard} label="Copy" shortcut="Ctrl+C" onClick={onCopy} />
      <Item icon={ClipboardPaste} label="Paste" shortcut="Ctrl+V" disabled={!canPaste} onClick={onPaste} />

      {(multiCount > 1 && onGroup) || (canUngroup && onUngroup) ? (
        <>
          <div className="my-1 h-px bg-[#252B38]" />
          {multiCount > 1 && onGroup && (
            <Item icon={Group} label={`Group (${multiCount})`} shortcut="Ctrl+G" onClick={onGroup} />
          )}
          {canUngroup && onUngroup && (
            <Item icon={Ungroup} label="Ungroup" shortcut="Ctrl+Shift+G" onClick={onUngroup} />
          )}
        </>
      ) : null}

      {isVisual && (
        <>
          <div className="my-1 h-px bg-[#252B38]" />
          <Item icon={ChevronsUp} label="Bring to Front" onClick={() => onReorderLayer("front")} />
          <Item icon={ArrowUp} label="Bring Forward" onClick={() => onReorderLayer("forward")} />
          <Item icon={ArrowDown} label="Send Backward" onClick={() => onReorderLayer("backward")} />
          <Item icon={ChevronsDown} label="Send to Back" onClick={() => onReorderLayer("back")} />
          <Item
            icon={isVisible ? EyeOff : Eye}
            label={isVisible ? "Hide Layer" : "Show Layer"}
            onClick={onToggleVisible}
          />
        </>
      )}

      <div className="my-1 h-px bg-[#252B38]" />
      <Item
        icon={isLocked ? Unlock : Lock}
        label={isLocked ? "Unlock" : "Lock"}
        onClick={onToggleLock}
      />
      <Item
        icon={Trash2}
        label={multiCount > 1 ? `Delete (${multiCount})` : "Delete"}
        shortcut="Del"
        danger
        disabled={isLocked && multiCount <= 1}
        onClick={onDelete}
      />
    </div>
  );
};
