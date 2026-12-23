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
// A hosted duel must ignore the interactive options and obey its parent token.
settings={lunarSingleDuel:true,mode:'酒馆挑战',travel:true,checkOnly:true,parentToken:{IsCancellationRequested:true}};
await assert.rejects(start(),/已请求停止/);
assert.equal(captures,3);
settings.parentToken.IsCancellationRequested=false;
let clock=0;
const now=Date.now;
Date.now=()=>clock;
globalThis.sleep=async ms=>{clock+=ms};
globalThis.captureGameRegion=()=>({SrcMat:{Cols:1920,Rows:1080},Dispose(){},DeriveCrop(){return {Dispose(){},Find(){return {Width:0,Dispose(){}}}}}});
try {await assert.rejects(start(),/等待初始手牌超时/)} finally {Date.now=now}
assert.ok(clock>=91000&&clock<92000);assert.equal(disposed,3);
console.log('PASS hosted cancellation and opening timeout');
