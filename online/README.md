# Online play (work in progress)

Gridiron Lab, Hardwood Lab and Pitch Lab online: one player's browser **hosts** and runs the real game; friends **join** with a 4-letter room code,
send only their inputs, and draw what the host sends back. The connection is PeerJS (WebRTC, browser to browser). The
free public PeerJS server only introduces the browsers; the game data then goes directly between them. No game server.

| File | What it is |
|---|---|
| `franchise.html` | **Online franchise** (football): a league with friends. See the next section. |
| `football.html` | **Milestones 1-3**, watch a friend's game or play it with them: the normal football page plus the online panel. Now the page for games between two people of a league. |
| `hoops.html`, `soccer.html` | **Hardwood Lab and Pitch Lab online**: watch a friend's game or play it as Player 2. Made by `build/online-pages.py` from the built game pages (don't edit by hand). |
| `hoops-league.html`, `soccer-league.html` | **Online franchise** for Hardwood Lab and Pitch Lab. Also made by `build/online-pages.py`. See "Online franchise (basketball and soccer)". |
| `court.js` | Basketball and soccer, watching: the host sends the game, a guest draws it (details under "Hardwood Lab and Pitch Lab" below). Football's `watch.js`, for the two "court" games. |
| `cp2.js` | Basketball and soccer, Player 2: the seat, the stick, and their own player moving at once. |
| `cview.js` | Basketball and soccer: both players get the game's own normal screen. The host turns the game around for Player 2 and runs what they do with the game's own functions, the way `p2view.js` does for football (details below). |
| `cvhoops.js`, `cvsoccer.js` | What `cview.js` needs to know about each game: which values belong to a side or a person, and the rules that have to run on the right person's side. |
| `clobby.js` | Basketball and soccer: the lobby for friendlies. |
| `watch.js` | Milestone 1: the host sends the game, a guest draws it (details below). |
| `p2.js` | Milestones 2 and 3: a guest plays as Player 2 and runs their own team. The seat, the questions the game asks them, the CPU's calls that are off, and their own player moving at once (details below). |
| `p2view.js` | Player 2's screen is a normal game: the host turns the game around for them, and carries out what they do with the game's own functions (details below). |
| `rejoin.js` | Getting back in after a dropped connection: the guest's page rejoins by itself, the host keeps Player 2's seat for 30 seconds. All three games. |
| `lobby.js` | The lobby: an online friendly, where Player 2 picks a team and presses Ready and the host starts it. It doesn't count toward the host's season. |
| `social.js` | Quick chat (set lines and emoji), "X joined / left / is back" notes, and the host's "Even out lag" switch. All three games. |
| `net.js` | The connection: host a room, join by code, send messages (big ones are cut into pieces), version check (`NET_PROTO`), ping, timeouts, the relay fallback and which path a connection took (`netVia`). Knows nothing about football. |
| `dot.html` + `dot.js` | **Milestone 0**, the connection test: up to 4 browsers move dots on a field. Shows ping, updates per second, a smoothing on/off switch and a "pretend extra lag" setting. |
| `vendor/peerjs.min.js` | PeerJS 1.5.5 (MIT, license next to it), kept here so the game does not depend on a CDN. |

The online code itself is not in the bundled game (`build/build.py` does not touch `online/`). The game only has the
way in: the **Online** button at the top of the sidebar, and the saves list (`onlinelink.js` in the root, bundled like
every other script, with its own switch on the Game features page). It opens `online/franchise.html`. On the online pages the
same button says **Offline** and goes back (out of an open league it asks first, then saves and leaves it properly).
Hardwood Lab and Pitch Lab have the same button
(`courtlink.js` in the root, in both games' bundles, switch "Online button" under Controls); it opens `online/hoops.html` or
`online/soccer.html`. Each game has its own rooms (`NET_GAME` in the page), so a basketball code never lands you in a
football game.

## Online franchise (football)

`online/franchise.html`. Someone creates a league, picks a team and gets a **join code**; friends type it and pick a team
nobody has (up to 32 people). It is the normal franchise mode with these rules:

- **The week ends when every human team's game is done** (played or simmed). Playoff rounds too.
- **Two humans against each other:** nothing starts until both pressed "I'm ready to play". Simming it needs both as well.
- **Trades with a human team** are an offer: they accept or decline. Computer teams answer at once, as offline.
- **The draft** stops at each human's pick, **free agency** opens when everybody is done re-signing, and its days pass to
  the earliest day everybody is ready for.
- **A friend leaves:** the computer runs their team. They can take it back with the code if nobody else has it. A dropped
  connection waits a minute first.
- **The host leaves:** the league closes. It is saved in the host's browser (IndexedDB `gridiron-slots`, key
  `online:CODE`, in the saves list under Online franchise) and opens again with the same code. While it is closed nobody
  can play in it: there is no server.
