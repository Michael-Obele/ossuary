import {
  chunkOps,
  decodeRequest,
  decodeResponse,
  encodeRequest,
  type ChunkBody,
  type RequestBody
} from './codec';
import { open, seal, type Circle, type EnvelopeError } from './envelope';
import type { Replica } from './replica';
import { KIND_REQUEST } from './wire';

/** Authentic bytes whose body is not a valid request or chunk. */
export class BadBody extends Error {
  readonly code = 'BadBody';
  constructor() {
    super('The packet has the wrong content.');
    this.name = 'BadBody';
  }
}

export type PacketResult =
  | ({ ok: true; kind: 'request' } & RequestBody)
  | ({ ok: true; kind: 'response' } & ChunkBody)
  | { ok: false; error: EnvelopeError | BadBody };

/** One sealed request: who I am and what I hold. */
export async function makeRequest(
  replica: Replica,
  circle: Circle,
  sentAt: number = Date.now()
): Promise<Uint8Array> {
  const vv = await replica.versionVector();
  return seal(circle, KIND_REQUEST, encodeRequest(replica.deviceId, vv, sentAt));
}

/** Sealed chunks of every op the requester lacks. */
export async function makeResponse(
  replica: Replica,
  circle: Circle,
  request: Pick<RequestBody, 'vv'>,
  budget: number
): Promise<Uint8Array[]> {
  return chunkOps(circle, await replica.opsSince(request.vv), budget);
}

/** Never throws, whatever the bytes are. */
export async function readPacket(circle: Circle, bytes: unknown): Promise<PacketResult> {
  const opened = await open(circle, bytes);
  if (!opened.ok) return opened;
  if (opened.kind === KIND_REQUEST) {
    const r = decodeRequest(opened.body);
    return r ? { ok: true, kind: 'request', ...r } : { ok: false, error: new BadBody() };
  }
  const c = decodeResponse(opened.body);
  return c ? { ok: true, kind: 'response', ...c } : { ok: false, error: new BadBody() };
}
