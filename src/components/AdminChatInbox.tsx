import React, { useEffect, useRef, useState } from 'react';
import { AdminChatMessage, AdminChatThread } from '../types';
import { validateChatMessageText } from '../utils/communityLogic';
import {
  markChatReadByAdmin,
  sendAdminChatReply,
  subscribeAdminChatThreads,
  subscribeAdminThreadMessages,
} from '../utils/communityService';
import { mapFirebaseAuthError } from '../utils/userDirectoryService';
import { MessageSquare, Send, ShieldCheck } from 'lucide-react';

interface AdminChatInboxProps {
  adminUid: string;
}

function formatTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
}

export const AdminChatInbox: React.FC<AdminChatInboxProps> = ({ adminUid }) => {
  const [threads, setThreads] = useState<AdminChatThread[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [messages, setMessages] = useState<AdminChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unsub = subscribeAdminChatThreads(
      (list) => {
        setThreads(list);
        setSelectedUserId((prev) => {
          if (prev && list.some((t) => t.userId === prev)) return prev;
          return list[0]?.userId || '';
        });
      },
      (err) => {
        setErrorMsg(mapFirebaseAuthError(err).message);
      }
    );
    return unsub;
  }, []);

  const selectedThread = threads.find((t) => t.userId === selectedUserId) || null;

  useEffect(() => {
    if (!selectedUserId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeAdminThreadMessages(
      selectedUserId,
      (list) => {
        setMessages(list);
      },
      (err) => {
        setErrorMsg(mapFirebaseAuthError(err).message);
      }
    );
    return unsub;
  }, [selectedUserId]);

  useEffect(() => {
    if (selectedThread && selectedThread.unreadByAdmin > 0) {
      markChatReadByAdmin(selectedThread.userId);
    }
  }, [selectedThread?.userId, selectedThread?.unreadByAdmin]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread) return;
    const validationErr = validateChatMessageText(replyText);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }
    setErrorMsg('');
    setSending(true);
    try {
      await sendAdminChatReply(selectedThread, adminUid || 'admin', replyText);
      setReplyText('');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-200px)] min-h-[540px]">
      {/* Left Threads List */}
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-xs font-bold text-[#0B162C]">
            ইউজার মেসেজ ইনবক্স ({threads.length})
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {threads.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <MessageSquare className="w-7 h-7 text-slate-300 mx-auto" />
              <div className="text-xs font-semibold text-slate-600">
                এখনো কোনো ইউজার মেসেজ পাঠায়নি
              </div>
              <p className="text-[11px] text-slate-400">
                ইউজার প্যানেলের Chat With Admin থেকে কোনো ইউজার মেসেজ পাঠালে এখানে দেখাবে।
              </p>
            </div>
          ) : (
            threads.map((t) => {
              const active = t.userId === selectedUserId;
              return (
                <button
                  key={t.userId}
                  type="button"
                  onClick={() => setSelectedUserId(t.userId)}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                    active ? 'bg-blue-50/70 border-l-4 border-[#1E3A8A]' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="w-9 h-9 rounded-full border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                    {t.userPhotoUrl ? (
                      <img
                        src={t.userPhotoUrl}
                        alt={t.shopName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs font-bold text-slate-600">
                        {(t.shopName || t.userName || 'U').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0B162C] truncate">
                        {t.shopName}
                      </span>
                      {t.unreadByAdmin > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold font-mono-num shrink-0">
                          {t.unreadByAdmin}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{t.userName}</div>
                    <div className="text-[11px] text-slate-600 truncate mt-0.5">
                      {t.lastSenderRole === 'admin' ? 'আপনি: ' : ''}
                      {t.lastMessage}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Active Conversation */}
      <div className="lg:col-span-8 flex flex-col overflow-hidden bg-[#F8FAFC]">
        {!selectedThread ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-slate-300" />
            <div className="text-sm font-bold text-slate-700">কথোপকথন নির্বাচন করুন</div>
            <p className="text-xs text-slate-500 max-w-sm">
              বাম পাশের তালিকা থেকে যেকোনো ইউজারের নাম নির্বাচন করলে তার মেসেজ দেখতে ও রিপ্লাই করতে পারবেন।
            </p>
          </div>
        ) : (
          <>
            <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
              <div>
                <div className="text-sm font-bold text-[#0B162C]">{selectedThread.shopName}</div>
                <div className="text-[11px] text-slate-500">
                  {selectedThread.userName} · {selectedThread.userEmail}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.map((msg) => {
                const isAdminMsg = msg.senderRole === 'admin';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isAdminMsg ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-xl px-4 py-2.5 text-xs space-y-1 shadow-xs ${
                        isAdminMsg
                          ? 'bg-[#0B162C] text-white'
                          : 'bg-white border border-slate-200 text-slate-800'
                      }`}
                    >
                      <div
                        className={`flex items-center justify-between gap-3 text-[10px] font-semibold ${
                          isAdminMsg ? 'text-[#E8C87A]' : 'text-[#1E3A8A]'
                        }`}
                      >
                        <span>{isAdminMsg ? 'আপনি (অ্যাডমিন)' : selectedThread.shopName}</span>
                        <span className="font-mono-num opacity-80">{formatTime(msg.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed break-words">{msg.text}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="px-5 py-2 bg-rose-50 border-t border-rose-200 text-rose-800 text-xs font-medium shrink-0"
              >
                {errorMsg}
              </div>
            )}

            <form
              onSubmit={handleSendReply}
              className="p-4 bg-white border-t border-slate-200 flex items-end gap-3 shrink-0"
            >
              <div className="flex-1">
                <label htmlFor="admin-reply-input" className="sr-only">
                  ইউজারের জন্য রিপ্লাই লিখুন
                </label>
                <textarea
                  id="admin-reply-input"
                  rows={2}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendReply(e);
                    }
                  }}
                  placeholder={`${selectedThread.shopName}-কে আপনার উত্তর লিখুন...`}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2 text-xs focus:outline-none focus:bg-white focus:border-[#1E3A8A] resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={sending || !replyText.trim()}
                className="px-4 py-2.5 rounded-lg bg-[#0B162C] hover:bg-[#162849] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                {sending ? 'পাঠাচ্ছে...' : 'রিপ্লাই দিন'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
