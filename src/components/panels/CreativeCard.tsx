import React from "react";
import { Heart, Check } from "lucide-react";

interface CreativeCardProps {
  name: string;
  subtitle?: string;
  background: string;
  cssFilter?: string;
  active?: boolean;
  favorite?: boolean;
  disabled?: boolean;
  onSelect: () => void;
  onToggleFavorite: () => void;
  previewBadge?: string;
}

export const CreativeCard: React.FC<CreativeCardProps> = ({
  name,
  subtitle,
  background,
  cssFilter,
  active,
  favorite,
  disabled,
  onSelect,
  onToggleFavorite,
  previewBadge,
}) => {
  return (
    <div
      className={`group relative rounded border overflow-hidden transition-colors ${
        active
          ? "border-[#2F80ED] bg-[#1A2538]"
          : "border-[#252A36] bg-[#161920] hover:border-[#3E495F]"
      } ${disabled ? "opacity-45" : ""}`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={onSelect}
        className="w-full text-left cursor-pointer disabled:cursor-not-allowed block"
      >
        <div className="relative h-12 w-full overflow-hidden bg-[#0E0F12]">
          <div
            className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-110"
            style={{
              background,
              filter: cssFilter && cssFilter !== "none" ? cssFilter : undefined,
            }}
          />
          {previewBadge && (
            <span className="absolute bottom-1 left-1 px-1 py-0.5 rounded bg-black/65 font-mono text-[9px] text-[#E5E9F0] leading-none">
              {previewBadge}
            </span>
          )}
          {active && (
            <span className="absolute top-1 left-1 w-4 h-4 rounded-full bg-[#2F80ED] text-white flex items-center justify-center shadow">
              <Check className="w-2.5 h-2.5" />
            </span>
          )}
        </div>
        <div className="px-2 py-1.5">
          <span className="text-[11px] font-medium text-[#E5E9F0] block truncate">
            {name}
          </span>
          {subtitle && (
            <span className="text-[9px] text-[#7D8597] block truncate mt-0.5">
              {subtitle}
            </span>
          )}
        </div>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite();
        }}
        title={favorite ? "Remove from favorites" : "Add to favorites"}
        aria-label={favorite ? `Remove ${name} from favorites` : `Favorite ${name}`}
        className={`absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center transition-opacity cursor-pointer ${
          favorite
            ? "bg-black/75 text-[#F43F5E] opacity-100"
            : "bg-black/60 text-[#CBD5E1] opacity-90 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 hover:text-white"
        }`}
      >
        <Heart className={`w-2.5 h-2.5 ${favorite ? "fill-current" : ""}`} />
      </button>
    </div>
  );
};
