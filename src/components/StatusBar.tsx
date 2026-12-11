import { Wifi } from 'lucide-react';

interface StatusBarProps {
  time: string;
  batteryPercent: number;
  onOpenControlCenter?: () => void;
}

export function StatusBar({ time, batteryPercent, onOpenControlCenter }: StatusBarProps) {
  const isLow = batteryPercent <= 20;

  return (
    <div className="relative z-30 flex items-center justify-between px-6 pt-3 pb-1 text-[14px] font-semibold tracking-tight text-white select-none">
      <span className="w-16 tabular-nums">{time}</span>

      <div className="w-28 h-6" />

      <button
        type="button"
        onClick={onOpenControlCenter}
        className="flex items-center justify-end gap-1.5 w-24 hover:opacity-80 active:opacity-60 transition-opacity"
        title="Buka Control Center"
        aria-label="Buka Control Center"
      >
        <div className="flex items-end gap-[1.5px] h-2.5">
          <span className="w-[2.5px] h-1 rounded-xs bg-white" />
          <span className="w-[2.5px] h-1.5 rounded-xs bg-white" />
          <span className="w-[2.5px] h-2 rounded-xs bg-white" />
          <span className="w-[2.5px] h-2.5 rounded-xs bg-white/35" />
        </div>
        <Wifi className="w-3.5 h-3.5" strokeWidth={2.4} />
        <div className="flex items-center gap-[1.5px]">
          <div className="relative w-[25px] h-[12.5px] rounded-[4px] border border-white/50 p-[1.5px] flex items-center">
            <div
              className={`h-full rounded-[2px] ${isLow ? 'bg-[#ff453a]' : 'bg-white'}`}
              style={{ width: `${Math.max(10, Math.min(100, batteryPercent))}%` }}
            />
          </div>
          <div className="w-[1.5px] h-1 rounded-r-xs bg-white/50" />
        </div>
      </button>
    </div>
  );
}
