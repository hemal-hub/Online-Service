import type { ActiveWorkspace } from '../types';

export const ALWAYS_VISIBLE_WORKSPACES: readonly ActiveWorkspace[] = ['dashboard'];

export const HIDEABLE_WORKSPACE_IDS: readonly ActiveWorkspace[] = [
  'daily-income',
  'due-ledger',
  'pos',
  'customers',
  'inventory',
  'reports',
  'voucher',
  'cv-1page',
  'cv-2page',
  'institutional',
  'digital-tools',
  'date-maker',
  'poster-maker',
  'result-sheet',
  'madrasa-work',
  'prompts',
  'chat-admin',
  'archive',
];

const HIDEABLE_SET = new Set<string>(HIDEABLE_WORKSPACE_IDS);

export const FEATURE_VISIBILITY_STORAGE_KEY = 'hos_feature_visibility_v1';
export const FEATURE_VISIBILITY_EVENT = 'hos-feature-visibility-changed';

export interface FeatureVisibilityConfig {
  id: 'featureVisibility';
  hiddenWorkspaces: ActiveWorkspace[];
  updatedAt?: string;
}

export function createDefaultFeatureVisibility(): FeatureVisibilityConfig {
  return {
    id: 'featureVisibility',
    hiddenWorkspaces: [],
  };
}

export function normalizeHiddenWorkspaces(input: unknown): ActiveWorkspace[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<ActiveWorkspace>();
  for (const raw of input) {
    if (typeof raw === 'string' && HIDEABLE_SET.has(raw)) {
      seen.add(raw as ActiveWorkspace);
    }
  }
  return Array.from(seen);
}

export function isWorkspaceVisible(
  workspace: ActiveWorkspace,
  hiddenWorkspaces: readonly ActiveWorkspace[] | undefined | null
): boolean {
  if (ALWAYS_VISIBLE_WORKSPACES.includes(workspace)) return true;
  if (!hiddenWorkspaces || hiddenWorkspaces.length === 0) return true;
  return !hiddenWorkspaces.includes(workspace);
}

export function toggleWorkspaceHidden(
  hiddenWorkspaces: readonly ActiveWorkspace[],
  workspace: ActiveWorkspace
): ActiveWorkspace[] {
  if (ALWAYS_VISIBLE_WORKSPACES.includes(workspace)) {
    return normalizeHiddenWorkspaces(hiddenWorkspaces);
  }
  const current = new Set<ActiveWorkspace>(normalizeHiddenWorkspaces(hiddenWorkspaces));
  if (current.has(workspace)) {
    current.delete(workspace);
  } else {
    current.add(workspace);
  }
  return Array.from(current);
}

export function resolveSafeWorkspace(
  current: ActiveWorkspace,
  hiddenWorkspaces: readonly ActiveWorkspace[] | undefined | null
): ActiveWorkspace {
  return isWorkspaceVisible(current, hiddenWorkspaces) ? current : 'dashboard';
}

export function computeFeatureVisibilitySummary(
  hiddenWorkspaces: readonly ActiveWorkspace[] | undefined | null
): { total: number; visible: number; hidden: number } {
  const normalized = normalizeHiddenWorkspaces(hiddenWorkspaces || []);
  const total = HIDEABLE_WORKSPACE_IDS.length;
  const hidden = normalized.length;
  return {
    total,
    visible: Math.max(0, total - hidden),
    hidden,
  };
}
