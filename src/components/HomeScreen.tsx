import { useState } from 'react';
import { CloudRain, Lock, Search } from 'lucide-react';
import type { ActiveApp, GameView } from '../types/story';
import { WALLPAPER_HOMESCREEN } from '../engine/assets';
import { audio } from '../engine/audio';
import {
  CalendarIcon,
  GmailIcon,
  MapsIcon,
  MessagesIcon,
  NotesIcon,
  PhoneIcon,
  PhotosIcon,
  RemindersIcon,
  SafariIcon,
  SettingsIcon,
  VoiceMemosIcon,
} from './IosIcons';

interface HomeScreenProps {
  view: GameView;
  onOpenApp: (app: ActiveApp) => void;
}

const DAYS = ['M', 'S', 'S', 'R', 'K', 'J', 'S'];

export function HomeScreen({ view, onOpenApp }: HomeScreenProps) {
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [query, setQuery] = useState('');

  const unlocked = new Set(view.state.unlockedApps);
  const unreadMsgCount = view.state.unreadThreads.length;
  const gmailBadge = unlocked.has('gmail') && !view.state.flags.flag_read_gmail_arsip ? 3 : 0;
  const safariBadge = unlocked.has('safari') && !view.state.flags.flag_read_safari_ritual ? 1 : 0;
  const calBadge = !view.state.flags.checked_calendar ? 1 : 0;
  const remBadge = !view.state.flags.checked_reminders ? 3 : 0;

  const gridApps: {
    id: ActiveApp;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    locked?: boolean;
  }[] = [
    { id: 'notes', label: 'Notes', icon: <NotesIcon />, locked: !view.appsData.notes.unlocked },
    { id: 'calendar', label: 'Calendar', icon: <CalendarIcon />, badge: calBadge },
    { id: 'reminders', label: 'Reminders', icon: <RemindersIcon />, badge: remBadge },
    {
      id: 'gmail',
      label: 'Gmail',
      icon: <GmailIcon />,
      badge: gmailBadge,
      locked: !unlocked.has('gmail'),
    },
    { id: 'voicememos', label: 'Voice Memos', icon: <VoiceMemosIcon />, badge: view.state.flags.minigame_audio_solved ? 0 : 1 },
    { id: 'maps', label: 'Maps', icon: <MapsIcon /> },
    {
      id: 'safari',
      label: 'Safari',
      icon: <SafariIcon />,
      badge: safariBadge,
      locked: !unlocked.has('safari'),
    },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon /> },
  ];

  const dockApps: { id: ActiveApp; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'phone', label: 'Phone', icon: <PhoneIcon />, badge: 3 },
    { id: 'safari', label: 'Safari', icon: <SafariIcon />, badge: safariBadge },
    { id: 'messages', label: 'Messages', icon: <MessagesIcon />, badge: unreadMsgCount },
    { id: 'photos', label: 'Photos', icon: <PhotosIcon /> },
  ];

  const open = (id: ActiveApp) => {
    audio.playTap();
    setSpotlightOpen(false);
    setQuery('');
    onOpenApp(id);
  };

  const spotlightResults = [...gridApps, dockApps[0]].filter((a) =>
    a.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="relative flex-1 flex flex-col justify-between overflow-hidden select-none">
      <img
        src={WALLPAPER_HOMESCREEN}
        alt="Wallpaper Home Screen"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      <div className="absolute inset-0 bg-black/22 pointer-events-none" />

      <div className="relative z-10 px-5 pt-4 space-y-5">
        {/* Authentic iOS 18/26 Widgets */}
        <div className="grid grid-cols-2 gap-3.5">
          <div className="aspect-square rounded-[24px] bg-gradient-to-b from-[#1e293b]/85 to-[#0b1120]/92 backdrop-blur-2xl border border-white/15 p-3.5 flex flex-col justify-between shadow-lg">
            <div>
              <p className="text-[12px] font-semibold text-white leading-tight">Jakarta Selatan</p>
              <p className="text-[38px] font-light text-white leading-none mt-1 tabular-nums">
                23°
              </p>
            </div>
            <div>
              <CloudRain className="w-4 h-4 text-sky-300 mb-0.5" />
              <p className="text-[11px] font-medium text-white/95 leading-tight">Gerimis</p>
              <p className="text-[10px] text-white/60">T:26° R:22°</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => open('calendar')}
            className="aspect-square rounded-[24px] bg-[#1c1c1e]/88 backdrop-blur-2xl border border-white/12 p-3 flex flex-col justify-between text-left shadow-lg active:scale-[0.97] transition-transform"
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#ff453a]">
              September
            </p>
            <div className="grid grid-cols-7 gap-y-0.5 text-center text-[8.5px] font-medium">
              {DAYS.map((d, i) => (
                <span key={i} className="text-zinc-500">
                  {d}
                </span>
              ))}
              <span />
              <span />
              <span />
              <span />
              {Array.from({ length: 30 }).map((_, i) => {
                const day = i + 1;
                const isToday = day === 14;
                return (
                  <span
                    key={day}
                    className={`h-[14px] w-[14px] mx-auto rounded-full flex items-center justify-center tabular-nums ${
                      isToday ? 'bg-[#ff453a] text-white font-bold' : 'text-zinc-200'
                    }`}
                  >
                    {day}
                  </span>
                );
              })}
            </div>
          </button>
        </div>

        {/* 4-Column Apple App Grid */}
        <div className="grid grid-cols-4 gap-x-4 gap-y-4">
          {gridApps.map((app) => (
            <button
              key={app.label}
              type="button"
              onClick={() => open(app.id)}
              className="flex flex-col items-center gap-1 group focus:outline-none"
            >
              <div className="relative h-[56px] w-[56px] group-active:scale-90 transition-transform duration-150">
                <div className={app.locked ? 'w-full h-full opacity-65' : 'w-full h-full'}>
                  {app.icon}
                </div>
                {app.badge && app.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#ff3b30] text-white text-[11px] font-bold flex items-center justify-center shadow">
                    {app.badge}
                  </span>
                ) : app.locked ? (
                  <span className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-zinc-900/90 border border-white/20 flex items-center justify-center">
                    <Lock className="w-2.5 h-2.5 text-amber-400" />
                  </span>
                ) : null}
              </div>
              <span className="text-[11px] font-medium text-white truncate max-w-[68px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                {app.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Search Pill + Liquid Glass Dock */}
      <div className="relative z-10 px-3.5 pb-2.5 space-y-3">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              setSpotlightOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full ios-glass px-3.5 py-1 text-[11px] font-medium text-white/90 active:scale-95 transition-transform"
          >
            <Search className="w-3 h-3" />
            <span>Search</span>
          </button>
        </div>

        <div className="rounded-[30px] ios-glass px-4 py-3 flex items-center justify-between">
          {dockApps.map((app) => (
            <button
              key={`dock-${app.label}`}
              type="button"
              onClick={() => open(app.id)}
              className="relative h-[54px] w-[54px] active:scale-90 transition-transform"
              aria-label={app.label}
            >
              {app.icon}
              {app.badge && app.badge > 0 ? (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#ff3b30] text-white text-[11px] font-bold flex items-center justify-center shadow">
                  {app.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
        <div className="flex justify-center">
          <div className="w-32 h-[4.5px] rounded-full bg-white/60" />
        </div>
      </div>

      {/* Authentic iOS Spotlight Search Overlay */}
      {spotlightOpen && (
        <div
          onClick={() => setSpotlightOpen(false)}
          className="absolute inset-0 z-40 bg-black/65 backdrop-blur-3xl px-5 pt-14 pb-6 flex flex-col animate-ios-app"
        >
          <div onClick={(e) => e.stopPropagation()} className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-2 rounded-2xl bg-[#2c2c2e] px-3.5 py-2.5">
                <Search className="w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari aplikasi atau catatan..."
                  className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setSpotlightOpen(false)}
                className="text-sm text-[#0a84ff] font-medium px-1"
              >
                Cancel
              </button>
            </div>

            <div className="rounded-2xl bg-[#1c1c1e]/90 p-3.5 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Top Hits
              </p>
              <div className="grid grid-cols-4 gap-3">
                {spotlightResults.slice(0, 8).map((app) => (
                  <button
                    key={`sp-${app.label}`}
                    type="button"
                    onClick={() => open(app.id)}
                    className="flex flex-col items-center gap-1"
                  >
                    <div className="h-12 w-12">{app.icon}</div>
                    <span className="text-[10px] text-zinc-200 truncate max-w-[60px]">
                      {app.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
