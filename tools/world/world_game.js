/* WORLD_GAME:BEGIN  (tools/world/world_game.js: glue between the invented world (WG, WORLD_DATA) and the game. Edit this file, not the copy in rush-hour-routes.html.)
   * the 36 districts become ordinary LEVELS, appended AFTER every older level (so all old indices and saved stars stay valid); their map and ff are built lazily by WG.district
   * worldLayout() / worldRect() / the terrain and ground stages of the 3D world use wdLayout(): the neighbouring districts around the playable one, then plain far ground
   * the World campaign screen (showCampaignWD), the unlock rule (wdOpen) and the extra goals (routes, buses, stops) live here too */
const WD={ready:false,base:-1,camp:[],idx:{},sel:-1,cache:new Map()};
function wdInit(){
  if(WD.ready)return WD;
  WD.lay=WG.layout(WORLD_DATA);WD.F=WG.features(WORLD_DATA,WD.lay);WD.G=WG.gates(WORLD_DATA,WD.lay,WD.F);WD.par=WG.parents(WD.lay);WD.ready=true;return WD;
}
/* the generated free-form district of one world level (cached; deterministic from the seed, so a saved game rebuilds the same streets) */
function wdDist(id){
  let r=WD.cache.get(id);if(r)return r;
  const W=wdInit();r=WG.district(WORLD_DATA,W.lay,W.F,W.G,id);WD.cache.set(id,r);return r;
}
function wdLevel(d,k,n){
  const R=WG.ramp(k,n,d),cy=WORLD_DATA.cities[d.city];
  const L=ctLevel({id:d.id,town:d.city,name:d.name,ll:[0,0],region:cy.region,theme:'urban',approx:false,ff:null,chips:d.chips||[],rows:[],cols:[],map:['.'],blurb:d.blurb,intro:d.intro,outro:d.outro},{id:d.city,name:cy.name},0,0,1,500+k);
  L.name=cy.name+' · '+d.name;L.ct=null;L.ctTown=null;L.wd=d.id;L.wdK=k;L.wdT=R.t;L.wdNodes=d.nodes;L.city=d.city;
  L.days=R.days;L.patience=R.patience;L.perDay=R.perDay;L.cash=R.cash;L.express=R.express;L.transfer=R.transfer;L.riders=R.riders;L.concert=R.concert;L.closureDur=R.closureDur;
  L.amProb=R.amProb;L.midProb=R.midProb;L.evAllow=R.evAllow;L.goals=R.goals;L.climate=d.climate||'mild';L.seed=5000+k*37;
  Object.defineProperty(L,'ff',{configurable:true,enumerable:true,get(){return this._ff||(this._ff=wdDist(this.wd).ff)},set(v){this._ff=v}});
  Object.defineProperty(L,'map',{configurable:true,enumerable:true,get(){return this._map||(this._map=ffDeriveMap(this.ff))},set(v){this._map=v}});
  Object.defineProperty(L,'lmNames',{configurable:true,enumerable:true,get(){return this._ln||(this._ln=ffLm(this.ff))},set(v){this._ln=v}});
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
  const L=LEVELS[i];if(!L||!L.wd)return false;const st=getStars();if((st[i]||0)>=1||L.wdK===0)return true;
  const W=wdInit();return W.par[L.wd].some(p=>(st[WD.idx[p]]||0)>=1)||campIdx()===WD_CAMP.indexOf(i);
}
/* extra goals: a district may also require routes, buses or stops. They do not add stars; a missed requirement means the district is not cleared. */
function wdExtraGoals(g){
  const o=[];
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
  const cur=G.levelIdx;if(WDLAY&&WDLAY.cur===cur)return WDLAY;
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
  return WDLAY={wd:true,cur,t,far,bands:[],H,V:[],ends:{W:[],E:[]},geo:{x0:0,x1:W.lay.W,y0:0,y1:W.lay.H,by:[0,0,0]}};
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
    const fill=done?cy.color:open?mixHex(cy.color,'#ffffff',.25):mixHex(cy.color,'#aab2b6',.5);
    let g='<g class="wmt" data-i="'+i+'" tabindex="0" role="button" aria-label="'+esc(d.name+', '+cy.name+(done?', cleared '+(st[i]||0)+' stars':open?', open':', locked')+(isCur?', selected':''))+'"><title>'+esc(open?d.name:'District '+(t.k+1)+' (locked)')+'</title>';
    g+='<rect x="'+t.ax+'" y="'+t.ay+'" width="'+t.w+'" height="'+t.h+'" fill="'+fill+'" stroke="#fff" stroke-width="34" stroke-linejoin="round" rx="40"/>';
    g+='<text x="'+(t.ax+t.w/2)+'" y="'+(t.ay+t.h/2+110)+'" font-size="'+(nar?380:330)+'" font-weight="800" text-anchor="middle" fill="'+(open?'#14202a':'#5d6a73')+'" opacity="'+(open?.85:.7)+'" style="paint-order:stroke" stroke="#fff" stroke-width="50" font-family="Outfit,Arial,sans-serif">'+(done?'✓':open?(t.k+1):'🔒')+'</text>';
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
function wdSelectFor(cur){const k=campIdx();return k<WD_CAMP.length?WD_CAMP[k]:WD_CAMP[WD_CAMP.length-1]}
function showCampaignWD(){
  wdInit();const st=getStars(),cur=campIdx(),n=WD_CAMP.length,done=cur>=n,S0=wdStats();
  if(WD.sel<0||!LEVELS[WD.sel]||!LEVELS[WD.sel].wd)WD.sel=wdSelectFor();
  const sel=WD.sel,cleared=WD_CAMP.filter(i=>(st[i]||0)>=1).length;
  const trail=Object.keys(WORLD_DATA.cities).map(ck=>{const cy=WORLD_DATA.cities[ck],s=S0[ck],c=s.done>=s.n,started=s.done>0||s.ids.some(i=>wdOpen(i));
    return'<div class="ctn '+(c?'done':started?'cur':'lock')+'"><i>'+(c?'✓':started?'▶':'🔒')+'</i><span>'+esc(cy.name)+' · '+s.done+' of '+s.n+' districts</span>'+(s.stars?'<small>'+s.stars+' ★</small>':'')+'</div>'}).join('');
  showOv('<div class="card" style="max-width:760px"><h1>Campaign</h1>'+ctSwitch('world')+
    '<p class="sub">'+(done?'You connected every district of Aldermere. Replay any of them, or go to Free Play.':esc(WORLD_DATA.tagline)+' Clear a district to open its neighbours.')+'</p>'+
    '<div class="lv" id="wdcard" style="min-height:0;border-color:var(--accent)">'+wdCard(sel)+'</div>'+
    '<button class="btn ok full" id="wdplay" data-act="level" data-i="'+sel+'" style="margin:12px 0 0"'+(wdOpen(sel)?'':' disabled')+'>'+(sel===WD_CAMP[0]&&!done?'Start in '+esc(wdDef(sel).name):'Play '+esc(wdDef(sel).name))+'</button>'+
    '<p class="sub" style="margin:10px 0 0">'+cleared+' of '+n+' districts cleared across '+Object.keys(WORLD_DATA.cities).length+' cities</p>'+
    wdSvg()+
    '<p id="wmcap" class="sub" aria-live="polite" style="text-align:center;margin:6px 0 0;min-height:36px;font-size:13px">Tap or hover a district to read about it. Open districts can be played in any order; locked ones open when a neighbour is cleared.</p>'+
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
      if(btn){btn.dataset.i=i;btn.disabled=!open;btn.textContent=(open?'Play ':'Locked: ')+wdDef(i).name}
      sv.querySelectorAll('.wmt').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.i===i)));
      const old=sv.querySelector('rect[stroke="#2a7de1"]'),t=WD.lay.tiles[wdDef(i).id];if(old){old.setAttribute('x',t.ax+30);old.setAttribute('y',t.ay+30);old.setAttribute('width',t.w-60);old.setAttribute('height',t.h-60)}
    }
    if(cap)cap.innerHTML=open?'<b>'+esc(LEVELS[i].name)+'</b> · '+esc(LEVELS[i].blurb):'<b>'+esc(wdDef(i).name)+' · locked</b> · Clear a neighbouring district to open it.';
    return true};
  sv.addEventListener('pointerover',pick);sv.addEventListener('click',pick);sv.addEventListener('focusin',pick);
  sv.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){if(pick(e))e.preventDefault()}});
}
/* WORLD_GAME:END */