- The host sets quarter length and difficulty. No cheats, undo or import/export.
- **Host tools, backups, chat, rivals, alerts, live games** are in `onf-plus.js`. A backup file also hands the league to a
  new host. **Trade ideas, counteroffers and the fantasy draft** are in `onf-deals.js`. A game between two people that
  drops can go on from where it was (`match.js`).

| File | What it is |
|---|---|
| `franchise.html` | The page: the football page plus the files below. |
| `box.js` | Loaded before the game: the offline save's keys live in memory here, so online never touches an offline save. |
| `onf-sync.js` | One league on every computer: swapping a friend's team into place 0, whose data is whose, sending changes. |
| `onf-host.js` | The host's side: weeks, playoffs, draft, free agency, trades, seats, checking what friends send, saving. |
| `onf.js` | The start screens, the league page, and what the game's own buttons do in an online league. |
| `onf-plus.js`, `onf-deals.js` | The extras listed above. After `onf.js`, each wraps what is there. |
| `match.js` | A game between two humans: `football.html?match=1` in a frame over the league, using Player 2 (below). |

The host's browser owns the league; read the top of `onf-sync.js` first. If you add something to the save (`R`) that is
about "your" team only, add its name to `ONF_PRIV` there. If it holds team numbers, teach `onfSwTop` to swap them. When the
messages change, raise `ONF_V`.

Test: `node build/online-test/franchise-test.js` (`--part league`, `season`, `match` or `extra` for one part).

`football.html` by itself (watching, Player 2, friendlies: the milestones below) now goes to Online franchise; only games
between two humans use it. Add `?solo=1` to open it the old way, as the tests do.

## Online franchise (basketball and soccer)

`online/hoops-league.html` and `online/soccer-league.html` (a link in the online panel of `hoops.html` / `soccer.html`), up
to 8 people. A day starts when everybody has played or simmed. Two friends who meet play it live (Simming needs both).
Trades (basketball) and bids (soccer) with a friend are offers. The league is saved in the host's browser (IndexedDB
`crtOnline`) and is open while the host has it open. There are no turn timers, and a game between two friends that is
stopped starts over.

| File | What it is |
|---|---|
| `crt-box.js` | Before the game: the save's keys live in memory here, so offline saves are never touched. Turns off what can't work online. |
| `crt.js` | The league: swapping a person's team into place 0, whose data is whose, making a day, checking what friends send, saving. |
| `crt-ui.js` | The start screen, the league page, offers, chat, alerts, backups, and what the game's own pages show differently. |
| `cmatch.js` | A game between two friends: `hoops.html?match=1` in a frame over the league. |

How a day is made: the host runs the game's own `simDay` once, keeps every result, then runs it again from each friend's
side with the same results and keeps only that friend's own things (money, news, box scores). Friends' changes go to the
host as differences (`{t:'pt'}`), are checked (`crPatch`) and come back to everybody (`{t:'u'}`). If you add something to
the save that everybody shares, add its name to `CRG` in `crt.js`; everything else counts as one person's own. If it holds
team numbers, teach `crSwap` to swap them.

## Trying it

The page must be served over the web (or `http://localhost`), not opened as a file.

**Watch a game (milestone 1):** open `online/football.html?solo=1` on two devices. On one, press **Online**, then **Host a room**,
and play as usual. On the other, press **Online**, type the code and press **Watch** (or open the invite link, which is
`online/football.html?join=CODE`). The panel at the top left shrinks to a small pill with its **–** button; click the
pill for the room details, the invite link, or Leave / Close room.

