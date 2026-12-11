import { useEffect, useRef, useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { audio } from '../../engine/audio';

interface QuickTimeSealGameProps {
  open: boolean;
  onSuccess: () => void;
  onFail: () => void;
}

export function QuickTimeSealGame({ open, onSuccess, onFail }: QuickTimeSealGameProps) {
  const [hits, setHits] = useState(0);
  const [cursor, setCursor] = useState(10);
  const [timeLeft, setTimeLeft] = useState(100);
  const [feedback, setFeedback] = useState<string | null>(null);
  const dirRef = useRef(1);
  const posRef = useRef(10);

  // Target sweet spot: 38%..62%
  const zoneStart = 38;
  const zoneEnd = 62;

  useEffect(() => {
    if (!open) {
      setHits(0);
      setTimeLeft(100);
      setFeedback(null);
      posRef.current = 10;
      return;
    }

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const speed = 95 + hits * 24;
      posRef.current += dirRef.current * speed * dt;
      if (posRef.current >= 96) {
        posRef.current = 96;
        dirRef.current = -1;
      } else if (posRef.current <= 4) {
        posRef.current = 4;
        dirRef.current = 1;
      }
      setCursor(posRef.current);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [open, hits]);

  useEffect(() => {
    if (!open) return;
    const iv = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 2) {
          window.clearInterval(iv);
          audio.playError();
          onFail();
          return 0;
        }
        return prev - 1.4;
      });
    }, 150);
    return () => window.clearInterval(iv);
  }, [open, onFail]);

  if (!open) return null;

  const handleStrike = () => {
    const pos = posRef.current;
    if (pos >= zoneStart && pos <= zoneEnd) {
      audio.playUnlock();
      const nextHits = hits + 1;
      setHits(nextHits);
      setFeedback(`Kunci ${nextHits}/3 berhasil ditahan!`);
      if (nextHits >= 3) {
        onSuccess();
      }
    } else {
      audio.playError();
      setFeedback('Meleset! Pintu bergetar keras!');
      setTimeLeft((t) => Math.max(5, t - 12));
    }
  };

  return (
    <div className="absolute inset-0 z-50 bg-black/92 backdrop-blur-2xl flex flex-col items-center justify-center px-6 text-center space-y-6 animate-ios-app select-none">
      <div className="space-y-1.5">
        <div className="mx-auto h-12 w-12 rounded-full bg-rose-600/20 border border-rose-500/45 flex items-center justify-center text-rose-400 animate-pulse">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-400">
          03:00 WIB · Pintu Kamar 09 Digedor!
        </p>
        <h2 className="text-xl font-bold text-white">Tahan Grendel Pintu (3×)</h2>
        <p className="text-xs text-zinc-400">
          Ketuk tombol saat indikator putih berada di dalam zona merah!
        </p>
      </div>

      {/* Seal progress dots */}
      <div className="flex items-center gap-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`h-8 w-8 rounded-full border flex items-center justify-center transition-all ${
              i < hits
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                : 'bg-white/5 border-white/15 text-zinc-600'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
          </div>
        ))}
      </div>

      {/* Quick-Time Timing Track */}
      <div className="w-full space-y-2">
        <div className="relative h-10 w-full rounded-xl bg-[#1c1c1e] border border-white/15 overflow-hidden">
          {/* Target Zone */}
          <div
            className="absolute inset-y-0 bg-rose-600/40 border-x-2 border-rose-400"
            style={{ left: `${zoneStart}%`, width: `${zoneEnd - zoneStart}%` }}
          />
          {/* Moving Cursor */}
          <div
            className="absolute top-1 bottom-1 w-2.5 -ml-1.25 rounded-full bg-white shadow-[0_0_12px_#ffffff]"
            style={{ left: `${cursor}%` }}
          />
        </div>

        {/* Remaining time bar */}
        <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
          <div
            className="h-full bg-rose-500 transition-all duration-150"
            style={{ width: `${timeLeft}%` }}
          />
        </div>
      </div>

      {feedback && <p className="text-xs font-medium text-amber-300">{feedback}</p>}

      <button
        type="button"
        onClick={handleStrike}
        className="w-full rounded-2xl bg-[#ff3b30] hover:bg-red-500 active:scale-95 text-white font-bold text-sm py-4 shadow-[0_0_30px_rgba(255,59,48,0.45)] transition-all"
      >
        TAHAN PINTU SEKARANG!
      </button>
    </div>
  );
}
