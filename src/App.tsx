import { useCallback, useEffect, useRef, useState } from 'react';
import { KosanWasmBridge } from './engine/wasmBridge';
import { audio } from './engine/audio';
import type { ActiveApp, GameView, PushNotif } from './types/story';
import { StatusBar } from './components/StatusBar';
import { DynamicIsland } from './components/DynamicIsland';
import { ControlCenter } from './components/ControlCenter';
import { Lockscreen } from './components/Lockscreen';
import { HomeScreen } from './components/HomeScreen';
import { PushBanner } from './components/PushBanner';
import { IncomingCallOverlay } from './components/IncomingCallOverlay';
import { QuickTimeSealGame } from './components/minigames/QuickTimeSealGame';
import { MessagesApp } from './components/apps/MessagesApp';
import { VoiceMemosApp } from './components/apps/VoiceMemosApp';
import { MapsApp } from './components/apps/MapsApp';
import { PhoneApp } from './components/apps/PhoneApp';
import {
  CalendarApp,
  ClimaxModal,
  EndingOverlay,
  GmailApp,
  NotesApp,
  PhotosApp,
  RemindersApp,
  SafariApp,
  SettingsApp,
} from './components/apps/OtherApps';

const AUTOSAVE_KEY = 'km09_ios_autosave_v32';
const slotKey = (slot: number) => `km09_ios_slot_${slot}_v32`;

