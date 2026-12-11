/**
 * Authentic Apple iOS-style squircle app icons (56x56 / 52x52).
 */

export function NotesIcon() {
  return (
    <div className="w-full h-full rounded-[13px] overflow-hidden bg-[#f7f7f7] flex flex-col shadow-md">
      <div className="h-[28%] bg-gradient-to-b from-[#ffd426] to-[#f5b800] border-b border-black/10" />
      <div className="flex-1 px-2 py-1.5 flex flex-col justify-between">
        <span className="block h-[1.5px] bg-zinc-300 rounded" />
        <span className="block h-[1.5px] bg-zinc-300 rounded" />
        <span className="block h-[1.5px] bg-zinc-300 rounded" />
        <span className="block h-[1.5px] bg-zinc-300 rounded w-3/4" />
      </div>
    </div>
  );
}

export function PhotosIcon() {
  const petals = [
    { rot: 0, color: '#ff9500' },
    { rot: 45, color: '#ffcc00' },
    { rot: 90, color: '#34c759' },
    { rot: 135, color: '#30b0c7' },
    { rot: 180, color: '#007aff' },
    { rot: 225, color: '#5856d6' },
    { rot: 270, color: '#af52de' },
    { rot: 315, color: '#ff3b30' },
  ];
  return (
    <div className="w-full h-full rounded-[13px] bg-white flex items-center justify-center shadow-md relative overflow-hidden">
      <svg viewBox="0 0 60 60" className="w-10 h-10">
        {petals.map((p) => (
          <ellipse
            key={p.rot}
            cx="30"
            cy="17"
            rx="5.5"
            ry="10.5"
            fill={p.color}
            opacity="0.82"
            transform={`rotate(${p.rot} 30 30)`}
          />
        ))}
      </svg>
    </div>
  );
}

export function CalendarIcon() {
  return (
    <div className="w-full h-full rounded-[13px] bg-white flex flex-col items-center justify-center shadow-md select-none">
      <span className="text-[9px] font-bold uppercase tracking-wider text-[#ff3b30] leading-none">
        KAMIS
      </span>
      <span className="text-[28px] font-light text-zinc-900 leading-none mt-0.5 tabular-nums">
        14
      </span>
    </div>
  );
}

export function RemindersIcon() {
  return (
    <div className="w-full h-full rounded-[13px] bg-white flex flex-col justify-center gap-2 px-2.5 shadow-md">
      {[
        { dot: '#007aff', w: 'w-full' },
        { dot: '#ff3b30', w: 'w-full' },
        { dot: '#ff9500', w: 'w-4/5' },
      ].map((row, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: row.dot }} />
          <span className={`h-[2.5px] rounded-full bg-zinc-300 ${row.w}`} />
        </div>
      ))}
    </div>
  );
}

export function MessagesIcon() {
  return (
    <div className="w-full h-full rounded-[13px] bg-gradient-to-b from-[#5ef078] to-[#24c845] flex items-center justify-center shadow-md">
      <svg viewBox="0 0 48 48" className="w-8 h-8 fill-white">
        <path d="M24 9C14.6 9 7 15.3 7 23c0 4.2 2.2 8 5.8 10.6-.4 2.1-1.5 4.2-2.9 5.5 2.7-.2 5.7-1.1 7.9-2.5 1.9.5 4 .8 6.2.8 9.4 0 17-6.3 17-14.4S33.4 9 24 9z" />
      </svg>
    </div>
  );
}

export function GmailIcon() {
  return (
    <div className="w-full h-full rounded-[13px] bg-white flex items-center justify-center shadow-md">
      <svg viewBox="0 0 48 48" className="w-8 h-8">
        <path fill="#4285F4" d="M8 15v19a2 2 0 0 0 2 2h4V22l-6-7z" />
        <path fill="#34A853" d="M40 15v19a2 2 0 0 1-2 2h-4V22l6-7z" />
        <path fill="#EA4335" d="M14 22l10 7.5L34 22v-8L24 21.5 14 14z" />
        <path fill="#FBBC04" d="M34 14v8l6-7v-1a3 3 0 0 0-4.8-2.4L34 14z" />
        <path fill="#C5221F" d="M8 14v1l6 7v-8l-1.2-1.4A3 3 0 0 0 8 14z" />
      </svg>
    </div>
  );
}

