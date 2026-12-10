// ===== Languages: English + 11 translations of menus, headings, explanations and key text =====
const LANGS={en:{name:'English',label:'English',f:''},hi:{name:'Hindi',label:'हिन्दी',f:'Noto+Sans+Devanagari:wght@400;600;700'},zh:{name:'Simplified Chinese',label:'中文',f:'Noto+Sans+SC:wght@400;600;700'},ja:{name:'Japanese',label:'日本語',f:'Noto+Sans+JP:wght@400;600;700'},
 es:{name:'Spanish',label:'Español',f:''},fr:{name:'French',label:'Français',f:''},de:{name:'German',label:'Deutsch',f:''},pt:{name:'Portuguese',label:'Português',f:''},ar:{name:'Arabic',label:'العربية',f:'Noto+Sans+Arabic:wght@400;600;700',rtl:1},
 ko:{name:'Korean',label:'한국어',f:'Noto+Sans+KR:wght@400;600;700'},id:{name:'Indonesian',label:'Bahasa Indonesia',f:''},ru:{name:'Russian',label:'Русский',f:''}};
let LANG=(()=>{let l='en';try{l=localStorage.getItem('ccLang')||'en'}catch(e){}return LANGS[l]?l:'en'})();
const I18N=window.I18N||{};
const T_ORIG=new WeakMap(),T_SET=new WeakMap();
const T_SKIP='script,style,code,pre,textarea,input,select,.num,.mo,.kbd,#gltip,.lbl small,.hv,.hpk,.hpv,.big2,td.num';
function trs(s){if(LANG=='en'||s==null)return null;const d=I18N[LANG];if(!d)return null;const k=s.replace(/\s+/g,' ').trim();return k&&d[k]!=null?d[k]:null}
function TT(s){const t=trs(s);return t==null?s:t.replace('|','')}
function trNode(n){const cur=n.nodeValue;let o=T_ORIG.get(n);if(o==null||cur!==T_SET.get(n)){o=cur;T_ORIG.set(n,o)}
 if(LANG=='en'){if(cur!==o){n.nodeValue=o}T_SET.set(n,o);return}
 const t=trs(o);const nv=t==null?o:o.replace(o.trim(),t.replace('|',''));if(nv!==cur)n.nodeValue=nv;T_SET.set(n,nv)}
function trHeads(root){// headings with an <em> accent: dictionary value "plain|accent"
 root.querySelectorAll('.sh h1, .xh2, #S_home h1, #S_home h2').forEach(h=>{if(!h.dataset.en)h.dataset.en=h.innerHTML;const em=h.querySelector('em');
  if(LANG=='en'){if(h.innerHTML!==h.dataset.en)h.innerHTML=h.dataset.en;return}
  const tmp=document.createElement('div');tmp.innerHTML=h.dataset.en;const key=tmp.textContent.replace(/\s+/g,' ').trim(),t=trs(key);if(t==null)return;
  const e0=tmp.querySelector('em');if(t.includes('|')&&e0){const [a,b]=t.split('|');h.innerHTML=`${a}${/<br/i.test(h.dataset.en)?'<br>':' '}<em class="${e0.className}">${b}</em>`}else h.innerHTML=e0?`<em class="${e0.className}" style="font-style:inherit">${t.replace('|','')}</em>`:t.replace('|','')})}
function trTree(root){if(!root)return;trHeads(root);
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{if(!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;const p=n.parentElement;if(!p||p.closest(T_SKIP)||p.closest('[data-en]'))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT}});
 const ns=[];while(w.nextNode())ns.push(w.currentNode);ns.forEach(trNode);
 root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(e=>['placeholder','title','aria-label'].forEach(a=>{if(!e.hasAttribute(a))return;const k='en'+a.replace('-','');if(e.dataset[k]==null)e.dataset[k]=e.getAttribute(a);const t=trs(e.dataset[k]);e.setAttribute(a,LANG=='en'||t==null?e.dataset[k]:t.replace('|',''))}))}
let T_Q=new Set(),T_RAF=0;
const T_MO=new MutationObserver(ms=>{if(LANG=='en')return;for(const m of ms){if(m.type=='characterData'){if(m.target.nodeValue!==T_SET.get(m.target))T_Q.add(m.target.parentElement)}else m.addedNodes.forEach(n=>T_Q.add(n.nodeType==1?n:n.parentElement))}
 if(!T_RAF)T_RAF=requestAnimationFrame(()=>{T_RAF=0;const q=[...T_Q];T_Q.clear();T_MO.disconnect();q.forEach(e=>e&&e.isConnected&&trTree(e));T_MO.observe(document.body,{childList:true,subtree:true,characterData:true})})});
function langFont(){const L=LANGS[LANG];if(L.f&&!document.getElementById('lf_'+LANG)){const l=document.createElement('link');l.id='lf_'+LANG;l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+L.f+'&display=swap';document.head.appendChild(l)}
 document.documentElement.lang=LANG;document.documentElement.classList.toggle('rtl',!!L.rtl)}
function setLang(l){if(!LANGS[l])return;LANG=l;if(l!='en')document.querySelectorAll('.gl').forEach(s=>{const p=s.parentNode;s.replaceWith(s.textContent);p&&p.normalize()});try{localStorage.setItem('ccLang',l)}catch(e){}langFont();T_MO.disconnect();trTree(document.body);if(l!='en')T_MO.observe(document.body,{childList:true,subtree:true,characterData:true});
 const b=document.getElementById('lgbtn');if(b)b.querySelector('b').textContent=l.toUpperCase();document.querySelectorAll('#lgmenu a').forEach(a=>a.classList.toggle('on',a.dataset.l==l));
 if(typeof MOD!='undefined'&&MOD[cur]&&MOD[cur].resize)try{MOD[cur].resize()}catch(e){}}
(function(){const _b=boot;boot=function(){_b();const th=document.getElementById('thbtn');if(th)th.insertAdjacentHTML('beforebegin',`<div class="lgw"><button class="lgbtn" id="lgbtn" aria-label="Language" title="Language"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.8 3.9 6 3.9 9.5s-1.3 6.7-3.9 9.5c-2.6-2.8-3.9-6-3.9-9.5s1.3-6.7 3.9-9.5z"/></svg><b>${LANG.toUpperCase()}</b></button><div class="lgmenu" id="lgmenu">${Object.entries(LANGS).map(([k,v])=>`<a data-l="${k}" class="${k==LANG?'on':''}"><span>${v.label}</span><small>${v.name}</small></a>`).join('')}<div class="lgnote">Menus, headings and explanations are translated. Some data notes, news and source names stay in English.</div></div></div>`);
 const bt=document.getElementById('lgbtn'),mn=document.getElementById('lgmenu');bt.onclick=e=>{e.stopPropagation();mn.classList.toggle('on')};document.addEventListener('click',e=>{if(!e.target.closest('.lgw'))mn.classList.remove('on')});
 mn.querySelectorAll('a').forEach(a=>a.onclick=()=>{setLang(a.dataset.l);mn.classList.remove('on')});
 if(LANG!='en')setTimeout(()=>setLang(LANG),0)}})();
