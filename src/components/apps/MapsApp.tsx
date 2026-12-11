import { useState } from 'react';
import { ChevronLeft, Compass, MapPin, Navigation, ShieldAlert } from 'lucide-react';
import type { GameView } from '../../types/story';
import { audio } from '../../engine/audio';
import { CctvMapPuzzleGame } from '../minigames/CctvMapPuzzleGame';

interface MapsAppProps {
  view: GameView;
  onSolvedCctv: () => void;
  onHome: () => void;
}

export function MapsApp({ view, onSolvedCctv, onHome }: MapsAppProps) {
  const [showFloorplan, setShowFloorplan] = useState(false);

  return (
    <div className="flex-1 flex flex-col bg-[#111318] text-white overflow-hidden animate-ios-app select-none">
      {/* Top Floating Apple Maps Header */}
      <div className="relative flex-1 overflow-hidden">
        {/* Authentic Dark Apple Maps Vector Street Canvas */}
        <svg viewBox="0 0 380 420" className="w-full h-full object-cover">
          <rect width="380" height="420" fill="#17191f" />
          {/* Park / Campus blocks */}
          <rect x="20" y="30" width="95" height="80" rx="8" fill="#192822" />
          <rect x="255" y="210" width="105" height="90" rx="8" fill="#192822" />
          {/* Building footprints */}
          <rect x="148" y="138" width="84" height="68" rx="6" fill="#272a33" stroke="#3f4350" strokeWidth="1.5" />
          <rect x="42" y="150" width="70" height="54" rx="5" fill="#21242c" />
          <rect x="260" y="90" width="80" height="72" rx="5" fill="#21242c" />
          {/* Streets */}
          <path d="M0 120 H380" stroke="#2c303a" strokeWidth="14" />
          <path d="M0 245 H380" stroke="#262932" strokeWidth="10" />
          <path d="M132 0 V420" stroke="#2c303a" strokeWidth="14" />
          <path d="M244 0 V420" stroke="#343844" strokeWidth="18" />
          {/* Route highlight line */}
          <path d="M190 172 H244 V320" stroke="#0a84ff" strokeWidth="4" strokeDasharray="6 5" fill="none" opacity="0.85" />
          {/* Street Labels */}
          <text x="20" y="124" fill="#8e8e93" fontSize="9" fontWeight="600">Jl. Mawar</text>
          <text x="250" y="65" fill="#8e8e93" fontSize="9" fontWeight="600">Jl. Kemang Raya</text>
          <text x="158" y="160" fill="#f43f5e" fontSize="9" fontWeight="700">KOSAN MAWAR</text>
          <text x="166" y="173" fill="#e4e4e7" fontSize="8">Kamar 09 (Lt. 2)</text>
        </svg>

        {/* Pulsing Blue GPS Dot + Red Apple Maps Pin */}
        <div className="absolute left-1/2 top-[41%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          <div className="h-8 w-8 rounded-full bg-[#ff3b30] border-2 border-white shadow-lg flex items-center justify-center">
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <span className="mt-1 h-3 w-3 rounded-full bg-[#0a84ff] ring-4 ring-[#0a84ff]/30 animate-pulse" />
        </div>

        {/* Floating Top-Left Back Pill */}
        <button
          type="button"
          onClick={() => {
            audio.playTap();
            onHome();
          }}
          className="absolute top-3 left-3 ios-glass-dark rounded-full px-3 py-1.5 inline-flex items-center gap-0.5 text-[13px] font-medium text-[#0a84ff]"
        >
          <ChevronLeft className="w-4 h-4 -ml-1" /> Home
        </button>

        {/* Floating Right-Side Apple Maps Controls */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <div className="ios-glass-dark rounded-xl p-2 flex flex-col items-center gap-2.5 text-zinc-200">
            <Compass className="w-4 h-4" />
            <div className="w-5 h-[0.5px] bg-white/15" />
            <Navigation className="w-4 h-4 text-[#0a84ff]" />
          </div>
        </div>
      </div>

      {/* Authentic Apple Maps Bottom Sheet */}
      <div className="shrink-0 bg-[#1c1c1e] rounded-t-[24px] border-t border-white/12 px-4 pt-2.5 pb-2 space-y-3 max-h-[62%] overflow-y-auto no-scrollbar">
        <div className="w-9 h-1 rounded-full bg-white/25 mx-auto" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-bold tracking-tight text-white leading-tight">
              Kosan Mawar — Kamar 09
            </h2>
            <p className="text-[13px] text-[#8e8e93] mt-0.5">
              Jl. Mawar No. 9B · Jakarta Selatan · 0 m
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              setShowFloorplan((v) => !v);
            }}
            className="shrink-0 rounded-full bg-[#0a84ff] px-3.5 py-1.5 text-[12px] font-semibold text-white active:scale-95 transition-transform"
          >
            {showFloorplan ? 'Tutup Denah' : 'Denah Lt. 2'}
          </button>
        </div>

        {showFloorplan ? (
          <CctvMapPuzzleGame
            solved={Boolean(view.state.flags.minigame_cctv_solved)}
            onSolved={onSolvedCctv}
          />
        ) : (
          <div className="rounded-xl bg-[#2c2c2e] p-3 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-[12px] leading-snug text-zinc-300">
              <p className="font-semibold text-white">Peringatan Lokasi (MDM KosanMawar_09)</p>
              <p className="mt-0.5 text-zinc-400">
                Pelacakan lokasi aktif. Tap <span className="text-[#0a84ff] font-medium">Denah Lt. 2</span> untuk mencari jalur titik buta CCTV menuju tangga darurat.
              </p>
            </div>
          </div>
        )}

        <div className="pt-1 flex justify-center">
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
