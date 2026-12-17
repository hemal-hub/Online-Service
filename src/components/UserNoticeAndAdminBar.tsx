import React, { useEffect, useState } from 'react';
import { AdminProfileConfig, NoticeItem } from '../types';
import { validateSafeExternalLink } from '../utils/communityLogic';
import {
  Bell,
  ChevronRight,
  ExternalLink,
  Megaphone,
  MessageSquare,
  ShieldCheck,
  X,
} from 'lucide-react';

interface UserNoticeAndAdminBarProps {
  adminProfile: AdminProfileConfig;
  notices: NoticeItem[];
  onOpenChatWithAdmin: () => void;
}

function formatNoticeDate(iso?: string): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('bn-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export const UserNoticeAndAdminBar: React.FC<UserNoticeAndAdminBarProps> = ({
  adminProfile,
  notices,
  onOpenChatWithAdmin,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [activeNoticeId, setActiveNoticeId] = useState<string>('');
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [adminProfile.photoUrl]);

  const latestNotice = notices[0] || null;
  const selectedNotice =
    notices.find((n) => n.id === activeNoticeId) || latestNotice;

  const openNoticeBoard = (noticeId?: string) => {
    if (noticeId) setActiveNoticeId(noticeId);
    setModalOpen(true);
  };

  return (
    <>
      <section
        aria-label="অ্যাডমিন পরিচিতি ও নোটিশ বোর্ড"
        className="no-print bg-white border-b border-slate-200"
      >
        <div className="max-w-[1440px] mx-auto px-6 py-2.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Left: Dynamic Admin Name + Photo */}
          <div className="flex items-center justify-between md:justify-start gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {adminProfile.photoUrl && !avatarFailed ? (
                <img
                  src={adminProfile.photoUrl}
                  alt={adminProfile.displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-9 h-9 rounded-full object-cover object-top border border-slate-300 shrink-0 bg-slate-100"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full bg-[#0B162C] text-white text-xs font-bold flex items-center justify-center shrink-0"
                >
                  {getInitials(adminProfile.displayName)}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#0B162C] truncate">
                    {adminProfile.displayName}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#1E3A8A] whitespace-nowrap">
                    <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                    অ্যাডমিন
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 truncate max-w-[260px]">
                  {adminProfile.designation}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenChatWithAdmin}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-800 flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-3 h-3 text-[#1E3A8A]" aria-hidden="true" />
              মেসেজ দিন
            </button>
          </div>

          {/* Right: Latest Global Notice Preview + Full Modal Trigger */}
          <div className="flex items-center justify-between md:justify-end gap-3 min-w-0 flex-1 border-t md:border-t-0 pt-2 md:pt-0 border-slate-100">
            {latestNotice ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                    latestNotice.priority === 'important'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-blue-50 text-[#1E3A8A] border border-blue-200'
                  }`}
                >
                  <Megaphone className="w-3 h-3" aria-hidden="true" />
                  {latestNotice.priority === 'important' ? 'জরুরি নোটিশ' : 'নোটিশ'}
                </span>
                <button
                  type="button"
                  onClick={() => openNoticeBoard(latestNotice.id)}
                  className="text-left min-w-0 group flex items-center gap-2 hover:text-[#1E3A8A]"
                >
                  <span className="text-xs font-bold text-slate-800 group-hover:text-[#1E3A8A] truncate max-w-[220px] sm:max-w-[340px]">
                    {latestNotice.title}
                  </span>
                  <span className="hidden lg:inline text-xs text-slate-500 truncate max-w-[260px]">
                    — {latestNotice.body}
                  </span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>অ্যাডমিনের পক্ষ থেকে বর্তমানে কোনো নতুন নোটিশ নেই</span>
              </div>
            )}

            {notices.length > 0 && (
              <button
                type="button"
                onClick={() => openNoticeBoard(latestNotice?.id)}
                className="px-3 py-1.5 rounded-lg bg-[#0B162C] hover:bg-[#162849] text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                বিস্তারিত ({notices.length})
                <ChevronRight className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Notice Board Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-notice-modal-title"
          className="no-print fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-6 py-4 bg-[#0B162C] text-white flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-2.5">
                <Megaphone className="w-5 h-5 text-[#E8C87A]" aria-hidden="true" />
                <div>
                  <h2 id="user-notice-modal-title" className="text-base font-bold">
                    অ্যাডমিন নোটিশ বোর্ড
                  </h2>
                  <p className="text-[11px] text-slate-300">
                    মোট {notices.length}টি প্রকাশিত নোটিশ · {adminProfile.displayName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="নোটিশ বোর্ড বন্ধ করুন"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50">
              {notices.map((notice) => {
                const isSelected = selectedNotice?.id === notice.id;
                const safeLink =
                  notice.attachmentUrl && validateSafeExternalLink(notice.attachmentUrl)
                    ? notice.attachmentUrl
                    : '';

                return (
                  <article
                    key={notice.id}
                    className={`rounded-xl border bg-white p-5 space-y-3 transition-colors ${
                      isSelected ? 'border-[#1E3A8A] ring-1 ring-[#1E3A8A]/20' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              notice.priority === 'important'
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-blue-50 text-[#1E3A8A] border border-blue-200'
                            }`}
                          >
                            {notice.priority === 'important' ? 'জরুরি নোটিশ' : 'সাধারণ নোটিশ'}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {formatNoticeDate(notice.createdAt)}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#0B162C]">{notice.title}</h3>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {notice.body}
                    </p>

                    {notice.imageUrl && (
                      <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                        <img
                          src={notice.imageUrl}
                          alt={notice.title}
                          referrerPolicy="no-referrer"
                          className="w-full max-h-72 object-contain mx-auto"
                        />
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        {adminProfile.photoUrl && !avatarFailed && (
                          <img
                            src={adminProfile.photoUrl}
                            alt={adminProfile.displayName}
                            referrerPolicy="no-referrer"
                            className="w-5 h-5 rounded-full object-cover object-top border border-slate-200"
                          />
                        )}
                        <span className="font-semibold text-slate-700">
                          {adminProfile.displayName}
                        </span>
                        <span>· {adminProfile.designation}</span>
                      </div>

                      {safeLink && (
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:underline"
                        >
                          সংযুক্ত লিংক দেখুন
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
