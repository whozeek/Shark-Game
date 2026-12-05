/* WORLD_WORLD:BEGIN  (tools/world/world_world.js: world-wide features (sea, lakes, rivers, highways) in world coordinates, and the gates between neighbouring districts) */
(function(WG){
'use strict';
const{S,MARGIN,hyp,spline,pip,ihash,ribbon,clipLine,clipPoly,norm}=WG;
/* an anchor is [districtId, fx, fy, dx?, dy?]: a point at (fx, fy) of that district's frame (fractions, may lie outside 0..1), plus an offset in world units */
const anchor=(lay,a)=>{const t=lay.tiles[a[0]];if(!t)throw new Error('unknown anchor tile '+a[0]);return[t.ax+a[1]*t.w+(a[3]||0),t.ay+a[2]*t.h+(a[4]||0)]};
function splineClosed(p,step){const n=p.length,o=[];
  for(let i=0;i<n;i++){const p0=p[(i+n-1)%n],p1=p[i],p2=p[(i+1)%n],p3=p[(i+2)%n],k=Math.max(2,Math.round(hyp(p2[0]-p1[0],p2[1]-p1[1])/step));
    for(let q=0;q<k;q++){const t=q/k,t2=t*t,t3=t2*t,f=(a,b,c,d)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);o.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])])}}
  return o}
/* every world feature in world coordinates: seas (a coast line plus closing points), lakes (rings), rivers (ribbons) and highways */
function features(D,lay){
  const F=D.features,out={seas:[],lakes:[],rivers:[],roads:[]};
  for(const s of F.seas||[]){const coast=spline(s.pts.map(a=>anchor(lay,a)),60);out.seas.push({name:s.name,coast,poly:coast.concat(s.close.map(a=>anchor(lay,a))),shore:coast})}
  for(const s of F.lakes||[]){let ctl;
    if(s.pts)ctl=s.pts.map(a=>anchor(lay,a));
    else{const c=anchor(lay,s.c),n=s.n||12;ctl=[];for(let i=0;i<n;i++){const a=i/n*6.283185307179586,wob=1+(ihash(s.seed||1,i,7)-.5)*(s.wob==null?.4:s.wob);ctl.push([c[0]+WG.tcos(a)*s.rx*wob,c[1]+WG.tsin(a)*s.ry*wob])}}
    const ring=splineClosed(ctl,55);out.lakes.push({name:s.name,poly:ring,shore:ring.concat([ring[0]])})}
  for(const s of F.rivers||[]){const c=spline(s.pts.map(a=>anchor(lay,a)),55),w0=s.w[0],w1=s.w[1];out.rivers.push({name:s.name,pts:c,w:[w0,w1],poly:ribbon(c,f=>w0+(w1-w0)*f),fork:!!s.fork})}
  for(const s of F.roads||[]){out.roads.push({name:s.name,cls:s.cls||'m',pts:spline(s.pts.map(a=>anchor(lay,a)),48)})}
  return out;
}
/* is a world point in open water? */
function inWater(F,x,y){for(const s of F.seas)if(pip(s.poly,x,y))return true;for(const s of F.lakes)if(pip(s.poly,x,y))return true;for(const s of F.rivers)if(pip(s.poly,x,y))return true;return false}
/* gates: where roads cross the border between two neighbouring districts. Both sides compute the same list, so a road leaving one district arrives in the next. */
function gates(D,lay,F){
  const out={};for(const t of lay.list)out[t.id]=[];
  lay.edges.forEach((e,ei)=>{
    const A=lay.tiles[e.a],B=lay.tiles[e.b],L=e.s1-e.s0,n=Math.max(1,Math.min(7,Math.floor(L/330))),seed=(D.seed+ei*131)|0;
    for(let k=0;k<n;k++){
      const pos=e.s0+(k+.5+(ihash(seed,k,1)-.5)*.5)*L/n;
      if(pos<e.s0+70||pos>e.s1-70)continue;
      const arterial=(L>=700&&ihash(seed,k,2)<(n>3?.34:.5))||(k===0&&n===1&&L>=600),cls=arterial?'a':'s';
      let ax,ay,bx,by;
      if(e.dir==='E'){ax=e.xa;ay=pos;bx=e.xb;by=pos}else{ax=pos;ay=e.ya;bx=pos;by=e.yb}
      if(inWater(F,ax,ay)||inWater(F,bx,by))continue;
      const ca=[ax,ay],cb=[bx,by];
      out[e.a].push({side:e.dir==='E'?'E':'S',x:ca[0],y:ca[1],cls,pair:e.b,i:ei,k});
      out[e.b].push({side:e.dir==='E'?'W':'N',x:cb[0],y:cb[1],cls,pair:e.a,i:ei,k});
    }
  });
  return out;
}
Object.assign(WG,{anchor,features,gates,inWater,splineClosed});
})(WG);
/* WORLD_WORLD:END */
