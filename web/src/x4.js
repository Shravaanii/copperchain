// ===================== 11/10 · 4. ASK COPPERCHAIN (AI analyst, text-to-SQL) =====================
const SQLJS='https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/';
let CCDB=null,CCDBP=null,SAMPLE=null;(async()=>{try{if(window.claude&&claude.use)SAMPLE=await claude.use('sample')}catch(e){}})();
function loadDB(){if(CCDBP)return CCDBP;CCDBP=(async()=>{
 const boot=async()=>{const opt=window.SQLJS_WASM_B64?{wasmBinary:Uint8Array.from(atob(window.SQLJS_WASM_B64),c=>c.charCodeAt(0)).buffer}:{locateFile:f=>SQLJS+f};const SQL=await initSqlJs(opt);
  const bin=Uint8Array.from(atob(window.CCDB64),c=>c.charCodeAt(0));let buf;
  if(window.DecompressionStream){const ds=new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));buf=new Uint8Array(await new Response(ds).arrayBuffer())}else throw new Error('This browser is too old to open the database');
  CCDB=new SQL.Database(buf);return CCDB};
 if(typeof initSqlJs=='function')return boot();
 await new Promise((res,rej)=>{const s=document.createElement('script');s.src=SQLJS+'sql-wasm.js';s.onload=res;s.onerror=()=>rej(new Error('Could not load the SQL engine'));document.head.appendChild(s)});return boot()})();
 CCDBP.catch(()=>{CCDBP=null});return CCDBP}
