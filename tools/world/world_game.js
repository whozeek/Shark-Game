/* WORLD_GAME:BEGIN  (tools/world/world_game.js: glue between the invented world (WG, WORLD_DATA) and the game. Edit this file, not the copy in rush-hour-routes.html.)
   * the 36 districts become ordinary LEVELS, appended AFTER every older level (so all old indices and saved stars stay valid); their map and ff are built lazily by WG.district
   * worldLayout() / worldRect() / the terrain and ground stages of the 3D world use wdLayout(): the neighbouring districts around the playable one, then plain far ground
   * the World campaign screen (showCampaignWD), the unlock rule (wdOpen) and the extra goals (routes, buses, stops) live here too */
const WD={ready:false,base:-1,camp:[],idx:{},sel:-1,cache:new Map()};
/* the growing city: WDM.list = the districts merged so far, in the order they were merged (the first one is where the campaign started) */
const WDM={list:[],done:[],key:'',ff:null,mapKey:'',map:null};
try{const r=JSON.parse(localStorage.getItem('rhr.wdrun')||'[]');if(Array.isArray(r))WDM.list=r.filter(x=>typeof x==='string')}catch(e){}
try{const r=JSON.parse(localStorage.getItem('rhr.wdrun2')||'[]');if(Array.isArray(r))WDM.done=r.filter(x=>typeof x==='string')}catch(e){}
function wdRunSave(){try{localStorage.setItem('rhr.wdrun',JSON.stringify(WDM.list));localStorage.setItem('rhr.wdrun2',JSON.stringify(WDM.done))}catch(e){}}
function wdInit(){
  if(WD.ready)return WD;
  WD.lay=WG.layout(WORLD_DATA);WD.F=WG.features(WORLD_DATA,WD.lay);WD.G=WG.gates(WORLD_DATA,WD.lay,WD.F);WD.par=WG.parents(WD.lay);WD.ready=true;return WD;
}
/* the generated free-form district of one world level (cached; deterministic from the seed, so a saved game rebuilds the same streets) */
function wdDist(id){
  let r=WD.cache.get(id);if(r)return r;
  const W=wdInit();r=WG.district(WORLD_DATA,W.lay,W.F,W.G,id);WD.cache.set(id,r);return r;
}
/* ---------- the growing city: districts merged into one graph ----------
   The merged street graph is the districts' own graphs placed side by side in the order they were merged, each followed by the border roads that join it to the earlier ones.
   Node and edge ids are therefore append-only: merging a district never renumbers anything that existed before (checked in wdMerge and in the tests). */
