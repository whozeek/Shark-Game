/* WORLD_ARCH:BEGIN  (tools/world/world_arch.js: the district generator. One function per archetype, all built from the same few primitives) */
(function(WG){
'use strict';
const{S,MARGIN,tsin,tcos,mulberry,hstr,ihash,vnoise,r1,hyp,norm,rot,plen,along,spline,resample,pip,segPt,clipLine,clipPoly,Net}=WG;
const NAME_A=['Road','Avenue','Boulevard','Way','Parkway','Drive'],NAME_S=['Street','Lane','Row','Close','Walk','Court','Terrace','Place','Gardens','Mews'];
const shuffle=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a};
const area=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return a/2};
const bbox=p=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of p){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1]}return[x0,y0,x1,y1]};
const inBox=(b,x,y)=>x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3];
function blob(c,rx,ry,n,R,wob){const o=[],ph=R()*6.28;for(let i=0;i<n;i++){const a=ph+i/n*6.283185307179586,w=1+(R()-.5)*(wob==null?.35:wob);o.push([c[0]+tcos(a)*rx*w,c[1]+tsin(a)*ry*w])}return o}
function smoothBlob(c,rx,ry,n,R,wob){return WG.splineClosed(blob(c,rx,ry,n,R,wob),40)}

/* ---------- the district build context ---------- */
function Ctx(D,lay,F,G,id,k){
  const t=lay.tiles[id],d=lay.byId.get(id),city=D.cities[d.city],R=mulberry((D.seed*7919+d.seed*104729+hstr(id))|0);
  const lx=t.ax+MARGIN,ly=t.ay+MARGIN,mx=t.cols*S,my=t.rows*S,F0=-MARGIN,F1x=mx+MARGIN,F1y=my+MARGIN;
  const loc=p=>[p[0]-lx,p[1]-ly];
  const c={D,lay,F,t,d,city,id,R,k:k||1,lx,ly,mx,my,x0:F0,y0:F0,x1:F1x,y1:F1y,net:new Net(),parks:[],zones:[],pois:[],water:[],shores:[],rivers:[],gates:(G[id]||[]).map(g=>({side:g.side,x:g.x-lx,y:g.y-ly,cls:g.cls,pair:g.pair})),used:new Set()};
  /* the world's water, clipped to this district's frame */
  const fr=[t.ax,t.ay,t.ax+t.w,t.ay+t.h];
  const addWater=poly=>{const q=clipPoly(poly,fr[0],fr[1],fr[2],fr[3]);if(q.length>2&&Math.abs(area(q))>1500){const l=q.map(loc);c.water.push({p:l,b:bbox(l)})}};
  for(const s of F.seas)addWater(s.poly);for(const s of F.lakes)addWater(s.poly);
  for(const s of F.rivers){addWater(s.poly);
    for(const pc of clipLine(s.pts,fr[0],fr[1],fr[2],fr[3])){const l=pc.map(loc);let m=pc[(pc.length/2)|0],bi=0,bd=1e18;s.pts.forEach((q,i)=>{const dd=(q[0]-m[0])*(q[0]-m[0])+(q[1]-m[1])*(q[1]-m[1]);if(dd<bd){bd=dd;bi=i}});
      if(plen(l)>200)c.rivers.push({pts:l,w:s.w[0]+(s.w[1]-s.w[0])*bi/(s.pts.length-1),name:s.name})}}
  for(const s of F.seas)for(const pc of clipLine(s.coast,fr[0],fr[1],fr[2],fr[3]))if(plen(pc)>150)c.shores.push({pts:pc.map(loc),land:'left'});
  for(const s of F.lakes){const ring=s.shore;for(const pc of clipLine(ring,fr[0],fr[1],fr[2],fr[3]))if(plen(pc)>150){const a=area(s.poly);c.shores.push({pts:pc.map(loc),land:a>0?'left':'right'})}}
  /* names: a themed list per city, never repeated inside a district */
  const words=shuffle(city.names.slice(),R);let wi=0;
  c.name=cls=>{const w=words[wi++%words.length]+(wi>words.length?' '+(Math.floor(wi/words.length)+1):''),list=cls==='a'?NAME_A:NAME_S;return w+' '+list[Math.floor(R()*list.length)]};
  c.wet=(x,y)=>{for(const w of c.water)if(inBox(w.b,x,y)&&pip(w.p,x,y))return true;return false};
  c.inPark=(x,y)=>{for(const w of c.parks)if(inBox(w.b,x,y)&&pip(w.p,x,y))return true;return false};
  c.inside=(x,y)=>x>=F0&&x<=F1x&&y>=F0&&y<=F1y;
  c.free=(x,y)=>x>=F0&&x<=F1x&&y>=F0&&y<=F1y&&!c.wet(x,y)&&!c.inPark(x,y);
  c.freeP=(x,y,pad)=>c.free(x,y)&&c.free(x+pad,y)&&c.free(x-pad,y)&&c.free(x,y+pad)&&c.free(x,y-pad);
  c.land=(x,y)=>x>=0&&x<=mx&&y>=0&&y<=my&&!c.wet(x,y);
  /* split a polyline where it crosses water: land pieces and bridge pieces (a little longer than the water, so the deck starts on the bank) */
  c.split=pts=>{
    const out=[];let cur=[pts[0]],wet=c.wet(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],L=hyp(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/18));let pa=a;
      for(let q=1;q<=n;q++){const p=q===n?b:[a[0]+(b[0]-a[0])*q/n,a[1]+(b[1]-a[1])*q/n],w=c.wet(p[0],p[1]);
        if(w!==wet){let lo=pa,hi=p;for(let it=0;it<8;it++){const m=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2];if(c.wet(m[0],m[1])===wet)lo=m;else hi=m}
          const X=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2],u=norm(b[0]-a[0],b[1]-a[1]),X1=wet?[X[0]+u[0]*8,X[1]+u[1]*8]:[X[0]-u[0]*8,X[1]-u[1]*8];
          cur.push(X1);out.push({pts:cur,br:wet});cur=[X1];wet=w}
        pa=p}
      cur.push(b);
    }
    out.push({pts:cur,br:wet});return out;
  };
  const clampP=p=>[Math.max(F0,Math.min(F1x,p[0])),Math.max(F0,Math.min(F1y,p[1]))];
  /* add a road; across water it becomes bridge pieces (unless noBridge) */
  c.road=(name,cls,pts,o)=>{
    o=o||{};pts=pts.map(clampP);const ded=[pts[0]];for(const p of pts)if(hyp(p[0]-ded[ded.length-1][0],p[1]-ded[ded.length-1][1])>3)ded.push(p);pts=ded;if(pts.length<2)return null;
    let last=null;
    for(const pc of c.split(pts)){if(pc.pts.length<2||plen(pc.pts)<6)continue;if(pc.br&&o.noBridge)continue;last=c.net.add(name,cls,pc.pts,{br:pc.br})}
    return last;
  };
  c.P=(fx,fy)=>[fx*mx,fy*my];
  c.gates0=side=>c.gates.filter(g=>g.side===side);
  return c;
}
/* ---------- street growth: new streets branch off existing ones and stop at obstacles, join roads they meet, or end in cul-de-sacs ---------- */
function growOne(c,sx,sy,dx,dy,o,parent){
  const R=c.R,net=c.net,pts=[[sx,sy]];
  if(net.near(sx,sy,o.sep*.85,parent))return null;
  if(!c.free(sx+dx*o.step,sy+dy*o.step)||(o.mask&&!o.mask(sx+dx*o.step,sy+dy*o.step)))return null;
  let x=sx,y=sy,len=0,snapped=false,i=0;
  while(len<o.maxLen){
    if(o.field){const f=o.field(x,y,dx,dy,R);const n=norm(dx*(1-o.pull)+f[0]*o.pull,dy*(1-o.pull)+f[1]*o.pull);dx=n[0];dy=n[1]}
    const a=(R()-.5)*2*o.curv;[dx,dy]=rot(dx,dy,a);
    const nx=x+dx*o.step,ny=y+dy*o.step;
    if(!c.free(nx,ny)||(o.mask&&!o.mask(nx,ny)))break;
    const h=net.hit(x,y,nx,ny,i<1?parent:null);
    if(h){pts.push([h.x,h.y]);snapped=true;break}
    if(i>=1){
      const nr=net.near(nx,ny,o.snap,i<3?parent:null);
      if(nr){const vx=nr.x-nx,vy=nr.y-ny,d=hyp(vx,vy)||1,dot=(vx*dx+vy*dy)/d;
        if(dot>.15||d<o.snap*.55){if(c.free(nr.x,nr.y)||true){pts.push([nr.x,nr.y]);snapped=true;break}}
        else if(d<o.sep*.5)break}
    }
    pts.push([nx,ny]);x=nx;y=ny;len+=o.step;i++;
  }
  if(!snapped){if(pts.length<3||len<o.minLen)return null;if(R()>o.pDead)return null}
  else if(pts.length<2)return null;
  if(!snapped&&o.bulb&&R()<o.bulb)cul(c,pts,o);
  const w=net.add(c.name(o.cls),o.cls,pts,{});c.made=(c.made||0)+1;return w;
}
/* a turning bulb at the end of a cul-de-sac */
function cul(c,pts,o){
  const n=pts.length,e=pts[n-1],p=pts[n-2],u=norm(e[0]-p[0],e[1]-p[1]),r=17,ce=[e[0]+u[0]*r,e[1]+u[1]*r];
  for(let i=1;i<=6;i++){const a=i/6*6.283185307179586;pts.push([ce[0]-u[0]*r*tcos(a)+(-u[1])*r*tsin(a)*(i%6===0?0:1),ce[1]-u[1]*r*tcos(a)+u[0]*r*tsin(a)*(i%6===0?0:1)])}
}
function grow(c,o){
  const R=c.R,net=c.net;
  o=Object.assign({step:38,curv:.14,spacing:130,sep:72,snap:48,cls:'s',maxLen:800,minLen:76,pDead:.55,angJit:.12,field:null,pull:.3,axis:null,maxWays:300,sides:[-1,1],pStart:.85,children:true,mask:null,budget:1e9,gens:6,parents:null,bulb:0,startOff:.3},o);
  o.spacing*=c.k;o.sep*=Math.sqrt(c.k);
  let frontier=o.parents||net.ways.filter(w=>w.cls!=='m').slice(),made=0;
  for(let gen=0;gen<o.gens&&frontier.length&&made<o.maxWays;gen++){
    const cands=[];
    for(const w of frontier){
      const L=plen(w.pts);let s=o.spacing*(o.startOff+R()*.6);
      while(s<L-o.spacing*.2){const p=along(w.pts,s);
        for(const side of o.sides){if(R()>o.pStart)continue;cands.push({x:p[0],y:p[1],tx:p[2],ty:p[3],side,w})}
        s+=o.spacing*(.85+R()*.3)}
    }
    shuffle(cands,R);const next=[];
    for(const q of cands){
      if(made>=o.maxWays)break;
      if(made%6===0&&net.count()>=o.budget)return made;
      if(o.mask&&!o.mask(q.x,q.y))continue;
      let dx=-q.ty*q.side,dy=q.tx*q.side;
      if(o.axis!=null){const ca=tcos(o.axis),sa=tsin(o.axis),ax=[ca,sa,-sa,ca];let best=null,bd=-2;
        for(const[ux,uy]of[[ax[0],ax[1]],[ax[2],ax[3]],[-ax[0],-ax[1]],[-ax[2],-ax[3]]]){const dd=ux*dx+uy*dy;if(dd>bd){bd=dd;best=[ux,uy]}}dx=best[0];dy=best[1]}
      [dx,dy]=rot(dx,dy,(R()-.5)*2*o.angJit);
      const w=growOne(c,q.x,q.y,dx,dy,o,q.w);if(w){next.push(w);made++}
    }
    frontier=o.children?next:[];
  }
  return made;
}
/* ---------- primitives ---------- */
/* a gently wandering road between two points */
function spine(c,A,B,o){
  o=Object.assign({amp:.1,n:3,cls:'a',step:42,name:null},o);
  const d=hyp(B[0]-A[0],B[1]-A[1])||1,nx=-(B[1]-A[1])/d,ny=(B[0]-A[0])/d,ctl=[A];
  for(let i=1;i<=o.n;i++){const t=i/(o.n+1),off=(c.R()-.5)*2*o.amp*d;ctl.push([A[0]+(B[0]-A[0])*t+nx*off,A[1]+(B[1]-A[1])*t+ny*off])}
  ctl.push(B);return c.road(o.name||c.name(o.cls),o.cls,spline(ctl,o.step),o);
}
/* the gate roads: arterial gates are joined by spines through the middle, every other gate grows inward until it meets a road */
function skeleton(c,o){
  o=Object.assign({hub:[c.mx*.5,c.my*.5],amp:.1,spread:.12},o);
  const ga=c.gates.filter(g=>g.cls==='a'),inward=g=>g.side==='W'?[1,0]:g.side==='E'?[-1,0]:g.side==='N'?[0,1]:[0,-1];
  const inn=(g,dd)=>{const u=inward(g);return[g.x+u[0]*dd,g.y+u[1]*dd]};
  const used=new Set();
  // pair the arterial gates that lie furthest apart
  const pairs=[];const rest=ga.slice();
  while(rest.length>=2){let best=null,bd=-1;for(let i=0;i<rest.length;i++)for(let j=i+1;j<rest.length;j++){const d=hyp(rest[i].x-rest[j].x,rest[i].y-rest[j].y);if(d>bd){bd=d;best=[i,j]}}
    pairs.push([rest[best[0]],rest[best[1]]]);rest.splice(best[1],1);rest.splice(best[0],1)}
  for(const[A,B]of pairs){
    const h=[o.hub[0]+(c.R()-.5)*c.mx*o.spread,o.hub[1]+(c.R()-.5)*c.my*o.spread],ctl=[[A.x,A.y],inn(A,160),h,inn(B,160),[B.x,B.y]];
    const jit=ctl.map((p,i)=>i===0||i===4?p:[p[0]+(c.R()-.5)*60,p[1]+(c.R()-.5)*60]);
    c.road(c.name('a'),'a',spline(jit,42));used.add(A);used.add(B);
  }
  for(const g of rest){const u=inward(g);growGate(c,g,'a',u)}
  c.skel=true;
}
function growGate(c,g,cls,u){
  const A=[g.x,g.y],p1=[g.x+u[0]*(MARGIN+22),g.y+u[1]*(MARGIN+22)];
  if(!c.free(p1[0],p1[1])||!c.free(g.x+u[0]*40,g.y+u[1]*40)){return null}
  const R=c.R,net=c.net,pts=[A,p1];let x=p1[0],y=p1[1],dx=u[0],dy=u[1],len=0,snapped=false,step=cls==='a'?42:36,cx=c.mx*.5,cy=c.my*.5;
  for(let i=0;len<2400;i++){
    const tx=cx-x,ty=cy-y,td=hyp(tx,ty)||1,pull=cls==='a'?.1:.05;
    let n=norm(dx+tx/td*pull,dy+ty/td*pull);dx=n[0];dy=n[1];[dx,dy]=rot(dx,dy,(R()-.5)*(cls==='a'?.1:.22));
    const nx=x+dx*step,ny=y+dy*step;
    if(!c.free(nx,ny)){const nr=net.near(x,y,260);if(nr&&!c.wet(nr.x,nr.y)){pts.push([nr.x,nr.y]);snapped=true}break}
    const h=net.hit(x,y,nx,ny,null);if(h){pts.push([h.x,h.y]);snapped=true;break}
    const nr=net.near(nx,ny,cls==='a'?70:58,null);
    if(nr&&hyp(nr.x-nx,nr.y-ny)<(cls==='a'?70:58)){const vx=nr.x-nx,vy=nr.y-ny,dd=hyp(vx,vy)||1;if((vx*dx+vy*dy)/dd>-.2||len>600){pts.push([nr.x,nr.y]);snapped=true;break}}
    pts.push([nx,ny]);x=nx;y=ny;len+=step;
  }
  if(!snapped&&len<200)return null;
  return c.road(c.name(cls),cls,pts);
}
function gateStubs(c){for(const g of c.gates){if(g.done)continue;const u=g.side==='W'?[1,0]:g.side==='E'?[-1,0]:g.side==='N'?[0,1]:[0,-1];if(c.net.near(g.x,g.y,20))continue;g.done=true;growGate(c,g,g.cls,u)}}
/* a road offset from a shore line (land side) */
function shoreRoads(c,off,cls,o){
  o=o||{};let n=0;
  for(const sh of c.shores){
    const pts=resample(sh.pts,50),out=[];
    for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],u=norm(b[0]-a[0],b[1]-a[1]),nl=sh.land==='left'?[u[1],-u[0]]:[-u[1],u[0]];
      const wob=o.wob?(vnoise(pts[i][0]*.004,pts[i][1]*.004,c.d.seed)-.5)*o.wob:0;out.push([pts[i][0]+nl[0]*(off+wob),pts[i][1]+nl[1]*(off+wob)])}
    for(const pc of clipLine(spline(out,46),c.x0,c.y0,c.x1,c.y1)){if(plen(pc)<160)continue;c.road(o.name||c.name(cls),cls,pc);n++}
  }
  return n;
}
/* roads along both banks of every river piece, and bridges across them */
function bankRoads(c,o){
  o=Object.assign({off:46,cls:'a',bridges:2,bcls:'a',both:true,gap:520},o);
  for(const rv of c.rivers){
    const pts=resample(rv.pts,50),sides=o.both?[1,-1]:[1];
    for(const sd of sides){
      const out=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],u=norm(b[0]-a[0],b[1]-a[1]),off=rv.w/2+o.off+(vnoise(p[0]*.005,p[1]*.005,3)-.5)*30;return[p[0]-u[1]*off*sd,p[1]+u[0]*off*sd]});
      for(const pc of clipLine(spline(out,46),c.x0,c.y0,c.x1,c.y1))if(plen(pc)>200)c.road(c.name(o.cls),o.cls,pc,{noBridge:true});
    }
    const L=plen(pts);let nb=0;const cuts=[];
    for(let tries=0;nb<o.bridges&&tries<14;tries++){
      const s=L*(.12+.76*((nb+.5+(c.R()-.5)*.5)/Math.max(1,o.bridges)));const p=along(pts,Math.max(120,Math.min(L-120,s)));
      if(p[0]<-20||p[0]>c.mx+20||p[1]<-20||p[1]>c.my+20)continue;
      if(cuts.some(q=>hyp(q[0]-p[0],q[1]-p[1])<o.gap))continue;
      const nx=-p[3],ny=p[2],h=rv.w/2+95;
      const A=[p[0]+nx*h,p[1]+ny*h],B=[p[0]-nx*h,p[1]-ny*h];
      if(c.wet(A[0],A[1])||c.wet(B[0],B[1]))continue;
      cuts.push(p);nb++;c.road(c.name(o.bcls),o.bcls,[A,[A[0]-nx*(h*.34),A[1]-ny*(h*.34)],[B[0]+nx*(h*.34),B[1]+ny*(h*.34)],B]);
    }
  }
}
/* a ring road: a wobbly ellipse */
function ringRoad(c,cen,rx,ry,o){
  o=Object.assign({cls:'a',wob:.1,n:14,step:44},o);const ph=c.R()*6.28,ctl=[];
  for(let i=0;i<o.n;i++){const a=ph+i/o.n*6.283185307179586,w=1+(c.R()-.5)*2*o.wob;ctl.push([cen[0]+tcos(a)*rx*w,cen[1]+tsin(a)*ry*w])}
  const ring=WG.splineClosed(ctl,o.step);ring.push(ring[0].slice());
  return{way:c.road(o.name||c.name(o.cls),o.cls,ring),pts:ring};
}
/* a block of straight streets on a (slightly rotated) grid */
function gridBlock(c,box,ang,sp,o){
  o=Object.assign({cls:'s',jit:.06,skip:.08,mainEvery:4,mcls:'a',bend:.012,keep:null},o);sp*=Math.sqrt(c.k)*Math.sqrt(Math.sqrt(c.k));
  const ca=tcos(ang),sa=tsin(ang),cx=(box[0]+box[2])/2,cy=(box[1]+box[3])/2,hw=Math.max(box[2]-box[0],box[3]-box[1])*.75;
  let made=0;
  for(const fam of[0,1]){
    const n=Math.ceil(hw*2/sp),off0=(c.R()-.5)*sp*.4;
    for(let i=0;i<=n;i++){
      if(c.R()<o.skip&&i%o.mainEvery!==0)continue;
      const off=-hw+i*sp+off0+(c.R()-.5)*sp*o.jit*2,main=i%o.mainEvery===Math.floor(o.mainEvery/2);
      const u=fam?[-sa,ca]:[ca,sa],v=fam?[ca,sa]:[-sa,ca];   // u: direction of the line, v: its normal
      const pts=[];for(let s=-hw;s<=hw+60;s+=90){const wob=(vnoise(s*.01+i*7,off*.01,c.d.seed)-.5)*sp*o.bend*10;const p=[cx+u[0]*s+v[0]*(off+wob),cy+u[1]*s+v[1]*(off+wob)];pts.push(p)}
      // keep only the run that lies inside the box and on free ground
      let run=[];const flush=()=>{if(run.length>1&&plen(run)>sp*.9){c.road(c.name(main?o.mcls:o.cls),main?o.mcls:o.cls,run,{noBridge:true});made++}run=[]};
      const dense=resample(pts,30);
      for(const p of dense){if(inBox(box,p[0],p[1])&&c.free(p[0],p[1])&&c.inside(p[0],p[1])&&(!o.keep||o.keep(p[0],p[1])))run.push(p);else flush()}
      flush();
    }
  }
  return made;
}
/* diagonal avenues through a point */
function diagonals(c,cen,n,len,o){
  o=Object.assign({cls:'a',ph:c.R()*3},o);let made=0;
  for(let i=0;i<n;i++){const a=o.ph+i*3.141592653589793/n+(c.R()-.5)*.25,u=[tcos(a),tsin(a)];
    const A=[cen[0]-u[0]*len,cen[1]-u[1]*len],B=[cen[0]+u[0]*len,cen[1]+u[1]*len];
    if(c.free(cen[0],cen[1])){spine(c,A,B,{amp:.03,n:2,cls:o.cls,noBridge:true});made++}}
  return made;
}
function park(c,cen,rx,ry,o){
  o=o||{};const p=smoothBlob(cen,rx,ry,9,c.R,o.wob);
  for(const q of p)if(c.wet(q[0],q[1])||q[0]<0||q[1]<0||q[0]>c.mx||q[1]>c.my)return null;
  for(const q of p)if(c.net.near(q[0],q[1],38))return null;
  c.parks.push({p,b:bbox(p),kind:o.kind||'park'});return p;
}
function wood(c,cen,rx,ry,wob){const p=smoothBlob(cen,rx,ry,9,c.R,wob);c.zones.push(['.',p]);c.parks.push({p,b:bbox(p),kind:'wood',z:1});return p}
function zoneB(c,cen,rx,ry){const p=smoothBlob(cen,rx,ry,8,c.R,.25);c.zones.push(['B',p]);return p}
/* a spot for a landmark: beside a road, clear of everything else */
function poiSpot(c,prefer,minD){
  const R=c.R,cand=[];
  for(const w of c.net.ways){if(w.cls==='m')continue;const L=plen(w.pts);for(let s=40;s<L-20;s+=60){const p=along(w.pts,s);for(const sd of[-1,1]){const x=p[0]-p[3]*sd*58,y=p[1]+p[2]*sd*58;
    if(x<80||y<80||x>c.mx-80||y>c.my-80||!c.freeP(x,y,30)||c.net.near(x,y,minD||50))continue;
    const dd=prefer?hyp(x-prefer[0],y-prefer[1]):0;cand.push([dd+R()*60,x,y])}}}
  cand.sort((a,b)=>a[0]-b[0]);return cand.length?[cand[0][1],cand[0][2]]:null;
}
function placePois(c,wanted,cen){
  const lm=c.d.lm||{};
  for(const L of wanted){const q=poiSpot(c,L.at||cen,50);if(q){c.pois.push([L.t,r1(q[0]),r1(q[1]),L.name||lm[L.t]||'']);}}
}
function hillField(cen,ccw){return(x,y,dx,dy)=>{const rx=x-cen[0],ry=y-cen[1],r=hyp(rx,ry)||1;let tx=-ry/r,ty=rx/r;if(tx*dx+ty*dy<0){tx=-tx;ty=-ty}return[tx,ty]}}
/* ---------- archetypes ---------- */
const ARCH={
  village(c){
    const{mx,my}=c;
    shoreRoads(c,46,'a',{name:'Quay Road',wob:30});skeleton(c,{hub:[mx*.5,my*.45]});
    const q=c.shores.length?along(resample(c.shores[0].pts,40),plen(c.shores[0].pts)*.5):[mx*.5,my*.7];
    spine(c,[mx*.46,-MARGIN],[q[0],q[1]-60],{n:3,amp:.07,name:'Market Street'});
    park(c,[mx*.2,my*.3],120,80);wood(c,[mx*.86,my*.12],150,90);zoneB(c,[q[0],q[1]-120],250,90);
    gateStubs(c);grow(c,{spacing:140,sep:74,curv:.3,pDead:.7,maxLen:460,step:36,bulb:.3,gens:4});
    placePois(c,[{t:'K',at:[mx*.5,my*.35]}],[mx*.5,my*.4]);
  },
  coastal(c){
    const{mx,my}=c;
    shoreRoads(c,52,'a',{wob:50});skeleton(c);
    if(!c.net.ways.some(w=>w.cls==='a')||c.net.ways.length<3)spine(c,[-MARGIN,my*.45],[mx+MARGIN,my*.5],{n:4,amp:.08});
    gateStubs(c);
    park(c,[mx*.7,my*.25],140,90);wood(c,[mx*.2,my*.12],200,100);zoneB(c,[mx*.5,my*.45],320,110);
    grow(c,{spacing:170,sep:84,curv:.16,pDead:.55,maxLen:600,axis:.15,pull:.25,field:(x,y,dx,dy)=>[tcos(.15),tsin(.15)]});
    grow(c,{spacing:120,sep:70,curv:.2,pDead:.6,maxLen:380,gens:3,children:true});
    placePois(c,[{t:'O'}],[mx*.5,my*.5]);
  },
  rivertown(c){
    const{mx,my}=c;
    skeleton(c);bankRoads(c,{off:44,bridges:2,both:true});
    const cen=c.rivers.length?(()=>{const p=along(resample(c.rivers[0].pts,40),plen(c.rivers[0].pts)*.5);return[p[0],p[1]]})():[mx*.5,my*.5];
    zoneB(c,cen,340,200);gateStubs(c);
    gridBlock(c,[cen[0]-420,cen[1]-330,cen[0]+420,cen[1]+330],.1+(c.R()-.5)*.3,112,{skip:.12,jit:.08});
    park(c,[cen[0]+(c.R()<.5?-1:1)*520,cen[1]+(c.R()<.5?-1:1)*320],130,90);
    grow(c,{spacing:150,sep:80,curv:.22,pDead:.6,maxLen:520,bulb:.25});
    placePois(c,[{t:'K'},{t:'O'}],cen);
  },
  oldgrid(c){
    const{mx,my}=c,cen=[mx*.5,my*.5],a0=(c.R()-.5)*.4;
    skeleton(c);bankRoads(c,{off:44,bridges:2,both:false});
    gateStubs(c);
    zoneB(c,cen,mx*.2,my*.2);
    gridBlock(c,[mx*.06,my*.06,mx*.94,my*.94],a0,106,{skip:.1,jit:.08,mainEvery:5,keep:(x,y)=>{const dx=(x-cen[0])/(mx*.52),dy=(y-cen[1])/(my*.52);return dx*dx+dy*dy<1.05}});
    diagonals(c,[cen[0]+mx*.05,cen[1]],1,Math.min(mx,my)*.4,{cls:'a'});
    park(c,[cen[0]-mx*.12,cen[1]+my*.12],110,80);
    grow(c,{spacing:130,sep:74,curv:.3,pDead:.6,maxLen:520,gens:5,bulb:.2});
    placePois(c,[{t:'K'}],cen);
  },
  downtown(c){
    const{mx,my}=c,cen=[mx*.48,my*.5],a0=(c.R()-.5)*.3;
    skeleton(c,{hub:cen});bankRoads(c,{off:44,bridges:2,both:false});gateStubs(c);
    zoneB(c,cen,mx*.2,my*.22);
    const R1=ringRoad(c,cen,mx*.2,my*.2,{wob:.07});
    gridBlock(c,[cen[0]-mx*.3,cen[1]-my*.3,cen[0]+mx*.3,cen[1]+my*.3],a0,100,{skip:.06,jit:.05,mainEvery:4,keep:(x,y)=>{const dx=(x-cen[0])/(mx*.3),dy=(y-cen[1])/(my*.3);return dx*dx+dy*dy<1}});
    diagonals(c,cen,2,Math.min(mx,my)*.45,{cls:'a'});
    gridBlock(c,[0,0,mx,my],a0+.6,125,{skip:.18,jit:.1,mainEvery:5,keep:(x,y)=>{const dx=(x-cen[0])/(mx*.3),dy=(y-cen[1])/(my*.3);return dx*dx+dy*dy>1.1}});
    park(c,[cen[0]+mx*.3,cen[1]-my*.2],100,70);
    grow(c,{spacing:140,sep:76,curv:.26,pDead:.6,maxLen:480,gens:4,bulb:.15});
    placePois(c,[{t:'O'},{t:'C',at:cen}],cen);
  },
  ringsub(c){
    const{mx,my}=c,cen=[mx*.5,my*.5],rx=mx*.3,ry=my*.3;
    skeleton(c);const rg=ringRoad(c,cen,rx,ry,{wob:.1,name:c.name('a')});
    for(let i=0;i<4;i++){const a=i*1.5708+.6+(c.R()-.5)*.4,u=[tcos(a),tsin(a)];spine(c,[cen[0]+u[0]*rx*.2,cen[1]+u[1]*ry*.2],[cen[0]+u[0]*rx*1.35,cen[1]+u[1]*ry*1.35],{n:2,amp:.04,cls:'a'})}
    gateStubs(c);park(c,cen,rx*.38,ry*.34,{wob:.2});zoneB(c,[cen[0]+rx*.7,cen[1]],130,100);
    wood(c,[mx*.9,my*.9],200,120);
    grow(c,{spacing:150,sep:84,curv:.24,pDead:.7,maxLen:430,gens:4,bulb:.35,mask:(x,y)=>true});
    placePois(c,[{t:'M',at:[cen[0]+rx,cen[1]]},{t:'K'}],cen);
  },
  hillsub(c){
    const{mx,my}=c,cen=[mx*(.3+c.R()*.4),my*(.3+c.R()*.4)];
    skeleton(c,{hub:cen});wood(c,cen,mx*.12,my*.1,.3);
    // a serpentine road to the top
    const g=c.gates[0],A=g?[g.x,g.y]:[-MARGIN,my*.5];spine(c,A,[cen[0]-mx*.13,cen[1]+my*.12],{n:5,amp:.16,cls:'a',name:'Ridge Road'});
    gateStubs(c);
    grow(c,{spacing:150,sep:90,curv:.3,pDead:.75,maxLen:500,gens:5,field:hillField(cen),pull:.26,bulb:.45});
    placePois(c,[{t:'O'},{t:'K'}],cen);
  },
  cul(c){
    const{mx,my}=c,cen=[mx*.5,my*.5];
    skeleton(c);ringRoad(c,cen,mx*.28,my*.26,{wob:.16,n:12});gateStubs(c);
    park(c,[mx*.2,my*.25],130,90);park(c,[mx*.78,my*.75],130,90);zoneB(c,[mx*.5,my*.5],200,100);
    grow(c,{spacing:120,sep:96,curv:.18,pDead:1,maxLen:300,gens:4,bulb:.8,step:34,pStart:.9});
    placePois(c,[{t:'K'},{t:'M'}],cen);
  },
  pass(c){
    const{mx,my}=c;
    // switchbacks across the district
    const A=[-MARGIN,my*.18],B=[mx+MARGIN,my*.82],ctl=[A];
    for(let i=1;i<=7;i++){const t=i/8;ctl.push([mx*t+(i%2?-1:1)*mx*.08,my*(.18+.64*t)+(i%2?1:-1)*my*.12])}
    ctl.push(B);c.road(c.name('a'),'a',spline(ctl,38));
    skeleton(c);gateStubs(c);wood(c,[mx*.25,my*.75],260,150);wood(c,[mx*.75,my*.2],260,150);
    zoneB(c,[mx*.5,my*.5],200,100);
    grow(c,{spacing:230,sep:100,curv:.22,pDead:.8,maxLen:420,gens:3,pStart:.5});
    placePois(c,[{t:'O'}],[mx*.5,my*.5]);
  },
  industrial(c){
    const{mx,my}=c,cen=[mx*.5,my*.5];
    skeleton(c);bankRoads(c,{off:60,bridges:1,both:false,cls:'a'});
    if(c.net.ways.length<2)spine(c,[-MARGIN,my*.4],[mx+MARGIN,my*.42],{n:4,amp:.05});
    spine(c,[-MARGIN,my*.7],[mx+MARGIN,my*.66],{n:4,amp:.05,cls:'a'});
    gateStubs(c);zoneB(c,[mx*.5,my*.55],mx*.38,my*.2);
    gridBlock(c,[mx*.05,my*.3,mx*.95,my*.8],0,210,{skip:.12,jit:.1,mainEvery:3,keep:(x,y)=>y>my*.25&&y<my*.85});
    grow(c,{spacing:150,sep:80,curv:.2,pDead:.6,maxLen:520,gens:4,bulb:.1});
    placePois(c,[{t:'O'}],cen);
  },
  campus(c){
    const{mx,my}=c,cen=[mx*.5,my*.48];
    skeleton(c,{hub:cen});const lp=ringRoad(c,cen,mx*.13,my*.17,{wob:.05,n:10,name:c.name('a')});
    park(c,cen,mx*.07,my*.085,{kind:'quad'});zoneB(c,cen,mx*.22,my*.26);bankRoads(c,{off:44,bridges:1,both:false});gateStubs(c);
    gridBlock(c,[mx*.08,my*.08,mx*.92,my*.92],.25,110,{skip:.1,jit:.07,mainEvery:4,keep:(x,y)=>{const dx=(x-cen[0])/(mx*.42),dy=(y-cen[1])/(my*.46);const d2=dx*dx+dy*dy;return d2<1&&(((x-cen[0])/(mx*.145))**2+((y-cen[1])/(my*.19))**2)>1}});
    park(c,[mx*.2,my*.8],110,80);
    grow(c,{spacing:140,sep:78,curv:.26,pDead:.6,maxLen:460,gens:4,bulb:.2});
    placePois(c,[{t:'U',at:cen},{t:'K'}],cen);
  },
  airport(c){
    const{mx,my}=c,term=[mx*.62,my*.5];
    skeleton(c,{hub:[mx*.4,my*.5]});
    spine(c,[mx*.1,my*.5],term,{n:3,amp:.05,cls:'a',name:'Terminal Approach'});
    ringRoad(c,term,mx*.1,my*.13,{wob:.04,n:10,name:'Terminal Loop'});
    zoneB(c,[mx*.35,my*.5],mx*.16,my*.12);bankRoads(c,{off:44,bridges:1,both:false});gateStubs(c);
    gridBlock(c,[mx*.05,my*.1,mx*.5,my*.9],.2,130,{skip:.15,jit:.1,mainEvery:4});
    grow(c,{spacing:160,sep:84,curv:.22,pDead:.6,maxLen:500,gens:4,bulb:.2,mask:(x,y)=>x<mx*.55||y<my*.2||y>my*.8});
    placePois(c,[{t:'A',at:term,name:c.d.lm&&c.d.lm.A},{t:'M',at:[mx*.45,my*.45]}],term);
  },
  lakeside(c){
    const{mx,my}=c,cen=[mx*.5,my*.5];
    shoreRoads(c,50,'a',{wob:40});skeleton(c);gateStubs(c);bankRoads(c,{off:44,bridges:1,both:false});
    wood(c,[mx*.12,my*.12],200,120);zoneB(c,cen,260,110);
    grow(c,{spacing:150,sep:80,curv:.22,pDead:.6,maxLen:520,gens:5,bulb:.25});
    placePois(c,[{t:'K'},{t:'O'}],cen);
  },
  island(c){
    const{mx,my}=c,cen=[mx*.5,my*.5];
    skeleton(c);bankRoads(c,{off:46,bridges:3,both:true,gap:420});gateStubs(c);
    zoneB(c,cen,mx*.2,my*.15);
    gridBlock(c,[mx*.05,my*.05,mx*.95,my*.95],.15,118,{skip:.1,jit:.08,mainEvery:4,keep:(x,y)=>true});
    grow(c,{spacing:140,sep:78,curv:.25,pDead:.6,maxLen:460,gens:4,bulb:.15});
    placePois(c,[{t:'O'},{t:'K'}],cen);
  },
  capital(c){
    const{mx,my}=c,cen=[mx*.5,my*.5],a0=.12;
    skeleton(c,{hub:cen});bankRoads(c,{off:50,bridges:4,both:true,gap:600,bcls:'a'});gateStubs(c);
    zoneB(c,cen,mx*.2,my*.2);ringRoad(c,cen,mx*.22,my*.22,{wob:.05,name:'Crown Ring'});ringRoad(c,cen,mx*.38,my*.36,{wob:.08,name:'Outer Ring'});
    diagonals(c,cen,3,Math.min(mx,my)*.46,{cls:'a'});
    gridBlock(c,[cen[0]-mx*.26,cen[1]-my*.26,cen[0]+mx*.26,cen[1]+my*.26],a0,104,{skip:.08,jit:.05,mainEvery:4,keep:(x,y)=>{const dx=(x-cen[0])/(mx*.26),dy=(y-cen[1])/(my*.26);return dx*dx+dy*dy<1}});
    park(c,[mx*.2,my*.2],120,90);park(c,[mx*.82,my*.78],140,100);wood(c,[mx*.86,my*.18],180,120);
    grow(c,{spacing:150,sep:80,curv:.25,pDead:.6,maxLen:520,gens:4,bulb:.2});
    placePois(c,[{t:'U',at:[mx*.25,my*.3]},{t:'O',at:[mx*.7,my*.35]},{t:'A',at:[mx*.85,my*.8]},{t:'M',at:[mx*.3,my*.75]},{t:'K'},{t:'C',at:cen}],cen);
  }
};
function build(D,lay,F,G,id,k){
  const c=Ctx(D,lay,F,G,id,k),a=c.d.arch;
  if(!ARCH[a])throw new Error('no archetype '+a);
  c.budget=c.d.nodes;ARCH[a](c);return c;
}
/* the district: run the archetype at a few street spacings and keep the one closest to the node target */
/* Douglas-Peucker thinning (the game turns every vertex into a node), then long runs are split so curves stay round */
function simp(p,tol,maxSeg){
  const n=p.length;if(n<3)return p.slice();const keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const st=[[0,n-1]];
  while(st.length){const[a,b]=st.pop();let md=0,mi=-1;const A=p[a],B=p[b],dx=B[0]-A[0],dy=B[1]-A[1],L=hyp(dx,dy)||1;
    for(let i=a+1;i<b;i++){const d=Math.abs((p[i][0]-A[0])*dy-(p[i][1]-A[1])*dx)/L;if(d>md){md=d;mi=i}}
    if(md>tol&&mi>0){keep[mi]=1;st.push([a,mi],[mi,b])}}
  const q=[];for(let i=0;i<n;i++)if(keep[i])q.push(p[i]);
  const o=[q[0]];for(let i=1;i<q.length;i++){const A=q[i-1],B=q[i],L=hyp(B[0]-A[0],B[1]-A[1]),m=Math.ceil(L/maxSeg);for(let j=1;j<m;j++)o.push([A[0]+(B[0]-A[0])*j/m,A[1]+(B[1]-A[1])*j/m]);o.push(B)}
  return o}
