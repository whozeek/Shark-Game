/* WORLD_GEN:BEGIN  (tools/world/world_gen.js, injected into rush-hour-routes.html by tools/world/inject_world.py; edit that file, not the copy in the game)
   Seeded, deterministic generator for the invented world of Aldermere. It turns the small data in WORLD_DATA (tools/world/world_data.js: a layout tree, districts with an
   archetype and a seed, and a few world features: sea, lakes, rivers, highways) into the free-form road graphs ('ff' format, see buildCityFF/ffGraph) of every district.
   Determinism: only + - * / sqrt, floor, min, max and integer ops are used (no sin, cos, pow, random), and every emitted coordinate is rounded to 0.1, so the same seed gives
   byte-identical graphs on every device and engine (saves refer to node ids). Nothing here copies real geometry: the style numbers (junction mix, dead-end share, edge lengths,
   bends) come from tools/world/measure_style.py, which only measures statistics of a real street network. */
const WG=(function(){
'use strict';
const S=100,MARGIN=90,PI=3.141592653589793;
/* ---------- deterministic maths ---------- */
function tsin(x){x=x-6.283185307179586*Math.floor((x+PI)/6.283185307179586);const q=x*x;return x*(1-q/6*(1-q/20*(1-q/42*(1-q/72*(1-q/110*(1-q/156*(1-q/210)))))))}
const tcos=x=>tsin(x+1.5707963267948966);
function mulberry(a){return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function hstr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function ihash(a,b,c){let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483647);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
const smooth3=t=>t*t*(3-2*t);
function vnoise(x,y,seed){const xi=Math.floor(x),yi=Math.floor(y),fx=smooth3(x-xi),fy=smooth3(y-yi),a=ihash(xi,yi,seed),b=ihash(xi+1,yi,seed),c=ihash(xi,yi+1,seed),d=ihash(xi+1,yi+1,seed);return(a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy}
const r1=v=>Math.round(v*10)/10;
const hyp=(x,y)=>Math.sqrt(x*x+y*y);
function norm(x,y){const l=hyp(x,y)||1;return[x/l,y/l]}
function rot(dx,dy,a){const c=tcos(a),s=tsin(a);return[dx*c-dy*s,dx*s+dy*c]}
function plen(p){let l=0;for(let i=0;i+1<p.length;i++)l+=hyp(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]);return l}
/* point at arc length s along a polyline: [x,y,tx,ty] */
function along(p,s){for(let i=0;i+1<p.length;i++){const l=hyp(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]);if(s<=l||i+2===p.length){const t=l?Math.min(1,s/l):0,n=norm(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]);return[p[i][0]+(p[i+1][0]-p[i][0])*t,p[i][1]+(p[i+1][1]-p[i][1])*t,n[0],n[1]]}s-=l}return[p[0][0],p[0][1],1,0]}
/* Catmull-Rom through control points, about `step` units between samples */
function spline(w,step){
  if(w.length<3)return w.map(p=>[p[0],p[1]]);const o=[[w[0][0],w[0][1]]];
  for(let i=0;i+1<w.length;i++){
    const p0=w[Math.max(0,i-1)],p1=w[i],p2=w[i+1],p3=w[Math.min(w.length-1,i+2)],n=Math.max(1,Math.round(hyp(p2[0]-p1[0],p2[1]-p1[1])/step));
    for(let k=1;k<=n;k++){const t=k/n,t2=t*t,t3=t2*t,q=(a,b,c,d)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);o.push(k===n?[p2[0],p2[1]]:[q(p0[0],p1[0],p2[0],p3[0]),q(p0[1],p1[1],p2[1],p3[1])])}
  }
  return o;
}
function resample(p,step){const L=plen(p),n=Math.max(1,Math.round(L/step)),o=[];for(let i=0;i<=n;i++){const q=along(p,L*i/n);o.push([q[0],q[1]])}return o}
function pip(poly,x,y){let ins=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])ins=!ins}return ins}
function segInt(ax,ay,bx,by,cx,cy,dx,dy){const d1x=bx-ax,d1y=by-ay,d2x=dx-cx,d2y=dy-cy,den=d1x*d2y-d1y*d2x;if(Math.abs(den)<1e-9)return null;
  const t=((cx-ax)*d2y-(cy-ay)*d2x)/den,u=((cx-ax)*d1y-(cy-ay)*d1x)/den;if(t<0||t>1||u<0||u>1)return null;return{t,u,x:ax+d1x*t,y:ay+d1y*t}}
