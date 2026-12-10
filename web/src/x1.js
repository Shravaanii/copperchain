// ===================== 11/10 · 1. SHOCK SIMULATOR =====================
const STG=['ore_concentrate','anode_blister','refined','semi_fabricated','scrap'];
const STN={ore_concentrate:'Ore & concentrate',anode_blister:'Anode & blister',refined:'Refined cathode',semi_fabricated:'Rod, wire & semis',scrap:'Scrap'};
const COIN={fabrication:{semi_fabricated:.4,refined:.6},end_user:{semi_fabricated:1},smelting_refining:{ore_concentrate:1},mining:{}};
const SHOCKS=[
 {id:'chile',n:'Chile mine output −10%',d:'A strike, drought or accident cuts output in the world\'s biggest producer.',cut:{ore_concentrate:{Chile:10},anode_blister:{Chile:10}},world:530,fx:0,prem:10},
 {id:'hormuz',n:'Strait of Hormuz closes',d:'Gulf shipping stops, as in Feb 2026. UAE rod and Saudi scrap can\'t reach India.',cut:{semi_fabricated:{UAE:100},scrap:{'Saudi Arabia':100,UAE:100}},world:0,fx:1.5,prem:15},
 {id:'japan',n:'Japan cuts refined exports by half',d:'Smelter outages or a policy change in India\'s main cathode supplier.',cut:{refined:{Japan:50}},world:0,fx:0,prem:12},
 {id:'congo',n:'Copperbelt disruption (DRC + Zambia)',d:'Power shortages or export curbs in Africa\'s copper belt.',cut:{anode_blister:{Zambia:40},refined:{'DR Congo':40,Congo:40}},world:830,fx:0,prem:10},
 {id:'inr',n:'Rupee falls 5%',d:'Every imported tonne costs 5% more in rupees.',cut:{},world:0,fx:5,prem:0},
 {id:'lme',n:'World copper price +20%',d:'A global rally, like early 2026.',cut:{},world:0,fx:0,prem:0,gp:20},
 {id:'none',n:'Custom',d:'Build your own with the sliders.',cut:{},world:0,fx:0,prem:10}];
function runShock(s,o){const sens=o.sens,pt=o.pt;const gp=(s.gp??0)+ (s.world? sens*s.world/WUSE*100:0)+(o.xgp||0),fx=s.fx+(o.xfx||0),prem=s.prem;
 const st=STG.map(k=>{const sup=D.sup[k]||[],cut=s.cut[k]||{};const L=sup.reduce((a,c)=>a+c.s*(cut[c.c]||0)/100,0);const meta=D.stages.find(x=>x.k==k);const c=(1+gp/100)*(1+fx/100)*(1+L/100*prem/100)-1;return {k,n:STN[k],L,c:c*100,usd:meta.usd,bill:meta.usd*F0*c/10,hit:Object.keys(cut).length>0}});
 const bill=st.reduce((a,x)=>a+x.bill,0),base=st.reduce((a,x)=>a+x.usd*F0/10,0);
 const cos=Object.entries(D.co).map(([k,c])=>{const w=COIN[c.stage]||{};let fac;if(c.stage=='mining')fac=(1+gp/100)*(1+fx/100)-1;else{fac=Object.entries(w).reduce((a,[sk,wt])=>a+wt*st.find(x=>x.k==sk).c/100,0)}
  const m0=c.q.at(-1)[2],m1=scen(k,fac,pt),rev=c.q.at(-1)[1];return {k,n:c.name,stage:c.stage,m0,m1,dm:m1-m0,de:rev*(m1-m0)/100,fac:fac*100}}).sort((a,b)=>a.dm-b.dm);
 return {gp,fx,st,bill,base,cos}}
