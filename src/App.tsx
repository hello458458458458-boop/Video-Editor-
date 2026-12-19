import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PanelLeftClose, PanelLeftOpen, PanelRightOpen } from "lucide-react";
import {
  type AspectRatio,
  type FilterSettings,
  type MediaAsset,
  type ProjectData,
  type SidebarTab,
  type StickerKind,
  type StudioSettings,
  type TextStyle,
  type TimelineClip,
  type Track,
  type TrackType,
} from "./types/editor";
import {
  applyExplicitVisualOrder,
  cloneClipForClipboard,
  cloneFilters,
  createClipFromMedia,
  createEmptyProject,
  createStickerClip,
  createTextClip,
  duplicateClip,
  findTargetTrackForClip,
  generateId,
  getNextAvailableStartTime,
  getProjectDuration,
  isClipEffectivelyLocked,
  reorderVisualLayers,
  splitClipAtTime,
} from "./engine/timelineLogic";
import {
  deleteMediaBlob,
  deleteProjectFromDb,
  getMediaBlob,
  listProjectsFromDb,
  loadProjectFromDb,
  loadStudioSettings,
  saveMediaBlob,
  saveProjectToDb,
  saveStudioSettings,
} from "./engine/db";
import { createSolidColorCard, inspectMediaFile } from "./engine/mediaUtils";
import { TopBar } from "./components/TopBar";
import { SidebarNav } from "./components/SidebarNav";
import { PreviewMonitor } from "./components/PreviewMonitor";
import { InspectorPanel } from "./components/InspectorPanel";
import { TimelinePanel } from "./components/TimelinePanel";
import { ExportModal } from "./components/ExportModal";
import { SettingsModal } from "./components/SettingsModal";
import { ResizeHandle } from "./components/ResizeHandle";
import { ResetWorkspaceModal } from "./components/ResetWorkspaceModal";
import {
  DEFAULT_WORKSPACE_LAYOUT,
  WORKSPACE_LIMITS,
  clamp,
  clampLayoutToViewport,
  loadWorkspaceLayout,
  saveWorkspaceLayout,
  type WorkspaceLayout,
} from "./engine/workspaceLayout";
import { MediaPanel } from "./components/panels/MediaPanel";
import { AudioPanel } from "./components/panels/AudioPanel";
import { TextPanel } from "./components/panels/TextPanel";
import { StickersPanel } from "./components/panels/StickersPanel";
import { EffectsPanel } from "./components/panels/EffectsPanel";
import { TransitionsPanel } from "./components/panels/TransitionsPanel";
import { FiltersPanel } from "./components/panels/FiltersPanel";
import { AnimationsPanel } from "./components/panels/AnimationsPanel";
import { LayersPanel } from "./components/panels/LayersPanel";
import { ContextMenu, type ContextMenuState } from "./components/ContextMenu";
import { ensureFontsLoadedForClips } from "./engine/fontsLibrary";
import { useResponsiveViewport } from "./engine/responsive";
import { MobileBottomSheet } from "./components/MobileBottomSheet";

const PANEL_LABELS: Record<SidebarTab, string> = {
  media: "Media Library",
  audio: "Audio",
  text: "Text",
  stickers: "Stickers",
  effects: "Effects",
  transitions: "Transitions",
  filters: "Filters",
  animations: "Animations",
  layers: "Layers",
};

type HistorySnapshot = {
  tracks: Track[];
  clips: TimelineClip[];
  aspectRatio: AspectRatio;
  fps: number;
};

const MAX_HISTORY = 40;

