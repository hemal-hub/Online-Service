import React, { useEffect, useMemo, useState } from 'react';
import { PromptItem } from '../types';
import { extractPromptSubjects, filterPrompts } from '../utils/communityLogic';
import { listPublishedPrompts } from '../utils/communityService';
import { mapFirebaseAuthError } from '../utils/userDirectoryService';
import { Check, Copy, RefreshCw, Search, Sparkles } from 'lucide-react';

export const PromptsView: React.FC = () => {
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadPrompts = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const items = await listPublishedPrompts();
      setPrompts(items);
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrompts();
  }, []);

  const subjects = useMemo(() => extractPromptSubjects(prompts), [prompts]);
  const filtered = useMemo(
    () => filterPrompts(prompts, searchQuery, selectedSubject),
    [prompts, searchQuery, selectedSubject]
  );

  const handleCopyPrompt = async (prompt: PromptItem) => {
    try {
      await navigator.clipboard.writeText(prompt.promptText);
      setCopiedId(prompt.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === prompt.id ? null : prev));
      }, 2000);
    } catch {
      // Fallback copy via temporary textarea
      const ta = document.createElement('textarea');
      ta.value = prompt.promptText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopiedId(prompt.id);
        window.setTimeout(() => {
          setCopiedId((prev) => (prev === prompt.id ? null : prev));
        }, 2000);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-6 py-8 space-y-6">
      {/* Header Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A]">
            <Sparkles className="w-4 h-4" />
            <span>রেডিমেড প্রম্পট কালেকশন</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B162C] tracking-tight">
            Prompts লাইব্রেরি
          </h1>
          <p className="text-xs text-slate-600">
            অ্যাডমিনের আপলোডকৃত বিষয়ভিত্তিক প্রম্পট এক ক্লিকে কপি করে ব্যবহার করুন।
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
            মোট প্রম্পট: <span className="font-mono-num text-[#1E3A8A]">{prompts.length}</span> টি
          </div>
          <button
            type="button"
            onClick={loadPrompts}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>
      </div>

      {/* Filter & Subject Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-2.5"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="প্রম্পট খুঁজুন"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="প্রম্পটের বিষয়, শিরোনাম বা মূল লেখা খুঁজুন..."
              className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="sm:w-64">
            <select
              aria-label="প্রম্পটের বিষয় অনুযায়ী ফিল্টার"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1E3A8A]"
            >
              <option value="all">সকল বিষয় ({prompts.length})</option>
              {subjects.map((subj) => (
                <option key={subj} value={subj}>
                  বিষয়: {subj}
                </option>
              ))}
            </select>
          </div>
        </div>

        {subjects.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSelectedSubject('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                selectedSubject === 'all'
                  ? 'bg-[#0B162C] text-white border-[#0B162C]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              সব বিষয়
            </button>
            {subjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  selectedSubject === subj
                    ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium"
        >
          {errorMsg}
        </div>
      )}

      {/* Prompts Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <Sparkles className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-800">
            {prompts.length === 0
              ? 'এখনো কোনো প্রম্পট আপলোড করা হয়নি'
              : 'খোঁজার সাথে মেলে এমন কোনো প্রম্পট পাওয়া যায়নি'}
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            অ্যাডমিন প্যানেল থেকে নতুন বিষয় ও প্রম্পট যুক্ত করলে সাথে সাথে এখানে দেখা যাবে।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const isCopied = copiedId === item.id;
            const isExpanded = expandedId === item.id;
            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between shadow-xs hover:border-slate-300 transition-colors"
              >
                <div>
                  {item.previewImageUrl && (
                    <div className="h-44 bg-slate-900 border-b border-slate-200 overflow-hidden">
                      <img
                        src={item.previewImageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-[#1E3A8A] text-[11px] font-bold">
                        বিষয়: {item.subject}
                      </span>
                    </div>

                    <h2 className="text-base font-bold text-[#0B162C] leading-snug">
                      {item.title}
                    </h2>

                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <p
                        className={`text-xs text-slate-700 whitespace-pre-wrap leading-relaxed font-mono-num ${
                          isExpanded ? '' : 'line-clamp-5'
                        }`}
                      >
                        {item.promptText}
                      </p>
                      {item.promptText.length > 220 && (
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          className="mt-2 text-[11px] font-semibold text-[#1E3A8A] hover:underline"
                        >
                          {isExpanded ? 'সংক্ষিপ্ত করুন' : 'পুরো প্রম্পট পড়ুন'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-500">ক্লিক করে কপি করুন</span>
                  <button
                    type="button"
                    onClick={() => handleCopyPrompt(item)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                      isCopied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#1E3A8A] hover:bg-[#172D6B] text-white'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        কপি হয়েছে
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        প্রম্পট কপি করুন
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
