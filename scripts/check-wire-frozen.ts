// Hash guard for the frozen wire constants. Verify runs it on every pass, because Kiro may
// not fire the Freeze_Hook for a sub-agent's tool calls.
import { mkdir } from 'node:fs/promises';

const WIRE = 'packages/core/src/wire.ts';
const RECORD = '.kiro/wire.sha256';
const UNFREEZE = '.kiro/unfreeze';
const HEX_LINE = /^[0-9a-f]{64}$/;

export type WireStatus = 'pass' | 'fail' | 'skip';
export type WireVerdict = { status: WireStatus; message: string };

export function sha256Hex(bytes: Uint8Array): string {
  const hasher = new Bun.CryptoHasher('sha256');
  hasher.update(bytes);
  return hasher.digest('hex');
}

// Every path is relative to the current directory, so a test can run this in a temp folder.
export async function checkWireFrozen(): Promise<WireVerdict> {
  const wire = Bun.file(WIRE);
  if (!(await wire.exists())) {
    return { status: 'skip', message: `${WIRE} does not exist yet` };
  }
  const current = sha256Hex(new Uint8Array(await wire.arrayBuffer()));

  const record = Bun.file(RECORD);
  if (!(await record.exists())) {
    await mkdir('.kiro', { recursive: true });
    await Bun.write(RECORD, `${current}\n`);
    return { status: 'pass', message: `recorded ${current} in ${RECORD}` };
  }

  const recorded = (await record.text()).trim().toLowerCase();
  if (!HEX_LINE.test(recorded)) {
    return { status: 'fail', message: `${RECORD} must hold one SHA-256 hex line` };
  }
  if (recorded === current) {
    return { status: 'pass', message: `${WIRE} matches ${current}` };
  }
  if (await Bun.file(UNFREEZE).exists()) {
    return {
      status: 'pass',
      message: `${WIRE} changed inside an unfreeze window, from ${recorded} to ${current}`
    };
  }
  return {
    status: 'fail',
    message: `${WIRE} changed without ${UNFREEZE}. Current SHA-256 ${current}, recorded ${recorded}. Restore the file, or follow rule 3 in .kiro/steering/invariants.md.`
  };
}

if (import.meta.main) {
  const verdict = await checkWireFrozen();
  console.log(`wire-freeze ${verdict.status}: ${verdict.message}`);
  process.exit(verdict.status === 'fail' ? 1 : 0);
}