function wdMergedFF(ids){
  const key=ids.join(',');if(WDM.key===key&&WDM.ff)return WDM.ff;
  const poi=[];for(const id of ids)for(const p of wdDist(id).ff.poi||[])if(p[3])poi.push([p[0],0,0,p[3]]);
  WDM.key=key;return WDM.ff={wdm:ids.slice(),m:[1,1],sc:1,roads:[],water:[],parks:[],zones:[],poi,_g:null};
}
function wdMergedMap(ids){const k=ids.join(',');if(WDM.mapKey!==k||!WDM.map){WDM.map=ffDeriveMap(wdMergedFF(ids));WDM.mapKey=k}return WDM.map}
function wdGraph(ff){
  const W=wdInit(),ids=ff.wdm,lay=W.lay;let mx=1e9,my=1e9,Mx=-1e9,My=-1e9;
  for(const id of ids){const t=lay.tiles[id];mx=Math.min(mx,t.ax);my=Math.min(my,t.ay);Mx=Math.max(Mx,t.ax+t.w);My=Math.max(My,t.ay+t.h)}
  const nodes=[],edges=[],ways=[],water=[],parks=[],zones=[],pois=[],at={};
  const shp=(l,dx,dy)=>l.map(q=>Object.assign({},q,{p:q.p.map(a=>[a[0]+dx,a[1]+dy]),x0:q.x0+dx,x1:q.x1+dx,y0:q.y0+dy,y1:q.y1+dy}));
  const near=(id,x,y)=>{const b=at[id];let best=null,bd=60*60;for(let i=b.n0;i<b.n1;i++){const n=nodes[i],d=(n.x-x)*(n.x-x)+(n.y-y)*(n.y-y);if(d<bd){bd=d;best=n}}return best};
  for(const id of ids){
    const t=lay.tiles[id],g=ffGraph(wdDist(id).ff),dx=t.ax-mx,dy=t.ay-my,n0=nodes.length,e0=edges.length,w0=ways.length;
    for(const n of g.nodes)nodes.push({id:n0+n.id,x:n.x+dx,y:n.y+dy,adj:n.adj.map(i=>i+e0)});
    for(const e of g.edges)edges.push({a:e.a+n0,b:e.b+n0,len:e.len,cls:e.cls,name:e.name,br:e.br,way:e.way==null?undefined:e.way+w0});
    for(const w of g.ways)ways.push({name:w.name,cls:w.cls,ids:w.ids.map(i=>i+n0)});
    for(const q of shp(g.water,dx,dy))water.push(q);for(const q of shp(g.parks,dx,dy))parks.push(q);for(const q of shp(g.zones,dx,dy))zones.push(q);
    for(const p of g.pois)pois.push(Object.assign({},p,{x:p.x+dx,y:p.y+dy}));
    at[id]={n0,n1:nodes.length,e0,dx,dy};
    // the border roads to the districts merged before this one (the gate roads of both sides end up to 80 units apart)
    for(const e of lay.edges){
      const here=e.a===id?e.b:e.b===id?e.a:null;if(here==null||!at[here])continue;
      for(const gt of W.G[e.a])if(gt.pair===e.b&&lay.edges[gt.i]===e){
        const p0=e.dir==='E'?[e.xa,gt.y]:[gt.x,e.ya],p1=e.dir==='E'?[e.xb,gt.y]:[gt.x,e.yb],a=near(e.a,p0[0]-mx,p0[1]-my),b=near(e.b,p1[0]-mx,p1[1]-my);
        if(!a||!b||a===b)continue;
        const k=edges.length,len=Math.hypot(a.x-b.x,a.y-b.y);
        edges.push({a:a.id,b:b.id,len,cls:gt.cls==='a'?'a':'s',name:'Border road',br:false,way:undefined,border:true});a.adj.push(k);b.adj.push(k);
      }
    }
    at[id].n1=nodes.length;at[id].e1=edges.length;
  }
  const cols=Math.max(4,Math.ceil((Mx-mx-MARGIN*2)/S-1e-6)),rows=Math.max(4,Math.ceil((My-my-MARGIN*2)/S-1e-6)),IB=64,idx=new Map();
  edges.forEach((e,i)=>{const A=nodes[e.a],B=nodes[e.b];for(let cx=Math.floor((Math.min(A.x,B.x)-40)/IB);cx<=Math.floor((Math.max(A.x,B.x)+40)/IB);cx++)for(let cy=Math.floor((Math.min(A.y,B.y)-40)/IB);cy<=Math.floor((Math.max(A.y,B.y)+40)/IB);cy++){const k=cx+','+cy;if(!idx.has(k))idx.set(k,[]);idx.get(k).push(i)}});
  return{sc:1,cols,rows,nodes,edges,ways,water,parks,zones,pois,idx,IB,w:MARGIN*2+cols*S,h:MARGIN*2+rows*S,wdOff:ids.map(id=>Object.assign({id},at[id])),wdOrg:[mx,my]};
}
/* graphs agree: every node and edge of the old graph is still there with the same id and the same ends (positions may all move together when the frame grows to the north or west) */
function wdAppendOnly(g0,g1){
  if(g1.nodes.length<g0.nodes.length||g1.edges.length<g0.edges.length)return false;
  const dx=g1.nodes[0].x-g0.nodes[0].x,dy=g1.nodes[0].y-g0.nodes[0].y;
  for(let i=0;i<g0.nodes.length;i++){const a=g0.nodes[i],b=g1.nodes[i];if(Math.abs(b.x-a.x-dx)>.01||Math.abs(b.y-a.y-dy)>.01)return false}
  for(let i=0;i<g0.edges.length;i++){const a=g0.edges[i],b=g1.edges[i];if(a.a!==b.a||a.b!==b.b)return false}
  return true;
}
/* districts that may be merged next: not yet merged, and next to a merged one (the neighbours that come earlier in the campaign) */
function wdMergeable(){
  const W=wdInit(),out=[];if(!WDM.list.length)return out;
  for(const d of WORLD_DATA.districts)if(!WDM.list.includes(d.id)&&!WDM.done.includes(d.id)&&W.par[d.id].some(p=>WDM.list.includes(p)))out.push(d.id);
  return out;
}
/* size limit of ONE live city: the street graph of the merged districts may not pass this many nodes (measured: 6 districts about 1070 nodes, 9 districts 1850 nodes; see docs/WORLD_DESIGN.md).
   Phones (touch screens, Saver graphics) stop at 1100, other devices at 1700. At the limit the player founds a NEW city in the next district; the old city stays in the record as built. */
