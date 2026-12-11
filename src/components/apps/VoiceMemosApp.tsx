import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Pause, Play, RotateCcw } from 'lucide-react';
import type { VoiceMemoItem } from '../../types/story';
import { audio } from '../../engine/audio';
import { VOICE_MEMO_AUDIO_URL } from '../../engine/assets';
import { AudioTunerGame } from '../minigames/AudioTunerGame';

interface VoiceMemosAppProps {
  memo?: VoiceMemoItem;
  solved: boolean;
  onSolved: () => void;
  onHome: () => void;
}

export function VoiceMemosApp({ memo, solved, onSolved, onHome }: VoiceMemosAppProps) {
  const [playing, setPlaying] = useState(false);
  const [sec, setSec] = useState(0);
  const timerRef = useRef<number | null>(null);
  const totalSec = 24;

  const title = memo?.title || 'Kamar 09 - 02.41 WIB (Static)';
  const timestamp = memo?.timestamp || 'Kemarin, 02:41 WIB';
  const rawText =
    memo?.rawTranscript || '[KRESEK STATIS BERAT]... jangan... [DESIS]... lemari... kode... [TERPUTUS]';
  const cleanText =
    memo?.cleanTranscript ||
    '"Oke... gue rekam ini cepet. Di belakang lemari baju, di bawah ubin retak ada kotak kayu pake gembok 4 angka. Kodenya: 9809."';

  useEffect(() => {
    if (playing) {
      if (solved) {
        audio.playVoiceTrack(VOICE_MEMO_AUDIO_URL);
      } else {
        audio.playStorySfx('sfx_radio_static');
      }
      timerRef.current = window.setInterval(() => {
        setSec((prev) => {
          if (prev + 1 >= totalSec) {
            setPlaying(false);
            audio.stopVoiceTrack();
            return totalSec;
          }
          if (prev + 1 === 10) audio.playStorySfx('sfx_door_knock_slow');
          if (prev + 1 === 17) audio.playStorySfx('sfx_glitch_vibrate');
          return prev + 1;
        });
      }, 1000);
    } else {
      audio.stopVoiceTrack();
      if (timerRef.current) window.clearInterval(timerRef.current);
    }
    return () => {
      audio.stopVoiceTrack();
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [playing, solved]);

  const displayTranscript = solved ? cleanText : rawText;

  return (
    <div className="flex-1 flex flex-col bg-black text-white overflow-hidden animate-ios-app">
      <div className="px-4 pt-2 pb-2 space-y-1 border-b border-white/10">
        <button
          type="button"
          onClick={() => {
            audio.playTap();
            setPlaying(false);
            onHome();
          }}
          className="inline-flex items-center text-[#0a84ff] text-sm font-medium"
        >
          <ChevronLeft className="w-5 h-5 -ml-1" /> Folders
        </button>
        <h1 className="text-[28px] font-bold tracking-tight">All Recordings</h1>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
        {/* Minigame 2: 2D Audio Frequency Tuner */}
        <AudioTunerGame solved={solved} onSolved={onSolved} />

        {/* Active Recording Card */}
        <div className="rounded-2xl bg-[#1c1c1e] p-4 space-y-4 border border-white/8">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-white truncate">{title}</h2>
              <p className="text-xs text-zinc-400">
                {timestamp} · {solved ? 'Jernih' : 'Penuh Static'}
              </p>
            </div>
            <span className="text-xs font-mono text-rose-400 tabular-nums shrink-0">
              00:{String(sec).padStart(2, '0')}
            </span>
          </div>

          {/* Animated Apple Voice Memos Waveform */}
          <div className="h-14 flex items-center justify-between gap-[3px] px-1">
            {Array.from({ length: 34 }).map((_, i) => {
              const progressIdx = Math.floor((sec / totalSec) * 34);
              const passed = i <= progressIdx;
              const baseH = 20 + ((i * 37) % 75);
              return (
                <span
                  key={i}
                  className={`flex-1 rounded-full transition-all duration-200 ${
                    passed ? 'bg-[#ff453a]' : 'bg-zinc-600/70'
                  }`}
                  style={{
                    height: `${playing && passed ? Math.min(100, baseH + 15) : baseH}%`,
                  }}
                />
              );
            })}
          </div>

          {/* Live Transcript Box */}
          <div className="rounded-xl bg-black/55 border border-white/8 p-3.5 min-h-[76px] flex items-center">
            <p className="whitespace-pre-line text-xs leading-relaxed text-zinc-200 italic">
              {displayTranscript}
            </p>
          </div>

          {/* Transport Controls */}
          <div className="flex items-center justify-center gap-7 pt-1">
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                setSec(0);
              }}
              className="text-zinc-400 hover:text-white"
              aria-label="Ulangi"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                if (sec >= totalSec) setSec(0);
                setPlaying((p) => !p);
              }}
              className="h-12 w-12 rounded-full bg-white text-black flex items-center justify-center active:scale-90 transition-transform"
              aria-label={playing ? 'Pause' : 'Play'}
            >
              {playing ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>
            <span className="w-5" />
          </div>
        </div>
      </div>

      {/* Iconic Bottom Record Bar */}
      <div className="shrink-0 bg-[#1c1c1e] border-t border-white/10 pt-3 pb-2 flex flex-col items-center gap-3">
        <div className="h-14 w-14 rounded-full border-[3px] border-white/80 p-1 flex items-center justify-center opacity-60">
          <span className="w-full h-full rounded-full bg-[#ff3b30]" />
        </div>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            onHome();
          }}
          className="w-32 h-[4.5px] rounded-full bg-white/45"
          aria-label="Home"
        />
      </div>
    </div>
  );
}
