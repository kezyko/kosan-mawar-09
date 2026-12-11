import { useRef, useState } from 'react';
import { Camera, Flashlight } from 'lucide-react';
import { WALLPAPER_LOCKSCREEN } from '../engine/assets';
import { audio } from '../engine/audio';

interface LockscreenProps {
  time: string;
  onUnlock: () => void;
}

export function Lockscreen({ time, onUnlock }: LockscreenProps) {
  const [dragY, setDragY] = useState(0);
  const [unlocking, setUnlocking] = useState(false);
  const startYRef = useRef<number | null>(null);

  const triggerUnlock = () => {
    if (unlocking) return;
    setUnlocking(true);
    audio.playUnlock();
    setDragY(-320);
    window.setTimeout(() => {
      onUnlock();
    }, 180);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (unlocking) return;
    startYRef.current = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (startYRef.current === null || unlocking) return;
    const delta = e.clientY - startYRef.current;
    if (delta < 0) {
      setDragY(Math.max(delta, -280));
    }
  };

  const handlePointerUp = () => {
    if (startYRef.current === null || unlocking) return;
    startYRef.current = null;
    if (dragY < -65) {
      triggerUnlock();
    } else {
      setDragY(0);
    }
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative flex-1 flex flex-col justify-between overflow-hidden select-none touch-none"
    >
      {/* Full-bleed Clean Lockscreen Wallpaper */}
      <img
        src={WALLPAPER_LOCKSCREEN}
        alt="Wallpaper Lockscreen"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-black/65 pointer-events-none" />

      {/* Draggable Lockscreen Layer — Clean, No Horror Spoiler Notification */}
      <div
        className="relative z-10 flex-1 flex flex-col justify-between px-5 pt-12 pb-5 transition-all duration-200 ease-out"
        style={{
          transform: `translateY(${dragY}px)`,
          opacity: Math.max(0, 1 + dragY / 300),
        }}
      >
        {/* Authentic iOS Clock */}
        <div className="text-center">
          <p className="text-[15px] font-medium text-white/90 drop-shadow">
            Kamis, 14 September
          </p>
          <h1 className="text-[78px] leading-[0.95] font-semibold tracking-tight text-white/95 drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] tabular-nums mt-1">
            {time}
          </h1>
        </div>

        {/* Bottom Controls: Flashlight, Swipe Up Prompt, Camera */}
        <div className="mt-auto space-y-4">
          <div className="flex items-center justify-between px-5">
            <button
              type="button"
              onClick={() => audio.playTap()}
              className="h-11 w-11 rounded-full bg-black/40 backdrop-blur-xl border border-white/15 flex items-center justify-center text-white active:scale-90 transition-transform"
              aria-label="Senter"
            >
              <Flashlight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={triggerUnlock}
              className="text-[12px] font-medium text-white/85 drop-shadow animate-pulse px-3 py-1"
            >
              Swipe up to open
            </button>
            <button
              type="button"
              onClick={() => audio.playTap()}
              className="h-11 w-11 rounded-full bg-black/40 backdrop-blur-xl border border-white/15 flex items-center justify-center text-white active:scale-90 transition-transform"
              aria-label="Kamera"
            >
              <Camera className="w-5 h-5" />
            </button>
          </div>
          <div className="flex justify-center">
            <div className="w-32 h-[4.5px] rounded-full bg-white/85" />
          </div>
        </div>
      </div>
    </div>
  );
}
