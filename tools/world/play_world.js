/* node tools/world/play_world.js <game.html> <strategy: one|scaled> k0 [k1] : plays world levels headlessly with a simple scripted strategy and prints the numbers.
   one    = a single route over the best-covering stops with 3 buses (what the tutorial level needs)
   scaled = covers homes and workplaces with stops, splits them into as many routes as the level's goals ask for (at least 2 from level 6), enough buses for the demand (at least 2 per route, or the required buses). Stops are added free (the script ignores stop prices); buses are paid. A district counts as cleared only if the game was not lost (over=false) and at least one star was earned
   The strategy never uses the UI: it calls the game's own addStop / newRoute / addBus and steps the simulation. Needs a build from build_dist.py. */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [file,strat,k0s,k1s]=[process.argv[2],process.argv[3]||'scaled',process.argv[4]||'0',process.argv[5]];
const k0=+k0s,k1=k1s==null?k0:+k1s,BASE=process.env.BASE||'world';   // BASE=ct plays the k-th Connecticut district instead (a yardstick for the same strategy)
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const errs=[];const p=await (await b.newContext({viewport:{width:600,height:400}})).newPage();
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+file);await p.waitForFunction(()=>window.__rhrReady===true,null,{timeout:180000});
  for(let k=k0;k<=k1;k++){
    if(process.env.PAT)await p.evaluate(v=>{window.__pat=v},+process.env.PAT);
    const r=await p.evaluate(({k,strat,BASE})=>{
      const R=window.__rhr,m=R.meta,G=R.G,i=BASE==='ct'?m.CT_DATA.districts[k].idx:m.WD.camp[k];
      R.loadLevel(i,{skipTut:true,free:null});document.getElementById('ov').hidden=true;G.modal=false;G.paused=false;
      const L=G.L,c=G.city,g=L.goals;if(window.__pat)L.patience*=window.__pat;
      // 1. stops: greedy cover of homes and works within 170 units
      const pts=c.homes.concat(c.works),cov=new Array(pts.length).fill(false),chosen=[];
      const want=strat==='one'?7:Math.max(8,Math.min(60,Math.round(c.nodes.length/5)),g.stops||0);
      const near=(n,q)=>Math.hypot(n.x-q.x,n.y-q.y)<170;
      for(let it=0;it<want;it++){let bn=null,bs=-1;
        for(const n of c.nodes){if(chosen.includes(n.id)||n.adj.length<1)continue;let s=0;for(let j=0;j<pts.length;j++)if(!cov[j]&&near(n,pts[j]))s++;if(s>bs){bs=s;bn=n}}
        if(!bn||bs<=0)break;chosen.push(bn.id);pts.forEach((q,j)=>{if(near(bn,q))cov[j]=true})}
      for(const id of chosen)R.addStop(id,true);
      // 2. routes: split the stops by x into groups, order each group by nearest neighbour
      const nr=strat==='one'?1:Math.max(g.routes||0,k>=5?2:1,Math.ceil(chosen.length/7));
      const srt=chosen.slice().sort((a,b)=>c.nodes[a].x-c.nodes[b].x),groups=[];
      for(let q=0;q<nr;q++)groups.push(srt.slice(Math.floor(q*srt.length/nr),Math.floor((q+1)*srt.length/nr)));
      let nb=0;const bus=strat==='one'?3:Math.max(g.buses?Math.ceil(g.buses/nr):0,Math.ceil(L.perDay/(60*nr)),2);
      for(const gr of groups){if(gr.length<2)continue;const o=[gr[0]],rest=gr.slice(1);
        while(rest.length){const l=c.nodes[o[o.length-1]];let bi=0,bd=1e18;rest.forEach((id,j)=>{const d=Math.hypot(c.nodes[id].x-l.x,c.nodes[id].y-l.y);if(d<bd){bd=d;bi=j}});o.push(rest.splice(bi,1)[0])}
        const rt=R.newRoute(o);for(let q=0;q<bus;q++)if(R.addBus(rt,false))nb++}
      // 3. play every day
      let guard=0,days=0;const t0=performance.now();
      while(!G.over&&guard++<200000){
        R.step(1);
        if(G.modal){ if(G.day>=L.days)break; R.fn.nextDay();document.getElementById('ov').hidden=true;G.modal=false;G.paused=false;days++}
      }
      const gl=R.fn.goalsList(),st=m.starsOf(gl),tot=G.delivered+G.gaveUp;
      return{k:k+1,id:L.wd||L.ct,strategy:strat,nodes:c.nodes.length,stops:G.stops.size,routes:G.routes.length,buses:G.buses.length,perDay:L.perDay,days:L.days,delivered:G.delivered,gaveUp:G.gaveUp,pct:tot?Math.round(100*G.delivered/tot):100,
        profit:Math.round(G.rev-G.cost),stars:st,over:!!G.over,cleared:!G.over&&st>=1,goals:gl.map(x=>(x.ok?'+':'-')+x.t.slice(0,22)).join(' | '),ms:Math.round(performance.now()-t0)};
    },{k,strat,BASE});
    console.log(JSON.stringify(r));
  }
  console.log('errs',errs.length?errs.slice(0,3):'none');await b.close();
})();
