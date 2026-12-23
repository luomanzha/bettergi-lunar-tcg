async function read14(area){
 await pulse14();const r=captureGameRegion();try{
  if(r.SrcMat.Cols!==1920||r.SrcMat.Rows!==1080)throw Error('分辨率');
  const [x,y,w,h]=area,lines=r.FindMulti(RecognitionObject.Ocr(x,y,w,h)),rows=[];
  for(let i=0;i<lines.Count;i++){const z=lines[i];try{rows.push({t:String(z.Text).replace(/\s/g,''),x:Math.round(z.X+z.Width/2),y:Math.round(z.Y+z.Height/2)})}finally{z.Dispose()}}
  return rows;
 }finally{r.Dispose()}
}
async function expect14(area,re,ms=11000){let end=Date.now()+ms,last='';do{
 const lines=await read14(area);last=lines.map(v=>v.t).join('|');const hit=lines.find(v=>re.test(v.t));if(hit){trace14('确认 '+hit.t+' '+hit.x+','+hit.y);return hit}
 await delay14(550);
 }while(Date.now()<end);throw Error('找不到 '+re+' '+last.slice(0,130))}
async function tap14(x,y,ms=1500){await pulse14();moveMouseTo(x,y);await delay14(310);leftButtonDown();try{await delay14(110)}finally{leftButtonUp()}await delay14(ms)}
function target14(raw){
 const t=JSON.parse(raw.replace(/^﻿/,''));
 if(typeof t.name!=='string'||!/^[一-鿿·]{2,24}$/.test(t.name)||!['友好对局','认真胜负'].includes(t.mode))throw Error('挑战配置无效');
 if(t.specialChallenge!==undefined&&typeof t.specialChallenge!=='boolean')throw Error('specialChallenge 仅接受 true 或 false');
 if(t.autoTavern!==undefined&&typeof t.autoTavern!=='boolean')throw Error('autoTavern 仅接受 true 或 false');
 const hard=t.mode==='认真胜负';
 return {autoTavern:t.autoTavern===true,specialChallenge:t.specialChallenge===true,name:t.name,title:new RegExp(t.name),mode:t.mode,x:hard?1650:1370,goal:hard?/^[01]\/1$/:/^[0-3]\/3$/};
}
async function select14(target){
 const name=[1230,742,585,101];
 // The carousel retains the most recent selection, including after returning to the tavern.
 for(const x of [1241,1794]){
  const visited=new Set();
  for(let index=0;index<48;index++){
   const row=await expect14(name,/[一-鿿]{2}/,4000);
   if(target.title.test(row.t))return;
   if(visited.has(row.t))break;
   visited.add(row.t);
   await expect14([1230,849,600,120],/前往挑战/);
   await tap14(x,588,1350);
  }
 }
 throw Error('当前列表中未找到 '+target.name);
}
async function enter14(target){
 const opts=[1200,320,670,570],panel=[1190,90,654,896];
 status14('与小王子对话，进入酒馆牌局挑战');
 await expect14([1070,458,475,156],/小王子/,5000);await pulse14();keyPress('F');await delay14(2400);await expect14([530,814,860,185],/小王子|猫之牌圣|帮助到你/);await tap14(960,930);
 await expect14(opts,/酒馆牌局挑战/);await tap14(1410,580,2400);if(!(await read14(panel)).some(v=>v.t.includes('酒馆挑战'))){await expect14([550,810,820,200],/小王子|猫之牌圣/);await tap14(960,930)}
 await expect14(panel,/酒馆挑战/);await tap14(1518,278);
 status14('寻找对手 · '+target.name);
 await select14(target);await tap14(1520,908);
 status14('选择'+target.mode+'，核对挑战目标和牌组');
 await expect14(panel,/友好对局/);await tap14(target.x,260);
 await expect14([1220,97,597,126],target.title);
 const progress=[1690,360,119,372];
 await expect14(progress,target.goal);
 const deck=[1250,769,555,100];
 if(!(await read14(deck)).some(v=>v.t==='我的牌组')){
  status14('切换到「我的牌组」');
  await expect14(deck,/挂机/);await tap14(1490,812);
  await expect14([40,0,400,120],/牌组列表/);
  const c=await expect14([10,711,1900,153],/^我的牌组$/);
  if(c.x<110||c.x>1810)throw Error('牌组不在可见范围');
  await tap14(c.x,535);await expect14([990,945,370,130],/^选择$/);await tap14(1160,1012);
 }
 await expect14(deck,/^我的牌组$/);await expect14(panel,target.title);await expect14([1480,852,340,116],/前往挑战/);
 const progressNow=await expect14(progress,target.goal);
 status14('开始挑战'+target.name+' · 已完成 '+progressNow.t+' 个目标');
 for(let i=0;i<3;i++){
  await tap14(1656,908,3500);
  if(!(await read14([1480,852,340,116])).some(v=>v.t.includes('前往挑战')))return;
  await expect14(deck,/^我的牌组$/,2500);await expect14(panel,target.title,3000);
 }
 throw Error('未进入挑战');
}

async function finishNative(){
 status14('对局结束，正在核对结果');
 const result=await expect14([560,100,800,400],/对局胜利|对局失败|挑战成功|挑战失败/);trace14('终局 '+result.t);status14(result.t.match(/对局胜利|对局失败|挑战成功|挑战失败/)[0]);
 for(let k=0;k<5;k++){
  const score=(await read14([410,312,682,130])).map(v=>v.t).join('').match(/[0-3]\/[13]/);
  if(score){trace14('挑战目标 '+score[0]);status14('挑战目标已完成 '+score[0]);break}
  await delay14(600);
 }
 status14('退出挑战，返回酒馆');
 await expect14([480,832,490,166],/退出挑战/);await tap14(734,918,5200);await expect14([1070,458,475,156],/小王子/);trace14('已返回酒馆');status14('已返回酒馆，本次挑战结束');

}
