const test=require('node:test'), assert=require('node:assert/strict');
require('./core.js');require('./plan.js');
const hash=(date,blocks)=>'#plan='+Buffer.from(JSON.stringify([1,date,blocks])).toString('base64url');
const d='2030-01-01', other='2030-01-02';
const a=['09:00','10:00','예시 학습',0], b=['10:00','10:20','휴식',1];
const decode=(...v)=>PlanLink.decode(hash(d,v));
test('Korean titles and minutes parse',()=>{const p=decode(a,b);assert.equal(p.date,d);assert.equal(p.blocks[0].title,'예시 학습');assert.equal(Core.duration(p.blocks[1]),20)});
test('reject malformed and overlapping schedules',()=>{assert.throws(()=>PlanLink.decode('#plan=bad'));assert.throws(()=>decode(a,['09:45','10:30','겹침',0]));assert.throws(()=>PlanLink.decode(hash('2030-02-30',[a])));assert.throws(()=>decode(['09:00','10:00','x',9]));});
test('new dates are added without touching other dates',()=>{const saved={[other]:decode(a).blocks};const out=PlanLink.prepare(saved,decode(a,b));assert.equal(out.data[d].length,2);assert.deepEqual(out.data[other],saved[other]);assert.equal(saved[d],undefined)});
test('same link preserves completed and active records',()=>{const p=decode(a,b);const old={[d]:p.blocks.map(x=>({...x}))};Object.assign(old[d][0],{done:true,result:'완료',actualMinutes:42,note:'기록',startedAt:12345});const out=PlanLink.prepare(old,p);assert.deepEqual(out.data,old);assert.equal(out.unchanged,true)});
test('unrecorded blocks can be replaced without destroying matched records',()=>{const p=decode(a,b);const old={[d]:p.blocks.map(x=>({...x}))};Object.assign(old[d][0],{actualMinutes:15,result:'부분 완료'});const out=PlanLink.prepare(old,decode(a,['10:00','10:30','새 휴식',1]));assert.equal(out.replaced,true);assert.equal(out.data[d][0].actualMinutes,15)});
test('reject deletion of records or in-progress timers',()=>{for(const record of [{done:true},{note:'메모'},{actualMinutes:0},{result:'미수행'},{startedAt:12345}]){const p=decode(a,b);const old={[d]:p.blocks.map(x=>({...x}))};Object.assign(old[d][0],record);assert.throws(()=>PlanLink.prepare(old,decode(b)));assert.equal(old[d].length,2)}})
