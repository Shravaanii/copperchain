// Local test: mocks the AI provider and checks the worker's validation, CORS and forwarding.
import worker from './ask-worker.js';
let sent=null;
globalThis.fetch=async(url,init)=>{sent={url,body:JSON.parse(init.body),auth:init.headers.authorization};return new Response(JSON.stringify({choices:[{message:{role:'assistant',content:null,tool_calls:[{id:'c1',type:'function',function:{name:'run_sql',arguments:'{"query":"SELECT 1"}'}}]}}]}),{status:200})};
const env={API_KEY:'test-key',ALLOWED_ORIGINS:'https://shravaanii.github.io'};
const R=(o)=>new Request('https://w.dev',{method:'POST',headers:{'content-type':'application/json',Origin:o.origin||'https://shravaanii.github.io','CF-Connecting-IP':o.ip||'1.1.1.1'},body:o.body});
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' · '+m);if(!c)process.exitCode=1};
const body=JSON.stringify({messages:[{role:'system',content:'s'},{role:'user',content:'q'}],tools:[{type:'function',function:{name:'run_sql',parameters:{}}},{type:'function',function:{name:'evil',parameters:{}}}]});
let r=await worker.fetch(R({body}),env);ok(r.status==200,'forwards a valid request');
ok(sent.auth=='Bearer test-key','adds secret key server-side');ok(sent.body.tools.length==1&&sent.body.tools[0].function.name=='run_sql','strips any tool except run_sql');ok(sent.body.model=='openai/gpt-oss-120b','forces the configured model');
ok(r.headers.get('Access-Control-Allow-Origin')=='https://shravaanii.github.io','CORS allows the site');
r=await worker.fetch(R({body,origin:'https://evil.example'}),env);ok(r.status==403,'blocks other websites');
r=await worker.fetch(R({body:'not json'}),env);ok(r.status==400,'rejects bad JSON');
r=await worker.fetch(R({body:JSON.stringify({messages:[{role:'hacker',content:'x'}]})}),env);ok(r.status==400,'rejects unknown roles');
let last;for(let i=0;i<14;i++)last=await worker.fetch(R({body,ip:'9.9.9.9'}),env);ok(last.status==429,'rate-limits one visitor');
r=await worker.fetch(R({body}),{ALLOWED_ORIGINS:'*'});ok(r.status==500,'explains a missing key');
r=await worker.fetch(new Request('https://w.dev',{method:'OPTIONS',headers:{Origin:'https://shravaanii.github.io'}}),env);ok(r.status==204,'answers browser pre-flight');
