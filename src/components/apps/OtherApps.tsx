import { useEffect, useState } from 'react';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Delete,
  Download,
  Globe,
  Lock,
  RotateCcw,
  Save,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameView, PhotoClue } from '../../types/story';
import { audio } from '../../engine/audio';
import { CCTV_VIDEO_URL, resolveClueImage, resolveEndingImage } from '../../engine/assets';
import { PhotoPuzzleGame } from '../minigames/PhotoPuzzleGame';
import { CctvMapPuzzleGame } from '../minigames/CctvMapPuzzleGame';

function HomeBar({ onHome }: { onHome: () => void }) {
  return (
    <div className="shrink-0 py-2 bg-black flex justify-center">
      <button
        type="button"
        onClick={() => {
          audio.playTap();
          onHome();
        }}
        className="w-32 h-[4.5px] rounded-full bg-white/45 hover:bg-white/70 transition-colors"
        aria-label="Home"
      />
    </div>
  );
}

/* ==================== 1. AUTHENTIC iOS NOTES ==================== */
const AMBIENT_NOTES = [
  {
    id: 'amb-1',
    group: 'Previous 7 Days',
    title: 'daftar barang pindahan kosan',
    date: '09/09/2026',
    preview: 'sprei baru, galon, gembok cadangan, lampu tidur...',
    body: 'daftar barang pindahan ke kosan mawar kamar 09:\n- sprei + bantal\n- gembok cadangan (kata ibu kos pintu kamar 09 agak seret)\n- lampu tidur kuning\n- kabel roll\n\ncatatan: kamar 09 murah banget cuma 450rb/bulan deket kampus, semoga betah.',
  },
  {
    id: 'amb-2',
    group: 'Previous 7 Days',
    title: 'catatan malam ke-3',
    date: '11/09/2026',
    preview: 'tiap jam 3 pagi kok bau melati dari kamar mandi ya...',
    body: 'aneh banget, malam ketiga di kamar 09. tiap jam 03:00 WIB selalu ada suara langkah pelan di lorong terus berhenti tepat di depan pintu. pas dicek di lubang intip kosong.\n\nbesok mau tanya tari kamar 07 atau reno kamar 04.',
  },
  {
    id: 'amb-deleted',
    group: 'Recently Deleted',
    title: 'HAPUS SEBELUM BU RATNA LIAT',
    date: '13/09/2026',
    preview: 'gue gak kuat lagi. gue bakal jual hp ini murah biar...',
    body: 'gue gak kuat lagi. hp ini gak bisa di-reset pabrik karena ada profil MDM KosanMawar_09. gue bakal ninggalin kamar 09 sebelum jam 4 subuh.\n\nmaaf banget buat siapapun yang nemu atau beli hp ini habis gue... tolong cek galeri foto dan jangan pernah buka pintu jam 03:00.',
  },
];

