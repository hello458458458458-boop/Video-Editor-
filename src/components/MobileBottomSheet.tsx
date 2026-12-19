import React, { useRef, useState } from "react";
import { X } from "lucide-react";

interface MobileBottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  heightClassName?: string;
  children: React.ReactNode;
}

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  open,
  title,
  subtitle,
  onClose,
  heightClassName = "h-[64dvh] max-h-[82dvh]",
  children,
}) => {
  const dragStartY = useRef<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  if (!open) return null;

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartY.current = e.clientY;
    setDragOffset(0);
    const onMove = (ev: PointerEvent) => {
      if (dragStartY.current === null) return;
      const dy = Math.max(0, ev.clientY - dragStartY.current);
      setDragOffset(dy);
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      const dy = dragStartY.current !== null ? ev.clientY - dragStartY.current : 0;
      dragStartY.current = null;
      setDragOffset(0);
      if (dy > 72) {
        onClose();
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end">
      {/* Dismissible backdrop */}
      <button
        type="button"
        aria-label={`Close ${title}`}
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[1.5px] cursor-default"
      />

      {/* Bottom sheet panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={dragOffset > 0 ? { transform: `translateY(${dragOffset}px)` } : undefined}
        className={`relative z-10 w-full ${heightClassName} bg-[#14161B] border-t border-[#2A303E] rounded-t-2xl shadow-[0_-16px_44px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden animate-sheet-up pb-safe`}
      >
        {/* Drag handle + compact header */}
        <div
          onPointerDown={handlePointerDown}
          className="shrink-0 touch-none select-none border-b border-[#232732] bg-[#161920] px-3 pt-2 pb-2"
        >
          <div className="w-10 h-1 rounded-full bg-[#3A4254] mx-auto mb-2" />
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-xs font-semibold text-[#F1F3F5] truncate">{title}</h3>
              {subtitle && (
                <p className="text-[10px] text-[#7D8597] truncate">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="min-w-[38px] min-h-[38px] rounded-lg bg-[#1E222B] hover:bg-[#282E3A] text-[#C2C7D2] hover:text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{children}</div>
      </div>
    </div>
  );
};
