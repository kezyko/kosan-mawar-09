import { useState } from 'react';
import { Clock, Delete, Grid3X3, Info, Phone, User } from 'lucide-react';
import { audio } from '../../engine/audio';

interface PhoneAppProps {
  onHome: () => void;
}

const RECENTS = [
  { name: '+62 813-0009-0909', count: 3, type: 'Jakarta Selatan', time: '03:00', missed: true },
  { name: 'Dinda (Penghuni Lama)', count: 2, type: 'iPhone', time: 'Kemarin', missed: true },
  { name: 'Bu Ratna (Bu Kos)', count: 1, type: 'mobile', time: 'Kemarin', missed: false },
  { name: 'Mbak Sari - Kamar 05', count: 1, type: 'mobile', time: 'Selasa', missed: false },
];

const CONTACTS = [
  { name: 'Bu Ratna (Bu Kos)', role: 'Pemilik Kosan Mawar' },
  { name: 'Dinda (Penghuni Lama)', role: 'Eks Kamar 09' },
  { name: 'Mbak Sari - Kamar 05', role: 'Perawat RS · Shift Malam' },
  { name: 'Riko - Kamar 08', role: 'Tetangga Sebelah Kamar 09' },
];

const DIAL_KEYS = [
  { n: '1', s: '' },
  { n: '2', s: 'ABC' },
  { n: '3', s: 'DEF' },
  { n: '4', s: 'GHI' },
  { n: '5', s: 'JKL' },
  { n: '6', s: 'MNO' },
  { n: '7', s: 'PQRS' },
  { n: '8', s: 'TUV' },
  { n: '9', s: 'WXYZ' },
  { n: '*', s: '' },
  { n: '0', s: '+' },
  { n: '#', s: '' },
];

