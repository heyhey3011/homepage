const fs=require('node:fs')
const path=require('node:path')
const channel='UCerBISByAKR3KU9CD9Tz5ZQ'
const file=path.join(__dirname,'../apps/keiko/videos.json')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function request(endpoint,params,send=fetch,sleep=delay){
 const url=new URL('https://www.googleapis.com/youtube/v3/'+endpoint)
 url.search=new URLSearchParams(params)
 for(let attempt=0;attempt<4;attempt++){
  const response=await send(url,{headers:{'X-Goog-Api-Key':process.env.YOUTUBE_API_KEY,Referer:'https://heyhey3011.github.io/'},signal:AbortSignal.timeout(25000)}).catch(()=>null)
  if(response?.ok)return response.json()
  if(response&&response.status<500&&response.status!==429)throw Error('YouTube HTTP '+response.status)
  if(attempt<3)await sleep(1000*2**attempt)
 }
 throw Error('YouTube 通信失敗')
}
const restricted=t=>/限定配信|限定公開|会員限定|メンバー(シップ|限定|専用|のみ)|membersonly/i.test(t.normalize('NFKC').replace(/\s/g,''))
function seconds(iso){
 const m=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso)
 return m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):0
}
async function collect(api=request,metrics={}){
 const {items}=await api('channels',{part:'contentDetails,statistics',id:channel})
 const playlistId=items[0]?.contentDetails.relatedPlaylists.uploads
 const count=Number(items[0]?.statistics.videoCount)
 if(!playlistId||items[0].id!==channel||!count)throw Error('チャンネル情報が不正です')
 const ids=new Set(),seen=new Set()
 let pageToken=''
 do{
  if(seen.has(pageToken))throw Error('ページ重複')
  seen.add(pageToken)
  const page=await api('playlistItems',{part:'contentDetails,status',playlistId,maxResults:50,...(pageToken?{pageToken}:{})})
  for(const item of page.items){
   if(item.status?.privacyStatus!=='public')continue
   const id=item.contentDetails.videoId
   if(!/^[\w-]{11}$/.test(id))throw Error('動画ID不正')
   ids.add(id)
  }
  pageToken=page.nextPageToken
 }while(pageToken)
 const ordered=[...ids],titles=new Map()
 let received=0
 for(let i=0;i<ordered.length;i+=50){
  const group=ordered.slice(i,i+50)
  const result=await api('videos',{part:'snippet,status,statistics,contentDetails',id:group.join(','),maxResults:50})
  received+=result.items.length
  for(const {id,status,snippet,statistics,contentDetails} of result.items){
   if(status.privacyStatus!=='public'||snippet.channelId!==channel||!group.includes(id))continue
   if(!snippet.title?.trim())throw Error('タイトルなし')
   if(restricted(snippet.title)||status.uploadStatus!=='processed')continue
   titles.set(id,snippet.title)
   metrics[id]={seconds:seconds(contentDetails?.duration),likes:Number(statistics?.likeCount)||0,views:Number(statistics?.viewCount)||0,date:Date.parse(snippet.publishedAt)||0}
  }
 }
 // チャンネルの公称本数は限定配信も含むため比べない。一覧の本数に対する取りこぼしを見る（前回からの大幅減は update で止める）
 if(!titles.size||received<ordered.length*0.98)throw Error('取得件数不足 '+received+'/'+ordered.length)
 return Object.fromEntries(ordered.filter(id=>titles.has(id)).map(id=>[id,titles.get(id)]))
}
function update(before,after,dest,write){
 const added=Object.keys(after).filter(id=>!before[id])
 const removed=Object.keys(before).filter(id=>!after[id])
 const changed=Object.keys(after).filter(id=>before[id]&&after[id]!==before[id])
 console.log('追加',added,'除外',removed,'題名変更',changed)
 if(!Object.keys(after).length||removed.length>Math.max(2,Object.keys(before).length*.05))throw Error('大量減少のため更新中止')
 if(write&&(added.length+removed.length+changed.length)){
  const tmp=dest+'.next'
  fs.writeFileSync(tmp,JSON.stringify(after,null,2)+'\n')
  fs.renameSync(tmp,dest)
 }
}
async function pages(api,endpoint,params){
 const seen=new Set(),items=[]
 let pageToken=''
 do{
  if(seen.has(pageToken))throw Error('再生リストのページ重複')
  seen.add(pageToken)
  const page=await api(endpoint,{...params,maxResults:50,...(pageToken?{pageToken}:{})})
  items.push(...page.items)
  pageToken=page.nextPageToken
 }while(pageToken)
 return items
}
async function collectLists(rows,api=request){
 const lists={}
 const groups=await pages(api,'playlists',{part:'snippet,status',channelId:channel})
 for(const {id,status,snippet} of groups){
  if(status.privacyStatus!=='public'||snippet.channelId!==channel||!/^PL[\w-]+$/.test(id))continue
  if(!snippet.title?.trim())throw Error('再生リスト名なし')
  if(restricted(snippet.title))continue
  const items=await pages(api,'playlistItems',{part:'contentDetails,status',playlistId:id})
  const ids=[...new Set(items.filter(item=>item.status?.privacyStatus==='public').map(item=>item.contentDetails.videoId).filter(v=>Object.hasOwn(rows,v)))]
  if(ids.length)lists[id]={name:snippet.title,ids}
 }
 return lists
}
function checkLists(before,after){
 const count=lists=>Object.values(lists).reduce((n,g)=>n+g.ids.length,0)
 if(!count(after)||count(after)<count(before)*0.8||Object.keys(after).length<Object.keys(before).length*0.8)
  throw Error('再生リストの取得件数が不足しています')
 const changed=[...new Set([...Object.keys(before),...Object.keys(after)])]
  .filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k]))
 console.log('再生リストの変更',changed.map(k=>(after[k]||before[k]).name))
}
async function main(){
 const metrics={},rows=await collect(request,metrics)
 const lists=await collectLists(rows)
 const dest=path.join(__dirname,'../apps/keiko/playlists.json')
 const previous=JSON.parse(fs.readFileSync(dest))
 checkLists(previous.lists,lists)
 const write=process.argv.includes('--write')
 update(JSON.parse(fs.readFileSync(file)),rows,file,write)
 if(write){
  fs.writeFileSync(dest+'.next',JSON.stringify({lists,metrics},null,2)+'\n')
  fs.renameSync(dest+'.next',dest)
 }
}
if(require.main===module){
 if(!process.env.YOUTUBE_API_KEY)throw Error('環境変数 YOUTUBE_API_KEY が必要です')
 main().catch(e=>{console.error(e.message);process.exitCode=1})
}
module.exports={collect,request,update,channel,collectLists,checkLists}
