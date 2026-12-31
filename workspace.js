'use strict'
// Browser only. Project data and imported videos never leave the browser.
const spaceName='jianxu.public.v4.2',mediaURLs=new Map()
let workspace,storageDB,runner=false,writing=false,storageOK=true
function ensure(ok,msg){if(!ok)throw new Error(msg)}
const epoch=()=>Math.floor(Date.now()/1000),clone=a=>JSON.parse(JSON.stringify(a)),jobKey=j=>j.id+'-v'+j.rev
function exampleSet(){
 const x=clone(LIBRARY),assets=['成品环绕','鲜橙翻转','咖啡入杯','冰块旋涡','桌面全景','冰块落下'].map((name,i)=>({name,id:'d'+i,kind:'video',dur:3}))
 assets.push({id:'bclass',name:'开场的三秒',kind:'base',dur:15,audio:true},{id:'bpop',name:'彩虹泡泡',kind:'base',dur:12,audio:false})
 for(let [id,name,dur] of [['ar1','橙香美式 · 成品开场',15],['ar2','橙香美式 · 冰块开场',15],['ar5','彩虹泡泡',20]])assets.push({id,name:name+' · 原配音',dur,kind:'audio'})
 return {gen:1,serial:6,jobs:x.jobs,history:Object.fromEntries(x.jobs.map(j=>[jobKey(j),clone(j)])),assets,notes:[],reviews:[],costs:{},days:{},checks:x.checks,kinds:x.kinds,paused:false,recipes:[],plans:[],jy:{},env:{},tasks:Object.entries(x.samples).map(([id,result])=>({id,state:'done',result,pct:1,example:true,ext:'mp4'}))}
}
function dbCall(mode,fn){
 return new Promise((resolve,reject)=>{
  const tx=storageDB.transaction('store',mode),req=fn(tx.objectStore('store'))
  tx.oncomplete=()=>resolve(req?.result);tx.onabort=tx.onerror=()=>reject(tx.error||Error('存储空间不足'))
 })
}
async function initStorage(){
 try{
  storageDB=await new Promise((resolve,reject)=>{
   let r=indexedDB.open(spaceName,1);r.onupgradeneeded=()=>r.result.createObjectStore('store')
   r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
  })
  const state=await dbCall('readonly',o=>o.get('board'))
  workspace=state||exampleSet()
  if(state && workspace.jobs.some(j=>j.demo&&jobKey(j)==='JX002-v1') && !workspace.tasks.some(t=>t.id==='JX002-v1')){
   workspace.tasks.push({id:'JX002-v1',state:'done',result:clone(LIBRARY.samples['JX002-v1']),pct:1,example:true,ext:'mp4'})
  }
  let keys=await dbCall('readonly',o=>o.getAllKeys())
  for(let k of keys)if(k!=='board'){let f=await dbCall('readonly',o=>o.get(k));if(f)mediaURLs.set(k,URL.createObjectURL(f))}
 }catch{workspace=exampleSet();storageOK=false}
 for(let t of workspace.tasks)if(['running','ready'].includes(t.state)){t.state='ready';workspace.paused=true}
}
function assetURL(id){
 if(mediaURLs.has(id))return mediaURLs.get(id)
 if(/^d[0-5]$|^b(pop|class)$/.test(id))return 'media/'+id+'.mp4'
 if(/^ar[125]$/.test(id))return 'media/'+id+'.m4a'
 return ''
}
function resultURL(k){return mediaURLs.get(k)||(LIBRARY.samples[k]?'media/'+k.split('-')[0]+'.mp4':'')}
async function storeData(s,media={}){
 s.gen++
 if(storageOK)await dbCall('readwrite',o=>{for(const [k,f] of Object.entries(media))o.put(f,k);return o.put(s,'board')})
 for(const [k,f] of Object.entries(media))mediaURLs.set(k,URL.createObjectURL(f))
}
function novelLayout(j){
 const font=+j.font||38,lh=font*1.55,rows=[];let y=0
 const width=ch=>ch.charCodeAt(0)<128?.58:1
 for(let p of (j.body||'').trim().split(/\n/)){
  if(!p.trim())continue
  if(y)y+=font*.55
  let line='',w=0
  for(let c of p.trim()){
   if((w+width(c))*font>565&&line){rows.push({text:line,y});line='';w=0;y+=lh}
   line+=c;w+=width(c)
  }
  if(line){rows.push({text:line,y});y+=lh}
 }
 let top=Math.max(176,690-y*.43),dist=Math.max(100,top+y-412)
 return {font,rows,top,dist,duration:Math.ceil(Math.max(6,dist/(+j.speed||22))*24)/24}
}
function cuesFor(j){
 if(j.kind==='ad')return j.shots.map((s,i)=>({...s,start:i*3,end:i*3+3}))
 if(j.kind!=='novel')return j.cues||[]
 const {rows,duration}=novelLayout(j)
 return rows.map(({text},n)=>({start:n*duration/rows.length,end:(n+1)*duration/rows.length,text}))
}
function spec(j){
 const ad=j.kind==='ad',nov=j.kind==='novel',ts=cuesFor(j),missing=[],warnings=[]
 const script=nov?!!j.body?.trim():ts.length>0&&ts.every(s=>s.text?.trim()&&(!ad||s.prompt?.trim()))
 const duration=ad?15:nov?novelLayout(j).duration:+j.duration
 if(ad)ts.forEach((s,i)=>{if(!s.asset)missing.push(i)})
 else if(!nov){if(!j.base)missing.push(0);ts.forEach((s,i)=>{if(s.want&&!s.asset)missing.push(i+1)})}
 let fast=ts.filter(s=>s.text.length/(s.end-s.start)>6)
 if(fast.length)warnings.push(fast.length+' 段文字偏快，请放慢或精简')
 if(!nov&&j.voice==='off')warnings.push('当前未配音，可在编辑中导入口播')
 if(j.kind==='course'&&!ts.some(s=>s.asset))warnings.push('全程使用主片，请确认是否需要插片')
 return {script,missing,warnings,duration:LIBRARY.samples[jobKey(j)]?.duration||duration,steps:LIBRARY.steps[j.kind],busy:false,title:ts[0]?.text||j.title}
}
function viewData(s){
 let active={},versions={}
 for(const j of s.jobs)active[j.id]=spec(j)
 for(const [k,j] of Object.entries(s.history))versions[k]={id:j.id,kind:j.kind,batch:j.batch,demo:j.demo,title:j.title,hook:spec(j).title,channel:j.channel,target:j.target}
 return {...s,active,versions}
}
function validate(j){
 ensure(j.title.trim()&&j.title.length<=90&&j.batch.trim()&&j.batch.length<=60,'片名和批次不可为空或过长')
 if(j.kind==='ad'){
  ensure(j.shots.length===5,'请填五句文案')
  for(let s of j.shots){
   ensure(!s.lock||s.prompt&&s.asset&&s.text,'锁定前先补齐分镜')
   ensure(s.inSec>=0&&s.text.length<=48&&s.prompt.length<=900,'请检查分镜入点、文案和画面描述')
  }
 }else if(j.kind==='novel'){
  ensure(j.font>=28&&j.font<=54&&j.speed>=10&&j.speed<=88,'字号为 28 至 54，滚速为 10 至 88')
  ensure(j.body.length<=28000&&spec(j).duration<=3600,'正文过长，请分篇制作')
 }else{
  ensure(j.offset>=0&&j.duration>=3&&j.duration<=1800,'片长应在 3 至 1800 秒内，入点不能为负数')
  let last=0
  for(let c of j.cues){ensure(c.start>=last&&c.end-c.start>=.15&&c.end<=j.duration+.001&&c.text.length<=120,'字幕需依次排列、不重叠且在时长内');last=c.end}
 }
}
function cleanStart(b){
 let k=b.kind
 let j={title:b.title.trim(),brief:b.brief||'',kind:k,batch:b.batch,mode:b.mode||'review',channel:b.channel||'快手',target:k==='course'?'报名':'转化',brand:'',legal:'',demo:false,shots:[],voice:k==='course'?'source':'off',quality:'720',rev:1,approved:false}
 let a=b.lines||[]
 if(k==='ad'){
  if(a.length)ensure(a.length===5,'每条广告需要 5 句台词')
  j.shots=['主体动作开场','侧面跟拍使用场景','关键动作特写','微距细节','全景呈现商品'].map((f,i)=>({text:a[i]||'',prompt:a[i]?j.title+'，'+f+'。'+a[i]+'，画面不出现文字。':'',asset:'',lock:false,inSec:0}))
 }else if(k==='novel')Object.assign(j,{body:b.body||'',font:38,speed:22,paper:'warm'})
 else {
  const l=+b.duration
  Object.assign(j,{duration:l,offset:0,base:b.base||'',ratio:k==='course'?'16:9':'9:16',cues:a.map((text,i)=>({start:+(l*i/a.length).toFixed(3),end:+(l*(i+1)/a.length).toFixed(3),text,tag:''}))})
 }
 return j
}
const findTask=(s,k)=>s.tasks.find(t=>t.id===k)
function current(s,k,edit=false){
 let j=s.jobs.find(j=>jobKey(j)===k);ensure(j,'版本已更新，请重新打开')
 if(edit)ensure(!['ready','running'].includes(findTask(s,k)?.state),'请先移出合成队列或等待当前任务完成')
 return j
}
const doneFor=j=>{let a=spec(j);return j.approved&&a.script&&!a.missing.length}
function enqueue(s,k){
 const j=current(s,k)
 if(!doneFor(j))return 'skipped'
 if(['ready','running','done'].includes(findTask(s,k)?.state))return 'exists'
 s.tasks=s.tasks.filter(t=>t.id!==k)
 s.tasks.push({id:k,state:'ready',pct:0,at:epoch()});return 'queued'
}
function saveJob(s,j,prev,approve=false,queueNow=false,writer='网页编辑'){
 j=clone(j)
 validate(j)
 if(prev){
  j.id=prev.id;j.rev=prev.rev+1;j.demo=prev.demo
  if(writer!=='版本恢复')j.shots.forEach((x,n)=>{
   const a=prev.shots[n]
   if(a.lock)ensure(['prompt','text','inSec','asset','tag','em'].every(k=>x[k]===a[k]),'请先解除锁镜并保存，再改这一镜')
   if(a.prompt&&a.prompt!==x.prompt&&a.asset===x.asset){x.asset='';x.inSec=0}
  })
 }else{j.id='JX'+String(++s.serial).padStart(3,'0');j.rev=1}
 const a=spec(j);if(approve)ensure(a.script,'请补齐脚本与分镜')
 const words=x=>[x.brand,x.legal,x.body,...cuesFor(x).map(t=>[t.text,t.prompt,t.tag])].join('~')
 j.approved=!!(a.script&&(approve||j.mode==='direct'||(prev?.approved&&words(j)===words(prev)&&prev.mode===j.mode&&writer!=='版本恢复')))
 j.updated=epoch();j.writer=writer;j.pass=false
 delete j.version;delete j.approve;delete j.make
 if(prev)s.jobs[s.jobs.indexOf(prev)]=j;else s.jobs.unshift(j)
 let k=jobKey(j)
 s.history[k]=clone(j)
 return {version:k,id:j.id,queued:!!((queueNow||approve||j.mode==='direct')&&doneFor(j)&&enqueue(s,k)==='queued')}
}
let opChain=Promise.resolve()
function serialOp(fn){
 const p=opChain.then(fn);opChain=p.catch(()=>{});return p
}
async function api(cmd,b={}){
 if(cmd==='state')return b.since===workspace.gen?{same:true}:viewData(workspace)
 if(cmd==='history')return Object.entries(workspace.history).filter(([k,j])=>j.id===b.id).reverse().map(([id,j])=>({id,rev:j.rev,stamp:j.updated,writer:j.writer,title:j.title,hook:spec(j).title}))
 if(cmd==='csv')return {text:csvOut(workspace,b.template)}
 return serialOp(async()=>{
  let s=clone(workspace),out=mutate(s,cmd,b)
  await storeData(s);workspace=s
  if(!s.paused&&s.tasks.some(t=>t.state==='ready'))startQueue()
  return out||{}
 })
}
function mutate(s,cmd,b){
 let k=b.version
 if(cmd==='webTrial'){
  const sample=clone(LIBRARY.jobs.find(x=>x.id==='JX002'))
  const prev=s.jobs.find(j=>j.id===sample.id)
  ensure(prev?.demo,'找不到试跑任务')
  current(s,jobKey(prev),true)
  if(prev.rev>1&&prev.writer!=='样片试跑')return saveJob(s,sample,null,true,true,'样片试跑')
  return saveJob(s,sample,prev,true,true,'样片试跑')
 }
 if(cmd==='new'){
  ensure(b.jobs.length&&b.jobs.length<=50,'一次新建 1 至 50 条')
  return {results:b.jobs.map(row=>saveJob(s,cleanStart(row)))}
 }
 if(cmd==='edit')return saveJob(s,b,current(s,k,true),!!b.approve,!!b.make)
 if(cmd==='restore'){let j=current(s,b.current,true);ensure(s.history[k]?.id===j.id,'找不到原版');return saveJob(s,s.history[k],j,false,false,'版本恢复')}
 if(cmd==='copy')return saveJob(s,{...s.history[k],title:b.title||s.history[k].title,batch:b.batch||'日常制作',mode:'review',demo:false})
 if(cmd==='render'){
  const r={queued:[],skipped:[],exists:[]}
  for(let v of new Set(b.versions))r[enqueue(s,v)].push(v)
  return r
 }
 if(cmd==='pause'){s.paused=b.paused;return}
 if(cmd==='remove'){s.tasks=s.tasks.filter(t=>t.state!=='ready'||!b.versions.includes(t.id));return}
 if(cmd==='checks'){
  ensure(b.checks.length>0&&b.checks.length<=10&&new Set(b.checks).size===b.checks.length&&b.checks.every(v=>v.length<=80),'每类 1 至 10 项，每项不超过 80 字且不重复')
  s.checks[b.kind]=b.checks;return
 }
 if(cmd==='resolve'){
  const n=s.notes.find(x=>x.uid===b.uid);ensure(n,'意见已失效');n.resolved=true;n.closedAt=epoch();return
 }
 if(cmd==='record'||cmd==='review'||cmd==='note'){
  const j=current(s,k),id=j.id
  if(cmd==='record'||b.record){
   let cost={},r=b.record||b
   for(let f of ['minutes','cost','credits'])if(r[f]!=null&&r[f]!==''){ensure(+r[f]>=0&&+r[f]<1e8,'请填写有效的非负数');cost[f]=+r[f]}
   s.costs[id]=cost;if(cmd==='record')return
  }
  ensure(findTask(s,k)?.state==='done','等待合成完成后再审片')
  let ok=b.verdict==='pass'
  if(ok){
   ensure(!s.notes.some(n=>n.id===id&&!n.resolved),'请先处理所有未解决意见')
   ensure(!j.pass&&JSON.stringify(b.checks)===JSON.stringify(s.checks[j.kind]),'请核对最新审片标准')
  }else{
   ensure(b.text&&b.text.length<=300,'请填写 1 至 300 字意见')
   s.notes.push({id,version:k,uid:crypto.randomUUID(),at:epoch(),sec:+b.sec||0,text:b.text,resolved:false})
  }
  if(cmd==='review')s.reviews.push({id,version:k,at:epoch(),kind:j.kind,demo:j.demo,verdict:b.verdict,checks:b.checks})
  s.history[k].pass=j.pass=ok;return
 }
 if(cmd==='star'){
  ensure(b.name.trim()&&!s.recipes.some(x=>x.src===k),'开场已收藏或未填写名称')
  s.recipes.unshift({src:k,name:b.name,...s.history[k].shots[0]});return
 }
 if(cmd==='unstar'){s.recipes=s.recipes.filter(x=>x.src!==k);return}
 if(cmd==='hooks'||cmd==='variant'){
  const original=s.history[b.target||k],lines=cmd==='hooks'?b.hooks:[s.history[k].shots[0]]
  ensure(lines.length&&lines.length<=20,'请输入 1 至 20 个开场')
  let ids=lines.map((h,i)=>{
   ensure(h.text&&h.prompt,'请用竖线隔开台词和画面描述')
   let j=clone(original);j.batch=b.batch||j.batch;j.title=j.title.slice(0,65)+' · 新开场 '+(i+1);j.mode='review';j.voice='off'
   j.shots.forEach(c=>c.lock=true);j.shots[0]={text:h.text,prompt:h.prompt,asset:b.keep?h.asset:'',inSec:b.keep?h.inSec:0,lock:false}
   return saveJob(s,j).id
  })
  return {ids,id:ids[0]}
 }
 if(cmd==='attach'){
  let rows=[]
  for(let version of new Set(b.items.map(x=>x.version))){
   try{
    const prev=current(s,version,true),j=clone(prev),items=b.items.filter(x=>x.version===version)
    for(const x of items){let c=j.shots[x.n];ensure(c&&!c.asset&&!c.lock,'镜头已锁定或已有视频');c.asset=x.asset}
    rows.push({...saveJob(s,j,prev,false,true),count:items.length})
   }catch(err){rows.push({version,error:err.message})}
  }
  return {rows}
 }
 if(cmd==='metrics')return ingest(s,b.csv)
 throw Error('此操作需要桌面版')
}
const csvHead='任务编号,版本,日期,曝光,播放,3秒播放,完播,点击,订单,消耗'
function csvOut(s,tpl){
 const rows=tpl?s.jobs.filter(j=>!j.demo).map(j=>[j.id,j.rev,day(),'','','','','','','']):Object.entries(s.days).map(([uid,arr])=>[...uid.replace('@','-v').split('-v'),...arr])
 return [csvHead,...rows.map(row=>row.join(','))].join('\r\n')
}
function ingest(s,csv){
 let [head,...ls]=lines(csv.replace(/^\uFEFF/,'').replace(/"(\d{1,3}(,\d{3})+)"/g,m=>m.replace(/[",]/g,'')).replaceAll('"',''))
 const labels=(head||'').split(',').map(h=>['转化','转化数','报名','线索','订单数'].includes(h.trim())?'订单':h.trim())
 const idx=csvHead.split(',').map(h=>labels.indexOf(h));ensure(!idx.includes(-1),'请按投放模板填写 UTF-8 CSV')
 let additions={},replace=0
 ls.forEach((line,n)=>{
  let cells=line.split(','),[id,r,date,...vals]=idx.map(i=>(cells[i]||'').trim())
  const k=id.toUpperCase()+'-v'+r.replace(/^v/i,''),uid=k+'@'+date,a=vals.map(Number)
  ensure(s.history[k]&&/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date&&!additions[uid]&&vals.every(Boolean)&&a.every((x,i)=>isFinite(x)&&x>=0&&x<1e13&&(i===6||Number.isInteger(x)))&&a[1]>=a[2]&&a[2]>=a[3],'第 '+(n+2)+' 行的版本、日期或数值有误，或同日同版重复')
  additions[uid]=a;if(s.days[uid])replace++
 })
 ensure(ls.length,'没有找到数据行')
 Object.assign(s.days,additions);return {count:ls.length,replace}
}
