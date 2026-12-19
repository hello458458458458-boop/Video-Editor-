import React, { useState } from "react";

interface ResizeHandleProps {
  orientation: "vertical" | "horizontal";
  ariaLabel: string;
  onDragStart: () => number; // returns starting pixel size
  onDragDelta: (startSize: number, deltaPx: number) => void; // live DOM update
  onDragEnd: () => void; // commit final value to React state + localStorage
  onDoubleClick?: () => void;
}

export const ResizeHandle: React.FC<ResizeHandleProps> = ({
  orientation,
  ariaLabel,
  onDragStart,
  onDragDelta,
  onDragEnd,
  onDoubleClick,
}) => {
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const startCoord = orientation === "vertical" ? e.clientX : e.clientY;
    const startSize = onDragStart();
    setDragging(true);

    const prevUserSelect = document.body.style.userSelect;
    const prevCursor = document.body.style.cursor;
    document.body.style.userSelect = "none";
    document.body.style.cursor = orientation === "vertical" ? "col-resize" : "row-resize";

    const handleMove = (ev: PointerEvent) => {
      const currentCoord = orientation === "vertical" ? ev.clientX : ev.clientY;
      onDragDelta(startSize, currentCoord - startCoord);
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
      document.body.style.userSelect = prevUserSelect;
      document.body.style.cursor = prevCursor;
      setDragging(false);
      onDragEnd();
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
  };

  if (orientation === "vertical") {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={ariaLabel}
        title={`${ariaLabel} (double-click to reset)`}
        onPointerDown={handlePointerDown}
        onDoubleClick={onDoubleClick}
        className={`relative w-[3px] shrink-0 z-30 cursor-col-resize group transition-colors ${
          dragging ? "bg-[#2F80ED]" : "bg-[#232732] hover:bg-[#2F80ED]"
        }`}
      >
        {/* Extended hit target for effortless grabbing */}
        <div className="absolute inset-y-0 -left-[3px] -right-[3px]" />
      </div>
    );
  }

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label={ariaLabel}
      title={`${ariaLabel} (double-click to reset)`}
      onPointerDown={handlePointerDown}
      onDoubleClick={onDoubleClick}
      className={`relative h-[3px] w-full shrink-0 z-30 cursor-row-resize group transition-colors ${
        dragging ? "bg-[#2F80ED]" : "bg-[#232732] hover:bg-[#2F80ED]"
      }`}
    >
      {/* Extended hit target for effortless grabbing */}
      <div className="absolute inset-x-0 -top-[3px] -bottom-[3px]" />
    </div>
  );
};
