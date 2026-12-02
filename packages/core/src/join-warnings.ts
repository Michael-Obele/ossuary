// What to say on screen for each way a join link or code can travel. From docs/ux-brief.md 5.3.
// Plain words, no dashes in prose. A code is a full key: whoever sees it can join.

export const JOIN_CHANNEL_WARNINGS = {
  inPerson: 'Show this only to the person joining.',
  privateChat: 'Send it in a private chat, one person only. Delete the message after.',
  sms: 'Text messages can be read by the phone company. Use this only if you trust that.',
  aloudOrPaper: 'Read it quietly. Tear up the paper after.',
  sameChannel:
    'Do not send this by the same way you will use to share records. For text message sharing, send this another way.'
} as const;

export type JoinChannel = keyof typeof JOIN_CHANNEL_WARNINGS;
