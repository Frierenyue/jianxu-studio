'use strict'
// Public mode is deliberately self-contained. No local machine, model or account calls.
function webRibbon(base){
 const made=base.filter(j=>task(key(j)).state==='done').length
 const n=base.filter(j=>j.kind==='ad').reduce((sum,j)=>sum+act(j).missing.length,0)
 const links=[['buddy','WorkBuddy','脚本指令'],['cloud','Seedance',n?n+' 镜待补':'分镜提示词'],['webQueue','自动合成',D.paused?'队列已暂停':supportsRecord()?'浏览器运行':'仅预览'],['webTracks','剪映分轨',made+' 份可预览']]
 el('linebar').innerHTML=links.map(([cmd,title,sub],i)=>`<button data-do="${cmd}"><b class="${i>1?'on':''}">0${i+1}</b><span><strong>${title}</strong><small>${sub}</small></span></button>`).join('<i>›</i>')
}
function webGuide(){
 const steps=[['WorkBuddy','编写脚本','使用已有脚本，也可整理 WorkBuddy 指令。','buddy'],['Seedance','准备镜头','查看还缺哪些镜头。样片试跑直接使用示例素材。','cloud'],['浏览器合成','查看进度','自动剪辑、叠加字幕和配音。制作期间请保持页面在前台。','webQueue'],['剪映分轨','查看分轨','点彩色片段定位画面，按需下载独立素材。','webTracks']]
 modal('webGuide','自动制作',`<div class="stack"><small>公开体验版使用浏览器处理视频。外部账号、n8n 和剪映直连仅在配置好的本机版运行。</small>${steps.map(([name,btn,note,cmd],i)=>`<div class="box stack tight"><div class="split"><strong>0${i+1}　${name}</strong>${B(cmd,btn,'small')}</div><small>${note}</small></div>`).join('')}</div>`,B('webTrial','样片试跑','pri','play'))
}
async function webTrial(){
 const sample=clone(LIBRARY.jobs.find(x=>x.id==='JX002'))
 const j=job(sample.id),k=key(j)
 if(!supportsRecord()||!window.AudioContext){jump('JX001','');closeDlg();render();toast('当前浏览器不支持合成，已切换到成片预览');return}
 if(['ready','running'].includes(task(k).state)){jump(j.id,'');closeDlg();render();toast('这条样片已经在队列中');return}
 ensure(!D.paused,'请先点「继续队列」，再开始试跑')
 await commit('webTrial',{},'正在合成 15 秒广告，请保持页面在前台',r=>jump(r.id,''))
}
function webQueue(){
 const rows=D.tasks.slice().reverse().map(t=>{
  const j=D.history[t.id];if(!j)return ''
  const text=t.state==='done'?'已成片':t.state==='running'?Math.round(t.pct*100)+'%':t.state==='ready'?'待合成':'需处理'
  return `<div class="box stack tight"><div class="split"><strong class="ell">${e(j.title)} · v${j.rev}</strong>${pill(text,t.state==='done'?'success':'dim')}</div>${meter(t.pct||0)}<small>${e(t.error||(t.example?'示例成片':t.phase||text))}</small></div>`
 }).join('')
 modal('webQueue','合成记录',`<div class="stack"><div class="split"><strong>当前浏览器</strong>${pill(D.paused?'已暂停':supportsRecord()?'合成可用':'仅预览')}</div>${rows||'暂无记录'}</div>`,B('webQueue','刷新','small','redo')+B('close','返回看板','pri'))
}
function webLayers(j){
 const cues=cuesFor(j),lanes=[],duration=spec(j).duration
 const lane=(label,parts)=>{if(parts.length)lanes.push({label,parts})}
 const full=(label,text)=>{if(text)lane(label,[{start:0,end:duration,text}])}
 if(j.kind==='ad')lane('画面',cues.map((x,i)=>({...x,text:'镜头 '+(i+1)})))
 else if(j.kind==='novel'){full('底色','背景');full('标题',j.title)}
 else {full('主画面','底片');lane('插片',cues.filter(c=>c.asset))}
 lane(j.kind==='novel'?'滚屏文字':'字幕',cues)
 lane('贴字',cues.filter(c=>c.tag).map(c=>({...c,text:c.tag})))
 full('品牌',j.brand);full('说明',j.legal);full('讲师',j.lecturer)
 if(j.voice&&j.voice!=='off')full(j.voice==='source'?'原声':'人声',j.voice==='source'?'随源视频':'独立配音')
 if(j.bed)full('配乐','背景音乐')
 return lanes
}
function webTracks(k){
 const items=(k?[D.history[k]]:baseRows()).filter(j=>j&&task(key(j)).state==='done')
 const rows=items.map(j=>{
  const duration=spec(j).duration
  const tracks=webLayers(j).map(({label,parts},i)=>{
   let end=0
   let blocks=parts.map((x,n)=>{
    const gap=x.start-end;end=x.end
    return (gap>0?`<i style="flex:${gap}"></i>`:'')+`<button style="flex:${Math.max(.01,x.end-x.start)}" data-do="webSeek" data-v="${j.id}:${x.start}" title="${e(x.text)}" aria-label="${label} ${n+1} ${sec(x.start)}">${parts.length>7?'':e(x.text)}</button>`
   }).join('')
   return `<div class="webLane" data-tone="${i%4}"><span>${label} · ${parts.length}</span><div>${blocks}${end<duration?`<i style="flex:${duration-end}"></i>`:''}</div></div>`
  }).join('')
  return `<div class="box stack"><div class="split"><strong class="ell">${e(j.title)} · v${j.rev}</strong>${pill(sec(duration))}</div>${tracks}<div class="split">${B('edit','编辑','small','edit',j.id)}${B('webPack','分轨素材包','small','out',key(j))}</div></div>`
 }).join('')
 modal('webTracks','剪映分轨预览',`<div class="stack"><small>点片段跳到对应时间。素材包包含原始素材、字幕和时间表。生成剪映原生草稿需要本机版。</small>${rows||'暂无可预览的成片。'}</div>`,B('close','返回看板','pri'),'mid')
}
async function webPack(k){
 const j=D.history[k],files=[],used=new Map()
 let size=0
 const add=async(id,name)=>{
  if(!id||used.has(id))return
  const data=await resource(assetURL(id));size+=data.size
  ensure(size<380e6,'素材过大，请在本机版中处理')
  const ext=({'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov','audio/mp4':'m4a','audio/mpeg':'mp3','audio/x-wav':'wav','audio/wav':'wav','image/png':'png','image/webp':'webp','image/jpeg':'jpg'})[data.type.split(';')[0]]||data.type.split('/')[1]?.replace(/[^a-z0-9]/gi,'')||'bin'
  const file=name+'.'+ext
  files.push([file,new Uint8Array(await data.arrayBuffer())]);used.set(id,file)
 }
 await add(j.base,'主画面')
 for(const [i,c] of cuesFor(j).entries())if(c.asset)await add(c.asset,(j.kind==='ad'?'镜头':'插片')+String(i+1).padStart(2,'0'))
 if(j.voice&&!['source','off'].includes(j.voice))await add(j.voice,'旁白')
 await add(j.bed,'配乐')
 files.push(['字幕.srt','\uFEFF'+subtitleText(j)],['时间表.json',JSON.stringify({version:k,sources:Object.fromEntries(used),layers:webLayers(j),script:j},null,2)])
 shortDownload(makeZip(files),k+'-分轨素材.zip')
 toast('分轨素材已打包')
}
