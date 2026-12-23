import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const root=pathToFileURL(process.argv[2]+'/');
const load=part=>import(new URL('src/'+part+'.js',root));
const policy=await load('policy'), vision=await load('vision'), {pilot}=await load('pilot'), {model}=await load('data');
const {start}=await load('session');
const names={...policy,...vision,pilot};
const suite=Function(...Object.keys(names),fs.readFileSync(new URL('league13/test.js',import.meta.url),'utf8')+';return suite')(...Object.values(names));
await suite();
if(process.argv[3]){
 const rows=JSON.parse(fs.readFileSync(process.argv[3]));
 for(const [,act,round,active,chars,dice,hand,enemyHp,legal,,equipped] of rows)
  assert.equal(policy.choose({round,active,chars,dice,hand,enemyHp,legal,equipped},model.weights),act);
 console.log('PASS',rows.length,'decisions');
}
let captures=0,closed=0,disposed=0,last='';
Object.assign(globalThis,{
 settings:{checkOnly:true},log:{info(s){last=s}},sleep:async()=>{},setGameMetrics(){},
 KeyMouseHook:class{OnKeyDown(){}Dispose(){disposed++}},
 file:{ReadImageMatSync(name){assert.ok(fs.existsSync(new URL(name,root)));return {name,Empty:()=>false,Dispose(){}}},WriteTextSync(){}},
 RecognitionObject:{TemplateMatch(img){return {name:img.name,TemplateImageGreyMat:{Dispose(){}}}}},
 captureGameRegion(){if(++captures>4)throw Error('timeout');return {SrcMat:{Cols:1920,Rows:1080},Dispose(){closed++},DeriveCrop(x,y){return {Dispose(){},Find(ro){if(captures===1)return {Width:0,Dispose(){}};return {X:959-x,Y:(ro.name.endsWith('initial.png')?197:947)-y,Width:2,Height:2,Dispose(){}}}}}}}
});
await start();assert.match(last,/检查通过/);assert.equal(captures,3);assert.equal(closed,3);assert.equal(disposed,1);
console.log('PASS pilot, waiting, opening detection, check-only and disposal');
assert.ok(!JSON.parse(fs.readFileSync(new URL('settings.json',root))).some(x=>x.name==='replaceBuiltin'));
assert.ok(!fs.readFileSync(new URL('src/session.js',root),'utf8').includes('runTask('));
settings={mode:'起手接管',checkOnly:true};
captures=1;closed=0;
await start();assert.match(last,/检查通过/);assert.equal(closed,2);
settings={mode:'起手接管'};captures=0;
await assert.rejects(start(),/请停在初始手牌/);assert.equal(captures,1);
let released=false;
globalThis.dispatcher={GetLinkedCancellationTokenSource:()=>({IsCancellationRequested:true,Dispose(){released=true}})};
await assert.rejects(start(),/已请求停止/);assert.ok(released);assert.equal(captures,1);
console.log('PASS immediate opening, wrong screen and cancellation');

// Simulate the BetterGI OCR, map and input APIs without opening the game.
delete globalThis.dispatcher;
let tpText='传送',inside=false,labels=[],destination='猫尾酒馆',title='',atPrince=false,icons=[],buttonX=[],events=[],hotkey,interrupt=false;
const row=(Text,X,Y)=>({Text,X:X-1,Y:Y-1,Width:2,Height:2,Dispose(){}});
Object.assign(globalThis,{
 KeyMouseHook:class{OnKeyDown(fn){hotkey=fn}Dispose(){}},
 genshin:{moveMapTo(...args){events.push(args)},setBigMapZoomLevel(n){events.push(n)}},
 moveMouseTo(x,y){events.push([x,y])},leftButtonDown(){events.push('down')},leftButtonUp(){events.push('up')},
 keyDown(k){events.push('+'+k);if(interrupt)hotkey('F8')},keyUp(k){events.push('-'+k);atPrince=true},
 captureGameRegion(){return {
  SrcMat:{Cols:1920,Rows:1080},Dispose(){},
  DeriveCrop(){return {Dispose(){},Find(ro){
   const x=ro.name.endsWith('/tavern.png')?icons.shift():null;
   return x?row('',x,519):{Width:0,Dispose(){}};
  }}},
  FindMulti(x){
   const item=x===49?row(title,100,130):x===1070?(atPrince?row('小王子',1150,520):null):
    x===800?(inside?row('「小王子」',948,230):null):x===1310?row(labels.shift()||'',1390,510):x===1400?row(destination,1600,90):x===1690?row('优菈',1720,400):x===1490?row(tpText,buttonX.shift(),980):assert.fail('unexpected OCR '+x);
   return {Count:item?1:0,0:item};
  }
 }}
});
RecognitionObject.Ocr=x=>x;
for(const [label,action] of [['凝浪之光剑',5],['冰潮的涡旋 元素战技',4],['普通攻击',3],['元素爆发 元素战技',null],['凝浪之光剑 普通攻击',null]]){
 title=label;
 assert.deepEqual(vision.observe('skillDialog'),action?{phase:'skillDialog',action}:{phase:'unknown'});
}
const mode='仅前往猫尾酒馆';
const options=JSON.parse(fs.readFileSync(new URL('settings.json',root))).find(x=>x.name==='mode');
assert.equal(options.default,'等待开局');assert.ok(options.options.includes(mode));
settings={mode,checkOnly:true};atPrince=true;await start();assert.match(last,/检查通过/);assert.deepEqual(events,[]);
settings={mode,opponent:'!',travel:true};await start();assert.match(last,/导航结束/);assert.deepEqual(events,[]);
const map=[[-867,2281,'蒙德'],1,[1000,645],'down','up'];
const icon=[...map,[841,519],'down','up'];
const route=[...icon,[1700,980],'down','up','+w','-w'];
atPrince=false;icons=[0,840];await assert.rejects(start(),/未确认猫尾酒馆图标/);assert.deepEqual(events,map);
events=[];icons=[840,841];buttonX=[1700,1750];await assert.rejects(start(),/传送按钮位置变化/);assert.deepEqual(events,icon);
events=[];labels=['猫尾酒馆','猫尾酒馆附近'];await assert.rejects(start(),/未确认猫尾酒馆/);assert.deepEqual(events,map);
const list=[...map,[1390,510],'down','up'];
events=[];labels=['猫尾酒馆','猫尾酒馆'];destination='蒙德城';buttonX=[1700];
await assert.rejects(start(),/未确认传送目的地/);assert.deepEqual(events,list);
tpText='传送至猫尾酒馆';events=[];labels=['猫尾酒馆>','猫尾酒馆'];destination='猫尾酒馆';buttonX=[1700,1700];
await start();assert.deepEqual(events,[...list,...route.slice(icon.length)]);
for(const stop of [true,false]){
 events=[];interrupt=stop;atPrince=false;icons=[0,712,840,841];buttonX=[1700,1700];
 if(stop)await assert.rejects(start(),/已请求停止/);
 else{await start();assert.match(last,/导航结束/)}
 assert.deepEqual(events,route);
}
events=[];inside=true;atPrince=false;await start();assert.deepEqual(events,['+w','-w']);assert.match(last,/导航结束/);
console.log('PASS skill OCR, read-only and navigation, unstable map, F8 key release');
