const D=window.CC,W=window.WB,SQ=window.SQ,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],tip=$('#tip');
const f=(v,d=0)=>v==null||isNaN(v)?'—':v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const fi=(v,d=0)=>v==null?'—':v.toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d});
const pct=(a,b)=>a!=null&&b?(a/b-1)*100:null;
const STC={ore_concentrate:'#e88a4f',semi_fabricated:'#6aa8ff',scrap:'#9b8cff',refined:'#ff5b4f',anode_blister:'#ffb547'};
const STS={ore_concentrate:'Ore',semi_fabricated:'Rod',scrap:'Scrap',refined:'Refined',anode_blister:'Anode'};
const P=D.P.filter(p=>p.inr);const NW=W.M.length;const U0=14508,F0=95.52,I0=13.86;
const NM=k=>D.co[k].name.replace(' India','').replace(' Industries','').replace(' Enterprises','');
const RC=s=>s=='red'?'var(--red)':s=='amb'?'var(--amb)':'var(--grn)';
const ICON={home:'M3 12l9-8 9 8v8a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',desk:'M3 17l6-6 4 4 8-8 M15 7h6v6',stock:'M3 21h18 M5 21V9l7-5 7 5v12 M9 21v-6h6v6',globe:'M12 2a10 10 0 100 20 10 10 0 000-20z M2 12h20 M12 2c3 3 3 17 0 20 M12 2c-3 3-3 17 0 20',india:'M12 2l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z',risk:'M12 3l9 16H3z M12 10v4 M12 17v.5',co:'M4 21V7l8-4 8 4v14 M9 21v-5h6v5',plan:'M4 20V10 M10 20V4 M16 20v-7 M22 20H2',ev:'M8 2v4 M16 2v4 M3 9h18 M4 5h16v16H4z',metals:'M12 2l9 5v10l-9 5-9-5V7z',data:'M12 3c5 0 8 1.5 8 3s-3 3-8 3-8-1.5-8-3 3-3 8-3z M4 6v12c0 1.5 3 3 8 3s8-1.5 8-3V6 M4 12c0 1.5 3 3 8 3s8-1.5 8-3'};
const SECS=[['COPPER',[['overview','Overview','home'],['desk','Trading desk','desk'],['stocks','Global stocks','stock'],['supply','Supply & trade','globe']]],
 ['INDIA',[['india','India desk','india'],['risk','Risk monitor','risk',5],['companies','Companies','co'],['planner','Scenario planner','plan']]],
 ['MORE',[['events','Events','ev'],['metals','Other metals','metals'],['data','Data & SQL','data']]]];
