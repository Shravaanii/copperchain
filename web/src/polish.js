// ===== polish: theme switch, back-to-top, keyboard nav, NEW badges, plain-English glossary =====
const NEWSEC=['ask','shock','expo','early','health','conc'];
const ORDER=()=>ALL().map(x=>x[0]);
const GLOSS={
 'HHI':'Concentration score from 0 to 10,000. Above 2,500 means a few suppliers control most of the supply, which is risky.',
 'EBITDA':'Profit from day-to-day business, before interest, tax and accounting write-downs.',
 'contango':'When the price for later delivery is higher than today\'s price. Usually means there is enough metal right now.',
 'backwardation':'When today\'s price is higher than the price for later delivery. Usually means metal is scarce right now.',
 'Monte Carlo':'Running thousands of random "what if" paths to see the likely range of results.',
 'AUC':'Model score: 0.5 is a coin flip, 1.0 is perfect.',
 'LME':'London Metal Exchange: the main world price for copper.',
 'COMEX':'The US copper futures exchange in New York.',
 'SHFE':'Shanghai Futures Exchange: China\'s copper price.',
 'MCX':'Multi Commodity Exchange: India\'s copper price, in rupees.',
 'ICSG':'International Copper Study Group: publishes the official world supply and demand balance.',
 'USGS':'US Geological Survey: publishes mine output and reserves for every country.',
 'cathode':'Refined copper plates, 99.99% pure. The form traded on exchanges.',
 'concentrate':'Crushed ore with about 25–30% copper, shipped to smelters.',
 'blister':'Partly refined copper (about 98–99%) made by a smelter, before final refining.',
 'semis':'Semi-finished copper: rod, wire, tube and sheet, ready for factories.',
 'pass-through':'How much of a cost increase a company can pass on to its customers in higher prices.',
 'TC/RC':'Treatment and refining charges: the fee miners pay smelters. Low fees mean concentrate is scarce.',
 'z-score':'How unusual a number is versus its normal range. Beyond ±3 is rare.',
 'y/y':'Compared with the same time last year.',
 'd/d':'Compared with the previous trading day.',
 'kt':'Thousand tonnes.','Mt':'Million tonnes.',
 'pp':'Percentage points: the plain gap between two percentages (10% to 12% is +2pp).',
 'Comtrade':'The United Nations database of every country\'s imports and exports.'};
const GKEYS=Object.keys(GLOSS).sort((a,b)=>b.length-a.length);
const GRE=new RegExp('(^|[^A-Za-z/])('+GKEYS.map(k=>k.replace(/[.*+?^${}()|[\]\\/]/g,'\\$&')).join('|')+')(?![A-Za-z])');
function glossify(root){if(!root||(typeof LANG!='undefined'&&LANG!='en'))return;const seen=new Set([...root.querySelectorAll('.gl')].map(e=>e.dataset.t));
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{const p=n.parentElement;if(!p||p.closest('script,style,svg,canvas,input,textarea,button,.btn,.gl,.chg,.nb,.nm,.pager,.hstrip,.tape,.lbl,.xtip,.xhero,.xcard,pre,code,select,option,.kbd'))return NodeFilter.FILTER_REJECT;return GRE.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP}});
 const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
 for(const n of nodes){const m=n.nodeValue.match(GRE);if(!m)continue;const t=m[2];if(seen.has(t))continue;
  if(t=='pp'&&!/\d$/.test(n.nodeValue.slice(0,m.index+m[1].length)))continue;if((t=='kt'||t=='Mt')&&!/\d\s?$/.test(n.nodeValue.slice(0,m.index+m[1].length)))continue;
  seen.add(t);const i=m.index+m[1].length,r=n.splitText(i);r.splitText(t.length);const s=document.createElement('span');s.className='gl';s.dataset.t=t;s.textContent=t;r.replaceWith(s)}}
const _go4=go;go=function(id,a){_go4(id,a);const m=MOD[id];if(m&&m._stale){m._stale=false;try{m.resize&&m.resize()}catch(e){}}
 const el=document.getElementById('S_'+id);setTimeout(()=>glossify(el),60);setTimeout(()=>glossify(el),1500)};
const _boot4=boot;boot=function(){_boot4();
 document.querySelectorAll('.nm a[data-go], .mg a[data-go]').forEach(a=>{if(NEWSEC.includes(a.dataset.go)){const t=a.querySelector('b')||a;if(!t.querySelector('.new'))t.insertAdjacentHTML('beforeend','<span class="new">NEW</span>')}});
 const ask=document.querySelector('.hask');if(ask)ask.insertAdjacentHTML('beforebegin',`<button class="thbtn" id="thbtn" aria-label="Switch light or dark mode" title="Light / dark mode"><svg class="moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg><svg class="sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>`);
 document.getElementById('thbtn').onclick=()=>setTheme(ISL()?'dark':'light');
 document.body.insertAdjacentHTML('beforeend',`<button id="toTop" aria-label="Back to top"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button><div class="khint" id="khint">Tip: <kbd>←</kbd><kbd>→</kbd> move between pages · <kbd>Ctrl</kbd><kbd>K</kbd> search · <kbd>H</kbd> home · <kbd>T</kbd> light/dark</div><div id="gltip"></div>`);
 const m=document.getElementById('main'),tt=document.getElementById('toTop');m.addEventListener('scroll',()=>tt.classList.toggle('on',m.scrollTop>600),{passive:true});tt.onclick=()=>m.scrollTo({top:0,behavior:'smooth'});
 const gt=document.getElementById('gltip');document.addEventListener('mouseover',e=>{const g=e.target.closest&&e.target.closest('.gl');if(!g){gt.style.opacity=0;return}gt.innerHTML=`<b>${g.dataset.t}</b>${typeof TT=='function'?TT(GLOSS[g.dataset.t]):GLOSS[g.dataset.t]}`;const r=g.getBoundingClientRect();gt.style.left=Math.min(innerWidth-300,Math.max(8,r.left))+'px';gt.style.top=(r.bottom+8>innerHeight-120?r.top-gt.offsetHeight-8:r.bottom+8)+'px';gt.style.opacity=1});
 document.addEventListener('keydown',e=>{const tg=e.target.tagName;if(/INPUT|TEXTAREA|SELECT/.test(tg)||e.ctrlKey||e.metaKey||e.altKey||document.getElementById('pal').classList.contains('on'))return;const o=ORDER(),i=o.indexOf(cur);
  if(e.key=='ArrowRight'){go(cur=='home'?o[0]:o[Math.min(o.length-1,i+1)])}else if(e.key=='ArrowLeft'){if(i>0)go(o[i-1]);else go('home')}else if(e.key.toLowerCase()=='h'){go('home')}else if(e.key.toLowerCase()=='t'){setTheme(ISL()?'dark':'light')}});
 try{if(!sessionStorage.getItem('ccHint')){setTimeout(()=>{const k=document.getElementById('khint');k.classList.add('on');setTimeout(()=>k.classList.remove('on'),5000)},2500);sessionStorage.setItem('ccHint','1')}}catch(e){}};
