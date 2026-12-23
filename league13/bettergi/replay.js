let scene='open14';function captureGameRegion(){return duelBridge.Sample(scene+'.png')}
for(const [name,mode,expected] of [['open14','scan','mulligan'],['pick14','scan','pick'],['turn14','scan','turn'],['dice15','scan','roll'],['dice15','mask','mask'],['switch16','switchDialog','switchDialog'],['end','endDialog','endDialog']]){
 scene=name;if(isOpening()!==(scene==='open14'))throw Error('gate '+scene);
 const f=observe(mode);log.info(scene+' '+mode+' '+f.phase+' '+(f.cards?.length??''));
 if(f.phase!==expected)throw Error('unexpected '+scene+' '+f.phase);
}