function countPts(ways){const h=new Map();let n=0;
  for(const w of ways)for(const p of w){const cx=Math.floor(p[0]/10),cy=Math.floor(p[1]/10);let f=false;
    for(let i=-1;i<=1&&!f;i++)for(let j=-1;j<=1&&!f;j++){const l=h.get((cx+i)+','+(cy+j));if(l)for(const q of l)if(hyp(q[0]-p[0],q[1]-p[1])<10){f=true;break}}
    if(!f){n++;const k=cx+','+cy;if(!h.has(k))h.set(k,[]);h.get(k).push(p)}}
  // road crossings become junction nodes in the game
  const add=p=>{const cx=Math.floor(p[0]/10),cy=Math.floor(p[1]/10);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=h.get((cx+i)+','+(cy+j));if(l)for(const q of l)if(hyp(q[0]-p[0],q[1]-p[1])<10)return}
    n++;const k=cx+','+cy;if(!h.has(k))h.set(k,[]);h.get(k).push(p)};
  const segs=[];ways.forEach((w,wi)=>{for(let i=0;i+1<w.length;i++){const A=w[i],B=w[i+1];segs.push([wi,A[0],A[1],B[0],B[1],Math.min(A[0],B[0]),Math.max(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[1],B[1])])}});
  segs.sort((a,b)=>a[5]-b[5]);
  for(let a=0;a<segs.length;a++){const s=segs[a];for(let b=a+1;b<segs.length&&segs[b][5]<=s[6];b++){const t=segs[b];if(t[0]===s[0]||t[7]>s[8]||t[8]<s[7])continue;
    const d1x=s[3]-s[1],d1y=s[4]-s[2],d2x=t[3]-t[1],d2y=t[4]-t[2],den=d1x*d2y-d1y*d2x;if(Math.abs(den)<1e-6)continue;
    const u=((t[1]-s[1])*d2y-(t[2]-s[2])*d2x)/den,v=((t[1]-s[1])*d1y-(t[2]-s[2])*d1x)/den;
    if(u>.02&&u<.98&&v>.02&&v<.98)add([s[1]+d1x*u,s[2]+d1y*u])}}
  return n}