**Play together (milestones 2 and 3):** the watching friend presses **Play as Player 2** in the panel and takes the CPU team.
Both of you now see the normal offline game with your own team as "you": the playbook, the buttons, the first-time tips and
all the usual keys (WASD / arrows, **1-5** throw, **Enter** snap, **B** playbook, **Y** timeout and so on). Each side snaps its
own offense. **Esc** opens the game's own menu between plays, and the game waits while it is open, on either side; if Player
2 has it open the host can press **P** to play on. After a Player 2 touchdown they pick extra point or go for 2, and when
they kick off behind they pick deep or onside (the CPU answers if nobody does within 20 seconds).
Works in season, exhibition and friendly games, not in career mode (couch mode's rule). One friend plays; anyone else in
the room watches. **Just watch** (guest) or **Make them watch** (host) hands the team back to the CPU.

**Online friendly (the lobby):** between games, Player 2's bar is the lobby: pick **Your team** (any team in the host's
league but the host's) and press **I'm ready**. The host's panel shows the pick; **Start the friendly** starts it. It
plays like a challenge game: no result, standings or season stats for the host, and at the end both see the final score
(the host gets **Rematch**). Quarter length and difficulty are the host's own settings. The pause menu has **Quit the
friendly**. The host can still start a season game from the menus instead, with Player 2 as the CPU team.

**Dropped connections:** if a friend's connection drops, their page starts fresh and joins the room again by itself
(for up to 30 seconds; the panel counts down). If it was Player 2, the host keeps the seat: the CPU plays their team for
the rest of the play, and the game waits at the next snap ("Waiting for ... to reconnect"). Back in, they are Player 2
again. The host can press **Go on without them**; after 30 seconds the CPU keeps the team. Leaving on purpose (Leave,
Close room, closing the tab) says goodbye first, so nobody waits or retries.

**Chat and lag:** the **💬** button in the panel opens a list of set lines and emoji; they pop up at the right of the field
for everyone (one every 1.2 seconds each). Everyone is told when a friend joins, leaves or is back. While a friend is
Player 2, **Even out lag** holds the host's keys back by half of Player 2's ping (at most 150 ms), so both wait the
same; Player 2's panel says "lag evened". It is on from the start; the host can untick it. Keyboard only: touch controls
aren't held back.

**Hardwood Lab and Pitch Lab:** the same, on `online/hoops.html` or `online/soccer.html` (or **Play online** in the
game's sidebar): the host presses **Friends**, **Host a room** and plays as usual; friends type the code and press **Watch**.
**Play as Player 2** takes the other team. Both of you get the game's normal screen, as if you played alone: your own team is
"you" (the star, the yellow ring, the name tags, your stamina bar, your playbook or tactics line, your tips and key hints),
all your usual keys, your own shot meter, and your own Menu with substitutions, the playbook or tactics, timeouts and the
half-time talk. In soccer that includes your own corners, free kicks and penalties, and being the keeper for theirs. While
one of you has a menu open the game waits; the other one can press **P** to play on. How the game looks and your own
control settings are yours; the rules are the host's. On a phone or tablet the game's own stick and buttons appear; a
gamepad works too. Season and exhibition games, not career mode or
drills. Watching, the replays, sounds, chat, "Even out lag" and getting back in after a dropped connection work as in
football; a Player 2 who drops is covered by the CPU until they're back (there's no snap to wait at). In Pitch Lab with
"kick-off pass" on, everyone waits for whoever kicks off. On Player 2's screen their own player moves at once, as in
football (`gp2Pred` in cp2.js). The lobby and friendlies are in `clobby.js`.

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
- **A dependable relay, the easy way**: sign up with a TURN service that hands out logins from a web address (Metered,
  for one: its dashboard shows an address like `https://YOURAPP.metered.live/api/v1/turn/credentials?apiKey=...`) and put
  that address in `NET_ICE_URL` at the top of `net.js`. When someone hosts or joins, the page fetches fresh logins from
  it (4 seconds at most; without an answer it goes on with the built-in relay) and tries those relays first. The logins
  it hands out expire by themselves, so this is the safer choice. The answer may be a list of servers or
  `{iceServers:[...]}`; only `stun:`, `turn:` and `turns:` addresses are kept. To try one without editing:
  `?iceurl=ADDRESS` on the page address.
- **A dependable relay, by hand**: put a TURN server's address and login in `NET_ICE_MINE` at the top of `net.js`; it
  is tried first. One on TCP port 443 (`turns:relay.example.com:443?transport=tcp`) gets through almost any
  firewall. Note that anything in the page is readable by anyone who opens it, so use a relay whose credentials you
  are fine sharing (most TURN services hand out limited or short-lived ones).
- **To try a relay without editing**: `?turn=turn:host:port&tu=USER&tp=PASSWORD` (or `?iceurl=ADDRESS`) on the page address. `?relay=1` makes
  every connection use a relay (handy to test one). The host's **Invite link** carries these (and `?broker=`, `?iceurl=`) along,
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

## How Player 2 works (p2.js, p2view.js)

Player 2 sees and plays a **normal game**: their own team is "you" (score first, offense going to the right), with the
game's own playbook, buttons, Snap, kick meter and keys. The host runs the only real game, in 2-player couch mode
(`field2.js`), so the CPU doesn't play for Player 2's team.

**Turning the game around.** The game only knows one "you": team U. The host is U and Player 2 is C, so for Player 2 the
host turns the whole game around, in place: `gvFlip` swaps the two teams and rotates everything on the field half a turn
(x to 120-x, y to 53-y, and directions and angles with it). Twice gives the same game back. A new field in `G`, `P` or a
player that holds a side, a place or a direction has to be added there; `p2view-test.js` catches one that doesn't come
back, not one that was forgotten (that shows as something drawn on the wrong side of Player 2's screen).

- **The picture** (`gvState`, 20 times a second, about 0.4 ms): turn around, note what `golState` notes, put everything
  back. The league (`gvCast`) goes the same way: Player 2's team becomes number 0. Player 2's updates are numbered apart
  from the watchers' (odd `gg` and `pg`), so the two pictures never mix. Watchers see the game from the host's side.
- **What Player 2 does** (`gvMsg`) is checked, then run by the same function your own button or key runs, with the game
  turned around for a moment (`gvAs`): `hit`, `pickPlay`, `throwAt`, a click on one of the game's own buttons... So
  audibles, tempo, moves and the rest follow the normal rules, and a new feature with a button usually needs only its
  `data-a` name in `GV_A` (or its key in `GV_KEY`).
- **What each side keeps to itself** (`GV_OWN`): play calls, audibles left, formation, tempo, disguise, special teams
  calls, their message line, and the defender they control. Each side has its own copy; Player 2's sits in `GV.pv` and is
  only in the game while it is turned around. So a call never shows on, or changes, the other side. Couch mode's P2
  buttons and its "PLAYER 2: I J K L" sign are taken off the host's screen (they are for two people on one keyboard).
- **While the ball is live** the game runs the host's way round, and Player 2's stick (`gvStick`) moves their
  quarterback, ball carrier or defender as yours are moved: `cpuQB`, `cpuRun` and `mv` are wrapped for them.
- **Your own defender** is left alone by what the game does for the other ten (`p===cd` in its files). Player 2's is
  `gvMan()`: a new rule of that kind has to skip him too.
- **Lines** ("They take over in your end") are written for one side; `gvTr` says them from the other. Lines that are only
  for the player who did something (`GV_MINE`) are not passed on.

**On Player 2's page** the game's own screen is simply shown again (class `golp2` on the page). The functions at the end
of every click and key (`snap`, `throwAt`, `pickPlay`, `hit`, `kickTap`...) are replaced: they tell the host. Buttons are
caught in `golClickFirst`, keys go through `golP2Key`. The rules in `OPT` are the host's; how it looks and plays on this
page (camera, text size, keys, the Presentation and Help features) is Player 2's own (`gvOwn`). A kick is timed on their
screen: the tap carries what the meter showed (`ktap`), and the host uses that value.

- The guest sends where its stick points (`in`, when it changes and 4 times a second). The host keeps it between -1 and 1
  and drops it after a second without news.
- Couch mode is switched on for the session only. If the host's settings get saved meanwhile, they are saved with the
  host's own couch-mode choice, and it is put back when Player 2 leaves or the room closes.
- The **offline** couch-mode setting counts for nothing online, in all three games: `p2Off` / `p2Set` in `field2.js`, `COUCH`
  in `hoops/h-court.js` and `soccer/sc-court.js`. Its switch isn't on the Game features page there. New code that asks "are
  there two players?" should use those (or `twoP()`), not `feat('p2')`. Test: `couch-test.js --game football|hoops|soccer`.
  Soccer penalties with two at one keyboard are in `soccer/sc-pen2p.js`. Online has its own (`cvsoccer.js`); both use its `penSave`.
- On the guest, every key comes to the online code first (a little script in `football.html` runs ahead of the game's
  own key handlers); while only watching, none reach the guest's own game.
- Lobby and Esc open the game's own menu on Player 2's side, without what belongs to the host's league (`gvMenu`, `gvTrim`).
  Their page sends `pz` and the host's game stands still before the snap, as offline (`gvHeld`; at most `GV_PZMAX`; **P** on
  the host's page plays on). Between games they see the lobby (`lobby.js`).

**Your own player moves at once** (`gp2Pred`). Everything else on a guest's screen is 110 ms in the past (the smoothing)
and the host hears the stick half a ping later, so without help Player 2's player would answer about 150-250 ms late.
On Player 2's screen only, their player (and the ball in his hands) is moved ahead: from
the newest place the host sent, by the steps the stick made him take in the time the host is behind (the ping plus how
old that update is), turning and slowing the way the game moves him (`mv` in `game.js`). Each frame he moves with the
stick and is eased toward that spot, so a wrong guess (a tackle, a collision) fades out instead of jumping, and when
the play ends he glides back. Nothing of it goes to the host, whose game stays the only real one; replays record what
the host sent. In the test, with a ping of about 100 ms: the QB moves about 30 ms after the key (about 200 ms without), and
settles where the host has him within half a second. Other people's players (and the ball in the air) still show 110 ms
plus half a ping late, which is what keeps them smooth.

### Player 2 runs their own team (milestone 3)

Everything a coach calls is Player 2's: snap, timeouts, spike and kneel, going for it or sending out the punt or field goal
team (fakes too), extra point or two, deep or onside, return and block teams, fair catches, and accepting or declining a
penalty by the host's team. Their kicks have the kick meter, on their screen only.

- **Kicking teams** (`gvArmed`, `gvSeeKick`): when one side sends out its kicking team, the other sees it come out and is
  told, as with the CPU. A fake looks the same until the snap.
- **The CPU's calls for that team are off** while a friend is Player 2 (`gp2Live()`): `cpuClockPre` (CPU kneels and
  spikes), `cpu4th`, `cpuTimeouts`, and through `OPT` for the session only (`GP2_OPT`, like couch mode itself) "CPU
  two-minute spikes" and "No waiting on defense". So against Player 2's offense the real-time clock and the play clock
  run while they line up, as they do for the host's offense, and a delay of game is on them.
- **The host can't snap Player 2's play**: `snap` is wrapped; the host's Snap button reads "... snaps". A motion play's
  second snap (`P.moDone`) still goes through. Player 2's snap sets `P.rtGo` so the real-time clock doesn't make them
  wait like a CPU offense.
- **Questions**: `xpFlow` (after a Player 2 touchdown) and `startKick` (Player 2 kicking off behind, with "Fake kicks
  and onside" on) set `G.ch={k:'p2',w,a}` instead of letting the CPU pick. Like the host's own questions, that stops the
  snap and the clocks; the host's bar shows "Waiting for ...", and Player 2 gets the game's own buttons. `gp2Answer`
  carries out the answer; after 20 seconds, or when Player 2 leaves, the CPU answers (`cpuGoFor2`, a deep kick). A
  penalty by the host's team is asked the same way (`G.penQ.p2`, `gvPen`).

### Both players get the same game

Neither player should have an edge the other one hasn't. The rules, and where to look when something new is added:

- **The computer's difficulty is for the computer.** Anything like `p.t=='C'?...IQ()...` in the football files asks
  `cpuT(p.t)` instead (`data.js`): with two players no team is the computer's, so both teams' other ten are equally sharp.
  `ctlD(p)` says whether somebody steers a defender (the game leaves him alone), `p2QB()` whether the reads are Player 2's,
  `couch2()` whether both share one keyboard. In basketball and soccer `twoUp()` does this inside `IQ()`, and `userE(e)`
  (basketball) is "a player somebody steers", for rules about your own shots.
- **A snap by Player 2 runs from their side** (`gvOffSnap`), so whatever a play works out (who pulls, who bites, where a zone
  is) is the same as for the host.
- **Halftime and the game plan:** both pick. The host's game sends `{t:'half',w}` (`w`: half | plan), Player 2 answers
  `{t:'half',k}`, and the game waits for both, at most 20 seconds (`gvHalfAsk`, `gvHalf`). On one keyboard Player 2 picks
  after Player 1.
- **Kicks:** both teams kick off deep (onside is asked), both get the coach's return on kickoffs, and a punt is only
  fair-caught when its player calls for it.
- **Friendlies:** a coin toss decides who receives first, and the host's own coaches don't count (`G.olf`).
- **Lag:** "Even out lag" is on, see below. What is left: Player 2 sees other people's players about 110 ms plus half a
  ping late, and a host on a touch screen isn't held back.
- **Which way up the offense stands.** Online the other player's offense is turned around, its left tackle on the other
  side. Anything that lines up on it by a lineman's number has to ask `offUp()` (`data.js`), as `matchFormation`
  (`special.js`) does: without it both defensive ends lined up inside the guards and a tackle came through free.
- **Trick plays** work once per team and game (flea flicker, halfback pass, reverse, double pass, hook and lateral,
  counted together in `G.trkN`, which `gvFlip` turns around; `plays4.js`, section 5, has the numbers: `TRK_`).
- **Guessing the play** (`dguess.js`): both can, and neither sees the other's guess (`G.guess` is in `GV_OWN`). It is judged
  once the field is turned back (`dgStart` in `gvOffSnap`), and Player 2's "up" is the host's "down" (`dgCall`).
- **On one keyboard** Player 2 has fewer keys in basketball and soccer (no sprint, no aiming, fewer moves). Online both
  have all of them.

`build/online-test/fair-test.js` plays the same situation once with each player on the ball and compares.

### Dropped connections (rejoin.js)

- Every page has a rejoin token (`GOL.tok`, 10 letters and numbers), sent in the join `hello` (net.js passes extra hello
  values to the host's `onJoin`). The host keeps it per guest and on the Player 2 seat (`GP2.tok`).
- Leaving on purpose sends `{t:'bye'}` first (Leave, Close room, and `onPageHide` when the tab closes); the connection is
  closed a moment later so it gets there. A guest who lost the host without a `bye` reloads to
  `?join=CODE&rj=TOKEN&rjd=UNTIL` and joins again every 1.5 seconds until `rjd`. Once in, `rjd` is taken off the address
  (the token stays, so even a manual refresh plus Watch gets the seat back while it is held).
- The host, losing Player 2 without a `bye`, sets `GP2.hold={tok,name,until}` and hands the team to the CPU. While held,
  `gameTick` does nothing before a snap (so the clocks stand still) and `snap` says "Waiting for ... to reconnect". A
  join with that token restores the seat (`golRjJoin`); one that arrives before the old connection was noticed as gone
  (that takes up to 6 seconds) simply replaces it.

### The lobby (lobby.js)

- `{t:'lob',tm,r}` from Player 2 only: a team number between 1 and the league's last (0 is the host's team), ready or
  not. The host sends back `lb` in each `st` when it changes: the pick, ready, minutes per quarter, difficulty and
  whether a friendly is on. Someone who drops and comes back keeps their pick (same token).
- `glbStart(tm)` starts the game the way a challenge does (`chStart` in gm.js) and marks it `G.olf`. `endGame` is
  wrapped: a friendly ends with its own final screen and none of the season's bookkeeping (`result`, `mergeBox`, points).

### Chat, notes and evening out lag (social.js)

- Chat is `{t:'chat',i}`, an index into `GOL_CHAT`; the host checks it and the time since that person's last line, then
  sends `{t:'chat',n,i}` to everyone. Notes are `{t:'note',k,n}` (join, left, back: "back" when a token that dropped
  comes again within a minute). Both show with `textContent` only.
- Even out lag (`GSO.even`, on by default): a key listener that runs before the game's own (capture, on `window`) stops
  each host key and sends an identical one (`KeyboardEvent`, bubbling, from the same element) after half of Player 2's
  ping. Keys keep their order even when the ping changes in between (`GSO.evDue`). The game's key handlers all read `e.key` and listen on the way
  back up, so they treat the copies exactly like real keys.

**Not shown to guests:** the host's tutorial tips (they are about the host's controls), highlight reels, and whatever
the host does outside a football game (the Neighborhood, the career screens: the guest sees "... is in the menus").

## Hardwood Lab and Pitch Lab (court.js, cp2.js, cview.js)

Both games are built alike: one object `G` holds the whole game (`G.ent` the players, `G.b` the ball), `hStep()` runs
the rules, `hEvents()` plays what the rules queued in `G.ev` (sounds, pop-ups), `hDraw()` draws. Their drawing already
changes nothing the rules use (checked by recording which values change while drawing: only looks, like the camera,
the referee's spot and the ball's trail), so they needed no "keep the rules apart from drawing" step first.

- **The host** sends 20 times a second what changed: every value of `G`, every player's values (`e12.act`: player 12),
  who is on the court (`ents`, in order) and everyone's position (`pos`: x, y, height, facing, then the ball). Each player
  gets a number for the whole game (`e12`), so a substitution is a new number and links stay right. About 12 KB a second
  in basketball, 21 in soccer (22 players), plus a burst when someone joins.
- **Not sent**: names starting with `_`, the replay recording (`rec`), saved highlights, and what drawing works out
  itself (`GOL_SKIP_G`, `GOL_SKIP_E`). Values only drawn roughly go rounded (`GOL_ROUGH`: speeds, cooldowns to a quarter
  second, stamina). The ball's arc and Hardwood Lab's made-shot burst are made on the guest (`golFxGuest`): the host
  only says where a burst starts (`mk`).
- **Sounds and pop-ups**: whatever was in `G.ev` when the host's `hEvents` ran goes with the next update as `ev`; the
  guest puts it in its own `G.ev` and runs its own `hEvents`. Anything the rules show goes through `G.ev` in these
  games, so there's no list of functions to keep up to date (football's `GOL_FXN`).
