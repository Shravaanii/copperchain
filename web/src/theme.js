// ===== Theme: dark (default) or warm light. Runs before everything else. =====
(function(){let t='dark';try{t=localStorage.getItem('ccTheme')||'dark'}catch(e){}document.documentElement.dataset.theme=t})();
const ISL=()=>document.documentElement.dataset.theme=='light';
// canvas colours: the dark-palette literals are swapped for warm-light equivalents at draw time
const TCMAP={'#6e6e73':'#8b8379','#f5f5f7':'#1f1b17','#f5f2ee':'#1f1b17','#a1a1a6':'#5f5850','#9d978f':'#5f5850','#5d5852':'#8b8379','#ffb27a':'#b0521f','#ffd2ae':'#a8481a','#ffd8b8':'#a8481a','#6aa8ff':'#2667c9','#4cd49a':'#1d8a52','#9b8cff':'#6a55e0','#ff5b4f':'#d23a2c','#ffb547':'#a86d00','#e88a4f':'#b85a28','#050506':'#f4f1ec','#050505':'#f4f1ec','#0a0a0c':'#fbfaf7','#0b0b0d':'#fbfaf7','#111114':'#fbfaf7','#0f0f12':'#fbfaf7','#1d1d22':'#e7e1d8','#26262b':'#e7e1d8','#fff':'#1f1b17','#ffffff':'#1f1b17','#000':'#fbfaf7','#111':'#f4f1ec','#1b120c':'#f6e9de','#ff9a7a':'#c2412b','#7fe0b0':'#1d8a52'};
function TC(c){if(typeof c!='string')return c;if(c.startsWith('var(')){const v=getComputedStyle(document.documentElement).getPropertyValue(c.slice(4,-1).trim()).trim();return v||c}
 if(!ISL())return c;const k=c.toLowerCase().replace(/\s/g,'');if(TCMAP[k])return TCMAP[k];
 const m=k.match(/^rgba\(255,255,255,([\d.]+)\)$/);if(m)return `rgba(60,40,20,${Math.min(.45,+m[1]*1.2).toFixed(3)})`;
 const m2=k.match(/^rgba\((232,138,79|255,178,122|240,154,90),([\d.]+)\)$/);if(m2)return `rgba(184,90,40,${Math.min(1,+m2[2]*1.15).toFixed(3)})`;return c}
const THEME_HOOKS=[];
function setTheme(t){const h=document.documentElement;h.classList.add('thx');h.dataset.theme=t;try{localStorage.setItem('ccTheme',t)}catch(e){}
 THEME_HOOKS.forEach(fn=>{try{fn(t)}catch(e){console.warn(e)}});
 if(typeof MOD!='undefined'){for(const k in MOD){const m=MOD[k];if(!m||!m.ready)continue;if(k==cur){try{m.resize&&m.resize()}catch(e){}}else m._stale=true}}
 dispatchEvent(new Event('resize'));setTimeout(()=>h.classList.remove('thx'),400)}
