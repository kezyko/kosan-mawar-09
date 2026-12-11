/**
 * Maps story.json asset references to verified Visual & Audio deliverables in public/assets/.
 * All paths verified 1:1 against public/assets/ (zero 404s).
 */

export const WALLPAPER_LOCKSCREEN = './assets/backgrounds/wallpaper_lockscreen.webp';
export const WALLPAPER_HOMESCREEN = './assets/backgrounds/wallpaper_homescreen.webp';
export const CCTV_VIDEO_URL = './assets/videos/video_lorong_cctv.mp4';

const AVATAR_MAP: Record<string, string> = {
  dinda: './assets/characters/avatar_penghuni_lama.webp',
  bu_kos: './assets/characters/avatar_ibu_kos.webp',
  bu_ratna: './assets/characters/avatar_ibu_kos.webp',
  riko: './assets/characters/avatar_tetangga_08.webp',
  reno: './assets/characters/avatar_tetangga_08.webp',
  unknown: './assets/characters/avatar_nomor_asing.webp',
};

const ENDING_IMAGE_MAP: Record<string, string> = {
  ENDING_1_SECRET: './assets/images/endings/ending_secret.webp',
  ENDING_2_GOOD: './assets/images/endings/ending_escape.webp',
  ENDING_3_NEUTRAL: './assets/images/endings/ending_escape.webp',
  ENDING_4_TRAGIC: './assets/images/endings/ending_4.webp',
  ENDING_5_BAD_TRAPPED: './assets/images/endings/ending_5.webp',
  ENDING_6_BAD_BETRAYED: './assets/images/endings/ending_6.webp',
};

export function resolveAvatar(speakerId: string, rawPath?: string | null): string | null {
  if (AVATAR_MAP[speakerId]) return AVATAR_MAP[speakerId];
  if (rawPath) return `./${rawPath.replace(/^\.?\//, '').replace(/\.png$/i, '.webp')}`;
  return null;
}

export function resolveClueImage(rawPath: string): string {
  return `./${rawPath.replace(/^\.?\//, '').replace(/\.png$/i, '.webp')}`;
}

export function resolveEndingImage(endingId: string): string {
  return ENDING_IMAGE_MAP[endingId] || './assets/images/endings/ending_trapped.webp';
}

export function resolveBgmUrl(rawBgm?: string | null): string[] {
  if (!rawBgm) return [];
  const lower = rawBgm.toLowerCase();
  if (lower.includes('tension') || lower.includes('pulse')) {
    return ['./assets/audio/bgm_tension_pulse.mp3', './assets/audio/bgm_horror_loop.mp3'];
  }
  return ['./assets/audio/bgm_horror_loop.mp3'];
}

export function resolveSfxUrls(rawSfx?: string | null): string[] {
  if (!rawSfx) return [];
  const lower = rawSfx.toLowerCase();
  if (lower.includes('notif') || lower.includes('imessage')) {
    return ['./assets/audio/sfx_chat_notif.mp3'];
  }
  if (lower.includes('door') || lower.includes('knock') || lower.includes('rattle')) {
    return ['./assets/audio/sfx_door_knock_slow.mp3', './assets/audio/sfx_door_knock.mp3'];
  }
  if (lower.includes('ringtone') || lower.includes('call')) {
    return ['./assets/audio/sfx_ringtone_horror_slow.mp3', './assets/audio/sfx_glitch_vibrate.mp3'];
  }
  if (lower.includes('static') || lower.includes('radio')) {
    return ['./assets/audio/sfx_radio_static.mp3', './assets/audio/sfx_glitch_vibrate.mp3'];
  }
  if (lower.includes('slide') || lower.includes('puzzle')) {
    return ['./assets/audio/sfx_puzzle_slide.mp3'];
  }
  if (
    lower.includes('glitch') ||
    lower.includes('horror') ||
    lower.includes('jumpscare') ||
    lower.includes('whisper') ||
    lower.includes('heartbeat')
  ) {
    return ['./assets/audio/sfx_glitch_vibrate.mp3'];
  }
  return [];
}

// Verified paths matching public/assets/audio/ (zero 404)
export const VOICE_MEMO_AUDIO_URL = './assets/audio/sfx_voice_memo_dinda.mp3';
export const VOICE_CALL_AUDIO_URL = './assets/audio/sfx_radio_static.mp3';
