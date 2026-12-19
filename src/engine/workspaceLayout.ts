export interface WorkspaceLayout {
  sidebarWidth: number;
  mediaPanelWidth: number;
  inspectorWidth: number;
  timelineHeight: number;
  sidebarCollapsed: boolean;
  mediaPanelCollapsed: boolean;
  inspectorCollapsed: boolean;
  timelineCollapsed: boolean;
}

export const WORKSPACE_LIMITS = {
  sidebar: { min: 52, max: 148, default: 68 },
  mediaPanel: { min: 220, max: 480, default: 280 },
  inspector: { min: 220, max: 440, default: 268 },
  timeline: { min: 140, max: 520, default: 268 },
  minPreviewWidth: 280,
  minPreviewHeight: 180,
  topBarHeight: 48,
  collapsedRailWidth: 28,
  collapsedTimelineHeight: 36,
} as const;

export const DEFAULT_WORKSPACE_LAYOUT: WorkspaceLayout = {
  sidebarWidth: WORKSPACE_LIMITS.sidebar.default,
  mediaPanelWidth: WORKSPACE_LIMITS.mediaPanel.default,
  inspectorWidth: WORKSPACE_LIMITS.inspector.default,
  timelineHeight: WORKSPACE_LIMITS.timeline.default,
  sidebarCollapsed: false,
  mediaPanelCollapsed: false,
  inspectorCollapsed: false,
  timelineCollapsed: false,
};

const STORAGE_KEY = "editly_workspace_layout_v1";

export function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function clampLayoutToViewport(
  layout: WorkspaceLayout,
  viewportWidth: number,
  viewportHeight: number
): WorkspaceLayout {
  const safeW = Math.max(640, viewportWidth);
  const safeH = Math.max(480, viewportHeight);

  let sidebarWidth = clamp(
    layout.sidebarWidth,
    WORKSPACE_LIMITS.sidebar.min,
    WORKSPACE_LIMITS.sidebar.max
  );
  let mediaPanelWidth = clamp(
    layout.mediaPanelWidth,
    WORKSPACE_LIMITS.mediaPanel.min,
    WORKSPACE_LIMITS.mediaPanel.max
  );
  let inspectorWidth = clamp(
    layout.inspectorWidth,
    WORKSPACE_LIMITS.inspector.min,
    WORKSPACE_LIMITS.inspector.max
  );

  // Ensure central preview retains minimum usable width
  const effSidebar = layout.sidebarCollapsed ? WORKSPACE_LIMITS.collapsedRailWidth : sidebarWidth;
  const effMedia = layout.mediaPanelCollapsed ? WORKSPACE_LIMITS.collapsedRailWidth : mediaPanelWidth;
  const effInspector = layout.inspectorCollapsed ? WORKSPACE_LIMITS.collapsedRailWidth : inspectorWidth;

  const totalSideWidth = effSidebar + effMedia + effInspector;
  const maxAllowedSides = safeW - WORKSPACE_LIMITS.minPreviewWidth;

  if (totalSideWidth > maxAllowedSides) {
    let overflow = totalSideWidth - maxAllowedSides;
    if (!layout.inspectorCollapsed && overflow > 0) {
      const reducible = Math.max(0, inspectorWidth - WORKSPACE_LIMITS.inspector.min);
      const cut = Math.min(reducible, overflow);
      inspectorWidth -= cut;
      overflow -= cut;
    }
    if (!layout.mediaPanelCollapsed && overflow > 0) {
      const reducible = Math.max(0, mediaPanelWidth - WORKSPACE_LIMITS.mediaPanel.min);
      const cut = Math.min(reducible, overflow);
      mediaPanelWidth -= cut;
      overflow -= cut;
    }
    if (!layout.sidebarCollapsed && overflow > 0) {
      const reducible = Math.max(0, sidebarWidth - WORKSPACE_LIMITS.sidebar.min);
      const cut = Math.min(reducible, overflow);
      sidebarWidth -= cut;
    }
  }

  const maxTimelineH = Math.max(
    WORKSPACE_LIMITS.timeline.min,
    Math.min(
      WORKSPACE_LIMITS.timeline.max,
      safeH - WORKSPACE_LIMITS.topBarHeight - WORKSPACE_LIMITS.minPreviewHeight
    )
  );
  const timelineHeight = clamp(
    layout.timelineHeight,
    WORKSPACE_LIMITS.timeline.min,
    maxTimelineH
  );

  return {
    ...layout,
    sidebarWidth,
    mediaPanelWidth,
    inspectorWidth,
    timelineHeight,
  };
}

export function loadWorkspaceLayout(): WorkspaceLayout {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_WORKSPACE_LAYOUT };
    const parsed = JSON.parse(raw) as Partial<WorkspaceLayout>;
    const merged: WorkspaceLayout = {
      sidebarWidth:
        typeof parsed.sidebarWidth === "number"
          ? parsed.sidebarWidth
          : DEFAULT_WORKSPACE_LAYOUT.sidebarWidth,
      mediaPanelWidth:
        typeof parsed.mediaPanelWidth === "number"
          ? parsed.mediaPanelWidth
          : DEFAULT_WORKSPACE_LAYOUT.mediaPanelWidth,
      inspectorWidth:
        typeof parsed.inspectorWidth === "number"
          ? parsed.inspectorWidth
          : DEFAULT_WORKSPACE_LAYOUT.inspectorWidth,
      timelineHeight:
        typeof parsed.timelineHeight === "number"
          ? parsed.timelineHeight
          : DEFAULT_WORKSPACE_LAYOUT.timelineHeight,
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      mediaPanelCollapsed: Boolean(parsed.mediaPanelCollapsed),
      inspectorCollapsed: Boolean(parsed.inspectorCollapsed),
      timelineCollapsed: Boolean(parsed.timelineCollapsed),
    };
    return clampLayoutToViewport(merged, window.innerWidth, window.innerHeight);
  } catch {
    return { ...DEFAULT_WORKSPACE_LAYOUT };
  }
}

export function saveWorkspaceLayout(layout: WorkspaceLayout): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  } catch {
    // ignore storage errors
  }
}
