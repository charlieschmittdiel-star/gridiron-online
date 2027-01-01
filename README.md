# lab-full

The full version of Gridiron Lab (football), Hardwood Lab (basketball, `hoops/`) and Pitch Lab (soccer, `soccer/`).
Plain HTML, CSS and JavaScript. Open `index.html` to play.

## Editing and building (important)

The pages you play (`index.html`, `hoops/index.html`, `hoops/street.html`, `soccer/index.html`, `soccer/street.html`,
`town/index.html`) load **one bundle each** (`index.bundle.js`, `hoops/index.bundle.js`, ...), which is every script joined
and minified. Do not edit the bundles or those six pages by hand: they are generated.

- The real source is the `.js` files plus the matching `*.src.html` page (e.g. `hoops/index.src.html`). The `.src.html`
  pages list every script in order, and they still work if you open them directly, which is handy for debugging.
- To add a script, add its `<script>` tag to the `*.src.html` page (and to `street.src.html` too where it applies).
- After any change run `cd build && npm install` (once), then `python3 build/build.py` from the repo root. It rebuilds the
  bundles and pages, refreshes the offline cache list in `sw.js` and bumps the cache version. Commit the results.
- Every script must start with `'use strict';` (the build stops with a message if one does not).
- `build/` is not part of the game download.

**Damaged football saves.** `data.js` looks over the save before the game uses it (`saveFix`): a healthy backup is used if the main
save is damaged, small damage is mended, damaged custom plays are left out (`playOK`, `defOK`), and if nothing works, or the menu
doesn't come up, the player gets a screen to restore, download, import or start over (`saveRescue`). While that screen is up nothing is
saved (`SAVE_HOLD`). If you change the shape of the save or of a play, change these checks too.

**Guessing the play (football defense).** `dguess.js`: before the snap, G or "Guess play" opens a menu in the bottom right (A pass,
D middle, W / S outside runs, T trick play; C takes it back). A right guess makes the defense react much quicker, a wrong one costs
them a step. How much is in `DGC` at the top. It never rolls the game's dice, and with no guess a play is exactly what it was. New
kinds of plays have to be told apart in `dgTruth`.

**The run game (football).** `rungame.js`: after a handoff the quarterback steps aside, everybody without the ball blocks, defenders
need a moment to see that it is a run, and a CPU back hits the hole instead of running along the line. How much of each is in `RGC` at
the top. Aim for 3 to 5 yards a carry with a median around 3: a few long touchdowns move the average a lot, so look at both, and
try more than one league. Passes don't go through it.

**The playbook (football).** 234 plays and 82 defenses. `plays6.js` has the big batch of offense: one line a play in `P6OFF` (formation,
five routes in words, the order of the reads, tags, one sentence, flags); the top of the file explains every part, and `P6F`, `P6R` and
`P6T` are the formations, route words and tags you can use. `def6.js` does the same for defense (`D6DEF`, eleven jobs a line). The
CPU picks a play the way it always did and then often swaps it for a new one of the same kind (`P6SWAP`, `p6Cousin`, `d6Cousin`), so more plays
don't change how much it runs, throws or blitzes. `reads.js` is the quarterback's reads (1st, 2nd, 3rd...): the numbers on the cards, the
pills on the field, the order the CPU quarterback looks in, and the "Quarterback reads" card in the play designer. A play's own
order is `rd` (five receivers, first read first); the older plays have theirs in `QR_STOCK`, and a play without one gets a guess from
its routes (`qrAuto`). `pbook6.js` is the groups, menus, favorites and the info strip. Blitzes are touchy: the five linemen pick rushers up in
order, so a yard of depth can turn 0% sacks into 79%. Try a new one a few hundred times before you keep it. Names matter too: the run
arrows, the guessing menu and the run game read words like Toss, Sweep, Stretch, Screen, Lt and Rt.

Access codes are checked against the owner's Google Sheet (`sheetlock.js`, settings at the top).
`owner-tools/` holds the script that goes in that Sheet. It is not part of the game download.

