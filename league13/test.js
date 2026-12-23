async function suite(){
 const ok=(v,msg)=>{if(!v)throw Error(msg)},eq=(a,b)=>ok(same(a,b),JSON.stringify([a,b]));
 const turn=(n=8,m=3,cards=[],k=0)=>({phase:'turn',count:n,faces:Array(m).fill('cryo').concat(Array(n-m).fill('geo')),active:0,hp:[6,10,12],energy:0,blocked:false,cards:cards.map((id,i)=>({x:730+i*85,y:1030,id})),buttons:[[0],[k],[0]],panel:[k],edge:[k],end:{x:80,y:470}});
 const pick={phase:'pick',hp:[11,10,12]},confirm={x:960,y:960},over={phase:'over'},wait={phase:'wait',active:0};
 const dice=Array.from({length:8},(_,i)=>({name:i===0?'geo':i===4?'omni':'cryo',x:500+300*(i%4),y:i<4?340:670}));
 const roll={phase:'roll',dice,confirm},open={phase:'mulligan',cards:[330010,311302,312023,333029,332004].map((id,i)=>({id,x:400+250*i,y:400})),confirm};
 eq(orderedDice([...dice].reverse()),dice);eq(orderedDice(dice.slice(1)),null);eq(orderedDice([...dice.slice(1),dice[1]]),null);
 eq(plan(pick,startState()).idx,0);eq(plan({...pick,hp:[0,7,6]},{...startState(),round:1}).idx,1);
 eq(plan(open,startState()).indices,[4]);eq(plan(roll,{...startState(),active:0}).indices,[0]);
 eq(plan(turn(8,1),startState()).action,3);eq(plan(turn(),startState()).action,4);eq(plan({...turn(),energy:2},startState()).action,5);
 eq(plan(turn(8,0),startState()).kind,'switch');eq(plan(turn(2,1),startState()).kind,'end');
 const repeat=(f,n=2)=>Array(n).fill(f);
 async function trace(seq,opts={}){
  const boot=[...repeat(open,3),...repeat(pick),{...pick,marked:0,ready:true},...repeat(roll,4)];
  if(!opts.raw)seq=boot.concat(seq);
  let t=1,pos=0,clicks=[],notes=[],pressed=false,released=0,err='',permit=1;
  try{await pilot({specialChallenge:opts.specialChallenge,fan:opts.fan,sleep:async n=>{t+=n;if(opts.cut&&pressed)permit=0},now:()=>t,permit:()=>permit,
   capture:()=>{if(opts.fan)t+=900;if(pos-boot.length===opts.blur)permit=0;if(pos-boot.length===opts.late)t+=9900;let f=seq[pos++]||{phase:'unknown'};return {...f}},note:x=>notes.push(x),move:()=>{},down:()=>{pressed=true},up:()=>{pressed=false;released++},click:(x,y)=>{clicks.push([x,y]);if(opts.fail&&pos>boot.length)throw Error('failure')}})}catch(e){err=e.message}
  ok(!pressed,'mouse stuck');return {clicks:opts.raw?clicks:clicks.slice(6),err,notes,released};
 }
 const skill=turn(),sel=turn(8,3,[],55),end=turn(2,0),end2={phase:'endDialog',confirm:{x:302,y:540}};
 const match=await trace([...repeat(open,3),...repeat(pick),{...pick,marked:0,ready:true},...repeat(roll,4),...repeat(skill),...repeat(sel),...repeat(wait),...repeat(end),end2,...repeat(wait),...repeat(roll,4),...repeat(turn(8,3,[311302])),...repeat({phase:'expand',cards:[{id:311302,x:960,y:850}]}),...repeat({phase:'target',id:311302}),...repeat({phase:'play',id:311302,marked:0,confirm}),...repeat(turn(5,3,[332059]),3),...repeat(turn(5,3,[332059],55)),over],{raw:true});
 eq(match.err,'');eq(match.clicks,[[1400,400],[960,960],[750,775],[1822,960],[500,340],[960,960],[1720,960],[1720,960],[80,470],[302,540],[500,340],[960,960],[960,1030],[750,775],[960,960],[572,552],[1720,960],[1720,960]]);eq(match.released,1);
 for(const [seq,opt,n] of [[repeat(skill,10),{},1],[repeat(skill),{blur:1},0],[repeat(skill),{fail:1},1],[repeat(skill),{late:1},0],[repeat({phase:'unknown'}),{},0],[repeat({phase:'modal',confirm}),{},0],[repeat(open,10),{raw:true},2],[repeat(skill,10),{raw:true},0],[repeat(pick,10),{raw:true},0],[[...repeat(pick),{...pick,marked:0,ready:true},...repeat(roll,2),{...roll,dice:dice.slice(1)},roll],{raw:true},0],[[...repeat(skill),{phase:'blocked'}],{},1]]){
  let z=await trace(seq,opt);ok(z.err&&z.clicks.length===n,'negative '+JSON.stringify(z));
 }
 const tuning=[...repeat(turn(8,1,[332059])),...repeat({phase:'expand',cards:[{id:332059,x:880,y:860}]}),...repeat({phase:'tune',confirm}),over];
 let z=await trace(tuning);eq(z.err,'');eq(z.released,1);eq(z.clicks.length,2);
 z=await trace(tuning,{cut:true});ok(z.err.length&&z.released===1&&z.clicks.length===1,'cancel drag');
 const sw=turn(8,0),preview={...sw,buttons:[[0],[0],[80]]};const panel=switchPanel('将所选角色切换为出战角色','切换角色',1);
 z=await trace([...repeat(sw),preview,{...panel,marked:2},over]);eq(z.clicks.length,2);ok(z.err,'wrong switch');
 z=await trace([...repeat(sw),preview,panel,{...panel,marked:0},over]);eq(z.clicks.length,2);ok(z.err,'unstable switch');
 z=await trace([...repeat(sw),preview,...repeat(panel),over]);eq(z.err,'');eq(z.clicks,[[960,775],[1820,960],[1820,960]]);
 z=await trace([...repeat(skill),...repeat(sel),...repeat(wait),...repeat(skill,8),over]);eq(z.clicks.length,2);
 z=await trace([...tuning.slice(0,2),...repeat({phase:'expand',cards:[{id:332059,x:880,y:1085}]})]);ok(z.err.includes('坐标')&&z.released===0,'outside');
 const wrong=await trace([...repeat(turn(8,3,[311302])),...repeat({phase:'expand',cards:[{id:311302,x:960,y:850}]}),...repeat({phase:'play',id:311302,marked:1,confirm})]);
 ok(wrong.err.includes('对象')&&wrong.clicks.length===1,'wrong role');
 const incomplete={...open,cards:open.cards.slice(1)};
 eq(plan(incomplete,startState()),null);
 eq((await trace([...repeat(incomplete),over],{raw:true})).clicks,[]);
 const broken=await trace([open,{phase:'unknown'},open,over],{raw:true,fan:true});
 eq(broken.clicks,[]);
 const delayed=await trace([...repeat({...skill,energy:2}),{phase:'unknown'},...repeat({phase:'skillDialog',action:5}),over]);
 eq(delayed.err,'');eq(delayed.clicks,[[1820,960],[1820,960]]);
 const mismatch=await trace([...repeat(skill),...repeat({phase:'skillDialog',action:3})]);ok(mismatch.err&&mismatch.clicks.length===1,'wrong skill');
 const forced=await trace([...repeat({...pick,hp:[0,10,12],marked:1,ready:true}),over]);eq(forced.clicks,[[1822,960]]);
 const retry=await trace([...repeat(end,5),end2,over]);eq(retry.clicks,[[80,470],[80,470],[302,540]]);
 const delay={phase:'unknown'};
 const retryDelayed=await trace([...repeat(end,5),delay,...repeat(end,2),end2,over]);
 eq(retryDelayed.err,'');eq(retryDelayed.clicks,[[80,470],[80,470],[302,540]]);
 const afterUnknown=await trace([end,end,...repeat(delay,5),end2,over]);
 eq(afterUnknown.err,'');eq(afterUnknown.clicks,[[80,470],[302,540]]);
 const secondFailure=await trace([end,end,delay,end,end,delay,...repeat(end,8)]);
 ok(secondFailure.err.includes('回合结束'),'missing confirmation');eq(secondFailure.clicks,[[80,470],[80,470],[80,470]]);
 const withoutInput=await trace([end,end,delay,end,delay,{phase:'modal',confirm},over]);
 ok(withoutInput.err,'unrelated modal');eq(withoutInput.clicks,[[80,470]]);
 const lateResult=await trace([...repeat(end),...repeat({phase:'unknown'},4),over]);eq(lateResult.err,'');eq(lateResult.clicks,[[80,470]]);
 const never=await trace([...repeat(end),...repeat({phase:'unknown'},8)]);ok(never.err.includes('回合结束'),'unknown end');eq(never.clicks,[[80,470]]);
 const changed=await trace([...repeat(end,2),turn(1,0),over]);eq(changed.clicks.length,1);ok(changed.err,'changed end');
 const liveRoll={...roll,dice:dice.map((q,i)=>({...q,x:624+224*(i%4),y:i<4?406:654}))};
 const fan={phase:'expand',cards:[{id:330010,x:960,y:895}]};
 // Full pilot path: burst, damage, early switch, then attack on the new role.
 const burst={...turn(),active:1,hp:[0,10,12],energy:2,faces:Array(8).fill('omni')};
 const hit={...turn(5),active:1,hp:[0,7,12],faces:Array(5).fill('omni')};
 const fresh={...turn(3),active:2,hp:[0,7,8],faces:Array(3).fill('omni')};
 const empty={phase:'expand',cards:[]},read=f=>[...repeat(f),empty,f];
 const rollFrames=[...repeat(liveRoll),{phase:'mask',mask:0,confirm},{phase:'mask',mask:1,confirm}];
 const advance=[...repeat(end),end2,...repeat(wait),...rollFrames];
 const beforeSwitch=[...repeat(open,3),...repeat(pick),{phase:'pickConfirm',ready:true,marked:0},...rollFrames,...advance,...advance,...advance,...read(burst),...repeat({phase:'skillDialog',action:5}),...read(hit)];
 const afterSwitch=[{...hit,buttons:[[0],[0],[80]]},...repeat({...panel,marked:2}),...read(fresh),...repeat({phase:'skillDialog',action:4}),over];
 const special=await trace([...beforeSwitch,...afterSwitch],{raw:true,fan:true,specialChallenge:true});
 ok(!special.err,JSON.stringify(special));eq(special.notes.filter(t=>t.includes('提前分摊')).length,1);
 eq(special.clicks.slice(-7),[[1170,775],[1820,960],[1820,960],[960,995],[572,552],[1720,960],[1720,960]]);
 const normal=await trace([...beforeSwitch,...repeat({phase:'skillDialog',action:4}),over],{raw:true,fan:true});
 ok(!normal.err,JSON.stringify(normal));ok(!normal.notes.some(t=>t.includes('特殊挑战')),'unexpected protection');
 const live=await trace([...repeat(open,3),...repeat(pick),{phase:'pickConfirm',ready:true,marked:0},...repeat(liveRoll),{phase:'mask',mask:0,confirm},{phase:'mask',mask:1,confirm},...repeat(skill),fan,skill,fan,fan,{phase:'expand',cards:[]},...repeat(skill),{phase:'expand',cards:[]},skill,{phase:'expand',cards:[]},skill,...repeat({phase:'skillDialog',action:4}),over],{raw:true,fan:true});
 ok(!live.err&&live.released===1&&live.notes.some(x=>x.includes('技能 4')),JSON.stringify(live));
 const gear=startState();gear.gear[0].push(312023);ok(plan(turn(8,3,[312023]),gear).kind!=='card','duplicate gear');
 return 'PASS '+match.notes.join(' / ');
}
