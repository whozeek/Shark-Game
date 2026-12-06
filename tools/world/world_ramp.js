/* WORLD_RAMP:BEGIN  (tools/world/world_ramp.js: the difficulty ramp of the World campaign. Pure data plus one interpolation function; no randomness.)
   t = level index / (levels - 1). 'curve' fields are interpolated linearly between their points, 'step' fields take the value of the last point at or before t.
   Level 1 (t = 0) is tutorial easy: a handful of riders, very patient, forgiving goals, no events, one route is enough. The last levels are the "world capital". */
(function(WG){
'use strict';
const RAMP={
 curve:{
  perDay:[[0,40],[.06,60],[.2,110],[.4,220],[.6,360],[.8,520],[1,720]],      // riders spawned per day: the main demand knob
  patience:[[0,150],[.2,140],[.5,115],[.8,95],[1,80]],                            // seconds of patience (lower is harder)
  cash:[[0,9000],[.3,12500],[.6,17000],[1,25000]],                             // opening cash
  sat:[[0,.5],[.15,.62],[.5,.76],[1,.86]],                                     // share of riders that must arrive
  gaveShare:[[0,.6],[.2,.42],[.5,.2],[1,.1]],                                  // share of all riders allowed to give up
  profit:[[0,200],[.1,500],[.3,1600],[.6,5000],[1,12000]],                     // profit goal
  amProb:[[0,0],[.3,0],[.55,.3],[1,.9]],                                       // chance of a morning event
  midProb:[[0,0],[.4,0],[.65,.35],[1,.9]],                                     // chance of a midday event
  concert:[[0,14],[1,56]],closureDur:[[0,28],[1,50]]
 },
 step:{
  days:[[0,2],[.08,3],[.4,4],[.78,5]],
  routes:[[0,0],[.14,2],[.36,3],[.62,4],[.86,5]],      // routes you must be running at the end (a requirement to clear the district; 0 = none)
  buses:[[0,0],[.3,4],[.55,8],[.8,12],[.95,16]],       // buses you must own at the end
  stops:[[0,0],[.45,10],[.7,16],[.9,22]],              // stops you must have open at the end
  ev:[[0,[]],[.08,['closure']],[.17,['closure','concert']],[.28,['closure','concert','breakdown']],[.42,['closure','concert','breakdown','storm','fog']],
      [.58,['closure','concert','breakdown','storm','fog','parade']],[.75,['closure','concert','breakdown','storm','fog','parade','accident','flood','snow']]],
  express:[[0,0],[.08,1]],transfer:[[0,0],[.02,1]],       // riders may change buses from the second district on: in a merged city the network is one trunk with feeders
  riders:[[0,['commuter','student']],[.12,['commuter','student','tourist','rush']],[.3,['commuter','student','tourist','rush','wheel']]]
 }
};
const lerp=(pts,t)=>{if(t<=pts[0][0])return pts[0][1];for(let i=0;i+1<pts.length;i++)if(t<=pts[i+1][0]){const a=pts[i],b=pts[i+1];return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])}return pts[pts.length-1][1]};
const stepv=(pts,t)=>{let v=pts[0][1];for(const p of pts)if(t+1e-9>=p[0])v=p[1];return v};
/* the level fields of district k of n; d.tune (optional) overrides single fields of one district */
function ramp(k,n,d){
  const t=n>1?k/(n-1):0,C=RAMP.curve,S=RAMP.step,r={};
  for(const f in C)r[f]=lerp(C[f],t);
  for(const f in S)r[f]=stepv(S[f],t);
  const R=x=>Math.round(x);
  const o={t,days:r.days,patience:R(r.patience),perDay:R(r.perDay/5)*5,cash:R(r.cash/100)*100,express:!!r.express,transfer:!!r.transfer,riders:r.riders.slice(),
    concert:R(r.concert),closureDur:R(r.closureDur),amProb:+r.amProb.toFixed(2),midProb:+r.midProb.toFixed(2),evAllow:r.ev.slice(),
    goals:{sat:+r.sat.toFixed(2),gave:Math.max(8,R(r.perDay*r.days*r.gaveShare/5)*5),profit:R(r.profit/50)*50}};
  if(r.routes)o.goals.routes=r.routes;if(r.buses)o.goals.buses=r.buses;if(r.stops)o.goals.stops=r.stops;
  const tu=d&&d.tune;if(tu)for(const f in tu){if(f==='goals')Object.assign(o.goals,tu.goals);else o[f]=tu[f]}
  return o;
}
Object.assign(WG,{RAMP,ramp});
})(WG);
/* WORLD_RAMP:END */
