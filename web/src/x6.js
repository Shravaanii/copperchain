// ===== 3D factory for the scenario planner: towers = India's import stages, bars = company margins =====
function Factory3D(wrap){
 const cv=wrap.querySelector('canvas'),labels=wrap.querySelector('.plabels'),pop=wrap.querySelector('.ppop');
 const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(2,devicePixelRatio));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
 const scn=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.1,200);
 const hemi=new THREE.HemisphereLight(0xffe6d0,0x201812,.55);scn.add(hemi);
 const sun=new THREE.DirectionalLight(0xffffff,.9);sun.position.set(-6,12,8);sun.castShadow=true;sun.shadow.bias=-.0015;sun.shadow.normalBias=.05;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12});scn.add(sun);
 const rim=new THREE.DirectionalLight(0xffb27a,.7);rim.position.set(8,4,-8);scn.add(rim);const pl=new THREE.PointLight(0xff9a5a,.6,30);pl.position.set(0,6,6);scn.add(pl);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.ShadowMaterial({opacity:.45}));ground.rotation.x=-Math.PI/2;ground.position.y=-.25;ground.receiveShadow=true;scn.add(ground);
 const platM=new THREE.MeshStandardMaterial({color:0x111113,roughness:.85});const plat=new THREE.Mesh(new THREE.BoxGeometry(17,.24,7.4),platM);plat.position.y=-.12;plat.receiveShadow=true;scn.add(plat);
 let grid=null;function mkGrid(light){if(grid)scn.remove(grid);grid=new THREE.GridHelper(17,34,light?0xd6c7b4:0x3a2a20,light?0xe4d9cb:0x1c1814);grid.position.y=.006;grid.scale.z=7.4/17;scn.add(grid)}
 const edgeM=new THREE.LineBasicMaterial({color:0xe88a4f,transparent:true,opacity:.35});const edge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(17,.24,7.4)),edgeM);edge.position.y=-.12;scn.add(edge);
 const CU=new THREE.MeshStandardMaterial({color:0xd4763a,metalness:.55,roughness:.32}),CUd=new THREE.MeshStandardMaterial({color:0x9a4b22,metalness:.55,roughness:.4});
 const baseM=new THREE.MeshStandardMaterial({color:0x1d1b1a,roughness:.6});
 const towersG=[],towers=[];
 const mkLabel=(t,s)=>{const d=document.createElement('div');d.className='lbl';d.innerHTML=t+'<small>'+s+'</small>';labels.appendChild(d);return d};
 function tower(k,x,z){const st=D.stages.find(s=>s.k==k),h=st.usd/1000*.62,g=new THREE.Group();g.position.set(x,0,z);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.95,1.02,.16,48),baseM);base.position.y=.08;base.receiveShadow=true;g.add(base);
  const n=Math.max(2,Math.round(h/.3));for(let i=0;i<n;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(1.15,h/n*.84,1.15),i%2?CU:CUd);s.position.y=.16+(i+.5)*h/n;s.rotation.y=i*.1;s.castShadow=true;s.userData={k};g.add(s);towers.push(s)}
  const cap=new THREE.Mesh(new THREE.BoxGeometry(1.26,.05,1.26),new THREE.MeshBasicMaterial({color:st.hhi>2500?0xff5b4f:st.hhi>1500?0xffb547:0x4cd49a}));cap.position.y=.18+h;g.add(cap);
  scn.add(g);g.userData={top:new THREE.Vector3(x,h+.45,z),label:mkLabel(st.n,`$${(st.usd/1000).toFixed(2)}bn · ${st.hhi>2500?'few suppliers':st.hhi>1500?'some concentration':'many suppliers'}`)};towersG.push(g)}
 [['ore_concentrate',-7],['anode_blister',-4.4],['refined',-1.8],['semi_fabricated',.8]].forEach(([k,x])=>tower(k,x,-.9));tower('scrap',-1.8,2.1);
 const pipeMat=new THREE.MeshStandardMaterial({color:0x2a2622,metalness:.5,roughness:.4}),flows=[];
 function pipe(pts,col,n){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));scn.add(new THREE.Mesh(new THREE.TubeGeometry(c,80,.07,10,false),pipeMat));
  for(let i=0;i<n;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.085,12,12),new THREE.MeshBasicMaterial({color:col}));b.userData={c,t:i/n};scn.add(b);flows.push(b)}}
 pipe([[-7,.35,-.9],[-5.7,.35,-1.2],[-4.4,.35,-.9]],0xffb27a,6);pipe([[-4.4,.35,-.9],[-3.1,.35,-.6],[-1.8,.35,-.9]],0xffb27a,6);pipe([[-1.8,.35,-.9],[-.5,.35,-1.2],[.8,.35,-.9]],0xffb27a,6);
 pipe([[-1.8,.35,2.1],[-.2,.35,1.6],[.8,.35,.2],[2.6,.35,0]],0x9b8cff,7);pipe([[.8,.35,-.9],[1.8,.35,-.6],[2.6,.35,0]],0xffb27a,6);
 const deckM=new THREE.MeshStandardMaterial({color:0x18181b,roughness:.7});const deck=new THREE.Mesh(new THREE.BoxGeometry(5.2,.12,5.6),deckM);deck.position.set(5.4,.06,.2);deck.receiveShadow=true;scn.add(deck);
 const hubM=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.5,32),new THREE.MeshStandardMaterial({color:0xe08b52,metalness:.85,roughness:.25,emissive:0x3a1404}));hubM.position.set(2.6,.37,0);scn.add(hubM);
 const ghostM=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.06}),ghostE=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.3});
 const CO=Object.keys(D.co),bars={};
 CO.forEach((k,i)=>{const r=Math.floor(i/4),q=i%4,x=3.6+q*1.2,z=-1.9+r*1.55;
  const ghost=new THREE.Mesh(new THREE.BoxGeometry(.7,1,.7),ghostM);ghost.position.set(x,0,z);scn.add(ghost);ghost.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.7,1,.7)),ghostE));
  const bar=new THREE.Mesh(new THREE.BoxGeometry(.6,1,.6),new THREE.MeshStandardMaterial({color:0x4cd49a,metalness:.2,roughness:.4}));bar.position.set(x,0,z);bar.castShadow=true;bar.userData={co:k};scn.add(bar);
  bars[k]={bar,ghost,x,z,h:.01,t:.04,m:0,m0:0,label:mkLabel(NM(k),'')}});
 function theme(){const L=ISL();platM.color.setHex(L?0xe9e1d5:0x111113);deckM.color.setHex(L?0xf3eee6:0x18181b);baseM.color.setHex(L?0xcfc3b3:0x1d1b1a);pipeMat.color.setHex(L?0xc9bba8:0x2a2622);
  ghostM.color.setHex(L?0x3c2814:0xffffff);ghostM.opacity=L?.05:.06;ghostE.color.setHex(L?0x3c2814:0xffffff);ghostE.opacity=L?.25:.3;edgeM.color.setHex(L?0xb85a28:0xe88a4f);
  hemi.color.setHex(L?0xfff6ec:0xffe6d0);hemi.groundColor.setHex(L?0xb8a690:0x201812);hemi.intensity=L?.85:.55;ground.material.opacity=L?.18:.45;mkGrid(L)}
 theme();THEME_HOOKS.push(theme);
 function update(res){res.forEach(r=>{const o=bars[r.k];if(!o)return;o.m=r.m;o.m0=r.m0;o.t=Math.max(.04,r.m*.055);o.ghost.scale.y=Math.max(.04,r.m0*.055);o.ghost.position.y=.18+o.ghost.scale.y/2;
  const d=r.d;o.bar.material.color.setHex(d<-.25?0xff5b4f:d>.25?0x4cd49a:0x8a857d);o.bar.material.emissive=new THREE.Color(d<-.25?0x330a06:d>.25?0x06301e:0);o.label.innerHTML=`${NM(r.k)}<small>${r.m0.toFixed(1)}% → ${r.m.toFixed(1)}%</small>`})}
 function hl(k){for(const c of CO){bars[c].label.style.opacity=k==c?1:0;bars[c].bar.scale.x=bars[c].bar.scale.z=k==c?1.15:1}}
 CO.forEach(k=>bars[k].label.style.opacity=0);
 let th=-.55,ph=.62,dist=30,tth=th,tph=ph,drag=false,lx=0,ly=0,auto=true;
 cv.addEventListener('pointerdown',e=>{drag=true;lx=e.clientX;ly=e.clientY;auto=false;cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointerup',()=>drag=false);
 cv.addEventListener('pointermove',e=>{if(drag){tth-=(e.clientX-lx)*.005;tph=Math.max(.25,Math.min(1.25,tph+(e.clientY-ly)*.004));lx=e.clientX;ly=e.clientY;return}const h=pick(e);cv.style.cursor=h?'pointer':'grab';hl(h&&h.object.userData.co||null)});
 cv.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.shiftKey)return;dist=Math.max(16,Math.min(44,dist+e.deltaY*.02));e.preventDefault()},{passive:false});
 const ray=new THREE.Raycaster(),mv=new THREE.Vector2();
 const pick=e=>{const r=cv.getBoundingClientRect();mv.x=(e.clientX-r.left)/r.width*2-1;mv.y=-(e.clientY-r.top)/r.height*2+1;ray.setFromCamera(mv,cam);return ray.intersectObjects([...towers,...CO.map(k=>bars[k].bar)])[0]};
 cv.addEventListener('click',e=>{const h=pick(e);if(!h){pop.style.display='none';return}const u=h.object.userData,wr=wrap.getBoundingClientRect();
  if(u.k){const st=D.stages.find(s=>s.k==u.k);pop.innerHTML=`<div class="h">India imports · FY26</div><div style="font-size:18px;font-weight:700;margin:4px 0 6px">${st.n}</div><div style="font-size:24px;font-weight:800">$${(st.usd/1000).toFixed(2)}bn</div><div style="font-size:12px;color:var(--mut);margin:4px 0 10px">${f(st.kt,1)} thousand tonnes · ${st.ch}</div>${(D.sup[u.k]||[]).slice(0,4).map(x=>`<div style="display:grid;grid-template-columns:86px 1fr 44px;gap:8px;align-items:center;font-size:12px;margin:5px 0"><span>${x.c}</span><span class="bar2"><i style="width:${x.s}%;background:var(--cu)"></i></span><span class="mo" style="text-align:right">${x.s.toFixed(1)}%</span></div>`).join('')}<div style="margin-top:10px;font-size:12.5px;color:var(--cu2);cursor:pointer" data-go="supply">See the routes on the globe ›</div>`}
  else{const o=bars[u.co],c=D.co[u.co];pop.innerHTML=`<div class="h">${GRP[u.co]||''} · latest quarter</div><div style="font-size:18px;font-weight:700;margin:4px 0 8px">${NM(u.co)}</div><div style="display:flex;gap:18px"><div><div style="font-size:12px;color:var(--mut)">Margin today</div><div style="font-size:24px;font-weight:800">${o.m0.toFixed(1)}%</div></div><div><div style="font-size:12px;color:var(--mut)">In this scenario</div><div style="font-size:24px;font-weight:800;color:${o.m<o.m0?'var(--red)':'var(--grn)'}">${o.m.toFixed(1)}%</div></div></div><div style="font-size:12.5px;color:var(--mut);margin-top:8px">Copper is about ${Math.round(c.cs*100)}% of this company's costs.</div><div style="margin-top:8px;font-size:12.5px;color:var(--cu2);cursor:pointer" data-go="companies">Open company page ›</div>`}
  pop.style.display='block';pop.style.left=Math.min(wr.width-290,e.clientX-wr.left+14)+'px';pop.style.top=Math.max(8,Math.min(wr.height-260,e.clientY-wr.top-20))+'px'});
 function size(){const w=wrap.clientWidth,h=wrap.clientHeight;if(!w)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();dist=Math.max(26,50-16*cam.aspect)}
 const tmp=new THREE.Vector3();let lastW=0;
 function loop(t){requestAnimationFrame(loop);const vis=cur=='planner'&&wrap.offsetParent;labels.style.display=vis?'':'none';if(!vis)return;if(wrap.clientWidth!=lastW){lastW=wrap.clientWidth;size()}
  if(auto)tth=-.55+Math.sin(t/7000)*.35;th+=(tth-th)*.08;ph+=(tph-ph)*.08;
  cam.position.set(Math.sin(th)*Math.cos(ph)*dist,Math.sin(ph)*dist,Math.cos(th)*Math.cos(ph)*dist);cam.lookAt(-.6,1.0,.4);
  for(const fl of flows){fl.userData.t=(fl.userData.t+.0035)%1;fl.position.copy(fl.userData.c.getPoint(fl.userData.t))}hubM.rotation.y=t/900;
  for(const k of CO){const o=bars[k];o.h+=(o.t-o.h)*.12;o.bar.scale.y=o.h;o.bar.position.y=.18+o.h/2}
  const W=wrap.clientWidth,H=wrap.clientHeight,place=(v,el)=>{tmp.copy(v).project(cam);el.style.left=((tmp.x+1)/2*W)+'px';el.style.top=((1-tmp.y)/2*H)+'px'};
  for(const g of towersG)place(g.userData.top,g.userData.label);for(const k of CO){const o=bars[k];tmp.set(o.x,.3+Math.max(o.h,o.ghost.scale.y),o.z);place(tmp.clone(),o.label)}
  R.render(scn,cam)}
 requestAnimationFrame(loop);
 return {update,hl,size}}