function segPt(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;let t=l2?((px-ax)*dx+(py-ay)*dy)/l2:0;t=t<0?0:t>1?1:t;const x=ax+dx*t,y=ay+dy*t;return{d:hyp(px-x,py-y),t,x,y}}
/* clip a polyline to a rectangle: runs of points inside, cut exactly on the rectangle edges */
function clipLine(p,x0,y0,x1,y1){
  const out=[];let cur=null;
  for(let i=0;i+1<p.length;i++){
    const a=p[i],b=p[i+1],dx=b[0]-a[0],dy=b[1]-a[1];let t0=0,t1=1,ok=true;
    for(const[pp,q]of[[-dx,a[0]-x0],[dx,x1-a[0]],[-dy,a[1]-y0],[dy,y1-a[1]]]){
      if(pp===0){if(q<0){ok=false;break}}else{const t=q/pp;if(pp<0){if(t>t1){ok=false;break}if(t>t0)t0=t}else{if(t<t0){ok=false;break}if(t<t1)t1=t}}}
    if(!ok||t1-t0<1e-9){cur=null;continue}
    const A=[a[0]+dx*t0,a[1]+dy*t0],B=[a[0]+dx*t1,a[1]+dy*t1];
    if(t0>0||!cur){cur=[A];out.push(cur)}
    cur.push(B);if(t1<1)cur=null;
  }
  return out.filter(l=>l.length>1);
}
/* clip a polygon to a rectangle (Sutherland-Hodgman) */
function clipPoly(poly,x0,y0,x1,y1){
  let o=poly;
  const edges=[[p=>p[0]>=x0,(a,b)=>{const t=(x0-a[0])/(b[0]-a[0]);return[x0,a[1]+(b[1]-a[1])*t]}],[p=>p[0]<=x1,(a,b)=>{const t=(x1-a[0])/(b[0]-a[0]);return[x1,a[1]+(b[1]-a[1])*t]}],
    [p=>p[1]>=y0,(a,b)=>{const t=(y0-a[1])/(b[1]-a[1]);return[a[0]+(b[0]-a[0])*t,y0]}],[p=>p[1]<=y1,(a,b)=>{const t=(y1-a[1])/(b[1]-a[1]);return[a[0]+(b[0]-a[0])*t,y1]}]];
  for(const[inside,ix]of edges){const inp=o;o=[];if(!inp.length)break;
    for(let i=0;i<inp.length;i++){const a=inp[(i+inp.length-1)%inp.length],b=inp[i],ia=inside(a),ib=inside(b);
      if(ib){if(!ia)o.push(ix(a,b));o.push(b)}else if(ia)o.push(ix(a,b))}}
  return o.length>2?o:[];
}
/* a river ribbon: polygon of constant width around a polyline */
function ribbon(p,w){const L=[],R=[];
  for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],n=norm(b[0]-a[0],b[1]-a[1]),ww=typeof w==='function'?w(i/(p.length-1)):w;L.push([p[i][0]-n[1]*ww/2,p[i][1]+n[0]*ww/2]);R.push([p[i][0]+n[1]*ww/2,p[i][1]-n[0]*ww/2])}
  return L.concat(R.reverse());
}
/* ---------- the road network under construction ---------- */
function SegIdx(){this.m=new Map();this.segs=[];this.stamp=0;this.seen=[]}
SegIdx.prototype={
  C:64,
  add(ax,ay,bx,by,way){const id=this.segs.length;this.segs.push([ax,ay,bx,by,way]);const C=this.C;
    for(let cx=Math.floor(Math.min(ax,bx)/C);cx<=Math.floor(Math.max(ax,bx)/C);cx++)for(let cy=Math.floor(Math.min(ay,by)/C);cy<=Math.floor(Math.max(ay,by)/C);cy++){const k=cx*4096+cy;let l=this.m.get(k);if(!l)this.m.set(k,l=[]);l.push(id)}return id},
  query(x0,y0,x1,y1){const C=this.C,o=[];this.stamp++;
    for(let cx=Math.floor(x0/C);cx<=Math.floor(x1/C);cx++)for(let cy=Math.floor(y0/C);cy<=Math.floor(y1/C);cy++){const l=this.m.get(cx*4096+cy);if(l)for(const id of l)if(this.seen[id]!==this.stamp){this.seen[id]=this.stamp;o.push(id)}}return o}
};
function Net(){this.ways=[];this.ix=new SegIdx()}
Net.prototype={
  add(name,cls,pts,o){const w={name,cls,pts,o:o||{}};for(let i=0;i+1<pts.length;i++)this.ix.add(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],w);this.ways.push(w);return w},
  /* nearest road within r of a point (not counting `skip`): {d,x,y,way} */
  near(x,y,r,skip){let best=null;for(const id of this.ix.query(x-r,y-r,x+r,y+r)){const s=this.ix.segs[id];if(s[4]===skip)continue;const h=segPt(x,y,s[0],s[1],s[2],s[3]);if(h.d<=r&&(!best||h.d<best.d))best={d:h.d,x:h.x,y:h.y,way:s[4],dx:s[2]-s[0],dy:s[3]-s[1]}}return best},
  /* first crossing of the segment a-b with a road (not `skip`) */
  hit(ax,ay,bx,by,skip){let best=null;for(const id of this.ix.query(Math.min(ax,bx)-1,Math.min(ay,by)-1,Math.max(ax,bx)+1,Math.max(ay,by)+1)){const s=this.ix.segs[id];if(s[4]===skip)continue;const h=segInt(ax,ay,bx,by,s[0],s[1],s[2],s[3]);if(h&&(!best||h.t<best.t))best={t:h.t,x:h.x,y:h.y,way:s[4]}}return best},
  count(){const h=new Map();let n=0;for(const w of this.ways)for(const p of w.pts){const cx=Math.floor(p[0]/10),cy=Math.floor(p[1]/10);let f=false;
    for(let i=-1;i<=1&&!f;i++)for(let j=-1;j<=1&&!f;j++){const l=h.get((cx+i)*4096+cy+j);if(l)for(const q of l)if(hyp(q[0]-p[0],q[1]-p[1])<10){f=true;break}}
    if(!f){n++;const k=cx*4096+cy;let l=h.get(k);if(!l)h.set(k,l=[]);l.push(p)}}return n}
};
return{S,MARGIN,tsin,tcos,mulberry,hstr,ihash,vnoise,r1,hyp,norm,rot,plen,along,spline,resample,pip,segInt,segPt,clipLine,clipPoly,ribbon,Net,SegIdx,smooth3,
  _extend(o){Object.assign(this,o)}};
})();
/* WORLD_GEN:END */
