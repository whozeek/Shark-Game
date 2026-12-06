/* node tools/world/test_cap.js <game.html> : the size limit of one live city and the way out of it
   - with Saver graphics the limit is 1100 nodes: merging is refused beyond it and nothing is lost
   - the map then offers a NEW city (found) in a neighbouring district; the old city is kept in the run record
   - Restart campaign clears the run */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const errs=[];const p=await (await b.newContext({viewport:{width:600,height:400}})).newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.argv[2]);await p.waitForFunction(()=>window.__rhrReady===true,null,{timeout:180000});
  const r=await p.evaluate(()=>{
    const R=window.__rhr,m=R.meta,G=R.G,f=[],ok=(c,t)=>{if(!c)f.push(t)};m.PROF.gfx='saver';
    R.loadLevel(m.WD.camp[0],{skipTut:true});document.getElementById('ov').hidden=true;G.modal=false;
    ok(m.wdCapNodes()===1100,'phone cap');
    let guard=0;while(guard++<12){const nx=m.wdMergeable()[0];if(!nx||m.wdFull(nx))break;ok(m.wdMerge(nx),'merge below the cap');document.getElementById('ov').hidden=true;G.modal=false}
    const n=G.city.nodes.length,buses0=G.buses.length,list=m.WDM.list.slice();
    ok(n<=1100&&list.length>=4,'city grew up to the cap ('+list.length+' districts, '+n+' nodes)');
    const nx=m.wdMergeable()[0];ok(m.wdFull(nx),'next district is over the cap');
    ok(m.wdMerge(nx)===false&&m.WDM.list.length===list.length&&G.city.nodes.length===n,'merge refused, city unchanged');
    ok(m.wdNextMode(nx)==='found','map offers a new city');
    // found
    G.stars=null;const st={};for(const id of list)st[m.WD.idx[id]]=3;localStorage.setItem('rhr.stars',JSON.stringify(st));
    m.wdGo(m.WD.idx[nx]);document.getElementById('ov').hidden=true;
    ok(G.L.wd===nx&&m.WDM.list.length===1&&m.WDM.done.length===list.length,'new city started, old districts kept in the record');
    ok(m.selfCheck()===0,'selfCheck');
    return{f,n,list:list.length};
  });
  console.log(JSON.stringify(r));console.log(r.f.length?'FAIL':'PASS','errs',errs.length?errs.slice(0,3):'none');await b.close();process.exit(r.f.length||errs.length?1:0);
})();
