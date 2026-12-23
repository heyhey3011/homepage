// 詩吟大辞典のページを組み立てる。
//   node scripts/jiten/build.cjs          … 書き出す
//   node scripts/jiten/build.cjs --check  … 書き出さずに、データとページがそろっているか確かめる
// 元の文章は apps/shigin-jiten/data/*.js。並べ方と入口は config.cjs。
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const C = require('./config.cjs');
const ROOT = path.resolve(__dirname, '../..'), J = path.join(ROOT, 'apps/shigin-jiten');
const CHECK = process.argv.includes('--check');
const problems = [];

global.window = {};
require(path.join(J, 'data/_schema.js'));
for (const f of fs.readdirSync(path.join(J, 'data')).sort()) if (f !== '_schema.js' && f.endsWith('.js')) require(path.join(J, 'data', f));
const DB = global.window.SHIGIN_DAIJITEN, CATS = DB.categories, REL = DB.reliabilityLevels, CMP = DB.comparisons || [];
const BY = {}, CAT = {}; CATS.forEach(c => CAT[c.key] = c);
DB.entries.forEach(e => { if (BY[e.id]) problems.push('idが重複: ' + e.id); BY[e.id] = e; });
const CMPBY = {}; CMP.forEach(h => CMPBY[h.id] = h);

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const hash = s => crypto.createHash('md5').update(s).digest('hex').slice(0, 8);
const kana = s => String(s || '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const lf = s => s.replace(/\r\n/g, '\n');
const cut = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;

// ---- 並べ方 ----
function groupsOf(key) {
  const all = DB.entries.filter(e => e.category === key), defs = C.GROUPS[key];
  if (!defs) return [['', all]];
  const used = new Set(), out = [];
  for (const [name, ids] of defs) {
    const list = ids.map(id => { if (!BY[id]) problems.push(`config の ${name} に無い項目: ${id}`); else if (used.has(id)) problems.push('config で二重: ' + id); used.add(id); return BY[id]; }).filter(Boolean);
    if (list.length) out.push([name, list]);
  }
  const rest = all.filter(e => !used.has(e.id));
  if (rest.length) out.push([C.REST[key] || 'そのほか', rest]);
  return out;
}
const GROUPS = {}; CATS.forEach(c => GROUPS[c.key] = groupsOf(c.key));
[...C.MICHI, C.HAJIMETE].forEach(m => m.ids.forEach(id => { if (!BY[id]) problems.push(`入口「${m.title}」に無い項目: ${id}`); }));

// ---- 本文の改行と箇条書き ----
const LINKS = [];
{
  const seen = new Set();
  for (const e of DB.entries) {
    const t = e.title.replace(/（.*$/, '');
    if (seen.has(t) || C.NOLINK.includes(t) || e.category === 'kyoshitsu') continue;
    if (t.length < 3 && !C.LINK2.includes(t)) continue;
    if (/[・、「」：\s]/.test(t) || t.length > 16) continue;
    seen.add(t); LINKS.push([t, e.id]);
  }
  LINKS.sort((a, b) => b[0].length - a[0].length);
}
const isK = c => /[一-龠々]/.test(c || ''), isT = c => /[ァ-ヶー]/.test(c || '');
function linker(selfId, skip) {
  const used = new Set([selfId]); let left = 8;
  const self = BY[selfId] ? BY[selfId].title : '';
  return text => {
    const marks = [];
    for (const [t, id] of LINKS) {
      if (left <= 0) break;
      if (used.has(id) || self.includes(t) || !BY[id]) continue;
      let i = -1;
      while ((i = text.indexOf(t, i + 1)) !== -1) {
        const a = text[i - 1], b = text[i + t.length], j = i + t.length;
        if ((isK(t[0]) && isK(a)) || (isK(t[t.length - 1]) && isK(b)) || (isT(t[0]) && isT(a)) || (isT(t[t.length - 1]) && isT(b))) continue;
        if (marks.some(m => i < m[1] && j > m[0])) continue;
        marks.push([i, j, id]); used.add(id); left--; break;
      }
    }
    marks.sort((x, y) => x[0] - y[0]);
    let out = '', p = 0;
    for (const [i, j, id] of marks) { out += esc(text.slice(p, i)) + `<a href="../${id}/">${esc(text.slice(i, j))}</a>`; p = j; }
    return out + esc(text.slice(p));
  };
}
function prose(text, link) {
  const f = link || esc; let html = '', ul = [];
  const flush = () => { if (ul.length) { html += '<ul>' + ul.map(x => `<li>${x}</li>`).join('') + '</ul>'; ul = []; } };
  let para = [];
  const endP = () => { if (para.length) { html += '<p>' + para.join('<br>') + '</p>'; para = []; } };
  for (const line of String(text || '').split('\n')) {
    if (/^・/.test(line)) { endP(); ul.push(f(line.slice(1))); }
    else if (line.trim() === '') { endP(); flush(); }
    else { flush(); para.push(f(line)); }
  }
  endP(); flush(); return html;
}

// ---- 共通の枠 ----
const asset = n => fs.readFileSync(path.join(J, 'assets', n), 'utf8');
const V = { css: hash(lf(asset('jiten.css'))), js: hash(lf(asset('jiten.js'))) };
const norm = s => kana(String(s).toLowerCase()).replace(/[\s　]/g, '');
const INDEX = {
  syn: C.SYN.map(g => g.map(norm)), cats: CATS.map(c => [c.key, c.label]).concat([['hikaku', '流派比較']]),
  michi: C.MICHI.map(m => [m.key, m.title]),
  items: DB.entries.map(e => ['k/' + e.id, e.category, e.title, kana(e.reading), (e.aliases || []).join('、'), (e.tags || []).join('、'), e.summary || ''])
    .concat(CMP.map(h => ['hikaku/' + h.id, 'hikaku', h.topic, kana(h.reading), '', h.aspect, h.summary || '']))
};
const BODY = {};
DB.entries.forEach(e => BODY['k/' + e.id] = [...(e.body || []).map(b => (b.heading || '') + '。' + b.text), (e.fields || {}).definition || '', ...((e.fields || {}).practice_steps || []), ...((e.fields || {}).checklist || [])].join(' ').replace(/\s+/g, ' ').trim());
CMP.forEach(h => BODY['hikaku/' + h.id] = [h.intro, ...(h.schools || []).map(s => s.school + ' ' + s.position), h.common_note].join(' ').replace(/\s+/g, ' ').trim());
const IDX = JSON.stringify(INDEX), BOD = JSON.stringify(BODY);
V.idx = hash(IDX); V.body = hash(BOD);

function page({ url, depth, title, desc, main, ld, noindex, cls, search = true, type = 'website' }) {
  const r = depth ? '../'.repeat(depth) : './', top = '../'.repeat(depth + 2);
  const full = C.SITE + C.BASE + url, t = url ? `${title} | 詩吟大辞典` : '詩吟大辞典 | 詩吟の入口';
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex,follow">\n' : ''}<link rel="canonical" href="${full}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="詩吟の入口">
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${full}">
<meta property="og:image" content="${C.SITE}/assets/img/ogp-v2.jpg">
<meta property="og:locale" content="ja_JP">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#22201d">
<link rel="apple-touch-icon" href="${top}assets/img/icons/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="${top}assets/img/icons/favicon-32.png">
<script>try{var s=localStorage.getItem("jiten-size");if(s)document.documentElement.setAttribute("data-size",s)}catch(e){}</script>
<link rel="stylesheet" href="${r}assets/jiten.css?v=${V.css}">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body class="${cls || ''}" data-root="${r}" data-idx="${V.idx}" data-body="${V.body}">
<a class="skip" href="#main">本文へ</a>
<header class="bar">
  <div class="wrap bar-in">
    ${url ? `<a class="brand" href="${r}">詩吟大辞典</a>` : `<a class="brand back" href="${top}">詩吟の入口</a>`}
    <div class="bar-tools">
      <button type="button" class="tool" id="size-btn" aria-label="文字の大きさを変える"><span aria-hidden="true">文字</span><b id="size-now">標準</b></button>
      <a class="tool" href="${r}shiori/">しおり</a>
    </div>
  </div>
</header>
${search ? searchBox(r, 'sticky') : ''}<main id="main" class="wrap">
${main}
</main>
<footer class="foot">
  <div class="wrap">
    <nav class="foot-nav" aria-label="辞典の案内">
      <a href="${r}">辞典のトップ</a><a href="${r}gojuon/">五十音で探す</a><a href="${r}michi/hajimete/">はじめての人へ</a><a href="${top}">詩吟の入口</a><a href="${top}tools/">学習ツール一覧</a>
    </nav>
    <p>もっと順を追って学びたい方へ。初心者向けの7日間の<a href="/newsletter/register/">無料メール講座</a>があります。</p>
    <p>内容の間違いや、足してほしい言葉は<a href="${C.FORM}" target="_blank" rel="noopener">こちらから教えてください</a>。</p>
  </div>
</footer>
<script src="${r}assets/jiten.js?v=${V.js}" defer></script>
<script src="${top}assets/js/analytics.js" defer></script>
</body>
</html>
`;
}
function searchBox(r, cls) {
  return `<div class="find ${cls}"><div class="wrap">
  <form class="find-form" action="${r}sagasu/" method="get" role="search">
    <input type="search" name="q" id="q" placeholder="例：ゆり、高い声" aria-label="辞典の中を探す" autocomplete="off" enterkeyhint="search" role="combobox" aria-expanded="false" aria-controls="sug" aria-autocomplete="list">
    <button type="submit">探す</button>
    <div class="sug" id="sug" role="listbox" aria-label="候補" hidden></div>
  </form>
</div></div>
`;
}
const crumbs = (r, list) => `<nav class="crumbs" aria-label="現在の場所"><a href="${r}">詩吟大辞典</a>${list.map(([t, u]) => u ? `<a href="${r}${u}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`).join('')}</nav>`;
const crumbLd = list => ({ '@type': 'BreadcrumbList', itemListElement: [['詩吟大辞典', ''], ...list].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: C.SITE + C.BASE + u })) });
const row = (r, e, extra) => `<li class="row" data-id="${esc(e.id)}" data-y="${esc(kana(e.reading))}" data-t="${esc((e.tags || []).join('|'))}"${(e.fields || {}).difficulty ? ` data-d="${esc(e.fields.difficulty)}"` : ''}><a href="${r}k/${e.id}/"><span class="row-t">${esc(e.title)}</span><span class="row-y">${esc(e.reading)}</span>${(e.fields || {}).difficulty ? `<span class="lv">${esc(e.fields.difficulty)}</span>` : ''}<span class="row-s">${esc(e.summary)}</span></a></li>`;
const cmpRow = (r, h) => `<li class="row"><a href="${r}hikaku/${h.id}/"><span class="row-t">${esc(h.topic)}</span><span class="row-y">${esc(h.aspect)}・${h.schools.length}流派</span><span class="row-s">${esc(h.summary)}</span></a></li>`;

const OUT = {};
const put = (p, s) => { if (/undefined|\[object Object\]|NaN/.test(s.replace(/<script[\s\S]*?<\/script>/g, ''))) problems.push('文字化けの疑い: ' + p); OUT[p] = s; };

// ---- 項目ページ ----
const LABEL = { founded_year: '設立年', founded_label: '設立', founder: '創始者', headquarters: '本部', official_url: '公式サイト', region: '活動地域', lineage: '系統', umbrella: '傘下・関連', organizer: '主催', held_period: '開催時期', venue: '会場', eligibility: '参加資格', divisions: '部門', judging_criteria: '審査の観点', term_type: '用語の種類', school_variations: '流派による違い', era: '時代', year: '年', library_links: '漢詩の図書館で読む', skill_type: '技の種類' };
const ORDER = ['founded_year', 'founded_label', 'founder', 'headquarters', 'region', 'lineage', 'umbrella', 'official_url', 'organizer', 'held_period', 'venue', 'eligibility', 'divisions', 'judging_criteria', 'era', 'year', 'term_type', 'library_links', 'school_variations'];
function value(k, v) {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '';
  if (k === 'library_links') return '<ul>' + v.map(x => `<li><a href="../../../kanshi-jiten/${esc(x.hash)}">${esc(x.label)}</a></li>`).join('') + '</ul>';
  if (k === 'school_variations') return '<ul>' + v.map(x => `<li><b>${esc(x.school)}</b>${x.note ? '：' + esc(x.note) : ''}</li>`).join('') + '</ul>';
  if (k === 'official_url') return `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(String(v).replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>`;
  if (Array.isArray(v)) return '<ul>' + v.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
  return esc(v).replace(/\n/g, '<br>');
}
const src = s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a><span class="src-m">${esc((REL[s.reliability] || {}).label || '')}${s.accessed ? '・' + esc(s.accessed) + ' 確認' : ''}</span></li>`;

for (const c of CATS) {
  const flat = GROUPS[c.key].flatMap(([n, l]) => l.map(e => [n, e]));
  flat.forEach(([gname, e], i) => {
    const F = e.fields || {}, R = '../../', link = linker(e.id), ids = [];
    const secs = (e.body || []).map((b, n) => { const top = n === 0 && b.heading === '概要'; if (!top) ids.push(['s' + (n + 1), b.heading]); return `<section id="s${n + 1}">${b.heading && !top ? `<h2>${esc(b.heading)}</h2>` : ''}${prose(b.text, link)}</section>`; });
    let def = '';
    if (F.definition && F.definition !== e.summary) def = `<p class="def">${esc(F.definition)}</p>`;
    let practice = '';
    if ((F.practice_steps || []).length) {
      const isGuide = c.key !== 'gihou', h = isGuide ? '手順' : '練習してみる';
      ids.push(['renshu', h]);
      practice = `<section id="renshu" class="steps"><h2>${h}</h2><ol>${F.practice_steps.map(x => `<li>${esc(String(x).replace(/^\s*(?:\d+[.．、)]|[①-⑳])\s*/, ''))}</li>`).join('')}</ol></section>`;
    }
    let check = '';
    if ((F.checklist || []).length) {
      ids.push(['check', 'チェックリスト']);
      check = `<section id="check" class="check" data-check="${e.id}"><h2>チェックリスト</h2><ul>${F.checklist.map((x, n) => `<li><label><input type="checkbox" value="${n}"><span>${esc(x)}</span></label></li>`).join('')}</ul><button type="button" class="txt-btn" data-clear>印をすべて消す</button></section>`;
    }
    const facts = ORDER.filter(k => k in F).map(k => [k, value(k, F[k])]).filter(x => x[1]);
    const table = facts.length ? `<section class="facts"><h2>基本の情報</h2><dl>${facts.map(([k, v]) => `<div><dt>${LABEL[k]}</dt><dd>${v}</dd></div>`).join('')}</dl></section>` : '';
    const toc = ids.filter(x => x[1]).length >= 4 ? `<nav class="toc" aria-label="このページの内容"><details><summary>このページの内容</summary><ol>${ids.filter(x => x[1]).map(([a, t]) => `<li><a href="#${a}">${esc(t)}</a></li>`).join('')}</ol></details></nav>` : '';
    const rel = (e.related_ids || []).map(id => BY[id]).filter(Boolean);
    const relRow = x => `<li><a href="../${x.id}/"><b>${esc(x.title)}</b><span>${esc(x.summary)}</span></a></li>`;
    const relHtml = rel.length ? `<section class="rel"><h2>あわせて読みたい</h2><ul class="rel-l">${rel.slice(0, 6).map(relRow).join('')}</ul>${rel.length > 6 ? `<details><summary>ほかの関連する項目（${rel.length - 6}件）</summary><ul class="rel-l">${rel.slice(6).map(relRow).join('')}</ul></details>` : ''}</section>` : '';
    const cmps = CMP.filter(h => (h.related_entry_ids || []).includes(e.id) || h.schools.some(s => s.school_id === e.id));
    const cmpHtml = cmps.length ? `<section class="rel"><h2>流派で見くらべる</h2><ul class="rel-l">${cmps.map(h => `<li><a href="${R}hikaku/${h.id}/"><b>${esc(h.topic)}</b><span>${esc(h.summary)}</span></a></li>`).join('')}</ul></section>` : '';
    const T = C.TOOLS[c.key], tool = T ? `<p class="usetool"><a href="${R}${T[0]}"><b>${T[2]}</b><span>${T[1]}</span></a></p>` : '';
    const prev = flat[i - 1], next = flat[i + 1];
    const pn = `<nav class="pn" aria-label="前後の項目">${prev ? `<a href="../${prev[1].id}/" rel="prev"><small>前の項目</small>${esc(prev[1].title)}</a>` : '<span></span>'}${next ? `<a href="../${next[1].id}/" rel="next"><small>次の項目</small>${esc(next[1].title)}</a>` : '<span></span>'}</nav>`;
    const cr = [[c.label, `c/${c.key}/`], [e.title, `k/${e.id}/`]];
    const main = `${crumbs(R, [cr[0]])}
<article class="entry" data-entry="k/${e.id}">
<header class="head">
<h1>${esc(e.title)}</h1>
<p class="yomi">${esc(e.reading)}${(e.aliases || []).length ? `<span class="alias">別の言い方：${e.aliases.map(esc).join('、')}</span>` : ''}</p>
<p class="sum">${esc(e.summary)}</p>
${def}<ul class="meta">${F.difficulty ? `<li>${esc(F.difficulty)}向け</li>` : ''}${(e.tags || []).map(t => `<li><a href="${R}sagasu/?q=${encodeURIComponent(t)}">${esc(t)}</a></li>`).join('')}</ul>
<div class="acts"><button type="button" class="act" id="mark" aria-pressed="false">しおり</button><button type="button" class="act" id="share">送る</button><button type="button" class="act act-print" id="print">印刷</button></div>
</header>
<div class="cols">
${toc}<div class="body">
${practice && c.key === 'gihou' && toc ? '<p class="jump"><a href="#renshu">すぐ練習したい方は、練習の手順へ</a></p>\n' : ''}${secs.join('\n')}
${practice}${check}${table}
</div></div>
${tool}
${relHtml}${cmpHtml}
${(e.sources || []).length ? `<section class="src"><h2>出典</h2><ul>${e.sources.map(src).join('')}</ul></section>` : ''}
<p class="upd">${e.updated ? `最終更新 ${esc(e.updated)}　` : ''}<a href="${C.FORM}" target="_blank" rel="noopener">この項目の間違いを知らせる</a></p>
${pn}
</article>`;
    put(`k/${e.id}/index.html`, page({
      url: `k/${e.id}/`, depth: 2, type: 'article', title: DB.entries.filter(x => x.title === e.title).length > 1 ? `${e.title}とは（${c.label}）` : `${e.title}とは`, main, cls: 'p-entry',
      desc: cut(`${e.title}（${e.reading}）とは。${e.summary}${((e.body || [])[0] || {}).text || ''}`.replace(/\s+/g, ''), 118),
      ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'DefinedTerm', name: e.title, alternateName: [e.reading, ...(e.aliases || [])].filter(Boolean), description: e.summary, url: `${C.SITE}${C.BASE}k/${e.id}/`, inDefinedTermSet: { '@type': 'DefinedTermSet', name: '詩吟大辞典', url: C.SITE + C.BASE } }, crumbLd(cr)] }
    }));
  });
}

