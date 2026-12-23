/* 条件と一覧の枠（パソコン用）
   左右への移動・切り離し・閉じる・大きさ変更と、条件の項目ごとの開け閉め。
   スマホ（768px以下）では項目の開け閉めだけが働き、枠の配置は今までどおり。
   並べ方はこのブラウザにだけ記憶する。app.js のあとに読み込む。 */
(function () {
  "use strict";

  const KEY = "kyoshitsuMapPanel_v1";
  const MIN_W = 300, MIN_MAP = 260, MIN_LIST = 150, MIN_FLOAT_H = 260;
  const DEFAULTS = {
    mode: "left",            // left / right / float
    closed: false,
    width: 400,
    filtersOpen: true,
    filtersH: 0,             // 0 = 中身に合わせる
    float: { x: 70, y: 12, w: 380, h: 0 },
    groups: { styleFilters: false, dayFilters: false, timeFilters: false, webFilters: false },
  };

  const main = document.querySelector(".app-main");
  const panel = document.getElementById("sidePanel");
  const filters = document.getElementById("filtersBar");
  const toggle = document.getElementById("filtersToggle");
  const openButton = document.getElementById("panelOpen");
  const sideButton = document.getElementById("panelSide");
  const floatButton = document.getElementById("panelFloat");
  const bar = document.getElementById("panelBar");
  const mapElement = document.getElementById("map");
  const desktop = window.matchMedia("(min-width: 769px)");
  const layout = load();

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function load() {
    const base = clone(DEFAULTS);
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* 記憶が使えなくても動く */ }
    if (!saved || typeof saved !== "object") return base;
    const num = (value, fallback) => (Number.isFinite(value) ? value : fallback);
    if (["left", "right", "float"].includes(saved.mode)) base.mode = saved.mode;
    base.closed = saved.closed === true;
    base.filtersOpen = saved.filtersOpen !== false;
    base.width = num(saved.width, base.width);
    base.filtersH = num(saved.filtersH, 0);
    const f = saved.float || {};
    Object.keys(base.float).forEach(k => { base.float[k] = num(f[k], base.float[k]); });
    Object.entries(saved.groups || {}).forEach(([k, v]) => { base.groups[k] = v === true; });
    return base;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(layout)); } catch (e) { /* 同上 */ }
  }

  const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

  /* 画面からはみ出さない大きさに直して反映する（記憶した値そのものは変えない） */
  function apply() {
    const isDesktop = desktop.matches;
    main.dataset.panel = !isDesktop ? "mobile" : layout.closed ? "closed" : layout.mode;
    main.classList.toggle("filters-collapsed", isDesktop && !layout.filtersOpen);
    toggle.setAttribute("aria-expanded",
      String(isDesktop ? layout.filtersOpen : filters.classList.contains("open")));
    openButton.hidden = !(isDesktop && layout.closed);

    const floating = layout.mode === "float";
    sideButton.textContent = floating ? "左にくっつける" : layout.mode === "left" ? "右へ移す" : "左へ移す";
    floatButton.hidden = floating;

    const W = main.clientWidth, H = main.clientHeight;
    main.style.setProperty("--panel-w", clamp(layout.width, MIN_W, W - MIN_MAP) + "px");
    const w = clamp(layout.float.w, MIN_W, W - 16);
    const h = clamp(layout.float.h || Math.min(H - 24, 620), MIN_FLOAT_H, H - 16);
    main.style.setProperty("--float-w", w + "px");
    main.style.setProperty("--float-h", h + "px");
    main.style.setProperty("--float-x", clamp(layout.float.x, 8, W - w - 8) + "px");
    main.style.setProperty("--float-y", clamp(layout.float.y, 8, H - h - 8) + "px");

    const custom = isDesktop && layout.filtersH > 0;
    panel.classList.toggle("has-filters-height", custom);
    if (custom) {
      const panelH = panel.clientHeight || H;
      panel.style.setProperty("--filters-h", clamp(layout.filtersH, 60, panelH - MIN_LIST - 80) + "px");
    }
  }

  function change(fn) { fn(); apply(); save(); }

  /* ---- ボタン ---- */
  sideButton.addEventListener("click", () => change(() => {
    layout.mode = layout.mode === "left" ? "right" : "left";
  }));
  floatButton.addEventListener("click", () => change(() => { layout.mode = "float"; }));
  document.getElementById("panelClose").addEventListener("click", () => {
    change(() => { layout.closed = true; });
    openButton.focus();
  });
  openButton.addEventListener("click", () => {
    change(() => { layout.closed = false; });
    document.getElementById("panelClose").focus();
  });

  toggle.addEventListener("click", () => {
    if (desktop.matches) {
      change(() => { layout.filtersOpen = !layout.filtersOpen; });
      return;
    }
    const open = filters.classList.toggle("open");
    toggle.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });

  /* ---- つまんで動かす（マウス・指・ペン共通） ---- */
  function draggable(handle, start, move) {
    handle.addEventListener("pointerdown", e => {
      if (e.button !== 0 || !desktop.matches || e.target.closest("button")) return;
      e.preventDefault();
      const origin = start();
      const x0 = e.clientX, y0 = e.clientY;
      handle.setPointerCapture(e.pointerId);
      document.body.classList.add("panel-dragging");
      const onMove = ev => { move(origin, ev.clientX - x0, ev.clientY - y0); apply(); };
      const onEnd = () => {
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onEnd);
        handle.removeEventListener("pointercancel", onEnd);
        document.body.classList.remove("panel-dragging");
        save();
      };
      handle.addEventListener("pointermove", onMove);
      handle.addEventListener("pointerup", onEnd);
      handle.addEventListener("pointercancel", onEnd);
    });
  }

  function arrows(handle, act) {
    handle.addEventListener("keydown", e => {
      const step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
      if (!step) return;
      e.preventDefault();
      change(() => act(step[0], step[1]));
    });
  }

  const floatBox = () => ({
    x: panel.offsetLeft, y: panel.offsetTop, w: panel.offsetWidth, h: panel.offsetHeight,
  });

  // 枠の幅
  const widthHandle = document.getElementById("panelWidth");
  const setWidth = (from, dx) => {
    layout.width = clamp(from + (layout.mode === "right" ? -dx : dx), MIN_W, main.clientWidth - MIN_MAP);
  };
  draggable(widthHandle, () => panel.offsetWidth, setWidth);
  arrows(widthHandle, dx => setWidth(panel.offsetWidth, dx));
  widthHandle.addEventListener("dblclick", () => change(() => { layout.width = DEFAULTS.width; }));

  // 条件と一覧の境目
  const splitHandle = document.getElementById("panelSplit");
  const setSplit = (from, dy) => {
    layout.filtersH = clamp(from + dy, 60, panel.clientHeight - MIN_LIST - 80);
  };
  draggable(splitHandle, () => filters.offsetHeight, (from, dx, dy) => setSplit(from, dy));
  arrows(splitHandle, (dx, dy) => setSplit(filters.offsetHeight, dy));
  splitHandle.addEventListener("dblclick", () => change(() => { layout.filtersH = 0; }));

  // 切り離した枠の移動と大きさ
  const setPosition = (from, dx, dy) => {
    layout.float.x = clamp(from.x + dx, 8, main.clientWidth - from.w - 8);
    layout.float.y = clamp(from.y + dy, 8, main.clientHeight - from.h - 8);
  };
  draggable(bar, floatBox, (from, dx, dy) => { if (layout.mode === "float") setPosition(from, dx, dy); });

  const sizeHandle = document.getElementById("panelSize");
  const setSize = (from, dx, dy) => {
    layout.float.x = from.x;
    layout.float.y = from.y;
    layout.float.w = clamp(from.w + dx, MIN_W, main.clientWidth - from.x - 8);
    layout.float.h = clamp(from.h + dy, MIN_FLOAT_H, main.clientHeight - from.y - 8);
  };
  draggable(sizeHandle, floatBox, setSize);
  arrows(sizeHandle, (dx, dy) => setSize(floatBox(), dx, dy));

  /* ---- 条件の項目ごとの開け閉め ---- */
  const heads = Array.from(document.querySelectorAll(".filter-head"));
  function applyGroup(head) {
    const open = layout.groups[head.getAttribute("aria-controls")] !== false;
    head.setAttribute("aria-expanded", String(open));
    head.closest(".filter-block").classList.toggle("is-closed", !open);
  }
  heads.forEach(head => {
    applyGroup(head);
    head.addEventListener("click", () => {
      const id = head.getAttribute("aria-controls");
      layout.groups[id] = layout.groups[id] === false;
      applyGroup(head);
      save();
    });
  });

  // 閉じていても、選んだ条件が見出しで分かるようにする（app.js の絞り込みのたびに呼ばれる）
  function showPicked() {
    heads.forEach(head => {
      const chips = document.querySelectorAll("#" + head.getAttribute("aria-controls") + " .chip.active");
      const names = Array.from(chips, chip => chip.firstChild.textContent.trim());
      head.querySelector(".filter-picked").textContent =
        names.length > 2 ? names[0] + " ほか" + (names.length - 1) : names.join("・");
    });
    document.getElementById("panelOpenCount").textContent =
      document.getElementById("resultLabel").textContent;
  }
  window.MapPanel = { showPicked: showPicked };

  /* ---- 地域を選んだら、地図もその地域へ寄せる（app.js が絞り込んだあとに動く） ---- */
  function showRegion() {
    const picked = state.selectedRegion || state.selectedPrefecture || state.selectedCity;
    const points = state.filtered.filter(hasCoordinates).map(r => [r.latitudeNumber, r.longitudeNumber]);
    if (picked && points.length) map.fitBounds(points, { padding: [30, 30], maxZoom: 14, animate: false });
    else map.fitBounds(JAPAN_BOUNDS, { padding: [10, 10], animate: false });
  }
  ["regionFilters", "prefectureFilters", "cityFilters"].forEach(id => {
    document.getElementById(id).addEventListener("click", e => {
      if (e.target.closest(".chip")) showRegion();
    });
  });

  /* ---- 地図の大きさを枠に合わせ直す ---- */
  if (window.ResizeObserver) {
    let queued = false;
    new ResizeObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (map && mapElement.clientWidth) map.invalidateSize({ animate: false });
      });
    }).observe(mapElement);
    new ResizeObserver(apply).observe(main);
  } else {
    window.addEventListener("resize", apply);
  }
  desktop.addEventListener("change", apply);

  apply();
  showPicked();
  // 地域つきのリンクや開き直しでも、選ばれている地域から始める
  // （app.js の準備と絞り込みが済んだあとに動く）
  document.addEventListener("DOMContentLoaded", () => {
    if (!state.selectedRegion || !state.records.length) return;
    map.invalidateSize({ animate: false });
    showRegion();
  });
})();