The career Neighborhood (football's `hood.js` and the files after it) also runs in Hardwood Lab and Pitch Lab: `townlink.js`
opens `town/index.html` in a frame over the game and passes your career back and forth (`town/t-shim.js` stands in for the
football parts the Neighborhood uses, `town/t-port.js` does the basketball and soccer gear).

The Neighborhood is drawn in 3D (WebGL2, no library) by five files that load last: `hood3d.js` (the engine), `hood3dm.js`
(people, cars, animals), `hood3dw.js` (the town, areas and race tracks), `hood3di.js` (inside your houses) and `hood3dc.js`
(camera, controls and each frame). The old flat map is still in `hood.js` and does all the thinking; the 3D files only draw it,
and it comes back by itself if a computer has no WebGL2 or "3D Neighborhood" is switched off on the Game features page.
New furniture in `house.js` shows up as a plain block until it gets a model in `H3_IT` (`hood3di.js`).

The classic map (14000 x 11000) is made in `city.js`: Old Town (the first small map, unchanged inside), the bay and its two bridges,
downtown, midtown, the suburbs, the harbor, the airport, the forest, the desert and the snow. Blocks and buildings come
from the lists at the top (`GC_BL`, `GC_B`); `city3d.js` gives them walls, windows and roofs and builds the small stuff
only near you. On top of that: `boats.js` and `planes.js` (yours to rent or buy, and the ones that go by), `srace.js` (street
races: `SR_RT` is the list of routes) and `npcev.js` (random things that just happen to you, no markers; `evMake('dog')` in the
console starts one).

**Every city is its own map.** `cityprof.js` has a short description of each city (water, hills, how tall downtown is, climate,
landmarks, street names); `cityplan.js` turns the one you're in into a full plan (`CT`: water, streets, blocks, airport, marina,
races) before anything else of the map loads. `citygrid.js`, `city.js`, `boats.js`, `planes.js` and `srace.js` read from it,
`cityfill.js` puts buildings on the blocks and picks the colors, `citymark.js` has the 3D landmarks. To change a city, or add one,
edit its line in `cityprof.js` (the same line always makes the same map); a team from a city that isn't there gets one of the
templates in `CTY_X`. With "Every city its own map" off you get the old Gridiron City, still in `city.js`.

`citytrip.js` is the traveling: when your next game is away, the Neighborhood is the other team's city (Old Town is hidden past
the top edge of a taller map, `GC_AW`), and you stay at the team hotel. Football loads the page again to change cities;
basketball and soccer get the city in the address of the town frame (`tlCity` in `townlink.js`). `heli.js` has the helicopters:
yours, the helipads (`hePads()`), the skyline tour, the police one, and the ones that fly by.

Golf: every city has a Golf Club door (and its own metro stop). `golf.js` is the course (18 holes, drawn by hand in `GL_HOLES`,
shaped and planted fresh for each city), the clubs (`GL_CLUBS`) and the ball's flight, bounce and roll. `golf3d.js` draws it with
the Neighborhood's 3D engine: ground, grass, trees, golfer, cart, cameras. `golfui.js` has the swing pad (each kind of shot is a
shape in `GL_SHAPE`; `glfRead` grades how well you threw the mouse along it), the maps, the club strip and the sounds. `golfgo.js`
is the round: walking, driving, scoring, penalties, tournaments, the pro shop, and where the door goes in town. While you play,
the town is paused: `hdFrame` hands over to `glfFrame`, keys go to `glfKey`. Everything is saved under `golf` in the Neighborhood's
save. The four load last, in that order, in football and in the town page.

Boxing: every city has a Boxing Gym door (and its own metro stop). `box.js` is the fighting with no pictures: punches (`BX_P`),
dodges, blocks, energy, knockdowns, the judges, how opponents think (`BX_STY`), the ladder (`BX_LAD`) and the four drills (`BX_D`).
`box3d.js` draws it: boxers with real joints, the gym, the hall and the dome, and the first and third person cameras. `boxui.js`
has the bars, the panels and the sounds. `boxgo.js` is the playing: walking round the gym, training, fights from the walk-out to
the judges, keys and mouse, prizes, and where the door goes in town. While you're inside, the town is paused: `hdFrame` hands over
to `bxFrame`, keys go to `bxKey`. Everything is saved under `box` in the Neighborhood's save. These four load after the golf ones.

