// 組み立てたページの点検。リンク切れ・飛び先・重複・元データの取りこぼしを調べる。
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), J = path.join(ROOT, 'apps/shigin-jiten'), bad = [];
const b = cp.spawnSync(process.execPath, [path.join(__dirname, 'build.cjs'), '--check'], { encoding: 'utf8' });
if (b.status) bad.push('ページが元データより古いです: ' + b.stdout.trim());
global.window = {}; for (const f of ['_schema.js', ...fs.readdirSync(path.join(J, 'data')).filter(f => f !== '_schema.js')]) require(path.join(J, 'data', f));
const DB = window.SHIGIN_DAIJITEN, files = [];
(function walk(d) { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, x.name); if (x.isDirectory()) walk(p); else if (x.name === 'index.html') files.push(p); } })(J);
const un = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const plain = h => un(h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '')).replace(/\s+/g, '');
const P = {}, T = {}; let links = 0;
for (const f of files) { const h = fs.readFileSync(f, 'utf8'); P[f] = { h, ids: new Set([...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1])) }; }
for (const f of files) {
  const { h } = P[f], n = path.relative(J, f), ids = [...h.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  if (new Set(ids).size !== ids.length) bad.push('idの重複: ' + n);
  if ((h.match(/<h1[ >]/g) || []).length !== 1) bad.push('大見出しが1つでない: ' + n);
  const t = h.match(/<title>(.*?)<\/title>/)[1]; if (T[t]) bad.push(`題名が同じ: ${n} と ${T[t]}`); T[t] = n;
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch (e) { bad.push('検索用データが壊れています: ' + n); }
  for (const m of h.matchAll(/(?:href|src|action)="([^"]+)"/g)) {
    let u = un(m[1]); if (/^(https?:|mailto:)/.test(u)) continue; links++;
    const [p0, frag] = u.split('#'), p = p0.split('?')[0];
    let q = p === '' ? f : p[0] === '/' ? path.join(ROOT, p) : path.resolve(path.dirname(f), p);
    if (fs.existsSync(q) && fs.statSync(q).isDirectory()) q = path.join(q, 'index.html');
    if (!fs.existsSync(q)) bad.push(`リンク切れ: ${n} → ${u}`);
    else if (frag && P[q] && !P[q].ids.has(decodeURIComponent(frag))) bad.push(`飛び先なし: ${n} → ${u}`);
  }
}
// 元の文章がすべてページに載っているか
const nb = s => String(s).replace(/^・/gm, '').replace(/\s+/g, ''); let pieces = 0;
const has = (id, h, s) => { if (!s) return; pieces++; if (!h.includes(nb(s))) bad.push(`文章の取りこぼし: ${id}「${nb(s).slice(0, 24)}」`); };
for (const e of DB.entries) {
  const f = path.join(J, 'k', e.id, 'index.html'); if (!P[f]) { bad.push('ページなし: ' + e.id); continue; }
  const h = plain(P[f].h), F = e.fields || {};
  [e.title, e.reading, e.summary, F.definition, ...(e.aliases || []), ...(e.body || []).flatMap(b => [b.heading === '概要' ? '' : b.heading, b.text]), ...(F.checklist || []), ...(e.sources || []).map(s => s.title)].forEach(s => has(e.id, h, s));
  (F.practice_steps || []).forEach(s => has(e.id, h, String(s).replace(/^\s*(?:\d+[.．、)]|[①-⑳])\s*/, '')));
  for (const k of Object.keys(F)) if (!['definition', 'checklist', 'practice_steps', 'official_url', 'library_links', 'school_variations', 'guide_type', 'skill_type'].includes(k)) [].concat(F[k]).forEach(v => typeof v !== 'object' && has(e.id, h, v));
}
for (const c of DB.comparisons) { const f = path.join(J, 'hikaku', c.id, 'index.html'); if (!P[f]) { bad.push('ページなし: ' + c.id); continue; } const h = plain(P[f].h); [c.topic, c.summary, c.intro, c.common_note, ...c.schools.flatMap(s => [s.school, s.position, ...(s.sources || []).map(x => x.title)])].forEach(s => has(c.id, h, s)); }
const map = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8'), locs = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
if (new Set(locs).size !== locs.length) bad.push('サイト地図に重複があります');
console.log(`${files.length}ページ、リンク${links}本、文章${pieces}か所、サイト地図${locs.length}件を点検`);
console.log(bad.length ? '問題 ' + bad.length + '件\n' + bad.slice(0, 40).join('\n') : '問題なし'); process.exit(bad.length ? 1 : 0);