// plug into the planner: middle card becomes 3D factory, with the flow diagram one click away
(function(){const P=MOD.planner,_init=P.init,_chain=P.chain;
 P.init=function(el){_init.call(this,el);const sv=document.getElementById('chainSv'),card=sv.closest('.card');
  card.querySelector('.ct').innerHTML=`<h3>Live value chain</h3><div class="r"><span class="btn on" data-v="3d">3D factory</span><span class="btn" data-v="flow">Flow diagram</span></div>`;
  sv.insertAdjacentHTML('beforebegin',`<div class="fwrap"><canvas></canvas><div class="plabels"></div><div class="ppop"></div><div class="fhint">Drag to turn · click a tower or bar · hover a bar for its name</div><div class="flegend"><span><i style="background:#d4763a"></i>Import stage · height = FY26 value</span><span><i style="background:var(--grn)"></i>Company margin · grey box = today</span></div></div>`);
  sv.style.display='none';this.F3=Factory3D(card.querySelector('.fwrap'));
  card.querySelectorAll('.ct .btn').forEach(b=>b.onclick=()=>{card.querySelectorAll('.ct .btn').forEach(x=>x.classList.toggle('on',x==b));const d3=b.dataset.v=='3d';card.querySelector('.fwrap').style.display=d3?'':'none';sv.style.display=d3?'none':''});
  if(this._res)this.F3.update(this._res);
  document.querySelectorAll('[id^=pc_]').forEach(r=>{const k=r.id.slice(3);r.addEventListener('mouseenter',()=>this.F3&&this.F3.hl(k));r.addEventListener('mouseleave',()=>this.F3&&this.F3.hl(null))})};
 P.chain=function(fac,res){this._res=res;_chain.call(this,fac,res);if(this.F3)this.F3.update(res)};
 const _rs=P.resize;P.resize=function(){_rs&&_rs.call(this);this.F3&&this.F3.size()};
})();