Roads and traffic in the Neighborhood: `roads.js` holds every street of Old Town (`RD_DEF`), `citygrid.js` the ones of the city and
the country roads (`GC_DEF`), as points that get rounded into curves. Crossings (`RD_X`, `GC_XD`) say who has lights, stop signs
or the right of way; lines, crosswalks, signs and lamps follow from that by themselves, flat and in 3D (`roads3d.js`). `drivers.js`
drives the other cars: lanes, lights, stop signs, limits, letting people cross, pulling over for sirens. `trules.js` has the lights
and the tickets for you, `police.js` the police chases.

**Simming a game you started.** `simlive.js` (football) puts "Sim the rest of this game" and "Sim to playoffs" in the pause menu; `simseason.js`
(basketball and soccer) adds the sim of everything after this game next to "Sim the rest of the game".

**Sounds.** Every sound is made in code (Web Audio), there are no sound files. `snd.js` is the engine and holds all the
recipes (`SND.play('name')`, `SND.loop('name')`). `sndui.js` sorts every button into a family by what it does (go, ok, back,
buy, trade, train, sim...), so buttons that do the same kind of thing always sound the same: a new button needs nothing, or
`data-snd="family"` to force one. The game sounds are in `sndfb.js` (football), `hoops/h-snd.js`, `soccer/sc-snd.js` and
`sndtown.js` (Neighborhood). They only listen to the game: never call the game's own `rnd()` from them (use `SND.rr()`), or
replays and online games drift apart. Volumes are on the Settings page and in the pause menu.

**Menus.** `ui4.css` + `ui4.js` are the "locker room" look for all three games and the Neighborhood: the side menu is your
jersey, big buttons are stitched nameplates. It sits on top of `ui3.css` / `lab3.css` and is all under `body.ui3.ui4`, so the
"Locker room menus" switch takes it off again. `ui4.js` works the colors out from your team and makes sure they are readable.
A new page in the side menu gets its icon from the `FN` list in `ui4.js`. The two typefaces are in `fonts/` (open license).

Street basketball and street soccer in the Neighborhood run on the real game engines: `realstreet.js` opens
`hoops/street.html` (a 2 on 2 on the Hardwood Lab court) or `soccer/street.html` (a 5 a side on the Pitch Lab pitch) in a
frame over the map, sends your ratings and the crew, and takes the score back. Those two pages are copies of `hoops/index.html`
and `soccer/index.html` without the menus and the town link, plus `h-street.js` / `s-street.js` (nothing on them is ever
saved). If the scripts in either `index.src.html` change, change them in its `street.src.html` too. If a street page cannot load,
the old top-down game (`smini.js`) opens instead.

Football online is **Online franchise**: one league, everybody runs a team (`online/franchise.html`, see `online/README.md`).
It is separate from the offline game: its leagues are their own kind of save, and `onlinelink.js` (the Online button and
the "Online franchise" part of the saves list) is all the offline game knows about it. Basketball and soccer still have
watching and Player 2 (`online/hoops.html`, `online/soccer.html`, way in: `courtlink.js`). Those two pages are made by
`python3 build/online-pages.py` from the
built game pages: run it after `build.py` when the markup of `hoops/index.src.html` or `soccer/index.src.html` changes.

Secret cheats: at the very bottom of Settings in all three games is a faint button that opens the secret screen, where a
6-digit code unlocks a cheat and gives it an on/off switch. `secret.js` has the list, the screen and the shared looks,
`secfb.js` is the football side, `seclab.js` basketball and soccer, `sechood.js` the Neighborhood. They load last and only wrap
other functions. The codes themselves are not in the source, only scrambled versions of them (`SEC_LIST` in `secret.js`), so
keep the list of codes out of this repo. Cheats never work in online games (`secNet()`), and with every switch off the games
play exactly as before.