- **Replays**: a replay's frames are small here, so the host sends them once when a replay starts (`rpf`, cut into pieces
  by net.js), and each update carries the playhead (`rpi`) and the replay controls (`G.rp`: pause, speed, title).
- **The guest** never runs the rules. When a new game arrives it calls its own `newGame` for the same matchup (so all the
  bits worked out at tip-off are there: arena, crowd, uniforms), then the host's values replace its own. Its own loop
  shows each update 110 ms late, glides players between updates, runs `hEvents` and `hDraw`. Saving is switched off as in
  football, and leaving reloads the page.
- **Player 2** (cp2.js) holds the seat and sends the stick; `gameTick()` (called every frame on the host) keeps Player 2 on a
  player of team 1 (`G.ctl2`). On their own screen their player is moved ahead of the host's updates (`gp2Pred`, like
  football's): from the newest place the host sent, by the steps the stick made him take in the time the host is behind,
  speeding up and stopping as in the host's game (`CVG.acc`), eased so a wrong guess fades out. If the host's game holds him
  up (a body in his way), he slows down here too. Not while he shoots (the meter is up) or is in the air.
- **Two normal screens** (cview.js). Both games only know one "you": team 0, `G.ctl`, `G.meter`, `KEYS`. So the host turns the
  game around, in place, whenever something is about Player 2, runs the game's own code, and turns it back: `cvIn(1, fn)`.
  `cvFlip` swaps the teams and everything a person has of their own (`CVG.priv`: meters, messages, what they steer; their keys
  and control settings too). Doing it twice changes nothing. Three things use it:
  - *The rules*: functions about one player or one team run on that side (`cvBy`, `cvByK` and the wraps in cvhoops.js and
    cvsoccer.js). `cvHide` runs something as in a game without a second person.
  - *Player 2's picture* (`cvState`): taken in the turned game, then turned half a circle (`CVG.turn`, `cvTr`), so they attack to
    the right like you do offline. Not in a penalty shootout: both shoot at the same goal (`CVG.still`).
  - *What Player 2 does*: keys go to the game's own `hKey`, turned with the picture (`CV_TURN`); clicks, substitutions,
    tactics and team talks come as `c`, `sub` and `set` and are checked against the lists the game itself offers.
  A message for one person (`CVG.mine`) stays on that person's screen. The shot meter is shown from the newest update instead of
  110 ms late, and letting go sends the value they saw (`cvMeter`). `rules` settings are the host's, how it looks and
  handles is each person's own (`cvOpt`, `CV_RULE`).
