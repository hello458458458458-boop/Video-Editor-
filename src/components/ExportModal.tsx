import React, { useMemo, useRef, useState } from "react";
import { X, Download, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type {
  AspectRatio,
  ExportProgressState,
  ExportSettings,
  MediaAsset,
  TimelineClip,
  Track,
} from "../types/editor";
import {
  is4KSupported,
  pickSupportedMimeType,
  runProjectExport,
} from "../engine/exportEngine";
import { getExportCapabilityInfo } from "../engine/responsive";
import {
  formatFileSize,
  formatTimecode,
  getProjectDuration,
  getResolutionDimensions,
} from "../engine/timelineLogic";

interface ExportModalProps {
  projectName: string;
  aspectRatio: AspectRatio;
  tracks: Track[];
  clips: TimelineClip[];
  mediaAssets: MediaAsset[];
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  projectName,
  aspectRatio,
  tracks,
  clips,
  mediaAssets,
  onClose,
}) => {
  const capability = useMemo(() => getExportCapabilityInfo(), []);
  const [settings, setSettings] = useState<ExportSettings>({
    format: "webm",
    resolution: capability.preferCompactResolution ? "720p" : "1080p",
    fps: 30,
  });
  const [progress, setProgress] = useState<ExportProgressState>({
    phase: "idle",
    progress: 0,
    message: "",
  });

  const abortRef = useRef<AbortController | null>(null);
  const can4k = is4KSupported() && !capability.preferCompactResolution;
  const hasRecorder = Boolean(pickSupportedMimeType());
  const duration = getProjectDuration(clips);
  const dims = getResolutionDimensions(aspectRatio, settings.resolution);
  const isBusy =
    progress.phase === "preparing" ||
    progress.phase === "rendering" ||
    progress.phase === "transcoding";

  const handleStart = async () => {
    if (isBusy) return;
    if (progress.outputUrl) {
      URL.revokeObjectURL(progress.outputUrl);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await runProjectExport({
        projectName,
        aspectRatio,
        settings,
        tracks,
        clips,
        mediaAssets,
        signal: controller.signal,
        onProgress: setProgress,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setProgress({
          phase: "cancelled",
          progress: 0,
          message: "Export cancelled.",
        });
      } else {
        setProgress({
          phase: "error",
          progress: 0,
          message: err instanceof Error ? err.message : "Export failed unexpectedly.",
        });
      }
    } finally {
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleClose = () => {
    if (isBusy) {
      abortRef.current?.abort();
    }
    if (progress.outputUrl) {
      URL.revokeObjectURL(progress.outputUrl);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl sm:rounded-lg bg-[#14161B] border border-[#2A2F3B] shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] animate-sheet-up">
        <div className="px-4 py-3 border-b border-[#232732] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-white">Export Studio</h2>
            <p className="text-[11px] text-[#7D8597]">
              Render timeline locally in your browser
            </p>
          </div>
          <button
            onClick={handleClose}
            className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg sm:rounded flex items-center justify-center text-[#8B93A5] hover:text-white hover:bg-[#1E222B] cursor-pointer"
            aria-label="Close export dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
          {!hasRecorder && (
            <div className="rounded border border-[#5B262E] bg-[#2A171A] p-3 text-[11px] text-[#FCA5A5] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                This browser does not support MediaRecorder WebM capture. Try a recent version of Chrome, Edge, or Firefox for local video export.
              </span>
            </div>
          )}

          {/* Summary line */}
          <div className="rounded border border-[#232732] bg-[#0F1116] px-3 py-2 flex items-center justify-between text-[11px]">
            <span className="text-[#8B93A5] truncate">{projectName}</span>
            <span className="font-mono tabular-nums text-[#E5E9F0] shrink-0 ml-2">
              {dims.width}×{dims.height} · {formatTimecode(duration)}
            </span>
          </div>

          {/* Format */}
          <div>
            <label className="text-[11px] font-medium text-[#C2C7D2] block mb-1.5">
              Format
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={isBusy}
                onClick={() => setSettings((s) => ({ ...s, format: "webm" }))}
                className={`p-2.5 min-h-[54px] rounded border text-left transition-colors cursor-pointer disabled:opacity-50 ${
                  settings.format === "webm"
                    ? "border-[#2F80ED] bg-[#1A2538]"
                    : "border-[#252A36] bg-[#101217] hover:border-[#3A4357]"
                }`}
              >
                <span className="text-xs font-semibold text-white block">WebM (Fast)</span>
                <span className="text-[10px] text-[#8B93A5]">Native canvas + Web Audio</span>
              </button>
              <button
                disabled={isBusy}
                onClick={() => setSettings((s) => ({ ...s, format: "mp4" }))}
                className={`p-2.5 min-h-[54px] rounded border text-left transition-colors cursor-pointer disabled:opacity-50 ${
                  settings.format === "mp4"
                    ? "border-[#2F80ED] bg-[#1A2538]"
                    : "border-[#252A36] bg-[#101217] hover:border-[#3A4357]"
                }`}
              >
                <span className="text-xs font-semibold text-white block">MP4 (FFmpeg.wasm)</span>
                <span className="text-[10px] text-[#8B93A5]">H.264 / AAC browser transcode</span>
              </button>
            </div>
            {settings.format === "mp4" && (
              <p className="text-[10px] text-[#8B93A5] mt-1.5 leading-relaxed">
                MP4 export downloads the FFmpeg.wasm core (~30 MB) from unpkg CDN on first run and transcodes your rendered WebM timeline to MP4 locally.
              </p>
            )}
          </div>

          {/* Resolution */}
          <div>
            <label className="text-[11px] font-medium text-[#C2C7D2] block mb-1.5">
              Resolution
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["720p", "1080p", "4k"] as const).map((res) => {
                const disabled = isBusy || (res === "4k" && !can4k);
                return (
                  <button
                    key={res}
                    disabled={disabled}
                    onClick={() => setSettings((s) => ({ ...s, resolution: res }))}
                    className={`h-10 sm:h-8 rounded border text-xs font-mono font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      settings.resolution === res
                        ? "border-[#2F80ED] bg-[#1A2538] text-[#60A5FA]"
                        : "border-[#252A36] bg-[#101217] text-[#C2C7D2] hover:text-white"
                    }`}
                  >
                    {res.toUpperCase()}
                  </button>
                );
              })}
            </div>
            {capability.preferCompactResolution && (
              <p className="text-[10px] text-[#8B93A5] mt-1.5 leading-relaxed">
                720p and 1080p are optimized for mobile memory. 4K export is reserved for desktop browsers.
              </p>
            )}
            {settings.resolution === "4k" && (
              <p className="text-[10px] text-[#FCD34D] mt-1.5">
                4K encoding uses significant browser memory and runs in real time. Consider 1080p for longer timelines.
              </p>
            )}
          </div>

          {/* Frame rate */}
          <div>
            <label className="text-[11px] font-medium text-[#C2C7D2] block mb-1.5">
              Frame Rate
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([24, 30, 60] as const).map((rate) => (
                <button
                  key={rate}
                  disabled={isBusy}
                  onClick={() => setSettings((s) => ({ ...s, fps: rate }))}
                  className={`h-10 sm:h-8 rounded border text-xs font-mono font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                    settings.fps === rate
                      ? "border-[#2F80ED] bg-[#1A2538] text-[#60A5FA]"
                      : "border-[#252A36] bg-[#101217] text-[#C2C7D2] hover:text-white"
                  }`}
                >
                  {rate} fps
                </button>
              ))}
            </div>
          </div>

          {/* Progress area */}
          {progress.phase !== "idle" && (
            <div className="rounded border border-[#252A36] bg-[#0F1116] p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-[#E5E9F0] min-w-0">
                  {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#60A5FA] shrink-0" />}
                  {progress.phase === "done" && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                  )}
                  {(progress.phase === "error" || progress.phase === "cancelled") && (
                    <AlertCircle className="w-3.5 h-3.5 text-[#F87171] shrink-0" />
                  )}
                  <span className="truncate">{progress.message}</span>
                </span>
                {isBusy && (
                  <span className="font-mono tabular-nums text-[#9AA3B5] ml-2 shrink-0">
                    {progress.progress}%
                  </span>
                )}
              </div>

              {(isBusy || progress.phase === "done") && (
                <div className="h-1.5 rounded-full bg-[#1F2430] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      progress.phase === "done" ? "bg-[#34D399]" : "bg-[#2F80ED]"
                    }`}
                    style={{ width: `${progress.progress}%` }}
                  />
                </div>
              )}

              {progress.phase === "done" && progress.outputUrl && (
                <div className="pt-1 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-[#7D8597]">
                    {progress.outputSize ? formatFileSize(progress.outputSize) : ""}
                  </span>
                  <a
                    href={progress.outputUrl}
                    download={progress.outputFilename || "editly_export.webm"}
                    className="h-9 sm:h-7 px-3 rounded bg-[#34D399] hover:bg-[#10B981] text-[#0E0F12] text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download File</span>
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-[#232732] bg-[#111318] flex items-center justify-end gap-2 shrink-0 pb-safe">
          {isBusy ? (
            <button
              onClick={handleCancel}
              className="h-10 sm:h-8 px-4 rounded bg-[#4A1E24] hover:bg-[#5E262E] text-[#FECACA] text-xs font-semibold cursor-pointer"
            >
              Cancel Export
            </button>
          ) : (
            <>
              <button
                onClick={handleClose}
                className="h-10 sm:h-8 px-4 sm:px-3 rounded text-xs font-medium text-[#C2C7D2] hover:text-white hover:bg-[#1E222B] cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={handleStart}
                disabled={!hasRecorder || duration <= 0.05}
                className="h-10 sm:h-8 px-4 rounded bg-[#2F80ED] hover:bg-[#2670D4] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Start Export</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
