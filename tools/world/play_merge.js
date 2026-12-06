/* node tools/world/play_merge.js <game.html> [stages=5] : plays the World campaign as ONE growing city with a scripted strategy and prints one line per stage.
   stage 0 plays the first district alone. When its goals are met (or its days are over) the bot merges the next district (the first mergeable one), then
   - covers the new district's homes and workplaces with stops (greedy cover, only nodes of the new block),
   - runs one connecting route that joins the new district to the old city,
   - splits its stops into routes of about 7 stops and buys buses for the demand (money permitting, stops are free here),
   - and tops up the old routes with buses as demand grows.
   Every stage checks that all bus ids survive the merge, that no earlier stop moved, and that selfCheck is 0. Needs a build from build_dist.py. */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [file,stagesS]=[process.argv[2],process.argv[3]||'5'];
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const errs=[];const p=await (await b.newContext({viewport:{width:600,height:400}})).newPage();
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+file);await p.waitForFunction(()=>window.__rhrReady===true,null,{timeout:180000});
  await p.evaluate(()=>{const R=window.__rhr,m=R.meta;R.loadLevel(m.WD.camp[0],{skipTut:true,free:null});document.getElementById('ov').hidden=true;R.G.modal=false;R.G.paused=false});
  for(let s=0;s<+stagesS;s++){
    const r=await p.evaluate((s)=>{
      const R=window.__rhr,m=R.meta,G=R.G;let pre=null;
      if(s>0){
        // merge the next district: everything must persist
        const ids=G.buses.map(x=>x.id).join(),stops=[...G.stops.keys()].join(),rt=G.routes.length,money=G.money;
        const nx=m.wdMergeable()[0],ok=m.wdMerge(nx,{force:true});
        if(!ok)return{s,fail:'merge refused'};
        document.getElementById('ov').hidden=true;G.modal=false;G.paused=false;
        pre={busesKept:G.buses.map(x=>x.id).join()===ids,stopsKept:[...G.stops.keys()].join()===stops,routesKept:G.routes.length===rt,moneyBefore:Math.round(money),moneyAfter:Math.round(G.money),sc:m.selfCheck()};
      }
      const c=G.city,L=G.L,g=L.goals,blk=m.wdBlock(),inb=id=>id>=blk.n0&&id<blk.n1;
      // stops in the newest block
      const bn=c.nodes.filter(n=>inb(n.id)&&n.adj.length>0),xs=bn.map(n=>n.x),ys=bn.map(n=>n.y),x0=Math.min(...xs)-60,x1=Math.max(...xs)+60,y0=Math.min(...ys)-60,y1=Math.max(...ys)+60;
      const pts=c.homes.concat(c.works).filter(q=>q.x>x0&&q.x<x1&&q.y>y0&&q.y<y1),cov=new Array(pts.length).fill(false),chosen=[];
      const want=Math.max(6,Math.min(40,Math.round(bn.length/5)));
      const near=(n,q)=>Math.hypot(n.x-q.x,n.y-q.y)<170;
      for(let it=0;it<want;it++){let best=null,bs=-1;
        for(const n of bn){if(chosen.includes(n.id))continue;let sc=0;for(let j=0;j<pts.length;j++)if(!cov[j]&&near(n,pts[j]))sc++;if(sc>bs){bs=sc;best=n}}
        if(!best||bs<=0)break;chosen.push(best.id);pts.forEach((q,j)=>{if(near(best,q))cov[j]=true})}
      for(const id of chosen)R.addStop(id,true);
      // a route that joins the new block to the old city: the new stop nearest to an old stop, and that old stop
      let conn=null;
      if(s>0){let bd=1e18;for(const st of G.stops.values()){if(inb(st.id))continue;for(const id of chosen){const d=Math.hypot(c.nodes[id].x-st.x,c.nodes[id].y-st.y);if(d<bd){bd=d;conn=[st.id,id]}}}
        if(conn){const o=[conn[0],conn[1]],rt=R.newRoute(o);if(rt){for(let q=0;q<2;q++)R.addBus(rt,false)}}}
      const nr=Math.max(1,Math.ceil(chosen.length/7)),srt=chosen.slice().sort((a,b)=>c.nodes[a].x-c.nodes[b].x),groups=[];
      for(let q=0;q<nr;q++)groups.push(srt.slice(Math.floor(q*srt.length/nr),Math.floor((q+1)*srt.length/nr)));
      for(const gr of groups){if(gr.length<2)continue;const o=[gr[0]],rest=gr.slice(1);
        while(rest.length){const l=c.nodes[o[o.length-1]];let bi=0,bd=1e18;rest.forEach((id,j)=>{const d=Math.hypot(c.nodes[id].x-l.x,c.nodes[id].y-l.y);if(d<bd){bd=d;bi=j}});o.push(rest.splice(bi,1)[0])}
        const rt=R.newRoute(o);if(rt)for(let q=0;q<2;q++)R.addBus(rt,false)}
      // buses for the whole network: about one bus per 55 riders a day, spread over the routes, as far as the money goes
      const need=Math.ceil(L.perDay/55);let guard=0;
      while(G.buses.length<need&&guard++<200){const rt=G.routes.slice().sort((a,b)=>a.buses.length-b.buses.length)[0];if(!rt||!R.addBus(rt,false))break}
      // play the district's days
      let it=0,days=0;const t0=performance.now();
      while(!G.over&&it++<400000){
        R.step(1);
        if(G.modal){ if(G.day-G.wdBase>=L.days)break; R.fn.nextDay();document.getElementById('ov').hidden=true;G.modal=false;G.paused=false;days++;
          // top up buses every day if money allows
          let g2=0;while(G.buses.length<Math.ceil(L.perDay*(1+(L.dayGrow!=null?L.dayGrow:.12)*(G.day-1))/55)&&g2++<40){const rt=G.routes.slice().sort((a,b)=>a.buses.length-b.buses.length)[0];if(!rt||!R.addBus(rt,false))break} }
      }
      const gl=R.fn.goalsList(),st=m.starsOf(gl),tot=G.delivered+G.gaveUp;
      return{s,district:L.name,pre,nodes:c.nodes.length,stops:G.stops.size,routes:G.routes.length,buses:G.buses.length,perDay:Math.round(L.perDay),days:L.days,delivered:G.delivered,gaveUp:G.gaveUp,pct:tot?Math.round(100*G.delivered/tot):100,
        stars:st,over:!!G.over,money:Math.round(G.money),goals:gl.map(x=>(x.ok?'+':'-')+x.t.slice(0,26)).join(' | '),sc:m.selfCheck(),secs:Math.round((performance.now()-t0)/1000)};
    },s);
    console.log(JSON.stringify(r));
    if(r.fail||r.over)break;
  }
  console.log('errs',errs.length?errs.slice(0,3):'none');await b.close();
})();
