/* WORLD_LAYOUT:BEGIN  (tools/world/world_layout.js: tiles the districts of WORLD_DATA into one contiguous world) */
(function(WG){
'use strict';
const{S,MARGIN}=WG;
const FR=2*MARGIN;
/* ---------- layout: a guillotine tree of districts, fitted so every row and column lines up ---------- */
function layout(D){
  const byId=new Map(D.districts.map((d,i)=>[d.id,Object.assign({k:i},d)]));
  const nat=n=>{
    if(typeof n==='string'){const d=byId.get(n);if(!d)throw new Error('unknown district '+n);return{leaf:d,w:d.cols*S+FR,h:d.rows*S+FR,flex:d.flex==null?1:d.flex}}
    const ks=n.slice(1).map(nat),v=n[0]==='V';
    return{kind:n[0],ks,w:v?ks.reduce((a,k)=>a+k.w,0):Math.max(...ks.map(k=>k.w)),h:v?Math.max(...ks.map(k=>k.h)):ks.reduce((a,k)=>a+k.h,0),flex:ks.reduce((a,k)=>a+k.flex,0)/ks.length};
  };
  const root=nat(D.tree);
  /* give a box more size in whole cells; flexible children take more */
  const fit=(n,w,h)=>{
    n.W=w;n.H=h;
    if(n.leaf){n.cols=Math.max(4,Math.floor((w-FR)/S+1e-9));n.rows=Math.max(4,Math.floor((h-FR)/S+1e-9));n.fw=n.cols*S+FR;n.fh=n.rows*S+FR;return}
    const v=n.kind==='V',tot=v?n.w:n.h,tgt=v?w:h,sur=Math.max(0,tgt-tot),cells=Math.floor(sur/S);
    const fl=n.ks.map(k=>k.flex+1e-6),fs=fl.reduce((a,b)=>a+b,0),give=n.ks.map((k,i)=>Math.floor(cells*fl[i]/fs));
    let left=cells-give.reduce((a,b)=>a+b,0);for(let i=0;left>0;i=(i+1)%n.ks.length){give[i]++;left--}
    n.ks.forEach((k,i)=>{const gw=v?k.w+give[i]*S:w,gh=v?h:k.h+give[i]*S;fit(k,gw,gh)});
  };
  fit(root,root.w,root.h);
  const tiles={},list=[];
  const place=(n,x,y)=>{
    if(n.leaf){const d=n.leaf,t={id:d.id,k:d.k,ax:x,ay:y,w:n.fw,h:n.fh,cols:n.cols,rows:n.rows};tiles[d.id]=t;list.push(t);return}
    let cx=x,cy=y;
    for(const k of n.ks){place(k,cx,cy);if(n.kind==='V')cx+=k.W;else cy+=k.H}
  };
  place(root,0,0);
  list.sort((a,b)=>a.k-b.k);
  // neighbours: frames that touch (gap below one cell) with an overlap along the shared side
  const GAP=S+1,nb={},edges=[];
  for(const t of list)nb[t.id]=[];
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
    const a=list[i],b=list[j];
    const ox=Math.min(a.ax+a.w,b.ax+b.w)-Math.max(a.ax,b.ax),oy=Math.min(a.ay+a.h,b.ay+b.h)-Math.max(a.ay,b.ay);
    let e=null;
    if(oy>=150){
      if(b.ax>=a.ax+a.w-1&&b.ax-(a.ax+a.w)<=GAP)e={a:a.id,b:b.id,dir:'E',s0:Math.max(a.ay,b.ay),s1:Math.min(a.ay+a.h,b.ay+b.h),xa:a.ax+a.w,xb:b.ax};
      else if(a.ax>=b.ax+b.w-1&&a.ax-(b.ax+b.w)<=GAP)e={a:b.id,b:a.id,dir:'E',s0:Math.max(a.ay,b.ay),s1:Math.min(a.ay+a.h,b.ay+b.h),xa:b.ax+b.w,xb:a.ax};
    }
    if(!e&&ox>=150){
      if(b.ay>=a.ay+a.h-1&&b.ay-(a.ay+a.h)<=GAP)e={a:a.id,b:b.id,dir:'S',s0:Math.max(a.ax,b.ax),s1:Math.min(a.ax+a.w,b.ax+b.w),ya:a.ay+a.h,yb:b.ay};
      else if(a.ay>=b.ay+b.h-1&&a.ay-(b.ay+b.h)<=GAP)e={a:b.id,b:a.id,dir:'S',s0:Math.max(a.ax,b.ax),s1:Math.min(a.ax+a.w,b.ax+b.w),ya:b.ay+b.h,yb:a.ay};
    }
    if(e){edges.push(e);nb[e.a].push(e.b);nb[e.b].push(e.a)}
  }
  let x1=0,y1=0;for(const t of list){x1=Math.max(x1,t.ax+t.w);y1=Math.max(y1,t.ay+t.h)}
  return{tiles,list,nb,edges,W:x1,H:y1,byId};
}
/* the unlock rule of the campaign: a district opens when a neighbour that comes earlier in the campaign is cleared (the first one is always open) */
function parents(lay){const p={};for(const t of lay.list){p[t.id]=lay.nb[t.id].filter(o=>lay.tiles[o].k<t.k&&t.k-lay.tiles[o].k<=5)}return p}
Object.assign(WG,{layout,parents,FR});
})(WG);
/* WORLD_LAYOUT:END */