const MOD={};let cur=null;
function svg(p,s=17){return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${p}"/></svg>`}
function go(id,arg){if(!MOD[id])return;cur=id;$$('.ni').forEach(n=>n.classList.toggle('on',n.dataset.id==id));$$('.sec').forEach(s=>s.classList.toggle('on',s.id=='S_'+id));
 const lab=SECS.flatMap(g=>g[1]).find(x=>x[0]==id);$('#crumb').textContent=lab?lab[1]:id;$('#main').scrollTop=0;
 if(!MOD[id].ready){MOD[id].init($('#S_'+id));MOD[id].ready=true}MOD[id].show&&MOD[id].show(arg);try{history.replaceState(null,'','#'+id)}catch(e){}}
function boot(){
 $('#side').innerHTML=`<div class="brand" data-go="overview"><i>Cu</i><div>CopperChain<small>COPPER INTELLIGENCE · INDIA FIRST</small></div></div>`+SECS.map(([g,items])=>`<div class="ng">${g}</div>`+items.map(([id,n,ic,b])=>`<div class="ni" data-id="${id}">${svg(ICON[ic])}${n}${b?`<span class="bd" style="background:rgba(255,91,79,.14);color:var(--red)">${b}</span>`:''}</div>`).join('')).join('')+
  `<div class="sfoot">Sources: World Bank · UN Comtrade · RBI · company filings.<br>Copper: LME-grade cathode, US$/t.<br>Preview build · Dec 2026</div>`;
 $('#main').innerHTML=SECS.flatMap(g=>g[1]).map(([id])=>`<section class="sec" id="S_${id}"></section>`).join('');
 $$('.ni').forEach(n=>n.onclick=()=>go(n.dataset.id));document.addEventListener('click',e=>{const t=e.target.closest('[data-go]');if(t){go(t.dataset.go,t.dataset.arg?JSON.parse(t.dataset.arg):undefined)}});
 // tape
 const cu=W.S.CU,t1=[`CU $${f(cu.at(-1))}/t <span class="${cu.at(-1)<cu.at(-2)?'neg':'pos'}">${cu.at(-1)<cu.at(-2)?'▼':'▲'}${f(Math.abs(pct(cu.at(-1),cu.at(-2))),2)}% m/m</span>`,`CU ₹${P.at(-1).inr.toFixed(2)}L/t <span class="neg">▲46.0% y/y</span>`,`USD/INR ${P.at(-1).fx.toFixed(2)} <span class="neg">▲8.1%</span>`,`INDIA IMPORT BILL FY26 $18.4BN <span class="neg">▲30%</span>`,`AL $${f(W.S.AL.at(-1))}`,`CU/AL ${(cu.at(-1)/W.S.AL.at(-1)).toFixed(2)}x`,...D.risks.filter(r=>r.s=='red').map(r=>`<span class="neg">■</span> ${r.n.toUpperCase()} ${r.v}`),`COMEX STOCKS · SHFE STOCKS · LME STOCKS <span class="mu">awaiting feed</span>`].join('&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;');
 $('#tape').innerHTML=t1+'&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;'+t1+'&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;';
 palInit();const h=(location.hash||'#overview').slice(1);go(MOD[h]?h:'overview')}
function wait(h,title,desc,src,cad){return `<div class="wait" style="height:${h}px"><b>${title}</b><span>${desc}</span><i>${src} · ${cad}</i></div>`}
// generic canvas line chart
function lineChart(cv,opt){const box=cv.parentElement,w=box.clientWidth,h=opt.h||box.clientHeight||260,dp=devicePixelRatio;cv.width=w*dp;cv.height=h*dp;cv.style.width=w+'px';cv.style.height=h+'px';const x=cv.getContext('2d');x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,w,h);
 const L=opt.L??8,R=opt.R??58,T=opt.T??14,B=opt.B??24,lab=opt.labels,n=lab.length;let all=opt.series.flatMap(s=>s.v.filter(v=>v!=null));let mn=opt.min??Math.min(...all),mx=opt.max??Math.max(...all);if(opt.log){mn=Math.log(mn);mx=Math.log(mx)}const pd=(mx-mn)*.07||1;mn-=pd;mx+=pd;
 const X=i=>L+i/(n-1)*(w-L-R),Y=v=>{const q=opt.log?Math.log(v):v;return T+(1-(q-mn)/(mx-mn))*(h-T-B)};
 x.font='10.5px JetBrains Mono';for(let k=0;k<=4;k++){const q=mn+(mx-mn)*k/4,y=T+(1-k/4)*(h-T-B);x.strokeStyle='rgba(255,255,255,.05)';x.beginPath();x.moveTo(L,y);x.lineTo(w-R,y);x.stroke();x.fillStyle='#6e6e73';x.fillText((opt.fy||(v=>f(v)))(opt.log?Math.exp(q):q),w-R+6,y+4)}
 const every=opt.every||Math.ceil(n/7);lab.forEach((m,i)=>{if(opt.tick?opt.tick(m,i):i%every==0){x.fillStyle='#6e6e73';x.fillText(opt.fx?opt.fx(m):m,X(i)-12,h-6)}});
 (opt.events||[]).forEach(([m,t,c])=>{const i=lab.indexOf(m);if(i<0)return;x.strokeStyle=c||'rgba(255,178,122,.4)';x.setLineDash([3,3]);x.beginPath();x.moveTo(X(i),T);x.lineTo(X(i),h-B);x.stroke();x.setLineDash([]);x.fillStyle=c||'#ffb27a';x.fillText(t,X(i)+4,T+10)});
 opt.series.forEach((s,si)=>{x.beginPath();let st=false;s.v.forEach((v,i)=>{if(v==null)return;st?x.lineTo(X(i),Y(v)):(x.moveTo(X(i),Y(v)),st=true)});if(s.fill){const g=x.createLinearGradient(0,T,0,h-B);g.addColorStop(0,s.fill);g.addColorStop(1,'rgba(0,0,0,0)');const li=s.v.length-1;x.lineTo(X(li),h-B);x.lineTo(X(0),h-B);x.fillStyle=g;x.fill();x.beginPath();st=false;s.v.forEach((v,i)=>{if(v==null)return;st?x.lineTo(X(i),Y(v)):(x.moveTo(X(i),Y(v)),st=true)})}x.strokeStyle=s.c;x.lineWidth=s.w||1.8;x.stroke();x.lineWidth=1;
  if(si==0&&opt.tag!==false){const lv=s.v.at(-1);if(lv!=null){x.fillStyle=s.c;x.fillRect(w-R+2,Y(lv)-8,R-4,16);x.fillStyle='#000';x.font='600 10.5px JetBrains Mono';x.fillText((opt.fy||(v=>f(v)))(lv),w-R+5,Y(lv)+4);x.font='10.5px JetBrains Mono'}}});
 const hv=cv._hv;if(hv!=null&&hv>=0&&hv<n){x.strokeStyle='rgba(255,255,255,.3)';x.beginPath();x.moveTo(X(hv),T);x.lineTo(X(hv),h-B);x.stroke();opt.series.forEach(s=>{const v=s.v[hv];if(v==null)return;x.fillStyle=s.c;x.beginPath();x.arc(X(hv),Y(v),3.5,0,7);x.fill()})}
 cv._X={L,R,n,w};if(!cv._bound){cv._bound=1;cv.addEventListener('mousemove',e=>{const r=cv.getBoundingClientRect(),g=cv._X;const i=Math.round((e.clientX-r.left-g.L)/(g.w-g.L-g.R)*(g.n-1));cv._hv=i>=0&&i<g.n?i:null;cv._draw();if(cv._hv!=null&&cv._opt.hover){tip.innerHTML=cv._opt.hover(cv._hv);tip.style.left=Math.min(innerWidth-220,e.clientX+14)+'px';tip.style.top=e.clientY+12+'px';tip.style.opacity=1}});cv.addEventListener('mouseleave',()=>{cv._hv=null;cv._draw();tip.style.opacity=0})}
 cv._opt=opt;cv._draw=()=>lineChart(cv,cv._opt)}
