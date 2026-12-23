(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const cards = Array.from(document.querySelectorAll('.event-card'));
  const tabs = Array.from(document.querySelectorAll('.event-tabs [role="tab"]'));
  const periodTabs = Array.from(document.querySelectorAll('.event-period-tabs [role="tab"]'));
  const mapLinks = Array.from(document.querySelectorAll('.map-prefecture'));
  const region = $('event-region'), prefecture = $('event-prefecture'), monthSelect = $('calendar-month');
  const prefectures=Array.from(prefecture.options).filter(o=>o.value).map(o=>({name:o.value,region:o.dataset.region}));
  const regions=Array.from(region.options).filter(o=>o.value).map(o=>({id:o.value,label:o.textContent}));
  let scope='prefecture', period='upcoming', dateFilter='', calendarMonth=todayInJapan().slice(0,7), lastToday='', mapCounts=[];
  // 一度に見せる月数。今月から3か月先まで。
  const WINDOW=4;
  const pad=(n)=>String(n).padStart(2,'0');
  function todayInJapan() {
    const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const get=(name)=>parts.find((part)=>part.type===name).value;
    return `${get('year')}-${get('month')}-${get('day')}`;
  }
  function validDate(value) {
    if (!/^\d{4}-\d{2}(?:-\d{2})?$/.test(value||'')) return false;
    const normalized=value.length===7?value+'-01':value, d=new Date(normalized+'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10)===normalized;
  }
  function shiftMonth(value,offset) { return new Date(Date.UTC(Number(value.slice(0,4)),Number(value.slice(5,7))-1+offset,1)).toISOString().slice(0,7); }
  function monthLabel(value) { return `${Number(value.slice(0,4))}年${Number(value.slice(5,7))}月`; }
  function dateLabel(value) { return monthLabel(value)+(value.length===10?`${Number(value.slice(8))}日`:''); }
  function shortDate(value) { return `${Number(value.slice(5,7))}/${Number(value.slice(8))}`; }
  function locationMatches(card) { return (!region.value||card.dataset.region===region.value)&&(!prefecture.value||card.dataset.prefecture===prefecture.value); }
  function regionCards() { return cards.filter(locationMatches); }
  function periodCards(today) { return regionCards().filter(card=>(card.dataset.date<today)===(period==='past')); }
  function regionLabel() { return prefecture.value||regions.find(r=>r.id===region.value)?.label||'全国すべて'; }
  function syncPrefectures() {
    const selected=prefecture.value, options=prefectures.filter(p=>!region.value||p.region===region.value);
    prefecture.replaceChildren();
    const all=el('option','',region.value?`${regions.find(r=>r.id===region.value).label}すべて`:'都道府県：すべて'); all.value=''; prefecture.appendChild(all);
    for(const p of options){const option=el('option','',p.name);option.value=p.name;option.dataset.region=p.region;prefecture.appendChild(option);}
    prefecture.value=options.some(p=>p.name===selected)?selected:'';
    $('region-description').textContent=region.value?`${regions.find(r=>r.id===region.value).label}：${options.map(p=>p.name).join('・')}`:'';
    $('region-description').hidden=!region.value;
  }
  function sorted(items) { return items.slice().sort((a,b)=>a.dataset.date.localeCompare(b.dataset.date)); }
  function el(tag,className,text) { const node=document.createElement(tag); if(className) node.className=className; if(text!==undefined) node.textContent=text; return node; }
  function focusResults() { $('event-results-heading').focus(); }
  // 地域や月の選択はそのままにして、一覧の該当する催事まで移動する。
  function openEvent(card) {
    scope='prefecture'; dateFilter=''; period=card.dataset.date<todayInJapan()?'past':'upcoming'; filter();
    const heading=card.querySelector('h3'); heading.setAttribute('tabindex','-1'); heading.focus({preventScroll:true});
    if(card.scrollIntoView)card.scrollIntoView({block:'start'});
  }
  function windowEnd() { return shiftMonth(calendarMonth,WINDOW-1); }
  function eventLink(card,className) {
    const link=el('a',className); link.href='#'+card.id;
    link.setAttribute('aria-label',`${dateLabel(card.dataset.date)} ${card.dataset.prefecture} ${card.querySelector('h3').textContent}の詳しい案内`);
    link.addEventListener('click',(event)=>{event.preventDefault();openEvent(card);}); return link;
  }
  function renderMap(today) {
    const last=windowEnd();
    const windowCards=sorted(periodCards(today).filter(card=>card.dataset.date.slice(0,7)>=calendarMonth&&card.dataset.date.slice(0,7)<=last));
    $('explorer-range').textContent=`〜 ${monthLabel(last)}`;
    $('map-window-note').textContent=`${regionLabel()}：${monthLabel(calendarMonth)}〜${monthLabel(last)}の${period==='past'?'開催記録':'これからの予定'} ${windowCards.length}件。地図の数字は件数です。`;
    $('map-empty').hidden=windowCards.length>0;
    $('map-empty').textContent=period==='past'?'この地域・期間の記録は、まだ掲載されていません。別の月もご覧ください。':'この地域・期間の予定は、まだ掲載されていません。地方・都道府県や表示月を変えて探せます。';
    mapCounts=[];
    for(const link of mapLinks) {
      const name=link.dataset.prefecture, count=windowCards.filter((card)=>card.dataset.prefecture===name).length, label=`${name}：表示期間${count}件`;
      link.dataset.state=count?period:'none'; link.setAttribute('aria-label',label); link.querySelector('title').textContent=label;
      link.setAttribute('aria-current',String(prefecture.value===name));
      if(count) mapCounts.push({link,count});
    }
    const months=$('map-months');months.replaceChildren();
    for(let offset=0;offset<WINDOW;offset++) {
      const key=shiftMonth(calendarMonth,offset),items=windowCards.filter(card=>card.dataset.date.startsWith(key));
      if(!items.length) continue;
      const box=el('section','map-month');box.dataset.month=key;
      const heading=el('h4','',monthLabel(key));heading.appendChild(el('span','',`${items.length}件`));box.appendChild(heading);
      const list=el('ul');
      for(const card of items) {
        const item=el('li'),anchor=eventLink(card,'map-event'),date=el('time','map-event-date',`${shortDate(card.dataset.date)}（${weekday(card.dataset.date)}）`);date.setAttribute('datetime',card.dataset.date);
        anchor.appendChild(date);anchor.appendChild(el('span','map-event-place',card.dataset.prefecture));anchor.appendChild(el('span','map-event-name',card.dataset.shortName||card.querySelector('h3').textContent));
        const link=mapLinks.find(node=>node.dataset.prefecture===card.dataset.prefecture);
        for(const [name,on] of [['mouseenter','true'],['focus','true'],['mouseleave','false'],['blur','false']])anchor.addEventListener(name,()=>{link.dataset.hover=on;});
        item.appendChild(anchor);list.appendChild(item);
      }
      box.appendChild(list);months.appendChild(box);
    }
    const local=regionCards(),future=local.filter(card=>card.dataset.date>=today).length,name=regionLabel();
    $('map-selection').textContent=local.length?`${name}：これから${future}件 ／ 過去${local.length-future}件`:`${name}：情報募集中です。開催がないという意味ではありません。`;
    $('map-results-link').textContent=`${name}の詳しい一覧へ ↓`;
    for(const option of Array.from(prefecture.options)) {
      if(!option.value) continue;
      const localEvents=cards.filter(card=>card.dataset.prefecture===option.value),upcoming=localEvents.filter(card=>card.dataset.date>=today).length;
      option.textContent=`${option.value}（予定${upcoming}／過去${localEvents.length-upcoming}）`;
    }
    window.requestAnimationFrame(drawBadges);
  }
  function weekday(value) { return '日月火水木金土'[new Date(value+'T00:00:00Z').getUTCDay()]; }
  // 開催のある県の上に件数を置く。離島ではなく、いちばん大きな形の中央に合わせる。
  function drawBadges() {
    const svg=$('map-badges'),bounds=$('japan-map').getBoundingClientRect();svg.replaceChildren();if(!bounds.width)return;
    svg.setAttribute('viewBox',`0 0 ${bounds.width} ${bounds.height}`);
    const badges=mapCounts.map(({link,count})=>{
      const box=Array.from(link.querySelectorAll('path'),path=>path.getBoundingClientRect()).sort((a,b)=>b.width*b.height-a.width*a.height)[0];
      const x=box.left+box.width/2-bounds.left,y=box.top+box.height/2-bounds.top;
      return {x,y,count};
    });
    // 関東など近い県どうしは、数字が重ならないように少しずつ離す。
    for(let round=0;round<30;round++)for(const a of badges)for(const b of badges){
      if(a===b)continue;const dx=b.x-a.x||.1,dy=b.y-a.y||.1,gap=Math.hypot(dx,dy);if(gap>=19)continue;
      const push=(19-gap)/2/gap;a.x-=dx*push;a.y-=dy*push;b.x+=dx*push;b.y+=dy*push;
    }
    for(const {x,y,count} of badges) {
      for(const [tag,attrs,text] of [['circle',{cx:x,cy:y,r:9}],['text',{x,y:y+4,'text-anchor':'middle'},String(count)]]) {
        const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
        for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));
        if(text)node.textContent=text;svg.appendChild(node);
      }
    }
  }
  function renderCalendar(today) {
    const currentMonth=today.slice(0,7), months=cards.map(card=>card.dataset.date.slice(0,7)).concat([currentMonth,shiftMonth(currentMonth,1)]).sort();
    const start=period==='past'?'2022-01':currentMonth, end=period==='past'?currentMonth:months[months.length-1], keys=[];
    if(calendarMonth<start)calendarMonth=start; if(calendarMonth>end)calendarMonth=end;
    for(let value=start;value<=end;value=shiftMonth(value,1))keys.push(value);
    if(monthSelect.dataset.keys!==keys.join(',')){monthSelect.replaceChildren();for(const value of keys){const option=el('option','',monthLabel(value));option.value=value;monthSelect.appendChild(option);}monthSelect.dataset.keys=keys.join(',');}
    monthSelect.value=calendarMonth;$('calendar-prev').disabled=calendarMonth===start;$('calendar-next').disabled=calendarMonth===end;
    $('calendar-region').textContent=`${regionLabel()}の${period==='past'?'過去の催事':'これからの催事'}（全国大会・地域の催事）`;
    const pair=$('calendar-pair');pair.replaceChildren();let total=0;
    for(let offset=0;offset<WINDOW;offset++) {
      const key=shiftMonth(calendarMonth,offset),items=sorted(periodCards(today).filter(card=>card.dataset.date.startsWith(key)));total+=items.length;
      const section=el('section','calendar-month-panel');section.dataset.month=key;
      const heading=el('h4','calendar-month-heading',monthLabel(key));heading.appendChild(el('span','',`${items.length}件`));section.appendChild(heading);
      const scroller=el('div','calendar-scroll');
      const table=el('table','event-calendar');table.appendChild(el('caption','',`${monthLabel(key)} ${regionLabel()}の催事`));
      const thead=el('thead'),header=el('tr');for(const day of '日月火水木金土'){const th=el('th','',day);th.setAttribute('scope','col');header.appendChild(th);}thead.appendChild(header);table.appendChild(thead);
      const body=el('tbody');table.appendChild(body);
      const year=Number(key.slice(0,4)),month=Number(key.slice(5,7)),first=new Date(Date.UTC(year,month-1,1)).getUTCDay(),days=new Date(Date.UTC(year,month,0)).getUTCDate();let row;
      for(let i=0;i<Math.ceil((first+days)/7)*7;i++) {
        if(i%7===0){row=el('tr');body.appendChild(row);}const cell=el('td');row.appendChild(cell);const day=i-first+1;
        if(day<1||day>days){cell.className='calendar-blank';continue;}
        const date=`${key}-${pad(day)}`,events=items.filter(card=>card.dataset.date===date);cell.dataset.date=date;cell.dataset.past=String(date<today);
        const dayNumber=el(events.length?'button':'span','calendar-day',String(day));dayNumber.setAttribute('aria-label',`${dateLabel(date)}：${events.length}件${date<today?'（終了）':''}`);
        if(date===today){dayNumber.setAttribute('aria-current','date');dayNumber.appendChild(el('small','','今日'));}
        if(events.length){dayNumber.type='button';dayNumber.addEventListener('click',()=>selectDate(date));}cell.appendChild(dayNumber);
        for(const card of events){const link=eventLink(card,'calendar-event');link.appendChild(el('span','calendar-event-place',card.dataset.prefecture));link.appendChild(el('span','calendar-event-name',card.dataset.shortName||card.querySelector('h3').textContent));if(date<today)link.appendChild(el('small','calendar-ended','終了'));cell.appendChild(link);}
      }
      scroller.appendChild(table);section.appendChild(scroller);
      const button=el('button','calendar-month-list','この月の一覧を見る ↓');button.type='button';button.disabled=!items.length;button.addEventListener('click',()=>selectDate(key));section.appendChild(button);pair.appendChild(section);
    }
    $('calendar-status').textContent=`表示中の4か月：${total}件。催事名を押すと、日時・会場・観覧料・見学方法を確認できます。`;
  }
  function filter() {
    const today=todayInJapan(); lastToday=today; const past=period==='past'; let count=0;
    cards.sort((a,b)=>past?b.dataset.date.localeCompare(a.dataset.date):a.dataset.date.localeCompare(b.dataset.date));
    for(const card of cards){
      const ended=card.dataset.date<today; card.dataset.past=String(ended);
      card.querySelector('.event-date__state').textContent=ended?'過去の開催情報':card.dataset.date===today?'本日の予定':'開催予定';
      card.hidden=!((scope==='prefecture'||card.dataset.scope==='national')&&locationMatches(card)&&ended===past&&(!dateFilter||card.dataset.date.startsWith(dateFilter)));
      if(!card.hidden)count++; $('event-list').appendChild(card);
    }
    $('event-count').textContent=`${count}件`;
    $('event-results-heading').textContent=`${regionLabel()}の${dateFilter?dateLabel(dateFilter)+'・':''}${past?'アーカイブス':'これからの予定'}`;
    $('event-list-note').textContent=past?'調査で集めた開催記録と過去の告知です。料金・観覧条件は当時の情報で、次回も同じとは限りません。':'観覧料と出場参加費は異なります。お出かけ前に、主催者の最新案内で開催・開演時刻・入場方法をご確認ください。';
    $('event-period-status').textContent=past?'アーカイブス：過去の開催情報を表示中':'これからの予定を表示中';
    $('archive-notice').hidden=!past;
    $('explorer-intro').textContent=past?'地域や開催月を選んで、過去の大会・公演をたどれます。記録は順次追加しています。':'今月から3か月先までの予定を、まとめて見渡せます。';
    $('map-title').textContent=past?'過去の開催地をたどる':'どこで吟に出会える？';
    $('calendar-help').textContent=past?'開催当時の情報を日付の枠に掲載しています。':'これからの催事の開催地・名前を日付の枠に掲載。過去の情報はアーカイブスで見られます。';
    $('event-empty').hidden=count>0; $('show-past').hidden=past;
    $('event-active-filter').hidden=!dateFilter; $('event-date-filter-label').textContent=dateFilter?`${dateLabel(dateFilter)}で絞り込み中`:'';
    $('event-panel').setAttribute('aria-labelledby','tab-'+scope);
    $('event-browse').setAttribute('aria-labelledby','period-'+period);
    $('event-browse').dataset.period=period;
    for(const tab of tabs){const selected=tab.dataset.scope===scope;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;}
    for(const tab of periodTabs){const selected=tab.dataset.period===period;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;}
    renderCalendar(today); renderMap(today);
    $('calendar-today').hidden=!(past||region.value||prefecture.value||dateFilter||calendarMonth!==today.slice(0,7));
    const params=new URLSearchParams();
    if(scope==='national')params.set('view',scope); if(past)params.set('period','past');
    if(region.value)params.set('region',region.value); if(prefecture.value)params.set('prefecture',prefecture.value);
    if(dateFilter)params.set('date',dateFilter); if(calendarMonth!==today.slice(0,7))params.set('month',calendarMonth);
    try{history.replaceState(null,'',location.pathname+(params.size?'?'+params.toString():'')+location.hash);}catch(_){/* ローカルファイル表示 */}
  }
  function selectRegion(value){
    const pref=prefectures.find(p=>p.name===value);
    if(pref)region.value=pref.region;
    scope='prefecture'; syncPrefectures(); prefecture.value=value; dateFilter=''; filter();
  }
  function selectDistrict(value){region.value=value; prefecture.value=''; syncPrefectures(); scope='prefecture'; dateFilter=''; filter();}
  function selectPeriod(value){
    period=value; dateFilter=''; calendarMonth=value==='past'?shiftMonth(todayInJapan().slice(0,7),1-WINDOW):todayInJapan().slice(0,7);
    if(value==='past')scope='prefecture'; filter();
  }
  function selectDate(value){
    dateFilter=value; scope='prefecture';
    if(value.length===10)period=value<todayInJapan()?'past':'upcoming';
    if(value.slice(0,7)<calendarMonth||value.slice(0,7)>windowEnd())calendarMonth=value.slice(0,7);
    filter(); focusResults();
  }
  function changeMonth(value){calendarMonth=value;if(dateFilter)dateFilter=value;filter();}
  function selectTab(value){scope=value;dateFilter='';filter();}
  const params=new URLSearchParams(location.search), currentMonth=calendarMonth;
  if(params.get('view')==='national')scope='national';
  // 旧URLの period=all は予定表示へ移行。過去分を混ぜた状態を復元しない。
  if(params.get('period')==='past'){period='past';calendarMonth=shiftMonth(currentMonth,1-WINDOW);}
  if(regions.some(r=>r.id===params.get('region')))region.value=params.get('region');
  const initialPref=prefectures.find(p=>p.name===params.get('prefecture'));
  if(initialPref)region.value=initialPref.region;
  syncPrefectures();if(initialPref)prefecture.value=initialPref.name;
  if(region.value||prefecture.value)scope='prefecture';
  const maximum=cards.map(card=>card.dataset.date.slice(0,7)).concat([currentMonth,shiftMonth(currentMonth,1)]).sort().pop();
  const inRange=value=>validDate(value)&&value.slice(0,7)>='2022-01'&&value.slice(0,7)<=maximum;
  if(inRange(params.get('month'))&&params.get('month').length===7){calendarMonth=params.get('month');if(calendarMonth<currentMonth)period='past';}
  if(inRange(params.get('date'))){
    dateFilter=params.get('date');scope='prefecture';
    if(dateFilter.length===10)period=dateFilter<todayInJapan()?'past':'upcoming';
    else if(dateFilter<currentMonth)period='past';
    if(dateFilter.slice(0,7)<calendarMonth||dateFilter.slice(0,7)>windowEnd())calendarMonth=dateFilter.slice(0,7);
  }
  function bindTabs(items,key,select){
    for(const tab of items){
      tab.disabled=false;tab.addEventListener('click',()=>select(tab.dataset[key]));
      tab.addEventListener('keydown',event=>{
        if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
        event.preventDefault();const index=event.key==='Home'?0:event.key==='End'?items.length-1:(items.indexOf(tab)+(event.key==='ArrowRight'?1:-1)+items.length)%items.length;
        select(items[index].dataset[key]);items[index].focus();
      });
    }
  }
  bindTabs(tabs,'scope',selectTab);bindTabs(periodTabs,'period',selectPeriod);
  for(const link of mapLinks)link.addEventListener('click',event=>{event.preventDefault();selectRegion(link.dataset.prefecture);});
  for(const id of ['event-region','event-prefecture','calendar-month','calendar-today'])$(id).disabled=false;
  region.addEventListener('change',()=>selectDistrict(region.value));prefecture.addEventListener('change',()=>selectRegion(prefecture.value));
  $('map-results-link').addEventListener('click',event=>{event.preventDefault();focusResults();});
  monthSelect.addEventListener('change',()=>changeMonth(monthSelect.value));
  for(const [id,offset] of [['calendar-prev',-1],['calendar-next',1]])$(id).addEventListener('click',()=>changeMonth(shiftMonth(calendarMonth,offset)));
  $('calendar-today').addEventListener('click',()=>{region.value='';prefecture.value='';syncPrefectures();selectPeriod('upcoming');});
  $('clear-date').addEventListener('click',()=>{dateFilter='';filter();focusResults();});
  $('show-past').addEventListener('click',()=>{selectPeriod('past');focusResults();});
  filter();window.addEventListener('pageshow',filter);
  if(window.ResizeObserver)new ResizeObserver(drawBadges).observe($('japan-map'));
  window.addEventListener('resize',drawBadges);if(document.fonts)document.fonts.ready.then(drawBadges);
  window.setInterval(()=>{const today=todayInJapan();if(today!==lastToday){if(period==='upcoming'&&calendarMonth===lastToday.slice(0,7))calendarMonth=today.slice(0,7);filter();}},60000);
}());
