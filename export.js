'use strict'
function timecode(t){
 let ms=Math.round(t*1000)
 return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+','+String(ms%1000).padStart(3,'0')
}
function subtitleText(j){
 return cuesFor(j).map((c,i)=>[i+1,timecode(c.start)+' --> '+timecode(c.end),c.text].join('\r\n')).join('\r\n\r\n')+'\r\n'
}
async function resource(url){
 let r=await fetch(url);ensure(r.ok,'无法读取视频文件，请刷新重试');return r.blob()
}
function makeZip(entries){
 let crcTable=Array.from({length:256},(_,n)=>{let x=n;for(let i=0;i<8;i++)x=(x&1)?0xedb88320^(x>>>1):x>>>1;return x})
 const enc=new TextEncoder(),body=[],central=[];let offset=0,size=0
 for(let [file,data] of entries){
  let bytes=typeof data==='string'?enc.encode(data):data,name=enc.encode(file)
  let crc=-1;for(let b of bytes)crc=(crc>>>8)^crcTable[(crc^b)&255];crc=(crc^-1)>>>0
  let a=new Uint8Array(30+name.length),d=new DataView(a.buffer)
  d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(6,2048,true);d.setUint16(12,33,true)
  d.setUint32(14,crc,true);d.setUint32(18,bytes.length,true);d.setUint32(22,bytes.length,true);d.setUint16(26,name.length,true)
  a.set(name,30);body.push(a,bytes)
  let hb=new Uint8Array(46+name.length),u=new DataView(hb.buffer);u.setUint32(0,0x02014b50,true);u.setUint16(4,20,true)
  hb.set(a.subarray(4,30),6);u.setUint32(42,offset,true);hb.set(name,46)
  central.push(hb);offset+=bytes.length+a.length;size+=hb.length
 }
 let tail=new Uint8Array(22),t=new DataView(tail.buffer)
 t.setUint32(0,0x06054b50,true);t.setUint16(8,entries.length,true);t.setUint16(10,entries.length,true)
 t.setUint32(12,size,true);t.setUint32(16,offset,true)
 return new Blob([...body,...central,tail],{type:'application/zip'})
}
function shortDownload(blob,name){
 let url=URL.createObjectURL(blob);download(url,name);setTimeout(()=>URL.revokeObjectURL(url),60000)
}
async function deliver(ks){
 let files=[],total=0
 for(let k of ks){
  const j=workspace.history[k],t=findTask(workspace,k)
  ensure(t?.state==='done','成片尚未生成')
  let blob=await resource(resultURL(k))
  total+=blob.size;ensure(total<420e6,'本批大小超过 420 MB，请分批导出')
  const txt=JSON.stringify({job:j,checks:t.result,notes:workspace.notes.filter(n=>n.version===k),reviews:workspace.reviews.filter(n=>n.version===k)},null,2)
  files.push([k+'/成片.'+t.ext,new Uint8Array(await blob.arrayBuffer())],[k+'/字幕.srt','\uFEFF'+(t.example?await (await resource('media/'+j.id+'.srt')).text():subtitleText(j))],[k+'/脚本与审片.json',txt])
 }
 shortDownload(makeZip(files),ks.length===1?ks[0]+'.zip':'剪序批量交付.zip')
 toast('已打包 '+ks.length+' 条成片')
}
function fileButton(k,x,n,cls){
 let t=task(k)
 if(x==='mp4')return `<a class="btn ${cls}" href="${e(resultURL(k))}" download="${e(k)}.${t.ext}">${I('out')}${n.replace('MP4',t.ext.toUpperCase())}</a>`
 if(x==='srt')return B('subtitle',n,cls,'out',k)
 if(x==='zip')return B('delivery',n,cls,'box',k)
 return B('shotPlan','脚本单',cls,'note',k)
}
function jyButton(j){return B('webTracks','查看分轨','small','film',key(j))}
function settings(){
 modal('settings','网页版设置',`<div class="stack"><div class="box stack">
 <div class="split">浏览器合成 ${pill(supportsRecord()?'可用':'仅预览',supportsRecord()?'success':'warm')}</div>
 <div class="split">工作区 ${pill(storageOK?'保存在当前浏览器':'仅本次访问',storageOK?'success':'warm')}</div>
 </div><p>示例片可以直接播放。添加的素材、成片和意见留在当前浏览器。清除网站数据或使用无痕窗口可能丢失记录，请及时导出。</p>
 <div class="form">${B('rules','审片标准','','check') }${B('manual','使用说明','','note') }${B('buddy','WorkBuddy 指令','','bot') }${B('cloud','Seedance 分镜','','spark')}</div>
 <small>公开体验建议使用虚构素材。不要在公开演示页输入密钥或客户机密。</small></div>`)
}
function manual(){
 modal('help','从需求到交付',`<div class="stack">${[
 ['先试一条','点「样片试跑」自动合成 15 秒橙香美式广告，完成后在右侧点「查看分轨」。'],
 ['批量制作','每行一条，可粘贴表格。未勾选时，批量操作作用于全部筛选结果。合成时保留页面在前台，约需一条片子的时长。'],
 ['接入素材','WorkBuddy 用于复制脚本需求，Seedance 用于整理画面描述。外部工具需自行打开。下载的视频可以按清单批量回传。配音需自行导入。'],
 ['审片与交付','点「查看分轨」可定位镜头和导出分镜素材。审片通过后可批量下载成片、字幕和脚本。网页不直接操作剪映。'],
 ['查看效果','在「数据复盘」导入 UTF-8 投放 CSV，按天记录各版本的实际表现。示范任务不计入正式数据。']
 ].map(([a,b])=>`<div><h3 class="accent">${a}</h3><p>${b}</p></div>`).join('')}</div>`)
}
function guide(rows=[]){
 return '你是短视频投放编导。请按下方任务写稿或定点返修。保留锁定镜头，不编造价格、销量、效果及优惠。商品资料不足，请先说明缺项。只写稿，不提交生成或发布。广告固定 15 秒五镜，首句给出具体动作或问题，结尾明确引导。每镜另附可用于 Seedance 的画面描述。先输出可直接复制到剪序「已有脚本」的文本，每条占一行，以「片名｜第一句｜第二句｜…」排列，广告须有五句。小说使用授权正文，保留段落，换行写为反斜杠 n。\n\n'+(rows.length?rows.map(j=>[j.id+' '+D.kinds[j.kind]+' · '+j.title,j.brief,'已有内容：'+(j.body||cuesFor(j).map((x,i)=>[i+1,x.lock?'锁定':'',x.text,x.prompt||''].join(' ')).join('\n')),...D.notes.filter(n=>n.id===j.id&&!n.resolved).map(n=>sec(n.sec)+' '+n.text)].join('\n')).join('\n\n'):'商品或课程：\n真实卖点：\n目标受众：\n投放平台：\n成片类型：')
}
function buddy(rows=[]){
 modal('buddy','WorkBuddy · 文稿协作',`<div class="stack"><p>复制到 WorkBuddy，写好后回到「新建批次 → 已有脚本」粘贴。单条修改可在编辑页粘贴台词。</p>${area('wbText',guide(rows),'',11)}<small>仅生成可复制的指令，没有连接你的账户。请核对内容后再交给外部工具。</small></div>`,B('copyWB','复制指令','pri','bot'))
}
let cloudRows=[]
function cloud(){
 cloudRows=(tab==='board'?chosen():D.jobs).filter(j=>j.kind==='ad'&&j.approved&&act(j).script&&act(j).missing.length)
 let still=cloudRows.flatMap(j=>act(j).missing.map(i=>({j,i})))
 modal('cloud','Seedance · 待生成分镜',`<div class="stack">
 <p>复制提示词到即梦，用 Seedance 生成 9:16 竖屏视频。按清单保存后，可在「分镜回传」一次补齐多个镜头。</p>
 ${still.length?still.map(({j,i})=>`<div class="box stack tight"><strong>${e(j.title)} · 第 ${i+1} 镜</strong><small class="mono">${key(j).replace('-v','_v')}_S0${i+1}.mp4</small><p>${e(j.shots[i].prompt)}</p></div>`).join(''):'<div class="empty">当前没有已审稿且缺镜的广告。先在看板选择待补镜头的任务。</div>'}
 <small>网页版不会代为下单或扣除积分。</small></div>`,(still.length?B('intake','分镜回传','','up')+B('copyPrompts','复制提示词','pri','note'):B('intake','分镜回传','','up')),'mid',`<a href="https://jimeng.jianying.com/" class="btn" target="_blank" rel="noopener noreferrer">打开即梦 ↗</a>`)
}
function cloudList(){}
function timeline(j){
 let ts=cuesFor(j),T=spec(j).duration
 if(!ts.length||!resultURL(key(j)))return ''
 if(ts.length>9||j.kind==='novel')ts=Array.from({length:5},(_,i)=>({start:T*i/5,end:T*(i+1)/5,text:sec(T*i/5)}))
 return `<div class="segments" aria-label="镜头定位">${ts.map((seg,i)=>`<button title="${e(seg.text)}" aria-label="定位 ${sec(seg.start)}" style="flex:${Math.max(.2,seg.end-seg.start)}" data-do="seekShot" data-v="${seg.start}">${String(i+1).padStart(2,'0')}</button>`).join('')}</div>`
}
document.addEventListener('timeupdate',ev=>{
 const p=ev.target
 if(p.id==='player'){
  const a=$$('.segments button')
  a.forEach((btn,i)=>btn.classList.toggle('active',p.currentTime>=+btn.dataset.v&&(!a[i+1]||p.currentTime<+a[i+1].dataset.v)))
 }
},true)
