import jsQR from 'jsqr';

const PX = 4; // pixels per module
const QUIET = 4; // quiet zone in modules

/** Draws the matrix as RGBA (black on white, with a quiet zone) and decodes it with jsqr. */
export function decodeMatrix(matrix: boolean[][]): string | null {
  const modules = matrix.length + QUIET * 2;
  const width = modules * PX;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < matrix.length; x++) {
      if (!matrix[y][x]) continue;
      for (let dy = 0; dy < PX; dy++) {
        for (let dx = 0; dx < PX; dx++) {
          const o = (((y + QUIET) * PX + dy) * width + (x + QUIET) * PX + dx) * 4;
          data[o] = data[o + 1] = data[o + 2] = 0;
        }
      }
    }
  }
  return jsQR(data, width, width)?.data ?? null;
}
