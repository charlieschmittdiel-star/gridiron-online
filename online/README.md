# Online play (work in progress)

Gridiron Lab online: one player's browser **hosts** and runs the real game; friends **join** with a 4-letter room code,
send only their inputs, and draw what the host sends back. The connection is PeerJS (WebRTC, browser to browser). The
free public PeerJS server only introduces the browsers; the game data then goes directly between them. No game server.

| File | What it is |
|---|---|
| `football.html` | **Milestones 1 and 2**, watch a friend's game or play it with them: the normal football page plus the online panel. Open it instead of `index.html`. |
| `watch.js` | Milestone 1: the host sends the game, a guest draws it (details below). |
| `p2.js` | Milestone 2: a guest plays as Player 2, through the game's own 2-player couch mode (details below). |
| `net.js` | The connection: host a room, join by code, send messages (big ones are cut into pieces), version check (`NET_PROTO`), ping, timeouts, the relay fallback and which path a connection took (`netVia`). Knows nothing about football. |
| `dot.html` + `dot.js` | **Milestone 0**, the connection test: up to 4 browsers move dots on a field. Shows ping, updates per second, a smoothing on/off switch and a "pretend extra lag" setting. |
| `vendor/peerjs.min.js` | PeerJS 1.5.5 (MIT, license next to it), kept here so the game does not depend on a CDN. |

The online code itself is not in the bundled game (`build/build.py` does not touch `online/`). The game only has the
way in: **Play online** in the sidebar, under Play (`onlinelink.js` in the root, bundled like every other script, with
its own switch on the Game features page, "Online link"). It opens `online/football.html`; on that page it opens the
online panel instead.

## Trying it

The page must be served over the web (or `http://localhost`), not opened as a file.

**Watch a game (milestone 1):** open `online/football.html` on two devices (or press **Play online** in the sidebar). On one, press **Online**, then **Host a room**,
and play as usual. On the other, press **Online**, type the code and press **Watch** (or open the invite link, which is
`online/football.html?join=CODE`). The panel at the top left shrinks to a small pill with its **–** button; click the
pill for the room details, the invite link, or Leave / Close room.

**Play together (milestone 2):** the watching friend presses **Play as Player 2** in the panel and takes the CPU team.
On offense: WASD / arrows move the QB (and the ball carrier), **1-5** throw to the receiver with that number over his
head, Space juke. On defense: WASD steers the defender nearest the ball (the "YOU" ring), **F** hit stick, Space juke.
Before the snap, pick the play from the bar at the bottom (or 1-9). The host snaps every play. On a phone, the game's
own stick and the bar's buttons do the same. Works in exhibition and season games, not in career mode (couch mode's
rule). One friend plays; anyone else in the room watches. **Just watch** (guest) or **Make them watch** (host) hands the
team back to the CPU.

**Connection test (milestone 0):** open `online/dot.html` on two devices, **Host a room** on one, type the code on the
other (or open `dot.html?join=CODE`). Move with WASD / the arrow keys, or hold a finger on the field.

Both need the access code as usual: the online panel sits under the access-code screens.

## Connecting: direct or through a relay

The browsers try every way to reach each other at once and keep the best that works: same network, direct across the
internet, and, when a router or firewall blocks both (school or work Wi-Fi, some phone networks), a **relay** (a TURN
server) that passes the data along. A relay adds a little ping but connects where nothing else does.

- **The panel says which**: next to each ping, "direct", "direct, same network" or "relayed" (amber; hover for what
  it means). It comes from the browser's own connection stats and is checked every few seconds.
- **The built-in relay** is PeerJS's free public one (UDP port 3478, tried over TCP too). It is shared and best-effort,
  and some strict networks block it.
- **A dependable relay**: get one from a TURN service (or run coturn) and put it in `NET_ICE_MINE` at the top of
  `net.js`; it is tried first. One on TCP port 443 (`turns:relay.example.com:443?transport=tcp`) gets through almost any
  firewall. Note that anything in the page is readable by anyone who opens it, so use a relay whose credentials you
  are fine sharing (most TURN services hand out limited or short-lived ones).
- **To try a relay without editing**: `?turn=turn:host:port&tu=USER&tp=PASSWORD` on the page address. `?relay=1` makes
  every connection use a relay (handy to test one). The host's **Invite link** carries these (and `?broker=`) along,
  since a friend needs the same settings.
- **When nothing gets through**, the friend is told "Found room CODE, but couldn't connect to it..." after 20 seconds
  (before, they waited without an answer), and can try again.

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
- Lists that only grow (the play-by-play, up to 400 lines) send just their new end (`{$a:[new lines], n:old length}`).
  If a guest ever finds its copy out of step it asks for everything again (`rs`).

### Pop-ups and sounds

Most of what pops up is drawn from `G` and `P` (the result banner, the crowd level and its voice, the scoreboard), so
the guest's own drawing makes it. A few things are started by the rules instead, and the guest does not run the rules.
For those, `watch.js` wraps the game functions in `GOL_FXN` (`sfx`, `sReact`, `ltShow`, `xBanner`, `xConf`, `puff`): when
the host calls one *outside of drawing* (calls made while drawing happen on the guest by themselves), the call is
noted and sent with the next update as `fx`, and the guest makes the same call when it shows that update. Only the
outermost call counts (`sfx('big')` plays an "ooh" itself). Players go as `{pid}` (a stat card only needs to know
who), text is cleaned, numbers are kept in range, and only those names (plus `shake`, a screen shake) are accepted.
The play-by-play line pops up on the guest when a new line arrives. Sound starts on the guest's first click or key.

