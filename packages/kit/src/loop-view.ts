// Pure helpers for the QR loop and the part grid, kept out of the components so Bun can test them.

export const QUIET_ZONE = 4;
export const MIN_FPS = 1;
export const MAX_FPS = 15;
export const BRIGHTNESS_HINT = 'Turn the screen brightness up';

/** One SVG path for every dark module, as horizontal runs. Includes the white border offset. */
export function matrixPath(matrix: readonly (readonly boolean[])[], quiet = QUIET_ZONE): string {
  const parts: string[] = [];
  matrix.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!row[x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < row.length && row[x]) x++;
      parts.push(`M${start + quiet} ${y + quiet}h${x - start}v1h${start - x}z`);
    }
  });
  return parts.join('');
}

/** Side length in modules including the quiet zone on both sides. */
export function viewSize(size: number, quiet = QUIET_ZONE): number {
  return size + quiet * 2;
}

export function clampFps(fps: number, fallback: number): number {
  const n = Number.isFinite(fps) ? Math.round(fps) : fallback;
  return Math.min(MAX_FPS, Math.max(MIN_FPS, n));
}

/** Text alternative and live label. `index` is 0-based; -1 means nothing shown yet. */
export function partLabel(index: number, total: number): string {
  if (total <= 0) return 'Nothing to send.';
  return `Sending part ${Math.max(index, 0) + 1} of ${total}`;
}

export function prefersReducedMotion(
  mq: Pick<Window, 'matchMedia'> | undefined = typeof window === 'undefined' ? undefined : window
): boolean {
  return mq?.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

export interface GridCell {
  part: number;
  filled: boolean;
  label: string;
}

/** One cell per part. `has(i)` says whether part i has been received. */
export function gridCells(total: number, has: (i: number) => boolean): GridCell[] {
  const n = Number.isInteger(total) && total > 0 ? total : 0;
  return Array.from({ length: n }, (_, i) => {
    const filled = has(i);
    return { part: i + 1, filled, label: `Part ${i + 1}: ${filled ? 'received' : 'waiting'}` };
  });
}

export function gridSummary(seen: number, total: number): string {
  if (total <= 0) return 'Waiting for the first part.';
  if (seen >= total) return `Got all ${total} parts.`;
  return `Got ${seen} of ${total}. Keep the camera on the code.`;
}
