const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=['catalog.js','practice.js','app.js'].map(f=>fs.readFileSync(__dirname+'/../apps/keiko/'+f,'utf8')).join('\n')
const rows=require('../apps/keiko/videos.json')
const storage=new Map([['gin2',JSON.stringify({saved:[6,6,55,null],progress:[1,0,0],last:0,big:true})]])
function boot(store=storage){
 const app={querySelector:()=>({})}
 const ctx=vm.createContext({module:{},document:{getElementById:()=>app},location:{hash:''},scrollTo(){},rows,metrics:require('../apps/keiko/playlists.json').metrics,lists:require('../apps/keiko/playlists.json').lists,
 localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}})
 const run=s=>vm.runInContext(s,ctx)
 run(src);run('build(Object.fromEntries(Object.entries(rows).reverse()),lists);loadState()')
 return run
}
// 編集文だけを確認。原題と再生リスト名は変更しない。
assert.doesNotMatch(src,/一句|詩題/)
assert.match(src,/今日もコツコツ吟じましょう。/)
let run=boot()
assert(run('Array.from(playlists.keys()).every(key=>!playlistRow(key).includes("<img")&&!playlistVideos(playlists.get(key)).includes("<img"))'))
assert(run('playlistVideos({name:"<script>",ids:[legacy[6]]}).includes("&lt;script&gt;")'))
assert.equal(run('greeting()'),'今日もコツコツ吟じましょう。')
assert(run('keys.every(k=>worryRow(k).includes("<svg")&&!worryRow(k).includes("<img")&&!worryRow(k).includes("undefined"))'))
assert(run('worryPage("pitch").includes("i.ytimg.com")'))
assert(run('st.big&&st.saved.length===1&&st.saved[0]==="VwpVhAEFhNg"&&remaining(st.last)[0]==="Lru_YF7hTJ4"'))
for(const [term,id] of [['春望','VwpVhAEFhNg'],['シュンボウ 杜甫','VwpVhAEFhNg'],['第一声','Eu47MhbXbl4'],['かわなかじま','1xL8CaRDU_Q'],['音が下がる','SlQzF4SNhAM']])assert(run('find('+JSON.stringify(term)+')').includes(id),term)
assert(run('new Set(Object.keys(seriesNames).flatMap(k=>seriesIds(k))).size===videos.size'))
assert(run('videos.get("OxpJFD7-yAg").episode===1&&videos.get("zPQwhSjspBk").episode===50'))
assert(run('videos.get("zdSHVgQYcwU").series==="life"&&videos.get("SlQzF4SNhAM").series==="regular"'))
assert(run('seriesIds("poetry",true).slice(0,50).every((id,i)=>videos.get(id).episode===i+1)'))
assert(run('classify("作者の生涯を知る方法").series==="regular"&&classify("別のショート #Shorts").series==="regular"'))
assert.equal(run('find("春望")[0]'),'VwpVhAEFhNg')
assert.equal(run('find("存在しない題名xyz").length'),0)
for(const route of ['home','/worry/pitch','/poem/shunbou','poems','course','saved','q/杜甫','s00','s01','s02','s10','s11','s12','s20','s21',...Array.from({length:16},(_,i)=>'v'+i)]){
 const html=run('location.hash="#'+route+'";render();app.innerHTML')
 assert(html.includes('<main'))
 if(route.startsWith('v'))assert(html.includes(run('legacy['+route.slice(1)+']')))
}
assert(run('build(rows,lists,metrics);selectedPractice.size===14&&new Set([...selectedPractice.values()].map(ex=>ex[0])).size===14'))
assert(run('daily("2026-12-17")[0]==="YejVdNz2Z14"&&practiceLinks.has("EKW1V0_qqX4")'))
assert(run('build({aaaaaaaaaaa:"音程＜後半：アクセント＞",bbbbbbbbbbb:"アクセント #Shorts",ccccccccccc:"アクセントの基礎",ddddddddddd:"アクセントのコツ"},{},{aaaaaaaaaaa:{date:4},bbbbbbbbbbb:{date:3},ccccccccccc:{date:1},ddddddddddd:{date:2}});daily("2026-12-17")[0]==="ddddddddddd"'))
assert(run('build({EKW1V0_qqX4:"詩吟のアクセントを完璧にしよう"});daily("2026-12-17")[0]==="EKW1V0_qqX4"'))
run('build(rows,lists,metrics)')
assert(run('exercises.length===14&&exercises.every(([id])=>videos.has(id))'))
assert(run('daily("2026-12-17")===daily("2026-12-31")&&daily("2026-12-18")!==daily("2026-12-17")'))
assert(run('!calendarDay("2026-02-29")&&calendarDay("2028-02-29")'))
assert(run('calendarPage("2028-02").includes("稽古カレンダー")'))
run('record(legacy[0]);record(legacy[0]);record(legacy[1])')
assert(boot()('recorded().length===2&&Object.keys(st.days).length===1'))
run('build(rows,lists,metrics)')
for(const g of ['basic','sound','skill','stage']){
 for(const level of ['first','some','long']){
  for(const time of ['5','10','30','all']){
   const html=run('quizPage("quiz/'+g+'/'+level+'/'+time+'")')
   const ids=[...html.matchAll(/href="#video\/([\w-]+)"/g)].map(m=>m[1])
   assert(ids.length<=3&&new Set(ids).size===ids.length)
   if(time!=='all')assert(ids.every(id=>run('videos.get("'+id+'").seconds')<=Number(time)*60))
   if(!ids.length)assert(html.includes('#daily/')&&html.includes('動画なしで約3分'))
  }
 }
}
run('change(legacy[6])')
assert.equal(boot()('st.saved.length'),0)
assert(boot(new Map([['gin3','bad']]))('!ok'))
assert(boot({get(){throw Error()}})('!ok'))
run('build({aaaaaaaaaaa:"<img onerror=1>","javascript:bad":"bad"});location.hash="#v6";render()')
assert(run('videos.size===1&&!movie("aaaaaaaaaaa").includes("<img onerror")&&app.innerHTML.includes("一覧にありません")'))
const {collect,update,channel,request}=require('./update-keiko.cjs')
run=boot()
assert.equal(run('recommendations.get("pitch")[0]'),'dTf_Hs6cJm0')
assert(run('find("音程の悩み").includes("0tvRHkMb6B8")'))
assert(run('find("音が下がる")[0]===worries.pitch.pin'))
assert(run('keys.every(k=>new Set(recommendations.get(k)).size===recommendations.get(k).length)'))
assert(run('build({aaaaaaaaaaa:"音程の基本",bbbbbbbbbbb:"音程の基本",ccccccccccc:"音程の基本"},{[worries.pitch.playlist]:{name:"<script>",ids:["aaaaaaaaaaa","aaaaaaaaaaa","ccccccccccc","ddddddddddd"]}},{ccccccccccc:{likes:3},bbbbbbbbbbb:{likes:99}});recommendations.get("pitch").join(",")==="ccccccccccc,aaaaaaaaaaa,bbbbbbbbbbb"'))
assert(run('playlists.get(worries.pitch.playlist).ids.length===2&&!playlistRow(worries.pitch.playlist).includes("<script>")'))
const {collectLists,checkLists}=require('./update-keiko.cjs')
run=boot()
assert(run('keys.every(k=>videos.has(worries[k].pin)&&worries[k].paths.every(([,id])=>videos.has(id)))'))
assert(run('build({aaaaaaaaaaa:"【限定配信218】春望",bbbbbbbbbbb:"メンバー限定",ccccccccccc:"通常動画"},{PLx:{name:"音程",ids:["aaaaaaaaaaa","ccccccccccc"]}});videos.size===1&&playlists.get("PLx").ids.length===1&&!movie("aaaaaaaaaaa").includes("watch?v=")'))
async function test(){
 const sample={aaaaaaaaaaa:'A',bbbbbbbbbbb:'B'}
 const groups=await collectLists(sample,async (name,p)=>{
  if(name==='playlists')return {items:[{id:'PLtest',status:{privacyStatus:'public'},snippet:{channelId:channel,title:'test'}},{id:'PLhidden',status:{privacyStatus:'private'}}]}
  assert.equal(p.playlistId,'PLtest')
  return {items:(p.pageToken?['bbbbbbbbbbb','ccccccccccc']:['aaaaaaaaaaa','bbbbbbbbbbb']).map(videoId=>({contentDetails:{videoId},status:{privacyStatus:videoId==='fffffffffff'?'private':'public'}})),nextPageToken:p.pageToken?null:'next'}
 })
 assert.deepEqual(groups.PLtest.ids,Object.keys(sample))
 assert.throws(()=>checkLists(groups,{}))

 const ids=['aaaaaaaaaaa','bbbbbbbbbbb','ccccccccccc','ddddddddddd','eeeeeeeeeee','fffffffffff']
 const result=await collect(async (name,p)=>{
  if(name==='channels')return {items:[{id:channel,statistics:{videoCount:'2'},contentDetails:{relatedPlaylists:{uploads:'u'}}}]}
  if(name==='playlistItems')return {items:(p.pageToken?ids.slice(1):ids.slice(0,2)).map(videoId=>({contentDetails:{videoId},status:{privacyStatus:videoId==='fffffffffff'?'private':'public'}})),nextPageToken:p.pageToken?null:'next'}
  assert.equal(p.id,ids.slice(0,5).join(','))
  return {items:ids.slice(0,5).map((id,i)=>({id,status:{uploadStatus:'processed',privacyStatus:i===2?'unlisted':'public'},snippet:{channelId:i===3?'other':channel,title:i===4?'【限定配信】詩吟':id}}))}
 })
 assert.deepEqual(Object.keys(result),ids.slice(0,2))
 assert.throws(()=>update(result,{},null,true),/大量減少/)
 let attempts=0
 assert.equal(await request('videos',{},async()=>++attempts===1?{status:503}:{ok:true,json:()=>42},async()=>{}),42)
 console.log('OK')
}
test().catch(e=>{console.error(e);process.exitCode=1})

const keikoDir=__dirname+'/../apps/keiko/'
const manifest=JSON.parse(fs.readFileSync(keikoDir+'manifest.webmanifest','utf8'))
const html=fs.readFileSync(keikoDir+'index.html','utf8')
assert.equal(manifest.name,'詩吟の学び舎')
assert.equal(manifest.short_name,manifest.name)
assert.equal(manifest.scope,'./')
assert.equal(manifest.start_url,'./')
assert(html.includes('rel="apple-touch-icon" sizes="180x180" href="./manabi-180.png"'))
assert(html.includes('name="apple-mobile-web-app-title" content="'+manifest.name+'"'))
for(const size of [32,180,192,512]){
 const png=fs.readFileSync(keikoDir+'manabi-'+size+'.png')
 assert.equal(png.readUInt32BE(16),size)
 assert.equal(png.readUInt32BE(20),size)
 if(size>=192)assert(manifest.icons.some(icon=>icon.src==='./manabi-'+size+'.png'&&icon.sizes===size+'x'+size))
}
