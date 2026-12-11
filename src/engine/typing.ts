/**
 * Realistic human typing & reading delay calculator.
 * Short message (~20 chars): ~1.5s–2.0s typing
 * Medium message (~80 chars): ~2.8s–3.8s typing
 * Long message (160+ chars): ~4.5s–6.0s typing
 */

export function calcReadDelayMs(prevText?: string): number {
  if (!prevText) return 750;
  // Natural pause while the other person reads your message before starting to type
  const base = 700 + Math.min(prevText.length * 14, 900);
  const jitter = Math.floor(Math.random() * 350);
  return base + jitter;
}

export function calcTypingDurationMs(text: string): number {
  const len = text.trim().length;
  // ~30-35ms per char, clamped between 1500ms (short) and 5800ms (long)
  const raw = 1150 + len * 28;
  const jitter = Math.floor(Math.random() * 450);
  return Math.max(1500, Math.min(5800, raw + jitter));
}