export function NotesApp({
  view,
  onSubmitPasscode,
  onHome,
}: {
  view: GameView;
  onSubmitPasscode: (scope: 'notes' | 'ritual_box', code: string) => { ok: boolean; message: string };
  onHome: () => void;
}) {
  const [selected, setSelected] = useState<'secret' | string | null>(null);
  const [pin, setPin] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const handleDigit = (d: string) => {
    if (pin.length >= 4) return;
    audio.playTap();
    const next = pin + d;
    setPin(next);
    setErr(null);
    if (next.length === 4) {
      const res = onSubmitPasscode('notes', next);
      if (res.ok) {
        audio.playUnlock();
        setPin('');
      } else {
        audio.playError();
        setErr(res.message);
        setShake(true);
        setTimeout(() => {
          setShake(false);
          setPin('');
        }, 380);
      }
    }
  };

  if (!selected) {
    return (
      <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app">
        <div className="px-4 pt-2 pb-2 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              onHome();
            }}
            className="inline-flex items-center text-[#ffd60a] text-sm font-medium"
          >
            <ChevronLeft className="w-5 h-5 -ml-1" /> Folders
          </button>
          <h1 className="text-[28px] font-bold tracking-tight leading-none">Notes</h1>
          <div className="flex items-center gap-2 rounded-xl bg-[#1c1c1e] px-3 py-1.5 text-zinc-400 text-xs">
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-2 space-y-4">
          {/* Pinned Secret Note */}
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-zinc-400 px-1">Pinned</p>
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                setSelected('secret');
                setErr(null);
                setPin('');
              }}
              className="w-full text-left rounded-xl bg-[#1c1c1e] hover:bg-[#262629] px-4 py-3 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[14px] font-semibold text-white">Catatan Malam ke-7 — Dinda</p>
                {!view.appsData.notes.unlocked && <Lock className="w-3.5 h-3.5 text-[#ffd60a]" />}
              </div>
              <p className="text-xs text-zinc-400 truncate mt-0.5">
                {view.appsData.notes.unlocked
                  ? '03:22 · Bu Ratna menipu kita semua...'
                  : '03:19 · Locked Note'}
              </p>
            </button>
          </div>

          {/* Ambient Lived-in Notes */}
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-zinc-400 px-1">Previous 7 Days</p>
            <div className="rounded-xl bg-[#1c1c1e] divide-y divide-white/8 overflow-hidden">
              {AMBIENT_NOTES.filter((n) => n.group !== 'Recently Deleted').map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    audio.playTap();
                    setSelected(n.id);
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-[#262629] transition-colors"
                >
                  <p className="text-[14px] font-semibold text-white">{n.title}</p>
                  <p className="text-xs text-zinc-400 truncate mt-0.5">
                    <span className="text-zinc-500 mr-1.5">{n.date}</span>
                    {n.preview}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Recently Deleted Folder — synced directly from story.json v3.3.0 once Notes is unlocked */}
          {view.appsData.notes.unlocked &&
            view.appsData.notes.recentlyDeleted &&
            view.appsData.notes.recentlyDeleted.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-rose-400/90 px-1">
                  Recently Deleted ({view.appsData.notes.recentlyDeleted.length})
                </p>
                <div className="rounded-xl bg-[#1c1c1e] divide-y divide-white/8 overflow-hidden border border-rose-500/20">
                  {view.appsData.notes.recentlyDeleted.map((dn) => (
                    <button
                      key={dn.id}
                      type="button"
                      onClick={() => {
                        audio.playTap();
                        setSelected(`del:${dn.id}`);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-[#262629] transition-colors"
                    >
                      <p className="text-[14px] font-semibold text-rose-200">{dn.title}</p>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">
                        <span className="text-zinc-500 mr-1.5">{dn.deletedAgo}</span>
                        {dn.body}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
        </div>
        <HomeBar onHome={onHome} />
      </div>
    );
  }

  const ambient = AMBIENT_NOTES.find((n) => n.id === selected);
  const deletedNote = selected?.startsWith('del:')
    ? view.appsData.notes.recentlyDeleted?.find((d) => `del:${d.id}` === selected)
    : undefined;

  return (
    <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app">
      <div className="px-3 py-2 flex items-center justify-between border-b border-white/8">
        <button
          type="button"
          onClick={() => {
            audio.playTap();
            setSelected(null);
          }}
          className="inline-flex items-center text-[#ffd60a] text-sm font-medium"
        >
          <ChevronLeft className="w-5 h-5 -ml-1" /> Notes
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-5">
        {selected === 'secret' ? (
          view.appsData.notes.unlocked ? (
            <div className="space-y-3">
              <p className="text-[11px] text-zinc-500 text-center">14 September · 03:22 WIB</p>
              <h2 className="text-lg font-bold text-white">Catatan Malam ke-7 — Dinda</h2>
              <p className="whitespace-pre-line text-[14px] leading-relaxed text-zinc-200">
                {view.appsData.notes.secretText}
              </p>
            </div>
          ) : (
            /* Authentic iOS Frosted Passcode Lock */
            <div className="flex flex-col items-center justify-center py-4 space-y-5 text-center">
              <div className="h-12 w-12 rounded-full bg-[#ffd60a]/15 flex items-center justify-center text-[#ffd60a]">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-base font-semibold text-white">Enter Passcode</p>
                <p className="text-xs text-zinc-400 mt-1 max-w-[240px]">
                  Catatan Dinda terkunci. Cek petunjuk angka di galeri Photos.
                </p>
              </div>

              <div className={`flex gap-3.5 ${shake ? 'animate-ios-shake' : ''}`}>
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={`h-3.5 w-3.5 rounded-full border border-white/80 transition-all ${
                      i < pin.length ? 'bg-white scale-110' : 'bg-transparent'
                    }`}
                  />
                ))}
              </div>

              {err && <p className="text-xs text-rose-400">{err}</p>}

              <div className="grid grid-cols-3 gap-x-5 gap-y-3 pt-1">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDigit(d)}
                    className="h-14 w-14 rounded-full bg-white/12 hover:bg-white/22 active:bg-white/35 text-xl font-normal text-white transition-colors"
                  >
                    {d}
                  </button>
                ))}
                <div />
                <button
                  type="button"
                  onClick={() => handleDigit('0')}
                  className="h-14 w-14 rounded-full bg-white/12 hover:bg-white/22 active:bg-white/35 text-xl font-normal text-white transition-colors"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audio.playTap();
                    setPin((p) => p.slice(0, -1));
                  }}
                  className="h-14 w-14 rounded-full flex items-center justify-center text-zinc-300"
                  aria-label="Hapus"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>
            </div>
          )
        ) : deletedNote ? (
          <div className="space-y-3">
            <p className="text-[11px] text-rose-400/80 text-center">{deletedNote.deletedAgo}</p>
            <h2 className="text-lg font-bold text-rose-100">{deletedNote.title}</h2>
            <p className="whitespace-pre-line text-[14px] leading-relaxed text-zinc-200">
              {deletedNote.body}
            </p>
          </div>
        ) : ambient ? (
          <div className="space-y-3">
            <p className="text-[11px] text-zinc-500 text-center">{ambient.date}</p>
            <h2 className="text-lg font-bold text-white">{ambient.title}</h2>
            <p className="whitespace-pre-line text-[14px] leading-relaxed text-zinc-200">
              {ambient.body}
            </p>
          </div>
        ) : null}
      </div>
      <HomeBar onHome={onHome} />
    </div>
  );
}

