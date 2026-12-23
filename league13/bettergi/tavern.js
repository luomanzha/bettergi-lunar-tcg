// Based on gotoTavern in 打牌一条龙 3.0.1. Select only the tavern.
async function gotoTavern14(){
 const prompt=async()=>(await read14([1070,458,475,156])).find(v=>v.t.includes('小王子'));
 async function prince(){
  const first=await prompt();if(!first)return false;
  await delay14(200);return near(first,await prompt(),15);
 }
 if(await prince())return;
 const party=[1690,230,75,350];
 await expect14(party,/[一-鿿]{2}/,4000);
 const overhead=async()=>(await read14([800,100,320,320])).find(v=>/^[「『“]?小王子[」』”]?$/.test(v.t));
 const npc=await overhead();if(npc)await delay14(250);
 if(!near(npc,npc&&await overhead(),15))await teleport();
 async function teleport(){
 status14('前往猫尾酒馆 · 定位蒙德城');await pulse14();await genshin.moveMapTo(-867,2281,'蒙德');
 await delay14(500);await genshin.setBigMapZoomLevel(1.0);await delay14(650);
 await tap14(1000,645,950);
 function locate(){const region=captureGameRegion();try{return hits(region,'tavern',0,0,1920,1080,.89)}finally{region.Dispose()}}
 let a=null,b=null;
 for(let i=0;i<10;i++){
  b=locate();if(near(a,b,12))break;
  a=b;b=null;await delay14(300);
 }
 async function tavern(area){
  const rows=(await read14(area)).filter(v=>/^猫尾酒馆[>＞]?$/.test(v.t));
  return rows.length===1?rows[0]:null;
 }
 if(!b){
  const list=[1310,100,240,880];
  const first=await tavern(list);await delay14(250);b=await tavern(list);
  if(!near(first,b,12))throw Error('未确认猫尾酒馆图标或名称');
  trace14('确认猫尾酒馆列表文字 '+b.x+','+b.y);
 }
 await tap14(b.x,b.y,850);
 const button=[1490,935,411,110],label=/^传送(?:至猫尾酒馆)?$/;
 const tp=await expect14(button,label,3500);
 if(tp.t==='传送'){
  const header=[1400,30,510,210];
  const destination=await tavern(header);await delay14(250);
  if(!near(destination,await tavern(header),12))throw Error('未确认传送目的地为猫尾酒馆');
 }else await delay14(250);
 const next=await expect14(button,label,1500);
 if(tp.t!==next.t||!near(tp,next,12))throw Error('传送按钮位置变化');
 status14('传送到猫尾酒馆');await tap14(tp.x,tp.y,2600);
 await expect14(party,/[一-鿿]{2}/,32000);await delay14(1200);
 }
 status14('走近小王子 · 等待对话提示');
 for(let i=0;i<10;i++){
  if(await prince())return;
  await expect14(party,/[一-鿿]{2}/,1800);
  await pulse14();keyDown('w');try{await delay14(110)}finally{keyUp('w')}
  await delay14(320);
 }
 await expect14([1070,458,475,156],/小王子/,2500);
 if(!await prince())throw Error('小王子提示不稳定');
}
