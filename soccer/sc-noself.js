'use strict';
// Fix: in a player career you could sell your own player (the Sell button on your player page, or saying yes to a
// club's offer for him), which pulled you out of your own club and broke the career. Your player can't be sold now:
// the button is gone from your page, the sale is blocked, and clubs don't make offers for you.
// Wraps playerUI, sellUI, offerYes and offerTick.
const scMeId=()=>{try{return typeof CAREER=='function'&&CAREER()&&R&&R.car?R.car.id:null}catch(e){return null}};
{const _pu=playerUI;playerUI=function(id){_pu(id);try{if(id!==scMeId())return;const m=$('modal');m.querySelectorAll('button').forEach(b=>{if(/^Sell\b/.test(b.textContent.trim()))b.remove()})}catch(e){}}}
{const _se=sellUI;sellUI=function(id){if(id===scMeId())return toast('You can\'t sell yourself. Your club decides on transfers.');return _se(id)}}
{const _oy=offerYes;offerYes=function(i){const o=R.offers&&R.offers[i];if(o&&o.id===scMeId()){R.offers.splice(i,1);hSave();toast('That offer was for you. Your club turned it down.');return homeUI()}return _oy(i)}}
{const _ot=offerTick;offerTick=function(){_ot();try{const me=scMeId();if(me!=null&&R.offers)R.offers=R.offers.filter(o=>o.id!==me)}catch(e){}}}
