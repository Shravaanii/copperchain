// ===== Homepage 3D: copper wire spool (hero) + copper crystal of signals =====
const SIGNALS=(()=>{const g=GX.mines.find(m=>m[0].startsWith('Grasberg')),gp=(g[3]/g[4]-1)*100,R=D.risks,pick=s=>R.find(r=>r.n.startsWith(s));
 const burn=[
  {s:'red',sc:'Global',cat:'Mines',n:'Grasberg mine',v:f(gp,0)+'%',d:`The world's second-biggest copper mine (Indonesia) produced ${f(Math.abs(gp),0)}% less in 2025 after a deadly mud rush.`,go:'mining'},
  {s:'red',sc:'Global',cat:'Stocks',n:'US warehouse pile-up',v:'1.0 Mt',d:'A record 1,006,114 t of copper sits in US exchange warehouses (1 Dec) as traders brace for tariffs. Less metal is left for everyone else.',go:'stocks'},
  {s:'red',sc:'Global',cat:'Supply',n:'Chile cuts its forecast',v:'−6%',d:'Chile mines 23% of the world\'s copper. It now expects 4.94 Mt in 2026, down from 5.27 Mt.',go:'mining'},
  {s:'red',sc:'India',cat:'Supply',n:'UAE copper rod',v:'−97%',d:'India\'s rod imports from the UAE collapsed after the Strait of Hormuz closed on 28 Feb 2026.',go:'conc'},
  {s:'red',sc:'India',cat:'Supply',n:'One supplier for refined copper',v:'76.9%',d:'Japan supplies 76.9% of the refined copper India imports. One port or smelter problem would hurt.',go:'conc'}];
 const other=[
  {s:'amb',sc:'Global',cat:'Balance',n:'Surplus widening',v:'+'+GX.icsg.bal26+' kt',d:'ICSG expects more refined copper than the world needs in 2026, and a bigger surplus in 2027.',go:'sd'},
  {s:'amb',sc:'Global',cat:'Demand',n:'China buys most',v:GX.icsg.chinaShare+'%',d:'China uses more than half of the world\'s refined copper, so its factories set the tone for prices.',go:'sd'},
  {s:'amb',sc:'Global',cat:'Stocks',n:'LME stocks rising',v:'+47%',d:'Copper in LME warehouses is up 47% since 1 Sep. Rising stocks usually mean softer prices.',go:'stocks'},
  ...R.filter(r=>!/^(Refined copper: supplier|UAE copper rod)/.test(r.n)).map(r=>({s:r.s,sc:'India',cat:r.cat[0].toUpperCase()+r.cat.slice(1),n:r.n.split(':')[0],v:r.v,d:r.d,go:'risk'}))];
 return {burn,all:[...burn,...other]}})();

function cuMatcap(stops,hl){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');const g=x.createRadialGradient(200,170,10,256,256,300);stops.forEach(([o,col])=>g.addColorStop(o,col));x.fillStyle=g;x.fillRect(0,0,512,512);
 hl.forEach(([cx,cy,r,a])=>{const h=x.createRadialGradient(cx,cy,0,cx,cy,r);h.addColorStop(0,`rgba(255,245,230,${a})`);h.addColorStop(1,'rgba(255,245,230,0)');x.fillStyle=h;x.fillRect(0,0,512,512)});
 const rim=x.createRadialGradient(256,256,200,256,256,256);rim.addColorStop(0,'rgba(0,0,0,0)');rim.addColorStop(1,'rgba(255,180,120,.5)');x.fillStyle=rim;x.fillRect(0,0,512,512);return new THREE.CanvasTexture(c)}

function inView(el){const r=el.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}

