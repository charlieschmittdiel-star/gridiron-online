# Online play (work in progress)

Gridiron Lab online: one player's browser **hosts** and runs the real game; friends **join** with a 4-letter room code,
send only their inputs, and draw what the host sends back. The connection is PeerJS (WebRTC, browser to browser). The
free public PeerJS server only introduces the browsers; the game data then goes directly between them. No game server.

| File | What it is |
|---|---|
| `net.js` | The connection: host a room, join by code, send messages, version check (`NET_PROTO`), ping, timeouts. Knows nothing about football. |
| `dot.html` + `dot.js` | **Milestone 0**, the connection test: up to 4 browsers move dots on a field. Shows ping, updates per second, a smoothing on/off switch and a "pretend extra lag" setting. |
| `vendor/peerjs.min.js` | PeerJS 1.5.5 (MIT, license next to it), kept here so the game does not depend on a CDN. |

None of this is part of the bundled game yet: `build/build.py` does not touch `online/`.

## Trying it

Open `online/dot.html` on two devices, press **Host a room** on one, type the code on the other (or open
`dot.html?join=CODE`). Move with WASD / the arrow keys, or hold a finger on the field.

The page must be served over the web (or `http://localhost`), not opened as a file.

## Rules for later work

- Bump `NET_PROTO` in `net.js` whenever a message changes shape, so old cached copies are told to refresh.
- The host never trusts a guest's message beyond "which way I want to go / what I pressed".
- `?broker=host:port` on the page address uses your own PeerJS server instead of the public one.
