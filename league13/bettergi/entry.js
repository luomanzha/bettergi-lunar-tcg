// SPDX-License-Identifier: AGPL-3.0-or-later
const direct=typeof duelBridge!=='undefined';
let hook=null,hostToken=null,tokenSource=null,stopped=false,lastFrame='',currentStep='启动';
function trace14(s){file.WriteTextSync('trial.log',new Date().toISOString()+' '+s+'\n',true)}
function status14(s){currentStep=s;log.info(s);trace14(s)}
function guard(){
 if(direct)duelBridge.Guard();
 if(stopped||hostToken?.IsCancellationRequested||tokenSource?.IsCancellationRequested)throw Error('已请求停止');
}
async function pulse14(){guard()}
async function delay14(ms){await sleep(ms);guard()}
function config(opts){
 const mode=String(opts.mode??'起手接管');
 if(!['起手接管','等待开局','酒馆挑战'].includes(mode))throw Error('启动方式无效');
 function flag(k){const x=opts[k];if(x==null||x===false||x==='false')return false;
  if(x===true||x==='true')return true;throw Error('请检查开关设置')}
 const protect=flag('protect'),check=flag('checkOnly');
 const target=mode==='酒馆挑战'?target14(JSON.stringify({name:String(opts.opponent??'深渊咏者').trim(),mode:String(opts.difficulty??'友好对局'),autoTavern:flag('travel'),specialChallenge:protect})):null;
 return {mode,protect,check,target};
}
async function waitOpening(timeout){
 const until=Date.now()+timeout;let seen=false;
 for(;;){
  guard();const ok=isOpening();if(ok&&seen)return;
  if(!ok&&!timeout)throw Error('请停在初始手牌画面，未操作游戏');
  if(timeout&&Date.now()>=until)throw Error('等待初始手牌超时');
  seen=ok;await delay14(ok?300:800);
 }
}
async function run(){
 const opts=direct?{checkOnly:duelBridge.CheckOnly}:typeof settings==='undefined'?{}:settings||{};
 const hosted=opts.lunarSingleDuel===true;
 hostToken=hosted?opts.parentToken:null;
 const {mode,protect,check,target}=config(hosted?{mode:'等待开局',protect:opts.protect}:opts);
 if(!direct){
  setGameMetrics(1920,1080);
  if(typeof dispatcher!=='undefined'&&dispatcher.GetLinkedCancellationTokenSource!=null)tokenSource=dispatcher.GetLinkedCancellationTokenSource();
  hook=new KeyMouseHook();hook.OnKeyDown(k=>{if(['F8','Tab','LWin','RWin','Menu','LMenu','RMenu'].includes(String(k)))stopped=true},true);
 }
 status14(mode+' · '+(check?'只读检查':'单局')+' · 请保持原神在前台，按 F8 停止');
 await delay14(1000);
 if(target){
  if(check){await expect14([1070,458,475,156],/小王子/,5000);status14('检查通过，已识别小王子，未操作游戏');return}
  if(target.autoTavern)await gotoTavern14();
  await enter14(target);
 }
 status14(hosted?'LunarTCG 接管 · 等待初始手牌（90 秒）':mode==='等待开局'?'请在五分钟内手动进入单人对局，停在初始手牌':'检查初始手牌');
 await waitOpening(hosted||target?90000:mode==='等待开局'?300000:0);
 if(check){status14('检查通过，已识别初始手牌，未操作游戏');return}
 let started=false;
 status14('已确认起手画面，开始自动打牌');
 await pilot({fan:true,specialChallenge:protect,now:()=>Date.now(),permit:()=>{guard();return 1},pulse:pulse14,
  capture(mode,id){
   guard();const f=observe(mode,id);
   if(!started&&f.phase!=='unknown'){
    if(f.phase!=='mulligan'||!isOpening())throw Error('起手画面已变化');
    started=true;
   }
   const key=mode+' '+fingerprint(f);if(lastFrame!==key){trace14(key);lastFrame=key}return f;
  },sleep:delay14,status:status14,note:trace14,click:(x,y)=>tap14(x,y,15),
  move:(x,y)=>{guard();moveMouseTo(x,y)},down:()=>{guard();leftButtonDown()},up:()=>leftButtonUp()});
 if(target)await finishNative();else status14(hosted?'对局结束，已交还调用方':'对局结束，请自行查看结果和退出');
}
try{await run()}
catch(e){const message='已停止 · '+currentStep+' · '+String(e.message||e).slice(0,160);log.info(message);trace14(message);throw Error(message)}
finally{
 try{hook?.Dispose()}finally{
  tokenSource?.Dispose();
  for(const {img,ro} of resources.values()){ro.TemplateImageGreyMat.Dispose();img.Dispose()}
 }
}
