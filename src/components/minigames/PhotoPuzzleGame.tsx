import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { audio } from '../../engine/audio';

interface PhotoPuzzleGameProps {
  solved: boolean;
  onSolved: () => void;
}

// Guaranteed interesting scrambled order (0..8)
const INITIAL_TILES = [4, 0, 2, 7, 1, 5, 3, 8, 6];

// Atmospheric clues drawn on each of the 9 torn mirror fragments
const TILE_LABELS: Record<number, { glyph: string; sub?: string; tint: string }> = {
  0: { glyph: '⌜', sub: 'embun', tint: 'from-slate-800 to-slate-900' },
  1: { glyph: '—', sub: 'retak', tint: 'from-slate-700 to-slate-900' },
  2: { glyph: '⌝', sub: 'kaca', tint: 'from-slate-800 to-zinc-950' },
  3: { glyph: '1', sub: 'kiri', tint: 'from-rose-950/80 to-slate-900' },
  4: { glyph: '4 0', sub: 'tengah', tint: 'from-rose-950/90 to-zinc-950' },
  5: { glyph: '9', sub: 'kanan', tint: 'from-rose-950/80 to-slate-900' },
  6: { glyph: '⌞', sub: 'wastafel', tint: 'from-zinc-900 to-black' },
  7: { glyph: '· · ·', sub: 'kamar 09', tint: 'from-zinc-800 to-black' },
  8: { glyph: '⌟', sub: '03:08', tint: 'from-zinc-900 to-black' },
};

export function PhotoPuzzleGame({ solved, onSolved }: PhotoPuzzleGameProps) {
  const [tiles, setTiles] = useState<number[]>(() =>
    solved ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [...INITIAL_TILES],
  );
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);

  const correctCount = useMemo(
    () => tiles.reduce((acc, val, idx) => acc + (val === idx ? 1 : 0), 0),
    [tiles],
  );
  const isComplete = solved || correctCount === 9;

  const handleTileTap = (idx: number) => {
    if (isComplete) return;
    audio.playTap();
    if (selectedIdx === null) {
      setSelectedIdx(idx);
      return;
    }
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }

    const next = [...tiles];
    [next[selectedIdx], next[idx]] = [next[idx], next[selectedIdx]];
    setTiles(next);
    setSelectedIdx(null);
    setMoves((m) => m + 1);
    audio.playSlide();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(10);
    }

    if (next.every((val, i) => val === i)) {
      audio.playUnlock();
      onSolved();
    }
  };

  return (
    <div className="rounded-2xl bg-[#16161c] border border-white/10 p-3.5 space-y-3 select-none">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-white flex items-center gap-1.5">
            {isComplete ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-400" />
            )}
            Pulihkan Foto Cermin (3×3)
          </p>
          <p className="text-[11px] text-zinc-400">
            {isComplete
              ? 'Foto utuh! Angka di embun kaca jelas terbaca: 1409'
              : 'Ketuk 2 potongan foto untuk menukar posisinya.'}
          </p>
        </div>
        {!isComplete && (
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              setTiles([...INITIAL_TILES]);
              setSelectedIdx(null);
              setMoves(0);
            }}
            className="p-1.5 rounded-lg bg-white/8 text-zinc-300 hover:text-white"
            title="Acak ulang"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 3x3 Torn Photo Grid */}
      <div className="grid grid-cols-3 gap-1.5 aspect-square w-full max-w-[270px] mx-auto bg-black/70 p-1.5 rounded-xl border border-white/10">
        {tiles.map((tileId, idx) => {
          const meta = TILE_LABELS[tileId];
          const isSelected = selectedIdx === idx;
          const inPlace = tileId === idx;
          return (
            <button
              key={`${idx}-${tileId}`}
              type="button"
              onClick={() => handleTileTap(idx)}
              className={`relative rounded-lg bg-gradient-to-br ${meta.tint} flex flex-col items-center justify-center transition-all duration-150 ${
                isSelected
                  ? 'ring-2 ring-amber-400 scale-[0.95]'
                  : inPlace && isComplete
                    ? 'ring-1 ring-emerald-400/50'
                    : 'border border-white/10 hover:border-white/25'
              }`}
            >
              <span
                className={`font-mono font-bold tracking-widest ${
                  tileId >= 3 && tileId <= 5
                    ? 'text-xl text-rose-100 drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]'
                    : 'text-sm text-zinc-400'
                }`}
              >
                {meta.glyph}
              </span>
              {meta.sub && (
                <span className="text-[8.5px] text-zinc-500 uppercase tracking-wider mt-0.5">
                  {meta.sub}
                </span>
              )}
              <span className="absolute top-1 left-1.5 text-[8px] font-mono text-white/25">
                {tileId + 1}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-zinc-400 px-1">
        <span>Cocok: {correctCount}/9</span>
        <span>Langkah: {moves}</span>
      </div>
    </div>
  );
}