function Spool3D(wrap){const cv=wrap.querySelector('canvas');const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(2,devicePixelRatio));
 const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,100);cam.position.set(0,0,13);
 const mCu=new THREE.MeshMatcapMaterial({matcap:cuMatcap([[0,'#ffe2c2'],[.25,'#f0a060'],[.55,'#a8501f'],[.8,'#4a1c08'],[1,'#200a02']],[[180,150,70,.95],[330,360,50,.35]])});
 const mCh=new THREE.MeshMatcapMaterial({matcap:cuMatcap([[0,'#f2f2f5'],[.3,'#8a8a92'],[.7,'#2a2a30'],[1,'#0a0a0c']],[[180,150,80,.9]])});
 const spool=new THREE.Group();sc.add(spool);
 const core=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,3.2,64,1,true),mCh);core.rotation.z=Math.PI/2;spool.add(core);
 [-1.7,1.7].forEach(x=>{const fl=new THREE.Mesh(new THREE.CylinderGeometry(2.3,2.3,.16,96),mCh);fl.rotation.z=Math.PI/2;fl.position.x=x;spool.add(fl);const r=new THREE.Mesh(new THREE.TorusGeometry(2.3,.06,16,96),mCh);r.rotation.y=Math.PI/2;r.position.x=x+(x>0?.08:-.08);spool.add(r)});
 for(let L=0;L<5;L++){const rad=1.0+L*.2,turns=26,pts=[];for(let i=0;i<=turns*40;i++){const t=i/(turns*40),a=t*turns*Math.PI*2;const x=-1.55+t*3.1*(L%2?-1:1)+(L%2?3.1:0);pts.push(new THREE.Vector3(x,Math.cos(a)*rad,Math.sin(a)*rad))}spool.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),turns*60,.075,8,false),mCu))}
 // floating copper cathode plates
 const plates=[];const pg=new THREE.BoxGeometry(.9,1.1,.06);[[-5.2,1.6,-1],[4.6,2.3,-2],[5.4,-.6,0],[4.2,-2.4,-1.5],[-4.4,-2.2,-2.5],[6.2,1,-4]].forEach((p,i)=>{const m=new THREE.Mesh(pg,mCu);m.position.set(...p);m.userData={p,ph:i*1.3};sc.add(m);plates.push(m)});
 {const g=new THREE.BufferGeometry(),p=[];for(let i=0;i<500;i++)p.push((Math.random()-.5)*30,(Math.random()-.5)*20,-3-Math.random()*14);g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));sc.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffc9a0,size:.03,transparent:true,opacity:.45})))}
 let mx=0,my=0;wrap.addEventListener('pointermove',e=>{const r=wrap.getBoundingClientRect();mx=(e.clientX-r.left)/r.width-.5;my=(e.clientY-r.top)/r.height-.5});
 let W=0,H=0;function size(){W=wrap.clientWidth;H=wrap.clientHeight;if(!W)return;R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();spool.scale.setScalar(Math.min(1,W/H/1.2)*.7);spool.position.y=-.9}
 let rx=0,ry=0;function loop(t){requestAnimationFrame(loop);if(cur!='home'||!inView(wrap))return;if(wrap.clientWidth!=W||wrap.clientHeight!=H)size();
  rx+=(my*.3-rx)*.05;ry+=(mx*.6-ry)*.05;spool.rotation.x=t/2600;spool.rotation.y=-.5+ry;spool.rotation.z=.18+rx;
  plates.forEach(m=>{const [x,y,z]=m.userData.p;m.position.set(x+mx*.6,y+Math.sin(t/1400+m.userData.ph)*.25,z);m.rotation.set(t/3000+m.userData.ph,t/2400+m.userData.ph,.4)});R.render(sc,cam)}
 requestAnimationFrame(loop)}

