import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { ActiveWorkspace } from '../types';
import {
  loadLocalFeatureVisibility,
  recordActivityLog,
  saveFeatureVisibilityForAdmin,
  subscribeFeatureVisibility,
} from '../utils/businessService';
import {
  ALWAYS_VISIBLE_WORKSPACES,
  computeFeatureVisibilitySummary,
  HIDEABLE_WORKSPACE_IDS,
  isWorkspaceVisible,
  toggleWorkspaceHidden,
} from '../utils/featureVisibilityLogic';
import { SIDEBAR_GROUPS } from './WorkspaceSidebar';

interface AdminFeatureVisibilityManagerProps {
  adminUid: string;
  adminName: string;
  onNotice: (message: string, isError?: boolean) => void;
}

export const AdminFeatureVisibilityManager: React.FC<AdminFeatureVisibilityManagerProps> = ({
  adminUid,
  adminName,
  onNotice,
}) => {
  const [hiddenWorkspaces, setHiddenWorkspaces] = useState<ActiveWorkspace[]>(
    () => loadLocalFeatureVisibility().hiddenWorkspaces
  );
  const [searchText, setSearchText] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string>('');

  useEffect(() => {
    return subscribeFeatureVisibility((cfg) => {
      setHiddenWorkspaces(cfg.hiddenWorkspaces);
      if (cfg.updatedAt) setLastSavedAt(cfg.updatedAt);
    });
  }, []);

  const summary = useMemo(
    () => computeFeatureVisibilitySummary(hiddenWorkspaces),
    [hiddenWorkspaces]
  );

  const filteredGroups = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return SIDEBAR_GROUPS;
    return SIDEBAR_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          group.title.toLowerCase().includes(q)
      ),
    })).filter((group) => group.items.length > 0);
  }, [searchText]);

  const persist = async (nextHidden: ActiveWorkspace[], logLabel: string) => {
    setSaving(true);
    setHiddenWorkspaces(nextHidden);
    try {
      const saved = await saveFeatureVisibilityForAdmin(nextHidden);
      setHiddenWorkspaces(saved.hiddenWorkspaces);
      setLastSavedAt(saved.updatedAt || new Date().toISOString());
      onNotice(logLabel);
      await recordActivityLog({
        actorUid: adminUid,
        actorName: adminName,
        actorRole: 'admin',
        action: 'অপশন দৃশ্যমানতা পরিবর্তন',
        target: 'featureVisibility',
        details: `${logLabel} (হাইড: ${saved.hiddenWorkspaces.length}টি)`,
      });
    } catch {
      onNotice('অপশন সেটিংস সংরক্ষণ করতে সমস্যা হয়েছে।', true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleItem = (id: ActiveWorkspace, label: string) => {
    if (ALWAYS_VISIBLE_WORKSPACES.includes(id)) return;
    const currentlyVisible = isWorkspaceVisible(id, hiddenWorkspaces);
    const nextHidden = toggleWorkspaceHidden(hiddenWorkspaces, id);
    const msg = currentlyVisible
      ? `“${label}” অপশনটি ইউজারদের জন্য হাইড করা হয়েছে।`
      : `“${label}” অপশনটি ইউজারদের জন্য আবার দেখানো হচ্ছে।`;
    void persist(nextHidden, msg);
  };

  const handleShowAll = () => {
    void persist([], 'সকল অপশন ইউজারদের জন্য দেখানো হয়েছে।');
  };

  const handleHideAll = () => {
    void persist([...HIDEABLE_WORKSPACE_IDS], 'ড্যাশবোর্ড ছাড়া সকল অপশন হাইড করা হয়েছে।');
  };

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="cyber-glass-strong cyber-hairline-top rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#2bf2b6]" />
            <h2 className="text-base font-bold text-[#f2fbff]">
              ইউজার অপশন হাইড ও শো নিয়ন্ত্রণ
            </h2>
          </div>
          <p className="text-xs text-[#9cb6c0] max-w-2xl leading-relaxed">
            আপনার ব্যক্তিগত বা নির্দিষ্ট কোনো অপশন এখান থেকে হাইড করে রাখলে সাধারণ ইউজাররা সাইডবার বা ড্যাশবোর্ডে সেটি দেখতে পাবে না। যখন খুশি আবার চালু করতে পারবেন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={saving || summary.hidden === 0}
            onClick={handleShowAll}
            className="btn-anim-soft px-3.5 py-2 rounded-xl border border-[#2bf2b6]/35 bg-[#2bf2b6]/12 hover:bg-[#2bf2b6]/22 text-xs font-bold text-[#8dff5e] inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            সব দেখান
          </button>
          <button
            type="button"
            disabled={saving || summary.visible === 0}
            onClick={handleHideAll}
            className="btn-anim-soft px-3.5 py-2 rounded-xl border border-rose-400/35 bg-rose-500/12 hover:bg-rose-500/22 text-xs font-bold text-rose-200 inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" />
            সব হাইড করুন
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="cyber-glass-strong rounded-2xl p-4 border border-[#8cffd4]/14">
          <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#7d97a1]">
            নিয়ন্ত্রণযোগ্য অপশন
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-[#f2fbff] mt-1">
            {summary.total}
          </div>
        </div>
        <div className="cyber-glass-strong rounded-2xl p-4 border border-[#2bf2b6]/25">
          <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#7d97a1]">
            ইউজাররা দেখছে
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-[#8dff5e] mt-1">
            {summary.visible}
          </div>
        </div>
        <div className="cyber-glass-strong rounded-2xl p-4 border border-rose-400/25">
          <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#7d97a1]">
            হাইড করা আছে
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-rose-300 mt-1">
            {summary.hidden}
          </div>
        </div>
      </div>

      {/* Search & Status Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#7d97a1] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="অপশনের নাম লিখে খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#040d13]/90 border border-[#8cffd4]/18 text-xs text-[#f2fbff] placeholder:text-[#5c7883] focus:outline-none focus:border-[#2bf2b6]"
          />
        </div>

        <div className="flex items-center gap-2 text-[11px] font-medium text-[#9cb6c0]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#2bf2b6]" />
          <span>
            {saving
              ? 'সংরক্ষণ হচ্ছে...'
              : lastSavedAt
                ? `স্বয়ংক্রিয়ভাবে সংরক্ষিত (${new Date(lastSavedAt).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })})`
                : 'পরিবর্তন সাথে সাথে সংরক্ষিত হয়'}
          </span>
        </div>
      </div>

      {/* Grouped Option Toggles */}
      <div className="space-y-4">
        {filteredGroups.map((group) => (
          <section
            key={group.title}
            className="cyber-glass-strong rounded-2xl border border-[#8cffd4]/14 overflow-hidden"
          >
            <div className="px-5 py-3 border-b border-[#8cffd4]/12 bg-[#040d13]/65 flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#34e7ff] tracking-wide">
                {group.title}
              </h3>
              <span className="text-[11px] font-mono-num text-[#7d97a1]">
                {group.items.filter((i) => isWorkspaceVisible(i.id, hiddenWorkspaces)).length} / {group.items.length} চালু
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-[#8cffd4]/8">
              {group.items.map((item) => {
                const Icon = item.icon;
                const locked = ALWAYS_VISIBLE_WORKSPACES.includes(item.id);
                const visible = isWorkspaceVisible(item.id, hiddenWorkspaces);

                return (
                  <div
                    key={item.id}
                    data-testid={`feature-row-${item.id}`}
                    className={`bg-[#061117] px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                      visible ? 'hover:bg-[#081922]' : 'bg-[#0b0d12] hover:bg-[#101219]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                          visible
                            ? 'bg-[#2bf2b6]/12 border-[#2bf2b6]/28 text-[#2bf2b6]'
                            : 'bg-rose-500/10 border-rose-400/20 text-rose-300/80'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs sm:text-[13px] font-bold truncate ${
                              visible ? 'text-[#f2fbff]' : 'text-[#8ea1ab] line-through decoration-rose-400/60'
                            }`}
                          >
                            {item.label}
                          </span>
                          {locked && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#34e7ff]/12 border border-[#34e7ff]/25 text-[10px] font-semibold text-[#34e7ff] shrink-0">
                              <Lock className="w-2.5 h-2.5" />
                              সবসময় চালু
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] font-mono text-[#6a8691] mt-0.5">
                          {visible ? 'ইউজারদের মেনুতে দৃশ্যমান' : 'ইউজারদের কাছ থেকে হাইড করা আছে'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={visible}
                      aria-label={`${item.label} ${visible ? 'হাইড করুন' : 'দেখান'}`}
                      data-testid={`feature-toggle-${item.id}`}
                      disabled={locked || saving}
                      onClick={() => handleToggleItem(item.id, item.label)}
                      className={`relative shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 ${
                        visible
                          ? 'bg-[#2bf2b6]/15 border-[#2bf2b6]/40 text-[#8dff5e] hover:bg-[#2bf2b6]/25'
                          : 'bg-rose-500/14 border-rose-400/35 text-rose-200 hover:bg-rose-500/24'
                      }`}
                    >
                      {visible ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>শো</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>হাইড</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        {filteredGroups.length === 0 && (
          <div className="cyber-glass-strong rounded-2xl p-8 text-center text-xs text-[#7d97a1]">
            “{searchText}” নামে কোনো অপশন পাওয়া যায়নি।
          </div>
        )}
      </div>
    </div>
  );
};
