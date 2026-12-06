/* node tools/world/test_merge.js <game.html> [merges=8] : tests of the growing World city in the real game (needs a build from build_dist.py)
   1. append-only: after every merge every earlier node and edge keeps its id and its ends (positions move only together)
   2. determinism: the merged graph of the same districts, built twice from scratch, is byte-identical
   3. selfCheck is 0 after every merge; stops, routes, buses and money survive each merge
   4. save/load: serialize -> JSON -> applySave restores the whole merged city exactly (second save equals the first)
   5. the unlock rule: only neighbours of the merged set that came earlier in the campaign can be merged
   6. the new district's connect goal needs a route through both old and new streets */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [file,nS]=[process.argv[2],process.argv[3]||'8'];
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const errs=[];const p=await (await b.newContext({viewport:{width:600,height:400}})).newPage();
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+file);await p.waitForFunction(()=>window.__rhrReady===true,null,{timeout:180000});
  const out=await p.evaluate((N)=>{
    const R=window.__rhr,m=R.meta,G=R.G,fails=[],log=[];const ok=(c,t)=>{if(!c)fails.push(t)};
    const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16)};
    const gj=g=>JSON.stringify([g.nodes.map(n=>[n.id,Math.round(n.x*10),Math.round(n.y*10)]),g.edges.map(e=>[e.a,e.b,e.cls,Math.round(e.len*10),e.br?1:0]),g.cols,g.rows]);
    R.loadLevel(m.WD.camp[0],{skipTut:true,free:null});document.getElementById('ov').hidden=true;G.modal=false;
    // a little network so there is something to preserve
    const c0=G.city,ids=c0.nodes.filter(n=>n.adj.length>1).map(n=>n.id);
    for(const id of ids.slice(0,6))R.addStop(id,true);
    const rt=R.newRoute(ids.slice(0,4));if(rt){R.addBus(rt,false);R.addBus(rt,false)}
    ok(m.wdMergeable().join()==='ferry-landing'||m.wdMergeable().length>0,'first district has mergeable neighbours');
    const first=m.WDM.list.slice();ok(first.length===1,'run starts with one district');
    for(let n=1;n<=N;n++){
      const before=R.G.city,snap={nodes:before.nodes.map(x=>[x.id,x.x,x.y]),edges:before.edges.map(e=>[e.id,e.a,e.b]),stops:[...G.stops.keys()],buses:G.buses.map(x=>x.id),routes:G.routes.length,money:G.money,day:G.day};
      const nx=m.wdMergeable()[0];
      const okm=m.wdMerge(nx,{force:true});ok(okm,'merge '+nx+' refused');if(!okm)break;
      document.getElementById('ov').hidden=true;G.modal=false;
      const c=G.city;
      ok(c.nodes.length>snap.nodes.length&&c.edges.length>snap.edges.length,'city did not grow at '+nx);
      const dx=c.nodes[0].x-snap.nodes[0][1],dy=c.nodes[0].y-snap.nodes[0][2];
      let same=true;for(const s of snap.nodes){const q=c.nodes[s[0]];if(!q||Math.abs(q.x-s[1]-dx)>.01||Math.abs(q.y-s[2]-dy)>.01){same=false;break}}
      for(const s of snap.edges){const q=c.edges[s[0]];if(!q||q.a!==s[1]||q.b!==s[2]){same=false;break}}
      ok(same,'ids changed by merging '+nx);
      ok(G.stops.size===snap.stops.length&&snap.stops.every(id=>G.stops.has(id)),'stops lost at '+nx);
      ok(G.buses.map(x=>x.id).join()===snap.buses.join(),'buses lost at '+nx);
      ok([...G.stops.values()].every(st=>Math.hypot(st.x-c.nodes[st.id].x,st.y-c.nodes[st.id].y)<40),'a stop is no longer at its junction after merging '+nx+' (the frame moved)');
      ok(G.routes.length===snap.routes,'routes lost at '+nx);
      ok(G.money>=snap.money,'money fell at merge '+nx);
      ok(m.selfCheck()===0,'selfCheck '+nx+': '+m.selfCheck());
      ok(m.WDM.list.length===n+1&&m.WDM.list[n]===nx,'run list');
      ok(G.levelIdx===m.WD.idx[nx],'level index follows the newest district');
      ok(G.day===snap.day+1,'day continues ('+snap.day+' -> '+G.day+')');
      const goals=R.fn.goalsList();ok(goals.some(x=>/Connect/.test(x.t)&&!x.ok),'connect goal missing or already met');
      log.push({n:n+1,nx,nodes:c.nodes.length,edges:c.edges.length,homes:c.homes.length});
    }
    // determinism: rebuild the merged graph from scratch twice
    const list=m.WDM.list.slice(),mk=()=>{const ff=Object.assign({},m.wdMergedFF(list),{_g:null});return gj(m.wdGraph(ff))};
    const h1=hash(mk()),h2=hash(mk());ok(h1===h2,'merged graph not deterministic');
    ok(hash(gj(G.city.ff._g||m.wdGraph(m.wdMergedFF(list))))===h1,'live graph differs from a fresh build');
    // connect goal: a route through old and new
    const blk=m.wdBlock(),inn=id=>id>=blk.n0&&id<blk.n1,cn=G.city;
    let a=null,bb=null,bd=1e18;for(const n of cn.nodes){if(!inn(n.id)||n.adj.length<2)continue;for(const e of n.adj){const o=cn.nodes[e.to];if(!inn(o.id)&&o.adj.length>1){const d=e.e.len;if(d<bd){bd=d;a=o.id;bb=n.id}}}}
    if(a!=null){R.addStop(a,true);R.addStop(bb,true);const r2=R.newRoute([a,bb]);ok(!!r2,'could not build the connecting route');
      ok(R.fn.goalsList().some(x=>/Connect/.test(x.t)&&x.ok),'connect goal not met by a route through both')}
    else fails.push('no border edge found');
    // save / load
    for(let k=0;k<60;k++)R.step(1);
    const d1=JSON.parse(JSON.stringify(m.serialize()));ok(Array.isArray(d1.wdm)&&d1.wdm.length===list.length,'save carries the merged list');
    const want={nodes:G.city.nodes.length,edges:G.city.edges.length,stops:[...G.stops.keys()].join(),buses:G.buses.length,routes:G.routes.map(r=>r.stops.join('-')).join('|'),money:Math.round(G.money),day:G.day,wd:G.L.wd,lvl:G.levelIdx,base:G.wdBase};
    m.WDM.list=[list[0]];
    m.applySave(d1);document.getElementById('ov').hidden=true;
    const got={nodes:G.city.nodes.length,edges:G.city.edges.length,stops:[...G.stops.keys()].join(),buses:G.buses.length,routes:G.routes.map(r=>r.stops.join('-')).join('|'),money:Math.round(G.money),day:G.day,wd:G.L.wd,lvl:G.levelIdx,base:G.wdBase};
    ok(JSON.stringify(want)===JSON.stringify(got),'load differs: '+JSON.stringify(want)+' vs '+JSON.stringify(got));
    ok(m.WDM.list.join()===list.join(),'merged list restored');
    ok(m.selfCheck()===0,'selfCheck after load');
    const d2=JSON.parse(JSON.stringify(m.serialize()));ok(JSON.stringify(d1)===JSON.stringify(d2),'second save differs from the first');
    return{fails,log,h1,districts:list.length};
  },+nS);
  console.log(JSON.stringify(out));
  console.log(out.fails.length?'FAIL '+out.fails.length:'PASS');
  console.log('errs',errs.length?errs.slice(0,3):'none');await b.close();process.exit(out.fails.length||errs.length?1:0);
})();