/* ==================== 2. AUTHENTIC iOS PHOTOS ==================== */
function PhotoVisual({ photo, large = false }: { photo: PhotoClue; large?: boolean }) {
  const [imgErr, setImgErr] = useState(false);
  const src = resolveClueImage(photo.image);

  if (!imgErr) {
    return (
      <img
        src={src}
        alt={photo.title}
        onError={() => setImgErr(true)}
        className="w-full h-full object-cover"
      />
    );
  }

  // Atmospheric dark procedural clue visual when clue image PNG isn't yet present
  const styles: Record<string, string> = {
    photo_lorong:
      'radial-gradient(circle at 50% 25%, rgba(251,191,36,0.16), transparent 45%), linear-gradient(180deg, #171720 0%, #050507 100%)',
    photo_kamarmandi:
      'radial-gradient(circle at 50% 45%, rgba(148,163,184,0.22), transparent 55%), linear-gradient(160deg, #1b222c 0%, #090b10 100%)',
    photo_jimat:
      'radial-gradient(circle at 50% 50%, rgba(190,18,60,0.25), transparent 55%), linear-gradient(180deg, #140b0e 0%, #050506 100%)',
    photo_dinda_last:
      'radial-gradient(circle at 65% 35%, rgba(225,29,72,0.22), transparent 40%), linear-gradient(180deg, #191922 0%, #060609 100%)',
  };

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center p-3 text-center relative"
      style={{ background: styles[photo.id] || '#111116' }}
    >
      {photo.id === 'photo_kamarmandi' ? (
        <>
          <p className={`${large ? 'text-4xl' : 'text-lg'} font-mono font-bold tracking-[0.28em] text-zinc-200/80 blur-[0.5px]`}>
            1409
          </p>
          {large && <p className="text-[10px] text-zinc-400 mt-2">Cermin Kamar Mandi Kamar 09</p>}
        </>
      ) : (
        <>
          <p className={`${large ? 'text-xs' : 'text-[9px]'} font-mono tracking-widest text-zinc-400 uppercase`}>
            {photo.title}
          </p>
          {large && <p className="text-[11px] text-zinc-500 mt-1">{photo.timestamp}</p>}
        </>
      )}
    </div>
  );
}