export function SafariIcon() {
  return (
    <div className="w-full h-full rounded-[13px] bg-white flex items-center justify-center shadow-md">
      <svg viewBox="0 0 48 48" className="w-10 h-10">
        <circle cx="24" cy="24" r="20" fill="url(#safariGrad)" />
        <defs>
          <linearGradient id="safariGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#35c3ff" />
            <stop offset="100%" stopColor="#1b6ef3" />
          </linearGradient>
        </defs>
        <polygon points="24,24 33,15 27,27" fill="#ff3b30" />
        <polygon points="24,24 15,33 21,21" fill="#ffffff" />
        <circle cx="24" cy="24" r="2" fill="#e5e7eb" />
      </svg>
    </div>
  );
}

export function SettingsIcon() {
  return (
    <div className="w-full h-full rounded-[13px] bg-gradient-to-b from-[#d4d4d8] to-[#71717a] flex items-center justify-center shadow-md">
      <svg viewBox="0 0 48 48" className="w-9 h-9 text-zinc-900" fill="none" stroke="currentColor" strokeWidth="3">
        <circle cx="24" cy="24" r="7" />
        <circle cx="24" cy="24" r="14" strokeDasharray="4 4" />
      </svg>
    </div>
  );
}

export function VoiceMemosIcon() {
  const bars = [10, 18, 28, 14, 34, 22, 30, 16, 24, 12];
  return (
    <div className="w-full h-full rounded-[13px] bg-[#141416] border border-white/10 flex items-center justify-center gap-[2.5px] px-2 shadow-md">
      {bars.map((h, i) => (
        <span
          key={i}
          className="w-[2.5px] rounded-full"
          style={{
            height: `${h}px`,
            backgroundColor: i === 4 || i === 5 ? '#ff3b30' : '#ffffff',
          }}
        />
      ))}
    </div>
  );
}

export function PhoneIcon() {
  return (
    <div className="w-full h-full rounded-[13px] bg-gradient-to-b from-[#5ef078] to-[#24c845] flex items-center justify-center shadow-md">
      <svg viewBox="0 0 48 48" className="w-8 h-8 fill-white">
        <path d="M16.2 10.6c.8-.7 2-.6 2.6.2l3.4 4.5c.6.8.5 1.9-.2 2.6l-2.1 2.1c1.3 2.8 3.6 5.1 6.4 6.4l2.1-2.1c.7-.7 1.8-.8 2.6-.2l4.5 3.4c.8.6.9 1.8.2 2.6l-2.3 2.7c-1.1 1.3-2.9 1.8-4.5 1.2-8.1-3-14.5-9.4-17.5-17.5-.6-1.6-.1-3.4 1.2-4.5l3.6-1.4z" />
      </svg>
    </div>
  );
}

export function MapsIcon() {
  return (
    <div className="w-full h-full rounded-[13px] overflow-hidden bg-[#e5e5ea] relative shadow-md">
      <svg viewBox="0 0 60 60" className="w-full h-full">
        <rect width="60" height="60" fill="#d9ead3" />
        <rect x="0" y="0" width="24" height="24" fill="#f3f4f6" />
        <rect x="34" y="34" width="26" height="26" fill="#fde68a" />
        <path d="M0 28 H60" stroke="#ffffff" strokeWidth="6" />
        <path d="M28 0 V60" stroke="#ffffff" strokeWidth="6" />
        <path d="M28 0 V60" stroke="#007aff" strokeWidth="3.5" />
        <circle cx="42" cy="18" r="9" fill="#007aff" />
        <polygon points="42,12 46,22 42,19.5 38,22" fill="#ffffff" />
      </svg>
    </div>
  );
}