function spark(vals,c,w=90,h=30){const v=vals.filter(x=>x!=null),mn=Math.min(...v),mx=Math.max(...v);const pts=vals.map((q,i)=>[i/(vals.length-1)*w,h-3-(q-mn)/(mx-mn||1)*(h-6)]);const d='M'+pts.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' L');return `<svg width="${w}" height="${h}"><path d="${d} L${w},${h} L0,${h}Z" fill="${c}" opacity=".12"/><path d="${d}" fill="none" stroke="${c}" stroke-width="1.6"/></svg>`}
function scen(k,fac,pt){const c=D.co[k],m0=c.q.at(-1)[2];if(k=='HINDCOPPER'){const e=m0+90*fac;return e/(100+90*fac)*100}const p=k=='HINDALCO'?.95:pt;const ex=100*c.cs*fac;return (m0-(1-p)*ex)/(100+p*ex)*100}
addEventListener('resize',()=>{if(cur&&MOD[cur].resize)MOD[cur].resize()});
// palette
let PI=[],ps=0,pf=[];
function palInit(){PI=[...SECS.flatMap(g=>g[1]).map(([id,n])=>({g:'Sections',t:n,k:'open',f:()=>go(id)})),
 ...[...new Set(Object.values(D.sup).flat().map(c=>c.c))].sort().map(c=>({g:'Countries',t:c,k:'fly to',f:()=>go('supply',{country:c})})),
 ...D.stages.map(s=>({g:'Stages',t:s.n,k:'HS '+s.hs,f:()=>go('supply',{stage:s.k})})),
 ...Object.keys(D.co).map(k=>({g:'Companies',t:NM(k),k:'profile',f:()=>go('companies',{co:k})})),
 ...['AL','ZN','NI','PB','SN','AU','AG'].map(k=>({g:'Metals',t:k+' GP',k:'chart',f:()=>go('metals',{m:k})})),
 {g:'Commands',t:'CU GP',k:'copper chart',f:()=>go('desk')},{g:'Commands',t:'CU +20%',k:'scenario',f:()=>go('planner',{u:20})},{g:'Commands',t:'Worst case',k:'scenario',f:()=>go('planner',{u:40,f:105,p:40})}];
 $('#openPal').onclick=openPal;$('#pal').onclick=e=>{if(e.target.id=='pal')closePal()};
 addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'){e.preventDefault();openPal()}if(e.key=='Escape')closePal()});
 $('#pin').addEventListener('input',()=>{ps=0;drawPal()});$('#pin').addEventListener('keydown',e=>{if(e.key=='ArrowDown'){ps=Math.min(pf.length-1,ps+1);drawPal();e.preventDefault()}if(e.key=='ArrowUp'){ps=Math.max(0,ps-1);drawPal();e.preventDefault()}if(e.key=='Enter'&&pf[ps]){const fn=pf[ps].f;closePal();fn()}})}
function drawPal(){const q=$('#pin').value.toLowerCase();pf=PI.filter(i=>i.t.toLowerCase().includes(q)||i.g.toLowerCase().includes(q));let g='';$('#plist').innerHTML=pf.map((it,i)=>{const hh=it.g!=g?`<div class="grp2">${it.g.toUpperCase()}</div>`:'';g=it.g;return hh+`<div class="pi ${i==ps?'sel':''}" data-i="${i}">${it.t}<span class="k mo">${it.k}</span></div>`}).join('')||'<div class="pi">No match</div>';$$('.pi[data-i]').forEach(el=>{el.onmouseenter=()=>{ps=+el.dataset.i;drawPal()};el.onclick=()=>{const fn=pf[+el.dataset.i].f;closePal();fn()}})}
function openPal(){$('#pal').classList.add('on');$('#pin').value='';ps=0;drawPal();setTimeout(()=>$('#pin').focus(),10)}
function closePal(){$('#pal').classList.remove('on')}

// price N days before the latest LME day (falls back to the earliest row)
function LMEAGO(days){const t=new Date(LME[LME.length-1][0]);t.setDate(t.getDate()-days);const s=t.toISOString().slice(0,10);let r=LME[0];for(const x of LME){if(x[0]<=s)r=x}return r}
