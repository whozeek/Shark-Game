/* node tools/world/check_levels.js <game.html> [k0 k1] : loads world levels k0..k1 (0-based) in headless chromium, builds the 3D world around each and reports
   nodes, frame size vs layout tile, connectivity, selfCheck result, draw calls and timings. Slow under software GL (about 1 fps): run a few levels per call. */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const file=process.argv[2],k0=+process.argv[3]||0,k1=process.argv[4]==null?k0:+process.argv[4];
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const errs=[];const p=await (await b.newContext({viewport:{width:900,height:600}})).newPage();
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  await p.goto('file://'+file);await p.waitForFunction(()=>window.__rhrReady===true,null,{timeout:180000});
  for(let k=k0;k<=k1;k++){
    const r=await p.evaluate(k=>{
      const R=window.__rhr,m=R.meta,i=m.WD.camp[k],t0=performance.now();
      R.loadLevel(i,{skipTut:true});document.getElementById('ov').hidden=true;R.G.modal=false;
      const t1=performance.now();m.worldSchedule();m.worldFlush();const t2=performance.now();
      const L=R.G.L,c=R.G.city,tile=m.WD.lay.tiles[L.wd],sc=m.selfCheck();
      return{k:k+1,id:L.wd,nodes:c.nodes.length,target:L.wdNodes,homes:c.homes.length,works:c.works.length,connected:!!c.connected,
        sizeOk:c.w===tile.w&&c.h===tile.h,size:c.w+'x'+c.h,tile:tile.w+'x'+tile.h,selfCheck:sc,loadMs:Math.round(t1-t0),worldMs:Math.round(t2-t1),info:R.info(),world:Object.keys(m.worldLayout().t).length,perDay:L.perDay,days:L.days};
    },k);
    console.log(JSON.stringify(r));
  }
  console.log('errs',errs.length?errs.slice(0,5):'none');await b.close();
})();