export function App() {
  const bridgeRef = useRef<KosanWasmBridge | null>(null);
  const [view, setView] = useState<GameView | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [activeApp, setActiveApp] = useState<ActiveApp>(null);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [ccOpen, setCcOpen] = useState(false);
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [incomingCallOpen, setIncomingCallOpen] = useState(false);
  const [sealGameOpen, setSealGameOpen] = useState(false);
  const [callShown, setCallShown] = useState(false);
  const [banner, setBanner] = useState<PushNotif | null>(null);
  const [fxClass, setFxClass] = useState('');
  const bannerTimerRef = useRef<number | null>(null);
  const delayedNotifRef = useRef<number | null>(null);

  const syncSideEffects = useCallback(
    (bridge: KosanWasmBridge, next: GameView, notifDelayMs = 0) => {
      try {
        localStorage.setItem(AUTOSAVE_KEY, bridge.exportSave());
      } catch {
        // ignore
      }

      if (next.state.unlockedPhone && next.state.currentBgm) {
        audio.playBgm(next.state.currentBgm);
      }
      if (notifDelayMs === 0 && next.state.lastSfx) {
        audio.playStorySfx(next.state.lastSfx);
      }
      if (notifDelayMs === 0 && next.state.lastFx === 'vibrate') {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate([80, 40, 80]);
        }
        setFxClass('animate-ios-shake');
        setTimeout(() => setFxClass(''), 400);
      } else if (
        next.state.lastFx === 'screen_flicker' ||
        next.state.lastFx === 'glitch_light' ||
        next.state.lastFx === 'glitch_heavy'
      ) {
        setFxClass('animate-horror-flicker');
        setTimeout(() => setFxClass(''), 850);
      }

      // Trigger dramatic Incoming Horror Call when Act 4 begins!
      if (next.state.act4Started && !callShown && !next.activeEnding) {
        setCallShown(true);
        setTimeout(() => setIncomingCallOpen(true), 700);
      }

      const notifs = bridge.consumeNotifs();
      if (notifs.length > 0) {
        const latest = notifs[notifs.length - 1];
        const showBanner = () => {
          setBanner(latest);
          audio.playStorySfx('sfx_chat_notif');
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            navigator.vibrate([60, 30, 60]);
          }
          if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
          bannerTimerRef.current = window.setTimeout(() => setBanner(null), 5500);
        };

        if (delayedNotifRef.current) window.clearTimeout(delayedNotifRef.current);
        if (notifDelayMs > 0) {
          delayedNotifRef.current = window.setTimeout(showBanner, notifDelayMs);
        } else {
          showBanner();
        }
      }
    },
    [callShown],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const bridge = await KosanWasmBridge.init('./wasm/kosan_engine.wasm');
        let initial = await bridge.loadEncryptedStory('./data/story.enc');
        const saved = localStorage.getItem(AUTOSAVE_KEY);
        if (saved) {
          try {
            initial = bridge.importSave(saved);
          } catch {
            localStorage.removeItem(AUTOSAVE_KEY);
          }
        }
        if (!cancelled) {
          bridgeRef.current = bridge;
          setView(initial);
          if (initial.state.act4Started) setCallShown(true);
        }
      } catch (err) {
        if (!cancelled) {
          setBootError(err instanceof Error ? err.message : 'Gagal memuat Rust WASM');
        }
      }
    })();

    return () => {
      cancelled = true;
      audio.stopBgm();
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      if (delayedNotifRef.current) window.clearTimeout(delayedNotifRef.current);
    };
  }, []);

  const handleUnlock = useCallback(() => {
    const bridge = bridgeRef.current;
    if (!bridge) return;
    const next = bridge.unlockPhone();
    setView(next);
    // Natural 5-second delay before the first Messages notification drops in on Home Screen
    syncSideEffects(bridge, next, 5000);
  }, [syncSideEffects]);

  const handleAppEvent = useCallback(
    (ev: string) => {
      const bridge = bridgeRef.current;
      if (!bridge) return;
      const next = bridge.appEvent(ev);
      setView(next);
      syncSideEffects(bridge, next);
    },
    [syncSideEffects],
  );

  const handleChoose = useCallback(
    (choiceId: string) => {
      const bridge = bridgeRef.current;
      if (!bridge) return;
      const next = bridge.choose(choiceId);
      setView(next);
      syncSideEffects(bridge, next);
    },
    [syncSideEffects],
  );

  const handleSubmitPasscode = useCallback(
    (scope: 'notes' | 'ritual_box', code: string) => {
      const bridge = bridgeRef.current;
      if (!bridge) return { ok: false, message: 'Engine belum siap' };
      const res = bridge.submitPasscode(scope, code);
      setView(res.view);
      syncSideEffects(bridge, res.view);
      return { ok: res.ok, message: res.message };
    },
    [syncSideEffects],
  );

  const handleTapBanner = useCallback((n: PushNotif) => {
    audio.playTap();
    setBanner(null);
    if (n.app === 'messages') {
      setActiveThreadId(n.threadId || null);
      setActiveApp('messages');
    } else if (n.app === 'notes') {
      setActiveApp('notes');
    } else if (n.app === 'gmail') {
      setActiveApp('gmail');
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audio.setMuted(next);
      return next;
    });
  }, []);

  const handleSaveSlot = useCallback((slot: number) => {
    const bridge = bridgeRef.current;
    if (!bridge) return;
    localStorage.setItem(slotKey(slot), bridge.exportSave());
  }, []);

  const handleLoadSlot = useCallback((slot: number) => {
    const bridge = bridgeRef.current;
    if (!bridge) return false;
    const token = localStorage.getItem(slotKey(slot));
    if (!token) return false;
    try {
      const next = bridge.importSave(token);
      setView(next);
      setActiveApp(null);
      localStorage.setItem(AUTOSAVE_KEY, token);
      return true;
    } catch {
      return false;
    }
  }, []);

  const hasSlot = useCallback((slot: number) => Boolean(localStorage.getItem(slotKey(slot))), []);

  const handleReset = useCallback((keepEndings: boolean) => {
    const bridge = bridgeRef.current;
    if (!bridge) return;
    if (delayedNotifRef.current) window.clearTimeout(delayedNotifRef.current);
    const next = bridge.reset(keepEndings);
    setView(next);
    setActiveApp(null);
    setActiveThreadId(null);
    setBanner(null);
    setCallShown(false);
    setIncomingCallOpen(false);
    localStorage.setItem(AUTOSAVE_KEY, bridge.exportSave());
  }, []);

  if (bootError) {
    return (
      <div className="h-full w-full flex items-center justify-center p-6 bg-[#050507] text-center">
        <p className="text-xs text-rose-400">{bootError}</p>
      </div>
    );
  }

  if (!view) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[#050507]">
        <div className="h-6 w-6 rounded-full border-2 border-zinc-800 border-t-white animate-spin" />
      </div>
    );
  }

  return (
    <main className="h-full w-full bg-[#09090b] flex items-center justify-center sm:p-4 overflow-hidden">
      {/* Flashlight ambient beam */}
      {flashlightOn && (
        <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_15%,rgba(255,255,245,0.22),transparent_55%)] z-0" />
      )}

      {/* iPhone 16 Pro Titanium Bezel Container */}
      <div className="relative flex items-center justify-center w-full h-full sm:w-auto sm:h-auto">
        {/* Physical Side Buttons (Desktop only) */}
        <div className="hidden sm:block absolute -left-[3px] top-[120px] w-[3px] h-7 rounded-l bg-zinc-600" />
        <div className="hidden sm:block absolute -left-[3px] top-[170px] w-[3px] h-12 rounded-l bg-zinc-600" />
        <div className="hidden sm:block absolute -left-[3px] top-[232px] w-[3px] h-12 rounded-l bg-zinc-600" />
        <div className="hidden sm:block absolute -right-[3px] top-[195px] w-[3px] h-16 rounded-r bg-zinc-600" />

        <div className="sm:p-[5px] sm:rounded-[56px] sm:ios-bezel w-full h-full sm:w-auto sm:h-auto">
          <div
            className={`relative w-full h-full sm:w-[376px] sm:h-[792px] sm:max-h-[94vh] sm:rounded-[51px] bg-black flex flex-col overflow-hidden ${fxClass}`}
          >
            <StatusBar
              time={view.state.time}
              batteryPercent={view.state.battery}
              onOpenControlCenter={() => {
                audio.playTap();
                setCcOpen(true);
              }}
            />
            <DynamicIsland muted={muted} onToggleMute={handleToggleMute} />

            <PushBanner notif={banner} onTap={handleTapBanner} onDismiss={() => setBanner(null)} />

            {!view.state.unlockedPhone ? (
              <Lockscreen time={view.state.time} onUnlock={handleUnlock} />
            ) : activeApp === null ? (
              <HomeScreen
                view={view}
                onOpenApp={(app) => {
                  setActiveThreadId(null);
                  setActiveApp(app);
                }}
              />
            ) : activeApp === 'messages' ? (
              <MessagesApp
                view={view}
                initialThreadId={activeThreadId}
                onReadThread={(tid) => handleAppEvent(`read_thread:${tid}`)}
                onChoose={handleChoose}
                onHome={() => setActiveApp(null)}
              />
            ) : activeApp === 'notes' ? (
              <NotesApp
                view={view}
                onSubmitPasscode={handleSubmitPasscode}
                onHome={() => setActiveApp(null)}
              />
            ) : activeApp === 'photos' ? (
              <PhotosApp
                view={view}
                onInspectPhoto={(pid) => handleAppEvent(`inspect:${pid}`)}
                onSolvedPhotoPuzzle={() => handleAppEvent('minigame:photo_solved')}
                onHome={() => setActiveApp(null)}
              />
            ) : activeApp === 'calendar' ? (
              <CalendarApp
                view={view}
                onInspect={() => handleAppEvent('inspect:calendar')}
                onHome={() => setActiveApp(null)}
              />
            ) : activeApp === 'reminders' ? (
              <RemindersApp
                view={view}
                onInspect={() => handleAppEvent('inspect:reminders')}
                onHome={() => setActiveApp(null)}
              />
            ) : activeApp === 'gmail' ? (
              <GmailApp
                view={view}
                onInspect={() => handleAppEvent('inspect:gmail')}
                onHome={() => setActiveApp(null)}
              />
            ) : activeApp === 'safari' ? (
              <SafariApp
                view={view}
                onInspect={() => handleAppEvent('inspect:safari')}
                onSolvedCctv={() => handleAppEvent('minigame:cctv_solved')}
                onHome={() => setActiveApp(null)}
              />
            ) : activeApp === 'voicememos' ? (
              <VoiceMemosApp
                memo={view.appsData.voiceMemos?.[0]}
                solved={Boolean(view.state.flags.minigame_audio_solved)}
                onSolved={() => handleAppEvent('minigame:audio_solved')}
                onHome={() => setActiveApp(null)}
              />
            ) : activeApp === 'maps' ? (
              <MapsApp
                view={view}
                onSolvedCctv={() => handleAppEvent('minigame:cctv_solved')}
                onHome={() => setActiveApp(null)}
              />
            ) : activeApp === 'phone' ? (
              <PhoneApp onHome={() => setActiveApp(null)} />
            ) : (
              <SettingsApp
                view={view}
                muted={muted}
                onToggleMute={handleToggleMute}
                onSaveSlot={handleSaveSlot}
                onLoadSlot={handleLoadSlot}
                hasSlot={hasSlot}
                onReset={handleReset}
                onHome={() => setActiveApp(null)}
              />
            )}

            <ControlCenter
              open={ccOpen}
              muted={muted}
              flashlightOn={flashlightOn}
              onToggleMute={handleToggleMute}
              onToggleFlashlight={() => setFlashlightOn((v) => !v)}
              onOpenSettings={() => setActiveApp('settings')}
              onClose={() => setCcOpen(false)}
            />

            <IncomingCallOverlay
              open={incomingCallOpen}
              onFinish={() => {
                setIncomingCallOpen(false);
                if (!view.state.flags.minigame_seal_solved) {
                  setSealGameOpen(true);
                } else {
                  setActiveThreadId('bu_kos');
                  setActiveApp('messages');
                }
              }}
            />

            <QuickTimeSealGame
              open={sealGameOpen}
              onSuccess={() => {
                setSealGameOpen(false);
                handleAppEvent('minigame:seal_solved');
                setActiveThreadId('bu_kos');
                setActiveApp('messages');
              }}
              onFail={() => {
                setSealGameOpen(false);
                handleAppEvent('minigame:seal_failed');
                setActiveThreadId('bu_kos');
                setActiveApp('messages');
              }}
            />

            <ClimaxModal
              view={view}
              onChoose={handleChoose}
              onSubmitPasscode={handleSubmitPasscode}
            />
            <EndingOverlay view={view} onReplay={() => handleReset(true)} />
          </div>
        </div>
      </div>
    </main>
  );
}

export default App;