export default function App() {
  // Core project state
  const [projectId, setProjectId] = useState<string>(() => generateId("proj"));
  const [projectName, setProjectName] = useState("Untitled Project");
  const [createdAt, setCreatedAt] = useState<number>(() => Date.now());
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");
  const [fps, setFps] = useState<number>(30);
  const [tracks, setTracks] = useState<Track[]>(() => createEmptyProject().tracks);
  const [clips, setClips] = useState<TimelineClip[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);

  // Undo/redo stacks
  const [past, setPast] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);

  // UI & workspace state
  const [activeTab, setActiveTab] = useState<SidebarTab>("media");
  const [selectedClipIds, setSelectedClipIds] = useState<string[]>([]);
  const setSelectedClipId = useCallback((id: string | null) => {
    setSelectedClipIds(id ? [id] : []);
  }, []);
  const selectedClipId =
    selectedClipIds.length > 0 ? selectedClipIds[selectedClipIds.length - 1] : null;
  const [editingTextClipId, setEditingTextClipId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [renameModal, setRenameModal] = useState<{ clipId: string; draft: string } | null>(null);
  const clipboardClipsRef = useRef<TimelineClip[]>([]);
  const [clipboardCount, setClipboardCount] = useState(0);
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [recentProjects, setRecentProjects] = useState<ProjectData[]>([]);
  const [settings, setSettings] = useState<StudioSettings>(() => loadStudioSettings());

  // Responsive viewport detection (Desktop >=1440, Laptop 1024-1439, Tablet 768-1023, Mobile 320-767)
  const vp = useResponsiveViewport();
  const isPortraitTablet = vp.isTablet && !vp.isLandscape;
  const [mobileSheet, setMobileSheet] = useState<"tool" | "properties" | null>(null);
  const [mobileTimelineCollapsed, setMobileTimelineCollapsed] = useState(false);

  useEffect(() => {
    if (vp.isLaptop || vp.isDesktop) {
      setMobileSheet(null);
    }
  }, [vp.isDesktop, vp.isLaptop]);

  // Persistent resizable & collapsible workspace layout
  const [layout, setLayout] = useState<WorkspaceLayout>(() => loadWorkspaceLayout());
  const liveLayoutRef = useRef<WorkspaceLayout>(layout);
  liveLayoutRef.current = layout;

  const sidebarContainerRef = useRef<HTMLDivElement>(null);
  const mediaContainerRef = useRef<HTMLDivElement>(null);
  const inspectorContainerRef = useRef<HTMLDivElement>(null);
  const timelineContainerRef = useRef<HTMLDivElement>(null);

  const commitLayout = useCallback((next: WorkspaceLayout) => {
    const clamped = clampLayoutToViewport(next, window.innerWidth, window.innerHeight);
    liveLayoutRef.current = clamped;
    setLayout(clamped);
    saveWorkspaceLayout(clamped);
  }, []);

  const updateLayout = useCallback(
    (patch: Partial<WorkspaceLayout>) => {
      commitLayout({ ...liveLayoutRef.current, ...patch });
    },
    [commitLayout]
  );

  // Re-clamp layout when browser viewport shrinks/grows
  useEffect(() => {
    const onResize = () => {
      const clamped = clampLayoutToViewport(
        liveLayoutRef.current,
        window.innerWidth,
        window.innerHeight
      );
      liveLayoutRef.current = clamped;
      setLayout((prev) =>
        prev.sidebarWidth === clamped.sidebarWidth &&
        prev.mediaPanelWidth === clamped.mediaPanelWidth &&
        prev.inspectorWidth === clamped.inspectorWidth &&
        prev.timelineHeight === clamped.timelineHeight
          ? prev
          : clamped
      );
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Import & save status
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved" | "error">("saved");
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: "info" | "error" } | null>(null);
  const [booted, setBooted] = useState(false);

  // Playback clock (ref for zero-lag canvas sync, throttled state for UI readouts)
  const currentTimeRef = useRef<number>(0);
  const [currentTimeDisplay, setCurrentTimeDisplay] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [bypassEffects, setBypassEffects] = useState(false);
  const [bypassFilters, setBypassFilters] = useState(false);
  const [copiedFilter, setCopiedFilter] = useState<FilterSettings | null>(() => {
    try {
      const raw = localStorage.getItem("editly_copied_filter_v1");
      return raw ? (JSON.parse(raw) as FilterSettings) : null;
    } catch {
      return null;
    }
  });
  const playStartWallRef = useRef<number>(0);
  const playStartTimelineRef = useRef<number>(0);

  // Track active object URLs for strict cleanup
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: "info" | "error" = "info") => {
    setToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const handleConfirmResetWorkspace = useCallback(() => {
    const clamped = clampLayoutToViewport(
      { ...DEFAULT_WORKSPACE_LAYOUT },
      window.innerWidth,
      window.innerHeight
    );
    liveLayoutRef.current = clamped;
    setLayout(clamped);
    saveWorkspaceLayout(clamped);
    setShowResetConfirm(false);
    showToast("Workspace layout reset to defaults.");
  }, [showToast]);

  const duration = useMemo(() => getProjectDuration(clips), [clips]);
  const selectedClips = useMemo(
    () => clips.filter((c) => selectedClipIds.includes(c.id)),
    [clips, selectedClipIds]
  );
  const selectedClip = useMemo(
    () => clips.find((c) => c.id === selectedClipId) ?? null,
    [clips, selectedClipId]
  );

  // Preload any Google Fonts used by timeline text clips
  const textFontKey = useMemo(
    () =>
      Array.from(
        new Set(clips.filter((c) => c.type === "text" && c.text?.fontFamily).map((c) => c.text!.fontFamily))
      )
        .sort()
        .join("|"),
    [clips]
  );
  useEffect(() => {
    if (!textFontKey) return;
    void ensureFontsLoadedForClips(clips);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textFontKey]);

  // Build snapshot helper
  const makeSnapshot = useCallback(
    (): HistorySnapshot => ({
      tracks: tracks.map((t) => ({ ...t })),
      clips: clips.map((c) => ({
        ...c,
        transform: { ...c.transform },
        crop: { ...c.crop },
        filters: cloneFilters(c.filters),
        transition: { ...c.transition },
        effects: c.effects?.map((ef) => ({ ...ef })),
        text: c.text ? { ...c.text } : undefined,
        sticker: c.sticker ? { ...c.sticker } : undefined,
        audioEffects: c.audioEffects ? { ...c.audioEffects } : undefined,
      })),
      aspectRatio,
      fps,
    }),
    [tracks, clips, aspectRatio, fps]
  );

  const pushHistory = useCallback(() => {
    const snap = makeSnapshot();
    setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), snap]);
    setFuture([]);
    setSaveStatus("unsaved");
  }, [makeSnapshot]);

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const current = makeSnapshot();
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [current, ...f.slice(0, MAX_HISTORY - 1)]);
    setTracks(previous.tracks);
    setClips(previous.clips);
    setAspectRatio(previous.aspectRatio);
    setFps(previous.fps);
    setSaveStatus("unsaved");
  }, [past, makeSnapshot]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    const current = makeSnapshot();
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), current]);
    setTracks(next.tracks);
    setClips(next.clips);
    setAspectRatio(next.aspectRatio);
    setFps(next.fps);
    setSaveStatus("unsaved");
  }, [future, makeSnapshot]);

  const revokeAllObjectUrls = useCallback(() => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current.clear();
  }, []);

  // Rehydrate a ProjectData record from IndexedDB including media Blobs
  const hydrateProject = useCallback(
    async (proj: ProjectData) => {
      revokeAllObjectUrls();
      setIsPlaying(false);
      currentTimeRef.current = 0;
      setCurrentTimeDisplay(0);
      setSelectedClipId(null);
      setPreviewAsset(null);

      const hydratedAssets: MediaAsset[] = [];
      for (const meta of proj.mediaAssets ?? []) {
        let objectUrl: string | undefined;
        try {
          const blob = await getMediaBlob(meta.id);
          if (blob) {
            objectUrl = URL.createObjectURL(blob);
            objectUrlsRef.current.add(objectUrl);
          }
        } catch {
          objectUrl = undefined;
        }
        hydratedAssets.push({ ...meta, objectUrl });
      }

      setProjectId(proj.id);
      setProjectName(proj.name);
      setCreatedAt(proj.createdAt);
      setAspectRatio(proj.aspectRatio);
      setFps(proj.fps || 30);
      setTracks(proj.tracks?.length ? proj.tracks : createEmptyProject().tracks);
      setClips(proj.clips ?? []);
      setMediaAssets(hydratedAssets);
      setPast([]);
      setFuture([]);
      setLastSavedAt(proj.updatedAt);
      setSaveStatus("saved");
    },
    [revokeAllObjectUrls]
  );

  const refreshRecentProjects = useCallback(async () => {
    try {
      const list = await listProjectsFromDb();
      setRecentProjects(list);
    } catch {
      setRecentProjects([]);
    }
  }, []);

  // Boot: restore most recent local project from IndexedDB
  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const list = await listProjectsFromDb();
        if (!active) return;
        setRecentProjects(list);
        if (list.length > 0) {
          await hydrateProject(list[0]);
        }
      } catch {
        // Fresh workspace if IndexedDB is unavailable
      } finally {
        if (active) setBooted(true);
      }
    })();

    return () => {
      active = false;
      revokeAllObjectUrls();
    };
  }, [hydrateProject, revokeAllObjectUrls]);

  // Serialize and save current project to IndexedDB
  const saveCurrentProject = useCallback(
    async (silent = false) => {
      setSaveStatus("saving");
      const payload: ProjectData = {
        id: projectId,
        name: projectName,
        aspectRatio,
        fps,
        tracks,
        clips,
        mediaAssets: mediaAssets.map(({ objectUrl: _ignored, ...rest }) => rest),
        createdAt,
        updatedAt: Date.now(),
      };
      try {
        await saveProjectToDb(payload);
        setLastSavedAt(payload.updatedAt);
        setSaveStatus("saved");
        await refreshRecentProjects();
        if (!silent) showToast("Project saved locally.");
      } catch (err) {
        setSaveStatus("error");
        if (!silent) {
          showToast(
            err instanceof Error ? err.message : "Could not save project to IndexedDB.",
            "error"
          );
        }
      }
    },
    [
      projectId,
      projectName,
      aspectRatio,
      fps,
      tracks,
      clips,
      mediaAssets,
      createdAt,
      refreshRecentProjects,
      showToast,
    ]
  );

  // Autosave loop
  useEffect(() => {
    if (!booted || !settings.autosaveEnabled || saveStatus !== "unsaved") return;
    const timer = window.setTimeout(() => {
      saveCurrentProject(true);
    }, settings.autosaveIntervalSec * 1000);
    return () => window.clearTimeout(timer);
  }, [booted, settings.autosaveEnabled, settings.autosaveIntervalSec, saveStatus, saveCurrentProject]);

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying) return;
    playStartWallRef.current = performance.now();
    playStartTimelineRef.current = currentTimeRef.current;

    let rafId = 0;
    let lastUiUpdate = 0;

    const loop = (now: number) => {
      const elapsed = (now - playStartWallRef.current) / 1000;
      const next = playStartTimelineRef.current + elapsed;
      if (duration > 0 && next >= duration) {
        currentTimeRef.current = duration;
        setCurrentTimeDisplay(duration);
        setIsPlaying(false);
        return;
      }
      currentTimeRef.current = next;
      if (now - lastUiUpdate > 33) {
        lastUiUpdate = now;
        setCurrentTimeDisplay(next);
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, duration]);

  const handleSeek = useCallback((time: number) => {
    const clamped = Math.max(0, Number.isFinite(time) ? time : 0);
    currentTimeRef.current = clamped;
    setCurrentTimeDisplay(clamped);
    if (isPlaying) {
      playStartWallRef.current = performance.now();
      playStartTimelineRef.current = clamped;
    }
  }, [isPlaying]);

  const handleTogglePlay = useCallback(() => {
    if (duration <= 0) {
      showToast("Add a clip to the timeline before playing.");
      return;
    }
    if (!isPlaying && currentTimeRef.current >= duration - 0.05) {
      currentTimeRef.current = 0;
      setCurrentTimeDisplay(0);
    }
    setPreviewAsset(null);
    setIsPlaying((p) => !p);
  }, [duration, isPlaying, showToast]);

  // Import local files
  const handleImportFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      setImporting(true);
      setImportError(null);
      const errors: string[] = [];
      const imported: MediaAsset[] = [];

      for (const file of files) {
        try {
          const { asset, blob } = await inspectMediaFile(file, settings.defaultImageDuration);
          if (asset.objectUrl) objectUrlsRef.current.add(asset.objectUrl);
          try {
            await saveMediaBlob(asset.id, blob, asset.mimeType);
          } catch {
            // keep session playable in memory if quota full
          }
          imported.push(asset);
        } catch (err) {
          errors.push(err instanceof Error ? err.message : `Failed to import "${file.name}".`);
        }
      }

      if (imported.length > 0) {
        setMediaAssets((prev) => [...prev, ...imported]);
        setSaveStatus("unsaved");
        showToast(`Imported ${imported.length} file${imported.length > 1 ? "s" : ""}.`);
      }
      if (errors.length > 0) {
        setImportError(errors.join(" "));
      }
      setImporting(false);
    },
    [settings.defaultImageDuration, showToast]
  );

  // Generate studio color backdrop
  const handleCreateColorCard = useCallback(
    async (label: string, color: string, accent: string) => {
      try {
        const w = aspectRatio === "9:16" ? 1080 : aspectRatio === "1:1" ? 1080 : aspectRatio === "4:5" ? 1080 : 1920;
        const h = aspectRatio === "9:16" ? 1920 : aspectRatio === "1:1" ? 1080 : aspectRatio === "4:5" ? 1350 : 1080;
        const { asset, blob } = await createSolidColorCard(
          label,
          color,
          accent,
          w,
          h,
          settings.defaultImageDuration
        );
        if (asset.objectUrl) objectUrlsRef.current.add(asset.objectUrl);
        await saveMediaBlob(asset.id, blob, asset.mimeType).catch(() => undefined);
        setMediaAssets((prev) => [...prev, asset]);

        // Also drop directly onto timeline for instant tactile feedback
        const target = findTargetTrackForClip(tracks, "image");
        if (target) {
          pushHistory();
          const start = getNextAvailableStartTime(clips, target.id);
          const clip = createClipFromMedia(asset, target.id, start);
          setClips((prev) => [...prev, clip]);
          setSelectedClipId(clip.id);
          setPreviewAsset(null);
        }
        setSaveStatus("unsaved");
        showToast(`Added "${label}" backdrop.`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not create backdrop.", "error");
      }
    },
    [aspectRatio, clips, pushHistory, settings.defaultImageDuration, showToast, tracks]
  );

  const handleRemoveAsset = useCallback(
    async (assetId: string) => {
      const asset = mediaAssets.find((a) => a.id === assetId);
      if (asset?.objectUrl) {
        URL.revokeObjectURL(asset.objectUrl);
        objectUrlsRef.current.delete(asset.objectUrl);
      }
      if (previewAsset?.id === assetId) setPreviewAsset(null);
      const usedCount = clips.filter((c) => c.mediaId === assetId).length;
      if (usedCount > 0) {
        pushHistory();
        setClips((prev) => prev.filter((c) => c.mediaId !== assetId));
      }
      setMediaAssets((prev) => prev.filter((a) => a.id !== assetId));
      deleteMediaBlob(assetId).catch(() => undefined);
      setSaveStatus("unsaved");
    },
    [clips, mediaAssets, previewAsset, pushHistory]
  );

  const handleAddMediaToTimeline = useCallback(
    (asset: MediaAsset, preferredTrackId?: string, explicitStartTime?: number) => {
      const target = findTargetTrackForClip(tracks, asset.type, preferredTrackId);
      if (!target) {
        showToast(`No unlocked track available for ${asset.type} clips.`, "error");
        return;
      }
      pushHistory();
      const start =
        explicitStartTime !== undefined
          ? Math.max(0, explicitStartTime)
          : getNextAvailableStartTime(clips, target.id);
      const newClip = createClipFromMedia(asset, target.id, start);
      setClips((prev) => [...prev, newClip]);
      setSelectedClipId(newClip.id);
      setPreviewAsset(null);
    },
    [clips, pushHistory, showToast, tracks]
  );

  const handleAddTextPreset = useCallback(
    (style: TextStyle) => {
      let target = findTargetTrackForClip(tracks, "text");
      if (!target) {
        const newTrack: Track = {
          id: generateId("track"),
          name: `Text ${tracks.filter((t) => t.type === "text").length + 1}`,
          type: "text",
          order: Math.max(0, ...tracks.map((t) => t.order)) + 1,
          visible: true,
          muted: false,
          locked: false,
          volume: 1,
        };
        setTracks((prev) => [...prev, newTrack]);
        target = newTrack;
      }
      pushHistory();
      const newClip = createTextClip(target.id, currentTimeRef.current, style, 4);
      setClips((prev) => [...prev, newClip]);
      setSelectedClipId(newClip.id);
      setPreviewAsset(null);
    },
    [pushHistory, tracks]
  );

  const handleAddSticker = useCallback(
    (
      kind: StickerKind,
      name: string,
      color: string,
      label?: string,
      preferredTrackId?: string,
      explicitStart?: number,
      emoji?: string,
      assetId?: string
    ) => {
      const target = findTargetTrackForClip(tracks, "sticker", preferredTrackId);
      if (!target) {
        showToast("Unlock or add a Text/Overlay track for stickers.", "error");
        return;
      }
      pushHistory();
      const start = explicitStart !== undefined ? explicitStart : currentTimeRef.current;
      const newClip = createStickerClip(target.id, start, kind, name, color, label, 4, emoji, assetId);
      setClips((prev) => [...prev, newClip]);
      setSelectedClipId(newClip.id);
      setPreviewAsset(null);
    },
    [pushHistory, showToast, tracks]
  );

  const handleSelectClip = useCallback(
    (clipId: string | null, additive = false) => {
      if (!clipId) {
        setSelectedClipIds([]);
        setEditingTextClipId(null);
        return;
      }
      if (editingTextClipId && editingTextClipId !== clipId) {
        setEditingTextClipId(null);
      }
      if (additive) {
        setSelectedClipIds((prev) =>
          prev.includes(clipId) ? prev.filter((id) => id !== clipId) : [...prev, clipId]
        );
      } else {
        setSelectedClipIds([clipId]);
      }
    },
    [editingTextClipId]
  );

  const handleUpdateClip = useCallback(
    (clipId: string, patch: Partial<TimelineClip>) => {
      setClips((prev) => prev.map((c) => (c.id === clipId ? { ...c, ...patch } : c)));
      setSaveStatus("unsaved");
    },
    []
  );

  const handleCopyFilter = useCallback(
    (filters: FilterSettings) => {
      const cloned = cloneFilters(filters);
      setCopiedFilter(cloned);
      try {
        localStorage.setItem("editly_copied_filter_v1", JSON.stringify(cloned));
      } catch {
        // ignore storage quota errors
      }
      showToast(`Copied color grade (${cloned.presetName || "Custom"}).`);
    },
    [showToast]
  );

  const handleUpdateMultipleClips = useCallback(
    (updates: Array<{ clipId: string; patch: Partial<TimelineClip> }>) => {
      if (updates.length === 0) return;
      const map = new Map(updates.map((u) => [u.clipId, u.patch]));
      setClips((prev) => prev.map((c) => (map.has(c.id) ? { ...c, ...map.get(c.id)! } : c)));
      setSaveStatus("unsaved");
    },
    []
  );

  const handleRenameClip = useCallback(
    (clipId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      pushHistory();
      setClips((prev) =>
        prev.map((c) => (c.id === clipId ? { ...c, name: trimmed, customName: true } : c))
      );
      setSaveStatus("unsaved");
    },
    [pushHistory]
  );

  const handleReplaceMedia = useCallback(
    async (clip: TimelineClip, file: File) => {
      try {
        const { asset, blob } = await inspectMediaFile(file, settings.defaultImageDuration);
        if (asset.type !== clip.type) {
          if (asset.objectUrl) URL.revokeObjectURL(asset.objectUrl);
          showToast(`Please select a ${clip.type} file to replace this element.`, "error");
          return;
        }
        if (asset.objectUrl) objectUrlsRef.current.add(asset.objectUrl);
        await saveMediaBlob(asset.id, blob, asset.mimeType).catch(() => undefined);
        setMediaAssets((prev) => [...prev, asset]);
        pushHistory();
        const nextDur =
          asset.type === "image" ? clip.duration : Math.max(0.5, asset.duration || clip.duration);
        setClips((prev) =>
          prev.map((c) =>
            c.id === clip.id
              ? {
                  ...c,
                  mediaId: asset.id,
                  name: c.customName ? c.name : asset.name,
                  duration: nextDur,
                  sourceDuration: nextDur,
                  trimStart: 0,
                  trimEnd: nextDur,
                }
              : c
          )
        );
        setSaveStatus("unsaved");
        showToast(`Replaced media with "${asset.name}".`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not replace media.", "error");
      }
    },
    [pushHistory, settings.defaultImageDuration, showToast]
  );

  const handleReorderLayer = useCallback(
    (clipId: string, action: "forward" | "backward" | "front" | "back") => {
      pushHistory();
      setClips((prev) => reorderVisualLayers(prev, tracks, clipId, action));
      setSaveStatus("unsaved");
    },
    [pushHistory, tracks]
  );

  const handleApplyVisualOrder = useCallback(
    (orderedBottomToTopIds: string[]) => {
      pushHistory();
      setClips((prev) => applyExplicitVisualOrder(prev, orderedBottomToTopIds));
      setSaveStatus("unsaved");
    },
    [pushHistory]
  );

  const handleGroupSelected = useCallback(() => {
    if (selectedClipIds.length < 2) return;
    pushHistory();
    const gid = generateId("grp");
    setClips((prev) =>
      prev.map((c) => (selectedClipIds.includes(c.id) ? { ...c, groupId: gid } : c))
    );
    setSaveStatus("unsaved");
    showToast(`Grouped ${selectedClipIds.length} elements.`);
  }, [pushHistory, selectedClipIds, showToast]);

  const handleUngroupSelected = useCallback(() => {
    const activeGroupIds = new Set(
      clips.filter((c) => selectedClipIds.includes(c.id) && c.groupId).map((c) => c.groupId!)
    );
    if (activeGroupIds.size === 0) return;
    pushHistory();
    setClips((prev) =>
      prev.map((c) =>
        c.groupId && activeGroupIds.has(c.groupId) ? { ...c, groupId: undefined } : c
      )
    );
    setSaveStatus("unsaved");
    showToast("Ungrouped elements.");
  }, [clips, pushHistory, selectedClipIds, showToast]);

  const handleAlignSelected = useCallback(
    (mode: "left" | "center-x" | "right" | "top" | "center-y" | "bottom") => {
      const targets = clips.filter(
        (c) =>
          selectedClipIds.includes(c.id) &&
          c.type !== "audio" &&
          !isClipEffectivelyLocked(c, tracks)
      );
      if (targets.length === 0) return;
      pushHistory();
      const targetIds = new Set(targets.map((c) => c.id));
      setClips((prev) =>
        prev.map((c) => {
          if (!targetIds.has(c.id)) return c;
          let { x, y } = c.transform;
          if (mode === "left") x = -30;
          else if (mode === "center-x") x = 0;
          else if (mode === "right") x = 30;
          else if (mode === "top") y = -30;
          else if (mode === "center-y") y = 0;
          else if (mode === "bottom") y = 30;
          return { ...c, transform: { ...c.transform, x, y } };
        })
      );
      setSaveStatus("unsaved");
    },
    [clips, pushHistory, selectedClipIds, tracks]
  );

  const handleCopySelected = useCallback(() => {
    const targets = clips.filter((c) => selectedClipIds.includes(c.id));
    if (targets.length === 0) return;
    clipboardClipsRef.current = targets.map((c) => cloneClipForClipboard(c));
    setClipboardCount(targets.length);
    showToast(`Copied ${targets.length} element${targets.length > 1 ? "s" : ""}.`);
  }, [clips, selectedClipIds, showToast]);

  const handlePasteClipboard = useCallback(() => {
    const items = clipboardClipsRef.current;
    if (items.length === 0) return;
    pushHistory();
    const minStart = Math.min(...items.map((c) => c.startTime));
    const pasteBase = currentTimeRef.current;
    const pasted = items.map((item) =>
      cloneClipForClipboard(item, Math.max(0, pasteBase + (item.startTime - minStart)))
    );
    setClips((prev) => [...prev, ...pasted]);
    setSelectedClipIds(pasted.map((c) => c.id));
    setSaveStatus("unsaved");
    showToast(`Pasted ${pasted.length} element${pasted.length > 1 ? "s" : ""}.`);
  }, [pushHistory, showToast]);

  const handleMoveOrResizeClip = useCallback(
    (
      clipId: string,
      patch: Partial<Pick<TimelineClip, "trackId" | "startTime" | "duration" | "trimStart" | "trimEnd">>
    ) => {
      setClips((prev) => prev.map((c) => (c.id === clipId ? { ...c, ...patch } : c)));
      setSaveStatus("unsaved");
    },
    []
  );

  const handlePreviewTransition = useCallback(
    (clip: TimelineClip) => {
      setPreviewAsset(null);
      currentTimeRef.current = clip.startTime;
      setCurrentTimeDisplay(clip.startTime);
      setIsPlaying(true);
    },
    []
  );

  const handleFreezeFrame = useCallback(
    async (clip: TimelineClip) => {
      if (clip.type !== "video" || !clip.mediaId) return;
      const asset = mediaAssets.find((a) => a.id === clip.mediaId);
      if (!asset?.objectUrl) {
        showToast("Video source is not ready to capture.", "error");
        return;
      }
      try {
        const v = document.createElement("video");
        v.playsInline = true;
        v.muted = true;
        v.crossOrigin = "anonymous";
        v.src = asset.objectUrl;
        await new Promise<void>((resolve, reject) => {
          v.onloadeddata = () => resolve();
          v.onerror = () => reject(new Error("Could not decode video frame."));
          v.load();
        });
        const localT = Math.max(0, Math.min(clip.duration, currentTimeRef.current - clip.startTime));
        const seekT = Math.max(0, Math.min(v.duration || 0, clip.trimStart + localT * (clip.speed || 1)));
        await new Promise<void>((resolve) => {
          v.onseeked = () => resolve();
          v.currentTime = seekT;
        });
        const c = document.createElement("canvas");
        c.width = v.videoWidth || 1280;
        c.height = v.videoHeight || 720;
        const g = c.getContext("2d");
        if (!g) throw new Error("Canvas context unavailable.");
        g.drawImage(v, 0, 0, c.width, c.height);
        const blob = await new Promise<Blob>((resolve, reject) => {
          c.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG capture failed."))), "image/png");
        });
        const objectUrl = URL.createObjectURL(blob);
        objectUrlsRef.current.add(objectUrl);
        const thumbUrl = c.toDataURL("image/jpeg", 0.65);
        const freezeAsset: MediaAsset = {
          id: generateId("media"),
          name: `${clip.name} Freeze`,
          type: "image",
          mimeType: "image/png",
          size: blob.size,
          duration: 3,
          width: c.width,
          height: c.height,
          thumbnailUrl: thumbUrl,
          objectUrl,
          createdAt: Date.now(),
        };
        await saveMediaBlob(freezeAsset.id, blob, "image/png").catch(() => undefined);
        setMediaAssets((prev) => [...prev, freezeAsset]);
        pushHistory();
        const freezeClip = createClipFromMedia(freezeAsset, clip.trackId, currentTimeRef.current);
        setClips((prev) => [...prev, freezeClip]);
        setSelectedClipId(freezeClip.id);
        setSaveStatus("unsaved");
        showToast("Captured freeze frame onto timeline.");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not capture freeze frame.", "error");
      }
    },
    [mediaAssets, pushHistory, showToast]
  );

  const handleSplitAtPlayhead = useCallback(() => {
    const time = currentTimeRef.current;
    // Try selected clip first; otherwise split the topmost clip intersecting playhead
    let target = selectedClipId ? clips.find((c) => c.id === selectedClipId) : undefined;
    if (!target || time <= target.startTime + 0.2 || time >= target.startTime + target.duration - 0.2) {
      target = clips.find((c) => time > c.startTime + 0.2 && time < c.startTime + c.duration - 0.2);
    }
    if (!target) {
      showToast("Move the playhead inside a clip to split it.");
      return;
    }
    if (isClipEffectivelyLocked(target, tracks)) {
      showToast("Unlock this element or track before splitting.", "error");
      return;
    }
    pushHistory();
    const res = splitClipAtTime(clips, target.id, time);
    setClips(res.clips);
    setSelectedClipId(res.selectedId);
  }, [clips, pushHistory, selectedClipId, setSelectedClipId, showToast, tracks]);

  const handleDuplicateClip = useCallback(
    (clipId: string) => {
      pushHistory();
      const res = duplicateClip(clips, clipId);
      setClips(res.clips);
      if (res.selectedId) setSelectedClipId(res.selectedId);
    },
    [clips, pushHistory, setSelectedClipId]
  );

  const handleDeleteClip = useCallback(
    (clipId: string) => {
      const clip = clips.find((c) => c.id === clipId);
      if (!clip) return;
      if (isClipEffectivelyLocked(clip, tracks)) {
        showToast("Unlock this element or track before deleting.", "error");
        return;
      }
      pushHistory();
      setClips((prev) => prev.filter((c) => c.id !== clipId));
      setSelectedClipIds((prev) => prev.filter((id) => id !== clipId));
    },
    [clips, pushHistory, showToast, tracks]
  );

  const handleDuplicateSelected = useCallback(() => {
    if (selectedClipIds.length === 0) return;
    pushHistory();
    let nextClips = clips;
    const createdIds: string[] = [];
    for (const id of selectedClipIds) {
      const res = duplicateClip(nextClips, id);
      nextClips = res.clips;
      if (res.selectedId) createdIds.push(res.selectedId);
    }
    setClips(nextClips);
    setSelectedClipIds(createdIds);
  }, [clips, pushHistory, selectedClipIds]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedClipIds.length === 0) return;
    const deletable = clips.filter(
      (c) => selectedClipIds.includes(c.id) && !isClipEffectivelyLocked(c, tracks)
    );
    if (deletable.length === 0) {
      showToast("Unlock selected elements or tracks before deleting.", "error");
      return;
    }
    const delIds = new Set(deletable.map((c) => c.id));
    pushHistory();
    setClips((prev) => prev.filter((c) => !delIds.has(c.id)));
    setSelectedClipIds((prev) => prev.filter((id) => !delIds.has(id)));
    setEditingTextClipId((prev) => (prev && delIds.has(prev) ? null : prev));
  }, [clips, pushHistory, selectedClipIds, showToast, tracks]);

  const handleAddTrack = useCallback(
    (type: TrackType) => {
      pushHistory();
      const count = tracks.filter((t) => t.type === type).length + 1;
      const label =
        type === "video"
          ? `Video ${count}`
          : type === "overlay"
            ? `Overlay ${count}`
            : type === "text"
              ? `Text ${count}`
              : `Audio ${count}`;
      const newTrack: Track = {
        id: generateId("track"),
        name: label,
        type,
        order:
          type === "audio"
            ? Math.max(0, ...tracks.map((t) => t.order)) + 1
            : type === "video"
              ? 0.5
              : Math.max(0, ...tracks.filter((t) => t.type !== "audio").map((t) => t.order)) + 1,
        visible: true,
        muted: false,
        locked: false,
        volume: 1,
      };
      setTracks((prev) => {
        if (type === "audio") return [...prev, newTrack];
        if (type === "video") return [newTrack, ...prev];
        const firstAudio = prev.findIndex((t) => t.type === "audio");
        if (firstAudio === -1) return [...prev, newTrack];
        const copy = [...prev];
        copy.splice(firstAudio, 0, newTrack);
        return copy;
      });
    },
    [pushHistory, tracks]
  );

  const handleUpdateTrack = useCallback((trackId: string, patch: Partial<Track>) => {
    setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, ...patch } : t)));
    setSaveStatus("unsaved");
  }, []);

  const handleNewProject = useCallback(async () => {
    revokeAllObjectUrls();
    const fresh = createEmptyProject(`Project ${recentProjects.length + 1}`);
    setProjectId(fresh.id);
    setProjectName(fresh.name);
    setCreatedAt(fresh.createdAt);
    setAspectRatio(fresh.aspectRatio);
    setFps(fresh.fps);
    setTracks(fresh.tracks);
    setClips([]);
    setMediaAssets([]);
    setPast([]);
    setFuture([]);
    setSelectedClipId(null);
    setPreviewAsset(null);
    setIsPlaying(false);
    currentTimeRef.current = 0;
    setCurrentTimeDisplay(0);
    setLastSavedAt(null);
    setSaveStatus("unsaved");
    showToast("Created a new project.");
  }, [recentProjects.length, revokeAllObjectUrls, showToast]);

  const handleOpenProject = useCallback(
    async (id: string) => {
      try {
        const proj = await loadProjectFromDb(id);
        if (!proj) {
          showToast("Project could not be found.", "error");
          return;
        }
        await hydrateProject(proj);
        showToast(`Opened "${proj.name}".`);
      } catch {
        showToast("Failed to open saved project.", "error");
      }
    },
    [hydrateProject, showToast]
  );

  const handleDeleteProject = useCallback(
    async (id: string) => {
      try {
        await deleteProjectFromDb(id);
        const updated = await listProjectsFromDb();
        setRecentProjects(updated);
        if (id === projectId) {
          if (updated.length > 0) {
            await hydrateProject(updated[0]);
          } else {
            await handleNewProject();
          }
        }
        showToast("Deleted project.");
      } catch {
        showToast("Failed to delete project.", "error");
      }
    },
    [handleNewProject, hydrateProject, projectId, showToast]
  );

  const handleUpdateSettings = useCallback((patch: Partial<StudioSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveStudioSettings(next);
      return next;
    });
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveCurrentProject(false);
        return;
      }

      if (e.key === "Escape") {
        if (renameModal) {
          setRenameModal(null);
          return;
        }
        if (contextMenu) {
          setContextMenu(null);
          return;
        }
        if (editingTextClipId) {
          setEditingTextClipId(null);
          return;
        }
        if (selectedClipIds.length > 0 && !isEditing) {
          setSelectedClipIds([]);
          return;
        }
      }

      if (isEditing) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c") {
        if (selectedClipIds.length > 0) {
          e.preventDefault();
          handleCopySelected();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "v") {
        if (clipboardClipsRef.current.length > 0) {
          e.preventDefault();
          handlePasteClipboard();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "g") {
        e.preventDefault();
        if (e.shiftKey) handleUngroupSelected();
        else handleGroupSelected();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        if (selectedClipIds.length > 0) {
          e.preventDefault();
          handleDuplicateSelected();
        }
        return;
      }
      if (
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "ArrowUp" ||
        e.key === "ArrowDown"
      ) {
        if (selectedClipIds.length === 0) return;
        const targets = clips.filter(
          (c) =>
            selectedClipIds.includes(c.id) &&
            c.type !== "audio" &&
            !isClipEffectivelyLocked(c, tracks)
        );
        if (targets.length === 0) return;
        e.preventDefault();
        const step = e.shiftKey ? 5 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        if (!e.repeat) pushHistory();
        handleUpdateMultipleClips(
          targets.map((clip) => ({
            clipId: clip.id,
            patch: {
              transform: {
                ...clip.transform,
                x: Math.max(-100, Math.min(100, Math.round((clip.transform.x + dx) * 10) / 10)),
                y: Math.max(-100, Math.min(100, Math.round((clip.transform.y + dy) * 10) / 10)),
              },
            },
          }))
        );
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key.toLowerCase() === "s" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleSplitAtPlayhead();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedClipIds.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (e.key === "Home") {
        handleSeek(0);
      } else if (e.key === "End") {
        handleSeek(duration);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    clips,
    contextMenu,
    duration,
    editingTextClipId,
    handleCopySelected,
    handleDeleteSelected,
    handleDuplicateSelected,
    handleGroupSelected,
    handlePasteClipboard,
    handleRedo,
    handleSeek,
    handleSplitAtPlayhead,
    handleTogglePlay,
    handleUndo,
    handleUngroupSelected,
    handleUpdateMultipleClips,
    pushHistory,
    renameModal,
    saveCurrentProject,
    selectedClipIds,
    tracks,
  ]);

  const audioAssets = useMemo(
    () => mediaAssets.filter((a) => a.type === "audio"),
    [mediaAssets]
  );

  const renderToolPanelContent = (closeOnQuickInsert: boolean) => (
    <>
      {activeTab === "media" && (
        <MediaPanel
          mediaAssets={mediaAssets}
          importing={importing}
          importError={importError}
          onClearError={() => setImportError(null)}
          onImportFiles={handleImportFiles}
          onCreateColorCard={handleCreateColorCard}
          onAddToTimeline={(asset) => {
            handleAddMediaToTimeline(asset);
            if (closeOnQuickInsert) setMobileSheet(null);
          }}
          onRemoveAsset={handleRemoveAsset}
          onPreviewAsset={(asset) => {
            setIsPlaying(false);
            setPreviewAsset(asset);
            if (closeOnQuickInsert) setMobileSheet(null);
          }}
        />
      )}
      {activeTab === "audio" && (
        <AudioPanel
          audioAssets={audioAssets}
          selectedClip={selectedClip}
          onImportFiles={handleImportFiles}
          onAddToTimeline={(asset) => {
            handleAddMediaToTimeline(asset);
            if (closeOnQuickInsert) setMobileSheet(null);
          }}
          onUpdateClip={handleUpdateClip}
        />
      )}
      {activeTab === "text" && (
        <TextPanel
          selectedClip={selectedClip}
          onAddTextPreset={(style) => {
            handleAddTextPreset(style);
            if (closeOnQuickInsert) setMobileSheet(null);
          }}
          onUpdateClip={handleUpdateClip}
          onDuplicateSelected={handleDuplicateSelected}
          onDeleteSelected={handleDeleteSelected}
        />
      )}
      {activeTab === "stickers" && (
        <StickersPanel
          onAddSticker={(kind, name, color, label, emoji, assetId) => {
            handleAddSticker(kind, name, color, label, undefined, undefined, emoji, assetId);
            if (closeOnQuickInsert) setMobileSheet(null);
          }}
        />
      )}
      {activeTab === "effects" && (
        <EffectsPanel
          selectedClip={selectedClip}
          onUpdateClip={handleUpdateClip}
          onPushHistory={pushHistory}
          currentTime={currentTimeDisplay}
          bypassEffects={bypassEffects}
          onToggleBypassEffects={() => setBypassEffects((b) => !b)}
        />
      )}
      {activeTab === "transitions" && (
        <TransitionsPanel
          selectedClip={selectedClip}
          clips={clips}
          onUpdateClip={handleUpdateClip}
          onPreviewTransition={handlePreviewTransition}
        />
      )}
      {activeTab === "filters" && (
        <FiltersPanel
          selectedClip={selectedClip}
          onUpdateClip={handleUpdateClip}
          onPushHistory={pushHistory}
          bypassFilters={bypassFilters}
          onToggleBypassFilters={() => setBypassFilters((b) => !b)}
          onSetBypassFilters={setBypassFilters}
          copiedFilter={copiedFilter}
          onCopyFilter={handleCopyFilter}
        />
      )}
      {activeTab === "animations" && (
        <AnimationsPanel selectedClip={selectedClip} onUpdateClip={handleUpdateClip} />
      )}
      {activeTab === "layers" && (
        <LayersPanel
          clips={clips}
          tracks={tracks}
          selectedClipIds={selectedClipIds}
          onSelectClip={handleSelectClip}
          onUpdateClip={handleUpdateClip}
          onPushHistory={pushHistory}
          onDuplicateClip={handleDuplicateClip}
          onDeleteClip={handleDeleteClip}
          onReorderLayer={handleReorderLayer}
          onApplyOrder={handleApplyVisualOrder}
          onGroupSelected={handleGroupSelected}
          onUngroupSelected={handleUngroupSelected}
          onContextMenuClip={(e, clipId) =>
            setContextMenu({ x: e.clientX, y: e.clientY, clipId })
          }
        />
      )}
    </>
  );

  const renderInspectorPanel = (variant: "sidebar" | "sheet") => (
    <InspectorPanel
      selectedClip={selectedClip}
      selectedClips={selectedClips}
      mediaAssets={mediaAssets}
      aspectRatio={aspectRatio}
      fps={fps}
      projectDuration={duration}
      clipCount={clips.length}
      trackCount={tracks.length}
      currentTime={currentTimeDisplay}
      onSeek={handleSeek}
      onFreezeFrame={handleFreezeFrame}
      onChangeAspectRatio={(ratio) => {
        pushHistory();
        setAspectRatio(ratio);
      }}
      onChangeFps={(nextFps) => {
        pushHistory();
        setFps(nextFps);
      }}
      onUpdateClip={handleUpdateClip}
      onRenameClip={handleRenameClip}
      onGroupSelected={handleGroupSelected}
      onUngroupSelected={handleUngroupSelected}
      onAlignSelected={handleAlignSelected}
      onSplitSelected={handleSplitAtPlayhead}
      onDuplicateSelected={handleDuplicateSelected}
      onDeleteSelected={handleDeleteSelected}
      onCollapse={() => {
        if (variant === "sheet") {
          setMobileSheet(null);
        } else {
          updateLayout({ inspectorCollapsed: true });
        }
      }}
      onPushHistory={pushHistory}
      copiedFilter={copiedFilter}
      onCopyFilter={handleCopyFilter}
      variant={variant}
    />
  );

  const effectiveTabletSidebarWidth = vp.isTablet
    ? layout.sidebarCollapsed
      ? WORKSPACE_LIMITS.collapsedRailWidth
      : 56
    : layout.sidebarCollapsed
      ? WORKSPACE_LIMITS.collapsedRailWidth
      : layout.sidebarWidth;

  const effectiveTabletMediaWidth = vp.isTablet
    ? Math.min(layout.mediaPanelWidth, isPortraitTablet ? 248 : 236)
    : layout.mediaPanelWidth;

  const effectiveTabletInspectorWidth = vp.isTablet
    ? Math.min(layout.inspectorWidth, 232)
    : layout.inspectorWidth;

  const effectiveDesktopTimelineHeight = vp.isTablet
    ? layout.timelineCollapsed
      ? WORKSPACE_LIMITS.collapsedTimelineHeight
      : Math.min(layout.timelineHeight, 196)
    : layout.timelineCollapsed
      ? WORKSPACE_LIMITS.collapsedTimelineHeight
      : layout.timelineHeight;

  const mobileTimelineHeight = mobileTimelineCollapsed
    ? 40
    : vp.height < 520
      ? 124
      : 168;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#0E0F12] text-[#F1F3F5] overflow-hidden">
      <TopBar
        projectName={projectName}
        aspectRatio={aspectRatio}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        saving={saveStatus === "saving"}
        lastSavedAt={lastSavedAt}
        viewportTier={vp.tier}
        mobileBackTitle={
          mobileSheet
            ? "Close panel"
            : editingTextClipId
              ? "Done editing text"
              : selectedClipIds.length > 0
                ? "Clear selection"
                : "Projects & Settings"
        }
        onMobileBack={() => {
          if (mobileSheet) {
            setMobileSheet(null);
          } else if (editingTextClipId) {
            setEditingTextClipId(null);
          } else if (selectedClipIds.length > 0) {
            setSelectedClipIds([]);
          } else {
            refreshRecentProjects();
            setShowSettings(true);
          }
        }}
        onRenameProject={(name) => {
          setProjectName(name);
          setSaveStatus("unsaved");
        }}
        onChangeAspectRatio={(ratio) => {
          pushHistory();
          setAspectRatio(ratio);
        }}
        onNewProject={handleNewProject}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSaveProject={() => saveCurrentProject(false)}
        onOpenExport={() => setShowExport(true)}
        onOpenSettings={() => {
          refreshRecentProjects();
          setShowSettings(true);
        }}
        onResetWorkspace={() => setShowResetConfirm(true)}
      />

      {vp.isMobile ? (
        /* Dedicated Touch-First Mobile Workspace (320px–767px) */
        <>
          <div className="flex-1 min-h-[150px] flex flex-col overflow-hidden">
            <PreviewMonitor
              tracks={tracks}
              clips={clips}
              mediaAssets={mediaAssets}
              aspectRatio={aspectRatio}
              fps={fps}
              duration={duration}
              currentTimeRef={currentTimeRef}
              currentTimeDisplay={currentTimeDisplay}
              isPlaying={isPlaying}
              selectedClipId={selectedClipId}
              selectedClipIds={selectedClipIds}
              editingTextClipId={editingTextClipId}
              onChangeEditingTextClipId={setEditingTextClipId}
              onSelectClip={handleSelectClip}
              onUpdateClip={handleUpdateClip}
              onUpdateMultipleClips={handleUpdateMultipleClips}
              onPushHistory={pushHistory}
              onTogglePlay={handleTogglePlay}
              onSeek={handleSeek}
              onChangeAspectRatio={(ratio) => {
                pushHistory();
                setAspectRatio(ratio);
              }}
              onOpenSidebarTab={(tab) => {
                setActiveTab(tab);
                setMobileSheet("tool");
              }}
              onReplaceMedia={handleReplaceMedia}
              onSplitAtPlayhead={handleSplitAtPlayhead}
              onDuplicateSelected={handleDuplicateSelected}
              onDeleteSelected={handleDeleteSelected}
              onReorderLayer={handleReorderLayer}
              onGroupSelected={handleGroupSelected}
              onUngroupSelected={handleUngroupSelected}
              onAlignSelected={handleAlignSelected}
              onContextMenuClip={(e, clipId) =>
                setContextMenu({ x: e.clientX, y: e.clientY, clipId })
              }
              previewAsset={previewAsset}
              onClosePreviewAsset={() => setPreviewAsset(null)}
              bypassEffects={bypassEffects}
              onToggleBypassEffects={() => setBypassEffects((b) => !b)}
              bypassFilters={bypassFilters}
              onToggleBypassFilters={() => setBypassFilters((b) => !b)}
              viewportTier={vp.tier}
              isCoarsePointer={vp.isCoarsePointer}
              onOpenMobileProperties={() => setMobileSheet("properties")}
            />
          </div>

          <div
            style={{ height: mobileTimelineHeight }}
            className={`shrink-0 w-full overflow-hidden ${
              mobileTimelineCollapsed ? "border-t border-[#232732]" : ""
            }`}
          >
            <TimelinePanel
              tracks={tracks}
              clips={clips}
              mediaAssets={mediaAssets}
              selectedClipId={selectedClipId}
              selectedClipIds={selectedClipIds}
              currentTime={currentTimeDisplay}
              duration={duration}
              snapEnabled={settings.snapEnabled}
              onToggleSnap={() => handleUpdateSettings({ snapEnabled: !settings.snapEnabled })}
              onSeek={handleSeek}
              onSelectClip={handleSelectClip}
              onContextMenuClip={(e, clipId) =>
                setContextMenu({ x: e.clientX, y: e.clientY, clipId })
              }
              onSplitAtPlayhead={handleSplitAtPlayhead}
              onDuplicateSelected={handleDuplicateSelected}
              onDeleteSelected={handleDeleteSelected}
              onAddTrack={handleAddTrack}
              onUpdateTrack={handleUpdateTrack}
              onMoveOrResizeClip={handleMoveOrResizeClip}
              onUpdateClip={handleUpdateClip}
              onPushHistory={pushHistory}
              onDropMediaAt={(mediaId, trackId, time) => {
                const asset = mediaAssets.find((a) => a.id === mediaId);
                if (asset) handleAddMediaToTimeline(asset, trackId, time);
              }}
              onDropStickerAt={(def, trackId, time) => {
                handleAddSticker(
                  def.kind,
                  def.name,
                  def.defaultColor,
                  def.defaultLabel,
                  trackId,
                  time,
                  def.emoji,
                  def.assetId
                );
              }}
              collapsed={mobileTimelineCollapsed}
              onToggleCollapse={() => setMobileTimelineCollapsed((c) => !c)}
              onOpenEffectsTab={() => {
                setActiveTab("effects");
                setMobileSheet("tool");
              }}
              viewportTier={vp.tier}
              isCoarsePointer={vp.isCoarsePointer}
              onOpenProperties={() => setMobileSheet("properties")}
            />
          </div>

          <SidebarNav
            activeTab={activeTab}
            variant="bottom"
            hasOpenMobileSheet={mobileSheet === "tool"}
            onSelectTab={(tab) => {
              if (mobileSheet === "tool" && activeTab === tab) {
                setMobileSheet(null);
              } else {
                setActiveTab(tab);
                setMobileSheet("tool");
              }
            }}
          />
        </>
      ) : (
        /* Tablet (768–1023px), Laptop (1024–1439px) & Desktop (>=1440px) Studio Workspace */
        <>
          <div className="flex-1 min-h-0 flex overflow-hidden">
            {/* 1. Resizable & Collapsible Left Sidebar */}
            <div
              ref={sidebarContainerRef}
              style={{ width: effectiveTabletSidebarWidth }}
              className={`shrink-0 h-full overflow-hidden ${
                layout.sidebarCollapsed ? "border-r border-[#232732]" : ""
              }`}
            >
              <SidebarNav
                activeTab={activeTab}
                onSelectTab={(tab) => {
                  setActiveTab(tab);
                  if (layout.mediaPanelCollapsed) {
                    updateLayout({ mediaPanelCollapsed: false });
                  }
                }}
                width={effectiveTabletSidebarWidth}
                collapsed={layout.sidebarCollapsed}
                onToggleCollapse={() =>
                  updateLayout({ sidebarCollapsed: !layout.sidebarCollapsed })
                }
              />
            </div>

            {/* Resize Handle: Sidebar ↔ Media Library (Laptop/Desktop) */}
            {!layout.sidebarCollapsed && !vp.isTablet && (
              <ResizeHandle
                orientation="vertical"
                ariaLabel="Resize left sidebar"
                onDragStart={() => liveLayoutRef.current.sidebarWidth}
                onDragDelta={(startW, delta) => {
                  const nextW = clamp(
                    startW + delta,
                    WORKSPACE_LIMITS.sidebar.min,
                    WORKSPACE_LIMITS.sidebar.max
                  );
                  const clamped = clampLayoutToViewport(
                    { ...liveLayoutRef.current, sidebarWidth: nextW },
                    window.innerWidth,
                    window.innerHeight
                  );
                  liveLayoutRef.current = clamped;
                  if (sidebarContainerRef.current) {
                    sidebarContainerRef.current.style.width = `${clamped.sidebarWidth}px`;
                  }
                }}
                onDragEnd={() => commitLayout(liveLayoutRef.current)}
                onDoubleClick={() => updateLayout({ sidebarWidth: WORKSPACE_LIMITS.sidebar.default })}
              />
            )}

            {/* 2. Resizable & Collapsible Media Library / Left Tool Drawer */}
            {layout.mediaPanelCollapsed ? (
              <div className="w-7 h-full shrink-0 bg-[#14161B] border-r border-[#232732] flex flex-col items-center py-2">
                <button
                  onClick={() => updateLayout({ mediaPanelCollapsed: false })}
                  title={`Expand ${PANEL_LABELS[activeTab]}`}
                  aria-label={`Expand ${PANEL_LABELS[activeTab]}`}
                  className="w-5 h-7 rounded flex items-center justify-center text-[#8B93A5] hover:text-white hover:bg-[#1E222B] transition-colors cursor-pointer"
                >
                  <PanelLeftOpen className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div
                ref={mediaContainerRef}
                style={{ width: effectiveTabletMediaWidth }}
                className="shrink-0 h-full bg-[#14161B] flex flex-col min-h-0 overflow-hidden"
              >
                <div className="h-7 shrink-0 px-2.5 bg-[#121419] border-b border-[#232732] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#9AA3B5] truncate">
                    {PANEL_LABELS[activeTab]}
                  </span>
                  <button
                    onClick={() => updateLayout({ mediaPanelCollapsed: true })}
                    title={`Collapse ${PANEL_LABELS[activeTab]}`}
                    aria-label={`Collapse ${PANEL_LABELS[activeTab]}`}
                    className="w-5 h-5 rounded flex items-center justify-center text-[#7D8597] hover:text-white hover:bg-[#1E222B] transition-colors cursor-pointer shrink-0"
                  >
                    <PanelLeftClose className="w-3.5 h-3.5" />
                  </button>
                </div>
                <aside className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
                  {renderToolPanelContent(false)}
                </aside>
              </div>
            )}

            {/* Resize Handle: Media Library ↔ Video Preview */}
            {!layout.mediaPanelCollapsed && !vp.isTablet && (
              <ResizeHandle
                orientation="vertical"
                ariaLabel="Resize media library panel"
                onDragStart={() => liveLayoutRef.current.mediaPanelWidth}
                onDragDelta={(startW, delta) => {
                  const nextW = clamp(
                    startW + delta,
                    WORKSPACE_LIMITS.mediaPanel.min,
                    WORKSPACE_LIMITS.mediaPanel.max
                  );
                  const clamped = clampLayoutToViewport(
                    { ...liveLayoutRef.current, mediaPanelWidth: nextW },
                    window.innerWidth,
                    window.innerHeight
                  );
                  liveLayoutRef.current = clamped;
                  if (mediaContainerRef.current) {
                    mediaContainerRef.current.style.width = `${clamped.mediaPanelWidth}px`;
                  }
                }}
                onDragEnd={() => commitLayout(liveLayoutRef.current)}
                onDoubleClick={() =>
                  updateLayout({ mediaPanelWidth: WORKSPACE_LIMITS.mediaPanel.default })
                }
              />
            )}

            {/* 3. Central video preview monitor */}
            <PreviewMonitor
              tracks={tracks}
              clips={clips}
              mediaAssets={mediaAssets}
              aspectRatio={aspectRatio}
              fps={fps}
              duration={duration}
              currentTimeRef={currentTimeRef}
              currentTimeDisplay={currentTimeDisplay}
              isPlaying={isPlaying}
              selectedClipId={selectedClipId}
              selectedClipIds={selectedClipIds}
              editingTextClipId={editingTextClipId}
              onChangeEditingTextClipId={setEditingTextClipId}
              onSelectClip={handleSelectClip}
              onUpdateClip={handleUpdateClip}
              onUpdateMultipleClips={handleUpdateMultipleClips}
              onPushHistory={pushHistory}
              onTogglePlay={handleTogglePlay}
              onSeek={handleSeek}
              onChangeAspectRatio={(ratio) => {
                pushHistory();
                setAspectRatio(ratio);
              }}
              onOpenSidebarTab={(tab) => {
                setActiveTab(tab);
                if (layout.mediaPanelCollapsed) {
                  updateLayout({ mediaPanelCollapsed: false });
                }
              }}
              onReplaceMedia={handleReplaceMedia}
              onSplitAtPlayhead={handleSplitAtPlayhead}
              onDuplicateSelected={handleDuplicateSelected}
              onDeleteSelected={handleDeleteSelected}
              onReorderLayer={handleReorderLayer}
              onGroupSelected={handleGroupSelected}
              onUngroupSelected={handleUngroupSelected}
              onAlignSelected={handleAlignSelected}
              onContextMenuClip={(e, clipId) =>
                setContextMenu({ x: e.clientX, y: e.clientY, clipId })
              }
              previewAsset={previewAsset}
              onClosePreviewAsset={() => setPreviewAsset(null)}
              bypassEffects={bypassEffects}
              onToggleBypassEffects={() => setBypassEffects((b) => !b)}
              bypassFilters={bypassFilters}
              onToggleBypassFilters={() => setBypassFilters((b) => !b)}
              viewportTier={vp.tier}
              isCoarsePointer={vp.isCoarsePointer}
              onOpenMobileProperties={
                isPortraitTablet ? () => setMobileSheet("properties") : undefined
              }
            />

            {/* 4. Right Properties Inspector (docked on Landscape Tablet / Laptop / Desktop; sheet on Portrait Tablet) */}
            {!isPortraitTablet && (
              <>
                {!layout.inspectorCollapsed && !vp.isTablet && (
                  <ResizeHandle
                    orientation="vertical"
                    ariaLabel="Resize properties inspector"
                    onDragStart={() => liveLayoutRef.current.inspectorWidth}
                    onDragDelta={(startW, delta) => {
                      const nextW = clamp(
                        startW - delta,
                        WORKSPACE_LIMITS.inspector.min,
                        WORKSPACE_LIMITS.inspector.max
                      );
                      const clamped = clampLayoutToViewport(
                        { ...liveLayoutRef.current, inspectorWidth: nextW },
                        window.innerWidth,
                        window.innerHeight
                      );
                      liveLayoutRef.current = clamped;
                      if (inspectorContainerRef.current) {
                        inspectorContainerRef.current.style.width = `${clamped.inspectorWidth}px`;
                      }
                    }}
                    onDragEnd={() => commitLayout(liveLayoutRef.current)}
                    onDoubleClick={() =>
                      updateLayout({ inspectorWidth: WORKSPACE_LIMITS.inspector.default })
                    }
                  />
                )}

                {layout.inspectorCollapsed ? (
                  <div className="w-7 h-full shrink-0 bg-[#14161B] border-l border-[#232732] flex flex-col items-center py-2">
                    <button
                      onClick={() => updateLayout({ inspectorCollapsed: false })}
                      title="Expand properties inspector"
                      aria-label="Expand properties inspector"
                      className="w-5 h-7 rounded flex items-center justify-center text-[#8B93A5] hover:text-white hover:bg-[#1E222B] transition-colors cursor-pointer"
                    >
                      <PanelRightOpen className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div
                    ref={inspectorContainerRef}
                    style={{ width: effectiveTabletInspectorWidth }}
                    className="shrink-0 h-full overflow-hidden flex flex-col"
                  >
                    {renderInspectorPanel("sidebar")}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Resize Handle: Main Workspace ↔ Bottom Timeline */}
          {!layout.timelineCollapsed && !vp.isTablet && (
            <ResizeHandle
              orientation="horizontal"
              ariaLabel="Resize timeline height"
              onDragStart={() => liveLayoutRef.current.timelineHeight}
              onDragDelta={(startH, delta) => {
                const maxTimelineH = Math.max(
                  WORKSPACE_LIMITS.timeline.min,
                  Math.min(
                    WORKSPACE_LIMITS.timeline.max,
                    window.innerHeight -
                      WORKSPACE_LIMITS.topBarHeight -
                      WORKSPACE_LIMITS.minPreviewHeight
                  )
                );
                const nextH = clamp(startH - delta, WORKSPACE_LIMITS.timeline.min, maxTimelineH);
                const clamped = clampLayoutToViewport(
                  { ...liveLayoutRef.current, timelineHeight: nextH },
                  window.innerWidth,
                  window.innerHeight
                );
                liveLayoutRef.current = clamped;
                if (timelineContainerRef.current) {
                  timelineContainerRef.current.style.height = `${clamped.timelineHeight}px`;
                }
              }}
              onDragEnd={() => commitLayout(liveLayoutRef.current)}
              onDoubleClick={() =>
                updateLayout({ timelineHeight: WORKSPACE_LIMITS.timeline.default })
              }
            />
          )}

          {/* 5. Resizable & Collapsible Bottom multitrack timeline */}
          <div
            ref={timelineContainerRef}
            style={{ height: effectiveDesktopTimelineHeight }}
            className={`shrink-0 w-full overflow-hidden ${
              layout.timelineCollapsed ? "border-t border-[#232732]" : ""
            }`}
          >
            <TimelinePanel
              tracks={tracks}
              clips={clips}
              mediaAssets={mediaAssets}
              selectedClipId={selectedClipId}
              selectedClipIds={selectedClipIds}
              currentTime={currentTimeDisplay}
              duration={duration}
              snapEnabled={settings.snapEnabled}
              onToggleSnap={() => handleUpdateSettings({ snapEnabled: !settings.snapEnabled })}
              onSeek={handleSeek}
              onSelectClip={handleSelectClip}
              onContextMenuClip={(e, clipId) =>
                setContextMenu({ x: e.clientX, y: e.clientY, clipId })
              }
              onSplitAtPlayhead={handleSplitAtPlayhead}
              onDuplicateSelected={handleDuplicateSelected}
              onDeleteSelected={handleDeleteSelected}
              onAddTrack={handleAddTrack}
              onUpdateTrack={handleUpdateTrack}
              onMoveOrResizeClip={handleMoveOrResizeClip}
              onUpdateClip={handleUpdateClip}
              onPushHistory={pushHistory}
              onDropMediaAt={(mediaId, trackId, time) => {
                const asset = mediaAssets.find((a) => a.id === mediaId);
                if (asset) handleAddMediaToTimeline(asset, trackId, time);
              }}
              onDropStickerAt={(def, trackId, time) => {
                handleAddSticker(
                  def.kind,
                  def.name,
                  def.defaultColor,
                  def.defaultLabel,
                  trackId,
                  time,
                  def.emoji,
                  def.assetId
                );
              }}
              collapsed={layout.timelineCollapsed}
              onToggleCollapse={() =>
                updateLayout({ timelineCollapsed: !layout.timelineCollapsed })
              }
              onOpenEffectsTab={() => {
                setActiveTab("effects");
                if (layout.mediaPanelCollapsed) {
                  updateLayout({ mediaPanelCollapsed: false });
                }
              }}
              viewportTier={vp.tier}
              isCoarsePointer={vp.isCoarsePointer}
              onOpenProperties={isPortraitTablet ? () => setMobileSheet("properties") : undefined}
            />
          </div>
        </>
      )}

      {/* Slide-up Bottom Sheet for Mobile tools & Mobile/Portrait-Tablet Properties */}
      {(vp.isMobile || isPortraitTablet) && (
        <MobileBottomSheet
          open={mobileSheet !== null}
          title={
            mobileSheet === "properties"
              ? selectedClip
                ? `${selectedClip.name} Properties`
                : "Project & Clip Properties"
              : PANEL_LABELS[activeTab]
          }
          subtitle={
            mobileSheet === "properties"
              ? selectedClips.length > 1
                ? `${selectedClips.length} clips selected`
                : selectedClip
                  ? selectedClip.type.toUpperCase()
                  : `${aspectRatio} • ${fps} FPS`
              : undefined
          }
          onClose={() => setMobileSheet(null)}
          heightClassName={
            mobileSheet === "properties"
              ? "h-[70dvh] max-h-[84dvh]"
              : "h-[64dvh] max-h-[82dvh]"
          }
        >
          {mobileSheet === "properties"
            ? renderInspectorPanel("sheet")
            : mobileSheet === "tool"
              ? renderToolPanelContent(vp.isMobile)
              : null}
        </MobileBottomSheet>
      )}

      {/* Export Studio modal */}
      {showExport && (
        <ExportModal
          projectName={projectName}
          aspectRatio={aspectRatio}
          tracks={tracks}
          clips={clips}
          mediaAssets={mediaAssets}
          onClose={() => setShowExport(false)}
        />
      )}

      {/* Projects & Settings modal */}
      {showSettings && (
        <SettingsModal
          currentProjectId={projectId}
          recentProjects={recentProjects}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onOpenProject={handleOpenProject}
          onDeleteProject={handleDeleteProject}
          onNewProject={handleNewProject}
          onResetWorkspace={() => setShowResetConfirm(true)}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Reset Workspace confirmation dialog */}
      {showResetConfirm && (
        <ResetWorkspaceModal
          onCancel={() => setShowResetConfirm(false)}
          onConfirm={handleConfirmResetWorkspace}
        />
      )}

      {/* Shared right-click context menu */}
      {contextMenu && (() => {
        const menuClip = clips.find((c) => c.id === contextMenu.clipId);
        if (!menuClip) return null;
        const canUngroup =
          selectedClipIds.length > 1
            ? selectedClips.some((c) => Boolean(c.groupId))
            : Boolean(menuClip.groupId);
        return (
          <ContextMenu
            menu={contextMenu}
            clip={menuClip}
            multiCount={selectedClipIds.includes(menuClip.id) ? selectedClipIds.length : 1}
            canPaste={clipboardCount > 0}
            canUngroup={canUngroup}
            isLocked={isClipEffectivelyLocked(menuClip, tracks)}
            onClose={() => setContextMenu(null)}
            onEditText={
              menuClip.type === "text"
                ? () => {
                    setSelectedClipId(menuClip.id);
                    setEditingTextClipId(menuClip.id);
                  }
                : undefined
            }
            onRename={() => setRenameModal({ clipId: menuClip.id, draft: menuClip.name })}
            onDuplicate={() =>
              selectedClipIds.includes(menuClip.id) && selectedClipIds.length > 1
                ? handleDuplicateSelected()
                : handleDuplicateClip(menuClip.id)
            }
            onCopy={handleCopySelected}
            onPaste={handlePasteClipboard}
            onDelete={() =>
              selectedClipIds.includes(menuClip.id) && selectedClipIds.length > 1
                ? handleDeleteSelected()
                : handleDeleteClip(menuClip.id)
            }
            onReorderLayer={(action) => handleReorderLayer(menuClip.id, action)}
            onToggleLock={() => handleUpdateClip(menuClip.id, { locked: !menuClip.locked })}
            onToggleVisible={() =>
              handleUpdateClip(menuClip.id, { visible: menuClip.visible === false })
            }
            onGroup={selectedClipIds.length > 1 ? handleGroupSelected : undefined}
            onUngroup={canUngroup ? handleUngroupSelected : undefined}
          />
        );
      })()}

      {/* Inline dark Rename Modal (never window.prompt) */}
      {renameModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setRenameModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-lg bg-[#161922] border border-[#2C3344] shadow-2xl p-4 space-y-3"
          >
            <h3 className="text-xs font-semibold text-[#F1F3F5]">Rename Element</h3>
            <input
              type="text"
              autoFocus
              value={renameModal.draft}
              onChange={(e) => setRenameModal({ ...renameModal, draft: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleRenameClip(renameModal.clipId, renameModal.draft);
                  setRenameModal(null);
                } else if (e.key === "Escape") {
                  setRenameModal(null);
                }
              }}
              className="w-full h-8 rounded bg-[#0E0F12] border border-[#2F80ED] px-2.5 text-xs text-white outline-none"
              placeholder="Element name"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameModal(null)}
                className="h-7 px-3 rounded bg-[#1E222B] hover:bg-[#272C38] text-[11px] text-[#C2C7D2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handleRenameClip(renameModal.clipId, renameModal.draft);
                  setRenameModal(null);
                }}
                className="h-7 px-3 rounded bg-[#2F80ED] hover:bg-[#3B8BF5] text-[11px] font-medium text-white cursor-pointer"
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-blocking status toast */}
      {toast && (
        <div
          style={{
            bottom: vp.isMobile
              ? 68
              : (layout.timelineCollapsed
                  ? WORKSPACE_LIMITS.collapsedTimelineHeight
                  : effectiveDesktopTimelineHeight) + 14,
          }}
          className={`fixed left-1/2 -translate-x-1/2 z-50 max-w-[90vw] text-center px-3.5 py-2 rounded border text-xs font-medium shadow-xl pointer-events-none ${
            toast.tone === "error"
              ? "bg-[#311A1E] border-[#6E2C37] text-[#FECACA]"
              : "bg-[#191E28] border-[#2E3647] text-[#F1F3F5]"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
