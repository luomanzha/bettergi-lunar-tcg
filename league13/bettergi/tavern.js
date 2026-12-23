// Based on gotoTavern in 打牌一条龙 3.0.1. Select only the tavern.
async function gotoTavern14(){
 const prince=async()=>(await read14([1070,458,475,156])).some(v=>v.t.includes('小王子'));
 if(await prince())return;
 const party=[1690,230,75,350];
 await expect14(party,/[一-鿿]{2}/,4000);
 status14('前往猫尾酒馆 · 定位蒙德城');await pulse14();await genshin.moveMapTo(-867,2281,'蒙德');
 await delay14(500);await genshin.setBigMapZoomLevel(1.0);await delay14(650);
 await tap14(1000,645,950);
 function locate(){const region=captureGameRegion();try{return hits(region,'tavern',0,0,1920,1080,.89)}finally{region.Dispose()}}
 const a=locate();await delay14(300);const b=locate();
 if(!near(a,b,12))throw Error('未确认猫尾酒馆图标');
 await tap14(b.x,b.y,850);
 const tp=await expect14([1490,935,411,142],/^传送$/,3500);
 status14('传送到猫尾酒馆');await tap14(tp.x,tp.y,2600);
 await expect14(party,/[一-鿿]{2}/,32000);await delay14(1200);
 status14('走近小王子 · 等待对话提示');
 for(let i=0;i<10;i++){
  if(await prince())return;
  await pulse14();keyDown('w');try{await delay14(110)}finally{keyUp('w')}
  await delay14(320);
 }
 await expect14([1070,458,475,156],/小王子/,2500);
}
