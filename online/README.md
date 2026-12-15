# Online play (work in progress)

Gridiron Lab online: one player's browser **hosts** and runs the real game; friends **join** with a 4-letter room code,
send only their inputs, and draw what the host sends back. The connection is PeerJS (WebRTC, browser to browser). The
free public PeerJS server only introduces the browsers; the game data then goes directly between them. No game server.

| File | What it is |
|---|---|
| `football.html` | **Milestone 1**, watch a friend's game: the normal football page plus the online panel. Open it instead of `index.html`. |
| `watch.js` | Milestone 1's football part: the host sends the game, a guest draws it (details below). |
| `net.js` | The connection: host a room, join by code, send messages (big ones are cut into pieces), version check (`NET_PROTO`), ping, timeouts. Knows nothing about football. |
| `dot.html` + `dot.js` | **Milestone 0**, the connection test: up to 4 browsers move dots on a field. Shows ping, updates per second, a smoothing on/off switch and a "pretend extra lag" setting. |
| `vendor/peerjs.min.js` | PeerJS 1.5.5 (MIT, license next to it), kept here so the game does not depend on a CDN. |

None of this is part of the bundled game yet: `build/build.py` does not touch `online/`, and the game's own menu has no
link here yet.

## Trying it

The page must be served over the web (or `http://localhost`), not opened as a file.

**Watch a game (milestone 1):** open `online/football.html` on two devices. On one, press **Online**, then **Host a room**,
and play as usual. On the other, press **Online**, type the code and press **Watch** (or open the invite link, which is
`online/football.html?join=CODE`). The panel shrinks to a small pill at the top left; click it for the room details,
the invite link, or Leave / Close room.

**Connection test (milestone 0):** open `online/dot.html` on two devices, **Host a room** on one, type the code on the
other (or open `dot.html?join=CODE`). Move with WASD / the arrow keys, or hold a finger on the field.

Both need the access code as usual: the online panel sits under the access-code screens.

## How watching works (watch.js)

- **The host** plays the real game. 20 times a second it sends each guest what changed since the last update: the
  values of `G` (score, clock, down...), `P` (the play), every player on the field, the controlled defender (`cd`) and the
  selected receiver (`sel`). Player and ball positions are sent every time (when they moved). A new play or a new game
  sends everything. About 25 KB a second per guest.
- **The cast** goes once at the start and again with each new game: the host's career data for the players in this game
  (not the whole league) and the host's settings (`OPT`), so the guest sees the same uniforms, names and features.
- Links between objects stay links: a player inside another value (the ball carrier, a blocker's man) goes as `{$:'o3'}`
  (offense player 3; `d5` is defense, `r123` the career player with id 123, `G` and `P` themselves). So on the guest the
  ball carrier *is* that player, just like on the host.
- **The guest** switches its own game's rules off (`gameTick` is replaced) and draws the host's game with its own copy of
  the game's drawing code, so every visual extra works. It shows the game 110 ms in the past and glides players between
  updates. Its keys, clicks, menus and buttons are switched off while watching.
- **Nothing is saved on a guest's page while watching.** The host's career is loaded in place of the guest's, so saving
  is switched off (every `localStorage` write) until the page is closed. Leaving (or the host leaving) reloads the page,
  which brings back the guest's own game and career exactly as they were.
- Values the drawing works out by itself are not sent: names starting with `_`, `pbT`, `cv`, `rin` (the same list as the
  replay test in `build/replay`).

**Not shown to guests yet:** instant replays (the recording is too big to send 20 times a second; the guest keeps seeing
the field), the pop-ups the host's page makes when something happens (the play-by-play line, stat cards like "SACK",
tips), sounds, and whatever the host does outside a football game (the Neighborhood, the career screens: the guest sees
"... is in the menus").

## Testing

`build/online-test/watch-test.js` runs a host and a guest in two hidden browsers with a local PeerJS server (no internet
needed) and checks all of the above. See the top of that file for how to run it.

## Rules for later work

- Bump `NET_PROTO` in `net.js` whenever a message changes shape, so old cached copies are told to refresh.
- The host never trusts a guest's message beyond "which way I want to go / what I pressed".
- `?broker=host:port` on the page address uses your own PeerJS server instead of the public one.
- `football.html` is a copy of the built `index.html` (plus `<base href="../">`, the panel's styles and the online
  scripts). If the markup in `index.src.html` changes (outside the script list), copy the change here too.
- New per-frame values on players or `P` cost bandwidth for every guest. If one is only for looks, start its name with
  `_` (it is then never sent); if it is a countdown that runs below zero, add it to `GOL_TIMERS` in `watch.js`.
