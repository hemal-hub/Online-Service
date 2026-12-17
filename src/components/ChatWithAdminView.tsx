import React, { useEffect, useRef, useState } from 'react';
import {
  AdminChatMessage,
  AdminChatThread,
  AdminProfileConfig,
  UserAccountProfile,
} from '../types';
import { createDefaultAdminProfile, validateChatMessageText } from '../utils/communityLogic';
import {
  markChatReadByUser,
  sendUserChatMessage,
  subscribeUserChatMessages,
  subscribeUserChatThread,
} from '../utils/communityService';
import { mapFirebaseAuthError } from '../utils/userDirectoryService';
import { MessageSquare, Send, ShieldCheck } from 'lucide-react';

interface ChatWithAdminViewProps {
  currentUser: UserAccountProfile;
  adminProfile?: AdminProfileConfig;
}

function formatMessageTime(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
}

export const ChatWithAdminView: React.FC<ChatWithAdminViewProps> = ({
  currentUser,
  adminProfile,
}) => {
  const resolvedAdmin = adminProfile || createDefaultAdminProfile();
  const [thread, setThread] = useState<AdminChatThread | null>(null);
  const [messages, setMessages] = useState<AdminChatMessage[]>([]);
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [resolvedAdmin.photoUrl]);

  useEffect(() => {
    const unsubThread = subscribeUserChatThread(
      currentUser.uid,
      (nextThread) => {
        setThread(nextThread);
        if (nextThread && nextThread.unreadByUser > 0) {
          markChatReadByUser(currentUser.uid);
        }
      },
      (err) => {
        setErrorMsg(mapFirebaseAuthError(err).message);
      }
    );

    const unsubMsgs = subscribeUserChatMessages(
      currentUser.uid,
      (nextMsgs) => {
        setMessages(nextMsgs);
      },
      (err) => {
        setErrorMsg(mapFirebaseAuthError(err).message);
      }
    );

    return () => {
      unsubThread();
      unsubMsgs();
    };
  }, [currentUser.uid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateChatMessageText(draftText);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }
    setErrorMsg('');
    setSending(true);
    try {
      await sendUserChatMessage(currentUser, draftText, thread);
      setDraftText('');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col h-[calc(100vh-195px)] min-h-[500px]">
        {/* Chat Header */}
        <div className="px-6 py-4 bg-[#0B162C] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {resolvedAdmin.photoUrl && !avatarFailed ? (
              <img
                src={resolvedAdmin.photoUrl}
                alt={resolvedAdmin.displayName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-11 h-11 rounded-full object-cover object-top border border-white/25 shrink-0 bg-slate-800"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-[#1E3A8A] border border-white/20 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[#E8C87A]" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base font-bold tracking-tight truncate">
                  {resolvedAdmin.displayName}
                </h1>
                <span className="text-[11px] font-semibold text-[#E8C87A]">অ্যাডমিন</span>
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                {resolvedAdmin.designation} · যেকোনো সহায়তার জন্য সরাসরি মেসেজ করুন
              </p>
            </div>
          </div>

          <div className="hidden sm:block text-right text-[11px] text-slate-300 shrink-0">
            <div className="font-semibold text-white">{currentUser.shopName}</div>
            <div>{currentUser.fullName}</div>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F8FAFC]">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-[#1E3A8A]" />
              </div>
              <div className="text-sm font-bold text-slate-800">
                অ্যাডমিনের সাথে সরাসরি কথা বলুন
              </div>
              <p className="text-xs text-slate-500 max-w-md leading-relaxed">
                ভাউচার, সিভি, প্রাতিষ্ঠানিক ফরম, অ্যাকাউন্ট বা অন্য যেকোনো বিষয়ে নিচে মেসেজ লিখুন।
                অ্যাডমিন প্যানেল থেকে সাথে সাথেই উত্তর পাবেন।
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.senderRole === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[78%] rounded-xl px-4 py-2.5 text-xs space-y-1 shadow-xs ${
                      isUser
                        ? 'bg-[#1E3A8A] text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    <div
                      className={`flex items-center justify-between gap-3 text-[10px] font-semibold ${
                        isUser ? 'text-blue-200' : 'text-[#1E3A8A]'
                      }`}
                    >
                      <span>{isUser ? 'আপনি' : resolvedAdmin.displayName}</span>
                      <span className="font-mono-num opacity-80">
                        {formatMessageTime(msg.createdAt)}
                      </span>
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
            className="px-5 py-2.5 bg-rose-50 border-t border-rose-200 text-rose-800 text-xs font-medium shrink-0"
          >
            {errorMsg}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="p-4 bg-white border-t border-slate-200 flex items-end gap-3 shrink-0"
        >
          <div className="flex-1">
            <label htmlFor="user-admin-chat-input" className="sr-only">
              অ্যাডমিনের জন্য মেসেজ লিখুন
            </label>
            <textarea
              id="user-admin-chat-input"
              rows={2}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              placeholder="অ্যাডমিনের জন্য আপনার বার্তা লিখুন... (Enter চাপলে পাঠাবে)"
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2.5 text-xs focus:outline-none focus:bg-white focus:border-[#1E3A8A] resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={sending || !draftText.trim()}
            className="px-4 py-2.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            {sending ? 'পাঠাচ্ছে...' : 'পাঠান'}
          </button>
        </form>
      </div>
    </div>
  );
};
