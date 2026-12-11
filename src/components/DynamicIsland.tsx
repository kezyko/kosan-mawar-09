import { Volume2, VolumeX } from 'lucide-react';

interface DynamicIslandProps {
  muted: boolean;
  onToggleMute: () => void;
}

export function DynamicIsland({ muted, onToggleMute }: DynamicIslandProps) {
  return (
    <div className="pointer-events-none absolute top-2.5 inset-x-0 z-40 flex justify-center">
      <div className="pointer-events-auto w-[108px] h-[30px] rounded-full bg-black border border-white/8 shadow-lg px-3 flex items-center justify-between">
        <span className="h-2.5 w-2.5 rounded-full bg-[#111118] ring-1 ring-white/10" />
        <button
          type="button"
          onClick={onToggleMute}
          className="text-zinc-500 hover:text-zinc-200 transition-colors"
          aria-label={muted ? 'Unmute' : 'Mute'}
          title={muted ? 'Nyalakan suara' : 'Bisukan suara'}
        >
          {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
        </button>
      </div>
    </div>
  );
}