function wdCapNodes(){let phone=PROF.gfx==='saver';try{phone=phone||(window.matchMedia&&matchMedia('(pointer:coarse)').matches)}catch(e){}return phone?1100:1700}
function wdFull(id){const l=WDM.list.concat([id]);try{return ffGraph(wdMergedFF(l)).nodes.length>wdCapNodes()}catch(e){return false}}
/* districts next to the city (or to a retired one) that can start a new city once this one is full */
function wdFoundable(){
  const W=wdInit(),out=[],own=WDM.list.concat(WDM.done);
  for(const d of WORLD_DATA.districts)if(!own.includes(d.id)&&W.par[d.id].some(p=>own.includes(p)))out.push(d.id);
  return out;
}
function wdNextMode(id){const m=wdMergeable();if(m.includes(id))return wdFull(id)?(wdFoundable().includes(id)?'found':null):'merge';return wdFoundable().includes(id)&&WDM.list.length&&m.every(x=>wdFull(x))?'found':null}
const wdRunCur=()=>WDM.list.length?WD.idx[WDM.list[WDM.list.length-1]]:-1;
/* the newest district's block of node ids in the merged graph */
function wdBlock(){const g=ffGraph(G.L.ff);return g.wdOff?g.wdOff[g.wdOff.length-1]:{n0:0,n1:g.nodes.length,e0:0,e1:g.edges.length}}
function wdSave(){try{if(!G.L.daily&&!G.L.weekly&&!G.over)localStorage.setItem(slotKey(PROF.slot||1),JSON.stringify(serialize()))}catch(e){}}
function wdMerge(id,o){
  const W=wdInit(),L0=G.L;if(!L0||!L0.wd||!G.city||WD.idx[id]==null)return false;
  if(!(o&&o.force)&&WDM.list.length&&wdFull(id)){toast('Your city is as big as this device can draw smoothly. Found a new city instead.',4200);return false}
  if(!WDM.list.length||WDM.list[WDM.list.length-1]!==L0.wd)WDM.list=[L0.wd];
  if(WDM.list.includes(id))return false;
  const old=WDM.list.slice(),nl=old.concat([id]),i=WD.idx[id],camBefore={x:cam.x,y:cam.y,zoom:cam.zoom,yaw:cam.yaw,pitch:cam.pitch};
  const g0=ffGraph(L0.ff),g1=ffGraph(wdMergedFF(nl));
  if(!wdAppendOnly(g0,g1)){console.warn('world: merge would renumber the city');WDM.key='';return false}
  WDM.list=nl;wdRunSave();
  let L=Object.assign({},LEVELS[i],{map:LEVELS[i].map.slice()});
  {const D=DIFFS[PROF.diff]||DIFFS.standard;L=Object.assign({},L,{patience:L.patience*D.pat,perDay:L.perDay*D.day*(typeof wdEase==='function'?wdEase(L):1),cash:Math.round(L.cash*D.cash),goals:L.goals?Object.assign({},L.goals,{profit:Math.round(L.goals.profit*D.goal)}):L.goals})}
  L.seed=L0.seed;G.L=L;G.levelIdx=i;WDLAY=null;
  G.city=buildCity(L);
  if(T.ok){build3D(G.city);resetDyn()}
  // when the new district lies north or west of the city every position moves by the same amount: move everything that remembers a place
  {const sx=g1.nodes[0].x-g0.nodes[0].x,sy=g1.nodes[0].y-g0.nodes[0].y;
   if(Math.abs(sx)>.01||Math.abs(sy)>.01){
     for(const st of G.stops.values()){st.x+=sx;st.y+=sy}
     for(const d of G.depots.values()){d.x+=sx;d.y+=sy}
     for(const b of G.buses){if(b.x!=null){b.x+=sx;b.y+=sy}}
     for(const c of G.citizens){c.x+=sx;c.y+=sy;if(c.dest){c.dest={x:c.dest.x+sx,y:c.dest.y+sy}}c.ob=blockKey(c.x,c.y);c.db=blockKey(c.dest.x,c.dest.y)}
     G.parts=[];G.bubbles=[];G.gaveBlock={};G.okBlock={};G.town=townNew();
   }}
  G.wdBase=G.day;G.delivered=0;G.gaveUp=0;G.rev=0;G.cost=0;
  const grant=Math.round(L.cash*.4);G.money+=grant;
  for(const r of G.routes)recalcRoute(r);
  netChanged();
  hideOv();
  nextDay();
  toast('The city grows: '+wdDef(i).name+' is joined to your network. Opening grant '+money(grant)+'. All your buses and routes carry on.',4800);snd('cheer');
  if(T.ok)wdReveal(camBefore);
  return true;
}
/* short reveal: the camera starts where it was, then eases out to show the larger city */
function wdReveal(b){
  const t0=performance.now(),D=1900;fitCam(true);const e={x:cam.x,y:cam.y,zoom:cam.zoom},z0=Math.max(.01,Math.min(e.zoom*3,b.zoom));
  cam.x=b.x;cam.y=b.y;cam.zoom=z0;updateCamera();
  const f=()=>{const k=Math.min(1,(performance.now()-t0)/D),s=1-Math.pow(1-k,3);
    cam.x=b.x+(e.x-b.x)*s;cam.y=b.y+(e.y-b.y)*s;cam.zoom=Math.exp(Math.log(z0)+(Math.log(e.zoom)-Math.log(z0))*s);updateCamera();
    if(k<1&&G.L&&G.L.wd)requestAnimationFrame(f)};
  requestAnimationFrame(f);
}
/* a merged city is big: riders mostly go somewhere near them (the nearest of three random candidates), as real commutes do; a single district keeps the plain random choice */
function wdLocalPick(list,orig){
  if(list.length<12||WDM.list.length<2||!G.L||!G.L.wd)return list[Math.floor(rnd()*list.length)];
  let b=null,bd=1e18;for(let k=0;k<(WDM.list.length>=3?6:3);k++){const c=list[Math.floor(rnd()*list.length)],d=(c.x-orig.x)*(c.x-orig.x)+(c.y-orig.y)*(c.y-orig.y);if(d<bd){bd=d;b=c}}
  return b;
}
const wdLodOn=city=>!!(G.L&&G.L.wd&&WDM.list.length>=3&&WDM.list[WDM.list.length-1]===G.L.wd);
/* start (or restart) the World campaign: the first district alone */
function wdStartFresh(){
  const st=getStars();try{for(const i of WD.camp)delete st[i];localStorage.setItem('rhr.stars',JSON.stringify(st))}catch(e){}
  WDM.list=[WORLD_DATA.districts[0].id];WDM.done=[];wdRunSave();
}
/* a founded city starts small again: its first districts are eased back from the ramp and grow back to full demand over five districts */
function wdEase(L){if(!L||!L.wd||L.wdK<6)return 1;return Math.min(1,.55+.15*Math.max(0,WDM.list.length-1))}
function wdLevel(d,k,n){
  const R=WG.ramp(k,n,d),cy=WORLD_DATA.cities[d.city];
  const L=ctLevel({id:d.id,town:d.city,name:d.name,ll:[0,0],region:cy.region,theme:'urban',approx:false,ff:null,chips:d.chips||[],rows:[],cols:[],map:['.'],blurb:d.blurb,intro:d.intro,outro:d.outro},{id:d.city,name:cy.name},0,0,1,500+k);
  L.name=cy.name+' · '+d.name;L.ct=null;L.ctTown=null;L.wd=d.id;L.wdK=k;L.wdT=R.t;L.wdNodes=d.nodes;L.city=d.city;
  L.days=R.days;L.patience=R.patience;L.perDay=R.perDay;L.cash=R.cash;L.express=R.express;L.transfer=R.transfer;L.riders=R.riders;L.concert=R.concert;L.closureDur=R.closureDur;
  L.amProb=R.amProb;L.midProb=R.midProb;L.evAllow=R.evAllow;L.goals=R.goals;L.climate=d.climate||'mild';L.seed=5000+k*37;
  const mine=l=>WDM.list.length>1&&WDM.list[WDM.list.length-1]===l.wd;     // this level is the newest district of a merged city: its streets are the whole city
  Object.defineProperty(L,'ff',{configurable:true,enumerable:true,get(){return mine(this)?wdMergedFF(WDM.list):(this._ff||(this._ff=wdDist(this.wd).ff))},set(v){this._ff=v}});
  Object.defineProperty(L,'map',{configurable:true,enumerable:true,get(){return mine(this)?wdMergedMap(WDM.list):(this._map||(this._map=ffDeriveMap(this.ff)))},set(v){this._map=v}});
  Object.defineProperty(L,'lmNames',{configurable:true,enumerable:true,get(){return mine(this)?ffLm(wdMergedFF(WDM.list)):(this._ln||(this._ln=ffLm(this.ff)))},set(v){this._ln=v}});
  return L;
}
(function(){
  const ds=WORLD_DATA.districts,n=ds.length;
  ds.forEach((d,k)=>{const i=LEVELS.push(wdLevel(d,k,n))-1;if(k===0)WD.base=i;WD.camp.push(i);WD.idx[d.id]=i;STORY[i]={intro:d.intro,outro:d.outro}});
})();
const WD_CAMP=WD.camp;
const wdDef=i=>WORLD_DATA.districts[LEVELS[i].wdK];
/* a district is open when it is the first one, already cleared, or a neighbour of a cleared district (the neighbours that came earlier in the campaign) */
function wdOpen(i){
  const L=LEVELS[i];if(!L||!L.wd)return false;
  if(WDM.list.includes(L.wd)||WDM.done.includes(L.wd))return true;
  if(!WDM.list.length)return L.wdK===0;
  return((getStars()[wdRunCur()])||0)>=1&&!!wdNextMode(L.wd);
}
/* extra goals: a district may also require routes, buses or stops. They do not add stars; a missed requirement means the district is not cleared. */
function wdExtraGoals(g){
  const o=[];
  if(WDM.list.length>1&&G.L&&G.L.wd===WDM.list[WDM.list.length-1]&&G.city){
    const b=wdBlock();if(b){const inn=n=>n>=b.n0&&n<b.n1,ok=G.routes.some(r=>r.stops.some(inn)&&r.stops.some(n=>!inn(n)));
      o.push({t:'Connect '+wdDef(G.levelIdx).name+' to the rest of the city (one route through both)',ok,v:ok?'yes':'no',req:true})}
  }
  if(g.routes)o.push({t:'Run at least '+g.routes+' routes (required)',ok:G.routes.length>=g.routes,v:String(G.routes.length),req:true});
  if(g.buses)o.push({t:'Own at least '+g.buses+' buses (required)',ok:G.buses.length>=g.buses,v:String(G.buses.length),req:true});
  if(g.stops)o.push({t:'Have at least '+g.stops+' stops open (required)',ok:G.stops.size>=g.stops,v:String(G.stops.size),req:true});
  return o;
}
function starsOf(gl){if(gl.some(x=>x.req&&!x.ok))return 0;return gl.filter(x=>!x.req&&x.ok).length}

