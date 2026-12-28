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
    <div className="cyber-glass-strong cyber-hairline-top rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-200px)] min-h-[540px]">
      {/* Left Contacts List: Active Chats + All Registered Users */}
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#8cffd4]/14 flex flex-col overflow-hidden bg-[#040d13]/70">
        <div className="p-3.5 bg-[#040d13]/90 border-b border-[#8cffd4]/14 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#f2fbff]">
              সকল ইউজার ও মেসেজ ({allContacts.length})
            </h2>
          </div>
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[#2bf2b6]/75 absolute left-2.5 top-2.5"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="মেসেজ পাঠানোর জন্য ইউজার খুঁজুন"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="যেকোনো ইউজার খুঁজুন (নাম/দোকান/ইমেইল)..."
              className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#8cffd4]/10">
          {filteredContacts.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <MessageSquare className="w-7 h-7 text-[#2bf2b6]/40 mx-auto" />
              <div className="text-xs font-semibold text-[#d3e6ec]">
                কোনো ইউজার পাওয়া যায়নি
              </div>
              <p className="text-[11px] text-[#7d97a1]">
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
                      ? 'bg-[#2bf2b6]/12 ring-1 ring-inset ring-[#2bf2b6]/40'
                      : 'hover:bg-[#8cffd4]/6'
                  }`}
                >
                  <div className="w-9 h-9 rounded-full border border-[#8cffd4]/25 bg-[#020a0e] overflow-hidden flex items-center justify-center shrink-0">
                    {c.userPhotoUrl ? (
                      <img
                        src={c.userPhotoUrl}
                        alt={c.shopName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="text-xs font-bold text-[#2bf2b6]">
                        {(c.shopName || c.userName || 'U').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#f2fbff] truncate">
                        {c.shopName}
                      </span>
                      {t && t.unreadByAdmin > 0 ? (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[10px] font-bold font-mono-num shrink-0">
                          {t.unreadByAdmin}
                        </span>
                      ) : !t ? (
                        <span className="text-[10px] font-semibold text-[#8dff5e] shrink-0">
                          নতুন চ্যাট
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-[#7d97a1] truncate">{c.userName}</div>
                    <div className="text-[11px] text-[#9cb6c0] truncate mt-0.5">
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
      <div className="lg:col-span-8 flex flex-col overflow-hidden bg-[#02060a]/80">
        {!selectedContact ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-[#2bf2b6]/40" />
            <div className="text-sm font-bold text-[#d3e6ec]">ইউজার নির্বাচন করুন</div>
            <p className="text-xs text-[#7d97a1] max-w-sm">
              বাম পাশের তালিকা থেকে যেকোনো ইউজারকে নির্বাচন করলে সরাসরি তাকে মেসেজ পাঠাতে পারবেন।
            </p>
          </div>
        ) : (
          <>
            <div className="px-5 py-3.5 bg-[#040d13]/90 border-b border-[#8cffd4]/14 flex items-center justify-between gap-4 shrink-0">
              <div>
                <div className="text-sm font-bold text-[#f2fbff]">{selectedContact.shopName}</div>
                <div className="text-[11px] text-[#7d97a1]">
                  {selectedContact.userName}
                  {selectedContact.userEmail ? ` · ${selectedContact.userEmail}` : ''}
                </div>
              </div>
              <div className="text-[11px] font-semibold text-[#7d97a1]">
                প্রেরক: <span className="text-[#8dff5e]">{resolvedAdmin.displayName}</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-2">
                  <MessageSquare className="w-7 h-7 text-[#2bf2b6]/40" />
                  <div className="text-xs font-bold text-[#d3e6ec]">
                    {selectedContact.shopName}-কে প্রথম মেসেজ পাঠান
                  </div>
                  <p className="text-[11px] text-[#7d97a1] max-w-sm">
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
                            ? 'bg-gradient-to-br from-[#0e342d] to-[#0a2630] border border-[#2bf2b6]/35 text-[#f2fbff]'
                            : 'bg-[#07141a]/95 border border-[#8cffd4]/18 text-[#d3e6ec]'
                        }`}
                      >
                        <div
                          className={`flex items-center justify-between gap-3 text-[10px] font-semibold ${
                            isAdminMsg ? 'text-[#8dff5e]' : 'text-[#34e7ff]'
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
                className="px-5 py-2 bg-rose-500/12 border-t border-rose-400/35 text-rose-200 text-xs font-medium shrink-0"
              >
                {errorMsg}
              </div>
            )}

            <form
              onSubmit={handleSendDirect}
              className="p-4 bg-[#040d13]/90 border-t border-[#8cffd4]/14 flex items-end gap-3 shrink-0"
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
                  className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3.5 py-2 text-xs text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6] resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={sending || !replyText.trim()}
                className="cyber-cta px-4 py-2.5 rounded-xl disabled:opacity-50 text-xs font-bold flex items-center gap-1.5 shrink-0"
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