function Crystal3D(wrap,cards,tip){const cv=wrap.querySelector('canvas');const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(2,devicePixelRatio));
 const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,100);cam.position.set(0,0,12);
 sc.add(new THREE.AmbientLight(0x5a4a40,1.1));const k1=new THREE.DirectionalLight(0xffd2b0,1.5);k1.position.set(5,6,6);sc.add(k1);const k2=new THREE.DirectionalLight(0x6fa0ff,.45);k2.position.set(-6,-2,-4);sc.add(k2);
 const lat=new THREE.Group();sc.add(lat);const N=2,S_=1.25,pts=[];
 for(let i=0;i<=N;i++)for(let j=0;j<=N;j++)for(let k=0;k<=N;k++){pts.push([i,j,k]);if(i<N&&j<N)pts.push([i+.5,j+.5,k]);if(i<N&&k<N)pts.push([i+.5,j,k+.5]);if(j<N&&k<N)pts.push([i,j+.5,k+.5])}
 const U=[...new Map(pts.map(p=>[p.join(','),p])).values()],ag=new THREE.SphereGeometry(.21,36,36),atoms=[];
 U.forEach(p=>{const m=new THREE.Mesh(ag,new THREE.MeshStandardMaterial({color:0xc8743c,metalness:.85,roughness:.28}));m.position.set((p[0]-N/2)*S_,(p[1]-N/2)*S_,(p[2]-N/2)*S_);lat.add(m);atoms.push(m)});
 const ord=[...U.keys()].sort((a,b)=>(U[b][2]-U[a][2])||(U[a][0]-U[b][0]));SIGNALS.all.forEach((s,k)=>{const a=atoms[ord[(k*3)%U.length]];if(!a.userData.sig)a.userData.sig=s});
 const bm=new THREE.LineBasicMaterial({color:0xe88a4f,transparent:true,opacity:.22});
 for(let a=0;a<U.length;a++)for(let b=a+1;b<U.length;b++){const d=Math.hypot(...U[a].map((v,i)=>v-U[b][i]));if(Math.abs(d-Math.SQRT1_2)<.01)lat.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([atoms[a].position,atoms[b].position]),bm))}
 {const g=new THREE.BufferGeometry(),p=[];for(let i=0;i<500;i++)p.push((Math.random()-.5)*30,(Math.random()-.5)*20,-2-Math.random()*14);g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));sc.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffc9a0,size:.03,transparent:true,opacity:.4})))}
 const COL={red:0xff5b4f,amb:0xffb547,grn:0x4cd49a};let hov=null,mx=0,my=0;
 cards.forEach(c=>{c.addEventListener('mouseenter',()=>hov=SIGNALS.burn[+c.dataset.i]);c.addEventListener('mouseleave',()=>hov=null)});
 const ray=new THREE.Raycaster(),mv=new THREE.Vector2();let tipSig=null;
 wrap.closest('section').addEventListener('pointermove',e=>{const r=wrap.getBoundingClientRect();mx=(e.clientX-r.left)/r.width-.5;my=(e.clientY-r.top)/r.height-.5;
  if(e.target.closest('.xcard')){tip.style.opacity=0;tipSig=null;return}mv.x=mx*2;mv.y=-my*2;ray.setFromCamera(mv,cam);const h=ray.intersectObjects(atoms)[0],s=h&&h.object.userData.sig;
  if(s){const c=s.s=='red'?'var(--red)':s.s=='amb'?'var(--amb)':'var(--grn)';tip.innerHTML=`<div class="mo" style="font-size:10.5px;letter-spacing:.14em;color:${c}">● ${s.sc.toUpperCase()} · ${s.cat.toUpperCase()}</div><div style="font-size:16px;font-weight:600;margin:5px 0 3px">${s.n} <span class="mo" style="color:${c}">${s.v}</span></div><div style="font-size:12.5px;color:var(--mut)">${s.d}</div><div style="font-size:11.5px;color:var(--cu2);margin-top:6px">Click to open ›</div>`;
   const sr=wrap.closest('section').getBoundingClientRect();tip.style.left=Math.min(sr.width-300,e.clientX-sr.left+16)+'px';tip.style.top=(e.clientY-sr.top+14)+'px';tip.style.opacity=1;tipSig=s;cv.style.cursor='pointer'}else{tip.style.opacity=0;tipSig=null;cv.style.cursor=''}});
 wrap.closest('section').addEventListener('click',e=>{if(tipSig&&!e.target.closest('.xcard,a'))go(tipSig.go)});
 let W=0,H=0;function size(){W=wrap.clientWidth;H=wrap.clientHeight;if(!W)return;R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}
 function loop(t){requestAnimationFrame(loop);if(cur!='home'||!inView(wrap))return;if(wrap.clientWidth!=W||wrap.clientHeight!=H)size();
  lat.scale.setScalar(W>900?.78:.5);lat.position.set(W>900?2.35:0,W>900?.95:-1.75,0);lat.rotation.y=t/9000+mx*.4;lat.rotation.x=.45+my*.25;
  atoms.forEach(a=>{const s=a.userData.sig;let c=new THREE.Color(0xc8743c),e=0,k=1;if(s){c=new THREE.Color(COL[s.s]);if(s.s=='red'){e=.25+.25*Math.sin(t/300);k=1.15}if(hov&&s==hov){e=1;k=1.8}}
   a.scale.setScalar(k);a.material.color.copy(c);a.material.emissive.copy(c).multiplyScalar(e)});R.render(sc,cam)}
 requestAnimationFrame(loop)}
