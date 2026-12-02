// Each app.html draws a still first frame (name and a quiet bar) so there is no blank flash.
// The app takes it away once it can show something of its own.
export const BOOT_ID = 'boot';

/** A frame stuck for this long would hide a real problem, so it goes anyway. */
export const BOOT_LIMIT_MS = 6000;

export function removeBootFrame(
  doc: Pick<Document, 'getElementById'> | undefined = globalThis.document
): boolean {
  const el = doc?.getElementById(BOOT_ID);
  if (!el) return false;
  el.remove();
  return true;
}
