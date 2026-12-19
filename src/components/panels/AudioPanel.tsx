import React, { useRef, useState } from "react";
import { Upload, Play, Square, Plus, Volume2, VolumeX } from "lucide-react";
import type { MediaAsset, TimelineClip } from "../../types/editor";
import { formatTimecode } from "../../engine/timelineLogic";

interface AudioPanelProps {
  audioAssets: MediaAsset[];
  selectedClip: TimelineClip | null;
  onImportFiles: (files: FileList | File[]) => void;
  onAddToTimeline: (asset: MediaAsset) => void;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
}

export const AudioPanel: React.FC<AudioPanelProps> = ({
  audioAssets,
  selectedClip,
  onImportFiles,
  onAddToTimeline,
  onUpdateClip,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const togglePreview = (asset: MediaAsset) => {
    if (!asset.objectUrl) return;
    if (playingId === asset.id) {
      previewAudioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    if (!previewAudioRef.current) {
      previewAudioRef.current = new Audio();
      previewAudioRef.current.onended = () => setPlayingId(null);
    }
    previewAudioRef.current.src = asset.objectUrl;
    previewAudioRef.current.play().catch(() => setPlayingId(null));
    setPlayingId(asset.id);
  };

  const canEditAudio = selectedClip && (selectedClip.type === "audio" || selectedClip.type === "video");

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-[#232732] space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[#F1F3F5]">Audio Workspace</h2>
          <span className="text-[11px] text-[#7D8597] tabular-nums">{audioAssets.length} tracks</span>
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onImportFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />
        <button
          onClick={() => inputRef.current?.click()}
          className="w-full h-9 rounded bg-[#1E2430] hover:bg-[#272F3F] border border-[#2E3545] text-[#F1F3F5] text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Import Audio File</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Selected clip quick audio mixer */}
        <div className="rounded border border-[#232732] bg-[#161920] p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#E5E9F0]">
              {canEditAudio ? `Clip Mixer: ${selectedClip.name}` : "Clip Audio Mixer"}
            </span>
            {canEditAudio && (
              <button
                onClick={() => onUpdateClip(selectedClip.id, { muted: !selectedClip.muted })}
                title={selectedClip.muted ? "Unmute clip" : "Mute clip"}
                className="text-[#9AA3B5] hover:text-white cursor-pointer"
              >
                {selectedClip.muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#F87171]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>

          {canEditAudio ? (
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[#9AA3B5]">Volume</span>
                  <span className="font-mono tabular-nums text-[#E5E9F0]">
                    {Math.round(selectedClip.volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.01}
                  value={selectedClip.volume}
                  onChange={(e) =>
                    onUpdateClip(selectedClip.id, { volume: parseFloat(e.target.value), muted: false })
                  }
                  className="w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#9AA3B5]">Fade In</span>
                    <span className="font-mono tabular-nums text-[#E5E9F0]">
                      {selectedClip.fadeIn.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.min(5, selectedClip.duration)}
                    step={0.1}
                    value={selectedClip.fadeIn}
                    onChange={(e) => onUpdateClip(selectedClip.id, { fadeIn: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#9AA3B5]">Fade Out</span>
                    <span className="font-mono tabular-nums text-[#E5E9F0]">
                      {selectedClip.fadeOut.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.min(5, selectedClip.duration)}
                    step={0.1}
                    value={selectedClip.fadeOut}
                    onChange={(e) => onUpdateClip(selectedClip.id, { fadeOut: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-[#7D8597] leading-relaxed">
              Select a video or audio clip on the timeline to adjust volume, mute, fade-in, and fade-out.
            </p>
          )}
        </div>

        {/* Imported audio list */}
        <div className="space-y-2">
          <h3 className="text-[11px] font-semibold text-[#C2C7D2]">Imported Audio</h3>
          {audioAssets.length === 0 ? (
            <div className="rounded border border-dashed border-[#2A303E] p-4 text-center">
              <p className="text-[11px] text-[#7D8597]">
                No audio files yet. Import MP3, WAV, or OGG files to build your soundtrack and voiceover tracks.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {audioAssets.map((asset) => {
                const isPlaying = playingId === asset.id;
                return (
                  <div
                    key={asset.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("application/editly-media", asset.id);
                      e.dataTransfer.effectAllowed = "copy";
                    }}
                    className="rounded border border-[#242834] bg-[#181B22] p-2.5 space-y-2 cursor-grab active:cursor-grabbing"
                  >
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => togglePreview(asset)}
                        className="w-7 h-7 rounded bg-[#232833] hover:bg-[#2E3545] text-[#F1F3F5] flex items-center justify-center shrink-0 cursor-pointer"
                        title={isPlaying ? "Stop preview" : "Preview audio"}
                      >
                        {isPlaying ? (
                          <Square className="w-3 h-3 fill-current" />
                        ) : (
                          <Play className="w-3 h-3 fill-current ml-0.5" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-[#E5E9F0] truncate">{asset.name}</p>
                        <p className="text-[10px] font-mono tabular-nums text-[#7D8597]">
                          {formatTimecode(asset.duration)}
                        </p>
                      </div>
                      <button
                        onClick={() => onAddToTimeline(asset)}
                        title="Add to audio track"
                        className="w-7 h-7 rounded bg-[#2F80ED] hover:bg-[#2670D4] text-white flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {asset.waveform && asset.waveform.length > 0 && (
                      <div className="h-7 flex items-center gap-[2px] px-1 bg-[#101318] rounded">
                        {asset.waveform.filter((_, i) => i % 2 === 0).map((peak, i) => (
                          <div
                            key={i}
                            className="flex-1 bg-[#34D399]/70 rounded-xs"
                            style={{ height: `${Math.max(10, peak * 85)}%` }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
