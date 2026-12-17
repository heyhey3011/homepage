'use strict'
// 日付は端末の暦で扱う。曜日ごとに2種類の練習を交互に出す。
const exercises=[
 ["9tnly9jh-RQ", "「偶成」を素読してみよう", "まずは「偶成、朱熹」と、吟題と作者を声に出します。", "続いて詩文を素読してみましょう。節をつけずに、言葉のまとまりを意識して読んでみてください。"],
 ["WTTzf30jEFk", "声を出すときのお腹の動き", "おへその下にそっと手を当てて、息を吐いてみます。", "今度は「あー」と楽に声を出してみましょう。息だけのときと、お腹の動きに違いはありますか？"],
 ["SlQzF4SNhAM", "一吟を通して音程を確かめる", "いつもの本数で一吟、録音してみましょう。", "吟じ終わったときに本数が下がっていたら、どこから下がり始めたのか、録音を聴いてみてください。"],
 ["5sGK1zOqoec", "大揺りの前後をつなげる", "まずは大揺りのところだけ、ゆっくり吟じてみます。", "では、大揺りに入る前の言葉から、次の言葉までつなげてみましょう。"],
 ["l_R6B5mvX9g", "素読と吟を聴き比べる", "練習中の詩文を、節をつけずに読んでみます。これが素読です。", "同じところを吟じてみましょう。素読でははっきりしていたのに、節をつけると聞き取りにくくなる言葉はありませんか？"],
 ["rFJa9nYHcFk", "詩情をどう表現するか", "詩文の中で、いちばん伝えたい言葉を一つ選んでみます。", "その言葉の前で、ほんの少し間を取ってみましょう。いつもの吟とどう違って聞こえますか？"],
 ["VwpVhAEFhNg", "吟題・作者から本番のつもりで", "姿勢を整えて、吟題と作者を声に出してみます。", "そのまま起句の出だしまで吟じてみましょう。吟題・作者から、どんな間合いで入りましたか？"],
 ["1xL8CaRDU_Q", "「川中島」の情景を思い浮かべる", "「鞭声粛粛」と声に出してみます。", "夜の静けさを思い浮かべながら、もう一度「鞭声粛粛」と吟じてみましょう。"],
 ["Eu47MhbXbl4", "出だしの１音目と２音目", "起句の出だしの２音だけ、声に出してみます。", "今度は起句を通して吟じてみましょう。１音目から２音目への移り方は同じですか？"],
 ["LpmfORcvzS4", "自分に合った本数を探す", "まずはいつもの本数（声の高さ）で、高い音が出てくるところを吟じてみます。", "今度は１本下げて、同じところを吟じてみましょう。どちらが楽に声を出せましたか？"],
 ["NlssbyL8ZD4", "揺り落としを聴き直す", "揺り落としのところだけを録音してみます。", "どこから音を下ろしているか、録音を聴いてからもう一度吟じてみましょう。"],
 ["EKW1V0_qqX4", "言葉のアクセント", "詩文の中から、アクセントが気になる言葉を一つ選んでみます。", "その言葉の前後も含めて、まず素読、次に吟じてみましょう。言葉の高低はどう変わりましたか？"],
 ["39CGM6HeFBA", "吟に緩急をつける", "まずはいつもどおりに起句を吟じてみます。", "今度は一か所だけ、少しゆっくり吟じてみましょう。どちらが詩の情景を思い浮かべやすいですか？"],
 ["HwureZKheyA", "詩文を覚えるコツ", "絶句を一つ選んで、起句・承句・転句・結句の出だしを順に読んでみます。", "詩文を見ずに、それぞれの出だしを言ってみましょう。どこでつまずきましたか？"]
]
// 元のIDは教材の識別と旧リンクのために保持。解説の主題だけで候補を選ぶ。
const practiceTopics={
 '9tnly9jh-RQ':/朱熹.*偶成|偶成.*朱熹/,
 WTTzf30jEFk:/お(?:腹|なか)(?!以外).*(?:発声|声を支え|動き|丹田)|腹式呼吸.*(?:丹田|お腹|おなか)/,
 SlQzF4SNhAM:/吟じ終え.*本数|音程.*(?:安定|ズレ|下が|精度)/,
 '5sGK1zOqoec':/大(?:揺り|ユリ|ゆり)/,
 l_R6B5mvX9g:/発音|滑舌|活舌|素読.*吟じ/,
 rFJa9nYHcFk:/詩情表現|感情.*(?:扱い|表現|込め)/,
 VwpVhAEFhNg:/吟題.*作者|吟じ始める前/,
 '1xL8CaRDU_Q':/川中島.*(?:前半|鞭声|起句|情景)|鞭声粛粛/,
 Eu47MhbXbl4:/出だし.*(?:1[、,・]?2音|2音目|二音目)/,
 LpmfORcvzS4:/本数選び|自分に合.*本数|本数.*(?:決め|見つけ|選び)/,
 NlssbyL8ZD4:/揺り落|ゆり落/,
 EKW1V0_qqX4:/アクセント/,
 '39CGM6HeFBA':/緩急/,
 HwureZKheyA:/詩文.*(?:覚え|忘れ|暗記)/
}
const selectedPractice=new Map()
const practiceLinks=new Map()
function selectPracticeVideos(metrics){
 selectedPractice.clear()
 practiceLinks.clear()
 // 公開日のない初期データは、YouTubeの投稿一覧の並び（新しい順）を使う。
 const pool=[...videos.values()].filter(v=>v.series==='regular'&&!/#shorts\b|#ショート|漢詩ロック版/i.test(v.title))
 if(pool.every(v=>metrics[v.id]?.date>0))pool.sort((a,b)=>metrics[b.id].date-metrics[a.id].date)
 const used=new Set(exercises.map(ex=>ex[0]))
 for(const ex of exercises){
  const [original,...steps]=ex
  const match=practiceTopics[original]
  for(const v of pool){
   if(v.id!==original&&used.has(v.id))continue
   const subject=v.title.normalize('NFKC').split(/(?:[<【(「]|\s)?後半/)[0]
   if(v.id!==original&&!match?.test(subject))continue
   const option=v.id===original?ex:[v.id,...steps]
   if(!selectedPractice.has(original)){
    selectedPractice.set(original,option)
    used.add(v.id)
   }
   if(!practiceLinks.has(v.id)||v.id===original||selectedPractice.get(original)===option)practiceLinks.set(v.id,option)
  }
 }
}
const pad=n=>String(n).padStart(2,'0')
const dayKey=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
const dayDate=s=>new Date(s+'T12:00:00')
const calendarDay=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&dayKey(dayDate(s))===s
const dayLabel=s=>Number(s.slice(5,7))+'月'+Number(s.slice(8))+'日（'+'日月火水木金土'[dayDate(s).getDay()]+'）'
function daily(s=dayKey()){
 const index=Math.floor((Date.parse(s+'T00:00:00Z')-Date.UTC(2024,0,7))/86400000)
 const offset=(index%14+14)%14
 for(let i=0;i<exercises.length;i++){
  const exercise=selectedPractice.get(exercises[(offset+i)%exercises.length][0])
  if(exercise)return exercise
 }
 return exercises[offset]
}
const recorded=(s=dayKey())=>st.days[s]||[]
const datesIn=m=>Object.keys(st.days).filter(s=>s.startsWith(m)).sort()
function restorePractice(raw){
 st.days={}
 for(const [s,items] of Object.entries(raw.days||{})){
  const ids=[...new Set(array(items).filter(valid))]
  if(calendarDay(s)&&ids.length)st.days[s]=ids
 }
 st.resumeDaily=raw.resumeDaily===true
 st.resume=valid(raw.resume)?raw.resume:null
}
function record(id){
 if(!videos.has(id))return
 const s=dayKey()
 st.days[s]=[...new Set([...recorded(s),id])]
 if(st.resume===id)st.resume=null
 persist()
}
function completePractice(id){
 if(!videos.has(id))return
 record(id)
 location.hash='thanks/'+id
}
function recordButton(id){
 if(!videos.has(id))return ''
 return recorded().includes(id)?row('calendar','✓ 今日の稽古に記録済み'):
  '<button class="btn green" onclick="completePractice(\''+id+'\')">稽古を終えて記録する</button>'
}
const mailLink='<div class="mail"><h2>メールでも学びたい方へ</h2><p>発声や練習方法を、無料の7日間メール講座で学べます。その後は週2〜3通のメルマガが届きます。いつでも解除できます。</p><a class="btn green" href="https://shigin-portal.com/newsletter/register/" target="_blank" rel="noopener noreferrer">無料講座の登録画面へ ↗</a></div>'
function greeting(){
 const last=Object.keys(st.days).sort().pop()
 if(last===dayKey())return '今日もお疲れさまでした。'
 if(last&&dayDate(dayKey())-dayDate(last)>6.5*86400000)return 'おかえりなさい。久しぶりに一吟、ご一緒に。'
 return '今日もコツコツ吟じましょう。'
}
function dailyBanner(){
 const s=dayKey()
 return '<aside class="today"><img class="portrait" alt="吟猫" src="ginneko.jpg"><small>'+dayLabel(s)+'</small><h1>今日の稽古</h1><p>'+greeting()+'</p></aside>'
}
function dailyCard(){
 const [id,title]=daily(),done=recorded().includes(id)
 return '<div class="daily"><a href="#daily/'+id+'"><div class="dailyLead">'+thumbnail(id,true)+'<div><small>練習 約3分</small><h2>'+title+'</h2></div></div><span class="btn">'+(done?'✓ もう一度練習する':st.resume===id?'今日の稽古を続ける':'今日の稽古を始める')+'</span></a></div>'
}
function exercisePage(ex){
 const [id,title,first,second]=ex
 if(videos.has(id)){st.resume=id;st.resumeDaily=true;persist()}
 return '<small>約3分の練習・動画は任意です</small><h1>'+title+'</h1><div class="guide"><p>① '+first+'</p><p>② '+second+'</p></div>'+
 (videos.has(id)?recordButton(id)+'<h2>動画で確かめる</h2>'+movie(id):'<p>関連動画は現在お休みです。</p>')+row('home','ホームに戻る')
}
function praise(){
 const n=Object.keys(st.days).length
 const words=n===1?'最初の一日を記録しました。':n%10===0?'これで'+n+'日。よく続けましたね！':'今日の一歩を記録しました。'
 return '<div class="note"><small><img src="ginneko.jpg" alt="">吟猫からのひとこと</small><p>'+words+' また一緒に吟じましょう。</p></div>'
}
function monthLink(){
 return row('calendar','稽古カレンダー<em>今月 '+datesIn(dayKey().slice(0,7)).length+'日　これまで '+Object.keys(st.days).length+'日</em>')
}
function calendarPage(month){
 const now=dayKey(),current=now.slice(0,7)
 const m=calendarDay(month+'-01')&&month<=current&&month>='1900-01'?month:current
 const d=dayDate(m+'-01'),y=d.getFullYear(),n=d.getMonth()
 const shift=k=>dayKey(new Date(y,n+k,1)).slice(0,7)
 const arrow=(k,title)=>'<a href="#calendar/'+shift(k)+'">'+title+'</a>'
 let cells='<span></span>'.repeat(d.getDay())
 for(let i=1;i<=new Date(y,n+1,0).getDate();i++){
  const s=m+'-'+pad(i),active=recorded(s).length
  cells+='<span class="'+(s===now?'now ':'')+(active?'stamp':'')+'" aria-label="'+i+'日'+(active?'稽古済み':'')+'">'+i+(active?'✓':'')+'</span>'
 }
 const history=datesIn(m).reverse().map(s=>'<h3>'+dayLabel(s)+'</h3>'+recorded(s).map(id=>videos.has(id)?row(link(id),label(id)):'<p>稽古済み（現在は非掲載）</p>').join('')).join('')
 return '<h1>稽古カレンダー</h1><div class="months">'+(m>'1900-01'?arrow(-1,'‹ 前月'):'<span></span>')+'<strong>'+y+'年'+(n+1)+'月</strong>'+(m<current?arrow(1,'翌月 ›'):'<span></span>')+'</div><div class="calendar">'+[...'日月火水木金土'].map(w=>'<b>'+w+'</b>').join('')+cells+'</div><p>✓ 稽古した日　'+datesIn(m).length+'日</p>'+
 (m!==current?row('calendar','今月に戻る'):'')+(history||'<p>稽古を終えて記録すると、ここに印がつきます。</p>')+row('home','ホームへ')
}
const quizGoals={
 basic:['基礎から学びたい','start','breath','voice'],
 sound:['声や音程を整えたい','pitch','high','breath'],
 skill:['節回しや表現を磨きたい','yuri','feeling','rush'],
 stage:['大会に備えたい','stage','memory','rush']
}
const quizLevels={first:'始めたばかり',some:'少し経験がある',long:'長く続けている'}
const quickPractice={
 basic:['WTTzf30jEFk','l_R6B5mvX9g','EKW1V0_qqX4'],
 sound:['Eu47MhbXbl4','SlQzF4SNhAM','LpmfORcvzS4'],
 skill:['5sGK1zOqoec','39CGM6HeFBA','NlssbyL8ZD4'],
 stage:['VwpVhAEFhNg','HwureZKheyA','rFJa9nYHcFk']
}
const quizTimes={5:'約3分の実践',10:'10分以内',30:'30分以内',all:'時間は気にしない'}
function quizPage(route){
 const [,goal,level,time]=route.split('/')
 const choose=(n,title,choices,prefix,back)=>'<small>吟猫のおすすめ診断　'+n+' / 3</small><h1>'+title+'</h1>'+
 Object.entries(choices).map(([k,name])=>row(prefix+'/'+k,Array.isArray(name)?name[0]:name)).join('')+row(back,'‹ 戻る')
 if(!Object.hasOwn(quizGoals,goal))return choose(1,'何を練習したいですか？',quizGoals,'quiz','home')
 if(!Object.hasOwn(quizLevels,level))return choose(2,'詩吟のご経験は？',quizLevels,'quiz/'+goal,'quiz')
 if(!Object.hasOwn(quizTimes,time))return choose(3,'今日はどのくらい？',quizTimes,'quiz/'+goal+'/'+level,'quiz/'+goal)
 const [name,...themes]=quizGoals[goal]
 const requested=quickPractice[goal][Object.keys(quizLevels).indexOf(level)]
 const exercise=selectedPractice.get(requested)||quickPractice[goal].map(id=>selectedPractice.get(id)).find(Boolean)||daily()
 const quick=exercise[0]
 const pool=new Map()
 for(const k of themes){
  for(const [rank,id] of recommendations.get(k).entries()){
   const v=videos.get(id)
   if(time==='5')continue
   if(time!=='all'&&(!v.seconds||v.seconds>Number(time)*60))continue
   const basic=/初心者|基本|基礎|初級|入門|ゼロから/.test(v.title)
   const advanced=/中級|上級|応用|徹底/.test(v.title)
   const fit=level==='first'?Number(basic)-Number(advanced):level==='long'?Number(advanced)-Number(basic):Number(!basic&&!advanced)
   const score=fit*20+10/(rank+1)
   if(!pool.has(id)||pool.get(id).score<score)pool.set(id,{id,score,k})
  }
 }
 const picks=[...pool.values()].sort((a,b)=>b.score-a.score).slice(0,3)
 const results=picks.map(({id,k},i)=>row(link(id),'<em>'+(i===0?'まずはこの1本':worries[k].name)+'</em>'+label(id)+meta(id))).join('')
 return '<h1>吟猫のおすすめ</h1><p class="guide">'+name+'<br>'+quizLevels[level]+' ／ '+quizTimes[time]+'</p>'+
 (results||(time==='5'?'':'<p>時間内に収まる解説動画がないため、短い練習を用意しました。</p>')+row('daily/'+quick,exercise[1]+'<em>動画なしで約3分</em>'))+
 row('quiz/'+goal+'/'+level,'時間を選び直す')+row('quiz','最初から選び直す')
}
