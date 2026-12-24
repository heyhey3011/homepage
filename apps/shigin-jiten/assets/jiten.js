// 詩吟大辞典の動き（検索・しおり・文字の大きさなど）。これが動かなくても、本文と一覧は読めます。
(function () {
  "use strict";
  var B = document.body, ROOT = B.getAttribute("data-root"), $ = function (s, p) { return (p || document).querySelector(s); }, $$ = function (s, p) { return [].slice.call((p || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var get = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var set = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  function toast(t) { var d = document.createElement("div"); d.className = "toast"; d.setAttribute("role", "status"); d.textContent = t; B.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }

  // ---- 文字の大きさ ----
  var names = { 1: "標準", 2: "大", 3: "特大" }, sb = $("#size-btn");
  function showSize() { $("#size-now").textContent = names[document.documentElement.getAttribute("data-size") || 1]; }
  sb.addEventListener("click", function () {
    var n = (+(document.documentElement.getAttribute("data-size") || 1)) % 3 + 1;
    document.documentElement.setAttribute("data-size", n);
    try { localStorage.setItem("jiten-size", n); } catch (e) {}
    showSize();
  });
  showSize();

  // ---- 検索の材料 ----
  function norm(s) { return String(s || "").normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); }).replace(/[\s　・、。「」『』()?!]/g, ""); }
  var IX = null, BD = null, pI, pB;
  function loadIndex() {
    return pI || (pI = fetch(ROOT + "assets/index.json?v=" + B.getAttribute("data-idx")).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      d.items = d.items.map(function (a) { return { u: a[0], c: a[1], t: a[2], y: a[3], a: a[4], g: a[5], s: a[6], nt: norm(a[2]), ny: norm(a[3]), na: a[4].split("、").map(norm).filter(Boolean), ng: norm(a[5]), ns: norm(a[6]) }; });
      d.cat = {}; d.cats.forEach(function (c) { d.cat[c[0]] = c[1]; });
      d.by = {}; d.items.forEach(function (x) { d.by[x.u] = x; });
      return (IX = d);
    }).catch(function (e) { pI = null; throw e; }));
  }
  function loadBody() {
    return pB || (pB = fetch(ROOT + "assets/body.json?v=" + B.getAttribute("data-body")).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { BD = {}; for (var k in d) BD[k] = { raw: d[k], n: norm(d[k]) }; return BD; }).catch(function () { pB = null; }));
  }
  // 同じ意味の言葉に置きかえた候補も作る
  function variants(w) {
    var out = [w];
    IX.syn.forEach(function (g) { var hit = g.filter(function (x) { return w.indexOf(x) !== -1; }).sort(function (a, b) { return b.length - a.length; })[0]; if (hit) g.forEach(function (x) { if (x !== hit) out.push(w.replace(hit, x)); }); });
    return out;
  }
  function score1(x, w) {
    if (x.nt === w || x.ny === w) return 100;
    if (x.na.indexOf(w) !== -1) return 90;
    if (x.nt.indexOf(w) === 0 || x.ny.indexOf(w) === 0) return 75;
    if (x.nt.indexOf(w) !== -1) return 60;
    if (w.length > 1 && x.ny.indexOf(w) !== -1) return 50;
    if (x.na.some(function (a) { return a.indexOf(w) === 0; })) return 48;
    if (w.length < 2 && !/[一-龠]/.test(w)) return 0;
    if (x.ng.indexOf(w) !== -1) return 34;
    if (x.na.some(function (a) { return a.indexOf(w) !== -1; })) return 30;
    if (x.ns.indexOf(w) !== -1) return 28;
    if (BD && BD[x.u] && BD[x.u].n.indexOf(w) !== -1) return 8 + Math.min(6, BD[x.u].n.split(w).length - 1);
    return 0;
  }
  function find(q) {
    var ws = q.split(/[\s　]+/).map(norm).filter(Boolean); if (!ws.length) return [];
    var vs = ws.map(variants);
    return IX.items.map(function (x, i) {
      var tot = 0;
      for (var k = 0; k < vs.length; k++) { var best = 0; vs[k].forEach(function (w, n) { best = Math.max(best, score1(x, w) * (n ? .7 : 1)); }); if (!best) return null; tot += best; }
      return { x: x, s: tot, i: i, top: tot >= 19 * vs.length };
    }).filter(Boolean).sort(function (a, b) { return b.s - a.s || a.i - b.i; });
  }
  // 見つからないとき：言葉を短く区切って近いものを探す
  function near(q) {
    var parts = norm(q).split(/(?:みたいに|みたいな|できる|出来る|したい|できない|出来ない|ならない|でない|出ない|しない|ない|する|なる|って|から|まで|[がのをはにでともへや])/).filter(function (p) { return p.length > 1; });
    var both = parts.length > 1 ? find(parts.join(" ")) : []; if (both.length) return both.slice(0, 6);
    var seen = {}, out = [];
    parts.forEach(function (p) { find(p).slice(0, 5).forEach(function (h) { if (!seen[h.x.u]) { seen[h.x.u] = 1; out.push(h); } }); });
    if (!out.length) {
      var n = norm(q), bi = function (s) { var r = []; for (var i = 0; i < s.length - 1; i++) r.push(s.substr(i, 2)); return r; }, b = bi(n);
      out = IX.items.map(function (x) { var m = Math.max.apply(0, [x.nt, x.ny].concat(x.na).map(function (t) { var c = bi(t), h = c.filter(function (z) { return b.indexOf(z) !== -1; }).length; return 2 * h / (c.length + b.length || 1); })); return { x: x, s: m }; }).filter(function (h) { return h.s > .34; }).sort(function (a, b) { return b.s - a.s; });
    }
    return out.slice(0, 6);
  }
  function hl(text, q) {
    var ws = q.split(/[\s　]+/).filter(Boolean), html = esc(text);
    ws.forEach(function (w) { var e = esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[ぁ-んァ-ヶ]/g, function (c) { var n = c.charCodeAt(0), h = n >= 0x30a1 ? n - 0x60 : n; return "[" + String.fromCharCode(h) + String.fromCharCode(h + 0x60) + "]"; }); html = html.replace(new RegExp("(" + e + ")(?![^<]*>)", "gi"), "<mark>$1</mark>"); });
    return html;
  }
  function snippet(x, q) {
    var w = norm(q.split(/[\s　]+/)[0]), low = x.nt + x.ny + x.na.join() + x.ns;
    if (low.indexOf(w) !== -1 || !BD || !BD[x.u]) return hl(x.s, q);
    var raw = BD[x.u].raw, i = raw.toLowerCase().indexOf(q.split(/[\s　]+/)[0].toLowerCase());
    if (i < 0) return hl(x.s, q);
    var a = Math.max(0, i - 24); return (a ? "…" : "") + hl(raw.slice(a, i + 56), q) + "…";
  }

  // ---- 入力中の候補 ----
  var q = $("#q"), sug = $("#sug");
  if (q) {
    var cur = -1, timer;
    var close = function () { sug.hidden = true; sug.innerHTML = ""; cur = -1; q.setAttribute("aria-expanded", "false"); q.removeAttribute("aria-activedescendant"); };
    var open = function () {
      var v = q.value.trim(); if (!v || !IX) return close();
      var n = norm(v), hits = find(v).slice(0, 6);
      var mi = IX.michi.filter(function (m) { return n.length > 1 && variants(n).some(function (w) { return norm(m[1]).indexOf(w) !== -1; }); }).slice(0, 1);
      if (mi.length) hits = hits.slice(0, 5);
      var html = mi.map(function (m) { return '<a href="' + ROOT + "michi/" + m[0] + '/"><b>' + esc(m[1]) + "</b><small>困りごとのまとめ</small></a>"; }).join("") +
        hits.map(function (h) { return '<a href="' + ROOT + h.x.u + '/"><b>' + hl(h.x.t, v) + "</b><small>" + esc(h.x.y) + (IX.items.filter(function (z) { return z.t === h.x.t; }).length > 1 ? "・" + esc(IX.cat[h.x.c]) : "") + "</small></a>"; }).join("");
      html += '<a class="all" href="' + ROOT + "sagasu/?q=" + encodeURIComponent(v) + '">「' + esc(v) + "」の結果をすべて見る</a>";
      sug.innerHTML = html; cur = -1;
      $$("a", sug).forEach(function (a, i) { a.id = "sg" + i; a.setAttribute("role", "option"); a.tabIndex = -1; a.setAttribute("aria-selected", "false"); });
      sug.hidden = false; q.setAttribute("aria-expanded", "true");
    };
    var live = B.classList.contains("p-search");
    q.addEventListener("focus", function () { loadIndex().then(function () { if (q.value && !live) open(); }).catch(function () {}); loadBody(); });
    q.addEventListener("input", function (e) {
      if (e.isComposing && !q.value) return;
      clearTimeout(timer);
      timer = setTimeout(function () { loadIndex().then(live ? render : open).catch(function () {}); }, 90);
    });
    q.addEventListener("keydown", function (e) {
      if (e.isComposing || sug.hidden) return;
      var L = $$("a", sug);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault(); if (L[cur]) L[cur].setAttribute("aria-selected", "false");
        cur = (cur + (e.key === "ArrowDown" ? 1 : -1) + L.length + (cur < 0 && e.key === "ArrowUp" ? 1 : 0)) % L.length;
        L[cur].setAttribute("aria-selected", "true"); q.setAttribute("aria-activedescendant", L[cur].id);
      } else if (e.key === "Enter" && L[cur]) { e.preventDefault(); location.href = L[cur].href; }
      else if (e.key === "Escape") close();
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".find-form")) close(); });
    q.form.addEventListener("submit", function (e) { if (!q.value.trim()) { e.preventDefault(); q.focus(); } else if (live) { e.preventDefault(); q.blur(); loadIndex().then(render); } });

    // ---- 検索結果のページ ----
    var kind = "", res = $("#res");
    var rowOf = function (h, v) { return '<li><a href="' + ROOT + h.x.u + '/"><span class="row-t">' + hl(h.x.t, v) + '</span><span class="row-y">' + esc(h.x.y) + '</span><span class="row-c">' + esc(IX.cat[h.x.c]) + '</span><span class="row-s">' + snippet(h.x, v) + "</span></a></li>"; };
    var list = function (L, v) { return L.length ? '<ul class="rows">' + L.map(function (h) { return rowOf(h, v); }).join("") + "</ul>" : ""; };
    var render = function () {
      var v = q.value.trim();
      history.replaceState(null, "", v ? "?q=" + encodeURIComponent(v) + (kind ? "&c=" + kind : "") : location.pathname);
      document.title = (v ? "「" + v + "」の検索結果" : "検索") + " | 詩吟大辞典";
      if (!v) { res.innerHTML = '<p class="sum">上の欄に、調べたい言葉を入れてください。ひらがなでも探せます。</p>'; return; }
      var hits = find(v), n = {}; hits.forEach(function (h) { n[h.x.c] = (n[h.x.c] || 0) + 1; });
      if (kind && !n[kind]) kind = "";
      if (!hits.length) {
        var nr = near(v);
        res.innerHTML = '<div class="none"><p><b>「' + esc(v) + "」にぴったりの項目はありませんでした。</b></p><p>" + (nr.length ? "近いものを下に並べました。" : "別の言い方や、短い言葉でも試してみてください。") + "</p></div>" +
          (nr.length ? '<ul class="rows" style="margin-top:1rem">' + nr.map(function (h) { return rowOf(h, ""); }).join("") + "</ul>" : "") +
          '<section class="grp"><h2>困りごとから探す</h2><ul class="trouble">' + IX.michi.map(function (m) { return '<li><a href="' + ROOT + "michi/" + m[0] + '/">' + esc(m[1]) + "</a></li>"; }).join("") + "</ul></section>";
        return;
      }
      var show = kind ? hits.filter(function (h) { return h.x.c === kind; }) : hits, ks = IX.cats.filter(function (c) { return n[c[0]]; });
      res.innerHTML = '<p class="res-n">' + hits.length + "件見つかりました</p>" +
        (ks.length > 1 ? '<div class="nr"><button type="button" data-k=""' + (kind ? "" : ' class="on"') + ">すべて</button>" + ks.map(function (c) { return '<button type="button" data-k="' + c[0] + '"' + (kind === c[0] ? ' class="on"' : "") + ">" + esc(c[1]) + "<small>" + n[c[0]] + "</small></button>"; }).join("") + "</div>" : "") +
        list(show.filter(function (h) { return h.top; }), v) + (function (L) { return L.length ? '<section class="grp"><h2>説明の中に出てくる項目</h2>' + list(L, v) + "</section>" : ""; })(show.filter(function (h) { return !h.top; }));
    };
    if (live) {
      var P = new URLSearchParams(location.search); q.value = P.get("q") || ""; kind = P.get("c") || "";
      res.addEventListener("click", function (e) { var b = e.target.closest("[data-k]"); if (b) { kind = b.getAttribute("data-k"); render(); } });
      if (q.value) loadIndex().then(function () { render(); return loadBody(); }).then(render).catch(function () { res.innerHTML = '<div class="none"><p>検索の準備ができませんでした。電波のよい所で開き直すか、<a href="' + ROOT + 'gojuon/">五十音の索引</a>をお使いください。</p></div>'; });
      else q.focus();
    }
  }

  // ---- 一覧のしぼりこみ ----
  var nar = $("#narrow");
  if (nar) {
    nar.hidden = false;
    var lists = $("#lists"), orig = lists.innerHTML, st = { d: "", t: "", s: "" }, U = new URLSearchParams(location.search);
    ["d", "t", "s"].forEach(function (k) { st[k] = U.get(k) || ""; });
    var apply = function () {
      lists.innerHTML = orig;
      if (st.s === "y") { var L = $$(".row", lists).sort(function (a, b) { var x = a.getAttribute("data-y"), y = b.getAttribute("data-y"); return x < y ? -1 : x > y ? 1 : 0; }); lists.innerHTML = '<section class="grp"><ul class="rows"></ul></section>'; var ul = $("ul", lists); L.forEach(function (x) { ul.appendChild(x); }); }
      var n = 0;
      $$(".row", lists).forEach(function (r) { var ok = (!st.d || r.getAttribute("data-d") === st.d) && (!st.t || r.getAttribute("data-t").split("|").indexOf(st.t) !== -1); r.hidden = !ok; if (ok) n++; });
      $$(".grp", lists).forEach(function (g) { g.hidden = !$$(".row", g).some(function (r) { return !r.hidden; }); });
      $("#n").textContent = n;
      $$("button", nar).forEach(function (b) { var k = b.hasAttribute("data-d") ? "d" : b.hasAttribute("data-t") ? "t" : "s", on = st[k] === b.getAttribute("data-" + k); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      var jn = $(".jumpnav"); if (jn) jn.hidden = st.s === "y" || !!st.d || !!st.t;
      var p = new URLSearchParams(); for (var k in st) if (st[k]) p.set(k, st[k]);
      history.replaceState(null, "", (p.toString() ? "?" + p : location.pathname) + location.hash);
    };
    nar.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; ["d", "t", "s"].forEach(function (k) { if (b.hasAttribute("data-" + k)) { var v = b.getAttribute("data-" + k); st[k] = st[k] === v ? "" : v; } }); apply(); });
    apply();
  }

  // ---- 項目ページ ----
  var td0 = $(".toc details"); if (td0 && window.matchMedia("(min-width:62rem)").matches) td0.open = true;
  var en = $(".entry");
  if (en) {
    var id = en.getAttribute("data-entry"), rec = get("jiten-recent", []).filter(function (x) { return x !== id; });
    rec.unshift(id); set("jiten-recent", rec.slice(0, 20));
    var mk = $("#mark"), paint = function () { var on = get("jiten-mark", []).indexOf(id) !== -1; mk.setAttribute("aria-pressed", on); mk.textContent = on ? "しおり済み" : "しおり"; };
    mk.addEventListener("click", function () { var m = get("jiten-mark", []), i = m.indexOf(id); if (i === -1) m.unshift(id); else m.splice(i, 1); if (!set("jiten-mark", m)) toast("この端末では、しおりを残せない設定になっています"); paint(); });
    paint();
    $("#share").addEventListener("click", function () {
      var u = $('link[rel="canonical"]').href, t = $("h1").textContent + "｜詩吟大辞典";
      if (navigator.share) { navigator.share({ title: t, url: u }).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(t + "\n" + u).then(function () { toast("題名とリンクを写しました。貼りつけて送れます"); }, function () { prompt("このリンクを写してください", u); });
      else prompt("このリンクを写してください", u);
    });
    $("#print").addEventListener("click", function () { window.print(); });
    var ck = $("[data-check]");
    if (ck) {
      var key = "jiten-check-" + ck.getAttribute("data-check"), on = get(key, []), bx = $$("input", ck);
      bx.forEach(function (b) { b.checked = on.indexOf(b.value) !== -1; });
      ck.addEventListener("change", function () { set(key, bx.filter(function (b) { return b.checked; }).map(function (b) { return b.value; })); });
      $("[data-clear]", ck).addEventListener("click", function () { bx.forEach(function (b) { b.checked = false; }); set(key, []); });
    }
  }

  // ---- しおり・最近見た項目・今日の一つ ----
  function rows(ids) { return ids.map(function (u) { return IX.by[u]; }).filter(Boolean).map(function (x) { return '<li><a href="' + ROOT + x.u + '/"><span class="row-t">' + esc(x.t) + '</span><span class="row-y">' + esc(x.y) + '</span><span class="row-s">' + esc(x.s) + "</span></a></li>"; }).join(""); }
  var sh = $("#shiori");
  if (sh) loadIndex().then(function () {
    var m = rows(get("jiten-mark", [])), r = rows(get("jiten-recent", []));
    sh.innerHTML = '<section class="grp"><h2>しおりをはさんだ項目</h2>' + (m ? '<ul class="rows">' + m + "</ul>" : "<p>まだありません。項目のページで「しおり」を押すと、ここに並びます。</p>") + "</section>" + (r ? '<section class="grp"><h2>最近見た項目</h2><ul class="rows">' + r + "</ul></section>" : "");
  }).catch(function () { sh.innerHTML = "<p>読み込めませんでした。もう一度開いてみてください。</p>"; });
  var td = $("#today");
  if (td) loadIndex().then(function () {
    var ids = td.getAttribute("data-ids").split(" "), d = new Date(), n = Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5);
    $("ul", td).innerHTML = rows(["k/" + ids[(n * 37) % ids.length]]); td.hidden = false;
    var r = get("jiten-recent", []).map(function (u) { return IX.by[u]; }).filter(Boolean).slice(0, 4), box = $("#recent");
    if (r.length) { $("ul", box).innerHTML = r.map(function (x) { return '<li><a href="' + ROOT + x.u + '/">' + esc(x.t) + "</a></li>"; }).join(""); box.hidden = false; }
  }).catch(function () {});
})();
