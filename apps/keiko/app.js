'use strict'
const {legacy,edit,lessons,worries,icons,hero}=catalog
const keys=Object.keys(worries)
const oldCourses=['start','pitch','yuri']
const aliases={
 pitch:'音程 おんてい 音が下がる 音がずれる 音が外れる 音痴',
 start:'第一声 でだし 入り 最初の一音',
 breath:'丹田 お腹 ふくしきこきゅう 呼吸',
 yuri:'大ゆり おおゆり 節回し',
 stage:'大会 緊張 ふるえる 震える',rush:'早口 速くなる 走る',high:'高音 高い声 高い音',
 feeling:'単調 抑揚 強弱 緩急',memory:'暗記 覚えられない 忘れる',
 voice:'滑舌 かつぜつ 発音 アクセント'
}
const restricted=t=>/限定配信|限定公開|会員限定|メンバー(シップ|限定|専用|のみ)|membersonly/i.test(t.normalize('NFKC').replace(/\s/g,''))
const valid=id=>typeof id==='string' && /^[\w-]{11}$/.test(id)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const norm=s=>s.normalize('NFKC').trim().toLowerCase().replace(/[ァ-ヶ]/g,x=>String.fromCharCode(x.charCodeAt(0)-96))
const array=x=>Array.isArray(x)?x:[]
const videos=new Map()
const st={saved:[],progress:{},last:null,big:false}
let ok=true,limit=30
function persist(){
 try{localStorage.setItem('gin3',JSON.stringify(st))}
 catch{ok=false}
}
function loadState(){
 let raw={},old=false
 try{
  const value=localStorage.getItem('gin3')
  old=value===null
  raw=JSON.parse(old?localStorage.getItem('gin2'):value)||{}
 }catch{ok=false}
 const fromIndex=(a,i)=>Number.isInteger(i)&&i>=0?a[i]:undefined
 st.saved=[...new Set(array(raw.saved).map(x=>old?fromIndex(legacy,x):x).filter(valid))]
 st.big=raw.big===true
 const last=old?fromIndex(oldCourses,raw.last):raw.last
 st.last=oldCourses.includes(last)?last:null
 for(const [key,{steps}] of Object.entries(lessons)){
  const n=raw.progress?.[oldCourses.indexOf(key)]
  st.progress[key]=old&&Number.isInteger(n)&&n>0?steps.slice(0,n):
    steps.filter(id=>array(raw.progress?.[key]).includes(id))
 }
 restorePractice(raw)
 if(ok)persist()
}
const playlists=new Map()
const recommendations=new Map()
function recommend(group,metrics){
 const source=playlists.get(group.playlist)
 const pool=new Set(source?.ids||[])
 const candidates=[]
 for(const [id,v] of videos){
  if(v.series!=='regular')continue
  const subject=norm(v.title.split(/[＜<]後半/)[0])
  const matches=group.terms.filter(t=>subject.includes(norm(t))).length
  const member=pool.has(id)
  if(!matches&&!group.ids.includes(id)&&id!==group.pin)continue
  const basic=/初心者|初級|基礎|基本|ゼロから/.test(subject)
  const advanced=/中級|上級/.test(subject)
  const m=metrics[id]||{}
  const scores=[Number(id===group.pin&&(!source||member)),Number(member),matches,Number(basic)-Number(advanced),
    Number(group.ids.includes(id)),m.likes||0,m.views||0,m.date||0]
  candidates.push({id,scores})
 }
 candidates.sort((a,b)=>{
  for(let i=0;i<a.scores.length;i++){
   const diff=b.scores[i]-a.scores[i]
   if(diff)return diff
  }
  return 0
 })
 return candidates.map(c=>c.id)
}
const seriesNames={regular:'通常配信',poetry:'3分で学べる漢詩の教養',life:'人物の生涯'}
function classify(title){
 const t=title.normalize('NFKC').trim()
 const bio=t.match(/^(?:【[^】]+】\s*)?([^|「」]{1,15})の生涯(?:[|: 〜~]|$)/)
 if(bio)return {series:'life',caption:bio[1]+'の生涯',writer:bio[1],work:t.match(/『([^』]+)』/)?.[1]}
 const numbered=t.match(/第\s*(\d+)\s*回\s*:?\s*「([^」]+)」\s*([^#※]*)/)
 if(/3分で学べる漢詩/.test(t)||(numbered&&/#shorts\b/i.test(t))){
  const episode=Number(t.match(/第\s*(\d+)\s*回/)?.[1])||0
  const old=t.match(/第\s*\d+\s*回\s*:\s*([^/]+)\/\s*([^#※]*)/)
  const work=(old?.[1]||numbered?.[2])?.trim()
  const writer=(old?.[2]||numbered?.[3])?.trim()
  return {series:'poetry',episode,work,writer,caption:work?'第'+episode+'回　'+work:null}
 }
 return {series:'regular'}
}
function seriesIds(category,oldest=false){
 const items=[...videos.values()].filter(v=>v.series===category)
 if(category==='poetry')items.sort((a,b)=>oldest?a.episode-b.episode:b.episode-a.episode)
 return items.map(v=>v.id)
}
function seriesHome(){
 const regular=seriesIds('regular')
 let html='<h2>漢詩を楽しむ</h2>'
 for(const k of ['poetry','life']){
  const ids=seriesIds(k)
  if(!ids.length)continue
  const desc=k==='poetry'?'ショート動画':'横動画'
  html+='<a class="shelf '+k+'" href="#series/'+k+'">'+thumbnail(ids[0])+'<span><small>'+desc+'　'+ids.length+'本</small><strong>'+seriesNames[k]+'</strong><small class="latest">新着　'+label(ids[0])+'</small></span><b>›</b></a>'
 }
 return html+'<h2>通常配信の新着</h2>'+list(regular.slice(0,3))+row('series/regular','通常配信をもっと見る（'+regular.length+'本）')
}
function seriesPage(k,oldest){
 const ids=seriesIds(k,oldest)
 const order=k==='poetry'?'<div class="sort"><a href="#series/poetry" aria-current="'+!oldest+'">新しい順</a><a href="#series/poetry/first" aria-current="'+oldest+'">第1回から</a></div>':''
 return '<small>'+(k==='poetry'?'ショート動画　':k==='life'?'横動画　':'')+ids.length+'本</small><h1>'+seriesNames[k]+'</h1>'+order+list(ids)+row('home','ホームへ戻る')
}
function build(rows,groups={},metrics={}){
 rows=Object.fromEntries(Object.entries(rows).filter(([,title])=>typeof title==='string'&&!restricted(title)))
 videos.clear()
 playlists.clear()
 recommendations.clear()
 for(const id of new Set([...catalog.playlistOrder,...Object.keys(groups)])){
  const g=groups[id]
  if(!/^PL[\w-]+$/.test(id)||typeof g?.name!=='string'||restricted(g.name))continue
  const ids=[...new Set(array(g.ids).filter(x=>valid(x)&&typeof rows[x]==='string'&&rows[x].trim()))]
  if(ids.length)playlists.set(id,{name:g.name,ids})
 }
 const readings=new Map(Object.values(edit).filter(v=>v.kana).map(v=>[v.poem,v]))
 for(const [id,title] of Object.entries(rows)){
  if(!valid(id)||typeof title!=='string'||!title.trim())continue
  const e=edit[id]||{}
  const info=classify(title)
  const match=title.match(/[＜<]後半[：:]\s*([^／/＞>（(]+)(?:[／/]([^＞>（(]+))?/)
  const poem=e.poem||info.work||match?.[1].trim()||''
  const author=e.author||info.writer||match?.[2]?.trim()||''
  const kana=e.kana||readings.get(poem)?.kana||''
  const role=e.role||(match?'後半':'')
  const label=e.label||info.caption||title
  const tags=keys.filter(k=>worries[k].ids.includes(id)).map(k=>worries[k].name+' '+aliases[k])
  const collections=[...playlists].filter(([,g])=>g.ids.includes(id)).map(([k])=>k)
  const themes=collections.map(k=>playlists.get(k).name.split(/[|｜]/)[0])
  const exact=[poem,kana,author,label,title].filter(Boolean).map(norm)
  videos.set(id,{...e,...info,id,seconds:Number(metrics[id]?.seconds)||0,views:Number(metrics[id]?.views)||0,collections,title,label,kana,poem,author,role,exact,text:norm([...exact,...tags,...themes,seriesNames[info.series],info.series==='poetry'?'ショート 短い漢詩':info.series==='life'?'横動画':''].join(' '))})
 }
 selectPracticeVideos(metrics)
 for(const key of keys){
  const ids=recommend(worries[key],metrics)
  recommendations.set(key,ids)
  for(const id of ids)videos.get(id).text+=' '+norm(worries[key].name+' '+aliases[key])
 }
}
function find(q){
 const query=norm(q),terms=query.split(/\s+/)
 const intent=keys.find(k=>[worries[k].name,...aliases[k].split(' ')].map(norm).includes(query))
 const picks=recommendations.get(intent)||[]
 const rank=v=>Number(v.exact.includes(query))*4+Number(picks[0]===v.id)*2+Number(!!edit[v.id])
 return [...videos.values()].filter(v=>terms.every(t=>v.text.includes(t)))
  .sort((a,b)=>query?rank(b)-rank(a):0).map(v=>v.id)
}
function thumbnail(id,eager=false,large=false){
 if(!valid(id)||!videos.has(id))return ''
 return '<img class="thumb" width="320" height="180" alt="" loading="'+(eager?'eager':'lazy')+'" decoding="async" referrerpolicy="no-referrer" src="https://i.ytimg.com/vi/'+id+(large?'/hqdefault.jpg':'/mqdefault.jpg')+'" onerror="this.onerror=null;this.src=&quot;ginneko.jpg&quot;;this.classList.add(&quot;fallback&quot;)">'
}
const worryIcons={
 pitch:icons[3],start:icons[4],breath:icons[5],yuri:icons[6],voice:icons[7]
}
function worryRow(key){
 const paths={
  stage:'M8 5a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0ZM4 10v1a8 8 0 0 0 16 0v-1M12 19v3M8 22h8',
  rush:'M3 6h5M2 11h4M3 16h4M15 4a8 8 0 1 1 0 16a8 8 0 1 1 0-16M15 8v4l3 2',
  high:'M2 18l7-7 5 4 8-10M16 5h6v6',
  feeling:'M3 7h6l12-4v18L9 17H3ZM9 7v10M13 10l4-1M13 14l4 1',
  memory:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'
 }
 const icon=worryIcons[key]||'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'
 return row('/worry/'+key,esc(worries[key].name),icon)
}
function row(k,t,n=''){
 const [page,key,id]=k.split('/')
 let item
 if(page==='video'||page==='daily')item=key
 if(page==='lesson')item=id

 if(k==='calendar'||k==='quiz'){
  const shape=k==='calendar'?'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 10h18M8 15l3 3 5-5"/>':'<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 3v.3"/>'
  n='<svg class="symbol '+k+'Icon" viewBox="0 0 24 24" width="42" height="42" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none" aria-hidden="true">'+shape+'</svg>'
 }
 const image=thumbnail(item,false,page==='video')
 const style=image?(page==='video'?' media':' compact'):''
 return '<a class="row'+style+'" href="#'+esc(k)+'">'+(image||n)+'<span>'+t+'</span><b>›</b></a>'
}
const link=id=>'video/'+id
const label=id=>esc(videos.get(id)?.label||edit[id]?.label||'一覧にない動画')
const detail=v=>v.series==='poetry'?'<em>ショート　'+esc(v.author)+'</em>':v.series==='life'?'<em>横動画　'+esc(v.poem||'人物の生涯')+'</em>':v.poem?'<em>'+esc([v.role==='後半'?'後半の吟':v.role,v.poem,v.author].filter(Boolean).join('　'))+'</em>':''
function duration(id){
 const n=videos.get(id)?.seconds
 return n?Math.floor(n/60)+'分'+String(n%60).padStart(2,'0')+'秒':''
}
function meta(id){
 const v=videos.get(id)
 const text=[duration(id),v?.views>0?v.views.toLocaleString('ja-JP')+'回視聴':''].filter(Boolean)
 return text.length?'<small class="runtime">'+text.join('　')+'</small>':''
}
function list(ids){
 return ids.slice(0,limit).map(id=>videos.has(id)?row(link(id),label(id)+detail(videos.get(id))+meta(id)):
 '<p>'+label(id)+'（現在は一覧にありません）</p>'+saveButton(id)).join('')+
 (ids.length>limit?'<button class="btn green" onclick="limit+=30;render(false)">さらに見る（残り'+(ids.length-limit)+'本）</button>':'')
}
const search='<form onsubmit="event.preventDefault();location.hash=\'q/\'+encodeURIComponent(this.elements.keyword.value.trim())"><input type="search" name="keyword" aria-label="吟題・作者・悩み" placeholder="音程、春望 など"><button>検索</button></form>'
function change(id){
 st.saved=st.saved.includes(id)?st.saved.filter(x=>x!==id):[id,...st.saved]
 persist();render(false)
}
function saveButton(id){
 return '<button class="save" onclick="change(\''+id+'\')">'+(st.saved.includes(id)?'★ 保存済み　解除する':'☆ あとで見るために保存')+'</button>'
}
const tools={
 oto:['https://otocho.shigin-portal.com/','吟の音帖で録音を残す'],
 kan:['/apps/kanshi-jiten/','漢詩の図書館を開く'],
 tools:['/tools/#tool-ginneko-conductor','吟猫コンダクターの利用案内（ブラウザ版は申込制）'],
 jiten:['/apps/shigin-jiten/','詩吟大辞典で用語を調べる']
}
function movie(id,byPoem=false){
 const v=videos.get(id)
 if(!v)return '<p>この動画は現在一覧にありません。</p>'+row('home','別の動画を探す')
 const [url,text]=tools[byPoem&&v.poem?'kan':v.tool||'oto']
 return '<figure class="watch"><a class="cover" target="_blank" rel="noopener noreferrer" aria-label="YouTubeで見る　'+label(id)+'" href="https://www.youtube.com/watch?v='+id+'">'+thumbnail(id,true,true)+'</a><h3>'+label(id)+'</h3>'+

 '<a class="btn" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v='+id+'">▶　YouTubeで見る</a>'+detail(v)+meta(id)+
 (v.role==='後半'?'<p class="mini">吟は後半です。動画は冒頭から開きます。</p>':'')+saveButton(id)+
 (v.label!==v.title?'<details><summary>元の動画タイトル</summary>'+esc(v.title)+'</details>':'')+'</figure>'+
 (v.tip?'<div class="note"><small><img alt="" src="ginneko.jpg">吟猫からのひとこと</small><p>'+esc(v.tip)+'</p></div>':'')+
 '<a class="more" rel="noreferrer" href="'+url+'">'+text+'　↗</a>'
}
const remaining=k=>lessons[k].steps.filter(id=>videos.has(id)&&!st.progress[k].includes(id))
const lessonLink=(k,id)=>'lesson/'+k+'/'+id
function finish(k,id){
 if(remaining(k)[0]!==id)return
 st.progress[k].push(id);st.last=k;record(id)
 location.hash=remaining(k).length?lessonLink(k,remaining(k)[0]):'done/'+k
}
function reset(k){
 if(!confirm('この講座の進み具合を最初に戻しますか？'))return
 st.progress[k]=[];st.last=k;persist();render(false)
}
function course(k){
 const {name,steps}=lessons[k],next=remaining(k)[0],count=st.progress[k].length
 return '<figure class="series">'+thumbnail(next||steps.find(id=>videos.has(id)),false,true)+'<small>全'+steps.length+'回 ／ '+count+'回 完了</small><h3>'+esc(name)+'</h3>'+
 steps.map((id,i)=>'<p>'+(st.progress[k].includes(id)?'✓ ':i+1+'　')+label(id)+(videos.has(id)?'':'（現在休止中）')+'</p>').join('')+
 (next?'<a class="btn green" href="#'+lessonLink(k,next)+'">'+(count?'続きから':'稽古を始める')+'　›</a>':'')+
 (count?'<button class="save" onclick="reset(\''+k+'\')">進み具合をリセット</button>':'')+'</figure>'
}
function playlistName(g){
 return esc(g.name.split(/[|｜]/)[0].trim().replace('詩吟業界を盛り上げる方法・出来事など','詩吟業界の話題'))
}
function playlistRow(key){
 const g=playlists.get(key)
 if(!g)return ''
 return '<a class="row collection" href="#playlist/'+key+'"><span>'+playlistName(g)+'</span><strong>'+g.ids.length+'本</strong><b>›</b></a>'
}
function playlistVideos(g){
 const entries=g.ids.map((id,i)=>{
  const v=videos.get(id)
  const title=v.label.split(/[＜<]後半[：:]/)[0].trim()||v.label
  const poem=v.role==='後半'&&v.poem?'後半の吟　'+v.poem:''
  const info=[poem,duration(id)].filter(Boolean).join('　')
  return '<a class="row episode" href="#'+link(id)+'"><strong>'+(i+1)+'</strong><span>'+esc(title)+(info?'<small>'+esc(info)+'</small>':'')+'</span><b>›</b></a>'
 }).join('')
 return '<h1 class="collection-title">'+playlistName(g)+'</h1><div class="collection-note">全'+g.ids.length+'本・YouTubeの掲載順</div><div class="directory">'+entries+'</div>'
}
function worryPage(key){
 const g=worries[key],ids=recommendations.get(key)
 const source=playlists.get(g.playlist)
 const pick=ids[0]
 if(pick&&!recorded().includes(pick)){st.resume=pick;st.resumeDaily=false;persist()}
 const inList=source?.ids.includes(pick)
 const paths=g.paths.filter(([,v])=>v!==pick&&videos.has(v))
 const next=paths.map(([name,v])=>row(link(v),esc(name)+meta(v))).join('')

 return '<mark>まずはこの１本</mark><h1>'+esc(g.name)+'</h1><p class="guide">'+esc(g.guide)+'</p>'+movie(pick)+recordButton(pick)+
  (inList?'<p class="mini">「'+esc(source.name.split('|')[0].trim())+'」の再生リストから選びました。</p>':'')+
  (next?'<h2>どこを練習しますか？</h2>'+next:'')+
  (source?'<h2>再生リストで学ぶ</h2>'+playlistRow(g.playlist):'')+
  (ids.length>1?row('related/'+key,'この悩みの動画をすべて見る（'+ids.length+'本）'):'')+row('playlists','ほかの再生リストを見る')
}
function render(top=true){
 if(top)limit=30
 let route=location.hash.slice(1)||'home'
 if(/^s[012][012]$/.test(route)){
  const course=oldCourses[route[1]]
  route=lessonLink(course,lessons[course].steps[route[2]])
 }
 const [page,key,id]=route.split('/')
 let tab=0,h='',banner='',q=''
 const last=st.last
 const exercise=practiceLinks.get(key)
 if(page==='daily'&&exercise){
  h=exercisePage(exercise)
 }else if(page==='calendar'){
  tab=2;h=calendarPage(key)
 }else if(page==='quiz'){
  h=quizPage(route)
 }else if(page==='thanks'&&recorded().includes(key)){
  h='<h1>お疲れさまでした</h1>'+praise()+monthLink()+row('home','ホームに戻る')+mailLink
 }else if(page==='course'){
  tab=2;h='<h1>稽古帳</h1>'+monthLink()+'<h2>順番に学ぶ</h2>'+Object.keys(lessons).map(course).join('')+mailLink
 }else if(page==='lesson'&&oldCourses.includes(key)&&lessons[key].steps.includes(id)){
  tab=2;st.last=key;persist()
  const {name,steps}=lessons[key]
  h='<small>第 '+(steps.indexOf(id)+1)+' 回 ／ 全 '+steps.length+' 回</small><h1>'+esc(name)+'</h1>'+movie(id)+
   (id===remaining(key)[0]?'<button class="btn green" onclick="finish(\''+key+'\',\''+id+'\')">稽古を終える　✓</button>':'')+row('course','講座一覧へ')
 }else if(page==='done'&&oldCourses.includes(key)){
  tab=2;h='<h1>お疲れさまでした。</h1><p>'+esc(lessons[key].name)+'の稽古を終えました。</p>'+praise()+monthLink()+row('course','次の講座を選ぶ')+mailLink
 }else if(page==='saved'){
  tab=3;h='<h1>あとで見る</h1>'+(list(st.saved.filter(id=>videos.has(id)))||'<p>動画の下の「☆」を押すと、ここに残せます。</p>')+row('home','動画を探す')
 }else if(page==='poems'){
  tab=1
  const names=[...new Set([...videos.values()].map(v=>v.poem).filter(Boolean))]
  const kana=new Map(Object.values(edit).map(v=>[v.poem,v.kana]))
  names.sort((a,b)=>(kana.get(a)||'龠'+a).localeCompare(kana.get(b)||'龠'+b,'ja'))
  h='<h1>吟題から探す</h1>'+search+'<p>見つからないときは、吟題（詩の題名）の一部や作者名で探してみてください。</p>'+
   names.map(n=>row('q/'+encodeURIComponent(n),esc(n)+'<em>'+esc(kana.get(n))+'</em>')).join('')
 }else if(page==='worries'){
  h='<h1>悩みから選ぶ</h1>'+keys.map(worryRow).join('')
 }else if(page==='q'||page==='results'){
  const mode=page==='results'?key:'best'
  try{q=decodeURIComponent(page==='results'?route.split('/').slice(2).join('/'):route.slice(2))}catch{}
  let ids=find(q)
  if(mode==='views')ids.sort((a,b)=>videos.get(b).views-videos.get(a).views)
  if(mode==='new'){const matched=new Set(ids);ids=[...videos.keys()].filter(id=>matched.has(id))}
  if(mode==='short')ids=ids.filter(id=>duration(id)&&videos.get(id).seconds<=600)
  const options=[['best','おすすめ'],['new','新しい順'],['views','再生数順'],['short','10分以内']]
  const bar=options.map(([m,name])=>'<a href="#results/'+m+'/'+esc(encodeURIComponent(q))+'" '+(mode===m?'aria-current="true"':'')+'>'+name+'</a>').join('')
  const categories=!q?'<div class="categories">'+Object.keys(seriesNames).map(k=>'<a href="#series/'+k+'">'+seriesNames[k]+'　'+seriesIds(k).length+'本 ›</a>').join('')+'</div>':''
  h=search+categories+'<div class="sort">'+bar+'</div><h2>検索結果　'+ids.length+'本</h2>'+(list(ids)||'<p>条件を変えるか、短い言葉で試してください。</p>'+row('worries','悩みから探す'))+row('home','条件を解除する')
 }else if(route.startsWith('/worry/')&&keys.includes(id)){
  h=worryPage(id)
 }else if(page==='related'&&keys.includes(key)){
  h='<h1>'+esc(worries[key].name)+'</h1>'+row('/worry/'+key,'おすすめに戻る')+list(recommendations.get(key))
 }else if(page==='series'&&Object.hasOwn(seriesNames,key)){
  h=seriesPage(key,id==='first')
 }else if(page==='playlists'){
  h='<h1 class="collection-title">再生リスト</h1><div class="directory">'+[...playlists.keys()].map(playlistRow).join('')+'</div>'
 }else if(page==='playlist'){
  const g=playlists.get(key)
  h='<a class="directory-back" href="#playlists">‹ 再生リスト一覧へ</a>'+(g?playlistVideos(g):'<p>現在この再生リストはありません。</p>')
 }else if(page==='video'||/^v\d+$/.test(route)||route==='/poem/shunbou'){
  const video=page==='video'?key:route==='/poem/shunbou'?'VwpVhAEFhNg':legacy[Number(route.slice(1))]
  const v=videos.get(video)
  if(v){st.resume=video;st.resumeDaily=false;persist()}
  tab=v?.poem?1:0
  h=(tab?'<small>'+esc(v.kana)+'　'+esc(v.author)+'</small><h1>'+esc(v.poem)+'</h1>':'')+movie(video,true)+recordButton(video)+
   (v&&v.series!=='regular'?row('series/'+v.series,seriesNames[v.series]+'の一覧へ'):'')+
   (v?.collections.length?'<h2>この動画の再生リスト</h2>'+v.collections.map(playlistRow).join(''):'')+row('poems','吟題一覧へ')
 }else{
  banner=dailyBanner()
  h=dailyCard()
  if(last&&remaining(last).length){
   const next=remaining(last)[0]
   h+=row(lessonLink(last,next),'稽古の続き　'+esc(lessons[last].name)+'<em>'+label(next)+'</em>')
  }
  if(videos.has(st.resume)&&!recorded().includes(st.resume)){
   const previous=st.resumeDaily&&practiceLinks.get(st.resume)
   if(!previous||previous[0]!==daily()[0])h+=row(previous?'daily/'+st.resume:link(st.resume),'前回の続きから<em>'+(previous?previous[1]:label(st.resume))+'</em>')
  }
  h+=monthLink()+row('quiz','3問でおすすめの稽古を選ぶ')+search+'<h2>悩みから選ぶ</h2>'+keys.slice(0,5).map(worryRow).join('')+
   row('worries','ほかの悩みを見る<em>本番の震え・高い音・暗記など</em>')+
   (playlists.size?row('playlists','再生リストから探す<em>詩吟入門・声の悩み・大会など</em>'):'')+
   '<div class="tile"><a href="#poems">吟題から　›<small>川中島・春望 など</small></a><a href="#course">稽古帳　›<small>順番に学ぶ３講座</small></a></div>'+row('q/','全'+videos.size+'本を見る')+seriesHome()
 }

const previousScroll=top?0:app.querySelector('.page-content')?.scrollTop||0
const draft=app.querySelector('input')?.value||''
app.innerHTML='<section class="'+(st.big?'big':'')+'"><div class="page-content"><header><a href="#home"><img src="manabi-180.png" width="32" height="32" alt="" style="border-radius:22%">詩吟の学び舎</a><a class="portal" href="/">詩吟の入口 ↗</a></header>'+banner+'<main tabindex="-1"><div class="line">'+(banner?'<small>一般公開 '+videos.size+'本</small>':'<a href="#home">‹ ホーム</a>')+'<button class="size" onclick="st.big=!st.big;persist();render(false)">'+(st.big?'標準に戻す':'文字を大きく')+'</button></div>'+h+'<p class="mini">'+(ok?'保存と進み具合はこのブラウザ内に記録します。':'保存できないため、この画面を閉じるまで有効です。')+'</p></main></div><footer>'+['home','poems','course','saved'].map((x,n)=>'<a class="'+(tab===n?'on':'')+'" href="#'+x+'">'+(n<3?icons[n]:'<span style="display:block;font-size:19px;line-height:27px">☆</span>')+['ホーム','吟題','稽古帳','保存'][n]+'</a>').join('')+'</footer></section>'
if(!top&&app.querySelector('input'))q=draft
if(q&&app.querySelector('input'))app.querySelector('input').value=q
if(previousScroll)app.querySelector('.page-content').scrollTop=previousScroll
}
async function start(){
 const response=await fetch('./videos.json',{cache:'no-cache'})
 if(!response.ok)throw Error()
 const extra=await fetch('./playlists.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null)
 build(await response.json(),extra?.lists||{},extra?.metrics||{})
 if(!videos.size)throw Error()
 loadState()
 window.onhashchange=()=>render()
 let seenDate=dayKey()
 function refreshDate(){
  if(seenDate!==dayKey()){
   seenDate=dayKey()
   render(false)
  }
 }
 window.addEventListener('focus',refreshDate)
 setInterval(refreshDate,60000)
 window.addEventListener('pageshow',e=>{if(e.persisted&&ok){loadState();render(false)}})
 render()
}
const app=document.getElementById('app')
if(typeof module!=='undefined')module.exports={build,find,loadState,st,videos,movie,render}
else{
 start().catch(()=>{app.innerHTML='<main><p>動画一覧を読み込めませんでした。</p><button onclick="location.reload()">もう一度読み込む</button></main>'})
}