/* ---------- the layout of the 3D world around the playable district ---------- */
let WDLAY=null;
const WD_NEAR=13;     // at most this many districts around the playable one are built in detail (the rest of the world is plain ground and water)
function wdLayout(){
  const cur=G.levelIdx,ml=WDM.list,merged=ml.length>1&&G.L&&G.L.wd===ml[ml.length-1]&&G.city;
  if(WDLAY&&WDLAY.cur===cur&&WDLAY.nm===(merged?ml.length:0))return WDLAY;
  if(merged){   // one growing city: its frame is the bounding box of the merged districts (kept as ONE tile); every other district is plain far ground
    const W=wdInit(),g=ffGraph(G.L.ff),o=g.wdOrg,far=[],t={};
    t[cur]={ax:o[0],ay:o[1],w:g.w,h:g.h,cols:g.cols,rows:g.rows,band:0,id:ml[ml.length-1]};
    for(const tl of W.lay.list)if(!ml.includes(tl.id))far.push({idx:WD.idx[tl.id],id:tl.id,ax:tl.ax,ay:tl.ay,w:tl.w,h:tl.h});
    return WDLAY={wd:true,cur,nm:ml.length,t,far,bands:[],H:[],V:[],ends:{W:[],E:[]},geo:{x0:0,x1:W.lay.W,y0:0,y1:W.lay.H,by:[0,0,0]}};
  }
  const W=wdInit(),L0=LEVELS[cur],id0=L0.wd,A=W.lay.tiles[id0],dist=id=>{const t=W.lay.tiles[id];return Math.hypot(t.ax+t.w/2-A.ax-A.w/2,t.ay+t.h/2-A.ay-A.h/2)};
  const win=new Set([id0]);
  for(const id of W.lay.nb[id0])win.add(id);
  const d2=[];for(const id of [...win])for(const o of W.lay.nb[id])if(!win.has(o)&&!d2.includes(o))d2.push(o);
  d2.sort((a,b)=>dist(a)-dist(b));for(const id of d2){if(win.size>=WD_NEAR)break;win.add(id)}
  const t={},far=[],ids=[...win];
  for(const tl of W.lay.list){
    const idx=WD.idx[tl.id];
    if(win.has(tl.id))t[idx]={ax:tl.ax,ay:tl.ay,w:tl.w,h:tl.h,cols:tl.cols,rows:tl.rows,band:0,id:tl.id};
    else far.push({idx,id:tl.id,ax:tl.ax,ay:tl.ay,w:tl.w,h:tl.h});
  }
  const H=[];for(const e of W.lay.edges)if(win.has(e.a)&&win.has(e.b))H.push([WD.idx[e.a],WD.idx[e.b]]);
  return WDLAY={wd:true,cur,nm:0,t,far,bands:[],H,V:[],ends:{W:[],E:[]},geo:{x0:0,x1:W.lay.W,y0:0,y1:W.lay.H,by:[0,0,0]}};
}
/* the local frame (NW corner of the playable district = 0,0; neighbours east or south move away as the playable district grows) */
function wdLoc(lay,ax,ay,w,h){
  const A=lay.t[G.levelIdx],gx=Math.max(0,G.city.w-A.w),gy=Math.max(0,G.city.h-A.h);
  return{x:ax-A.ax+(ax>=A.ax+A.w-1?gx:0),y:ay-A.ay+(ay>=A.ay+A.h-1?gy:0),w,h};
}
function wdFarRects(lay){return lay.far.map(f=>wdLoc(lay,f.ax,f.ay,f.w,f.h))}
/* terrain hooks: no hills, no coast of its own (the sea is in the tiles); the sea begins beyond the south edge of the world */
function wdFeat(lay){
  const A=lay.t[G.levelIdx],gy=Math.max(0,G.city.h-A.h),y1=lay.geo.y1-A.ay+gy;
  return{coast:()=>y1-140,liLand:()=>0,mtv:()=>0,hlv:()=>0,segs:[],rivers:[]};
}
/* ground, water and roads of the districts that are not built in detail: base colour of the district, then the world's sea, lakes and rivers clipped to it */
function wdFarGround(quad,pos,col){
  const lay=worldLayout();if(!lay.wd||!lay.far.length)return;
  const W=wdInit(),polys=[];
  for(const s of W.F.seas)polys.push(s.poly);for(const s of W.F.lakes)polys.push(s.poly);for(const s of W.F.rivers)polys.push(s.poly);
  const C=lin('#1d5b73');
  for(const f of lay.far){
    const r=wdLoc(lay,f.ax,f.ay,f.w,f.h),P=groundPal(LEVELS[f.idx]);
    quad(r.x,r.y,r.x+r.w,r.y+r.h,-.42,P.lot||P.base);
    for(const p of polys){const c=WG.clipPoly(p,f.ax,f.ay,f.ax+f.w,f.ay+f.h);if(c.length<3)continue;
      const pts=c.map(q=>new THREE.Vector2(q[0]-f.ax+r.x,q[1]-f.ay+r.y)),tri=THREE.ShapeUtils.triangulateShape(pts,[]);
      for(const t of tri)for(const k of t){pos.push(pts[k].x,-.36,pts[k].y);col.push(C.r,C.g,C.b)}}
  }
}
/* woods on the far ground (not in water): the tree scatter of the 3D world asks for a forest density per spot */
function wdForest(FRs,x,z,wx,wz){
  for(const r of FRs)if(x>r.x&&x<r.x+r.w&&z>r.y&&z<r.y+r.h)return WG.inWater(wdInit().F,wx,wz)?0:.5;
  return .12;
}
/* the road plan of the World campaign: the roads of every district already reach the border (they are generated to meet), so there is no extra corridor network */
function wdPlan(Hp,R,lay){
  const{strips,segs,rings,deco,nodes,edges}=Hp;
  // frames of neighbouring districts can be up to 80 units apart (whole-cell tiling): bridge every gate road across that gap
  const W=wdInit(),ids=new Set(Object.keys(lay.t).map(i=>LEVELS[i].wd)),A=lay.t[G.levelIdx],gx=Math.max(0,G.city.w-A.w),gy=Math.max(0,G.city.h-A.h);
  const loc=(x,y)=>[x-A.ax+(x>=A.ax+A.w-1?gx:0),y-A.ay+(y>=A.ay+A.h-1?gy:0)];
  for(const e of W.lay.edges){
    if(!ids.has(e.a)||!ids.has(e.b))continue;const gap=e.dir==='E'?e.xb-e.xa:e.yb-e.ya;if(gap<1)continue;
    for(const g of W.G[e.a])if(g.pair===e.b&&W.lay.edges[g.i]===e){
      const p0=e.dir==='E'?[e.xa,g.y]:[g.x,e.ya],p1=e.dir==='E'?[e.xb,g.y]:[g.x,e.yb],a0=loc(p0[0],p0[1]),a1=loc(p1[0],p1[1]),w=g.cls==='a'?24:15;
      strips.push({pts:[a0,a1],w,kind:'pl',deck:false});segs.push([a0[0],a0[1],a1[0],a1[1]]);
    }
  }
  return{strips,segs,rings,deco,nodes,edges,portals:[],crossings:[],iPts:[],seaApprox:wdFeat(lay).coast(0),xI0:0};
}