function district(D,lay,F,G,id){
  const d=lay.byId.get(id),km=D.kmap&&D.kmap[id];let best=null,k=km||1;
  for(let it=0;it<(km?1:8);it++){
    const c=build(D,lay,F,G,id,k);c.sw=c.net.ways.map(w=>simp(w.pts,11,w.cls==="s"?150:230));
    const n=countPts(c.sw),err=Math.abs(n-d.nodes)/d.nodes;
    if(!best||err<best.err)best={c,err,n,k};
    if(err<.12)break;
    k=Math.max(.45,Math.min(18,k*Math.pow(n/d.nodes,.8)));
  }
  const c=best.c,ff={src:'invented',world:D.id,m:[c.mx,c.my],sc:1,
    roads:c.net.ways.map((w,i)=>[w.name,w.cls,c.sw[i].map(p=>[r1(p[0]),r1(p[1])]),w.o.br?{straight:1,br:1}:{straight:1}]),
    water:c.water.map(w=>w.p.map(p=>[r1(p[0]),r1(p[1])])),
    parks:c.parks.filter(p=>!p.z).map(p=>p.p.map(q=>[r1(q[0]),r1(q[1])])),
    zones:c.zones.map(z=>[z[0],z[1].map(q=>[r1(q[0]),r1(q[1])])]),
    poi:c.pois};
  return{ff,stats:{nodes:best.n,target:d.nodes,k:best.k,ways:c.net.ways.length}};
}
Object.assign(WG,{district,ARCH,Ctx,grow,growOne,spine});
})(WG);
/* WORLD_ARCH:END */