### Instant replays

A play's recording (`P.rf`, a frame every frame) is far too big to send. Instead the guest **records the play itself**,
from what it shows, on the host's play clock (each update carries `rt`, the host's `P.rT`, which glides like the
positions). When the host starts a replay, `G.rp` goes as a short note (`golRpNote`: this play or the one before, and
the replay controls' speed, camera and pause), each update carries the host's playhead (`rpt`), and the guest plays
its own recording at that spot. So pausing, rewinding and speed follow the host. The host decides when a replay ends
(the guest's `rpEnd` does nothing); the guest's "any key to skip" note says whose replay it is. A replay of a play the
guest did not see (joined in the middle, or a highlight reel) shows "... is watching a replay" over the field instead.

## How Player 2 works (p2.js)

The game already has 2-player couch mode (`field2.js`): Player 2 runs the CPU team with I J K L, U (juke), O (hit stick)
and 6-0 (throw to receivers 1-5), and picks plays with the P2 buttons. Online, the host's game simply runs couch mode
and `p2.js` feeds the guest's input in where Player 2's keys would be:

- The guest sends where its stick points (`in`, when it changes and 4 times a second), button taps (`tap`: juke, hit,
  t1-t5) and play calls (`call`). The host checks all of it (numbers between -1 and 1, only known buttons, only plays in
  the current list, only from the one guest who is Player 2) and drops the stick after a second without news.
- The stick goes straight into couch mode's `p2in()`, so Player 2 can run in any direction, not just 8.
- A throw is held for up to 1.5 s, as if the key were held down: with "QBs look before throwing" on, the CPU team's QB
  (Player 2's) has to look at the receiver for about a third of a second before he can throw, so the first press only
  turns his eyes.
- Couch mode is switched on for the session only. If the host's settings get saved meanwhile, they are saved with the
  host's own couch-mode choice, and it is put back when Player 2 leaves or the room closes.
- On the guest, every key comes to the online code first (a little script in `football.html` runs ahead of the game's
  own key handlers, which would otherwise grab keys like F); none reach the guest's own game while watching.
- Each update tells a guest whether it is Player 2, whether couch mode is running, and (when they change) the plays it
  can pick. The guest draws a "YOU" ring on its player and numbers over its receivers, on top of the game's picture.

**Your own player moves at once** (`gp2Pred`). Everything else on a guest's screen is 110 ms in the past (the smoothing)
and the host hears the stick half a ping later, so without help Player 2's player would answer about 150-250 ms late.
On Player 2's screen only, their player (the one with the "YOU" ring, and the ball in his hands) is moved ahead: from
the newest place the host sent, as far as the stick takes him in the time the host is behind (the ping plus how old
that update is), turning and slowing the way couch mode moves him (`mv` in `game.js`). Each frame he moves with the
stick and is eased toward that spot, so a wrong guess (a tackle, a collision) fades out instead of jumping, and when
the play ends he glides back. Nothing of it goes to the host, whose game stays the only real one; replays record what
the host sent. In the test, with a 76 ms ping: the QB moves 33 ms after the key (217 ms without), and stops within a
few hundredths of a yard of where the host has him. Other people's players (and the ball in the air) still show 110 ms
plus half a ping late, which is what keeps them smooth.

**Not shown to guests:** the host's tutorial tips (they are about the host's controls), highlight reels, and whatever
the host does outside a football game (the Neighborhood, the career screens: the guest sees "... is in the menus").

## Testing

`build/online-test/` runs a host and guests in hidden browsers with a local PeerJS server (no internet needed):
`watch-test.js` checks watching (milestone 1), `fx-test.js` checks replays, pop-ups and sounds on the guest,
`p2-test.js` checks playing as Player 2 (milestone 2), `relay-test.js` checks the relay fallback and the "direct /
relayed" label with its own local relay (node-turn). See the top of each file for how to run them; `lib.js` is what
they share.

## Rules for later work

- Bump `NET_PROTO` in `net.js` whenever a message changes shape, so old cached copies are told to refresh.
- The host never trusts a guest's message beyond "which way I want to go / what I pressed / which play from the list".
- `?broker=host:port` on the page address uses your own PeerJS server instead of the public one.
- `football.html` is a copy of the built `index.html` (plus `<base href="../">`, the panel's styles and the online
  scripts). If the markup in `index.src.html` changes (outside the script list), copy the change here too.
- New per-frame values on players or `P` cost bandwidth for every guest. If one is only for looks, start its name with
  `_` (it is then never sent); if it is a countdown that runs below zero, add it to `GOL_TIMERS` in `watch.js`.
- A new game function that the *rules* call to show or play something (not the drawing) is not seen by guests until it
  is added to `GOL_FXN` and `GOL_FXF` in `watch.js`.
