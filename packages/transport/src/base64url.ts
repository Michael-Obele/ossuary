// Core owns the one implementation; transport re-exports it under the spec's names.
export { toBase64Url as encodeB64u, fromBase64Url as decodeB64u } from '@ossuary/core';
