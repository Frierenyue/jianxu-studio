'use strict'
let soundCard
function primeAudio(){
 if(!window.AudioContext)return
 try{soundCard??=new AudioContext();if(soundCard.state==='suspended')soundCard.resume().catch(()=>{})}catch{}
}
document.addEventListener('click',primeAudio,{capture:true})
function onceMedia(m,name,ms=30000){
 return new Promise((resolve,reject)=>{
  let tid=setTimeout(()=>done(false),ms)
  const yes=()=>done(true),no=()=>done(false)
  function done(ok){clearTimeout(tid);m.removeEventListener(name,yes);m.removeEventListener('error',no)
   if(ok)resolve();else reject(Error('读取素材失败，请检查网络或改用浏览器支持的 MP4 / JPEG / MP3'))}
  m.addEventListener(name,yes);m.addEventListener('error',no)
 })
}
async function mediaElement(url,kind='video'){
 ensure(url,'缺少素材，请重新导入')
 if(kind==='image'){let a=new Image();a.src=url;await a.decode();return a}
 let a=document.createElement(kind)
 a.preload='auto';a.playsInline=true;a.muted=true
 let p=onceMedia(a,'loadeddata');a.src=url;a.load();await p;return a
}
async function seekTo(v,t){
 if(Math.abs(v.currentTime-t)<.025)return
 const p=onceMedia(v,'seeked');v.currentTime=t;await p
}
function cleanMedia(v){if(!v)return;if(v.pause){v.pause();v.removeAttribute('src');v.load()}}
async function upload(file,kind){
 ensure(file.size&&file.size<=(kind==='base'?850:120)*1e6,'请核对文件大小，主片最大 850 MB，其他 120 MB')
 const id=kind[0]+crypto.randomUUID(),url=URL.createObjectURL(file)
 let v
 try{
  v=await mediaElement(url,kind==='base'?'video':kind)
  const dur=v.duration||0
  ensure(kind==='image'||(Number.isFinite(dur)&&dur>0&&dur<=3600),'请使用一小时以内、有时长的素材')
  if(kind==='video'){
   ensure(Math.abs(v.videoWidth/v.videoHeight-9/16)<.02&&dur>=2.99,'广告分镜需 9:16，至少 3 秒')
   const cx=Object.assign(document.createElement('canvas'),{width:32,height:48}).getContext('2d',{willReadFrequently:true})
   let prev,changed=false
   for(let t of [.03,.5,1,1.5,2,2.75]){
    await seekTo(v,t);cx.drawImage(v,0,0,32,48);let a=cx.getImageData(0,0,32,48).data
    if(prev&&a.reduce((n,x,i)=>n+(Math.abs(x-prev[i])>7),0)>30){changed=true;break}
    prev=a
   }
   ensure(changed,'前三秒缺少可检测的运动，请换一段动态视频')
  }
  let a={id,name:file.name,kind,dur:Math.round(dur*1000)/1000}
  await serialOp(async()=>{let s=clone(workspace);s.assets.push(a);await storeData(s,{[id]:file});workspace=s})
  return a
 }finally{cleanMedia(v);URL.revokeObjectURL(url)}
}
function drawFit(g,v,x,y,w,h,cover=true){
 const iw=v.videoWidth||v.naturalWidth,ih=v.videoHeight||v.naturalHeight
 if(!iw||!ih)return
 const z=(cover?Math.max:Math.min)(w/iw,h/ih)
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
 if(!cover){g.fillStyle='#111216';g.fillRect(x,y,w,h)}
 g.drawImage(v,x+(w-iw*z)/2,y+(h-ih*z)/2,iw*z,ih*z);g.restore()
}
function pen(g,sz,bold=600){g.font=bold+' '+sz+'px "PingFang SC","Microsoft YaHei",sans-serif'}
function caption(g,str,x,y,max,sz,col='#fff',align='center',stroke=4){
 g.save();pen(g,sz);g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.lineJoin='round';g.strokeStyle='#19151cd9';g.lineWidth=stroke
 if(stroke)g.strokeText(str,x,y,max)
 g.fillText(str,x,y,max);g.restore()
}
function drawFrame(g,j,t,vids,insert,layout,ts,w,h){
 const k=j.kind,tall=h>w,idx=ts.findIndex(c=>c.start<=t&&c.end>t),cue=ts[idx]
 g.fillStyle='#121317';g.fillRect(0,0,w,h)
 if(k==='novel'){
  const night=j.paper==='night',fg=night?'#f9ead2':'#272323',col=night?'#a4cbf1':'#995e40'
  g.fillStyle=night?'#232831':j.paper==='plain'?'#f8f8f5':'#fff5e3';g.fillRect(0,0,w,h)
  caption(g,j.title,67,68,410,24,col,'left',0);caption(g,j.brand||'',655,68,155,21,col,'right',0)
  g.fillStyle=col;g.fillRect(67,105,586,1.5)
  g.save();g.beginPath();g.rect(52,122,629,1028);g.clip()
  pen(g,layout.font,400);g.textBaseline='top';g.fillStyle=fg
  const pos=layout.top-layout.dist*t/layout.duration
  for(let row of layout.rows)if(pos+row.y>55&&pos+row.y<1160)g.fillText(row.text,67,pos+row.y,588)
  g.restore();caption(g,j.legal||'',360,1200,584,19,col,'center',0);return
 }
 let main=k==='ad'?vids[Math.min(4,Math.floor(t/3))]:vids[0]
 drawFit(g,main,0,0,w,h,k!=='course')
 let ins=insert[idx]
 if(ins){
  if(cue.pos==='pip'){g.fillStyle='#fff';g.fillRect(.55*w-3,.1*h-3,.4*w+6,.4*h+6);drawFit(g,ins,.55*w,.1*h,.4*w,.4*h,false)}
  else drawFit(g,ins,0,0,w,h,false)
 }
 if(j.brand)caption(g,j.brand,38,55,w*.6,25,'white','left',2)
 if(j.legal)caption(g,j.legal,w/2,h-(tall?98:23),w*.87,18,'white','center',2)
 if(j.lecturer&&t<3.4){g.fillStyle='#15131bdf';g.fillRect(38,h-185,350,56);g.fillStyle='#b8abff';g.fillRect(38,h-185,5,56);caption(g,j.lecturer,58,h-157,310,24,'white','left',0)}
 if(!cue)return
 if(cue.tag&&t<cue.start+2.35){
  let a=Math.min(1,(t-cue.start)*8);g.save();g.translate(w/2,tall?468:135);g.rotate(-.045);g.scale(.89+a*.11,.89+a*.11);caption(g,cue.tag,0,0,w*.83,60,'#ffe679','center',10);g.restore()
 }
 const text=cue.text.trim(),max=tall?14:26
 let arr=[]
 for(let i=0;i<text.length;i+=max)arr.push(text.slice(i,i+max))
 const size=Math.min(tall?44:35,Math.floor((tall?215:128)/Math.max(1,arr.length)))
 arr.forEach((line,i)=>{
  const y=h-(tall?264:74)-(arr.length-i-1)*size*1.28
  if(!cue.em||!line.includes(cue.em)){caption(g,line,w/2,y,w*.9,size);return}
  const pos=line.indexOf(cue.em);pen(g,size)
  let x=(w-g.measureText(line).width)/2
  for(let part of [line.slice(0,pos),cue.em,line.slice(pos+cue.em.length)]){
   caption(g,part,x,y,w,size,part===cue.em?'#ffdc50':'#fff','left')
   x+=g.measureText(part).width
  }
 })
}
function supportsRecord(){return !!(window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream)}
async function renderClip(j,progress){
 ensure(supportsRecord(),'当前浏览器不支持录制，请用新版 Chrome 或 Edge 打开')
 const k=j.kind,T=spec(j).duration,ts=cuesFor(j),layout=k==='novel'?novelLayout(j):null
 const square=j.quality==='1080'?1080:j.demo&&k!=='course'?540:720
 const wide=k==='course'&&j.ratio==='16:9',w=wide?1280:720,h=wide?720:1280
 const c=document.createElement('canvas');c.width=Math.round(w*square/720);c.height=Math.round(h*square/720)
 const ctx=c.getContext('2d',{alpha:false});ctx.scale(square/720,square/720)
 let vids=[],insert={},els=[],aTrack,bed,dest,stream,rec,frames=0,tStart=performance.now(),frozen=[],black=[],blackT=0,stillT=0,prev,checkedAt=-1,analyser,soundPeak=0,links=[]
 const probe=document.createElement('canvas');probe.width=32;probe.height=32
 let pg=probe.getContext('2d',{willReadFrequently:true})
 const add=async(id,type='video')=>{let m=await mediaElement(assetURL(id),type);els.push(m);return m}
 try{
  await progress(.01,'载入视频')
  if(k==='ad'){
   vids=await Promise.all(ts.map(async (shot,i)=>{
    let el=await add(shot.asset)
    ensure(el.duration+.04>=shot.inSec+3,'第 '+(i+1)+' 镜的剩余时长不足 3 秒')
    await seekTo(el,shot.inSec);return el
   }))
  }else if(k!=='novel'){
   let main=await add(j.base);vids=[main];main.loop=k==='relax'
   ensure(j.offset<main.duration&&(main.loop||T+j.offset<=main.duration+.05),'主片时长不足，请调整总时长或入点')
   await seekTo(main,j.offset)
   for(let [i,cue] of ts.entries())if(cue.asset){
    let v=await add(cue.asset,cue.asset.startsWith('i')?'image':'video');insert[i]=v
    ensure(!v.duration||v.duration+.05>=cue.end-cue.start,'第 '+(i+1)+' 段插片时长不足')
   }
  }
  const audio=j.voice!=='off'||!!j.bed
  if(audio){
   primeAudio();ensure(soundCard?.state==='running','请点击页面后重试，以允许处理声音')
   dest=soundCard.createMediaStreamDestination()
   analyser=soundCard.createAnalyser();analyser.fftSize=2048;analyser.connect(dest)
   function channel(v,gain=1){
    const src=soundCard.createMediaElementSource(v),vol=soundCard.createGain()
    vol.gain.value=gain;src.connect(vol);vol.connect(analyser);links.push(src,vol);v.muted=false
   }
   if(j.voice==='source')vids.forEach(v=>channel(v))
   else if(j.voice!=='off'){
    aTrack=await add(j.voice,'audio');ensure(aTrack.duration<=T+.22,'口播比成片长，请先调整');channel(aTrack)
   }
   if(j.bed){bed=await add(j.bed,'audio');bed.loop=true;channel(bed,.14)}
  }
  let candidate=audio?['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm']:['video/mp4;codecs=avc1.42E028','video/mp4','video/webm;codecs=vp8','video/webm']
  const mimeType=candidate.find(s=>MediaRecorder.isTypeSupported(s))
  ensure(mimeType,'请换用支持 MP4 或 WebM 录制的浏览器')
  stream=c.captureStream(24);if(dest)stream.addTrack(dest.stream.getAudioTracks()[0])
  rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:square===1080?5200000:3000000})
  const chunks=[];rec.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data)}
  let fault;rec.onerror=ev=>{fault=ev.error||Error('当前浏览器编码失败')}
  const waitStop=new Promise(resolve=>rec.onstop=resolve)
  drawFrame(ctx,j,0,vids,insert,layout,ts,w,h)
  ensure(!document.hidden,'合成时请保持剪序页面在前台')
  await Promise.all([vids[0],aTrack,bed].filter(Boolean).map(v=>v.play()))
  rec.start(800)
  let start=performance.now(),last=start,prevIndex=0,oldInsert,pr=0,paused=false,allMedia,amplitudes=new Float32Array(2048)
  const pauseIfHidden=()=>{
   if(document.hidden&&rec.state==='recording'){
    allMedia=els.filter(v=>v.pause&&!v.paused);allMedia.forEach(v=>v.pause())
    paused=performance.now();rec.pause()
   }else if(!document.hidden&&paused){
    start+=performance.now()-paused;paused=false
    if(rec.state==='paused')rec.resume()
    allMedia.forEach(v=>v.play().catch(()=>{}))
   }
  }
  document.addEventListener('visibilitychange',pauseIfHidden)
  try{
   while(true){
    if(fault)throw fault
    if(paused){await new Promise(r=>setTimeout(r,150));continue}
    let tick=performance.now(),t=(tick-start)/1000
    if(t>=T)break
    const idx=ts.findIndex(s=>s.start<=t&&s.end>t)
    if(k==='ad'&&idx>=0&&idx!==prevIndex){vids[prevIndex].pause();prevIndex=idx;await vids[idx].play()}
    if(insert[idx]!==oldInsert){
     oldInsert?.pause?.();oldInsert=insert[idx];if(oldInsert?.play)await oldInsert.play()
    }
    if(tick-last>=39||frames===0){
     drawFrame(ctx,j,t,vids,insert,layout,ts,w,h);frames++;last=tick
     if(t-checkedAt>=.25){
      pg.drawImage(c,0,0,32,32);let img=pg.getImageData(0,0,32,32).data,light=0,diff=0
      for(let i=0;i<img.length;i+=4){light+=img[i]+img[i+1]+img[i+2];if(prev)diff+=Math.abs(prev[i+1]-img[i+1])}
      const delta=checkedAt<0?0:t-checkedAt
      blackT=light<1024*3*15?blackT+delta:0;stillT=prev&&diff<112?stillT+delta:0
      if(blackT>=.5&&blackT-delta<.5)black.push(Math.max(0,t-blackT))
      if(stillT>=2.8&&stillT-delta<2.8)frozen.push(Math.max(0,t-stillT))
      prev=img;checkedAt=t
     }
     if(analyser){analyser.getFloatTimeDomainData(amplitudes);for(let x of amplitudes)soundPeak=Math.max(soundPeak,Math.abs(x))}
    }
    if(t>pr){progress(.06+.89*t/T,'合成中 · '+sec(t)+' / '+sec(T));pr=t+.6}
    await new Promise(r=>requestAnimationFrame(r))
   }
   rec.stop();await waitStop
  }finally{document.removeEventListener('visibilitychange',pauseIfHidden)}
  els.forEach(v=>v.pause?.())
  await progress(.97,'核对声画')
  ensure(!fault&&chunks.length&&frames>0,'编码没有返回可用视频')
  const blob=new Blob(chunks,{type:rec.mimeType.split(';')[0]}),url=URL.createObjectURL(blob)
  try{
   const check=await mediaElement(url);ensure(check.videoWidth===c.width&&check.videoHeight===c.height,'回读视频时画幅不符')
   ensure(!Number.isFinite(check.duration)||Math.abs(check.duration-T)<1,'检测到时长偏差，请在前台重新合成');cleanMedia(check)
  }finally{URL.revokeObjectURL(url)}
  const alerts=spec(j).warnings
  if(k==='relax'&&vids[0].duration-j.offset<T)alerts.push('底片已循环，请检查接缝')
  if(j.voice.startsWith('ar'))alerts.push('使用样片原配音，请核对修改后的台词与配音')
  if(black.length||frozen.length)alerts.push('请跳到下方标记的时间点检查画面')
  if(audio&&soundPeak<.001)alerts.push('未检测到明显声音，请复核原片或换用单独的配音文件')
  const ext=mimeType.includes('mp4')?'mp4':'webm'
  return {blob,ext,result:{duration:T,width:c.width,height:c.height,black,freeze:frozen,checked:true,elapsed:+((performance.now()-tStart)/1000).toFixed(1),warnings:alerts,
    info:[ext.toUpperCase()+' · '+c.width+' × '+c.height,T.toFixed(2)+' 秒 · 已回读',audio?(soundPeak>.001?'已检测到声音':'音轨待核对'):'按设置静音',black.length+' 处疑似黑帧 · '+frozen.length+' 处疑似定帧']}}
 }finally{
  if(rec&&rec.state!=='inactive')rec.stop()
  stream?.getTracks().forEach(t=>t.stop());links.forEach(n=>n.disconnect());analyser?.disconnect();els.forEach(cleanMedia)
 }
}
function startQueue(){setTimeout(runQueue,90)}
async function runQueue(){
 if(runner||document.hidden||!workspace||workspace.paused)return
 runner=true
 try{
  while(!document.hidden&&!workspace.paused){
   let t=workspace.tasks.find(t=>t.state==='ready');if(!t)break
   let k=t.id,j=workspace.history[k]
   let patch=async(change,f)=>serialOp(async()=>{
    let s=clone(workspace),x=findTask(s,k);if(!x)return
    Object.assign(x,change)
    await storeData(s,f?{[k]:f}:{});workspace=s
    if(tab==='board'&&!busy)await sync(false)
   })
   try{
    await patch({state:'running',pct:0,phase:'准备素材'})
    const {blob,result,ext}=await renderClip(j,(pct,phase)=>patch({pct,phase}).catch(()=>{}))
    await patch({state:'done',result,ext,pct:1,phase:'已成片'},blob)
   }catch(err){await patch({state:'error',error:err.message||'编码失败，检查浏览器和存储空间'})}
  }
 }finally{runner=false}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)startQueue()})
window.addEventListener('beforeunload',ev=>{if(runner){ev.preventDefault();ev.returnValue=true}})
