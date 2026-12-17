import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdminChatMessage,
  AdminChatThread,
  AdminProfileConfig,
  UserAccountProfile,
} from '../types';
import {
  createDefaultAdminProfile,
  filterAdminChatContacts,
  mergeUsersAndChatThreads,
  validateChatMessageText,
} from '../utils/communityLogic';
import {
  markChatReadByAdmin,
  sendAdminDirectMessage,
  subscribeAdminChatThreads,
  subscribeAdminThreadMessages,
} from '../utils/communityService';
import { mapFirebaseAuthError } from '../utils/userDirectoryService';
import { MessageSquare, Search, Send, ShieldCheck } from 'lucide-react';

interface AdminChatInboxProps {
  adminUid: string;
  users: UserAccountProfile[];
  adminProfile?: AdminProfileConfig;
  initialSelectedUserId?: string;
}

function formatTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
}

export const AdminChatInbox: React.FC<AdminChatInboxProps> = ({
  adminUid,
  users,
  adminProfile,
  initialSelectedUserId,
}) => {
  const resolvedAdmin = adminProfile || createDefaultAdminProfile();
  const [threads, setThreads] = useState<AdminChatThread[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>(initialSelectedUserId || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [messages, setMessages] = useState<AdminChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialSelectedUserId) {
      setSelectedUserId(initialSelectedUserId);
    }
  }, [initialSelectedUserId]);

  useEffect(() => {
    const unsub = subscribeAdminChatThreads(
      (list) => {
        setThreads(list);
      },
      (err) => {
        setErrorMsg(mapFirebaseAuthError(err).message);
      }
    );
    return unsub;
  }, []);

  const allContacts = useMemo(
    () => mergeUsersAndChatThreads(users, threads),
    [users, threads]
  );

  const filteredContacts = useMemo(
    () => filterAdminChatContacts(allContacts, searchQuery),
    [allContacts, searchQuery]
  );

  useEffect(() => {
    setSelectedUserId((prev) => {
      if (prev && allContacts.some((c) => c.userId === prev)) return prev;
      return allContacts[0]?.userId || '';
    });
  }, [allContacts]);

  const selectedContact =
    allContacts.find((c) => c.userId === selectedUserId) || null;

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
    if (selectedContact?.thread && selectedContact.thread.unreadByAdmin > 0) {
      markChatReadByAdmin(selectedContact.userId);
    }
  }, [selectedContact?.userId, selectedContact?.thread?.unreadByAdmin]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSendDirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContact) return;
    const validationErr = validateChatMessageText(replyText);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }
    setErrorMsg('');
    setSending(true);
    try {
      await sendAdminDirectMessage(
        {
          uid: selectedContact.userId,
          fullName: selectedContact.userName,
          shopName: selectedContact.shopName,
          email: selectedContact.userEmail,
          photoUrl: selectedContact.userPhotoUrl,
        },
        selectedContact.thread,
        adminUid || 'admin',
        replyText,
        resolvedAdmin.displayName
      );
      setReplyText('');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-200px)] min-h-[540px]">
      {/* Left Contacts List: Active Chats + All Registered Users */}
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col overflow-hidden">
        <div className="p-3.5 bg-slate-50 border-b border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#0B162C]">
              সকল ইউজার ও মেসেজ ({allContacts.length})
            </h2>
          </div>
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="মেসেজ পাঠানোর জন্য ইউজার খুঁজুন"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="যেকোনো ইউজার খুঁজুন (নাম/দোকান/ইমেইল)..."
              className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filteredContacts.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <MessageSquare className="w-7 h-7 text-slate-300 mx-auto" />
              <div className="text-xs font-semibold text-slate-600">
                কোনো ইউজার পাওয়া যায়নি
              </div>
              <p className="text-[11px] text-slate-400">
                নিবন্ধিত ইউজার থাকলে এখান থেকে যেকোনো ইউজারকে সরাসরি মেসেজ পাঠাতে পারবেন।
              </p>
            </div>
          ) : (
            filteredContacts.map((c) => {
              const active = c.userId === selectedUserId;
              const t = c.thread;
              return (
                <button
                  key={c.userId}
                  type="button"
                  onClick={() => setSelectedUserId(c.userId)}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                    active
                      ? 'bg-blue-50/75 ring-1 ring-inset ring-[#1E3A8A]/25'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="w-9 h-9 rounded-full border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                    {c.userPhotoUrl ? (
                      <img
                        src={c.userPhotoUrl}
                        alt={c.shopName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="text-xs font-bold text-slate-600">
                        {(c.shopName || c.userName || 'U').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0B162C] truncate">
                        {c.shopName}
                      </span>
                      {t && t.unreadByAdmin > 0 ? (
                        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold font-mono-num shrink-0">
                          {t.unreadByAdmin}
                        </span>
                      ) : !t ? (
                        <span className="text-[10px] font-semibold text-[#1E3A8A] shrink-0">
                          নতুন চ্যাট
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{c.userName}</div>
                    <div className="text-[11px] text-slate-600 truncate mt-0.5">
                      {t
                        ? `${t.lastSenderRole === 'admin' ? 'আপনি: ' : ''}${t.lastMessage}`
                        : c.userEmail || 'সরাসরি মেসেজ পাঠান'}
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
        {!selectedContact ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-slate-300" />
            <div className="text-sm font-bold text-slate-700">ইউজার নির্বাচন করুন</div>
            <p className="text-xs text-slate-500 max-w-sm">
              বাম পাশের তালিকা থেকে যেকোনো ইউজারকে নির্বাচন করলে সরাসরি তাকে মেসেজ পাঠাতে পারবেন।
            </p>
          </div>
        ) : (
          <>
            <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
              <div>
                <div className="text-sm font-bold text-[#0B162C]">{selectedContact.shopName}</div>
                <div className="text-[11px] text-slate-500">
                  {selectedContact.userName}
                  {selectedContact.userEmail ? ` · ${selectedContact.userEmail}` : ''}
                </div>
              </div>
              <div className="text-[11px] font-semibold text-slate-500">
                প্রেরক: <span className="text-[#0B162C]">{resolvedAdmin.displayName}</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-2">
                  <MessageSquare className="w-7 h-7 text-slate-300" />
                  <div className="text-xs font-bold text-slate-700">
                    {selectedContact.shopName}-কে প্রথম মেসেজ পাঠান
                  </div>
                  <p className="text-[11px] text-slate-500 max-w-sm">
                    নিচে মেসেজ লিখে পাঠালেই ইউজারের Chat With Admin ইনবক্সে সাথে সাথে পৌঁছে যাবে।
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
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
                          <span>
                            {isAdminMsg ? `${resolvedAdmin.displayName} (অ্যাডমিন)` : selectedContact.shopName}
                          </span>
                          <span className="font-mono-num opacity-80">{formatTime(msg.createdAt)}</span>
                        </div>
                        <p className="whitespace-pre-wrap leading-relaxed break-words">{msg.text}</p>
                      </div>
                    </div>
                  );
                })
              )}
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
              onSubmit={handleSendDirect}
              className="p-4 bg-white border-t border-slate-200 flex items-end gap-3 shrink-0"
            >
              <div className="flex-1">
                <label htmlFor="admin-reply-input" className="sr-only">
                  ইউজারের জন্য মেসেজ লিখুন
                </label>
                <textarea
                  id="admin-reply-input"
                  rows={2}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendDirect(e);
                    }
                  }}
                  placeholder={`${selectedContact.shopName}-কে মেসেজ লিখুন...`}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2 text-xs focus:outline-none focus:bg-white focus:border-[#1E3A8A] resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={sending || !replyText.trim()}
                className="px-4 py-2.5 rounded-lg bg-[#0B162C] hover:bg-[#162849] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                {sending ? 'পাঠাচ্ছে...' : selectedContact.thread ? 'রিপ্লাই দিন' : 'মেসেজ পাঠান'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