// ---- 流派比較 ----
for (const h of CMP) {
  const R = '../../', cr = [['流派比較', 'c/hikaku/'], [h.topic, `hikaku/${h.id}/`]];
  const rel = (h.related_entry_ids || []).map(id => BY[id]).filter(Boolean);
  const main = `${crumbs(R, [cr[0]])}
<article class="entry" data-entry="hikaku/${h.id}">
<header class="head"><h1>${esc(h.topic)}</h1><p class="yomi">${esc(h.reading)}</p><p class="sum">${esc(h.summary)}</p>
<div class="acts"><button type="button" class="act" id="mark" aria-pressed="false">しおり</button><button type="button" class="act" id="share">送る</button><button type="button" class="act act-print" id="print">印刷</button></div></header>
<div class="body">${prose(h.intro)}
<h2>流派ごとの違い</h2>
<div class="cmp">${h.schools.map(s => `<section><h3>${s.school_id && BY[s.school_id] ? `<a href="${R}k/${s.school_id}/">${esc(s.school)}</a>` : esc(s.school)}</h3>${prose(s.position)}${(s.sources || []).length ? `<ul class="cmp-src">${s.sources.map(src).join('')}</ul>` : ''}</section>`).join('')}</div>
${h.common_note ? `<section><h2>共通点・補足</h2>${prose(h.common_note)}</section>` : ''}</div>
${rel.length ? `<section class="rel"><h2>あわせて読みたい</h2><ul class="rel-l">${rel.map(x => `<li><a href="${R}k/${x.id}/"><b>${esc(x.title)}</b><span>${esc(x.summary)}</span></a></li>`).join('')}</ul></section>` : ''}
</article>`;
  put(`hikaku/${h.id}/index.html`, page({ url: `hikaku/${h.id}/`, depth: 2, type: 'article', title: h.topic, desc: cut(h.summary + h.intro.replace(/\s+/g, ''), 118), main, cls: 'p-entry', ld: { '@context': 'https://schema.org', ...crumbLd(cr) } }));
}