export function PhotosApp({
  view,
  onInspectPhoto,
  onSolvedPhotoPuzzle,
  onHome,
}: {
  view: GameView;
  onInspectPhoto: (photoId: string) => void;
  onSolvedPhotoPuzzle: () => void;
  onHome: () => void;
}) {
  const [active, setActive] = useState<PhotoClue | 'cctv_video' | null>(null);
  const [showInfo, setShowInfo] = useState(false);

  if (!active) {
    return (
      <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app">
        <div className="px-4 pt-2 pb-2 flex items-center justify-between border-b border-white/8">
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              onHome();
            }}
            className="inline-flex items-center text-[#0a84ff] text-sm font-medium"
          >
            <ChevronLeft className="w-5 h-5 -ml-1" /> Library
          </button>
          <span className="text-sm font-semibold">Recents</span>
          <span className="w-14 text-right text-xs text-zinc-500">
            {view.appsData.photos.length + 1}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-0.5">
          <div className="grid grid-cols-3 gap-0.5">
            {view.appsData.photos.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  audio.playTap();
                  setActive(p);
                  setShowInfo(false);
                  onInspectPhoto(p.id);
                }}
                className="aspect-square overflow-hidden bg-zinc-900 relative active:opacity-75 transition-opacity"
              >
                <PhotoVisual photo={p} />
                <span className="absolute bottom-1 right-1 bg-black/70 px-1.5 py-0.5 rounded text-[10px] text-zinc-200">
                  {p.timestamp.replace(' WIB', '')}
                </span>
              </button>
            ))}

            {/* Playable Real CCTV Video Tile */}
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                setActive('cctv_video');
                setShowInfo(false);
              }}
              className="aspect-square overflow-hidden bg-zinc-950 relative active:opacity-75 transition-opacity flex items-center justify-center border border-white/10"
            >
              <video
                src={CCTV_VIDEO_URL}
                muted
                playsInline
                preload="metadata"
                className="w-full h-full object-cover opacity-80"
              />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="h-8 w-8 rounded-full bg-black/65 border border-white/40 flex items-center justify-center text-white text-xs pl-0.5">
                  ▶
                </span>
              </span>
              <span className="absolute bottom-1 right-1 bg-black/75 px-1.5 py-0.5 rounded text-[10px] font-mono text-white">
                0:05
              </span>
            </button>
          </div>
        </div>
        <HomeBar onHome={onHome} />
      </div>
    );
  }

  if (active === 'cctv_video') {
    return (
      <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app">
        <div className="px-3 py-2 flex items-center justify-between border-b border-white/8">
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              setActive(null);
            }}
            className="inline-flex items-center text-[#0a84ff] text-sm font-medium"
          >
            <ChevronLeft className="w-5 h-5 -ml-1" /> Recents
          </button>
          <div className="text-center">
            <p className="text-xs font-semibold">CCTV_LT2_0300.MP4</p>
            <p className="text-[11px] text-zinc-400">Lorong Lantai 2</p>
          </div>
          <span className="w-14" />
        </div>
        <div className="flex-1 flex flex-col justify-between p-4 gap-3 overflow-y-auto no-scrollbar">
          <div className="aspect-[4/5] w-full rounded-xl overflow-hidden border border-white/10 bg-black flex items-center justify-center">
            <video
              src={CCTV_VIDEO_URL}
              controls
              autoPlay
              loop
              playsInline
              className="w-full h-full object-cover"
            />
          </div>
          <div className="rounded-2xl bg-[#1c1c1e] p-3.5 text-xs leading-relaxed text-zinc-200">
            Rekaman CCTV lorong lantai 2 Kosan Mawar tepat pukul 03:00 WIB. Perhatikan bayangan di ujung dekat pintu Kamar 09.
          </div>
        </div>
        <HomeBar onHome={onHome} />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app">
      <div className="px-3 py-2 flex items-center justify-between border-b border-white/8">
        <button
          type="button"
          onClick={() => {
            audio.playTap();
            setActive(null);
            setShowInfo(false);
          }}
          className="inline-flex items-center text-[#0a84ff] text-sm font-medium"
        >
          <ChevronLeft className="w-5 h-5 -ml-1" /> Recents
        </button>
        <div className="text-center">
          <p className="text-xs font-semibold">{active.title}</p>
          <p className="text-[10px] text-zinc-400">{active.timestamp}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            audio.playTap();
            setShowInfo((v) => !v);
          }}
          className={`w-14 text-right text-xs font-semibold ${showInfo ? 'text-[#0a84ff]' : 'text-zinc-400'}`}
        >
          {showInfo ? 'Done' : 'Info (i)'}
        </button>
      </div>

      <div className="flex-1 flex flex-col justify-between p-4 gap-3 overflow-y-auto no-scrollbar">
        {active.id === 'photo_kamarmandi' ? (
          <PhotoPuzzleGame
            solved={Boolean(view.state.flags.minigame_photo_solved)}
            onSolved={onSolvedPhotoPuzzle}
          />
        ) : (
          <div className="aspect-[4/5] w-full rounded-xl overflow-hidden border border-white/10">
            <PhotoVisual photo={active} large />
          </div>
        )}
        <div className="rounded-2xl bg-[#1c1c1e] p-3.5 space-y-2">
          <p className="text-xs leading-relaxed text-zinc-200">{active.caption}</p>
          {showInfo && (
            <div className="pt-2 border-t border-white/10 text-[11px] text-zinc-400 space-y-1 animate-ios-sheet">
              <p className="font-semibold text-zinc-200">Apple iPhone 15 Pro · Main Camera</p>
              <p>24 mm · f/1.78 · ISO 3200 · 12 MP · HEIF</p>
              <p className="text-rose-300/90">Lokasi: Kosan Mawar Lt. 2, Jakarta Selatan</p>
            </div>
          )}
        </div>
      </div>
      <HomeBar onHome={onHome} />
    </div>
  );
}

