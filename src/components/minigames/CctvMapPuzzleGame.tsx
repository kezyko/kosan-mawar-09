import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Map as MapIcon,
  RotateCcw,
} from 'lucide-react';
import { audio } from '../../engine/audio';

interface Block {
  id: string;
  label: string;
  row: number;
  col: number;
  len: number;
  dir: 'h' | 'v';
  isTarget?: boolean;
  color: string;
}

const GRID = 6;

const INITIAL_BLOCKS: Block[] = [
  { id: 'target', label: '09', row: 2, col: 0, len: 2, dir: 'h', isTarget: true, color: 'bg-[#ff453a] text-white' },
  { id: 'b1', label: 'CCTV-1', row: 0, col: 2, len: 3, dir: 'v', color: 'bg-sky-600/85 text-white' },
  { id: 'b2', label: 'PINTU', row: 3, col: 1, len: 2, dir: 'h', color: 'bg-zinc-600 text-zinc-100' },
  { id: 'b3', label: 'CCTV-2', row: 1, col: 4, len: 3, dir: 'v', color: 'bg-amber-600/85 text-white' },
  { id: 'b4', label: 'LORONG', row: 4, col: 3, len: 3, dir: 'h', color: 'bg-zinc-600 text-zinc-100' },
  { id: 'b5', label: 'KMR-07', row: 0, col: 0, len: 2, dir: 'h', color: 'bg-zinc-700 text-zinc-200' },
];

interface CctvMapPuzzleGameProps {
  solved: boolean;
  onSolved: () => void;
}

export function CctvMapPuzzleGame({ solved, onSolved }: CctvMapPuzzleGameProps) {
  const [blocks, setBlocks] = useState<Block[]>(() => INITIAL_BLOCKS.map((b) => ({ ...b })));
  const [selectedId, setSelectedId] = useState<string>('target');
  const [moves, setMoves] = useState(0);

  const targetBlock = blocks.find((b) => b.isTarget)!;
  const isComplete = solved || targetBlock.col === 4;

  const isOccupied = (r: number, c: number, ignoreId: string) => {
    if (r < 0 || r >= GRID || c < 0 || c >= GRID) return true;
    return blocks.some((b) => {
      if (b.id === ignoreId) return false;
      for (let i = 0; i < b.len; i++) {
        const br = b.dir === 'v' ? b.row + i : b.row;
        const bc = b.dir === 'h' ? b.col + i : b.col;
        if (br === r && bc === c) return true;
      }
      return false;
    });
  };

  const moveSelected = (delta: -1 | 1) => {
    if (isComplete) return;
    const b = blocks.find((x) => x.id === selectedId);
    if (!b) return;

    const checkRow = b.dir === 'v' ? (delta > 0 ? b.row + b.len : b.row - 1) : b.row;
    const checkCol = b.dir === 'h' ? (delta > 0 ? b.col + b.len : b.col - 1) : b.col;

    if (isOccupied(checkRow, checkCol, b.id)) {
      audio.playError();
      return;
    }

    audio.playSlide();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(10);
    }
    const next = blocks.map((x) =>
      x.id === b.id
        ? {
            ...x,
            row: x.dir === 'v' ? x.row + delta : x.row,
            col: x.dir === 'h' ? x.col + delta : x.col,
          }
        : x,
    );
    setBlocks(next);
    setMoves((m) => m + 1);

    const nextTarget = next.find((x) => x.isTarget)!;
    if (nextTarget.col === 4) {
      audio.playUnlock();
      onSolved();
    }
  };

  const selectedBlock = blocks.find((b) => b.id === selectedId);

  return (
    <div className="rounded-2xl bg-[#16161c] border border-white/10 p-3.5 space-y-3 select-none">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-white flex items-center gap-1.5">
            {isComplete ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <MapIcon className="w-4 h-4 text-sky-400" />
            )}
            Denah Titik Buta CCTV (2D)
          </p>
          <p className="text-[11px] text-zinc-400">
            {isComplete
              ? 'Jalur aman dari Kamar 09 ke Tangga Darurat terbuka!'
              : 'Geser balok penghalang agar blok merah "09" mencapai EXIT →'}
          </p>
        </div>
        {!isComplete && (
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              setBlocks(INITIAL_BLOCKS.map((b) => ({ ...b })));
              setSelectedId('target');
              setMoves(0);
            }}
            className="p-1.5 rounded-lg bg-white/8 text-zinc-300 hover:text-white"
            title="Reset Denah"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 6x6 Interactive Floorplan Board */}
      <div className="relative aspect-square w-full max-w-[264px] mx-auto bg-black rounded-xl border border-white/15 p-1">
        {/* Background grid cells */}
        <div className="grid grid-cols-6 grid-rows-6 w-full h-full gap-1">
          {Array.from({ length: 36 }).map((_, i) => (
            <div key={i} className="rounded bg-white/[0.04]" />
          ))}
        </div>

        {/* Exit marker on Row 2 Right Edge */}
        <div
          className="absolute -right-1 top-[34%] h-[16%] px-1 rounded-l bg-emerald-500/80 text-[8px] font-bold text-black flex items-center"
          style={{ writingMode: 'vertical-rl' }}
        >
          EXIT
        </div>

        {/* Sliding Blocks */}
        {blocks.map((b) => {
          const isSel = b.id === selectedId && !isComplete;
          const cellPct = 100 / GRID;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                audio.playTap();
                setSelectedId(b.id);
              }}
              style={{
                top: `calc(${b.row * cellPct}% + 4px)`,
                left: `calc(${b.col * cellPct}% + 4px)`,
                width: `calc(${(b.dir === 'h' ? b.len : 1) * cellPct}% - 8px)`,
                height: `calc(${(b.dir === 'v' ? b.len : 1) * cellPct}% - 8px)`,
              }}
              className={`absolute rounded-lg font-mono text-[10px] font-bold flex items-center justify-center transition-all duration-150 shadow ${b.color} ${
                isSel ? 'ring-2 ring-white scale-[0.97] z-10' : 'opacity-90'
              }`}
            >
              {b.label}
            </button>
          );
        })}
      </div>

      {/* Crisp Mobile Controls for Selected Block */}
      {!isComplete && selectedBlock && (
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[11px] text-zinc-400">
            Dipilih: <strong className="text-white">{selectedBlock.label}</strong> · {moves} langkah
          </span>
          <div className="flex items-center gap-1.5">
            {selectedBlock.dir === 'h' ? (
              <>
                <button
                  type="button"
                  onClick={() => moveSelected(-1)}
                  className="h-9 w-11 rounded-lg bg-white/12 hover:bg-white/20 flex items-center justify-center text-white active:scale-90"
                  aria-label="Geser Kiri"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSelected(1)}
                  className="h-9 w-11 rounded-lg bg-white/12 hover:bg-white/20 flex items-center justify-center text-white active:scale-90"
                  aria-label="Geser Kanan"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => moveSelected(-1)}
                  className="h-9 w-11 rounded-lg bg-white/12 hover:bg-white/20 flex items-center justify-center text-white active:scale-90"
                  aria-label="Geser Atas"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSelected(1)}
                  className="h-9 w-11 rounded-lg bg-white/12 hover:bg-white/20 flex items-center justify-center text-white active:scale-90"
                  aria-label="Geser Bawah"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
