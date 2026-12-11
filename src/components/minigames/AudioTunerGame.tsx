import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Radio } from 'lucide-react';
import { audio } from '../../engine/audio';

interface AudioTunerGameProps {
  solved: boolean;
  onSolved: () => void;
}

const TARGET_FREQ = 68; // 0..100 scale -> displays as 98.4 MHz
const TARGET_GAIN = 42; // 0..100 scale -> displays as -12 dB

export function AudioTunerGame({ solved, onSolved }: AudioTunerGameProps) {
  const [freq, setFreq] = useState(solved ? TARGET_FREQ : 24);
  const [gain, setGain] = useState(solved ? TARGET_GAIN : 80);
  const [lockProgress, setLockProgress] = useState(solved ? 100 : 0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const dist = Math.hypot(freq - TARGET_FREQ, gain - TARGET_GAIN);
  const clarity = solved ? 100 : Math.max(0, Math.min(100, Math.round(100 - dist * 1.65)));
  const isLocked = solved || lockProgress >= 100;

  // Hold clarity >= 90% for ~1.1s to lock signal
  useEffect(() => {
    if (isLocked) return;
    const iv = window.setInterval(() => {
      setLockProgress((prev) => {
        if (clarity >= 90) {
          const next = Math.min(100, prev + 12);
          if (next >= 100) {
            audio.playUnlock();
            onSolved();
          }
          return next;
        }
        return Math.max(0, prev - 10);
      });
    }, 120);
    return () => window.clearInterval(iv);
  }, [clarity, isLocked, onSolved]);

  // 60fps 2D Canvas Oscilloscope
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let phase = 0;

    const render = () => {
      phase += 0.09;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle oscilloscope grid
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      // Target ghost wave
      ctx.strokeStyle = 'rgba(52, 199, 89, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x < w; x++) {
        const y = h / 2 + Math.sin(x * 0.045 + phase) * 20;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Player noisy signal wave
      const noiseAmp = (100 - clarity) * 0.34;
      const freqScale = 0.02 + (freq / 100) * 0.037;
      const waveAmp = 10 + (gain / 100) * 24;

      ctx.strokeStyle = clarity >= 90 ? '#34c759' : clarity >= 65 ? '#ffd60a' : '#ff453a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let x = 0; x < w; x++) {
        const jitter = (Math.random() - 0.5) * noiseAmp;
        const y = h / 2 + Math.sin(x * freqScale + phase) * waveAmp + jitter;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [freq, gain, clarity]);

  const mhz = (88 + (freq / 100) * 15.3).toFixed(1);

  return (
    <div className="rounded-2xl bg-[#16161c] border border-white/10 p-3.5 space-y-3 select-none">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-white flex items-center gap-1.5">
            {isLocked ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <Radio className="w-4 h-4 text-rose-400 animate-pulse" />
            )}
            Audio Frequency Tuner 2D
          </p>
          <p className="text-[11px] text-zinc-400">
            {isLocked
              ? 'Sinyal jernih terkunci! Rekaman Dinda siap diputar.'
              : 'Selaraskan gelombang agar suara Dinda bebas static.'}
          </p>
        </div>
        <span
          className={`text-xs font-mono font-bold tabular-nums ${
            clarity >= 90 ? 'text-emerald-400' : 'text-amber-300'
          }`}
        >
          {clarity}%
        </span>
      </div>

      {/* Live 2D Oscilloscope Canvas */}
      <div className="rounded-xl bg-black border border-white/10 overflow-hidden relative">
        <canvas ref={canvasRef} width={300} height={86} className="w-full h-[86px] block" />
        <div className="absolute bottom-1.5 right-2 text-[10px] font-mono text-zinc-400">
          {mhz} MHz
        </div>
        {!isLocked && lockProgress > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-zinc-800">
            <div
              className="h-full bg-emerald-400 transition-all duration-100"
              style={{ width: `${lockProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* Sliders */}
      {!isLocked && (
        <div className="space-y-2.5 pt-1">
          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-zinc-400">
              <span>Frekuensi Carrier</span>
              <span className="font-mono text-zinc-200">{mhz} MHz</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={freq}
              onChange={(e) => setFreq(Number(e.target.value))}
              className="w-full accent-[#0a84ff] cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-zinc-400">
              <span>Noise Filter / Gain</span>
              <span className="font-mono text-zinc-200">{gain - 54} dB</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={gain}
              onChange={(e) => setGain(Number(e.target.value))}
              className="w-full accent-[#ff453a] cursor-pointer"
            />
          </label>
        </div>
      )}
    </div>
  );
}