// ---- 種類ごとの一覧 ----
for (const c of CATS) {
  const R = '../../', G = GROUPS[c.key], all = G.flatMap(x => x[1]), tc = {};
  all.forEach(e => (e.tags || []).forEach(t => tc[t] = (tc[t] || 0) + 1));
  const tags = Object.entries(tc).filter(x => x[1] >= 3 && x[1] < all.length).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const lv = c.key === 'gihou';
  const main = `${crumbs(R, [[c.label]])}
<header class="head list-head"><h1>${esc(c.label)}</h1><p class="sum"><b id="n">${all.length}</b>件の項目があります</p></header>
${G.length > 1 ? `<nav class="jumpnav" aria-label="見出しへ"><ul>${G.map(([n, l], i) => `<li><a href="#g${i + 1}">${esc(n)}<small>${l.length}</small></a></li>`).join('')}</ul></nav>` : ''}
${all.length > 12 ? `<div class="narrow" id="narrow" hidden>
${lv ? `<div class="nr"><span>むずかしさ</span><button type="button" data-d="初級">初級</button><button type="button" data-d="中級">中級</button><button type="button" data-d="上級">上級</button></div>` : ''}
${(G.length === 1 || c.key === 'ryuha') && tags.length > 1 ? `<div class="nr"><span>しぼりこむ</span>${tags.map(([t, n]) => `<button type="button" data-t="${esc(t)}">${esc(t)}<small>${n}</small></button>`).join('')}</div>` : ''}
<div class="nr"><span>並べ方</span><button type="button" data-s="" class="on">まとまり順</button><button type="button" data-s="y">五十音順</button></div>
</div>` : ''}
<div id="lists">${G.map(([n, l], i) => `<section class="grp" id="g${i + 1}">${n ? `<h2>${esc(n)}</h2>` : ''}<ul class="rows">${l.map(e => row(R, e)).join('')}</ul></section>`).join('\n')}</div>
${c.key === 'taikai' ? `<p class="usetool"><a href="${C.FORM}" target="_blank" rel="noopener"><b>お近くの大会を教えてください</b><span>都道府県や支部、流派独自の大会の情報を集めています</span></a></p>` : ''}`;
  put(`c/${c.key}/index.html`, page({ url: `c/${c.key}/`, depth: 2, title: c.label, desc: `詩吟の「${c.label}」にまつわる${all.length}件を、やさしい言葉で解説します。${all.slice(0, 6).map(e => e.title.replace(/（.*$/, '')).join('、')}など。`, main, cls: 'p-list', ld: { '@context': 'https://schema.org', ...crumbLd([[c.label, `c/${c.key}/`]]) } }));
}
{
  const R = '../../', asp = [...new Set(CMP.map(h => h.aspect))];
  put('c/hikaku/index.html', page({ url: 'c/hikaku/', depth: 2, title: '流派比較', desc: '段位・称号、節調の学び方、教本や伴奏など、詩吟の流派による違いを話題ごとに並べて見くらべられます。', cls: 'p-list',
    main: `${crumbs(R, [['流派比較']])}
<header class="head list-head"><h1>流派比較</h1><p class="sum">同じ詩吟でも、段位のしくみや節の学び方は流派で違います。話題ごとに、対等に並べました。どれが優れているという意味ではありません。</p></header>
${asp.map(a => `<section class="grp"><h2>${esc(a)}</h2><ul class="rows">${CMP.filter(h => h.aspect === a).map(h => cmpRow(R, h)).join('')}</ul></section>`).join('\n')}` }));
}

