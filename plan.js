/* Private, client-only timetable links. No network calls or credentials. */
(function(g){
  'use strict';
  const kinds=['학습','휴식','기타'];
  const key=b=>JSON.stringify([b.start,b.end,b.title,b.kind]);
  const recorded=b=>b.done||b.result||b.actualMinutes!=null||b.startedAt!=null||b.note;
  function decode(hash){
    const match=/^#plan=([A-Za-z0-9_-]{1,12000})$/.exec(hash);
    if(!match)throw Error('지원하지 않는 일정 링크입니다.');
    const bytes=Uint8Array.from(atob(match[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
    const v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(!Array.isArray(v)||v.length!==3||v[0]!==1||typeof v[1]!=='string'||!Array.isArray(v[2])||v[2].length<1||v[2].length>96)throw Error('일정 링크 형식 오류');
    const blocks=v[2].map(b=>{
      if(!Array.isArray(b)||b.length<4||b.length>5||typeof b[0]!=='string'||typeof b[1]!=='string'||typeof b[2]!=='string'||!b[2].trim()||b[2].length>200||!Number.isInteger(b[3])||!kinds[b[3]]||(b.length===5&&(typeof b[4]!=='string'||b[4].length>500)))throw Error('일정 항목 오류');
      return {start:b[0],end:b[1],title:b[2],kind:kinds[b[3]],goal:b[4]||''};
    });
    return {date:v[1],blocks:Core.parse({format:'study-timetable-daily',version:1,days:[{date:v[1],blocks}]})[v[1]]};
  }
  function prepare(data,plan){
    const previous=data[plan.date]||[], byKey=new Map(previous.map(b=>[key(b),b]));
    const keys=new Set(plan.blocks.map(key));
    if(previous.some(b=>recorded(b)&&!keys.has(key(b))))
      throw Error('이 날짜의 기존 수행 기록과 새 일정이 다릅니다. 기록 보호를 위해 등록하지 않았습니다. 기존 일정을 백업한 후 직접 편집하세요.');
    const blocks=plan.blocks.map(b=>{
      const old=byKey.get(key(b));
      return old?{...b,done:old.done,actualMinutes:old.actualMinutes,result:old.result,note:old.note,startedAt:old.startedAt}:b;
    });
    const replaced=previous.some(b=>!keys.has(key(b)));
    const unchanged=JSON.stringify(previous)===JSON.stringify(blocks);
    return {data:{...data,[plan.date]:blocks},replaced,unchanged};
  }
  g.PlanLink={decode,prepare};
})(globalThis);
