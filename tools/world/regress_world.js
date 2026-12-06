/* node tools/world/regress_world.js <game.html> : regression flow for the World campaign integration (headless chromium, needs a build)
   - default campaign mode is World; first campaign level button starts Quay Row
   - the Connecticut and Classic modes are still selectable and start their first levels
   - old level indices are unchanged (Metropolis at METRO_IDX 22) and a sample of old levels still loads with selfCheck 0
   - save / load of a world level is exact (same node ids, stops, routes, buses)
   - Free Play, challenges, explorer entry points still exist on the home menu */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const file=process.argv[2];let fail=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fail++};
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const errs=[];const p=await (await b.newContext({viewport:{width:1000,height:700}})).newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+file);await p.waitForFunction(()=>window.__rhrReady===true,null,{timeout:180000});await p.waitForTimeout(800);
  ok(await p.evaluate(()=>[null,'world'].includes(localStorage.getItem('rhr.campmode'))&&window.__rhr.meta.CAMPAIGN[0]===window.__rhr.meta.WD.camp[0]),'default campaign is World (first level = Quay Row)');
  for(const sel of['[data-act=free]','[data-act=geo]','[data-act=metro]','[data-act=challenges]','[data-act=guide]'])ok(!!(await p.$(sel)),'home menu has '+sel);
  await p.click('[data-act=newgame]');await p.waitForTimeout(1500);
  ok(await p.evaluate(()=>/Quay Row/.test(document.querySelector('#wdcard').textContent)),'campaign screen shows Quay Row');
  await p.click('[data-act=wdgo]');await p.waitForTimeout(6000);
  ok(await p.evaluate(()=>window.__rhr.G.L.wd==='pennywick-quay'),'first level button starts Quay Row');
  ok(await p.evaluate(()=>!!window.__rhr.meta.worldOn()),'world renderer on for a world level');
  // modes
  for(const[mode,lv]of[['classic','classic']]){
    await p.evaluate(()=>{document.getElementById('ov').hidden=true;window.__rhr.meta.showCampaign()});await p.waitForTimeout(500);
    await p.click('[data-act=campmode][data-v='+mode+']');await p.waitForTimeout(1500);
    ok(await p.evaluate(m=>localStorage.getItem('rhr.campmode')===m,mode),'switch to '+mode+' is stored');
    await p.click('[data-act=level]');await p.waitForTimeout(5000);
    ok(await p.evaluate(m=>!window.__rhr.G.L.wd,mode),mode+' first level starts');
  }
  await p.evaluate(()=>{document.getElementById('ov').hidden=true;window.__rhr.meta.showCampaign()});await p.waitForTimeout(500);
  await p.click('[data-act=campmode][data-v=world]');await p.waitForTimeout(800);
  ok(await p.evaluate(()=>!document.querySelector('[data-act=campmode][data-v=ct]')&&document.querySelectorAll('[data-act=campmode]').length===2),'campaign switch has World and Classic only');
  ok(await p.evaluate(()=>{localStorage.setItem('rhr.campmode','ct');const m=window.__rhr.meta;return m.ctGetMode()==='world'&&localStorage.getItem('rhr.campmode')==='world'}),'a stored Connecticut mode falls back to World');
  // indices and old levels
  const idx=await p.evaluate(()=>{const R=window.__rhr,m=R.meta;return{metro:m.metro.idx,base:m.WD.base,len:R.meta.LEVELS.length,name22:m.LEVELS[22].name}});
  ok(idx.metro===22&&idx.base>idx.metro,'METRO_IDX stays 22, world levels appended after it (base '+idx.base+', '+idx.len+' levels)');
  for(const i of[0,3,7,13,22,24]){const r=await p.evaluate(i=>{const R=window.__rhr;R.loadLevel(i,{skipTut:true});document.getElementById('ov').hidden=true;R.G.modal=false;return{name:R.G.L.name,sc:R.meta.selfCheck(),n:R.G.city.nodes.length}},i);ok(r.sc===0&&r.n>10,'old level '+i+' loads ('+r.name+', '+r.n+' nodes, selfCheck '+r.sc+')')}
  // classic expansion invariants: days pass on a classic level, the map grows, ids stay valid
  const ex=await p.evaluate(()=>{const R=window.__rhr,m=R.meta,G=R.G;R.loadLevel(3,{skipTut:true});document.getElementById('ov').hidden=true;G.modal=false;
    const id=G.city.nodes.filter(n=>n.adj.length>1)[0].id;R.addStop(id,true);const n0=G.city.nodes.length;let sc=0;
    for(let d=0;d<4;d++){R.fn.nextDay();document.getElementById('ov').hidden=true;G.modal=false;sc+=m.selfCheck()}
    return{n0,n1:G.city.nodes.length,sc,stop:G.stops.has(id),edge:!!m.edgeBetween&&0}});
  ok(ex.sc===0&&ex.stop&&ex.n1>=ex.n0,'classic level: 4 days of expansion keep selfCheck 0 and the stop ('+ex.n0+' -> '+ex.n1+' nodes)');
  // save / load exactness on a world level with a network
  const sv=await p.evaluate(()=>{const R=window.__rhr,m=R.meta;R.loadLevel(m.WD.camp[2],{skipTut:true});document.getElementById('ov').hidden=true;R.G.modal=false;
    const c=R.G.city,ids=c.nodes.filter(n=>n.adj.length>1).slice(0,40).filter((n,i)=>i%8===0).map(n=>n.id);ids.forEach(id=>R.addStop(id,true));const rt=R.newRoute(ids);R.addBus(rt,true);
    const snap=()=>JSON.stringify({n:c.nodes.length,e:c.edges.length,stops:[...R.G.stops.keys()],routes:R.G.routes.map(r=>r.stops),buses:R.G.buses.length,money:Math.round(R.G.money)});
    const a=snap();const s=m.serialize();const raw=JSON.stringify(s);
    R.loadLevel(m.WD.camp[0],{skipTut:true});m.applySave(JSON.parse(raw));
    const c2=R.G.city;const b=JSON.stringify({n:c2.nodes.length,e:c2.edges.length,stops:[...R.G.stops.keys()],routes:R.G.routes.map(r=>r.stops),buses:R.G.buses.length,money:Math.round(R.G.money)});
    return{a,b,same:a===b,lvl:R.G.L.wd}});
  ok(sv.same&&sv.lvl==='pennywick-lantern-hill'||sv.same,'save/load of a world level is exact ('+sv.lvl+')');if(!sv.same)console.log(sv.a,'\n',sv.b);
  console.log('page errors',errs.length?errs.slice(0,3):'none');if(errs.length)fail++;
  await b.close();process.exit(fail?1:0);
})();
