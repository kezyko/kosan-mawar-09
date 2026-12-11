import type { PushNotif } from '../types/story';
import { GmailIcon, MessagesIcon, NotesIcon } from './IosIcons';

interface PushBannerProps {
  notif: PushNotif | null;
  onTap: (notif: PushNotif) => void;
  onDismiss: () => void;
}

export function PushBanner({ notif, onTap, onDismiss }: PushBannerProps) {
  if (!notif) return null;

  const icon =
    notif.app === 'gmail' ? (
      <GmailIcon />
    ) : notif.app === 'notes' ? (
      <NotesIcon />
    ) : (
      <MessagesIcon />
    );

  return (
    <div className="absolute top-11 inset-x-3 z-50 animate-ios-app">
      <div className="rounded-[22px] bg-[#1c1c1e]/92 backdrop-blur-2xl border border-white/15 p-3 shadow-[0_14px_40px_rgba(0,0,0,0.7)] flex items-start gap-3">
        <button
          type="button"
          onClick={() => onTap(notif)}
          className="flex items-start gap-3 flex-1 min-w-0 text-left"
        >
          <div className="h-9 w-9 shrink-0 mt-0.5">{icon}</div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-white truncate">{notif.title}</p>
              <span className="text-[10px] text-zinc-400 shrink-0">{notif.time}</span>
            </div>
            <p className="text-xs text-zinc-300 line-clamp-2 mt-0.5 leading-snug">{notif.body}</p>
          </div>
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="text-zinc-500 hover:text-zinc-200 text-xs px-1"
          aria-label="Tutup"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