MOD.shock={init(el){this.s=SHOCKS[0];this.o={sens:4,pt:.7,xgp:0,xfx:0};
 el.innerHTML=head('India focus · shock simulator','One event,','traced through the chain','Pick a shock. See which supply stages it hits, how much India\'s copper import bill changes, and which Indian companies\' margins rise or fall.')+`
 <div class="card"><div class="ct"><h3>1 · Choose a shock</h3><div class="r">${lab('mod')}</div></div><div id="shP" class="shp">${SHOCKS.map(s=>`<div class="shc" data-id="${s.id}"><b>${s.n}</b><small>${s.d}</small></div>`).join('')}</div>
  <div class="g" style="grid-template-columns:repeat(4,1fr);margin-top:14px">${[['xgp','Extra world price move',-20,30,0,'%'],['xfx','Extra rupee move (+ = weaker)',-5,10,0,'%'],['sens','Price sensitivity (assumption)',1,10,4,'×'],['pt','Cost passed to customers',0,100,70,'%']].map(x=>`<div><div style="display:flex;justify-content:space-between;font-size:12.5px"><span>${x[1]}</span><b class="num" id="shv_${x[0]}"></b></div><input type="range" id="sh_${x[0]}" min="${x[2]}" max="${x[3]}" value="${x[4]}"></div>`).join('')}</div></div>
 <div class="card" style="margin-top:12px"><div class="ct"><h3>2 · How it travels</h3><div class="r"><span class="mu" style="font-size:11.5px">Event → supply stages → India's import bill → company margins</span></div></div><div id="shFlow"></div></div>
 <div class="g" style="grid-template-columns:1fr 1.2fr;margin-top:12px">
  <div class="card"><div class="ct"><h3>3 · Supply stages hit</h3></div><div id="shSt"></div></div>
  <div class="card"><div class="ct"><h3>4 · Company impact · latest quarter</h3><div class="r"><span class="btn" data-go="expo">Exposure scores →</span></div></div><div id="shCo"></div></div></div>
 <div class="card" style="margin-top:12px"><div class="ct"><h3>What this means</h3></div><div id="shTxt" style="font-size:14px;line-height:1.7"></div>
  <div class="note">How it works: each stage's cost moves with (1) the world copper price, (2) the rupee, and (3) a replacement premium on the share of supply India loses (buying from other countries at short notice costs more; default 10–15%). World supply losses move the price by the sensitivity setting, as in the forecasting simulator. Company margins use each company's latest-quarter EBITDA margin and copper share of costs (CopperChain margin model). Supplier shares: India FY26 imports (UN Comtrade). This is a scenario model for exploring "what if", not a forecast.</div></div>`;
 $$('#shP .shc').forEach(c=>c.onclick=()=>{this.s=SHOCKS.find(x=>x.id==c.dataset.id);this.run()});
 ['xgp','xfx','sens','pt'].forEach(k=>$('#sh_'+k).oninput=()=>this.run());this.run()},
 show(a){if(a&&a.id){this.s=SHOCKS.find(x=>x.id==a.id)||this.s;this.run()}},
 run(){$$('#shP .shc').forEach(c=>c.classList.toggle('on',c.dataset.id==this.s.id));const g=k=>+$('#sh_'+k).value;this.o={xgp:g('xgp'),xfx:g('xfx'),sens:g('sens'),pt:g('pt')/100};
  [['xgp','%'],['xfx','%'],['sens','×'],['pt','%']].forEach(([k,u])=>{const v=g(k);$('#shv_'+k).textContent=(u=='%'&&k!='pt'&&v>0?'+':'')+v+u});
  const R=runShock(this.s,this.o);this.R=R;const col=v=>v>8?'var(--red)':v>3?'var(--amb)':v>0.05?'#d9b36a':v<-0.05?'var(--grn)':'var(--dim)';
  // flow svg
  const W=1180,H=330,sx=[20,300,640,900];const sy=i=>24+i*60;const box=(x,y,w,h,t,s,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="rgba(255,255,255,.03)" stroke="${c}" stroke-width="1.3"/><text x="${x+12}" y="${y+21}" fill="#f5f5f7" font-size="12.5" font-weight="600" font-family="Inter">${t}</text><text x="${x+12}" y="${y+38}" fill="${c}" font-size="11.5" font-family="JetBrains Mono">${s}</text>`;
  const link=(x1,y1,x2,y2,c,w)=>`<path d="M${x1} ${y1} C${(x1+x2)/2} ${y1}, ${(x1+x2)/2} ${y2}, ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="${w}" opacity=".55"/>`;
  const top=[...R.cos.slice(0,3),...R.cos.slice(-2)];let svg='';
  R.st.forEach((s,i)=>{svg+=link(sx[0]+230,165,sx[1],sy(i)+24,col(s.c),Math.max(1,Math.min(10,Math.abs(s.c)/1.5)))});
  R.st.forEach((s,i)=>{svg+=link(sx[1]+250,sy(i)+24,sx[2],165,col(s.c),Math.max(1,Math.min(10,Math.abs(s.c)/1.5)))});
  top.forEach((c,i)=>{svg+=link(sx[2]+200,165,sx[3],sy(i)+24,c.dm<0?'var(--red)':'var(--grn)',Math.max(1,Math.min(8,Math.abs(c.dm)*1.2)))});
  svg+=box(sx[0],130,230,70,this.s.n.length>28?this.s.n.slice(0,27)+'…':this.s.n,`price ${R.gp>=0?'+':''}${f(R.gp,1)}% · ₹ ${R.fx>=0?'+':''}${f(R.fx,1)}%`,'var(--cu)');
  R.st.forEach((s,i)=>svg+=box(sx[1],sy(i),250,48,s.n,`${s.L>0.05?'loses '+f(s.L,1)+'% of supply · ':''}cost ${s.c>=0?'+':''}${f(s.c,1)}%`,col(s.c)));
  svg+=box(sx[2],130,200,70,"India's import bill",`${R.bill>=0?'+':'−'}₹${fi(Math.abs(R.bill),0)} cr/yr`,col(R.bill/R.base*100));
  top.forEach((c,i)=>svg+=box(sx[3],sy(i),260,48,c.n.replace(' India','').replace(' Industries',''),`margin ${f(c.m0,1)}% → ${f(c.m1,1)}% (${c.dm>=0?'+':''}${f(c.dm,1)}pp)`,c.dm<0?'var(--red)':'var(--grn)'));
  $('#shFlow').innerHTML=`<svg viewBox="0 0 ${W} ${H}" style="width:100%">${svg}</svg>`;
  $('#shSt').innerHTML=tbl(['Stage','Supply lost','Cost change','Bill change, ₹ cr/yr'],R.st.map(s=>`<tr><td><b>${s.n}</b></td><td class="num">${s.L>0.05?f(s.L,1)+'%':'—'}</td><td class="num" style="color:${col(s.c)}">${s.c>=0?'+':''}${f(s.c,1)}%</td><td class="num">${s.bill>=0?'+':'−'}${fi(Math.abs(s.bill),0)}</td></tr>`).concat([`<tr><td><b>Total</b></td><td></td><td class="num">${R.bill>=0?'+':''}${f(R.bill/R.base*100,1)}%</td><td class="num"><b>${R.bill>=0?'+':'−'}₹${fi(Math.abs(R.bill),0)}</b></td></tr>`]))+`<div class="note">Base: FY26 import bill ₹${fi(R.base,0)} cr ($${f(R.base*10/F0/1000,1)}bn) at ₹${F0}/$.</div>`;
  const mx=Math.max(1,...R.cos.map(c=>Math.abs(c.dm)));
  $('#shCo').innerHTML=R.cos.map(c=>`<div style="display:grid;grid-template-columns:150px 1fr 70px 90px;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line);font-size:12.5px"><span>${c.n.replace(' India','').replace(' Industries','').replace(' Enterprises','')}</span><div style="position:relative;height:12px;background:rgba(255,255,255,.04);border-radius:4px"><div style="position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:var(--line2)"></div><div style="position:absolute;top:0;bottom:0;${c.dm<0?`right:50%;width:${-c.dm/mx*50}%;background:var(--red)`:`left:50%;width:${c.dm/mx*50}%;background:var(--grn)`};border-radius:3px"></div></div><span class="num ${c.dm<0?'neg':'pos'}">${c.dm>=0?'+':''}${f(c.dm,1)}pp</span><span class="num mu">${c.de>=0?'+':'−'}₹${fi(Math.abs(c.de),0)} cr</span></div>`).join('')+`<div class="note">pp = percentage points of EBITDA margin. ₹ cr = change in quarterly EBITDA at latest-quarter revenue.</div>`;
  const w=R.cos[0],b=R.cos.at(-1),hs=R.st.filter(s=>s.L>0.05).sort((a,b)=>b.L-a.L);
  $('#shTxt').innerHTML=`<b>${this.s.n}.</b> ${hs.length?`India loses ${hs.map(s=>`${f(s.L,0)}% of its ${s.n.toLowerCase()} supply`).join(' and ')}, which it must replace from other countries at a premium. `:''}${R.gp?`World copper moves ${R.gp>0?'up':'down'} about ${f(Math.abs(R.gp),1)}%. `:''}${R.fx?`The rupee effect adds ${f(R.fx,1)}%. `:''}India's yearly copper import bill changes by about <b>${R.bill>=0?'+':'−'}₹${fi(Math.abs(R.bill),0)} crore</b> (${R.bill>=0?'+':''}${f(R.bill/R.base*100,1)}%). The hardest hit is <b>${w.n}</b> (${f(w.dm,1)}pp margin)${b.dm>0.05?`; <b>${b.n}</b> gains (${b.dm>=0?'+':''}${f(b.dm,1)}pp) because it sells copper rather than buying it`:''}.`}};