/* ---------- the World campaign screen ---------- */
const WD_CREDIT='The maps of Aldermere are invented. Their street layouts were generated by the game from statistics of real street networks (block sizes, street curvature, junction types, how roads branch), measured from OpenStreetMap data (© OpenStreetMap contributors, ODbL). No real street, building or coordinate is copied: every name, road and district here is made up.';
function wdStats(){
  const st=getStars(),out={};
  for(const k in WORLD_DATA.cities)out[k]={n:0,done:0,stars:0,ids:[]};
  WORLD_DATA.districts.forEach((d,k)=>{const o=out[d.city],i=WD.camp[k];o.n++;o.ids.push(i);if((st[i]||0)>=1)o.done++;o.stars+=st[i]||0});
  return out;
}
function wdCard(i){
  const L=LEVELS[i],d=wdDef(i),st=getStars(),open=wdOpen(i),done=(st[i]||0)>=1,cy=WORLD_DATA.cities[d.city],g=L.goals,dots=Math.max(1,Math.round(L.wdT*4)+1);
  const need=[g.routes?g.routes+' routes':'',g.buses?g.buses+' buses':'',g.stops?g.stops+' stops':''].filter(Boolean).join(', ');
  const chips='<div class="chips" style="margin:8px 0"><span class="chip">'+L.days+' days</span><span class="chip">$'+L.cash.toLocaleString('en-US')+'</span><span class="chip" title="Difficulty">'+'●'.repeat(dots)+'○'.repeat(5-dots)+'</span>'+(need?'<span class="chip new">Needs '+esc(need)+'</span>':'')+regionChips(L)+(L.climate&&L.climate!=='mild'?'':'')+'</div>';
  return'<div class="lbl">'+esc(cy.name)+' · district '+(L.wdK+1)+' of '+WORLD_DATA.districts.length+(done?' · '+starStr(st[i]||0):open?'':' · locked')+'</div><b style="font-size:20px">'+esc(d.name)+'</b><small>'+esc(open?L.blurb:'Clear a neighbouring district to open this one.')+'</small>'+(open?chips:'');
}
function wdSvg(){
  const W=wdInit(),lay=W.lay,st=getStars(),F=W.F,cur=WD.sel,S0=wdStats(),nar=window.innerWidth<640;
  const pt=a=>a.map(q=>q[0].toFixed(0)+','+q[1].toFixed(0)).join(' ');
  let h='<defs><clipPath id="wdclip"><rect x="0" y="0" width="'+lay.W+'" height="'+lay.H+'"/></clipPath></defs><rect width="'+lay.W+'" height="'+lay.H+'" fill="#d9dfc4"/><g clip-path="url(#wdclip)">';
  // contiguous regions: one block per district, coloured by city; locked districts are dimmed
  lay.list.forEach(t=>{
    const d=WORLD_DATA.districts[t.k],i=WD.camp[t.k],cy=WORLD_DATA.cities[d.city],done=(st[i]||0)>=1,open=wdOpen(i),isCur=i===cur;
    const own=WDM.list.includes(d.id),old=WDM.done.includes(d.id),mg=!own&&!old&&open,fill=own?'#1f9d8a':old?'#6fb7aa':mg?mixHex(cy.color,'#ffffff',.2):mixHex(cy.color,'#aab2b6',.55);
    let g='<g class="wmt" data-i="'+i+'" tabindex="0" role="button" aria-label="'+esc(d.name+', '+cy.name+(own?', part of your city':open?', can be merged next':', locked')+(isCur?', selected':''))+'"><title>'+esc(open?d.name:'District '+(t.k+1)+' (locked)')+'</title>';
    g+='<rect x="'+t.ax+'" y="'+t.ay+'" width="'+t.w+'" height="'+t.h+'" fill="'+fill+'" stroke="'+(own?'#1f9d8a':'#fff')+'" stroke-width="34" stroke-linejoin="round" rx="40"'+(mg?' stroke-dasharray="120 80"':'')+'/>';
    g+='<text x="'+(t.ax+t.w/2)+'" y="'+(t.ay+t.h/2+110)+'" font-size="'+(nar?380:330)+'" font-weight="800" text-anchor="middle" fill="'+(open?'#14202a':'#5d6a73')+'" opacity="'+(open?.85:.7)+'" style="paint-order:stroke" stroke="#fff" stroke-width="50" font-family="Outfit,Arial,sans-serif">'+(own?(i===wdRunCur()?'▶':'✓'):old?'✓':open?(t.k+1):'🔒')+'</text>';
    g+='</g>';h+=g;
  });
  // the sea, lakes and rivers of the world (the same polygons the 3D districts are cut from)
  let wat='';for(const s of F.seas)wat+='<polygon points="'+pt(s.poly)+'"/>';for(const s of F.lakes)wat+='<polygon points="'+pt(s.poly)+'"/>';for(const s of F.rivers)wat+='<polygon points="'+pt(s.poly)+'"/>';
  h+='<g fill="#7db4d4" stroke="#fff" stroke-width="20" opacity=".92" pointer-events="none">'+wat+'</g>';
  // the selected district
  if(cur>=0){const t=lay.tiles[wdDef(cur).id];h+='<rect x="'+(t.ax+30)+'" y="'+(t.ay+30)+'" width="'+(t.w-60)+'" height="'+(t.h-60)+'" fill="none" stroke="#2a7de1" stroke-width="80" rx="60" pointer-events="none">'+(ui.rm?'':'<animate attributeName="stroke-opacity" values=".4;1;.4" dur="2.4s" repeatCount="indefinite"/>')+'</rect>'}
  // cities: name and progress ring
  for(const ck in WORLD_DATA.cities){
    const cy=WORLD_DATA.cities[ck],s=S0[ck],ts=lay.list.filter(t=>WORLD_DATA.districts[t.k].city===ck);
    const x0=Math.min(...ts.map(t=>t.ax)),y0=Math.min(...ts.map(t=>t.ay)),x1=Math.max(...ts.map(t=>t.ax+t.w)),y1=Math.max(...ts.map(t=>t.ay+t.h));
    const cx=(x0+x1)/2,cyy=(y0+y1)/2,frac=s.n?s.done/s.n:0,R=330,C=2*Math.PI*R;
    let g='<g pointer-events="none" aria-hidden="true"><circle cx="'+cx+'" cy="'+(cyy-380)+'" r="'+R+'" fill="#fff" stroke="#2b3a45" stroke-opacity=".25" stroke-width="90"/>'+
      '<circle cx="'+cx+'" cy="'+(cyy-380)+'" r="'+R+'" fill="none" stroke="'+(frac>=1?'#3fb868':'#f2a900')+'" stroke-width="90" stroke-linecap="round" stroke-dasharray="'+(frac*C).toFixed(0)+' '+C.toFixed(0)+'" transform="rotate(-90 '+cx+' '+(cyy-380)+')"/>'+
      '<text x="'+cx+'" y="'+(cyy-380+110)+'" font-size="300" font-weight="900" text-anchor="middle" fill="#14202a" font-family="Outfit,Arial,sans-serif">'+s.done+'/'+s.n+'</text>'+
      '<text x="'+cx+'" y="'+(cyy+230)+'" font-size="'+(nar?560:500)+'" font-weight="800" text-anchor="middle" fill="#14202a" stroke="#fff" stroke-width="120" stroke-linejoin="round" style="paint-order:stroke" font-family="Outfit,Arial,sans-serif">'+esc(cy.name)+'</text></g>';
    h+=g;
  }
  h+='</g>';
  return'<svg viewBox="0 0 '+lay.W+' '+lay.H+'" role="group" aria-label="Map of Aldermere with its seven cities and 36 districts" style="display:block;width:100%;margin:12px auto 0;border-radius:12px;background:#d9dfc4;touch-action:manipulation" id="wmap">'+h+'</svg>';
}
function wdBtn(i){
  const own=WDM.list.includes(LEVELS[i].wd),open=wdOpen(i),n=wdDef(i).name;
  if(!WDM.list.length)return{t:i===WD_CAMP[0]?'Start in '+n:'Locked',dis:i!==WD_CAMP[0]};
  if(own)return{t:G.L&&G.L.wd?'Back to your city':'Continue your city',dis:false};
  if(open&&wdNextMode(LEVELS[i].wd)==='found')return{t:'Your city is full. Found a new city in '+n,dis:false};
  if(open)return{t:'Merge '+n+' into your city',dis:false};
  const cur=wdRunCur();return{t:((getStars()[cur]||0)>=1&&WDM.list.length)?'Not next to your city':'Clear '+wdDef(cur).name+' first',dis:true};
}
/* the one button of the campaign screen: start, go back to the running city, or merge a neighbour into it */
function wdGo(i){
  const L=LEVELS[i];if(!L||!L.wd)return;
  if(!WDM.list.length){if(i!==WD_CAMP[0])return;wdStartFresh();startLevel(i);return}
  if(WDM.list.includes(L.wd)){
    if(G.L&&G.L.wd&&G.city&&!G.over&&WDM.list[WDM.list.length-1]===G.L.wd){hideOv();G.modal=false;syncPlay();return}
    const d=readSave();if(d&&d.wdm&&d.wdm.join()===WDM.list.join()){hideOv();loadSave();return}
    startLevel(wdRunCur());return;
  }
  if(WDM.done.includes(L.wd)){toast('That district belongs to a city you built earlier.');return}
  if(!wdOpen(i))return;
  if(wdNextMode(L.wd)==='found'){WDM.done=WDM.done.concat(WDM.list);WDM.list=[L.wd];wdRunSave();startLevel(i);return}
  if(G.L&&G.L.wd&&G.city&&WDM.list[WDM.list.length-1]===G.L.wd){wdMerge(L.wd);return}
  // no running game for this city (menu): load the saved city first, then merge
  const d=readSave();if(d&&d.wdm&&d.wdm.join()===WDM.list.join()){hideOv();loadSave();wdMerge(L.wd)}
}
function wdSelectFor(cur){if(!WDM.list.length)return WD_CAMP[0];const m=wdMergeable();return m.length&&((getStars()[wdRunCur()]||0)>=1)?WD.idx[m[0]]:wdRunCur()}
function showCampaignWD(){
  wdInit();const st=getStars(),cur=campIdx(),n=WD_CAMP.length,done=cur>=n,S0=wdStats();
  if(WD.sel<0||!LEVELS[WD.sel]||!LEVELS[WD.sel].wd)WD.sel=wdSelectFor();
  const sel=WD.sel,cleared=WD_CAMP.filter(i=>(st[i]||0)>=1).length;
  const trail=Object.keys(WORLD_DATA.cities).map(ck=>{const cy=WORLD_DATA.cities[ck],s=S0[ck],c=s.done>=s.n,started=s.done>0||s.ids.some(i=>wdOpen(i));
    return'<div class="ctn '+(c?'done':started?'cur':'lock')+'"><i>'+(c?'✓':started?'▶':'🔒')+'</i><span>'+esc(cy.name)+' · '+s.done+' of '+s.n+' districts</span>'+(s.stars?'<small>'+s.stars+' ★</small>':'')+'</div>'}).join('');
  showOv('<div class="card" style="max-width:760px"><h1>Campaign</h1>'+ctSwitch('world')+
    '<p class="sub">'+(done?'You connected every district of Aldermere. Replay any of them, or go to Free Play.':esc(WORLD_DATA.tagline)+' Clear a district, then merge a neighbour into your growing city: every bus and route carries on.')+'</p>'+
    '<div class="lv" id="wdcard" style="min-height:0;border-color:var(--accent)">'+wdCard(sel)+'</div>'+
    '<button class="btn ok full" id="wdplay" data-act="wdgo" data-i="'+sel+'" style="margin:12px 0 0"'+(wdBtn(sel).dis?' disabled':'')+'>'+esc(wdBtn(sel).t)+'</button>'+
    '<p class="sub" style="margin:10px 0 0">'+(WDM.list.length?'Your city: '+WDM.list.length+' districts'+(WDM.done.length?' (and '+WDM.done.length+' in earlier cities)':'')+', '+cleared+' of '+n+' cleared. Size limit of one city on this device: about '+wdCapNodes()+' street junctions. Buses: '+(G.L&&G.L.wd&&G.buses?G.buses.length:'-'):'Not started')+'</p>'+
    wdSvg()+
    '<p id="wmcap" class="sub" aria-live="polite" style="text-align:center;margin:6px 0 0;min-height:36px;font-size:13px">Tap or hover a district to read about it. Your city is the green region; dashed districts next to it can be merged once you have cleared the current one; dimmed ones are locked.</p>'+
    '<div class="trail">'+trail+'</div>'+
    '<p class="sub" style="font-size:11px;margin:8px 0 2px">'+esc(WD_CREDIT)+'</p>'+
    '<div class="btnrow"><button class="btn alt" data-act="campreset">Restart campaign</button><button class="btn alt" data-act="howto">Back</button></div></div>');
  wdBind();
}
function wdBind(){
  const sv=document.getElementById('wmap');if(!sv)return;
  const pick=e=>{const g=e.target.closest&&e.target.closest('.wmt');if(!g)return false;const i=+g.dataset.i;if(!LEVELS[i]||!LEVELS[i].wd)return false;
    const cap=document.getElementById('wmcap'),card=document.getElementById('wdcard'),btn=document.getElementById('wdplay'),open=wdOpen(i);
    if(e.type==='click'||e.type==='keydown'){
      WD.sel=i;if(card)card.innerHTML=wdCard(i);
      if(btn){const b=wdBtn(i);btn.dataset.i=i;btn.disabled=b.dis;btn.textContent=b.t}
      sv.querySelectorAll('.wmt').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.i===i)));
      const old=sv.querySelector('rect[stroke="#2a7de1"]'),t=WD.lay.tiles[wdDef(i).id];if(old){old.setAttribute('x',t.ax+30);old.setAttribute('y',t.ay+30);old.setAttribute('width',t.w-60);old.setAttribute('height',t.h-60)}
    }
    if(cap)cap.innerHTML=open?'<b>'+esc(LEVELS[i].name)+'</b> · '+esc(LEVELS[i].blurb):'<b>'+esc(wdDef(i).name)+' · locked</b> · Clear a neighbouring district to open it.';
    return true};
  sv.addEventListener('pointerover',pick);sv.addEventListener('click',pick);sv.addEventListener('focusin',pick);
  sv.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){if(pick(e))e.preventDefault()}});
}
/* WORLD_GAME:END */
