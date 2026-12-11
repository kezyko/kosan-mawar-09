import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ChevronLeft, ChevronRight, Mic, Plus, Search, SquarePen, Users } from 'lucide-react';
import type { ChatMsg, ChatThread, GameView } from '../../types/story';
import { resolveAvatar } from '../../engine/assets';
import { audio } from '../../engine/audio';
import { calcReadDelayMs, calcTypingDurationMs } from '../../engine/typing';

interface MessagesAppProps {
  view: GameView;
  initialThreadId?: string | null;
  onReadThread: (threadId: string) => void;
  onChoose: (choiceId: string) => void;
  onHome: () => void;
}

function ContactAvatar({
  speakerKey,
  name,
  color,
  size = 'md',
}: {
  speakerKey: string;
  name: string;
  color: string;
  size?: 'sm' | 'md';
}) {
  const [err, setErr] = useState(false);
  const src = resolveAvatar(speakerKey);
  const dim = size === 'sm' ? 'h-8 w-8 text-[11px]' : 'h-11 w-11 text-sm';

  if (speakerKey === 'group') {
    return (
      <div
        className={`${dim} rounded-full bg-gradient-to-br from-[#3a3a3c] to-[#1c1c1e] border border-white/15 flex items-center justify-center text-zinc-200 shrink-0`}
      >
        <Users className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
      </div>
    );
  }

  if (src && !err) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setErr(true)}
        className={`${dim} rounded-full object-cover border border-white/10 shrink-0`}
      />
    );
  }
  const initials = name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <div
      className={`${dim} rounded-full flex items-center justify-center font-semibold text-white shrink-0`}
      style={{ backgroundColor: color || '#d97706' }}
    >
      {initials || name.slice(0, 2).toUpperCase()}
    </div>
  );
}