- **Shared with football**: `net.js`, `rejoin.js` and `social.js` work unchanged; `court.js` and `cp2.js` give them the
  names they expect (`GOL`, `golUI`, `GP2`, `gp2Set`, `gp2Live`, `golP2UI`, `golP2Pill`, `golP2Extra`, `golP2St`, `gameTick`).

## Testing

`build/online-test/` runs a host and guests in hidden browsers with a local PeerJS server (no internet needed):
`watch-test.js` checks watching (milestone 1), `fx-test.js` checks replays, pop-ups and sounds on the guest,
`p2-test.js` checks playing as Player 2 (milestone 2) and that neither side's calls show up on the other's screen,
`same-test.js` sets the same football plays up for both players and compares (turnovers, defenders, blocks, moving with lag),
`p2view-test.js --part a|b` checks Player 2's screen (turning the game around, lines, kicks, returns, penalties, tips, the menu), `m3-test.js` checks Player 2's snaps and coach's calls
(milestone 3), `rejoin-test.js` checks dropped connections, `lobby-test.js` the lobby and the friendly, `social-test.js`
chat, notes and evening out lag, `fair-test.js [--game hoops|soccer]` that neither player has an advantage, `dline-test.js` how often a steered lineman gets to the quarterback, `trick-test.js` what trick plays gain the first time and after that (both take `--src` to try a change without building), `guess-test.js` guessing the play on defense, `relay-test.js` checks the relay fallback, relay logins from a web address
(`?iceurl=`) and the "direct / relayed" label with its own local relay (node-turn). `court-test.js --game hoops` and
`--game soccer` check Hardwood Lab and Pitch Lab: watching, sounds, replays, Player 2, a dropped connection, chat.
`court-view-test.js hoops|soccer [--shots DIR]` checks that both players see and can do what they would offline: whose team is
"you", keys, menus, substitutions, the meter, timeouts, tactics, corners, penalties, half time, a shootout, the result. See the top of each file for how to run them; `lib.js` is what
they share.

