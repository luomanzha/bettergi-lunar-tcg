function isOpening(){
 const r=captureGameRegion();try{
  if(r.SrcMat.Cols!==1920||r.SrcMat.Rows!==1080)throw Error('需要 1920×1080');
  const title=hits(r,'initial',760,125,400,145,.85);
  const button=hits(r,'confirm',740,850,440,190,.85);
  return near(title,{x:960,y:198},40)&&near(button,{x:960,y:948},55);
 }finally{r.Dispose()}
}