export function MessagesApp({
  view,
  initialThreadId,
  onReadThread,
  onChoose,
  onHome,
}: MessagesAppProps) {
  const [activeId, setActiveId] = useState<string | null>(initialThreadId || null);
  const [editMode, setEditMode] = useState(false);
  const [visibleCountMap, setVisibleCountMap] = useState<Record<string, number>>({});
  const [isTyping, setIsTyping] = useState(false);
  const [typingSender, setTypingSender] = useState<string | null>(null);
  const [pendingOptimistic, setPendingOptimistic] = useState<ChatMsg | null>(null);
  const timersRef = useRef<number[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    if (initialThreadId) setActiveId(initialThreadId);
  }, [initialThreadId]);

  useEffect(() => () => clearTimers(), []);

  const activeThread: ChatThread | null =
    view.threads.find((t) => t.id === activeId) || null;

  // Initialize visible message count when switching to a thread
  useEffect(() => {
    if (!activeThread) return;
    onReadThread(activeThread.id);
    setVisibleCountMap((prev) => {
      if (prev[activeThread.id] === undefined) {
        return { ...prev, [activeThread.id]: activeThread.messages.length };
      }
      return prev;
    });
  }, [activeThread?.id]);

  // Progressively reveal new incoming messages with realistic proportional typing indicator!
  useEffect(() => {
    if (!activeThread) return;
    const shown = visibleCountMap[activeThread.id] ?? activeThread.messages.length;
    if (shown >= activeThread.messages.length) {
      setIsTyping(false);
      setTypingSender(null);
      setPendingOptimistic(null);
      return;
    }

    const nextMsg = activeThread.messages[shown];
    const prevMsg = shown > 0 ? activeThread.messages[shown - 1] : undefined;

    // Player & system messages show immediately without remote typing indicator
    if (nextMsg.sender === 'player' || nextMsg.sender === 'system') {
      setPendingOptimistic(null);
      setVisibleCountMap((prev) => ({ ...prev, [activeThread.id]: shown + 1 }));
      return;
    }

    clearTimers();
    const readDelay = calcReadDelayMs(prevMsg?.text);
    const typeDuration = calcTypingDurationMs(nextMsg.text);
    const senderName = view.characters[nextMsg.sender]?.name || activeThread.title;

    const t1 = window.setTimeout(() => {
      setIsTyping(true);
      setTypingSender(senderName);
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, readDelay);

    const t2 = window.setTimeout(() => {
      setIsTyping(false);
      setTypingSender(null);
      setVisibleCountMap((prev) => ({ ...prev, [activeThread.id]: shown + 1 }));
      audio.playStorySfx(nextMsg.glitch ? 'sfx_glitch_vibrate' : 'sfx_chat_notif');
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, readDelay + typeDuration);

    timersRef.current.push(t1, t2);
    return () => clearTimers();
  }, [activeThread?.id, activeThread?.messages.length, visibleCountMap]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleCountMap, isTyping, pendingOptimistic]);

  const handleSelectReply = (choiceId: string, label: string) => {
    if (!activeThread) return;
    audio.playTap();
    // Freeze current visible count BEFORE Rust appends player + reply messages
    const currentLen = activeThread.messages.length;
    setVisibleCountMap((prev) => ({ ...prev, [activeThread.id]: currentLen }));
    setPendingOptimistic({
      id: `opt-${Date.now()}`,
      threadId: activeThread.id,
      sender: 'player',
      text: label,
      time: view.state.time,
      glitch: false,
    });
    onChoose(choiceId);
  };

  if (!activeThread) {
    return (
      <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app">
        <div className="px-4 pt-2 pb-2 space-y-2.5">
          {/* Authentic iOS Header: Only Edit on left, Compose icon on right; Done ONLY in edit mode */}
          <div className="flex items-center justify-between h-7">
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                setEditMode((v) => !v);
              }}
              className="text-[15px] text-[#0a84ff] font-normal"
            >
              {editMode ? 'Done' : 'Edit'}
            </button>
            {!editMode && (
              <span className="text-[#0a84ff] opacity-85" aria-hidden="true">
                <SquarePen className="w-[18px] h-[18px]" />
              </span>
            )}
          </div>
          <h1 className="text-[30px] font-bold tracking-tight leading-none">Messages</h1>
          <div className="flex items-center gap-2 rounded-[10px] bg-[#1c1c1e] px-3 py-1.5 text-[#8e8e93] text-[14px]">
            <Search className="w-4 h-4" />
            <span>Search</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar divide-y divide-white/8">
          {view.threads.map((t) => {
            const last = t.messages[t.messages.length - 1];
            const char = view.characters[t.avatarKey];
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  audio.playTap();
                  setActiveId(t.id);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors text-left"
              >
                <div className="relative flex items-center">
                  {t.unread && (
                    <span className="absolute -left-2.5 h-2.5 w-2.5 rounded-full bg-[#0a84ff]" />
                  )}
                  <ContactAvatar
                    speakerKey={t.avatarKey}
                    name={t.title}
                    color={char?.color || '#3f3f46'}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-[14px] truncate ${
                        t.unread ? 'font-bold text-white' : 'font-semibold text-zinc-100'
                      }`}
                    >
                      {t.title}
                    </p>
                    <div className="flex items-center gap-1 shrink-0 text-zinc-500">
                      <span className="text-[11px] tabular-nums">{last?.time}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <p className="text-[12.5px] text-zinc-400 line-clamp-2 leading-snug mt-0.5">
                    {last?.text}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="py-2 flex justify-center">
          <button
            type="button"
            onClick={onHome}
            className="w-32 h-[4.5px] rounded-full bg-white/45"
            aria-label="Home"
          />
        </div>
      </div>
    );
  }

  const headerChar = view.characters[activeThread.avatarKey];
  const shownCount = visibleCountMap[activeThread.id] ?? activeThread.messages.length;
  const visibleMessages = activeThread.messages.slice(0, shownCount);
  const allRevealed = shownCount >= activeThread.messages.length && !isTyping;

  return (
    <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app">
      {/* Authentic iOS Chat Header with live "sedang mengetik..." subtitle */}
      <header className="shrink-0 bg-[#1c1c1e]/90 backdrop-blur-xl border-b border-white/10 px-2.5 py-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            audio.playTap();
            clearTimers();
            setIsTyping(false);
            setActiveId(null);
          }}
          className="inline-flex items-center text-[#0a84ff] text-sm font-medium min-w-[64px]"
        >
          <ChevronLeft className="w-5 h-5 -ml-1" />
          <span>Back</span>
        </button>

        <div className="flex flex-col items-center">
          <ContactAvatar
            speakerKey={activeThread.avatarKey}
            name={activeThread.title}
            color={headerChar?.color || '#3f3f46'}
            size="sm"
          />
          <span className="text-[11px] font-semibold text-white mt-0.5 max-w-[180px] truncate">
            {activeThread.title}
          </span>
          {isTyping && (
            <span className="text-[9.5px] text-[#0a84ff] font-medium animate-pulse">
              {typingSender ? `${typingSender.split(' ')[0]} sedang mengetik...` : 'sedang mengetik...'}
            </span>
          )}
        </div>

        <span className="min-w-[64px]" />
      </header>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-3.5 py-3 space-y-2.5">
        <p className="text-center text-[10px] text-zinc-500 pb-1">
          iMessage · Today {activeThread.messages[0]?.time}
        </p>

        {visibleMessages.map((m, idx) => {
          if (!m.text || !m.text.trim()) return null;
          if (m.sender === 'system') {
            return (
              <p key={m.id} className="text-center text-[11px] text-zinc-500 py-1">
                {m.text}
              </p>
            );
          }
          const isMe = m.sender === 'player';
          const senderChar = view.characters[m.sender];
          const isLastOfGroup =
            idx === visibleMessages.length - 1 ||
            visibleMessages[idx + 1]?.sender !== m.sender;

          // Cleanly extract group sender prefix (e.g. "RIKO (08): ..." -> header "Riko (08)")
          let displayText = m.text;
          let groupSenderLabel = senderChar?.name || m.sender;
          if (!isMe && activeThread.id === 'group') {
            const match = displayText.match(/^(?:\[Grup Kosan Mawar\]\s*)?([A-Z\s]+(?:\(\d+\))?):\s*(.+)$/s);
            if (match) {
              groupSenderLabel = match[1].trim();
              displayText = match[2].trim();
            }
          }

          return (
            <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
              {!isMe && activeThread.id === 'group' && (
                <span className="text-[10px] text-zinc-400 mb-0.5 ml-2.5">
                  {groupSenderLabel}
                </span>
              )}
              <div className="relative max-w-[80%]">
                <div
                  className={`rounded-[20px] px-3.5 py-2 text-[13.5px] leading-snug ${
                    isMe
                      ? 'bg-[#0a84ff] text-white'
                      : m.glitch
                        ? 'bg-[#2a0f16] border border-rose-500/40 text-rose-100 animate-horror-flicker'
                        : 'bg-[#262629] text-zinc-100'
                  }`}
                >
                  {displayText}
                </div>
                {isLastOfGroup && !m.glitch && (
                  <svg
                    viewBox="0 0 12 16"
                    className={`absolute bottom-0 w-3 h-4 ${
                      isMe ? '-right-1.5 text-[#0a84ff]' : '-left-1.5 text-[#262629] -scale-x-100'
                    }`}
                    fill="currentColor"
                  >
                    <path d="M0 16 C5 16 10 12 12 0 C10 8 6 12 0 12 Z" />
                  </svg>
                )}
              </div>
              {isMe && isLastOfGroup && (
                <span className="text-[10px] text-zinc-500 mt-0.5 mr-1">
                  {isTyping ? `Read ${m.time}` : `Delivered`}
                </span>
              )}
            </div>
          );
        })}

        {/* Authentic iOS Typing Indicator Bubble with visible animated ••• dots */}
        {isTyping && (
          <div className="flex flex-col items-start animate-ios-sheet">
            <div className="relative rounded-[20px] bg-[#262629] px-4 py-3 flex items-center gap-1.5 shadow">
              <span className="h-2 w-2 rounded-full bg-[#e4e4e7] ios-dot-1" />
              <span className="h-2 w-2 rounded-full bg-[#e4e4e7] ios-dot-2" />
              <span className="h-2 w-2 rounded-full bg-[#e4e4e7] ios-dot-3" />
              <svg
                viewBox="0 0 12 16"
                className="absolute bottom-0 -left-1.5 w-3 h-4 text-[#262629] -scale-x-100"
                fill="currentColor"
              >
                <path d="M0 16 C5 16 10 12 12 0 C10 8 6 12 0 12 Z" />
              </svg>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Authentic iMessage Quick-Reply & Composer Bar — Strictly shown ONLY after all messages finish typing */}
      <div className="shrink-0 bg-[#0d0d10]/95 backdrop-blur-xl border-t border-white/10 px-3 pt-2.5 pb-1.5 space-y-2.5">
        {allRevealed && !isTyping && visibleMessages.length === activeThread.messages.length && activeThread.choices.length > 0 && (
          <div className="space-y-1.5 animate-ios-sheet">
            {activeThread.choices.map((c) => {
              const isSecret = c.label.includes('[SECRET]');
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectReply(c.id, c.label)}
                  className={`w-full flex items-center justify-between gap-2.5 text-left rounded-[20px] px-4 py-2.5 text-[13px] leading-snug transition-all active:scale-[0.98] ${
                    isSecret
                      ? 'bg-amber-500/20 border border-amber-400/50 text-amber-100'
                      : 'bg-[#1c1c1e] hover:bg-[#2c2c2e] border border-white/10 text-white'
                  }`}
                >
                  <span>{c.label}</span>
                  <span className="h-6 w-6 rounded-full bg-[#0a84ff] flex items-center justify-center shrink-0 text-white shadow">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Authentic Apple iMessage Composer Pill */}
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 rounded-full bg-[#262629] flex items-center justify-center text-zinc-400 shrink-0">
            <Plus className="w-4 h-4" />
          </span>
          <div className="flex-1 flex items-center justify-between rounded-full border border-white/15 bg-black/60 px-3.5 py-1.5 text-[13px] text-zinc-500">
            <span>{isTyping ? 'Sedang mengetik...' : 'iMessage'}</span>
            <Mic className="w-4 h-4 text-zinc-500" />
          </div>
        </div>

        <div className="flex justify-center pt-0.5">
          <button
            type="button"
            onClick={onHome}
            className="w-32 h-[4.5px] rounded-full bg-white/45"
            aria-label="Home"
          />
        </div>
      </div>
    </div>
  );
}
