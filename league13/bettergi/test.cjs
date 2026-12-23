const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.argv[2]||'results/league13/BetterGI-LunarDeck16';
const js=fs.readFileSync(root+'/User/JsScript/LunarDeck16/main.js','utf8');
async function run(scenes,{check=false,loss=false,native=false,f8=false,mode="起手接管"}={}){
 let images=0,actions=0,events=[],stop=false,disposed=0,key,flow=[],live=0;
 const ctx={flow,settings:{mode,opponent:native?"无相之雷":"!",difficulty:"认真胜负"},file:{ReadImageMatSync:n=>({n,Empty:()=>false,Dispose(){}}),WriteTextSync(){}},log:{info:s=>events.push(s)},
  setGameMetrics(){},KeyMouseHook:class{OnKeyDown(fn){key=fn}Dispose(){disposed++}},
  sleep:async()=>{if(f8)key("F8");if(images>10)throw Error("timeout")},RecognitionObject:{TemplateMatch:im=>({n:im.n,TemplateImageGreyMat:{Dispose(){}}})},
  captureGameRegion(){live++;let scene=scenes[images++];return {SrcMat:{Cols:1920,Rows:1080},Dispose(){live--},DeriveCrop(x,y){return {Dispose(){},Find(ro){let xy=scene==='open'||scene==='button'?ro.n==='initial.png'&&scene==='open'?[960,198]:ro.n==='confirm.png'?[975,948]:null:null;return xy?{X:xy[0]-x-1,Y:xy[1]-y-1,Width:2,Height:2,Dispose(){}}:{Width:0,Dispose(){}}}}}}},
  moveMouseTo(){actions++},leftButtonDown(){actions++},leftButtonUp(){actions++}};
 if(!native)ctx.duelBridge={CheckOnly:check,Guard(){if(stop)throw Error('lost')}};
 // Exercise the entry around the separately tested battle pilot.
 const source=js.replace("try{await run()}",'enter14=t=>flow.push(t.name,t.mode);finishNative=()=>flow.push("finish");try{await run()}').replace('async function pilot(io){','async function pilot(io){return testPilot(io);').replace('function observe(mode=', 'function realObserve(mode=').replace('const direct=', 'function observe(){return {phase:"mulligan"}} const direct=');
 ctx.testPilot=async io=>{io.capture('scan');if(loss)stop=true;await io.click(800,600)};
 const task=vm.runInNewContext(source,ctx);
 if(f8||loss||scenes.includes('button')||mode!=='等待开局'&&scenes.includes('other'))await assert.rejects(task,f8?/已请求停止/:loss?/lost/:/初始手牌|起手画面已变化/);else await task;
 assert.equal(live,0);assert.equal(disposed,+native);
 assert.deepEqual(flow,native&&mode==='酒馆挑战'?['无相之雷','认真胜负','finish']:[]);
 assert.equal(actions,loss||check||f8||scenes.includes('button')||mode!=='等待开局'&&scenes.includes('other')?0:3);
}
(async()=>{await run(['other']);await run(['open','button']);await run(['open','open'],{check:true});await run(['open','open','other']);await run(['open','open','open'],{loss:true});await run(['open','open','open'],{native:true});await run(['open','open','open']);
 const ok=['open','open','open'];
 await run(ok,{native:true,f8:true});await run(ok,{native:true,mode:'酒馆挑战'});await run(['other',...ok],{native:true,mode:'等待开局'});
 const read=f=>fs.readFileSync(root+'/'+f,'utf8');
 for(const line of read('SHA256SUMS').trim().split('\n')){
  const [hash,file]=line.split('  ');assert.equal(require('crypto').createHash('sha256').update(fs.readFileSync(root+'/'+file)).digest('hex'),hash);
 }
 const dir='User/JsScript/LunarDeck16/',manifest=JSON.parse(read(dir+'manifest.json')),settings=JSON.parse(read(dir+manifest.settings_ui));
 assert.equal(manifest.main,'main.js');
 for(const file of fs.readdirSync(__dirname+'/assets'))assert.ok(fs.existsSync(root+'/'+dir+file));
 for(const [i,mode] of ['起手接管','只读检查','等待开局','酒馆挑战'].entries()){
  const group=JSON.parse(read('User/ScriptGroup/七圣AI·'+mode+'.json')),p=group.projects[0];
  assert.equal(group.config.enableShellConfig,i<2);assert.equal(p.type,i<2?'Shell':'Javascript');
  if(i<2){assert.ok(p.name.includes('LunarDeckHost16'));assert.equal(p.name.endsWith('--check'),i===1)}
  else {assert.equal(p.folderName,'LunarDeck16');assert.equal(p.jsScriptSettingsObject.mode,mode);assert.ok(settings.find(x=>x.name==='mode').options.includes(mode))}
 }
 console.log('PASS package and 10 entry scenarios');
 const {suite,choose,model}=Function(js.slice(js.indexOf('\n')+1,js.indexOf('try{await run()}'))+fs.readFileSync(__dirname+'/../test.js','utf8')+';return {suite,choose,model}')();
 console.log(await suite());
 const frames=process.argv[3]||'.night/v12/frames.json';if(fs.existsSync(frames)){
 const rows=JSON.parse(fs.readFileSync(frames));for(const [,act,round,active,chars,dice,hand,enemyHp,legal,,equipped] of rows)assert.equal(choose({round,active,chars,dice,hand,enemyHp,legal,equipped},model.weights),act);
 console.log('PASS',rows.length,'decisions');}else console.log('SKIP private frames');
})();