/* ==================== 3. CALENDAR & REMINDERS ==================== */
export function CalendarApp({
  view,
  onInspect,
  onHome,
}: {
  view: GameView;
  onInspect: () => void;
  onHome: () => void;
}) {
  useEffect(() => {
    onInspect();
  }, []);

  return (
    <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app">
      <div className="px-4 pt-2 pb-2.5 border-b border-white/10 flex items-center justify-between">
        <button
          type="button"
          onClick={onHome}
          className="inline-flex items-center text-[#ff453a] text-sm font-medium"
        >
          <ChevronLeft className="w-5 h-5 -ml-1" /> 2026
        </button>
        <span className="text-sm font-semibold">September</span>
        <span className="w-12" />
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-2.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#ff453a] px-1">
          Jadwal Berulang — Kamar 09 (03:00 WIB)
        </p>
        {view.appsData.calendar.events.map((ev, i) => {
          const isToday = ev.date === 'TODAY';
          return (
            <div
              key={i}
              className={`rounded-xl p-3.5 border-l-4 ${
                isToday
                  ? 'bg-[#2a0f16] border-[#ff453a]'
                  : 'bg-[#1c1c1e] border-zinc-600'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span className={isToday ? 'text-rose-300 font-bold' : ''}>
                  {ev.date} · {ev.time} WIB
                </span>
                <span className={isToday ? 'text-rose-400 font-bold' : 'text-zinc-500'}>
                  {ev.status}
                </span>
              </div>
              <p className="text-[13.5px] font-semibold text-white mt-1">{ev.title}</p>
            </div>
          );
        })}
      </div>
      <HomeBar onHome={onHome} />
    </div>
  );
}

export function RemindersApp({
  view,
  onInspect,
  onHome,
}: {
  view: GameView;
  onInspect: () => void;
  onHome: () => void;
}) {
  useEffect(() => {
    onInspect();
  }, []);

  return (
    <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app">
      <div className="px-4 pt-2 pb-2 space-y-1">
        <button
          type="button"
          onClick={onHome}
          className="inline-flex items-center text-[#0a84ff] text-sm font-medium"
        >
          <ChevronLeft className="w-5 h-5 -ml-1" /> Lists
        </button>
        <div className="flex items-baseline justify-between">
          <h1 className="text-[28px] font-bold text-[#ff453a]">Penting</h1>
          <span className="text-2xl font-bold text-zinc-500">
            {view.appsData.reminders.items.length}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-2 divide-y divide-white/10">
        {view.appsData.reminders.items.map((r, i) => (
          <div key={i} className="py-3.5 flex items-start gap-3">
            <span className="mt-0.5 h-5 w-5 rounded-full border-2 border-[#ff453a] shrink-0" />
            <div className="space-y-0.5">
              <p className="text-[13.5px] font-medium text-white leading-snug">
                {r.priority === 'high' && <span className="text-[#ff453a] font-bold mr-1">!!!</span>}
                {r.title}
              </p>
              <p className="text-[11px] text-zinc-400">
                {r.time} · {r.repeat}
              </p>
            </div>
          </div>
        ))}
      </div>
      <HomeBar onHome={onHome} />
    </div>
  );
}

/* ==================== 4. GMAIL ==================== */
export function GmailApp({
  view,
  onInspect,
  onHome,
}: {
  view: GameView;
  onInspect: () => void;
  onHome: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const mails = view.appsData.gmail;
  const selected = mails.find((m) => m.id === selectedId) || null;

  useEffect(() => {
    if (mails.length > 0) onInspect();
  }, [mails.length]);

  if (mails.length === 0) {
    return (
      <div className="flex-1 flex flex-col bg-[#121212] text-white overflow-hidden animate-ios-app">
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
          <button type="button" onClick={onHome} className="text-rose-400 text-sm font-medium">
            Tutup
          </button>
          <span className="text-sm font-semibold">Gmail</span>
          <span className="w-10" />
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
          <Lock className="w-8 h-8 text-zinc-500" />
          <p className="text-sm font-semibold">Akun Belum Tersinkronisasi</p>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Buka catatan rahasia Dinda di aplikasi <span className="text-amber-300">Notes</span> terlebih dahulu untuk membuka sinkronisasi Gmail.
          </p>
        </div>
        <HomeBar onHome={onHome} />
      </div>
    );
  }

  if (selected) {
    return (
      <div className="flex-1 flex flex-col bg-[#121212] text-white overflow-hidden animate-ios-app">
        <div className="px-3 py-2.5 border-b border-white/10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              setSelectedId(null);
            }}
            className="inline-flex items-center text-zinc-300 text-sm"
          >
            <ChevronLeft className="w-5 h-5" /> Inbox
          </button>
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
          <h2 className="text-base font-bold leading-snug">{selected.subject}</h2>
          <div className="flex items-center justify-between text-xs text-zinc-400 border-b border-white/10 pb-3">
            <span className="font-medium text-zinc-200 truncate">{selected.from}</span>
            <span className="shrink-0">{selected.date}</span>
          </div>
          <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-zinc-200">
            {selected.body}
          </p>
        </div>
        <HomeBar onHome={onHome} />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#121212] text-white overflow-hidden animate-ios-app">
      <div className="px-4 pt-3 pb-2 space-y-2.5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Inbox</h1>
          <button type="button" onClick={onHome} className="text-xs text-rose-400 font-medium">
            Done
          </button>
        </div>
        <div className="rounded-full bg-[#242426] px-4 py-2 text-xs text-zinc-400">
          Search in mail
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar divide-y divide-white/8">
        {mails.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              audio.playTap();
              setSelectedId(m.id);
            }}
            className="w-full text-left px-4 py-3.5 hover:bg-white/[0.04] transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white truncate">{m.from}</span>
              <span className="text-[11px] text-zinc-500 shrink-0">{m.date}</span>
            </div>
            <p className="text-xs font-semibold text-zinc-200 truncate mt-0.5">{m.subject}</p>
            <p className="text-[11.5px] text-zinc-400 line-clamp-2 mt-0.5 leading-snug">{m.body}</p>
          </button>
        ))}
      </div>
      <HomeBar onHome={onHome} />
    </div>
  );
}

/* ==================== 5. SAFARI ==================== */
export function SafariApp({
  view,
  onInspect,
  onSolvedCctv,
  onHome,
}: {
  view: GameView;
  onInspect: () => void;
  onSolvedCctv: () => void;
  onHome: () => void;
}) {
  const safari = view.appsData.safari;

  useEffect(() => {
    if (safari) onInspect();
  }, [Boolean(safari)]);

  return (
    <div className="flex-1 flex flex-col bg-[#0c0c10] text-white overflow-hidden animate-ios-app">
      <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
        {!safari ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-20 space-y-3">
            <Lock className="w-8 h-8 text-zinc-500" />
            <p className="text-sm font-semibold">Riwayat Safari Terkunci MDM</p>
            <p className="text-xs text-zinc-400 max-w-[240px]">
              Buka catatan rahasia Dinda di <span className="text-amber-300">Notes</span> terlebih dahulu.
            </p>
          </div>
        ) : (
          <>
            <div className="rounded-2xl bg-[#1c1c1e] p-3.5 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" /> Pencarian Terakhir Dinda
              </p>
              <ul className="space-y-1 text-xs text-zinc-300 list-disc list-inside">
                {safari.history.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </div>

            <article className="rounded-2xl bg-[#16161b] border border-white/10 p-4 space-y-2.5">
              <p className="text-[11px] text-zinc-400">
                forum-mistis-jaksel.id · <span className="text-sky-400">{safari.article.author}</span>
              </p>
              <h2 className="text-[15px] font-bold leading-snug text-white">
                {safari.article.title}
              </h2>
              <p className="whitespace-pre-line text-[13px] leading-relaxed text-zinc-200">
                {safari.article.body}
              </p>
            </article>

            {/* Minigame 3: Sliding Block Denah Kosan 2D */}
            <CctvMapPuzzleGame
              solved={Boolean(view.state.flags.minigame_cctv_solved)}
              onSolved={onSolvedCctv}
            />
          </>
        )}
      </div>

      {/* Authentic iOS Bottom Safari Bar */}
      <div className="shrink-0 bg-[#1c1c1e]/95 backdrop-blur-xl border-t border-white/10 px-4 pt-2.5 pb-1 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-black/45 px-3 py-1.5 text-xs text-zinc-300">
            <Lock className="w-3 h-3 text-emerald-400" />
            <span className="truncate">
              {safari ? 'forum-mistis-jaksel.id/kosan-mawar-09' : 'safari://mdm-locked'}
            </span>
          </div>
          <button type="button" onClick={onHome} className="text-xs font-medium text-[#0a84ff]">
            Done
          </button>
        </div>
        <HomeBar onHome={onHome} />
      </div>
    </div>
  );
}

/* ==================== 6. SETTINGS / CHECKPOINTS / ENDINGS ==================== */
export function SettingsApp({
  view,
  muted,
  onToggleMute,
  onSaveSlot,
  onLoadSlot,
  hasSlot,
  onReset,
  onHome,
}: {
  view: GameView;
  muted: boolean;
  onToggleMute: () => void;
  onSaveSlot: (slot: number) => void;
  onLoadSlot: (slot: number) => boolean;
  hasSlot: (slot: number) => boolean;
  onReset: (keepEndings: boolean) => void;
  onHome: () => void;
}) {
  const [toast, setToast] = useState<string | null>(null);
  const flash = (s: string) => {
    setToast(s);
    setTimeout(() => setToast(null), 2000);
  };

  return (
    <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app">
      <div className="px-4 pt-2 pb-2 flex items-center justify-between">
        <h1 className="text-[28px] font-bold tracking-tight">Settings</h1>
        <button type="button" onClick={onHome} className="text-sm font-medium text-[#0a84ff]">
          Done
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-2 space-y-5">
        {toast && (
          <div className="rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-3 py-2 text-xs text-emerald-200 text-center">
            {toast}
          </div>
        )}

        {/* Audio */}
        <div className="rounded-xl bg-[#1c1c1e] px-4 py-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-2.5 text-sm">
            {muted ? <VolumeX className="w-4 h-4 text-zinc-400" /> : <Volume2 className="w-4 h-4 text-[#0a84ff]" />}
            Sound & Ambience
          </span>
          <button
            type="button"
            onClick={onToggleMute}
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              muted ? 'bg-zinc-700 text-zinc-300' : 'bg-[#34c759] text-white'
            }`}
          >
            {muted ? 'Off' : 'On'}
          </button>
        </div>

        {/* Checkpoints (Sealed Rust Save Slots) */}
        <div className="space-y-1.5">
          <p className="text-[11px] uppercase tracking-wider text-zinc-400 px-2">
            Checkpoints (Rust Sealed)
          </p>
          <div className="rounded-xl bg-[#1c1c1e] divide-y divide-white/8 overflow-hidden">
            {[1, 2, 3].map((slot) => {
              const exists = hasSlot(slot);
              return (
                <div key={slot} className="px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Checkpoint {slot}</p>
                    <p className="text-[11px] text-zinc-500">{exists ? 'Tersimpan' : 'Kosong'}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        audio.playTap();
                        onSaveSlot(slot);
                        flash(`Checkpoint ${slot} disimpan`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0a84ff]/20 px-2.5 py-1.5 text-xs text-[#0a84ff]"
                    >
                      <Save className="w-3.5 h-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      disabled={!exists}
                      onClick={() => {
                        audio.playTap();
                        const ok = onLoadSlot(slot);
                        flash(ok ? `Checkpoint ${slot} dimuat` : 'Gagal memuat');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/10 disabled:opacity-30 px-2.5 py-1.5 text-xs text-white"
                    >
                      <Download className="w-3.5 h-3.5" /> Load
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Endings */}
        <div className="space-y-1.5">
          <p className="text-[11px] uppercase tracking-wider text-zinc-400 px-2 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            Endings ({view.endings.filter((e) => e.unlocked).length}/{view.endings.length})
          </p>
          <div className="rounded-xl bg-[#1c1c1e] divide-y divide-white/8 overflow-hidden">
            {view.endings.map((end) => (
              <div key={end.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-amber-400">{end.id}</p>
                  <p className="text-xs font-medium text-white">{end.title}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-600" />
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            audio.playTap();
            onReset(true);
            onHome();
          }}
          className="w-full rounded-xl bg-[#1c1c1e] text-[#ff453a] py-3 text-sm font-medium flex items-center justify-center gap-2 active:bg-white/10"
        >
          <RotateCcw className="w-4 h-4" /> Reset iPhone (Restart Story)
        </button>
      </div>
      <HomeBar onHome={onHome} />
    </div>
  );
}

/* ==================== 7. ACT 4 CLIMAX MODALS & ENDING ==================== */
export function ClimaxModal({
  view,
  onChoose,
  onSubmitPasscode,
}: {
  view: GameView;
  onChoose: (id: string) => void;
  onSubmitPasscode: (scope: 'notes' | 'ritual_box', code: string) => { ok: boolean; message: string };
}) {
  const [pin, setPin] = useState('');

  if (view.state.ritualBoxOpen) {
    const press = (d: string) => {
      if (pin.length >= 4) return;
      audio.playTap();
      const next = pin + d;
      setPin(next);
      if (next.length === 4) {
        onSubmitPasscode('ritual_box', next);
        setPin('');
      }
    };

    return (
      <div className="absolute inset-0 z-50 bg-black/92 backdrop-blur-2xl flex flex-col items-center justify-center px-7 text-center space-y-5 animate-ios-app">
        <Lock className="w-8 h-8 text-amber-400" />
        <div className="space-y-1.5">
          <p className="text-xs uppercase tracking-widest text-rose-400 font-bold">03:55 WIB · Kamar 09</p>
          <h2 className="text-lg font-bold text-white">Kotak Kayu Belakang Lemari</h2>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Pintu kamar bergetar hebat! Masukkan gembok 4 angka (Tahun tragedi + nomor kamar) untuk memutus kutukan.
          </p>
        </div>

        <div className="flex gap-3.5">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-3.5 w-3.5 rounded-full border border-amber-400 ${
                i < pin.length ? 'bg-amber-400' : 'bg-transparent'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-x-5 gap-y-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => press(d)}
              className="h-14 w-14 rounded-full bg-white/12 hover:bg-white/22 text-xl text-white"
            >
              {d}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => press('0')}
            className="h-14 w-14 rounded-full bg-white/12 hover:bg-white/22 text-xl text-white"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setPin((p) => p.slice(0, -1))}
            className="h-14 w-14 flex items-center justify-center text-zinc-300"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  if (view.state.escapeStarted) {
    return (
      <div className="absolute inset-0 z-50 bg-black/92 backdrop-blur-2xl flex flex-col items-center justify-center px-7 text-center space-y-5 animate-ios-app">
        <p className="text-xs uppercase tracking-widest text-rose-400 font-bold">03:54 WIB</p>
        <h2 className="text-lg font-bold text-white">Jendela Belakang Terbuka!</h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          Kamu menyambar tas dan melompat ke gang sempit sementara ketukan di pintu kamar makin menggila!
        </p>
        <div className="w-full space-y-2.5 pt-2">
          <button
            type="button"
            onClick={() => onChoose('c_escape_ok')}
            className="w-full rounded-xl bg-white text-black font-semibold text-xs py-3 px-4"
          >
            Lari terus keluar gerbang & lempar HP ke aspal jalan raya!
          </button>
          <button
            type="button"
            onClick={() => onChoose('c_escape_panic')}
            className="w-full rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 font-medium text-xs py-3 px-4"
          >
            Menoleh ke belakang ke arah jendela Kamar 09...
          </button>
        </div>
      </div>
    );
  }

  return null;
}

export function EndingOverlay({
  view,
  onReplay,
}: {
  view: GameView;
  onReplay: () => void;
}) {
  if (!view.activeEnding) return null;
  const isSecret = view.activeEnding.id === 'ENDING_1_SECRET';
  const endingImg = resolveEndingImage(view.activeEnding.id);

  return (
    <div className="absolute inset-0 z-50 bg-black/95 backdrop-blur-2xl flex flex-col justify-between p-6 text-center animate-ios-app overflow-y-auto no-scrollbar">
      <div className="my-auto space-y-4">
        <div className="w-full aspect-video rounded-2xl overflow-hidden border border-white/15 bg-zinc-950 shadow-2xl">
          <img
            src={endingImg}
            alt={view.activeEnding.title}
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <p className={`text-[11px] font-bold uppercase tracking-[0.22em] ${isSecret ? 'text-amber-400' : 'text-rose-400'}`}>
            {view.activeEnding.id}
          </p>
          <h2 className="text-xl font-bold text-white mt-1">{view.activeEnding.title}</h2>
        </div>
        <p className="text-xs leading-relaxed text-zinc-200 text-left bg-white/6 border border-white/10 rounded-2xl p-4">
          {view.activeEnding.text}
        </p>
        <p className="text-xs text-zinc-400">
          Ending Terbuka: {view.endings.filter((e) => e.unlocked).length} / {view.endings.length}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          audio.playTap();
          onReplay();
        }}
        className="mt-4 w-full rounded-2xl bg-white text-black font-semibold text-sm py-3 flex items-center justify-center gap-2 shrink-0"
      >
        <RotateCcw className="w-4 h-4" /> Main Lagi
      </button>
    </div>
  );
}
