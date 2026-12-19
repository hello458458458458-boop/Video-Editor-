import React, { useRef, useState } from "react";
import {
  Upload,
  Plus,
  Trash2,
  Film,
  Image as ImageIcon,
  Music,
  AlertCircle,
  Loader2,
  Layers,
} from "lucide-react";
import type { MediaAsset, MediaType } from "../../types/editor";
import { formatFileSize, formatTimecode } from "../../engine/timelineLogic";

interface MediaPanelProps {
  mediaAssets: MediaAsset[];
  importing: boolean;
  importError: string | null;
  onClearError: () => void;
  onImportFiles: (files: FileList | File[]) => void;
  onCreateColorCard: (label: string, color: string, accent: string) => void;
  onAddToTimeline: (asset: MediaAsset) => void;
  onRemoveAsset: (assetId: string) => void;
  onPreviewAsset: (asset: MediaAsset) => void;
}

const BACKDROP_SWATCHES = [
  { label: "Obsidian Studio", color: "#141821", accent: "#222938" },
  { label: "Slate Blue", color: "#17253B", accent: "#243B5C" },
  { label: "Deep Teal", color: "#0F292E", accent: "#1A434A" },
  { label: "Warm Charcoal", color: "#211D1A", accent: "#362E29" },
];

export const MediaPanel: React.FC<MediaPanelProps> = ({
  mediaAssets,
  importing,
  importError,
  onClearError,
  onImportFiles,
  onCreateColorCard,
  onAddToTimeline,
  onRemoveAsset,
  onPreviewAsset,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState<"all" | MediaType>("all");
  const [isDragOver, setIsDragOver] = useState(false);

  const filtered = mediaAssets.filter((a) => filter === "all" || a.type === filter);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onImportFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-[#232732] space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[#F1F3F5]">Media Library</h2>
          <span className="text-[11px] text-[#7D8597] tabular-nums">{mediaAssets.length} items</span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="video/*,image/*,audio/*,.mp4,.webm,.mov,.png,.jpg,.jpeg,.webp,.gif,.mp3,.wav,.ogg,.m4a"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onImportFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />

        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={importing}
          className="w-full h-9 rounded bg-[#2F80ED] hover:bg-[#2670D4] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {importing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Importing...</span>
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5" />
              <span>Import Media</span>
            </>
          )}
        </button>

        {/* Filter segmented tabs */}
        <div className="grid grid-cols-4 gap-0.5 p-0.5 rounded bg-[#0E0F12] border border-[#232732]">
          {(["all", "video", "image", "audio"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`h-6 rounded text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                filter === tab
                  ? "bg-[#1E2430] text-white"
                  : "text-[#8B93A5] hover:text-[#D2D6E0]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {importError && (
        <div className="mx-3 mt-2.5 p-2.5 rounded bg-[#2A171A] border border-[#5B262E] text-[11px] text-[#FCA5A5] flex items-start gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#F87171]" />
          <div className="flex-1 min-w-0">
            <p className="leading-relaxed">{importError}</p>
            <button
              onClick={onClearError}
              className="mt-1 text-[10px] font-semibold underline text-[#FECACA] hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`flex-1 overflow-y-auto p-3 space-y-3 transition-colors ${
          isDragOver ? "bg-[#172133]" : ""
        }`}
      >
        {filtered.length === 0 ? (
          <div
            className={`rounded border border-dashed p-5 text-center transition-colors ${
              isDragOver ? "border-[#2F80ED] bg-[#162032]" : "border-[#2A303E] bg-[#111318]"
            }`}
          >
            <Upload className="w-5 h-5 text-[#6E7685] mx-auto mb-2" />
            <p className="text-xs font-medium text-[#D2D6E0]">
              {mediaAssets.length === 0 ? "Drop videos, images, or audio" : `No ${filter} files imported`}
            </p>
            <p className="text-[11px] text-[#7D8597] mt-1 leading-relaxed">
              Supports MP4, WebM, MOV, PNG, JPG, WebP, MP3, WAV, OGG. Stored locally in your browser.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filtered.map((asset) => (
              <div
                key={asset.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("application/editly-media", asset.id);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => onPreviewAsset(asset)}
                className="group rounded border border-[#242834] bg-[#181B22] hover:border-[#3A4254] overflow-hidden cursor-grab active:cursor-grabbing transition-colors"
              >
                <div className="relative aspect-video bg-[#0E0F12] flex items-center justify-center overflow-hidden">
                  {asset.thumbnailUrl ? (
                    <img
                      src={asset.thumbnailUrl}
                      alt={asset.name}
                      className="w-full h-full object-cover"
                      draggable={false}
                    />
                  ) : asset.type === "audio" ? (
                    <div className="w-full h-full flex items-center justify-center gap-0.5 px-2 bg-[#131922]">
                      {(asset.waveform && asset.waveform.length > 0
                        ? asset.waveform.filter((_, idx) => idx % 4 === 0)
                        : Array.from({ length: 24 }, () => 0.35)
                      ).map((peak, i) => (
                        <div
                          key={i}
                          className="w-1 bg-[#34D399]/75 rounded-sm"
                          style={{ height: `${Math.max(12, peak * 72)}%` }}
                        />
                      ))}
                    </div>
                  ) : asset.type === "video" ? (
                    <Film className="w-5 h-5 text-[#6E7685]" />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-[#6E7685]" />
                  )}

                  {/* Quick hover controls (desktop hover pointers) */}
                  <div className="hidden [@media(hover:hover)]:flex absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToTimeline(asset);
                      }}
                      title="Add to timeline"
                      className="w-7 h-7 rounded bg-[#2F80ED] hover:bg-[#2670D4] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveAsset(asset.id);
                      }}
                      title="Remove media"
                      className="w-7 h-7 rounded bg-[#1E222B] hover:bg-[#DC2626] text-[#E5E9F0] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Always-reachable quick action buttons on touch devices */}
                  <div className="[@media(hover:hover)]:hidden absolute top-1.5 right-1.5 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToTimeline(asset);
                      }}
                      title="Add to timeline"
                      aria-label={`Add ${asset.name} to timeline`}
                      className="w-8 h-8 rounded-md bg-[#2F80ED]/95 text-white flex items-center justify-center shadow cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveAsset(asset.id);
                      }}
                      title="Remove media"
                      aria-label={`Remove ${asset.name}`}
                      className="w-8 h-8 rounded-md bg-[#181C24]/90 text-[#E5E9F0] flex items-center justify-center shadow cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Type + duration line */}
                  <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/75 text-[10px] font-mono tabular-nums text-[#F1F3F5]">
                    {formatTimecode(asset.duration)}
                  </span>
                </div>

                <div className="px-2 py-1.5">
                  <p className="text-[11px] font-medium text-[#E5E9F0] truncate" title={asset.name}>
                    {asset.name}
                  </p>
                  <div className="flex items-center gap-1 text-[10px] text-[#7D8597] mt-0.5 tabular-nums">
                    {asset.type === "video" ? (
                      <Film className="w-2.5 h-2.5 shrink-0" />
                    ) : asset.type === "audio" ? (
                      <Music className="w-2.5 h-2.5 shrink-0" />
                    ) : (
                      <ImageIcon className="w-2.5 h-2.5 shrink-0" />
                    )}
                    <span className="truncate">
                      {asset.width > 0 ? `${asset.width}x${asset.height}` : formatFileSize(asset.size)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Solid backdrop generator for quick title scenes */}
        <div className="pt-2 border-t border-[#232732]">
          <div className="flex items-center gap-1.5 mb-2">
            <Layers className="w-3 h-3 text-[#7D8597]" />
            <h3 className="text-[11px] font-semibold text-[#C2C7D2]">Studio Backdrops</h3>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {BACKDROP_SWATCHES.map((sw) => (
              <button
                key={sw.label}
                onClick={() => onCreateColorCard(sw.label, sw.color, sw.accent)}
                className="h-9 rounded border border-[#2A2F3B] hover:border-[#4B5568] px-2 flex items-center gap-2 bg-[#161920] text-left transition-colors cursor-pointer"
              >
                <span
                  className="w-4 h-4 rounded-sm shrink-0 border border-white/15"
                  style={{ background: `linear-gradient(135deg, ${sw.color}, ${sw.accent})` }}
                />
                <span className="text-[10px] font-medium text-[#D2D6E0] truncate">{sw.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
