// Frozen wire constants, from docs/protocol.md. A hook and a hash guard block edits.
// Change one only with a protocol version bump (see .kiro/steering/invariants.md rule 3).

/** Op size cap, JSON bytes (section 2). */
export const MAX_OP_BYTES = 300;
/** Remote stamps further ahead than this are rejected as clock-drift (section 3). */
export const MAX_DRIFT_MS = 24 * 60 * 60 * 1000;

/** Record key alphabet and length (section 2). */
export const ID_ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz';
export const RECORD_KEY_LENGTH = 12;
/** deviceId: 4 random bytes, 8 hex chars. bundleId: 8 hex chars. */
export const DEVICE_ID_BYTES = 4;
export const DEVICE_ID_HEX_LENGTH = 8;
export const BUNDLE_ID_HEX_LENGTH = 8;
export const CIRCLE_ID_BYTES = 8;
export const CIRCLE_KEY_BYTES = 32;

/** Collection and field names; reserved collections start with `_` (section 2). */
export const NAME_PATTERN = /^[a-z][a-zA-Z0-9_]{0,23}$/;
export const DELETE_FIELD = '$del';

/** Envelope layout (section 5). */
export const MAGIC = 0x4f;
export const VERSION = 0x01;
export const KIND_REQUEST = 1;
export const KIND_RESPONSE = 2;
export const FLAG_DEFLATE = 0b1;
export const CIRCLE_TAG_BYTES = 4;
export const NONCE_BYTES = 12;
export const GCM_TAG_BYTES = 16;
export const HEADER_BYTES = 8; // bytes 0 to 7, also the associated data
export const ENVELOPE_OVERHEAD_BYTES = 36;

/** Transport budgets, max sealed bytes per chunk (section 6). */
export const BUDGET_QR = 600;
export const BUDGET_QR_SMALL = 300;
export const BUDGET_QR_LARGE = 900;
export const BUDGET_SMS = 700;
export const BUDGET_FILE = 65536;

/** Default and allowed QR frame rates (section 6). */
export const FPS_QR = 8;
export const FPS_QR_SMALL = 6;
export const FPS_QR_LARGE = 10;
export const FPS_MIN = 2;
export const FPS_MAX = 15;
export const QR_MAX_VERSION = 20;

/** Text forms (sections 6.1, 6.3). */
export const QR_PREFIX = 'OS1:';
export const SMS_PREFIX = 'OSS1.';
export const TEXT_SUFFIX = '.';
export const SMS_PART_CHARS = 153;
export const SMS_MAX_CHUNKS_PER_SEND = 10;

/** File container (section 6.2): "OSSF", then version 1. */
export const FILE_MAGIC = [0x4f, 0x53, 0x53, 0x46] as const;
export const FILE_VERSION = 0x01;
export const FILE_EXTENSION = '.ossuary';
export const FILE_MIME = 'application/octet-stream';

/** Pairing link (section 7). */
export const PAIRING_PREFIX = 'v1.';
export const PAIRING_NAME_MAX_BYTES = 24;
