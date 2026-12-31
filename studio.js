'use strict'
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),el=id=>document.getElementById(id),val=id=>el(id)?.value??'',txt=id=>val(id).trim(),e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),copy=v=>JSON.parse(JSON.stringify(v)),key=j=>j.id+'-v'+j.rev,job=id=>D.jobs.find(a=>a.id===id),task=k=>tm.get(k)||{},act=j=>D.active[j.id],now=()=>Date.now()/1000,clock=t=>t?new Date(t*1000).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'',day=n=>{let d=n?new Date(n*1000):new Date();return [d.getFullYear(),String(1+d.getMonth()).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')},sec=n=>String(Math.floor(n/60)).padStart(2,0)+':'+String(Math.floor(n%60)).padStart(2,0),unique=a=>[...new Set(a)],lines=t=>t.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
const paths={board:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',assets:'M3 6h7l2 2h9v12H3z M4 3h7l2 2h6',chart:'M4 4v16h17 M9 16v-5 M14 16V5 M19 16V9',gear:'M9 4l1-2h4l1 2 3 1 2 3-1 3v2l1 3-2 3-3 1-1 2h-4l-1-2-3-1-2-3 1-3v-2L4 8l2-3z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',bot:'M12 2v4 M6 6h12q3 0 3 3v8q0 3-3 3H6q-3 0-3-3V9q0-3 3-3 M8 11v3 M16 11v3 M1 11v4 M23 11v4',plus:'M5 12h14 M12 5v14',check:'M5 12l4 4L19 6',play:'M7 4v16l13-8z',close:'M6 6l12 12 M18 6L6 18',pause:'M8 5v14 M16 5v14',out:'M4 15v5h16v-5 M12 3v12 M7 10l5 5 5-5',up:'M4 15v5h16v-5 M12 15V3 M7 8l5-5 5 5',find:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0 M16 16l5 5',time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',next:'M9 5l7 7-7 7',edit:'M4 20l4-1 13-13-3-3L5 16z M14 7l3 3 M12 20h8',film:'M3 5h18v14H3z M7 5v14 M17 5v14 M3 10h4 M3 14h4 M17 10h4 M17 14h4',warn:'M12 6v8M12 17v1',spark:'M9 4q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8 M18 2q1 4 4 5-3 0-4 4-1-4-4-4 3-1 4-5 M18 16v5 M16 18h5',lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',dots:'M4 12h1M11 12h1M18 12h1',redo:'M4 9a8 8 0 1 1 1 8 M4 4v6h6',note:'M4 4h16v13H9l-5 4z M8 9h8 M8 13h4',box:'M3 8l9-5 9 5-9 5z M3 8v9l9 5 9-5V8 M12 13v9'}
const I=n=>n?`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}"/></svg>`:'',B=(cmd,label,style='',icon='',v='',tip='')=>`<button class="${style}" data-do="${cmd}" data-v="${e(v)}" ${tip?'title="'+e(tip)+'" aria-label="'+e(tip)+'"':''}>${I(icon)}${label}</button>`,opts=(a,v='')=>Object.entries(a).map(([k,n])=>`<option value="${e(k)}" ${k==v?'selected':''}>${e(n)}</option>`).join(''),sel=(id,a,v,ext='')=>`<select id="${id}" ${ext}>${opts(a,v)}</select>`,field=(id,l,v='',ph='',a='')=>`<label>${l}<input id="${id}" value="${e(v)}" placeholder="${e(ph)}" ${a}></label>`,area=(id,v,ph='',r=4)=>`<textarea id="${id}" rows="${r}" placeholder="${e(ph)}">${e(v)}</textarea>`,label=(l,c)=>`<label>${l}${c}</label>`,num=(id,l,v,min=0,max=9999)=>field(id,l,v,'',`type="number" step="any" min="${min}" max="${max}"`),pill=(s,c='dim')=>`<span class="pill ${c}">${e(s)}</span>`,link=(k,x,n,cls="")=>fileButton(k,x,n,cls),meter=(p,c='accent')=>`<div class="meter ${c}"><i style="width:${Math.min(100,100*p)}%"></i></div>`
let D,tm=new Map(),tab='board',batch='',type='',filter='',query='',focus='',picked=new Set(),timer,editing,reviewing,editorTab='',reportKind='',scope=0,assetKind='',searchPage=0,modalName='',refreshing=0,busy=false,confirmFn,returnFn
const dlg=$('#dlg')
function toast(s,err=false){
 if(dlg.open){let a=$('.problem');if(a){a.textContent=s;a.style.background=err?'#49292b':'#273729';a.style.color=err?'#ffb3af':'#cbedbf';return}}
 clearTimeout(timer);el('toast').textContent=s;el('toast').className='on';timer=setTimeout(()=>el('toast').className='',err?6400:3200)
}
function modal(name,t,body,buttons='',cls='',left=''){
 modalName=name
 el('player')?.pause()
 dlg.className=cls;dlg.innerHTML=`<header><h2 class="ell">${t}</h2>${B('close','','quiet next','close','','关闭')}</header><div class="inside">${body}</div><div class="problem"></div>${buttons?`<footer><div class="row wrap">${left}</div><div class="row wrap">${buttons}</div></footer>`:''}`
 if(!dlg.open)dlg.showModal();$('.inside').scrollTop=0
}
function closeDlg(){if(dlg.open)dlg.close();dlg.innerHTML='';modalName='';editing=null;reviewing=null}
dlg.addEventListener('cancel',ev=>{ev.preventDefault();closeDlg()})
function tabs(){
 el('tabs').innerHTML=Object.entries({board:'制作看板',assets:'素材库',chart:'数据复盘'}).map(([k,v])=>B('tab',v,tab==k?'active':'',k,k)).join('')
 el('gear').innerHTML=I('gear');el('buddy').innerHTML=I('bot')+'WorkBuddy'+(D.workAt?'<i class="dot success"></i>':'')
}
async function sync(force=false,draw=true){
 const n=++refreshing,r=await api('state',{since:force?0:D?.gen})
 if(n<refreshing||r.same)return
 D=r;tm=new Map(D.tasks.map(t=>[t.id,t]))
 if(!draw)return
 if(!el('tabs').children.length)tabs()
 if(tab=='board'&&el('listing')&&!force)drawList()
 else render()
 if(modalName=='cloud')cloudList()
}
function render(){
 tabs();if(tab==='board')board();if(tab==='assets')assetsView();if(tab==='chart')report()
}
async function commit(cmd,b,msg,go){
 const r=await api(cmd,b)
 closeDlg();if(go)go(r);await sync(true)
 if(msg)toast(typeof msg==='function'?msg(r):msg)
 return r
}
function reset(){searchPage=0;filter=query=type='';picked.clear()}
function jump(id,bn){focus=id;tab='board';batch=bn||'';reset()}
function state(j){
 const a=act(j),t=task(key(j)),m=a.missing.length,c=j.kind==='ad',notes=D.notes.filter(x=>x.id===j.id&&!x.resolved),v=[0,0,0,0,0]
 let group='need',text='',color='warm',i=0
 if(!a.script)text='待写稿'
 else if(!j.approved)text='待审稿'
 else {
  v[0]=1;i=1
  if(a.busy){let unclear=D.plans.some(p=>p.job===j.id&&p.status==='unclear');text=unclear?'原单待核':'生成中';color=unclear?'warm':'violet';group=unclear?'need':'run'}
  else if(m)text=c?(m===1?'缺第 '+(a.missing[0]+1)+' 镜':'缺 '+m+' 镜'):a.missing[0]===0?'缺主片':'缺插片'
  else{
   v[1]=1;i=2
   if(t.state==='error'){text='合成失败';color='danger'}
   else if(t.state==='ready'){text=D.paused?'已暂停':'排队中';color='violet';group='run'}
   else if(t.state==='running'){text=Math.round(t.pct*100)+'%';color='violet';group='run';if(t.pct>=.89){i=3;v[2]=1}}
   else if(t.state==='done'){
    v[2]=v[3]=1;i=4;group='review';text='待审片';color='violet'
    if(j.pass){v[4]=1;group='pass';color='success';text='已通过'}
    else if(notes.length){text='待修改';color='warm';group='need'}
   }else{group='ready';color='dim';text='待合成'}
  }
 }
 if(v[i]!==1)v[i]=color==='danger'?4:group==='need'?3:2
 return {group,text,color,i,v,t,notes}
}
const baseRows=()=>D.jobs.filter(j=>(!batch||j.batch===batch)&&(!type||j.kind===type)&&(!query||[j.title,j.id,j.batch,j.channel].join(' ').toLowerCase().includes(query.toLowerCase()))),visible=()=>baseRows().filter(j=>!filter||state(j).group===filter),chosen=()=>visible().filter(j=>!picked.size||picked.has(j.id))
function board(){
 $('#main').innerHTML=`<div class="intro split"><div class="row"><h1>制作看板</h1>${sel('batch',{'':'全部批次',...Object.fromEntries(unique(D.jobs.map(j=>j.batch)).map(x=>[x,x]))},batch,'class="batch" aria-label="选择批次"')}</div><div class="row" id="qctl"></div></div>
 <div class="linebar" id="linebar" aria-label="制作流程"></div>
 <div class="progress" id="progress"></div>
 <div class="layout"><div class="panel"><div class="tools">
 <div class="row">${sel('type',{'':'全部类型',...D.kinds},type,'aria-label="筛选类型"')}<div class="search">${I('find')}<input type="search" placeholder="搜索片名" value="${e(query)}" id="search"></div></div>
 <div class="row" id="bulk"></div></div><div id="activeQ"></div>
 <div class="scroll"><div id="listing"></div></div><div class="split foot" id="foot"></div></div>
 <aside class="panel side" id="side"></aside></div>`;drawList()
}
function drawList(){
 const base=baseRows(),rows=visible(),q=base.map(state),slice=32
 if(searchPage*slice>=rows.length)searchPage=0
 const show=rows.slice(searchPage*slice,(searchPage+1)*slice)
 picked=new Set([...picked].filter(id=>rows.some(j=>j.id===id)))
 if(!show.some(j=>j.id===focus))focus=show[0]?.id||''
 const n=base.length||1,done=q.filter(x=>x.t.state==='done').length,values=[['','已成片',done,'accent'],['need','待处理',0,'warm'],['ready','待合成',0,'dim'],['run','制作中',0,'violet'],['review','待审片',0,'violet'],['pass','已通过',0,'success']]
 el('progress').innerHTML=values.map(([k,t,num,c])=>{
  let count=k?q.filter(s=>s.group===k).length:num
  return `<button class="metric ${filter===k?'sel':''}" data-do="filter" data-v="${k}" title="${k?'筛选'+t:'显示全部'}"><div class="row"><b class="${c}">${count}${k?'':'<span> / '+base.length+'</span>'}</b><span>${t}</span></div>${meter(count/n,c)}</button>`
 }).join('')
 webRibbon(base)
 el('qctl').innerHTML=B('webGuide','自动制作','small','spark')+B('webTrial','样片试跑','quiet small','play')+B('pause',D.paused?'继续队列':'暂停队列','quiet small',D.paused?'play':'pause')+B('archive','批量交付','small','out')
 const xs=chosen(),need=xs.filter(j=>state(j).group==='ready'||state(j).t.state==='error').length
 el('bulk').innerHTML=(picked.size?`<small>已选 ${picked.size}</small>`:'')+(xs.some(j=>state(j).t.state==='ready')?B('remove','移出队列','quiet small'):'')+B('queue','批量合成'+(need?' · '+need:''),'small','play')
 const run=D.tasks.find(t=>t.state==='running'&&base.some(j=>key(j)===t.id))
 el('activeQ').innerHTML=run?`<div class="queue"><div class="split"><span class="ell">${e(job(run.id.split('-')[0])?.title)}　·　${e(run.phase)}</span><small>${Math.round(run.pct*100)}%</small></div>${meter(run.pct,'violet')}</div>`:D.paused?'<div class="queue">队列已暂停，点「继续队列」恢复本地合成。</div>':''
 let names=type?D.active[base[0]?.id]?.steps:null
 el('listing').innerHTML=`<div class="gridrow gridhead"><input type="checkbox" id="all" aria-label="选择全部筛选结果" ${picked.size===rows.length&&rows.length?'checked':''}><span>视频任务${filter?' · '+rows.length:''}</span><div class="nodes">${(names||['脚本','素材','合成','质检','审片']).map(s=>'<div>'+s+'</div>').join('')}</div><span>状态</span></div>`+
 (show.length?show.map(jobRow).join(''):`<div class="empty"><p>没有匹配的任务</p>${B('clear','查看全部','small')}</div>`)
 el('all').indeterminate=picked.size>0&&picked.size<rows.length
 el('foot').innerHTML=`<div>共 ${rows.length} 条　${base.some(j=>j.demo)?'样片不计产量 · 仅保存到当前浏览器':''}</div><div class="row">${filter||type||batch||query?B('clear','重置筛选','quiet small'):''}${rows.length>slice?B('page','上一页','small','',-1)+`${searchPage+1} / ${Math.ceil(rows.length/slice)}`+B('page','下一页','small','',1):B('rules','审片标准','quiet small','check')}</div>`
 preview()
}
function cover(j){
 let id=j.shots[0]?.asset||j.base
 return `<div class="cover">${j.demo&&j.rev===1&&/^JX00[1-6]$/.test(j.id)?`<img src="media/${j.id}.jpg" alt="">`:id?`<video muted preload="metadata" src="${assetURL(id)}#t=0.2"></video>`:I(j.kind==='novel'?'note':'film')}</div>`
}
function jobRow(j){
 let {v,text,t,group,color}=state(j)
 const n=v.map((x,i)=>`<button data-do="node" data-v="${j.id}-${i}" class="node ${['','ok','wait','todo','fail'][x]}" title="${act(j).steps[i]} · ${['待开始','完成',text,text,'失败'][x]}" aria-label="${act(j).steps[i]}"><span>${x===0?i+1:I(['','check',group==='review'?'play':'time','warn','warn'][x])}</span></button>`).join('')
 return `<div class="gridrow job ${focus===j.id?'focus':''}" data-id="${j.id}" tabindex="0"><input type="checkbox" class="pick" data-id="${j.id}" aria-label="选择 ${e(j.title)}" ${picked.has(j.id)?'checked':''}>
 <div class="row">${cover(j)}<div class="grow"><div class="name" title="${e(j.title)}">${e(j.title)}</div><div class="detail ell">${D.kinds[j.kind]}　·　${sec(act(j).duration)}　·　v${j.rev}</div></div></div><div class="nodes">${n}</div><div class="indicator ${color}"><span class="dot"></span>　${text}${t.state==='running'?meter(t.pct,'violet'):''}</div>
 ${B('open','','next quiet','next',j.id,'打开任务')}</div>`
}

function player(j,id='player',k=key(j)){
 const done=task(k).state==='done',source=done?resultURL(k):j.shots?.find(s=>s.asset)?.asset||j.base,nov=j.kind==='novel'
 return source?`<div class="screen">${done&&j.demo&&/^JX00[1-6]$/.test(j.id)&&j.rev===1?`<img class="haze" src="media/${j.id}.jpg" alt="">`:''}<video id="${id}" playsinline controls preload="metadata" src="${done?source:assetURL(source)}#t=0.001"></video></div>`:`<div class="screen empty">${I(nov?'note':'film')}<p>${e(nov?j.body?.slice(0,110):j.brief?.slice(0,80))||'尚未添加素材'}</p><small>${nov?'合成后可预览滚屏':'在编辑中添加'}</small></div>`
}
function preview(){
 const j=job(focus),side=el('side')
 if(!j){side.innerHTML='<div class="empty">选择任务预览</div>';side.dataset.mark='';return}
 const {t,notes,text,color}=state(j),done=t.state==='done',k=key(j),r=t.result,a=act(j),mark=k+t.state
 if(side.dataset.mark!==mark){
  side.innerHTML=`<div class="row playerhead">${I('film')}<strong>${done?'成片预览':'素材预览'}</strong><div class="grow"></div>${B('versions','v'+j.rev,'small quiet','time',j.id)}${B('more','','quiet small','dots',j.id,'更多操作')}</div>${player(j)}${timeline(j)}<div class="bottom stack"></div>`;side.dataset.mark=mark
 }
 const issue=t.error||notes[0]?.text||r?.warnings?.[0]
 $('#side .bottom').innerHTML=`<div><div class="split"><h2 class="ell">${e(j.title)}</h2>${pill(text,color)}</div><p class="dim">${j.id}　·　${D.kinds[j.kind]}　·　${done?r.width+' × '+r.height:sec(a.duration)}${j.demo?'　·　样片':''}</p></div>
 ${done?B('webTracks','查看分轨 · '+webLayers(j).length+' 轨','small','film',k):''}
 ${issue?`<p class="listmsg warm ell" title="${e(issue)}">${e(issue)}</p>`:''}
 <div class="row">${B('edit','编辑','grow','edit',j.id)}${done?(j.pass?link(k,'zip','交付','pri grow'):B('review','审片','pri grow','play',j.id)):a.busy?B('cloud','查看进度','pri grow','spark'):a.script&&j.approved&&!a.missing.length?['ready','running'].includes(t.state)?pill(text,color):B('queueOne',t.state==='error'?'重试':'合成','pri grow','play',j.id):B('edit',!a.script?'写文稿':!j.approved?'审稿':'补素材','pri grow','plus',j.id)}</div>`
}
function more(j){
 const k=key(j),s=state(j)
 modal('more',e(j.title),`<div class="stack"><div class="split"><small>${k}　·　${D.kinds[j.kind]}</small>${pill(s.text,s.color)}</div>
 <div class="form">${B('edit','编辑任务','','edit',j.id)}${B('versions','版本记录','','time',j.id)}${B('copy','套用为正式任务','','plus',j.id)}${B('record','登记工时与费用','','chart',j.id)}${B('buddyJob','WorkBuddy 文稿','','bot',j.id)}${j.kind==='ad'&&s.t.state==='done'?B('hooks','批量换开场','','spark',j.id)+B('creative','开场收藏','','box',j.id):''}</div>
 ${s.t.state==='done'?`<div class="form sep">${B('review','审片','','check',j.id)}${link(k,'mp4','成片 MP4')}${link(k,'zip','交付包')}${link(k,'srt','字幕 SRT')}${link(k,'otioz','工程 OTIOZ')}</div>${jyButton(j)}`:''}
 </div>`)
}
function hooks(j){
 modal('hooks','批量换开场',`<div class="stack"><p>保留第 2–5 镜，只重做前三秒。每行一版，用竖线隔开台词和画面。</p>${field('hookBatch','批次',j.batch)}${area('hookText','','这一口，猜得到吗？｜微距跟随橙片落入冰杯\n你先看见橙还是咖啡？｜俯拍双手同时放下两杯饮品',6)}<small>最多 20 版，保存后先审稿。${j.demo?'从样片拆出的版本仍是样片。':''}</small></div>`,B('makeHooks','创建版本','pri','plus',j.id))
}
function times(j,mini=false){
 let r=D.costs[j.id]||{}
 return `<div class="stack tight"><div class="form three">${num('minutes','人工 · 分钟',r.minutes??'') }${num('cost','制作费 · 元',r.cost??'')}${num('credits','实际积分',r.credits??'')}</div><small>填整条任务各版累计值，不含投放费。留空为未登记，0 表示已确认无成本。${j.demo?'样片数据不计入复盘。':''}</small></div>`
}
function record(j){modal('record','投入记录 · '+e(j.title),times(j),B('saveCost','保存','pri','check',key(j)))}
async function saveCost(k){await api('record',{version:k,minutes:val('minutes'),cost:val('cost'),credits:val('credits')})}
function confirmBox(title,desc,label,fn){
 confirmFn=fn;modal('confirm',e(title),`<p>${e(desc)}</p>`,B('close','取消')+B('ok',e(label),'pri'))
}
async function queue(rows){
 let ks=rows.map(key)
 if(!ks.length)throw Error('请先选择任务')
 let r=await api('render',{versions:ks});await sync(true);toast(`新排队 ${r.queued.length} 条，已在队列或有成片 ${r.exists.length} 条，未就绪 ${r.skipped.length} 条`)
}
function saveText(text,filename){let u=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'}));download(u,filename);setTimeout(()=>URL.revokeObjectURL(u),30000)}
function download(url,name){let a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()}
async function clipboard(t){try{await navigator.clipboard.writeText(t);toast('已复制')}catch{modal('clipboard','复制以下内容',area('ct',t,'',10));el('ct').select()}}
const kindTips={ad:'五镜各 3 秒，支持逐镜生成、换镜与锁镜。',novel:'正文连续上滚，按段落排版。每段之间保留换行。',relax:'竖屏底片循环播放，口播、字幕和重点贴字按时间对齐。',course:'保留讲师原声，按时间插入课件或画中画。'}
const placeholders={ad:'橙香美式｜鲜橙遇上咖啡。｜冰块先入杯。｜倒进咖啡。｜橙片贴杯壁。｜到店看一看。',novel:'末班车｜雨停的时候，那辆消失的车又回来了。\\n车上只有一个人。',relax:'彩虹挑战｜你猜哪一排先翻面？｜先看蓝色。｜最后是粉色。',course:'摄影入门｜先看主体。｜再找光线。｜把反光板移到右边。'}
function newBatch(k='ad'){
 modal('new','新建批次',`<div class="stack"><div class="segment" id="kinds">${Object.entries(D.kinds).map(([a,n])=>B('chooseKind',n,a===k?'active':'','',a)).join('')}</div><p class="muted" id="kTip"></p>
 <div class="form">${field('bn','批次',batch&&batch!=='四类样片'?batch:'制作 · '+day().slice(5))}${label('处理方式',sel('mode',{review:'先审稿',direct:'素材齐全后自动合成'}))}</div>
 <div class="form">${field('channel','投放渠道','快手') }${label('输入方式',sel('entry',{}))}</div>
 <div id="newSpecs"></div><div><div class="split"><h3 id="formatLine"></h3>${B('example','填入示例','small quiet')}</div>${area('batchText','','',5)}
 <div class="split wrap"><small id="newHint"></small><small id="lineCount"></small></div></div>
 <small>每行一条，最多 50 条。素材保存在当前浏览器，生成新画面需自行使用即梦。</small></div>`,B('create','创建任务','pri','plus'), 'mid',B('uploadText','导入 TXT','quiet small','up'))
 chooseKind(k)
}
function assetOpts(k,v='',empty='暂不选择'){return Object.fromEntries([['',empty],...D.assets.filter(a=>k.split(' ').includes(a.kind)).map(a=>[a.id,a.name+(a.dur?' · '+Math.round(a.dur*10)/10+'s':'')])])}
function chooseKind(k){
 $$('#kinds button').forEach(b=>b.classList.toggle('active',b.dataset.v===k));el('kTip').textContent=kindTips[k]
 el('channel').value=k==='course'?'B 站':'快手'
 el('entry').innerHTML=opts({...k==='ad'?{draft:'本地起稿 · 五镜模板'}:{},script:k==='novel'?'已有原文':'已有脚本',brief:'需求WorkBuddy 文稿'},k==='ad'?'draft':'script')
 el('newSpecs').innerHTML=['course','relax'].includes(k)?`<div class="form">${label(k==='course'?'共用讲解视频':'共用底片',sel('newBase',assetOpts('base')))}${num('newDur','时长 · 秒',k==='course'?30:24,3,1800)}</div>`:''
 formatNew()
}
const newKind=()=>$('#kinds .active').dataset.v
function formatNew(){
 let k=newKind(),m=val('entry'),a=m==='script',b=m==='draft'
 const ph=a?placeholders[k]:b?'橙香美式｜鲜橙搭配咖啡｜到店看看吧':'橙香美式｜快手商家广告，突出橙片入杯的动作'
 el('formatLine').textContent=a?(k==='novel'?'片名｜原文':k==='ad'?'片名｜第一句｜第二句｜第三句｜第四句｜第五句':'片名｜第一句｜第二句｜…'):b?'商品名｜已确认卖点｜行动引导':'片名｜需求'
 el('batchText').placeholder=ph;el('newHint').textContent=['course','relax'].includes(k)?'使用不同主片时，片名写作 @文件名.mp4::片名。课程按主片时长。':a?(k==='novel'?'正文中的换行写成 \\n，单篇也可直接导入原文。':'用 | 或 ｜ 分隔，可粘贴表格列。'):b?'按已填信息起稿，发布前核对卖点。':'创建待写稿任务，可复制 WorkBuddy 指令。';countNew()
}
function countNew(){el('lineCount').textContent=lines(val('batchText')).length+' / 50'}
function localDraft(name,fact,cta,i){
 let name0=name.split(' · ')[0]
 let ending=cta||'点进来看看'
 if(/橙|美式|冰咖/.test(name+fact)&&/橙/.test(fact)&&/咖啡|美式/.test(name+fact)){
   return [['橙子，怎么进了咖啡杯？','今天的主角，'+name0,fact,'转一下杯子，看看分层',ending],
   ['先看冰块上的这一抹橙','倒入咖啡，再看一眼',fact,'这杯叫'+name0,ending]][i%2]
 }
 let a=[['选'+name0+'，你会看哪儿？','先看它怎么用',fact,'这个细节，你注意到了吗？',ending],
 ['这个细节，别划走','把'+name0+'放近一点',fact,'再从侧面看一遍',ending],
 ['这是什么？先别猜','给你一个近景',fact,'这就是'+name0,ending]]
 return a[i%a.length]
}
async function create(){
 let k=newKind(),how=val('entry'),bn=txt('bn')
 if(!bn||!txt('batchText'))throw Error('请写批次和任务内容')
 let rows=lines(val('batchText')).map((s,i)=>{
  let [title,...a]=s.split(/[|｜\t]/).map(t=>t.trim())
  if(!title||!a[0])throw Error('第 '+(i+1)+' 行请用竖线隔开标题与内容')
  let j={title,kind:k,batch:bn,channel:txt('channel'),mode:val('mode'),brief:how==='script'?'':a.join('，')}
  if(how==='draft')j.lines=localDraft(title,a[0],a[1],i)
  if(how==='script'){if(k==='novel')j.body=a.join('｜').replaceAll('\\n','\n');else j.lines=a}
  if(el('newDur')){
   j.base=val('newBase');j.duration=+val('newDur')
   if(title.startsWith('@')){
    let [src,...name]=title.slice(1).split('::'),found=D.assets.filter(m=>m.kind==='base'&&m.name===src)
    if(found.length!==1||!name.join('::').trim())throw Error('第 '+(i+1)+' 行主片文件名须在素材库中唯一，且提供片名')
    j.title=name.join('::').trim();j.base=found[0].id
    if(k==='course')j.duration=Math.min(found[0].dur,1800)
   }
  }
  return j
 })
 let r=await commit('new',{jobs:rows},r=>`已建 ${r.results.length} 条，自动排队 ${r.results.filter(a=>a.queued).length} 条`,r=>jump(r.results.at(-1).id,bn))
 if(how==='brief')buddy(r.results.map(t=>job(t.id)))
}
function pick(accept,cb,multi=false){
 const p=el('picker');p.value='';p.accept=accept;p.multiple=multi
 p.onchange=async()=>{if(!p.files.length)return
 try{await cb([...p.files])}catch(x){toast(x.message,true)}}
 p.click()
}
const accept={video:'video/mp4,.mp4',audio:'audio/*',image:'.png,.jpg,.jpeg,.webp',base:'.mp4,.mov'},assetNames={video:'广告分镜',base:'主片 / 底片',image:'图片',audio:'声音'}
function assetsView(){
 el('main').innerHTML=`<div class="split intro"><div class="row"><h1>素材库</h1><small>${D.assets.length} 份素材</small></div><div class="row">${sel('upKind',assetNames,assetKind||'video') }${B('uploadAssets','添加素材','pri','up')}</div></div><div class="stack"><div class="row wrap">${Object.entries({'':'全部',...assetNames}).map(([k,n])=>B('assetTab',n,assetKind===k?'':'quiet','',k)).join('')}</div>
 <small>广告分镜使用 9:16 动态 MP4，至少 3 秒。讲师视频和解压底片选「主片 / 底片」，支持 MP4、MOV。图片仅作插片。</small>
 <div class="assetgrid">${D.assets.filter(a=>!assetKind||a.kind===assetKind).reverse().map(a=>`<div class="panel assetcard"><div class="content">${a.kind==='image'?`<img src="${assetURL(a.id)}" alt="${e(a.name)}">`:a.kind==='audio'?`<audio controls preload="none" src="${assetURL(a.id)}"></audio>`:`<video controls playsinline preload="metadata" src="${assetURL(a.id)}#t=0.01"></video>`}</div><div class="meta"><div class="ell" title="${e(a.name)}">${e(a.name)}</div><div class="split"><small>${assetNames[a.kind]} ${a.dur?+a.dur.toFixed(1)+'s':''}</small>${B('assetId','复制 ID','quiet small','',a.id)}</div></div></div>`).join('')||'<p class="empty">暂无这类素材</p>'}</div></div>`
}
async function uploadAssets(k,files){
 let errors=[],n=0
 for(let f of files){toast('正在处理 '+(++n)+' / '+files.length+'　'+f.name)
 try{await upload(f,k)}catch(x){errors.push(f.name+' · '+x.message)}}
 assetKind=k;await sync(true);if(errors.length)modal('errors','有 '+errors.length+' 份素材未能导入',errors.map(s=>'<p>'+e(s)+'</p>').join(''));else toast('已添加 '+n+' 份素材')
}

const picks=(id,k,value,empty)=>`<div class="row"><select class="grow" id="${id}">${opts(assetOpts(k,'',empty),value)}</select>${B('uploadTo','','small quiet','up',id+'|'+k.split(' ')[0],'上传素材')}</div>`
function edit(j,target=-1){
 editing=copy(j)
 const k=j.kind,t=task(key(j)),a=act(j),n=state(j).notes
 let voice={'off':'静音字幕',...k==='novel'?{}:{...D.env.voice?{auto:'系统配音'}:{},source:k==='course'?'讲师原声':'视频原声'},...Object.fromEntries(D.assets.filter(x=>x.kind==='audio').map(x=>[x.id,x.name]))}
 if(j.voice==='auto'&&!D.env.voice)voice.auto='配音暂不可用'
 let media=`<div class="form three">${label('输出画质',sel('quality',{'720':j.demo&&j.kind!=='course'?'540p 样片':'720p','1080':'1080p'},j.quality||'720'))}<div class="stack tight"><small>声音</small><div class="row">${sel('voice',voice,j.voice,'class="grow"') }${B('uploadTo','','small quiet','up','voice|audio','上传口播')}</div></div><div class="stack tight"><small>背景音</small>${picks('bed','audio',j.bed,'无')}</div></div>`
 let body=`<div class="editor">
 <div class="stack pinned">${player(j,'editorPlayer')}<div class="stack tight"><div class="split"><small>${t.state==='done'?'当前成片':'原始素材'}　·　v${j.rev}</small>${pill(state(j).text,state(j).color)}</div>
 <small>${kindTips[k]}</small>
 ${t.error?'<p class="notice">'+e(t.error)+'</p>':''}
 ${n.map(x=>`<div class="note warm">${sec(x.sec)}　${e(x.text)}</div>`).join('')}
 ${a.warnings.map(x=>`<p class="warm">${e(x)}</p>`).join('')}
 ${j.demo?'<small>样片不计入正式复盘。可从更多操作套用为正式任务。</small>':''}</div></div>
 <div class="stack"><div class="form">${field('title','片名',j.title)}${label('流程',sel('mode',{review:'先审稿',direct:'直接合成'},j.mode))}</div>
 <details ${!a.script?'open':''}><summary>需求与渠道</summary><div class="stack">${area('brief',j.brief,'需求、卖点、限制',3)}<div class="form three">${field('batchName','批次',j.batch)}${field('channel','渠道',j.channel)}${field('target','转化目标',j.target)}</div></div></details>
 ${k==='ad'?`<div class="split"><h2>五镜脚本</h2><div class="row">${B('pasteLines','粘贴脚本','small')}${B('genLines','模板起稿','small','spark')}</div></div><small>修改画面描述会清空旧视频，改台词保留素材。锁镜后需先解锁保存，再修改。</small><div id="shots"></div>${field('reference','参考图备注',j.reference,'可选，记录商品外观要求')}`:
 k==='novel'?`<div class="split"><h2>滚屏原文</h2>${B('novelText','导入正文','small','up')}</div>${area('body',j.body,'粘贴已获授权的正文，按段落换行。',12)}
 <div class="form three">${label('纸色',sel('paper',{warm:'暖黄',plain:'素白',night:'夜读'},j.paper))}${num('font','字号',j.font,28,54)}${num('speed','滚速 · 像素 / 秒',j.speed,10,88)}</div><small>保存后根据字数与滚速计算片长。长文配音可导入完整录音。</small>`:
 `<div class="stack tight"><h3>${k==='course'?'讲师主视频':'解压底片'}</h3>${picks('base','base video',j.base,'选择视频')}<div class="row"><small id="baseInfo" class="grow"></small>${B('fitBase','使用剩余时长','small quiet')}</div></div>
 <div class="form three">${num('duration','总时长 · 秒',j.duration,3,1800)}${num('offset','主片入点 · 秒',j.offset)}${k==='course'?label('画幅',sel('ratio',{'16:9':'16:9 横屏','9:16':'9:16 竖屏'},j.ratio)):'<div></div>'}</div>
 ${k==='course'?field('lecturer','讲师信息',j.lecturer,'姓名 · 课程名'):''}
 <div class="split wrap"><h2>字幕与插片</h2><div class="row">${B('cueText','粘贴台词','small')}${B('srt','导入 SRT','small','up')}</div></div>
 <small>时间以成片起点为 0。插片可选全屏或画中画，声音保持主轨。图片和长视频也能在素材库上传。</small><div id="cues" class="stack"></div>${B('addCue','添加一段','quiet','plus')}`}
 <div class="stack sep">${media}<small>网页使用原声或导入音频，不自动重配台词。合成期间请保持页面在前台。</small><div class="form">${field('brand','角标',j.brand,'品牌或系列名','maxlength="14"') }${field('legal','说明文字',j.legal,'以实际活动条件为准','maxlength="52"')}</div></div></div></div>`
 const locked=a.busy||['running','ready'].includes(t.state)
 modal('edit',D.kinds[k]+'　·　'+j.id,body,locked?'<small>正在制作，结束后可修改。</small>'+B('close','关闭'):B('saveEdit','保存草稿')+B('approveEdit','确认并制作','pri','play'),'wide',B('copyGuide','复制改稿指令','quiet small','bot',j.id))
 if(k==='ad')drawShots()
 if(k==='relax'||k==='course'){drawCues();baseInfo()}
 if(target===1){let q=$('#shots .missing')||el('base')||el('body');q?.scrollIntoView({block:'center'})}
}
function drawShots(){
 el('shots').innerHTML=editing.shots.map((s,i)=>`<div class="shot ${!s.asset?'missing':''}"><div class="stack tight">
 <small class="time">0${i+1}　${sec(i*3)}</small>${s.asset?`<video controls muted playsinline preload="metadata" src="${assetURL(s.asset)}#t=${s.inSec||.01}"></video>`:'<div class="placeholder">待补视频</div>'}
 <label class="check"><input type="checkbox" id="lock${i}" ${s.lock?'checked':''}>锁镜</label></div>
 <fieldset class="stack tight" ${s.lock?'disabled':''}><input id="text${i}" value="${e(s.text)}" placeholder="${['开场钩子','使用场景','商品动作','细节展示','行动引导'][i]} · 台词" maxlength="48">
 ${area('prompt'+i,s.prompt,'连续动作、景别与镜头运动',2)}
 <div class="row"><input id="em${i}" value="${e(s.em)}" placeholder="黄字词"><input id="tag${i}" value="${e(s.tag)}" placeholder="重点贴字"></div>
 <div class="row">${sel('asset'+i,assetOpts('video','','选择分镜'),s.asset)}<small>入点</small><input id="in${i}" type="number" step=".1" min="0" value="${s.inSec||0}">
 ${B('uploadTo','','small','up','asset'+i+'|video','上传分镜')}</div></fieldset></div>`).join('')
}
function readShots(){
 editing.shots.forEach((s,i)=>{
  let old=job(editing.id).shots[i]
  if(!old?.lock){
   Object.assign(s,{text:txt('text'+i),prompt:txt('prompt'+i),asset:val('asset'+i),inSec:+val('in'+i)})
   for(let k of ['em','tag'])if(txt(k+i)||k in s)s[k]=txt(k+i)
  }
  s.lock=el('lock'+i).checked
 })
}
function drawCues(){
 el('cues').innerHTML=editing.cues.map((c,i)=>`<div class="cue stack tight"><div class="row"><small class="mono">#${i+1}</small>
 <input type="number" step=".1" id="from${i}" value="${c.start}" aria-label="开始秒数">至
 <input type="number" step=".1" id="to${i}" value="${c.end}" aria-label="结束秒数"><small>秒</small>
 <div class="grow"></div>${B('seekCue','','small quiet','play',i,'定位') }${B('delCue','','small quiet','close',i,'删除段落')}</div><div class="row"><input class="grow" id="ct${i}" value="${e(c.text)}" placeholder="字幕或口播"><input style="width:29%" id="tag${i}" value="${e(c.tag)}" placeholder="重点贴字"></div>
 <div class="row">${sel('ca'+i,assetOpts('image base video','','不插片'),c.asset||'')}${sel('pos'+i,{full:'全屏',pip:'画中画'},c.pos)}${B('uploadTo','','small quiet','up','ca'+i+'|image','插入图片') }${B('uploadTo','','small quiet','film','ca'+i+'|base','插入视频')}</div></div>`).join('')||'<div class="empty">粘贴讲稿或添加字幕时间段</div>'
}
function readCues(){
 editing.cues.forEach((c,i)=>{
  Object.assign(c,{start:+val('from'+i),end:+val('to'+i),text:txt('ct'+i),tag:txt('tag'+i),asset:val('ca'+i),pos:val('pos'+i)})
 })
}
function readEdits(){
 let a=editing
 for(let k of ['title','mode','quality','channel','target','brief','brand','legal','base','ratio','lecturer','body','paper','voice','bed','reference'])if(el(k))a[k]=txt(k)
 for(let k of ['duration','offset','font','speed'])if(el(k))a[k]=+val(k)
 a.batch=txt('batchName')
 if(a.kind==='ad')readShots()
 if(a.cues)readCues()
 return {...a,version:key(a)}
}
async function saveEdit(approve){
 let data=readEdits()
 if(approve){data.approve=true;data.make=true}
 if(data.voice?.startsWith('ar')&&cuesFor(data).map(s=>s.text).join('')!==cuesFor(job(data.id)).map(s=>s.text).join('')){
  if(!confirm('台词已更改。原配音不会随文字更新，改为静音字幕版继续吗？取消可先导入配音。'))return
  data.voice='off'
 }
 if(editing.kind==='ad'&&data.shots.some(s=>s.lock&&(!s.asset||!s.prompt||!s.text)))throw Error('请先补齐分镜和视频再锁镜')
 await commit('edit',data,r=>r.queued?'已排队合成，请保持页面在前台':approve?'已审稿，等待补齐素材':'已保存 '+r.version,r=>jump(r.id,data.batch))
}
function importSrt(t){
 const stamp=x=>{let [h,m,s]=x.replace(',','.').split(':');return Number(h)*3600+Number(m)*60+Number(s)}
 let blocks=t.trim().replaceAll('\r','').split(/\n\s*\n+/)
 return blocks.map((b,i)=>{
  let ls=b.split('\n'),n=ls.findIndex(s=>s.includes('-->'))
  if(n<0)throw Error('第 '+(i+1)+' 条 SRT 格式错误')
  let [a,z]=ls[n].split('-->').map(s=>stamp(s.trim().split(' ')[0]))
  if(!Number.isFinite(a+z))throw Error('时间码格式错误')
  return {start:a,end:z,text:ls.slice(n+1).join(' ')}
 })
}
function baseInfo(){
 let a=D.assets.find(x=>x.id===val('base'));el('baseInfo').textContent=a?'总长 '+a.dur+' 秒'+(a.audio===false?' · 无原声':''):'支持 MP4 或 MOV'
}
function inlineLines(mode){
 let p=el('inline');if(p)p.remove()
 let shots=mode!=='cueText',gen=mode==='genLines'
 const node=el(shots?'shots':'cues')
 node.insertAdjacentHTML('beforebegin',`<div id="inline" class="box stack">${gen?field('fact','商品或服务',txt('title'))+field('selling','已核实卖点','','鲜橙搭配咖啡')+field('cta','行动引导','','进店看看'):area('replaceLines','',shots?'每行一句，共五句。保留锁镜。':'每行一句，按总时长均分，替换当前字幕与插片。',5)}<div class="row">${B('cancelInline','取消','small') }${B('applyLines',gen?'填入模板':'应用','small pri','',mode)}</div></div>`)
 el('inline').scrollIntoView({block:'center'})
}
function applyLines(mode){
 let gen=mode==='genLines',ls=gen?localDraft(txt('fact'),txt('selling'),txt('cta'),0):lines(val('replaceLines'))
 if(!ls.length||ls.some(x=>!x))throw Error('请填写文案及卖点')
 if(mode==='cueText'){
  let l=+val('duration');editing.cues=ls.map((text,i)=>({start:+(i*l/ls.length).toFixed(3),end:+((i+1)*l/ls.length).toFixed(3),text}));drawCues()
 }else{
  if(ls.length!==5)throw Error('请填写五句')
  readShots();editing.shots.forEach((s,i)=>{if(!s.lock){s.text=ls[i];if(!s.prompt)s.prompt=txt('title')+'，'+['近景动作开场','自然使用场景','跟拍关键动作','微距质感细节','完整商品定格'][i]+'。'+ls[i]+'。画面不出现文字。'}});drawShots()
 }
 el('inline').remove()
}
function uploadTo(v){
 let [id,k]=v.split('|')
 pick(accept[k],async files=>{
  const node=el(id);toast('正在处理素材…')
  let a=await upload(files[0],k);await sync(true,false)
  if(el(id)!==node)return
  node.add(new Option(a.name,a.id));node.value=a.id;node.dispatchEvent(new Event('change',{bubbles:true}));toast('已导入，保存后生效')
 })
}
function review(j){
 const k=key(j),s=state(j),r=s.t.result
 if(!r)return edit(j)
 reviewing=copy(j)
 const older=D.tasks.filter(t=>t.id.startsWith(j.id+'-')&&t.state==='done'&&t.id!==k)
 modal('review',`审片　<span class="dim">${k}</span>`,`<div class="playrow">
 <div class="stack pinned"><div class="compare" id="compare">${player(j,'qcPlayer')}</div>
 <div class="split"><strong class="ell">${e(j.title)}</strong>${pill(s.text,s.color)}</div>
 ${older.length?`<div class="row">${sel('compareTo',{'':'选择旧版对比',...Object.fromEntries(older.map(x=>[x.id,x.id]))})}${B('syncPlay','同步播放','small','play')}</div>`:''}
 <div class="row wrap">${link(k,'mp4','MP4','small') }${link(k,'srt','字幕','small') }${link(k,'zip','交付包','small') }</div>
 ${jyButton(j)}</div>
 <div class="stack"><div class="stack tight"><div class="split"><h3>技术质检</h3><small>合成 ${r.elapsed} 秒</small></div><div class="form" style="gap:7px">${r.info.map(x=>`<small class="success">✓　${e(x)}</small>`).join('')}</div>
 ${r.warnings.map(x=>`<div class="notice">${e(x)}</div>`).join('')}
 ${[...r.black,...r.freeze].map(t=>B('seekNote',sec(t),'small','time',t)).join('')}</div>
 <div class="sep reviews"><h3>${D.kinds[j.kind]} · 人工确认</h3>${D.checks[j.kind].map(c=>`<label class="check"><input class="rule" type="checkbox" value="${e(c)}" ${j.pass?'checked':''}>${e(c)}</label>`).join('')}</div>
 <div class="stack tight sep"><div class="split"><h3>审片意见</h3><small id="curTime" class="mono">00:00</small></div>
 <div id="allNotes" class="stack tight"></div>
 ${area('comment','','暂停在问题位置，写下修改意见…',2)}<div class="split">${B('addNote','记录时间点','small','note')}${B('return','退回修改','small warm','redo')}</div></div>
 <details><summary>累计人工与制作费</summary>${times(j)}</details></div></div>`,
 B('edit','编辑','', 'edit',j.id)+(j.pass?B('close','已通过','pri','check'):B('pass','通过审片','pri','check')),'wide',B('copyGuide','复制返修指令','quiet small','bot',j.id))
 drawNotes()
 el('qcPlayer').ontimeupdate=()=>{if(el('curTime'))el('curTime').textContent=sec(el('qcPlayer').currentTime)}
}
function drawNotes(){
 el('allNotes').innerHTML=D.notes.filter(n=>n.id===reviewing.id).reverse().map(n=>`<div class="note"><div class="split">${B('seekNote',n.version.split('-')[1]+'　'+sec(n.sec),'small quiet','time',n.sec)}${n.resolved?'<small>已处理</small>':B('resolve','标为已处理','small','check',n.uid)}</div><p>${e(n.text)}</p></div>`).join('')
}
async function decision(cmd){
 let j=reviewing,k=key(j),text=txt('comment'),b={version:k,text,sec:el('qcPlayer').currentTime,verdict:cmd,checks:$$('.rule:checked').map(x=>x.value)}
 if(cmd==='pass'&&text)throw Error('有尚未提交的审片意见，请先记录或清空')
 if(cmd==='pass'&&b.checks.length!==D.checks[j.kind].length)throw Error('请逐项确认审片标准')
 if(cmd!=='pass'&&!text)throw Error('请先填写修改意见')
 if(cmd==='addNote'){await api('note',b);await sync(true);el('comment').value='';drawNotes();toast('已记录意见');return}
 b.record={minutes:val('minutes'),cost:val('cost'),credits:val('credits')};await commit('review',b,cmd==='pass'?'已通过审片':'已退回，修改后会保留原版')
 if(cmd==='return')edit(job(j.id))
}
async function versions(j){
 let history=await api('history',{id:j.id})
 modal('versions','版本记录 · '+j.id,`<div class="stack">${history.map(x=>`<div class="box stack tight"><div class="split"><h3>v${x.rev}　${e(x.title)}</h3><small>${clock(x.stamp)}　${e(x.writer)}</small></div><p class="dim">${e(x.hook)}</p>
 <div class="row wrap">${x.rev===j.rev?pill('当前版本','success'):B('restore','恢复为新版','small','redo',x.id)}${task(x.id).state==='done'?B('watchOld','预览','small','play',x.id)+link(x.id,'zip','下载','small'):''}
 ${D.reviews.filter(z=>z.version===x.id).map(z=>pill(z.verdict==='pass'?'通过':'退回')).join('')}</div></div>`).join('')}</div>`)
}

const ratio=(a,b,d=1)=>b?(100*a/b).toFixed(d)+'%':'—',amount=(a,b=1)=>b?'¥'+(a/b).toFixed(2):'—',avg=a=>a.length?(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1):'—'
const aim={ad:['3 秒留存','同商品、同受众测试不同开场，保留后四镜。','商品是否一致，开头动作是否清楚'],novel:['完播率','保持正文不变，分别试不同开篇悬念或滚速。','阅读密度与结尾断点'],relax:['完播率','用同一口播更换底片，复查循环接点和贴字。','口播节奏与画面接缝'],course:['点击转化','对照讲师出镜和课程实例开场，追踪有效报名。','讲解连续性与报名引导']}
function aggregates(){
 let from=new Date();from.setDate(from.getDate()-Math.max(0,scope-1))
 const within=date=>!scope||date>=day(from.getTime()/1000)&&date<=day(),match=j=>j&&!j.demo&&(!reportKind||j.kind===reportKind),first=new Map(),passed=new Map(),cur=new Map()
 for(let r of D.reviews)if(match(r)){if(!first.has(r.id))first.set(r.id,r);if(r.verdict==='pass'&&!passed.has(r.id))passed.set(r.id,r);cur.set(r.id,r)}
 const tested=[...first.values()].filter(r=>within(day(r.at))),accepted=[...passed.values()].filter(r=>within(day(r.at))&&job(r.id)?.pass),used=x=>accepted.map(r=>D.costs[r.id]?.[x]).filter(Number.isFinite)
 let groups=new Map()
 for(let [u,a] of Object.entries(D.days)){
  let [k,date]=u.split('@'),m=D.versions[k]
  if(!within(date)||!match(m))continue
  if(!groups.has(k))groups.set(k,{...m,version:k,data:Array(7).fill(0)})
  groups.get(k).data=groups.get(k).data.map((v,n)=>v+a[n])
 }
 let rows=[...groups.values()].sort((a,b)=>b.data[0]-a.data[0])
 const sum=arr=>arr.reduce((a,o)=>a.map((v,i)=>v+o.data[i]),Array(7).fill(0))
 return {match,tested,accepted,used,rows,sum,total:sum(rows)}
}
function report(){
 const {match,tested,accepted,used,rows,sum,total}=aggregates(),ms=used('minutes'),cost=used('cost'),cr=used('credits'),[im,p,v3,end,click,order,spend]=total
 const rates=([im,p,v3,end,c,o,s])=>[im.toLocaleString(),p.toLocaleString(),ratio(v3,p),ratio(end,p),ratio(c,im,2),o,ratio(o,c),amount(s,o)]
 const divider=`<div class="row wrap">${sel('reportKind',{'':'全部类型',...D.kinds},reportKind)}${sel('scope',{0:'全部日期',1:'今天',7:'近 7 天',30:'近 30 天'},scope)}${B('productionCSV','制作明细','','out') }${B('csvTemplate','投放模板','','out') }${B('uploadCsv','导入投放','pri','up')}</div>`
 const kinds=Object.keys(D.kinds).filter(k=>!reportKind||k===reportKind)
 const groups=unique(rows.map(x=>x.target))
 el('main').innerHTML=`<div class="intro split"><h1>数据复盘</h1>${divider}</div>
 <div class="stack"><div class="kpis">
 <article class="panel pad"><div class="split"><h3>合格产量</h3>${I('check')}</div><h2 class="accent">${accepted.length} <small>条</small></h2>
 <p>一次通过 ${ratio(tested.filter(r=>r.verdict==='pass').length,tested.length)}　·　首审 ${tested.length} 条</p><p>今日合格 ${accepted.filter(r=>day(r.at)===day()).length} 条</p></article>
 <article class="panel pad"><div class="split"><h3>单条制作投入</h3>${I('time')}</div><h2>${avg(ms)} <small>分钟</small>　${cost.length?amount(cost.reduce((x,y)=>x+y,0),cost.length):'—'} <small>/ 条</small></h2>
 <p>已填工时 ${ms.length} 条　·　已填费用 ${cost.length} 条</p><p>单条积分 ${avg(cr)}　·　已填 ${cr.length} 条</p></article>
 <article class="panel pad"><div class="split"><h3>投放转化</h3>${I('chart')}</div><h2 class="violet">${rows.length&&groups.length===1?order:'—'} <small>${groups.length===1?e(groups[0]):groups.length>1?'多个目标，分组查看':'次'}</small></h2><p>点击率 ${ratio(click,im,2)}　·　转化成本 ${groups.length===1?amount(spend,order):'—'}</p><p>按日回传 ${rows.length} 个版本</p></article></div>
 <div class="panel"><div class="tools"><h2>分类型分析</h2><small>按片型、渠道和目标拆分</small></div><div class="scroll"><table><thead><tr>${['视频类型','渠道 / 目标','曝光','播放','3 秒留存','完播率','点击率','转化','点击转化','转化成本'].map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>
 ${kinds.map(k=>{
 let arr=rows.filter(x=>x.kind===k),keys=unique(arr.map(x=>x.channel+' / '+x.target))
 return (keys.length?keys:['']).map(v=>`<tr><td>${D.kinds[k]}</td><td>${e(v)||'待回传'}</td>${(keys.length?rates(sum(arr.filter(x=>x.channel+' / '+x.target===v))):Array(8).fill('—')).map(x=>'<td>'+x+'</td>').join('')}</tr>`).join('')}).join('')}
 </tbody></table></div>
 <div class="chart pad">${kinds.map(k=>{
 let [a,b,c]=aim[k],yes=accepted.filter(r=>r.kind===k),first=tested.filter(r=>r.kind===k),t=sum(rows.filter(v=>v.kind===k)),m=yes.map(v=>D.costs[v.id]?.minutes).filter(Number.isFinite)
 return `<div class="box stack tight"><div class="split"><h3>${D.kinds[k]}</h3><small>${yes.length} 条合格</small></div><div class="split"><small>${a}</small><b class="accent">${k==='ad'?ratio(t[2],t[1]):k==='course'?ratio(t[5],t[4]):ratio(t[3],t[1])}</b></div>${meter(k==='ad'?t[2]/(t[1]||1):k==='course'?t[5]/(t[4]||1):t[3]/(t[1]||1))}
 <small>一次通过 ${ratio(first.filter(r=>r.verdict==='pass').length,first.length)}　·　${avg(m)} 分钟 / 条</small><p>${b}</p><small>审片重点　${c}</small></div>`
 }).join('')}</div></div>
 <div class="panel"><div class="tools"><h2>版本与开场</h2>${B('csvFull','导出投放明细','small','out')}</div>
 ${rows.length?`<div class="scroll"><table><thead><tr>${['版本 / 开场','渠道 / 目标','曝光','播放','3 秒留存','完播率','点击率','转化','点击转化','转化成本'].map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${rows.map(x=>`<tr><td><div class="ell">${e(x.version)} · ${e(x.title)}</div><div class="ell"><small>${e(x.hook)}</small></div></td><td>${e(x.channel)} / ${e(x.target)}</td>${rates(x.data).map(x=>'<td>'+x+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`:'<div class="empty">暂无正式投放数据。导入 CSV 后可按素材版本比较表现。</div>'}</div>
 <div class="panel"><div class="tools"><h2>工时与成本</h2><small>每个任务累计登记一次，可修正</small></div>
 <div class="scroll"><table><tbody>${D.jobs.filter(match).map(j=>{
 let x=D.costs[j.id]||{};return `<tr><td>${e(j.title)}　<small>${j.id}</small></td><td>${D.kinds[j.kind]}</td><td>${x.minutes??'—'} 分钟</td><td>${x.cost!=null?amount(x.cost):'—'}</td><td>${x.credits??'—'} 积分</td><td>${B('record','登记','small','edit',j.id)}</td></tr>`}).join('')||'<tr><td>暂无正式任务</td></tr>'}</tbody></table></div></div>
 <details class="panel pad"><summary>统计口径与数据来源</summary><p class="dim">样片全部排除。合格量按首次通过日期归属，且当前版本仍须通过，每个任务只计一次。一次通过率按首次审片结果和日期统计。工时与制作费仅在已登记的合格任务中分别取平均，积分单列。工时登记表列出所选类型全部正式任务。投放按报表日期、任务和版本汇总，每日值重复导入时覆盖。3 秒留存、完播率以播放为分母，点击率以曝光为分母，点击转化以点击为分母，转化成本为投放消耗除以转化数。空缺显示横线。版本比较需控制投放人群、预算与时间。</p></details></div>`
}
function rules(k='ad'){
 modal('rules','审片标准',`<div class="stack">${sel('ruleKind',D.kinds,k)}<p class="dim">每行一项。按部门要求调整，保存后用于之后的审片。</p>${area('ruleText',D.checks[k].join('\n'),'',8)}</div>`,B('saveRules','保存标准','pri','check'))
}
document.addEventListener('input',ev=>{
 const id=ev.target.id
 if(id==='search'){query=val('search');searchPage=0;drawList()}
 if(id==='batchText')countNew()
})
document.addEventListener('change',ev=>{
 try{
 let id=ev.target.id,v=ev.target.value
 if(id==='all'){picked=new Set(ev.target.checked?visible().map(j=>j.id):[]);drawList()}
 if(ev.target.matches('.pick')){let q=ev.target.dataset.id;if(ev.target.checked)picked.add(q);else picked.delete(q);drawList()}
 if(id==='batch'){batch=v;reset();board()}
 if(id==='type'){type=v;filter='';searchPage=0;drawList()}
 if(id==='entry')formatNew()
 if(id==='newBase'&&newKind()==='course'){let x=D.assets.find(a=>a.id===v);if(x)el('newDur').value=Math.min(1800,x.dur)}
 if(id==='ruleKind')rules(v)
 if(id==='reportKind'){reportKind=v;report()}
 if(id==='scope'){scope=+v;report()}
 if(id==='base')baseInfo()
 if(/^asset\d+$/.test(id)){readShots();editing.shots[+id.slice(5)].inSec=0;drawShots()}
 if(id==='compareTo'){
  el('old')?.remove()
  if(v)el('compare').insertAdjacentHTML('beforeend',`<div id="old">${player(reviewing,'oldVid',v)}<small>${e(v)}</small></div>`)
 }
 }catch(x){toast(x.message,true)}
})
async function doAction(cmd,v,button){
 const j=job(v)
 switch(cmd){
 case 'intake':intake();break
 case 'shotSheet':shotSheet();break
 case 'importShots':pick('.mp4',attachFiles,true);break
 case 'creative':creative(j);break
 case 'fav':await commit('star',{version:v,name:txt('favName')},'已收藏开场');break
 case 'fork':{let [target,version]=v.split('|');await commit('variant',{version,target,keep:el('useVideo').checked},'已创建待审稿副本',r=>jump(r.id));break}
 case 'dropFav':await api('unstar',{version:v});await sync(true);creative(job(focus));break
 case 'close':closeDlg();break
 case 'ok':await confirmFn();break
 case 'tab':tab=v;render();break
 case 'clear':reset();batch='';board();break
 case 'page':searchPage=Math.max(0,Math.min(Math.ceil(visible().length/32)-1,searchPage+Number(v)));drawList();el('listing').scrollIntoView({block:'start'});break
 case 'filter':filter=filter===v?'':v;searchPage=0;picked.clear();drawList();break
 case 'queue':await queue(chosen());break
 case 'queueOne':await queue([j]);break
 case 'pause':await commit('pause',{paused:!D.paused},D.paused?'队列继续':'当前条目完成后暂停本地队列');break
 case 'remove':await commit('remove',{versions:chosen().map(key)},'已移出未开始的合成任务');break
 case 'archive':{
  let list=chosen().filter(j=>j.pass&&task(key(j)).state==='done')
  if(!list.length)throw Error('请先审片通过。单条预览版可在审片页下载。')
  await deliver(list.map(key));break
 }
 case 'node':{let [id,i]=v.split('-'),x=job(id);focus=id;drawList();if(+i>=2&&state(x).t.state==='done')review(x);else if(+i===2&&state(x).group==='ready')confirmBox('合成本条',x.title+' · 本次只使用本机素材','加入队列',async()=>{closeDlg();await queue([x])});else edit(x,+i);break}
 case 'open':focus=j.id;drawList();if(task(key(j)).state==='done')review(j);else edit(j);break
 case 'more':more(j);break
 case 'edit':edit(j);break
 case 'versions':await versions(j);break
 case 'watchOld':modal('old',e(v),`<video class="lightbox" controls autoplay src="${resultURL(v)}"></video>`);break
 case 'restore':{let id=v.split('-')[0],current=key(job(id));confirmBox('恢复 '+v,'会新增一个版本，保留现有历史。','恢复',()=>commit('restore',{version:v,current},'已恢复为新版',()=>jump(id)));break}
 case 'copy':modal('copy','套用为正式任务',`<div class="stack">${field('copyT','片名',j.title)}${field('copyB','批次',j.demo?'制作 · '+day().slice(5):j.batch)}<small>复制当前设置与素材，重新审稿。请在正式交付前替换示例素材和文案。</small></div>`,B('makeCopy','新建正式任务','pri','plus',key(j)));break
 case 'makeCopy':{let bn=txt('copyB');await commit('copy',{version:v,title:txt('copyT'),batch:bn},'已另存，请核对文稿和素材',r=>jump(r.id,bn));break}
 case 'hooks':hooks(j);break
 case 'makeHooks':{let bn=txt('hookBatch');await commit('hooks',{version:key(j),batch:bn,hooks:lines(val('hookText')).map(s=>{let [text,...a]=s.split(/[|｜]/);return {text,prompt:a.join(' ')}})},r=>'已创建 '+r.ids.length+' 个开场',r=>jump(r.ids.at(-1),bn));break}
 case 'new':newBatch(type||'ad');break
 case 'chooseKind':chooseKind(v);break
 case 'example':el('batchText').value=el('batchText').placeholder;countNew();break
 case 'uploadText':pick('.txt',async ([f])=>{let t=await f.text();el('batchText').value=newKind()==='novel'&&val('entry')==='script'?f.name.replace(/\.[^.]+$/,'')+'｜'+t.replace(/\r?\n/g,'\\n'):t;countNew()});break
 case 'create':await create();break
 case 'assetTab':assetKind=v;assetsView();break
 case 'assetId':await clipboard(v);break
 case 'uploadAssets':{let k=val('upKind');pick(accept[k],files=>uploadAssets(k,files),true);break}
 case 'uploadTo':uploadTo(v);break
 case 'saveEdit':case 'approveEdit':await saveEdit(cmd==='approveEdit');break
 case 'pasteLines':case 'cueText':case 'genLines':inlineLines(cmd);break
 case 'cancelInline':el('inline').remove();break
 case 'applyLines':applyLines(v);break
 case 'novelText':pick('.txt',async ([f])=>{el('body').value=await f.text()});break
 case 'srt':pick('.srt',async ([f])=>{editing.cues=importSrt(await f.text());drawCues()});break
 case 'fitBase':{
  let a=D.assets.find(x=>x.id===val('base'));if(!a)throw Error('请选择主片')
  el('duration').value=Math.min(1800,+(a.dur-Number(val('offset'))).toFixed(3));break}
 case 'seekCue':if(el('editorPlayer'))el('editorPlayer').currentTime=+val('from'+v);break
 case 'addCue':{readCues();let t=editing.cues.at(-1)?.end||0;if(t>=+val('duration'))throw Error('上一段已到片尾。请先缩短上一段，或延长总时长。');editing.cues.push({start:t,end:Math.min(t+3,+val('duration')),text:''});drawCues();$('.cue:last-child').scrollIntoView({block:'center'});break}
 case 'delCue':readCues();editing.cues.splice(+v,1);drawCues();break
 case 'review':review(j);break
 case 'seekNote':el('qcPlayer').currentTime=+v;el('qcPlayer').pause();break
 case 'addNote':case 'pass':case 'return':await decision(cmd);break
 case 'resolve':await api('resolve',{uid:v});await sync(true);drawNotes();if($('.playrow .pill')){$('.playrow .pill').textContent=state(job(reviewing.id)).text};break
 case 'syncPlay':{let a=el('qcPlayer'),b=el('oldVid');if(!b)throw Error('请选择旧版本');b.muted=true;b.currentTime=a.currentTime;await Promise.all([a.play(),b.play()]);a.onpause=()=>b.pause();a.onseeked=()=>b.currentTime=a.currentTime;break}
 case 'rules':rules(type||'ad');break
 case 'saveRules':await commit('checks',{kind:val('ruleKind'),checks:lines(val('ruleText'))},'已保存审片标准');break
 case 'record':record(j);break
 case 'saveCost':await saveCost(v);closeDlg();await sync(true);toast('投入已更新');break
 case 'uploadCsv':pick('.csv',async([f])=>{let t=await f.text();let r=await api('metrics',{csv:t});await sync(true);toast('已导入 '+r.count+' 行，其中更新 '+r.replace+' 行')});break
 case 'productionCSV':productionCSV();break
 case 'csvTemplate':case 'csvFull':{let r=await api('csv',{template:cmd==='csvTemplate'});saveText(r.text,cmd==='csvTemplate'?'投放回传模板.csv':'投放明细.csv');break}
 case 'webGuide':webGuide();break
 case 'webTrial':await webTrial();break
 case 'webQueue':webQueue();break
 case 'webTracks':webTracks(v);break
 case 'webSeek':{const [id,second]=v.split(':');closeDlg();if(focus!==id||!el('player')){jump(id,'');render()}const p=el('player');if(p){p.scrollIntoView({block:'nearest'});if(p.readyState<2){p.preload='auto';await onceMedia(p,'loadeddata',10000)}await seekTo(p,+second);await p.play()}break}
 case 'webPack':await webPack(v);break
 case 'manual':manual();break
 case 'settings':settings();break
 case 'buddy':buddy(tab==='board'&&picked.size?chosen():[]);break
 case 'buddyJob':buddy([j]);break
 case 'subtitle':{const t=task(v);if(t.example)download('media/'+v.split('-')[0]+'.srt',v+'.srt');else saveText(subtitleText(D.history[v]),v+'.srt');break}
 case 'delivery':await deliver([v]);break
 case 'shotPlan':saveText(JSON.stringify(D.history[v],null,2),v+'.json');break
 case 'seekShot':{const p=el('player');if(p){p.currentTime=+v;await p.play()}break}
 case 'copyGuide':await clipboard(guide([j]));break
 case 'copyWB':await clipboard(txt('wbText'));break
 case 'cloud':cloud();break
 case 'copyPrompts':await clipboard(cloudRows.flatMap(j=>act(j).missing.map(i=>key(j)+' 第 '+(i+1)+' 镜 · 竖屏 9:16，保持商品一致，连续真实动作，前三秒完成，画面不要文字。'+j.shots[i].prompt)).join('\n\n'));break

 }
}
document.addEventListener('click',async ev=>{
 let b=ev.target.closest('button[data-do]'),row=ev.target.closest('.job')
 if(!b&&row&&!ev.target.matches('input')){focus=row.dataset.id;drawList();if(innerWidth<=950)el('side').scrollIntoView({behavior:'smooth',block:'center'});return}
 if(!b||busy||b.disabled||!D)return
 let n=b.dataset.do
 busy=true;b.disabled=true
 try{await doAction(n,b.dataset.v,b)}catch(x){toast(x.message,true)}
 finally{busy=false;b.disabled=false}
})
initStorage().then(()=>sync(true)).then(()=>{if(!storageOK)toast('当前浏览器未开放存储，刷新将丢失更改',true)}).catch(x=>{el('main').innerHTML='<p class="empty">'+e(x.message)+' · 请刷新页面</p>'})
setInterval(()=>{if(!busy&&!document.hidden&&workspace?.gen!==D?.gen)sync().catch(x=>toast(x.message,true))},950)
let waitingShots=[]
function intake(){
 waitingShots=chosen().filter(j=>j.kind==='ad'&&act(j).script&&j.approved&&!act(j).busy).flatMap(j=>act(j).missing.map(n=>({name:key(j).replace('-v','_v')+'_S0'+(n+1)+'.mp4',version:key(j),n,title:j.title,prompt:j.shots[n].prompt})))
 modal('intake','批量回传分镜',`<div class="stack"><p>按下方文件名保存即梦视频。可一次选择多个 MP4，素材齐全的任务自动进入本地合成队列。</p>
 <small>只补当前版本的空镜位。已锁定、已有素材、已过期的镜头都不会覆盖。每个文件需是 9:16 动态 MP4，至少 3 秒，最多 120 MB。</small>
 ${waitingShots.length?`<div class="stack tight">${waitingShots.map(a=>`<div class="box tight stack"><div class="split"><strong>${e(a.title)}</strong><small class="mono">${a.name}</small></div><div class="dim">${e(a.prompt)}</div></div>`).join('')}</div>`:'<div class="empty">当前范围没有已审且缺视频的广告。</div>'}</div>`,
 waitingShots.length?B('shotSheet','导出清单','','out')+B('importShots','选择视频','pri','up'):B('close','关闭'),'mid',`<small>待补 ${waitingShots.length} 镜</small>`)
}
function shotSheet(){
 let quote=v=>'"'+String(v).replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"'
 saveText(['文件名,片名,镜头,画面描述',...waitingShots.map(a=>[a.name,a.title,a.n+1,a.prompt].map(quote).join(','))].join('\r\n'),'待回传分镜.csv')
}
async function attachFiles(files){
 if(files.length>250)throw Error('一次最多 250 个视频')
 let items=[],seen=new Set(),problems=[]
 for(let [idx,f]of files.entries()){
  let a=waitingShots.find(s=>s.name.toLowerCase()===f.name.toLowerCase())
  if(!a||seen.has(a.name)){problems.push(f.name+' · 文件名重复或不在本次清单中');continue}
  toast('核验素材 '+(idx+1)+' / '+files.length)
  try{
   let m=await upload(f,'video')
   items.push({version:a.version,n:a.n,asset:m.id});seen.add(a.name)
  }catch(err){problems.push(f.name+' · '+err.message)}
 }
 if(items.length){
  let r=await api('attach',{items});for(let a of r.rows)if(a.error)problems.push(a.version+' · '+a.error)
  await sync(true);let done=r.rows.filter(a=>!a.error)
  modal('receipt','回传结果',`<div class="stack"><p>已补 ${done.reduce((x,a)=>x+a.count,0)} 镜，${done.filter(a=>a.queued).length} 条进入合成队列。</p>${problems.map(x=>`<p class="warm">${e(x)}</p>`).join('')}</div>`,B('close','完成','pri'))
 }else toast(problems.join('\n'),true)
}
function creative(j){
 modal('creative','开场收藏',`<div class="stack"><div class="box stack tight"><p>${e(j.shots[0].text)}</p><div class="row"><input class="grow" id="favName" value="${e(j.title.slice(0,35))}" maxlength="36">${B('fav','收藏当前开场','small','plus',key(j))}</div></div><label class="check"><input id="useVideo" type="checkbox">沿用已收藏的首镜视频</label>
 ${D.recipes.map(a=>`<div class="box stack tight"><h3>${e(a.name)}</h3><p>${e(a.text)}</p><small>${e(a.prompt)}</small><div class="split">${B('dropFav','移出收藏','quiet small','',a.src)}${B('fork','套用到新版','pri small','',key(j)+'|'+a.src)}</div></div>`).join('')||'<small>收藏后可套用到其他已完成的五镜广告。后四镜自动锁定。</small>'}</div>`)
}
function productionCSV(){
 const {accepted,match}=aggregates()
 const title=['任务','版本','片名','片型','批次','渠道','目标','状态','首次审片','首次通过日','当前筛选合格','退回次数','未解决意见','累计人工分钟','累计制作费','累计积分','本地合成秒数','质量提醒']
 const rows=D.jobs.filter(match).map(j=>{
  let a=D.reviews.filter(r=>r.id===j.id),first=a.find(r=>r.verdict==='pass'),r=task(key(j)).result,x=D.costs[j.id]||{}
  return [j.id,j.rev,j.title,D.kinds[j.kind],j.batch,j.channel,j.target,state(j).text,a.length?(a[0].verdict==='pass'?'通过':'退回'):'',first?day(first.at):'',accepted.some(r=>r.id===j.id)?'是':'否',a.filter(r=>r.verdict==='return').length,state(j).notes.length,x.minutes,x.cost,x.credits,r?.elapsed,r?.warnings.join(' / ')]
 })
 let field=x=>'"'+String(x??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"'
 saveText([title,...rows].map(row=>row.map(field).join(',')).join('\r\n'),'剪序制作明细_'+day()+'.csv')
}

document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.matches('.job'))ev.target.click()})
