import {
  AirplaneModeIcon,
  Flashlight,
  Moon,
  Settings,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
} from './ControlCenterIcons';
import { audio } from '../engine/audio';

interface ControlCenterProps {
  open: boolean;
  muted: boolean;
  flashlightOn: boolean;
  onToggleMute: () => void;
  onToggleFlashlight: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

export function ControlCenter({
  open,
  muted,
  flashlightOn,
  onToggleMute,
  onToggleFlashlight,
  onOpenSettings,
  onClose,
}: ControlCenterProps) {
  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-black/55 backdrop-blur-2xl px-5 pt-14 pb-8 flex flex-col justify-between animate-ios-cc select-none"
    >
      <div onClick={(e) => e.stopPropagation()} className="space-y-4">
        <div className="flex items-center justify-between px-1 text-[11px] text-white/60">
          <span>Telkomsel 5G</span>
          <span>Kamar 09 · MDM Aktif</span>
        </div>

        {/* Connectivity + Now Playing */}
        <div className="grid grid-cols-2 gap-3.5">
          <div className="rounded-[24px] ios-glass-dark p-3 grid grid-cols-2 gap-2.5">
            <div className="h-12 w-12 rounded-full bg-white/12 flex items-center justify-center text-white/60">
              <AirplaneModeIcon />
            </div>
            <div className="h-12 w-12 rounded-full bg-[#0a84ff] flex items-center justify-center text-white">
              <Wifi />
            </div>
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                onToggleFlashlight();
              }}
              className={`h-12 w-12 rounded-full flex items-center justify-center transition-colors ${
                flashlightOn ? 'bg-white text-black' : 'bg-white/12 text-white'
              }`}
              aria-label="Senter"
            >
              <Flashlight />
            </button>
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                onClose();
                onOpenSettings();
              }}
              className="h-12 w-12 rounded-full bg-white/12 hover:bg-white/20 flex items-center justify-center text-white"
              aria-label="Settings"
            >
              <Settings />
            </button>
          </div>

          <div className="rounded-[24px] ios-glass-dark p-3.5 flex flex-col justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Audio
            </p>
            <div>
              <p className="text-xs font-semibold text-white truncate">Ambience 03:00</p>
              <p className="text-[11px] text-zinc-400">Kosan Mawar</p>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className={`w-full rounded-full py-1.5 text-[11px] font-semibold flex items-center justify-center gap-1.5 ${
                muted ? 'bg-white/10 text-zinc-300' : 'bg-[#0a84ff] text-white'
              }`}
            >
              {muted ? <VolumeX /> : <Volume2 />}
              {muted ? 'Muted' : 'Playing'}
            </button>
          </div>
        </div>

        {/* Focus Pill + Sliders */}
        <div className="grid grid-cols-2 gap-3.5">
          <div className="rounded-[22px] ios-glass-dark p-3.5 flex items-center gap-3">
            <span className="h-9 w-9 rounded-full bg-indigo-500/25 flex items-center justify-center text-indigo-300">
              <Moon />
            </span>
            <div>
              <p className="text-xs font-semibold text-white leading-tight">Do Not Disturb</p>
              <p className="text-[10px] text-zinc-400">Tidak bisa dimatikan</p>
            </div>
          </div>

          <div className="rounded-[22px] ios-glass-dark p-3.5 flex items-center justify-between gap-3">
            <Sun />
            <div className="flex-1 h-2 rounded-full bg-white/15 overflow-hidden">
              <div className="w-[72%] h-full bg-white rounded-full" />
            </div>
          </div>
        </div>
      </div>

      <div className="text-center space-y-3">
        <p className="text-[11px] text-white/45">Ketuk area kosong untuk menutup</p>
        <div className="w-32 h-[4.5px] rounded-full bg-white/60 mx-auto" />
      </div>
    </div>
  );
}
