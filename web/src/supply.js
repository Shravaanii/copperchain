const fmt=fi;
const SUPPLY_HTML=`<div class="sh"><div><div class="eym">Copper · supply & trade</div><h1>Supply <em class="cug">&amp; trade</em></h1><p>India's copper import routes on a live globe. Drag to rotate, click a country, filter by stage, or press Ctrl K and type a country. World trade flows switch on with the global trade download.</p></div><div class="r"><span class="btn on">India imports</span><span class="btn" style="opacity:.45" title="Unlocks with the world trade download">World flows · soon</span></div></div>
<div id="supplyWrap"><aside class="card" id="aleft" style="overflow:auto;display:flex;flex-direction:column;gap:10px"></aside>
<div class="gcard"><canvas id="sgl"></canvas><div class="stg" id="astages"></div><div class="mo" style="position:absolute;left:14px;bottom:12px;font-size:10.5px;color:var(--dim);line-height:1.6;pointer-events:none">DRAG TO ROTATE · SCROLL TO ZOOM<br>CLICK A NODE · ESC TO RESET</div><div class="mo" id="ahud" style="position:absolute;right:14px;bottom:12px;font-size:10.5px;color:var(--dim);text-align:right;line-height:1.6;pointer-events:none"></div></div>
<aside class="card" id="aright" style="overflow:auto"></aside></div>
<div class="card" style="margin-top:12px"><div style="display:flex;align-items:center;gap:12px;margin-bottom:6px"><div class="btn" id="aplay">▶ Play</div><div class="h">Copper in rupees · ₹ lakh per tonne · drag or hover</div><div id="atlv" class="mo" style="margin-left:auto;font-size:12px;color:var(--mut)"></div></div><div style="height:80px"><canvas id="tlc" style="width:100%;height:80px"></canvas></div></div>
<div class="g" style="grid-template-columns:1fr 1fr 1fr;margin-top:12px">
<div class="card"><div class="ct"><h3>World copper flows</h3></div>${wait(190,'AWAITING WORLD TRADE DOWNLOAD','Every country’s copper imports by partner: Chile → China, Peru → Japan, DR Congo → China and more.','UN Comtrade · all reporters','annual 2019–2025')}</div>
<div class="card"><div class="ct"><h3>Top importers &amp; exporters</h3></div>${wait(190,'AWAITING WORLD TRADE DOWNLOAD','Ranking of the biggest buyers and sellers of each copper stage, with India’s rank highlighted.','UN Comtrade','annual')}</div>
<div class="card"><div class="ct"><h3>India’s rank in the world</h3></div>${wait(190,'AWAITING WORLD TRADE DOWNLOAD','Where India stands as a buyer of ore, refined copper and scrap, and how fast its share is growing.','UN Comtrade','annual')}</div></div>`;
MOD.supply={init(el){el.innerHTML=SUPPLY_HTML;
const A=this,last=P.at(-1);
// left
const kpis=[['Copper in rupees',last.inr,2,'₹','L','▲ 46.0% y/y',P.slice(-18).map(p=>p.inr),'#e88a4f'],['Rupee per US$',last.fx,2,'₹','','▲ 8.1% weaker',P.slice(-18).map(p=>p.fx),'#6aa8ff'],['Import bill FY26',18.4,1,'$','bn','▲ 30% on FY25',[11.2,12.6,14.1,18.4],'#9b8cff'],['Japan share, refined',76.9,1,'','%','HHI 6,063 · limit 2,500',[58,63,70,76.9],'#ff5b4f']];
const red=D.risks.filter(r=>r.s=='red');
$('#aleft').innerHTML='<div class="h">Executive pulse</div>'+kpis.map((k,i)=>`<div class="card kpi fade" style="animation-delay:${i*60}ms"><div><div class="l">${k[0]}</div><div class="v"><span class="mo" style="font-size:15px;color:var(--mut)">${k[3]}</span><span data-n="${k[1]}" data-d="${k[2]}">0</span><span style="font-size:15px;color:var(--mut)">${k[4]}</span></div><div class="c up">${k[5]}</div></div>${spark(k[6],k[7])}</div>`).join('')+
`<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><div class="h">Risk register · 15</div></div><div class="rbar">${D.risks.map(r=>`<i style="flex:1;background:var(--${r.s=='amb'?'amb':r.s=='red'?'red':'grn'})"></i>`).join('')}</div>
<div style="display:flex;gap:14px;font-size:12px;color:var(--mut);margin-bottom:6px"><span><b style="color:var(--red)">5</b> red</span><span><b style="color:var(--amb)">2</b> amber</span><span><b style="color:var(--grn)">8</b> green</span></div>
${red.map(r=>`<div class="rrow" data-risk="${r.n}"><span class="dot" style="background:var(--red);box-shadow:0 0 8px var(--red)"></span>${r.n.split(':')[0]}<span class="val mo up">${r.v}</span></div>`).join('')}</div>`;
$$('#aleft [data-n]').forEach(el=>{const t=+el.dataset.n,d=+el.dataset.d,s=performance.now();const f=n=>{const k=Math.min(1,(n-s)/1100),e=1-Math.pow(1-k,3);el.textContent=fmt(t*e,d);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)});
$$('#aleft .rrow').forEach(el=>el.onclick=()=>{const n=el.dataset.risk;if(n.startsWith('Refined'))setStage('refined');else if(n.startsWith('Anode'))setStage('anode_blister');else if(n.startsWith('UAE'))select('UAE');else go('risk')});
// stages
let active=new Set(D.stages.map(s=>s.k));
function renderStages(){$('#astages').innerHTML=`<div class="st ${active.size==5?'on':''}" data-k="all">All stages</div>`+D.stages.map(s=>`<div class="st ${active.has(s.k)&&active.size<5?'on':''}" data-k="${s.k}"><i style="background:${STC[s.k]}"></i>${s.n.split(' ')[0].replace(',','')}</div>`).join('');
 $$('#astages .st').forEach(el=>el.onclick=()=>{const k=el.dataset.k;if(k=='all')reset();else setStage(k)})}
function setStage(k){active=new Set([k]);renderStages();buildArcs();showStage(k);target=null}
function reset(){active=new Set(D.stages.map(s=>s.k));renderStages();buildArcs();showIndia();target=null}
A.setStage=setStage;
function hhiG(h){const f=Math.min(1,h/7000),a=Math.PI*(1-f),x=60+50*Math.cos(a),y=60-50*Math.sin(a),c=h>2500?'#ff5b4f':h>1500?'#ffb547':'#4cd49a';return `<svg width="120" height="70"><path d="M10,60 A50,50 0 0 1 110,60" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="8" stroke-linecap="round"/><path d="M10,60 A50,50 0 0 1 ${x.toFixed(1)},${y.toFixed(1)}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/><text x="60" y="56" text-anchor="middle" fill="#f5f5f7" font-size="17" font-weight="700" font-family="Inter">${fmt(h)}</text><text x="60" y="68" text-anchor="middle" fill="#6e6e73" font-size="8.5" font-family="JetBrains Mono">HHI</text></svg>`}
function showIndia(){const tot=18373;$('#aright').innerHTML=`<div class="fade"><div class="h">Selection</div><div style="margin:10px 0 2px;font-size:22px;font-weight:700;letter-spacing:-.02em">India · all copper imports</div><div style="font-size:12.5px;color:var(--mut)">FY 2025-26 · 5 stages</div>
 <div class="card" style="margin-top:14px"><div class="big2 cug">$18.4<span style="font-size:16px">bn</span></div><div class="up" style="font-size:12px;margin-top:6px">▲ 30% on FY25</div></div>
 <div class="h" style="margin:18px 0 6px">By stage · click to focus</div>${D.stages.map(s=>`<div class="srw" data-stage="${s.k}"><span class="nm"><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${STC[s.k]};margin-right:8px"></i>${s.n}</span><span class="mo" style="font-size:12px">$${fmt(s.usd/1000,2)}bn</span><div class="bar2" style="grid-column:1/3"><i style="width:${s.usd/5941*100}%;background:${STC[s.k]}"></i></div><span style="font-size:11px;color:var(--dim)">HS ${s.hs} · ${fmt(s.kt,0)} kt</span><span class="mo" style="font-size:11px;color:${s.hhi>2500?'var(--red)':s.hhi>1500?'var(--amb)':'var(--grn)'}">HHI ${fmt(s.hhi)}</span></div>`).join('')}
 <div class="card" style="margin-top:16px;border-color:rgba(255,91,79,.35);background:rgba(255,91,79,.06)"><div style="display:flex;gap:10px;align-items:center"><span class="dot" style="background:var(--red);box-shadow:0 0 10px var(--red)"></span><b style="font-size:13px">Strait of Hormuz closed · 28 Feb 2026</b></div><div style="font-size:12.5px;color:var(--mut);margin-top:6px;line-height:1.5">UAE rod imports fell 97%. The red pulse on the globe marks the chokepoint.</div></div></div>`;bind()}
function showStage(k){const s=D.stages.find(x=>x.k==k);$('#aright').innerHTML=`<div class="fade"><div class="h">Stage · HS ${s.hs}</div><div style="margin:10px 0 2px;font-size:22px;font-weight:700">${s.n}</div><div style="font-size:12.5px;color:var(--mut)">${s.ch}</div>
 <div class="card" style="margin-top:14px;display:flex;align-items:center;justify-content:space-between"><div><div class="big2">$${fmt(s.usd/1000,2)}<span style="font-size:15px;color:var(--mut)">bn</span></div><div style="font-size:12px;color:var(--mut);margin-top:6px">${fmt(s.kt,1)} kt in FY26</div></div>${hhiG(s.hhi)}</div>
 <div class="h" style="margin:18px 0 6px">Top suppliers · click to fly</div>${D.sup[k].map(c=>`<div class="srw" data-country="${c.c}"><span class="nm">${c.c}</span><span class="mo" style="font-size:12px">${c.s.toFixed(1)}%</span><div class="bar2" style="grid-column:1/3"><i style="width:${c.s}%;background:${STC[k]}"></i></div><span style="font-size:11px;color:var(--dim)">$${fmt(c.v)}m</span></div>`).join('')}</div>`;bind()}
function showCountry(name){const rows=[];for(const s of D.stages){const c=D.sup[s.k].find(x=>x.c==name);if(c)rows.push([s,c])}const tot=rows.reduce((a,[s,c])=>a+c.v,0),risk=['Japan','Zambia','UAE'].includes(name);
 $('#aright').innerHTML=`<div class="fade"><div class="h">Supplier country</div><div style="margin:10px 0 6px;font-size:24px;font-weight:700">${name}</div>${risk?`<span class="tag" style="background:rgba(255,91,79,.12);color:var(--red)"><span class="dot" style="background:var(--red)"></span>${name=='UAE'?'Route cut at Hormuz':'Concentration risk'}</span>`:`<span class="tag" style="background:rgba(76,212,154,.1);color:var(--grn)"><span class="dot" style="background:var(--grn)"></span>Diversified</span>`}
 <div class="card" style="margin-top:14px"><div class="big2">$${fmt(tot)}<span style="font-size:15px;color:var(--mut)">m</span></div><div style="font-size:12px;color:var(--mut);margin-top:6px">to India in FY26, across ${rows.length} stage${rows.length>1?'s':''}</div></div>
 <div class="h" style="margin:18px 0 6px">Share of each stage</div>${rows.map(([s,c])=>`<div class="srw" data-stage="${s.k}"><span class="nm">${s.n}</span><span class="mo" style="font-size:12px">${c.s.toFixed(1)}%</span><div class="bar2" style="grid-column:1/3"><i style="width:${c.s}%;background:${STC[s.k]}"></i></div><span style="font-size:11px;color:var(--dim)">$${fmt(c.v)}m of $${fmt(s.usd)}m</span></div>`).join('')}
 <div style="margin-top:16px;font-size:12px;color:var(--dim)">Press Esc to go back to India.</div></div>`;bind()}
function bind(){$$('#aright [data-stage]').forEach(el=>el.onclick=()=>setStage(el.dataset.stage));$$('#aright [data-country]').forEach(el=>el.onclick=()=>select(el.dataset.country))}
// globe
const cv=$('#sgl'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(2,devicePixelRatio));
const scn=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.1,100);cam.position.set(0,0,6.4);const world=new THREE.Group();scn.add(world);
function ll(lat,lon,r=1){const p=(90-lat)*Math.PI/180,t=(lon+180)*Math.PI/180;return new THREE.Vector3(-r*Math.sin(p)*Math.cos(t),r*Math.cos(p),r*Math.sin(p)*Math.sin(t))}
world.add(new THREE.Mesh(new THREE.SphereGeometry(.995,64,64),new THREE.MeshBasicMaterial({color:0x0b0a0a})));
scn.add(new THREE.Mesh(new THREE.SphereGeometry(1.16,64,64),new THREE.ShaderMaterial({transparent:true,side:THREE.BackSide,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(0xe88a4f)}},vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying vec3 n;void main(){float d=clamp(-dot(n,vec3(0,0,1.)),0.,1.);float i=pow(d,3.0)*1.4;gl_FragColor=vec4(c*i,i);}'})));
world.add(new THREE.Mesh(new THREE.SphereGeometry(1.0,64,64),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 n;void main(){float i=pow(1.-abs(dot(n,vec3(0,0,1.))),2.5);gl_FragColor=vec4(.9,.55,.32,i*.35);}'})));
{const g=new THREE.BufferGeometry(),pos=[],col=[];for(const [lo,la] of D.land){const v=ll(la,lo,1.002);pos.push(v.x,v.y,v.z);const k=.6+.4*Math.random();col.push(.55*k+.12,.5*k+.1,.48*k+.1)}g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));world.add(new THREE.Points(g,new THREE.PointsMaterial({size:.016,vertexColors:true})))}
for(let la=-60;la<=60;la+=30){const p=[];for(let lo=-180;lo<=180;lo+=4)p.push(ll(la,lo,1.003));world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p),new THREE.LineBasicMaterial({color:0x2a2420,transparent:true,opacity:.6})))}
for(let lo=-180;lo<180;lo+=30){const p=[];for(let la=-80;la<=80;la+=4)p.push(ll(la,lo,1.003));world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p),new THREE.LineBasicMaterial({color:0x2a2420,transparent:true,opacity:.6})))}
const india=ll(...D.india,1.0);const hub=new THREE.Mesh(new THREE.SphereGeometry(.02,16,16),new THREE.MeshBasicMaterial({color:0xffb27a}));hub.position.copy(india);world.add(hub);
const rings=[];for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.RingGeometry(.03,.036,48),new THREE.MeshBasicMaterial({color:0xffb27a,transparent:true,side:THREE.DoubleSide}));r.position.copy(ll(...D.india,1.004));r.lookAt(0,0,0);world.add(r);rings.push(r)}
const hz=new THREE.Mesh(new THREE.RingGeometry(.02,.03,40),new THREE.MeshBasicMaterial({color:0xff5b4f,transparent:true,side:THREE.DoubleSide}));hz.position.copy(ll(...D.hormuz,1.005));hz.lookAt(0,0,0);world.add(hz);const hz2=hz.clone();hz2.material=hz.material.clone();world.add(hz2);
let arcs=[],nodes=[],parts=[];const arcG=new THREE.Group();world.add(arcG);
function buildArcs(){arcG.clear();arcs=[];nodes=[];parts=[];const seen={};
 for(const s of D.stages){if(!active.has(s.k))continue;const col=new THREE.Color(STC[s.k]);
  D.sup[s.k].slice(0,6).forEach((c,ci)=>{const a=ll(c.lat,c.lon,1.0),b=india.clone(),d=a.distanceTo(b);const mid=a.clone().add(b).multiplyScalar(.5).normalize().multiplyScalar(1+d*.24+ci*.01);const curve=new THREE.QuadraticBezierCurve3(a,mid,b);const rad=.0012+Math.sqrt(c.v)/9000;const cut=c.c=='UAE'&&s.k=='semi_fabricated';
   const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,64,rad,6,false),new THREE.MeshBasicMaterial({color:cut?0xff5b4f:col,transparent:true,opacity:cut?.25:.55}));tube.userData={c:c.c,s:s.k,v:c.v,sh:c.s};arcG.add(tube);arcs.push(tube);
   if(!cut)for(let k=0,n=Math.round(c.s/12)+1;k<n;k++){const m=new THREE.Mesh(new THREE.SphereGeometry(rad*1.6+.0035,8,8),new THREE.MeshBasicMaterial({color:col}));m.userData={curve,t:k/n,sp:.0025+Math.random()*.002};arcG.add(m);parts.push(m)}
   if(!seen[c.c]){seen[c.c]=1;const nd=new THREE.Mesh(new THREE.SphereGeometry(.011+Math.sqrt(c.v)/7000,16,16),new THREE.MeshBasicMaterial({color:cut?0xff5b4f:col}));nd.position.copy(ll(c.lat,c.lon,1.006));nd.userData={c:c.c};arcG.add(nd);nodes.push(nd)}})}
 $('#ahud').innerHTML=`ARCS ${arcs.length} · NODES ${nodes.length}<br>WIDTH = FY26 US$ VALUE`}
function size(){const b=cv.parentElement,w=b.clientWidth,h=b.clientHeight;if(!w)return;R.setSize(w,h,false);cv.style.width=w+'px';cv.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix();drawTL()}
A.size=size;addEventListener('resize',()=>{if(cur=='supply')size()});
let drag=false,px=0,py=0,vx=.0012,rotX=.34,rotY=-2.93,target=null,zoom=6.2,hovered=null;
cv.addEventListener('pointerdown',e=>{drag=true;px=e.clientX;py=e.clientY;target=null;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.clientX-px,e.clientY-py)<3&&hovered)select(hovered.userData.c);drag=false});
cv.addEventListener('pointermove',e=>{if(drag){vx=(e.clientX-px)*.0035;rotY+=vx;rotX=Math.max(-1.2,Math.min(1.2,rotX+(e.clientY-py)*.0035));px=e.clientX;py=e.clientY}hover(e)});
cv.addEventListener('wheel',e=>{zoom=Math.max(3.4,Math.min(8,zoom+e.deltaY*.002));e.preventDefault()},{passive:false});
cv.addEventListener('pointerleave',()=>{tip.style.opacity=0});
const ray=new THREE.Raycaster(),mv=new THREE.Vector2();
function hover(e){const r=cv.getBoundingClientRect();mv.x=(e.clientX-r.left)/r.width*2-1;mv.y=-(e.clientY-r.top)/r.height*2+1;ray.setFromCamera(mv,cam);const hit=ray.intersectObjects([...nodes,...arcs])[0];
 if(hit){const u=hit.object.userData;hovered=u.s?null:hit.object;if(u.s)hovered=nodes.find(n=>n.userData.c==u.c)||null;cv.style.cursor='pointer';
  tip.innerHTML=u.s?`<b>${u.c} → India</b><br><span style="color:${STC[u.s]}">${D.stages.find(s=>s.k==u.s).n}</span><br>$${fmt(u.v)}m · ${u.sh.toFixed(1)}% of stage`:`<b>${u.c}</b><br>${D.stages.filter(s=>D.sup[s.k].some(x=>x.c==u.c)).map(s=>`<span style="color:${STC[s.k]}">●</span> ${s.n}: ${D.sup[s.k].find(x=>x.c==u.c).s.toFixed(1)}%`).join('<br>')}<br><span style="color:var(--dim)">click to open</span>`;
  tip.style.left=e.clientX+16+'px';tip.style.top=e.clientY+12+'px';tip.style.opacity=1}else{hovered=null;cv.style.cursor=drag?'grabbing':'grab';tip.style.opacity=0}}
function select(name){let lat,lon;for(const s of D.stages){const c=D.sup[s.k].find(x=>x.c==name);if(c){lat=c.lat;lon=c.lon;break}}if(lat==null)return;
 if(![...active].some(k=>D.sup[k].some(x=>x.c==name))){active=new Set(D.stages.map(s=>s.k));renderStages();buildArcs()}
 target={y:Math.PI/2-(lon+180)*Math.PI/180,x:lat*Math.PI/180};showCountry(name);
 arcs.forEach(a=>{a.material.opacity=a.userData.c==name?.95:.1});nodes.forEach(n=>n.scale.setScalar(n.userData.c==name?1.8:1))}
A.select=select;
addEventListener('keydown',e=>{if(cur=='supply'&&e.key=='Escape')reset()});
const ang=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
function loop(t){requestAnimationFrame(loop);if(cur!='supply')return;
 if(target){rotY+=ang(target.y-rotY)*.06;rotX+=(target.x-rotX)*.06;vx=0}else if(!drag){rotY+=vx;vx+=(.0012-vx)*.02}
 world.rotation.set(rotX,rotY,0);cam.position.z+=(zoom-cam.position.z)*.1;
 for(const p of parts){p.userData.t=(p.userData.t+p.userData.sp)%1;p.position.copy(p.userData.curve.getPoint(p.userData.t))}
 rings.forEach((r,i)=>{const k=((t/1800)+i/3)%1;r.scale.setScalar(1+k*4);r.material.opacity=1-k});
 const kz=(t/1100)%1;hz.scale.setScalar(1+kz*3);hz.material.opacity=1-kz;const kz2=(kz+.5)%1;hz2.scale.setScalar(1+kz2*3);hz2.material.opacity=1-kz2;
 R.render(scn,cam)}
// timeline
const tl=$('#tlc'),tx=tl.getContext('2d');let tIdx=P.length-1,playing=false,hov=-1;
function drawTL(){const w=tl.clientWidth,h=tl.clientHeight,dpr=devicePixelRatio;if(!w)return;tl.width=w*dpr;tl.height=h*dpr;tx.setTransform(dpr,0,0,dpr,0,0);tx.clearRect(0,0,w,h);
 const vals=P.map(p=>p.inr),mn=Math.min(...vals)*.95,mx=Math.max(...vals)*1.03,X=i=>8+i/(P.length-1)*(w-16),Y=v=>h-16-(v-mn)/(mx-mn)*(h-22);
 P.forEach((p,i)=>{if(p.m.endsWith('-01')){tx.fillStyle='#6e6e73';tx.font='10px JetBrains Mono';tx.fillText(p.m.slice(0,4),X(i)+3,h-3);tx.strokeStyle='rgba(255,255,255,.08)';tx.beginPath();tx.moveTo(X(i),0);tx.lineTo(X(i),h-14);tx.stroke()}});
 const g=tx.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(232,138,79,.35)');g.addColorStop(1,'rgba(232,138,79,0)');
 tx.beginPath();P.forEach((p,i)=>i?tx.lineTo(X(i),Y(p.inr)):tx.moveTo(X(i),Y(p.inr)));tx.lineTo(X(P.length-1),h-14);tx.lineTo(X(0),h-14);tx.fillStyle=g;tx.fill();
 tx.beginPath();P.forEach((p,i)=>i<=tIdx&&(i?tx.lineTo(X(i),Y(p.inr)):tx.moveTo(X(i),Y(p.inr))));tx.strokeStyle='#ffb27a';tx.lineWidth=2;tx.stroke();
 tx.beginPath();P.forEach((p,i)=>i>=tIdx&&(i>tIdx?tx.lineTo(X(i),Y(p.inr)):tx.moveTo(X(i),Y(p.inr))));tx.strokeStyle='rgba(255,178,122,.3)';tx.stroke();
 const hi=P.findIndex(p=>p.m=='2026-02');tx.strokeStyle='rgba(255,91,79,.7)';tx.setLineDash([3,3]);tx.beginPath();tx.moveTo(X(hi),0);tx.lineTo(X(hi),h-14);tx.stroke();tx.setLineDash([]);tx.fillStyle='#ff5b4f';tx.font='10px JetBrains Mono';tx.fillText('HORMUZ SHUT',X(hi)+5,10);
 const i=hov>=0?hov:tIdx;tx.strokeStyle='rgba(255,255,255,.35)';tx.beginPath();tx.moveTo(X(i),0);tx.lineTo(X(i),h-14);tx.stroke();tx.fillStyle='#fff';tx.beginPath();tx.arc(X(i),Y(P[i].inr),4,0,7);tx.fill();tx.strokeStyle='#e88a4f';tx.lineWidth=2;tx.stroke();
 const p=P[i];$('#atlv').innerHTML=`<b style="color:#fff">${new Date(p.m+'-01').toLocaleString('en',{month:'short',year:'numeric'})}</b> · ₹${p.inr.toFixed(2)} L/t · $${fmt(p.usd)}/t · ₹${p.fx.toFixed(2)}/$`}
tl.addEventListener('pointermove',e=>{const r=tl.getBoundingClientRect();hov=Math.max(0,Math.min(P.length-1,Math.round((e.clientX-r.left-8)/(r.width-16)*(P.length-1))));if(e.buttons)tIdx=hov;drawTL()});
tl.addEventListener('pointerleave',()=>{hov=-1;drawTL()});tl.addEventListener('pointerdown',()=>{tIdx=hov;drawTL()});
$('#aplay').onclick=()=>{playing=!playing;if(playing){if(tIdx>=P.length-1)tIdx=0;const st=()=>{if(!playing)return;tIdx++;drawTL();if(tIdx>=P.length-1){playing=false;return}setTimeout(st,90)};st()}};
renderStages();buildArcs();showIndia();requestAnimationFrame(loop);
},resize(){this.size()},show(arg){requestAnimationFrame(()=>{this.size();if(arg&&arg.stage)this.setStage(arg.stage);if(arg&&arg.country)this.select(arg.country)})}};