function runSQL(q){q=String(q||'').trim().replace(/;+\s*$/,'');if(!/^(select|with)\b/i.test(q)||/;\s*\S/.test(q)||/\b(insert|update|delete|drop|alter|create|attach|pragma|replace)\b/i.test(q))throw new Error('Only a single read-only SELECT query is allowed.');const r=CCDB.exec(q);if(!r.length)return {columns:[],rows:[]};return {columns:r[0].columns,rows:r[0].values}}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtCell=v=>typeof v=='number'?(Math.abs(v)>=1000?f(v,0):Number.isInteger(v)?v:f(v,2)):esc(v);
const ASK_EX=['Which countries supplied India\'s refined copper in FY2026, and what share did each have?','How did India\'s monthly copper rod imports from the UAE change after February 2026?','Rank the Indian companies by EBITDA margin in their latest quarter.','How has India\'s copper import bill by stage changed from FY2019 to FY2026?','In which months did the rupee copper price rise the most year on year?','Which stage of India\'s copper imports is most concentrated, and how has that changed since FY2020?'];
const ASK_SYS=()=>`You are "Ask CopperChain", a careful data analyst for India's copper value chain. Answer the user's question using ONLY data you retrieve with the run_sql tool (SQLite). Never invent numbers.

DATABASE SCHEMA (SQLite):
${window.CCSCHEMA}

KEY FACTS ABOUT THE DATA:
- fact_trade_monthly: India's monthly trade from UN Comtrade, Apr 2018 to Aug 2026. flow is 'import' or 'export'. value_usd_mn = US$ millions. quantity is in kg (divide by 1e6 for kilotonnes).
- Join country names via dim_country (country_id). HS codes map to chain stages via dim_product.chain_stage: ore_concentrate (2603), anode_blister (7402), refined (7403), scrap (7404), semi_fabricated (7407, 7408, 7409, 7411, 7413).
- Indian fiscal year FY2026 = Apr 2025 to Mar 2026. dim_date maps month_date to fiscal_year and fiscal_quarter. Views ending in _fy are already by fiscal year.
- Prefer the ready-made views (v_supplier_share_fy, v_supplier_hhi_fy, v_import_stage_fy, v_company_quarter, v_price_monthly, v_rod_uae_monthly) when they fit.
- month_date is text 'YYYY-MM-01'. FY2027 is incomplete (data to Aug 2026).
- Company figures are ₹ crore, from quarterly filings. ebitda_margin_pct is a percentage.

RULES:
1. Run as few queries as needed (usually 1–3). Use LIMIT for long lists. Only SELECT queries.
2. If a query errors, fix it and retry once or twice.
3. Make your FINAL query return the table that best answers the question (2–20 rows, clear column names with units), because it is shown to the user as a table and chart.
4. Then reply in plain, simple English: 2–5 short sentences with the key numbers, and note any data limits (incomplete year, small sample). Do not use markdown tables. You may use **bold** for key numbers.${(typeof LANG!='undefined'&&LANG!='en')?`\n5. Write the final answer in ${LANGS[LANG].name}, in simple words. Keep numbers, units and SQL as they are.`:''}`;
MOD.ask={init(el){el.innerHTML=head('Insights · AI analyst','Ask','CopperChain','Ask a question in plain English. An AI agent writes SQL, runs it on the real CopperChain database inside your browser, and answers with the numbers, the query it used, a table and a chart.')+`
 <div class="card"><div style="display:flex;gap:10px"><input id="akQ" placeholder="e.g. Which countries supplied India's refined copper in FY2026?" style="flex:1;background:#060607;border:1px solid var(--line2);border-radius:12px;color:var(--ink);padding:14px 16px;font:15px Inter"><span class="btn" id="akGo" style="background:var(--cu);color:#140700;border-color:var(--cu);font-weight:600;padding:0 22px;display:flex;align-items:center">Ask →</span></div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px" id="akEx">${ASK_EX.map(q=>`<span class="btn" style="font-size:12px">${esc(q)}</span>`).join('')}</div>
  <div class="note" id="akStat">Loading the database (36,909 trade rows, 18 tables, 18 views)…</div></div>
 <div id="akOut"></div>
 <div class="card" style="margin-top:12px"><div class="ct"><h3>SQL console · run your own query</h3><div class="r"><span class="mu" style="font-size:11.5px">Read-only · SQLite · runs in your browser</span></div></div>
  <textarea id="akSQL" spellcheck="false" style="width:100%;height:110px;background:#060607;border:1px solid var(--line2);border-radius:10px;color:#ffd2ae;padding:12px;font:13px 'JetBrains Mono'">SELECT chain_stage, ROUND(value_usd_mn,1) AS import_usd_mn, ROUND(kilotonnes,1) AS kt
FROM v_import_stage_fy WHERE fiscal_year = 2026 ORDER BY import_usd_mn DESC;</textarea>
  <div style="display:flex;gap:8px;margin-top:8px"><span class="btn" id="akRun">Run query</span><span class="btn" id="akSch">Show schema</span></div><div id="akRes" style="margin-top:10px"></div></div>
 <div class="card" style="margin-top:12px"><div class="ct"><h3>How it works</h3></div><div class="g" style="grid-template-columns:repeat(4,1fr)">${[['1 · Understand','Your question and the database layout go to an AI model with strict rules: use only data it looks up, never guess.'],['2 · Query','The model writes SQL. It runs on a real copy of the CopperChain database inside your browser (SQLite in WebAssembly), so the data never leaves your device.'],['3 · Check','Only read-only SELECT queries are allowed. Errors go back to the model so it can fix its own SQL.'],['4 · Answer','The final query becomes a table and chart; the answer cites the numbers. Every SQL step is shown, so you can verify it.']].map(s=>`<div class="card" style="background:var(--p2);padding:14px"><b style="font-size:13.5px">${s[0]}</b><div class="mu" style="font-size:12.5px;line-height:1.5;margin-top:6px">${s[1]}</div></div>`).join('')}</div>
  <div class="note" id="akMode"></div></div>`;
 loadDB().then(()=>{$('#akStat').textContent=SAMPLE?'Ready. Ask anything about India\'s copper trade, prices, suppliers or companies.':'Database ready. The AI analyst is not available in this view; use the SQL console below.';this.console()}).catch(e=>{$('#akStat').textContent='Could not load the database: '+e.message});
 $('#akGo').onclick=()=>this.ask($('#akQ').value);$('#akQ').onkeydown=e=>{if(e.key=='Enter')this.ask($('#akQ').value)};
 $$('#akEx .btn').forEach((b,i)=>b.onclick=()=>{$('#akQ').value=b.textContent;this.ask(LANG=='en'||AI_MODE()=='offline'?ASK_EX[i]:b.textContent)});
 $('#akRun').onclick=()=>this.console();$('#akSch').onclick=()=>{$('#akRes').innerHTML=`<pre style="white-space:pre-wrap;font:12px 'JetBrains Mono';color:var(--mut);max-height:320px;overflow:auto">${esc(window.CCSCHEMA)}</pre>`}},
 console(){if(!CCDB)return;try{const r=runSQL($('#akSQL').value);$('#akRes').innerHTML=this.table(r)+`<div id="akRC" style="height:220px;margin-top:10px"><canvas></canvas></div>`;this.chart(r,$('#akRC canvas'))}catch(e){$('#akRes').innerHTML=`<div class="neg" style="font:12.5px 'JetBrains Mono'">${esc(e.message)}</div>`}},
 table(r){if(!r.columns.length)return '<div class="mu">No rows.</div>';return `<div style="overflow:auto;max-height:340px"><table><thead><tr>${r.columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.slice(0,200).map(row=>`<tr>${row.map(v=>`<td class="${typeof v=='number'?'num':''}">${fmtCell(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${r.rows.length>200?`<div class="note">Showing 200 of ${r.rows.length} rows.</div>`:''}`},
 chart(r,cv){if(!cv||!r.rows.length||r.columns.length<2)return cv&&cv.parentElement.remove();const ni=r.columns.map((_,i)=>r.rows.every(x=>typeof x[i]=='number'||x[i]==null));const vi=ni.findIndex((n,i)=>n&&i>0);if(vi<0)return cv.parentElement.remove();const li=ni.findIndex(n=>!n);const labels=r.rows.map(x=>String(li>=0?x[li]:x[0]));const v=r.rows.map(x=>x[vi]);
  const isTime=/^\d{4}(-\d{2})?/.test(labels[0])&&r.rows.length>6;if(isTime){lineChart(cv,{labels,series:[{v,c:'#ffb27a',fill:'rgba(232,138,79,.2)'}],every:Math.ceil(labels.length/8),fx:m=>m.slice(0,7),tag:false,hover:i=>`<b>${esc(labels[i])}</b><br>${esc(r.columns[vi])}: ${fmtCell(v[i])}`});return}
  const box=cv.parentElement;box.style.height='auto';box.innerHTML=`<div class="h" style="margin-bottom:6px">${esc(r.columns[vi])}</div>`+bars(r.rows.slice(0,15).map((x,i)=>[esc(labels[i]),v[i]||0]),{fmt:x=>fmtCell(x)})},
 async askClaude(q){q=(q||'').trim();if(!q)return;const out=$('#akOut');if(!SAMPLE){out.innerHTML=`<div class="card" style="margin-top:12px"><div class="mu">The AI analyst needs Claude access, which this view doesn't have. You can still run SQL in the console below.</div></div>`;return}
  try{await loadDB()}catch(e){return}
  if(this.ctrl)this.ctrl.abort();this.ctrl=new AbortController();const steps=[];let last=null;
  out.innerHTML=`<div class="card" style="margin-top:12px"><div class="ct"><h3>${esc(q)}</h3><div class="r"><span class="tag amb" id="akSt">Thinking…</span></div></div><div id="akSteps"></div><div id="akAns" style="font-size:15px;line-height:1.65;margin-top:10px"></div><div id="akTab"></div><div id="akCh" style="height:240px;margin-top:12px"><canvas></canvas></div></div>`;
  const drawSteps=()=>{$('#akSteps').innerHTML=steps.map((s,i)=>`<details ${i==steps.length-1?'open':''} style="border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin-bottom:6px;background:#060607"><summary style="cursor:pointer;font-size:12.5px;color:var(--mut)">Step ${i+1} · SQL query ${s.err?'<span class="neg">· error, retrying</span>':`· ${s.n} rows`}</summary><pre style="white-space:pre-wrap;font:12px 'JetBrains Mono';color:#ffd2ae;margin:8px 0 0">${esc(s.q)}</pre>${s.err?`<div class="neg" style="font:12px 'JetBrains Mono';margin-top:4px">${esc(s.err)}</div>`:''}</details>`).join('')};
  const tools=[{name:'run_sql',description:'Run ONE read-only SQLite SELECT query on the CopperChain database and get back columns and up to 60 rows.',inputSchema:{type:'object',properties:{query:{type:'string',description:'A single SQLite SELECT (or WITH) query'}},required:['query']},execute:({query})=>{try{const r=runSQL(query);last=r;steps.push({q:query,n:r.rows.length});drawSteps();return {columns:r.columns,rows:r.rows.slice(0,60),row_count:r.rows.length}}catch(e){steps.push({q:query,err:e.message});drawSteps();throw e}}}];
  try{const res=await SAMPLE([{role:'user',content:ASK_SYS()+'\n\nQUESTION: '+q}],{tools,signal:this.ctrl.signal,cache:false,modelTier:'default',onText:({text})=>{const a=$('#akAns');if(a)a.innerHTML=esc(text).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>')}});
   $('#akAns').innerHTML=esc(res.text).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');$('#akSt').className='tag grn';$('#akSt').textContent=`Answered · ${steps.filter(s=>!s.err).length} quer${steps.filter(s=>!s.err).length==1?'y':'ies'}`;
   if(last){$('#akTab').innerHTML=`<div class="h" style="margin:14px 0 6px">Result of the final query</div>`+this.table(last);this.chart(last,$('#akCh canvas'))}else $('#akCh').remove()}
  catch(e){if(e&&e.name=='AbortError')return;$('#akSt').className='tag red';$('#akSt').textContent=e.code=='rate_limited'?'Busy, try again in a minute':'Could not answer';$('#akAns').innerHTML=`<span class="mu">${esc(e.code=='not_granted'?'AI access was not granted for this page.':(e.message||'Something went wrong.'))}</span>`;$('#akCh').remove()}}};
