'use strict';
// Set piece fix (Pitch Lab): a corner, free kick, throw-in, goal kick or penalty that was waiting for YOU to take it
// froze the match for good if the computer took over before you did ("Sim the rest of the match", or anything else
// that hands the match to the computer): nobody was allowed to take it, so the sim never finished.
// Now the computer takes it for you when that happens. Always on (it is a fix, not a feature).
// This file wraps spStep and fcPenStep from sc-set.js and leaves the originals alone. Load it after sc-set.js.
{const _ss=spStep;spStep=function(dt){const sp=G&&G.sp;if(sp&&sp.user&&G.auto){sp.user=false;sp.hold=null;sp.cpu=Math.max(sp.t+.3,sp.ready||0)}return _ss(dt)}}
{const _fp=fcPenStep;fcPenStep=function(dt){const pn=G&&G.pen;if(pn&&pn.user&&G.auto&&pn.st=='wait'){pn.user=null;pn.hold=null;pn.idle=0;pn.ru=0}return _fp(dt)}}
