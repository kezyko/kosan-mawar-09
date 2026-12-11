import { useEffect, useState } from 'react';
import { Phone, PhoneOff } from 'lucide-react';
import { resolveAvatar, VOICE_CALL_AUDIO_URL } from '../engine/assets';
import { audio } from '../engine/audio';

interface IncomingCallOverlayProps {
  open: boolean;
  onFinish: () => void;
}

export function IncomingCallOverlay({ open, onFinish }: IncomingCallOverlayProps) {
  const [answered, setAnswered] = useState(false);
  const [sec, setSec] = useState(0);

  useEffect(() => {
    if (!open) {
      setAnswered(false);
      setSec(0);
      audio.stopVoiceTrack();
      return;
    }
    audio.playStorySfx('sfx_ringtone_horror_slow');
  }, [open]);

  useEffect(() => {
    if (!answered) return;
    audio.playVoiceTrack(VOICE_CALL_AUDIO_URL);
    audio.playStorySfx('sfx_door_knock_slow');
    const iv = window.setInterval(() => {
      setSec((s) => {
        if (s + 1 >= 6) {
          window.clearInterval(iv);
          audio.stopVoiceTrack();
          onFinish();
          return 6;
        }
        return s + 1;
      });
    }, 1000);
    return () => {
      audio.stopVoiceTrack();
      window.clearInterval(iv);
    };
  }, [answered, onFinish]);

  if (!open) return null;

  const avatar = resolveAvatar('unknown');

  return (
    <div className="absolute inset-0 z-50 bg-gradient-to-b from-[#1a0a10] via-[#0c0a0f] to-black backdrop-blur-3xl flex flex-col justify-between px-8 pt-16 pb-12 text-center animate-ios-app select-none">
      <div className="space-y-2">
        <p className="text-xs text-zinc-400 tracking-wide">
          {answered ? `00:0${sec}` : 'incoming call · Jakarta Selatan'}
        </p>
        <h2 className="text-[28px] font-semibold text-white tracking-tight">
          +62 813-0009-0909
        </h2>
        <p className="text-xs text-rose-400/90">
          {answered ? 'Terhubung — Kamar 09' : 'Kosan Mawar · Lantai 2'}
        </p>
      </div>

      <div className="my-auto flex flex-col items-center space-y-5">
        <div className="relative">
          <div className="h-28 w-28 rounded-full overflow-hidden border-2 border-rose-500/40 shadow-2xl">
            {avatar ? (
              <img src={avatar} alt="Caller" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-zinc-900" />
            )}
          </div>
          <span className="absolute inset-0 rounded-full border border-rose-500/40 animate-ping" />
        </div>

        {answered && (
          <div className="rounded-2xl bg-black/60 border border-rose-500/35 px-4 py-3 text-xs text-rose-100 leading-relaxed animate-horror-flicker">
            {sec < 3
              ? '(suara napas dingin tepat di depan pintu kamar...)'
              : '"buka pintunya... aku sudah di depan kamar 09..."'}
          </div>
        )}
      </div>

      {!answered ? (
        <div className="flex items-center justify-around">
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                onFinish();
              }}
              className="h-16 w-16 rounded-full bg-[#ff3b30] hover:bg-red-500 flex items-center justify-center text-white shadow-lg active:scale-90 transition-transform"
              aria-label="Decline"
            >
              <PhoneOff className="w-7 h-7" />
            </button>
            <span className="text-xs text-zinc-300">Decline</span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                setAnswered(true);
              }}
              className="h-16 w-16 rounded-full bg-[#34c759] hover:bg-emerald-500 flex items-center justify-center text-white shadow-lg active:scale-90 transition-transform animate-pulse"
              aria-label="Accept"
            >
              <Phone className="w-7 h-7" />
            </button>
            <span className="text-xs text-zinc-300">Accept</span>
          </div>
        </div>
      ) : (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              onFinish();
            }}
            className="h-16 w-16 rounded-full bg-[#ff3b30] flex items-center justify-center text-white shadow-lg active:scale-90 transition-transform"
            aria-label="End Call"
          >
            <PhoneOff className="w-7 h-7" />
          </button>
        </div>
      )}
    </div>
  );
}
