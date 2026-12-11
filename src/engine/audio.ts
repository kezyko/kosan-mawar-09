import { resolveBgmUrl, resolveSfxUrls } from './assets';

/**
 * Real MP3/OGG Audio Controller (SKILL_FOUND_PHONE_GAME.md compliant).
 * ZERO synthesized Web Audio oscillator beeps — plays only authentic MP3 audio assets
 * from Visual & Audio (Google Flow Music & Google TTS).
 */
class AudioController {
  private muted = false;
  private bgmEl: HTMLAudioElement | null = null;
  private currentBgmKey: string | null = null;
  private voiceEl: HTMLAudioElement | null = null;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.bgmEl) {
      this.bgmEl.muted = muted;
      if (!muted && this.bgmEl.paused) {
        void this.bgmEl.play().catch(() => {});
      }
    }
    if (this.voiceEl) {
      this.voiceEl.muted = muted;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  private playFirstAvailable(urls: string[], volume: number, loop = false): HTMLAudioElement | null {
    if (this.muted || urls.length === 0 || typeof Audio === 'undefined') return null;
    const el = new Audio();
    el.volume = volume;
    el.loop = loop;
    el.muted = this.muted;

    let idx = 0;
    const tryNext = () => {
      if (idx >= urls.length) return;
      el.src = urls[idx++];
      void el.play().catch(() => {
        if (idx < urls.length) tryNext();
      });
    };
    el.onerror = () => {
      if (idx < urls.length) tryNext();
    };
    tryNext();
    return el;
  }

  playBgm(rawBgm?: string | null) {
    const urls = resolveBgmUrl(rawBgm);
    if (urls.length === 0) return;
    const key = urls[0];
    if (this.currentBgmKey === key && this.bgmEl) {
      if (!this.muted && this.bgmEl.paused) {
        void this.bgmEl.play().catch(() => {});
      }
      return;
    }
    this.stopBgm();
    this.currentBgmKey = key;
    this.bgmEl = this.playFirstAvailable(urls, 0.28, true);
  }

  stopBgm() {
    if (this.bgmEl) {
      this.bgmEl.pause();
      this.bgmEl.src = '';
      this.bgmEl = null;
      this.currentBgmKey = null;
    }
  }

  playStorySfx(rawSfx?: string | null) {
    if (this.muted || !rawSfx) return;
    const urls = resolveSfxUrls(rawSfx);
    if (urls.length > 0) {
      this.playFirstAvailable(urls, 0.55, false);
    }
  }

  playVoiceTrack(url: string) {
    this.stopVoiceTrack();
    if (this.muted || typeof Audio === 'undefined') return;
    const el = new Audio(url);
    el.volume = 0.85;
    el.muted = this.muted;
    this.voiceEl = el;
    void el.play().catch(() => {});
  }

  stopVoiceTrack() {
    if (this.voiceEl) {
      this.voiceEl.pause();
      this.voiceEl.src = '';
      this.voiceEl = null;
    }
  }

  // Subtle silent/real-asset UI hooks (NO synthesized oscillator beeps!)
  playTap() {
    // Intentionally silent unless sfx_puzzle_slide.mp3 is used in minigames
  }

  playSlide() {
    this.playStorySfx('sfx_puzzle_slide');
  }

  playError() {
    this.playStorySfx('sfx_glitch_vibrate');
  }

  playUnlock() {
    this.playStorySfx('sfx_chat_notif');
  }
}

export const audio = new AudioController();