`franchise2-test.js --part tools|deals|resume|fantasy` covers football's `onf-plus.js` and `onf-deals.js`.
`crt-test.js --game hoops|soccer --part season|deals|match|cup|friendly` covers the basketball and soccer leagues and
`clobby.js`; after every stage it compares each friend's league with the host's. Run at most 4 at a time.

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
- A new place where the CPU decides something for its team (a new kind of play call, a new question) should hand it to
  Player 2 while `gp2Live()`, the way milestone 3 does, or the CPU keeps making that call for the friend.
- A new value in `G`, `P` or a player that holds a side ('U'/'C'), a place or a direction must be turned around in `gvFlip`
  (`p2view.js`), and a new choice one side makes for itself (like a formation) belongs in `GV_OWN`, or it shows up on the
  other player's side.
- Hardwood Lab and Pitch Lab, the same: a new value in `G` that holds a team (one value per team, or a team's number) or is one
  person's own (a meter, a hint) belongs in `CVG` (`cvhoops.js`, `cvsoccer.js`), and a new place or direction in `CVG.turn`. A new
  rule that asks "is this my player" (`G.ctl`, `e.t===0`) has to run on the right side: wrap it with `cvBy`. A new message that
  only makes sense to the person who did something belongs in `CVG.mine`.
- Leaving on purpose must send `{t:'bye'}` before closing, or the other side starts waiting for a reconnect.
- Hardwood Lab and Pitch Lab: a new value that drawing works out by itself (not the rules) belongs in `GOL_SKIP_G` or
  `GOL_SKIP_E` in `court.js`, or the host's copy fights the guest's own every update. Something new the rules show or
  play should go through `G.ev` (then guests get it for free). If the markup of `hoops/index.src.html` or
  `soccer/index.src.html` changes, run `python3 build/online-pages.py` after `build.py`.

## Later

- **Career mode online.** Couch mode stays out of career on purpose (in career you are one player, and the game saves
  that player's stats): watching a career game works, playing one as Player 2 doesn't.
- **A dependable relay.** See "Connecting" above: a TURN service's login address in `NET_ICE_URL`.