// ---- 困りごと・はじめての人 ----
for (const m of [...C.MICHI, C.HAJIMETE]) {
  const R = '../../', first = m === C.HAJIMETE;
  const others = [...C.MICHI].filter(x => x !== m);
  put(`michi/${m.key}/index.html`, page({ url: `michi/${m.key}/`, depth: 2, title: m.title, cls: 'p-michi',
    desc: cut(`詩吟で「${m.title}」ときに読む項目を、読む順にまとめました。${m.ids.map(id => BY[id].title.replace(/（.*$/, '')).join('、')}。`.replace('「はじめての人の八つ」ときに読む', 'はじめての人が読む'), 118),
    main: `${crumbs(R, [[first ? 'はじめての人へ' : m.title]])}
<header class="head list-head"><h1>${esc(m.title)}</h1><p class="sum">${esc(m.lead)}</p></header>
<ol class="path">${m.ids.map(id => BY[id]).map(e => `<li><a href="${R}k/${e.id}/"><b>${esc(e.title)}</b><span>${esc(e.summary)}</span></a></li>`).join('')}</ol>
<section class="grp"><h2>${first ? '困りごとから探す' : 'ほかの困りごと'}</h2><ul class="trouble">${others.map(x => `<li><a href="../${x.key}/">${esc(x.title)}</a></li>`).join('')}</ul></section>`,
    ld: { '@context': 'https://schema.org', ...crumbLd([[m.title, `michi/${m.key}/`]]) } }));
}

