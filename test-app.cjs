const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const key='study-timetable-pwa-v1', date='2030-01-01';
const link=blocks=>'#plan='+Buffer.from(JSON.stringify([1,date,blocks])).toString('base64url');
const a=['09:00','10:00','예시 학습',0],b=['10:00','10:20','휴식',1];
const pack=days=>({format:'study-timetable-daily',version:1,days});
const base={date:'2030-01-02',blocks:[{start:'08:00',end:'09:00',title:'이전 기록',kind:'학습',done:true}]};
function harness(hash,stored,approve=true,failSave=false){
 const nodes=new Map(), dialogs=[],storage=new Map([[key,JSON.stringify(stored)]]), listeners={};
 function node(){return {children:[],value:'',textContent:'',style:{},classList:{toggle(){}},append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(){}}}
 const ctx={TextDecoder,Uint8Array,atob,Date,JSON,URL,console,location:{hash,pathname:'/StudyTimetable/',search:'',origin:'https://example.com',href:'https://example.com/StudyTimetable/'+hash},history:{replaceState(){ctx.location.hash=''}},navigator:{},isSecureContext:false,confirm(s){dialogs.push(s);return approve},alert(s){dialogs.push(s)},document:{getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},createElement:node,querySelectorAll(){return []},addEventListener(){}},localStorage:{getItem(k){return storage.get(k)||null},setItem(k,v){if(failSave)throw Error('quota exceeded');storage.set(k,v)}},setInterval(){},setTimeout(){},addEventListener(n,f){listeners[n]=f}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['core.js','plan.js','app.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+file,'utf8'),ctx,{filename:file});
 return {ctx,dialogs,status:()=>nodes.get('status')?.textContent||'',day:()=>nodes.get('day').value,stored:()=>JSON.parse(storage.get(key)),open(hash){ctx.location.hash=hash;listeners.hashchange()}};
}
test('end-to-end client registration, clears fragment, retains other day',()=>{const h=harness(link([a,b]),pack([base]));assert.equal(h.ctx.location.hash,'');assert.equal(h.day(),date);assert.match(h.status(),/등록 완료/);assert.equal(h.stored().days.length,2);assert.equal(h.stored().days[1].blocks[0].done,true)});
test('cancel preserves stored data; repeat does not change records',()=>{const old=pack([base]);let h=harness(link([a,b]),old,false);assert.deepEqual(h.stored(),old);h=harness(link([a,b]),old);const saved=h.stored();saved.days[0].blocks[0].done=true;saved.days[0].blocks[0].result='완료';saved.days[0].blocks[0].actualMinutes=42;h=harness(link([a,b]),saved);assert.deepEqual(h.stored(),saved);assert.match(h.status(),/이미 등록/);h.open(link([b]));assert.deepEqual(h.stored(),saved);assert.match(h.dialogs.at(-1),/기록 보호/)});
test('storage write failure does not report success',()=>{const h=harness(link([a,b]),pack([base]),true,true);assert.equal(h.stored().days.length,1);assert.match(h.dialogs.at(-1),/quota exceeded/);assert.doesNotMatch(h.status(),/등록 완료/)});