export function PhoneApp({ onHome }: PhoneAppProps) {
  const [tab, setTab] = useState<'recents' | 'contacts' | 'keypad'>('recents');
  const [filterMissed, setFilterMissed] = useState(false);
  const [dial, setDial] = useState('');
  const [callStatus, setCallStatus] = useState<string | null>(null);

  const visibleRecents = filterMissed ? RECENTS.filter((r) => r.missed) : RECENTS;

  const handleCall = () => {
    if (!dial.trim()) return;
    audio.playStorySfx('sfx_glitch_vibrate');
    if (dial.includes('0909') || dial.includes('9809')) {
      setCallStatus('Panggilan gagal — nomor ini sedang berada di dalam Kamar 09...');
    } else {
      setCallStatus('Tidak ada layanan keluar (dibatasi profil MDM KosanMawar_09).');
    }
    setTimeout(() => setCallStatus(null), 3400);
  };

  return (
    <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app select-none">
      {/* Tab Content */}
      {tab === 'recents' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-4 pt-2 pb-2.5 space-y-3 border-b border-white/10">
            <div className="flex items-center justify-between">
              <span className="w-12" />
              <div className="grid grid-cols-2 rounded-lg bg-[#1c1c1e] p-0.5 text-[12px] font-medium">
                <button
                  type="button"
                  onClick={() => {
                    audio.playTap();
                    setFilterMissed(false);
                  }}
                  className={`px-4 py-1 rounded-md ${!filterMissed ? 'bg-[#3a3a3c] text-white' : 'text-zinc-400'}`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audio.playTap();
                    setFilterMissed(true);
                  }}
                  className={`px-4 py-1 rounded-md ${filterMissed ? 'bg-[#3a3a3c] text-white' : 'text-zinc-400'}`}
                >
                  Missed
                </button>
              </div>
              <button type="button" onClick={onHome} className="w-12 text-right text-[13px] text-[#0a84ff]">
                Done
              </button>
            </div>
            <h1 className="text-[30px] font-bold tracking-tight leading-none">Recents</h1>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar divide-y divide-white/10 px-4">
            {visibleRecents.map((r, i) => (
              <div key={i} className="py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className={`text-[15px] font-semibold truncate ${r.missed ? 'text-[#ff453a]' : 'text-white'}`}>
                    {r.name} {r.count > 1 ? `(${r.count})` : ''}
                  </p>
                  <p className="text-[12px] text-[#8e8e93]">{r.type}</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-[13px] text-[#8e8e93] tabular-nums">{r.time}</span>
                  <Info className="w-4 h-4 text-[#0a84ff]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'contacts' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-4 pt-3 pb-2.5 border-b border-white/10 flex items-center justify-between">
            <h1 className="text-[30px] font-bold tracking-tight leading-none">Contacts</h1>
            <button type="button" onClick={onHome} className="text-[13px] text-[#0a84ff]">
              Done
            </button>
          </div>
          <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-3 space-y-4">
            <div className="rounded-xl bg-[#1c1c1e] px-4 py-3">
              <p className="text-[15px] font-semibold text-white">Dinda (My Card)</p>
              <p className="text-[12px] text-[#8e8e93]">Kosan Mawar · Kamar 09</p>
            </div>
            <div className="rounded-xl bg-[#1c1c1e] divide-y divide-white/10 overflow-hidden">
              {CONTACTS.map((c) => (
                <div key={c.name} className="px-4 py-3">
                  <p className="text-[15px] font-medium text-white">{c.name}</p>
                  <p className="text-[12px] text-[#8e8e93]">{c.role}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'keypad' && (
        <div className="flex-1 flex flex-col items-center justify-between px-6 pt-8 pb-4">
          <div className="text-center min-h-[54px] space-y-1">
            <p className="text-[28px] font-light tracking-wider text-white tabular-nums">
              {dial || ' '}
            </p>
            {callStatus && (
              <p className="text-[11px] text-rose-400 max-w-[260px] leading-snug">{callStatus}</p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-x-6 gap-y-3">
            {DIAL_KEYS.map((k) => (
              <button
                key={k.n}
                type="button"
                onClick={() => {
                  audio.playTap();
                  if (dial.length < 15) setDial((d) => d + k.n);
                }}
                className="h-[62px] w-[62px] rounded-full bg-[#2c2c2e] hover:bg-[#3a3a3c] active:bg-[#525256] flex flex-col items-center justify-center transition-colors"
              >
                <span className="text-[26px] font-normal leading-none">{k.n}</span>
                {k.s && <span className="text-[8.5px] tracking-[0.18em] text-zinc-300 mt-0.5">{k.s}</span>}
              </button>
            ))}

            <div />
            <button
              type="button"
              onClick={handleCall}
              className="h-[62px] w-[62px] rounded-full bg-[#30d158] hover:bg-emerald-500 active:scale-90 flex items-center justify-center text-white transition-all"
              aria-label="Call"
            >
              <Phone className="w-7 h-7 fill-white" />
            </button>
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                setDial((d) => d.slice(0, -1));
              }}
              className="h-[62px] w-[62px] flex items-center justify-center text-zinc-400 hover:text-white"
              aria-label="Hapus"
            >
              {dial && <Delete className="w-6 h-6" />}
            </button>
          </div>
        </div>
      )}

      {/* Authentic Apple iOS Bottom Tab Bar */}
      <div className="shrink-0 bg-[#141416]/95 backdrop-blur-xl border-t border-white/12 px-6 pt-2 pb-1">
        <div className="grid grid-cols-3 text-center">
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              setTab('recents');
            }}
            className={`flex flex-col items-center gap-0.5 ${tab === 'recents' ? 'text-[#0a84ff]' : 'text-[#8e8e93]'}`}
          >
            <Clock className="w-5 h-5" />
            <span className="text-[10px] font-medium">Recents</span>
          </button>
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              setTab('contacts');
            }}
            className={`flex flex-col items-center gap-0.5 ${tab === 'contacts' ? 'text-[#0a84ff]' : 'text-[#8e8e93]'}`}
          >
            <User className="w-5 h-5" />
            <span className="text-[10px] font-medium">Contacts</span>
          </button>
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              setTab('keypad');
            }}
            className={`flex flex-col items-center gap-0.5 ${tab === 'keypad' ? 'text-[#0a84ff]' : 'text-[#8e8e93]'}`}
          >
            <Grid3X3 className="w-5 h-5" />
            <span className="text-[10px] font-medium">Keypad</span>
          </button>
        </div>

        <div className="pt-2 pb-1 flex justify-center">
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
