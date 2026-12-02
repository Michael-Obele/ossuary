# Threat model

Ossuary has no server and no account. Devices in one Circle share one key, and every record travels in an encrypted packet by animated QR code, file or SMS text. The table below says what the design handles and what it does not. Four limits remain: a Circle member can forge changes, a lost or seized phone exposes its data, keys cannot be rotated, and a pairing QR, link or code seen by someone else can join a Circle.

| Threat                                          | Handled?                                                                                              |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Carrier, bystander or file host reads a packet  | Yes. AES-GCM with a circle key.                                                                       |
| Someone edits a packet in flight                | Yes. GCM tag fails; nothing applied.                                                                  |
| Replay of an old response                       | Harmless. Ops are idempotent and last-writer-wins by stamp.                                           |
| A packet from another circle                    | Rejected by circle tag, then by tag check.                                                            |
| A circle member forges ops                      | **No.** All key holders are trusted. No per-device signatures (non-goal).                             |
| A lost or seized phone                          | **No.** Data at rest in IndexedDB is not encrypted. Key rotation is not supported; make a new circle. |
| Clock set far in the future                     | Rejected beyond 24 hours (`clock-drift`).                                                             |
| A pairing QR, link or code seen by someone else | Not handled. Make a new circle.                                                                       |