// ---- 五十音 ----
{
  const R = '../', G = [['あ', 'あいうえおぁぃぅぇぉゔ'], ['か', 'かきくけこがぎぐげご'], ['さ', 'さしすせそざじずぜぞ'], ['た', 'たちつてとだぢづでどっ'], ['な', 'なにぬねの'], ['は', 'はひふへほばびぶべぼぱぴぷぺぽ'], ['ま', 'まみむめも'], ['や', 'やゆよゃゅょ'], ['ら', 'らりるれろ'], ['わ', 'わをん']];
  const L = DB.entries.map(e => [kana(e.reading), e]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  const S = G.map(([h, cs]) => [h, L.filter(x => cs.includes(x[0][0])).map(x => x[1])]);
  const n = S.reduce((a, x) => a + x[1].length, 0);
  if (n !== DB.entries.length) problems.push(`五十音に入らない項目があります（${DB.entries.length - n}件）`);
  put('gojuon/index.html', page({ url: 'gojuon/', depth: 1, title: '五十音で探す', desc: `詩吟大辞典の全${n}項目を五十音順に並べた索引です。`, cls: 'p-gojuon',
    main: `${crumbs(R, [['五十音で探す']])}
<header class="head list-head"><h1>五十音で探す</h1><p class="sum">全${n}項目の索引です</p></header>
<nav class="kana" aria-label="行を選ぶ">${S.map(([h, l]) => l.length ? `<a href="#${encodeURIComponent(h)}">${h}</a>` : `<span>${h}</span>`).join('')}</nav>
${S.filter(x => x[1].length).map(([h, l]) => `<section class="grp" id="${h}"><h2>${h}行</h2><ul class="ix">${l.map(e => `<li><a href="${R}k/${e.id}/"><span>${esc(e.title)}</span><small>${esc(e.reading)}</small></a></li>`).join('')}</ul></section>`).join('\n')}` }));
}

// ---- 検索結果・しおり（中身は画面側で作る） ----
put('sagasu/index.html', page({ url: 'sagasu/', depth: 1, title: '検索', desc: '詩吟大辞典の検索結果です。', noindex: true, cls: 'p-search',
  main: `<h1 class="vh">検索</h1>
<div id="res" aria-live="polite"><p class="sum">上の欄に、調べたい言葉を入れてください。ひらがなでも探せます。</p></div>
<noscript><p>検索にはJavaScriptが必要です。<a href="../gojuon/">五十音の索引</a>をお使いください。</p></noscript>` }));
put('shiori/index.html', page({ url: 'shiori/', depth: 1, title: 'しおり', desc: 'しおりをはさんだ項目と、最近見た項目です。', noindex: true, cls: 'p-shiori',
  main: `${crumbs('../', [['しおり']])}
<header class="head list-head"><h1>しおり</h1><p class="sum">この端末の中だけに残ります。ほかの人には見えません。</p></header>
<div id="shiori"></div>` }));

// ---- トップ ----
{
  const R = './', daily = C.MICHI.flatMap(m => m.ids).filter((x, i, a) => a.indexOf(x) === i);
  const main = `<section class="hero">
<h1>詩吟大辞典</h1>
<p>発声や節回しのこつから、流派、大会、歴史まで。詩吟の${DB.entries.length}の言葉を、やさしく調べられます。</p>
</section>
${searchBox(R, 'big')}
<section class="grp"><h2>困りごとから探す</h2><ul class="trouble">${C.MICHI.map(m => `<li><a href="michi/${m.key}/">${esc(m.title)}</a></li>`).join('')}</ul></section>
<p class="usetool first"><a href="michi/hajimete/"><b>${C.HAJIMETE.title}</b><span>${C.HAJIMETE.lead}</span></a></p>
<section class="grp"><h2>種類から探す</h2><ul class="cats">${CATS.map(c => { const g = GROUPS[c.key], n = g.reduce((a, x) => a + x[1].length, 0); const eg = (g.length > 1 ? g.map(x => x[0]) : g[0][1].map(e => e.title.replace(/（.*$/, ''))).slice(0, 4).join('、'); return `<li><a href="c/${c.key}/"><i aria-hidden="true">${esc(c.icon)}</i><span><b>${esc(c.label)}</b><small>${n}件</small><em>${esc(eg)}</em></span></a></li>`; }).join('')}<li><a href="c/hikaku/"><i aria-hidden="true">比</i><span><b>流派比較</b><small>${CMP.length}件</small><em>段位、節調、教本などの違いを見くらべる</em></span></a></li></ul></section>
<section class="grp"><h2>五十音で探す</h2><nav class="kana" aria-label="五十音">${'あかさたなはまやらわ'.split('').map(h => `<a href="gojuon/#${encodeURIComponent(h)}">${h}</a>`).join('')}</nav></section>
<section class="grp" id="today" data-ids="${daily.join(' ')}" hidden><h2>今日の一つ</h2><ul class="rows"></ul></section>
<section class="grp" id="recent" hidden><h2>最近見た項目</h2><ul class="trouble"></ul></section>`;
  put('index.html', page({ url: '', depth: 0, title: '詩吟大辞典', search: false, cls: 'p-home', main,
    desc: '詩吟の発声・節回し・本番の備えから、流派・大会・用語・人物まで、やさしい言葉で調べられる無料の辞典です。',
    ld: { '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: '詩吟大辞典', url: C.SITE + C.BASE, inLanguage: 'ja', description: `詩吟の言葉${DB.entries.length}項目の辞典` } }));
}
OUT['assets/index.json'] = IDX; OUT['assets/body.json'] = BOD;

// ---- サイト地図 ----
const smap = path.join(ROOT, 'sitemap.xml'), sm = lf(fs.readFileSync(smap, 'utf8'));
const today = DB.entries.map(e => e.updated).filter(Boolean).sort().pop();
const urls = Object.keys(OUT).filter(p => p.endsWith('index.html') && p !== 'index.html' && !/^(sagasu|shiori)\//.test(p)).map(p => { const u = p.replace('index.html', ''), m = u.match(/^k\/(.+)\/$/); return `    <url>\n        <loc>${C.SITE}${C.BASE}${u}</loc>\n        <lastmod>${m ? BY[m[1]].updated || today : today}</lastmod>\n    </url>`; }).join('\n');
const A = '    <!-- 詩吟大辞典ここから（scripts/jiten/build.cjs が書き換えます） -->', B = '    <!-- 詩吟大辞典ここまで -->';
const base = sm.includes(A) ? sm.slice(0, sm.indexOf(A)) + sm.slice(sm.indexOf(B) + B.length + 1) : sm;
const newMap = base.replace('</urlset>', `${A}\n${urls}\n${B}\n</urlset>`);

// ---- 書き出し ----
const stale = [];
for (const d of ['k', 'hikaku', 'c', 'michi']) { const p = path.join(J, d); if (fs.existsSync(p)) for (const x of fs.readdirSync(p)) if (!OUT[`${d}/${x}/index.html`]) stale.push(`${d}/${x}`); }
if (stale.length) console.log('元データに無いページが残っています（自動では消しません）:', stale.join(', '));
let changed = 0;
const write = (f, s) => { const old = fs.existsSync(f) ? lf(fs.readFileSync(f, 'utf8')) : null; if (old === s) return; changed++; if (!CHECK) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); } };
if (problems.length) { console.log('問題:\n' + problems.join('\n')); process.exit(1); }
for (const [p, s] of Object.entries(OUT)) write(path.join(J, p), s);
write(smap, newMap);
console.log(`${DB.entries.length}項目・${Object.keys(OUT).length}ファイル、${CHECK ? '古いまま' : '書き出し'} ${changed}件`);
if (CHECK && changed) { console.log('node scripts/jiten/build.cjs を実行してください'); process.exit(1); }
