/* node tools/world/play_merge.js <game.html> [stages=12] [mode=careful] : plays the World campaign as ONE growing city with a scripted "reasonable human" strategy and prints a table.
   Money is real: every stop costs $30 and every bus its price (nothing is free), and a stage only buys what the bank allows (a reserve of $600 stays).
   Each stage (a district):
   1. stage 0 plays the first district alone. After a clear the bot merges the next district (the first mergeable one; when the city is full it founds a new city in the next district).
   2. stops: greedy cover of the homes and workplaces of the NEW streets (one stop per ~170 units), at most 36 per district.
   3. routes: the new stops are ordered as one nearest-neighbour path that starts at the stop nearest to the old network and is cut into routes of at most 7 stops; each route starts at the LAST stop of the one before it
      (and the first starts at an old stop), so the whole city is one connected network and riders transfer at shared stops: a trunk line with feeders, not 34 islands.
   4. buses: one per route at first; every day the bot buys buses for the routes whose stops have the most waiting riders, up to about one bus per route and one per 20 riders of the day's demand, as the bank allows.
   Mode 'lazy' builds only what the district's goals ask for (a weaker player). Every stage checks that all bus ids survive the merge and selfCheck is 0.
   Prints one JSON line per stage and a markdown table at the end. Needs a build from build_dist.py. */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [file,stagesS,mode]=[process.argv[2],process.argv[3]||'12',process.argv[4]||'careful'];
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const errs=[];const p=await (await b.newContext({viewport:{width:600,height:400}})).newPage();
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+file);await p.waitForFunction(()=>window.__rhrReady===true,null,{timeout:180000});
  await p.evaluate(()=>{const R=window.__rhr,m=R.meta;m.wdStartFresh&&m.wdStartFresh();R.loadLevel(m.WD.camp[0],{skipTut:true,free:null});document.getElementById('ov').hidden=true;R.G.modal=false;R.G.paused=false});
  const rows=[];
  for(let s=0;s<+stagesS;s++){
    const r=await p.evaluate(({s,mode})=>{
      const R=window.__rhr,m=R.meta,G=R.G;let pre=null,found=false;
      if(s>0){
        const ids=G.buses.map(x=>x.id).join(),stops=[...G.stops.keys()].join();
        const nx=m.wdMergeable()[0];let ok;
        if(nx&&m.wdFull(nx)){const f=m.wdFoundable()[0];if(!f)return{s,fail:'no district left'};m.wdGo(m.WD.idx[f]);ok=true;found=true}
        else ok=nx&&m.wdMerge(nx);
        if(!ok)return{s,fail:'merge refused'};
        document.getElementById('ov').hidden=true;G.modal=false;G.paused=false;
        if(!found)pre={busesKept:G.buses.map(x=>x.id).join()===ids,stopsKept:[...G.stops.keys()].join()===stops,sc:m.selfCheck()};
      }
      const c=G.city,L=G.L,g=L.goals,blk=m.wdBlock(),inb=id=>id>=blk.n0&&id<blk.n1,reserve=600;
      const bn=c.nodes.filter(n=>inb(n.id)&&n.adj.length>0),xs=bn.map(n=>n.x),ys=bn.map(n=>n.y),x0=Math.min(...xs)-60,x1=Math.max(...xs)+60,y0=Math.min(...ys)-60,y1=Math.max(...ys)+60;
      const pts=c.homes.concat(c.works).filter(q=>q.x>x0&&q.x<x1&&q.y>y0&&q.y<y1),cov=new Array(pts.length).fill(false),chosen=[];
      const lazy=mode==='lazy',want=lazy?Math.max(g.stops||0,6):Math.max(8,Math.min(36,Math.round(bn.length/6)));
      const near=(n,q)=>Math.hypot(n.x-q.x,n.y-q.y)<170;
      for(let it=0;it<want;it++){let best=null,bs=-1;
        for(const n of bn){if(chosen.includes(n.id)||n.noStop)continue;let sc=0;for(let j=0;j<pts.length;j++)if(!cov[j]&&near(n,pts[j]))sc++;if(sc>bs){bs=sc;best=n}}
        if(!best||bs<=0)break;chosen.push(best.id);pts.forEach((q,j)=>{if(near(best,q))cov[j]=true})}
      const bought=[];for(const id of chosen){if(G.money-30<reserve)break;if(R.addStop(id,false))bought.push(id)}
      // one path through the new stops, starting next to the old network
      let start=null;
      if(G.stops.size>bought.length){let bd=1e18;for(const st of G.stops.values()){if(inb(st.id))continue;for(const id of bought){const d=Math.hypot(c.nodes[id].x-st.x,c.nodes[id].y-st.y);if(d<bd){bd=d;start={old:st.id,first:id}}}}}
      const rest=bought.slice(),path=[];
      if(rest.length){let cur=start?start.first:rest[0];rest.splice(rest.indexOf(cur),1);path.push(cur);
        while(rest.length){const l=c.nodes[cur];let bi=0,bd=1e18;rest.forEach((id,j)=>{const d=Math.hypot(c.nodes[id].x-l.x,c.nodes[id].y-l.y);if(d<bd){bd=d;bi=j}});cur=rest.splice(bi,1)[0];path.push(cur)}}
      const routes=[];let link=start?start.old:null,i0=0;
      const seg=7;
      while(i0<path.length){const part=path.slice(i0,i0+seg);if(link!=null&&!part.includes(link))part.unshift(link);if(part.length>=2){const rt=R.newRoute(part);if(rt)routes.push(rt)}link=path[Math.min(path.length-1,i0+seg-1)];i0+=seg}
      for(const rt of routes){if(G.money>=reserve+80)R.addBus(rt,false);}
      const demand=()=>L.perDay*(1+(L.dayGrow!=null?L.dayGrow:.12)*(G.day-1-(G.wdBase||0)));
      const waitOf=r=>{let w=0;for(const id of r.stops){const st=G.stops.get(id);if(st)w+=st.waiters.length}return w};
      const topUp=()=>{if(lazy)return;let n=0;const need=Math.max(G.routes.length,Math.ceil(demand()/20));   // with spare cash a human adds frequency on the busy routes
        while(G.buses.length<need&&n++<40&&G.money>reserve+120){const rt=G.routes.slice().sort((a,b)=>(waitOf(b)/(b.buses.length+1))-(waitOf(a)/(a.buses.length+1)))[0];if(!rt||!R.addBus(rt,false))break}
        // routes without a bus get one
        for(const rt of G.routes){if(!rt.buses.length&&G.money>reserve+120)R.addBus(rt,false);if(rt.buses.length<2&&G.money>4000)R.addBus(rt,false)}};
      topUp();
      if(lazy){let need=Math.max(g.buses||0,2);while(G.buses.length<need&&G.routes.length&&G.money>reserve){const rt=G.routes[G.buses.length%G.routes.length];if(!R.addBus(rt,false))break}}
      const gv={};let it=0,days=0;const t0=performance.now(),moneyStart=G.money;
      while(!G.over&&it++<400000){
        R.step(1);
        if(G.modal){for(const st of G.stops.values())if(st.gaveDay)gv[st.id]=(gv[st.id]||0)+st.gaveDay;if(G.day-G.wdBase>=L.days)break;R.fn.nextDay();document.getElementById('ov').hidden=true;G.modal=false;G.paused=false;days++;topUp()}
      }
      const gl=R.fn.goalsList(),st=m.starsOf(gl),tot=G.delivered+G.gaveUp;
      return{s,district:L.name,found,pre,nodes:c.nodes.length,stops:G.stops.size,routes:G.routes.length,buses:G.buses.length,perDay:Math.round(L.perDay),days:L.days,delivered:G.delivered,gaveUp:G.gaveUp,pct:tot?Math.round(100*G.delivered/tot):100,
        busStates:G.buses.reduce((o,x)=>(o[x.state]=(o[x.state]||0)+1,o),{}),boarded:G.routes.reduce((a,r)=>a+r.stat.boarded,0),avgWait:Math.round(G.routes.reduce((a,r)=>a+r.stat.waitSum,0)/Math.max(1,G.routes.reduce((a,r)=>a+r.stat.boarded,0))),waiting:[...G.stops.values()].reduce((a,x)=>a+x.waiters.length,0),citizens:G.citizens.length,gaveAt:Object.entries(gv).sort((x,y)=>y[1]-x[1]).slice(0,4).map(([id,n])=>n+'@'+id+(inb(+id)?'(new)':'(old)')+'r'+G.routes.filter(r=>r.stops.includes(+id)).length).join(' '),stars:st,over:!!G.over,money:Math.round(G.money),profit:Math.round(G.rev-G.cost),goals:gl.map(x=>(x.ok?'+':'-')+x.t.slice(0,28)).join(' | '),sc:m.selfCheck(),secs:Math.round((performance.now()-t0)/1000)};
    },{s,mode});
    console.log(JSON.stringify(r));rows.push(r);
    if(r.fail||r.over||!r.stars)break;
  }
  console.log('\n| stage | district | riders/day | routes | buses | stops | delivered % | profit | bank | stars | result |\n|---|---|---|---|---|---|---|---|---|---|---|');
  for(const r of rows)if(!r.fail)console.log('| '+(r.s+1)+' | '+r.district+(r.found?' (new city)':'')+' | '+r.perDay+' | '+r.routes+' | '+r.buses+' | '+r.stops+' | '+r.pct+' | '+r.profit+' | '+r.money+' | '+r.stars+' | '+(r.over?'LOST':r.stars?'cleared':'not cleared')+' |');
  console.log('errs',errs.length?errs.slice(0,3):'none');await b.close();
})();
