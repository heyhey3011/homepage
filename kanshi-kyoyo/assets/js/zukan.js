/* ============================================================
   漢詩の教養 共通スクリプト（案2・本番対応版）
   - Rondo「漢詩の教養メルマガ（scenario: kanshi）」本番連携
   - 一覧の絞り込み・キーワード検索
   - 動画チャプター連動
   - インタラクティブ地図のタブ＆ピン詳細
   - 漢詩カード切替
   - 出典A〜Dフィルター
   ============================================================ */
(function () {
  // 1. Rondo 漢詩メルマガ登録フォーム送信
  document.querySelectorAll("[data-mail-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const emailInput = form.querySelector('input[name="email"]');
      const honeyInput = form.querySelector('input[name="rd_k3"]');
      const btn = form.querySelector('button[type="submit"]');
      const fb = form.querySelector(".mail-feedback");
      if (!fb || !emailInput) return;

      const endpoint = form.getAttribute("data-endpoint") || "";
      const scenario = form.getAttribute("data-scenario") || "kanshi";
      const source = form.getAttribute("data-source") || "web:kanshi-portal";
      const data = new FormData(form);
      const cfToken = data.get("cf-turnstile-response");

      if (!cfToken) {
        fb.textContent = "bot確認（チェック）を完了してから、もう一度ボタンを押してください。";
        fb.classList.add("show");
        return;
      }

      const origText = btn ? btn.textContent : "";
      if (btn) {
        btn.disabled = true;
        btn.textContent = "送信中…";
      }
      fb.classList.remove("show");

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: emailInput.value.trim(),
            rd_k3: honeyInput ? honeyInput.value : "",
            cfToken,
            source,
            scenario
          })
        });
        if (!res.ok) {
          const r = await res.json().catch(() => ({}));
          const messages = {
            invalid_email: "メールアドレスの形を確かめてください。",
            turnstile: "bot確認ができませんでした。もう一度お試しください。",
            scenario: "ただいま登録を受け付けていません。",
            service_not_configured: "ただいま登録を受け付けていません。"
          };
          fb.textContent =
            r.error === "rate_limited"
              ? r.reason === "daily"
                ? "今日の登録の受け付けが上限に達しました。明日の朝9時以降にもう一度お試しください。"
                : "短い時間に続けて送られたため受け付けを止めています。数分おいてお試しください。"
              : messages[r.error] || "登録できませんでした（" + res.status + "）。下の「専用登録ページ」からもお申し込みいただけます。";
          fb.classList.add("show");
          if (window.turnstile) window.turnstile.reset();
          return;
        }
        form.reset();
        fb.innerHTML =
          "<strong>確認メールをお送りしました！</strong><br>受信箱のメールにあるリンクを押すと登録が完了し、すぐに1通目が届きます。";
        fb.classList.add("show");
      } catch (err) {
        fb.textContent = "送信できませんでした。通信状態を確かめるか、下の「専用登録ページ」からお申し込みください。";
        fb.classList.add("show");
        if (window.turnstile) window.turnstile.reset();
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = origText;
        }
      }
    });
  });

  // 2. 一覧の絞り込み＆キーワード検索（3分漢詩・漢詩の図書館 共通）
  const filterBtns = document.querySelectorAll("[data-filter]");
  const searchInput = document.querySelector("[data-search-shorts]");
  const shortCards = document.querySelectorAll("[data-short-card]");
  const countLabel = document.getElementById("filter-count-num");
  let currentFilter = "all";

  function applyShortFilter() {
    const q = searchInput ? searchInput.value.trim().toLowerCase() : "";
    let shown = 0;
    shortCards.forEach((card) => {
      const cat = card.getAttribute("data-cat") || "";
      const kw = (card.getAttribute("data-kw") || "").toLowerCase();
      const matchCat = currentFilter === "all" || cat.includes(currentFilter);
      const matchQ = !q || kw.includes(q);
      const ok = matchCat && matchQ;
      card.style.display = ok ? "" : "none";
      if (ok) shown += 1;
    });
    if (countLabel) countLabel.textContent = String(shown);
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.getAttribute("data-filter");
      applyShortFilter();
    });
  });
  if (searchInput) {
    searchInput.addEventListener("input", applyShortFilter);
  }

  // 3. 動画チャプター連動
  const timeDisplay = document.getElementById("video-current-time");
  const titleDisplay = document.getElementById("video-current-chapter");
  const ytIframe = document.getElementById("yt-player-iframe");
  const chapterBtns = document.querySelectorAll("[data-jump-time]");

  function toSeconds(ts) {
    const parts = ts.split(":").map(Number);
    return parts.length === 2 ? parts[0] * 60 + parts[1] : 0;
  }

  chapterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const ts = btn.getAttribute("data-jump-time") || "0:00";
      const label = btn.getAttribute("data-jump-label") || btn.textContent.trim();
      const target = btn.getAttribute("data-jump-target");

      if (timeDisplay) timeDisplay.textContent = ts;
      if (titleDisplay) titleDisplay.textContent = label;
      chapterBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-jump-time") === ts));

      if (ytIframe) {
        const vid = ytIframe.getAttribute("data-youtube-id");
        if (vid) {
          ytIframe.src = "https://www.youtube.com/embed/" + vid + "?start=" + toSeconds(ts) + "&autoplay=1&rel=0";
        }
      }
      if (target) {
        const el = document.getElementById(target);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  // 4. インタラクティブ地図（タブ＆ピン）
  document.querySelectorAll("[data-map-widget]").forEach((widget) => {
    const tabs = widget.querySelectorAll("[data-map-tab]");
    const panels = widget.querySelectorAll("[data-map-panel]");
    const detailTitle = widget.querySelector("[data-map-detail-title]");
    const detailText = widget.querySelector("[data-map-detail-text]");

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.getAttribute("data-map-tab");
        tabs.forEach((t) => t.classList.toggle("active", t === tab));
        panels.forEach((p) => {
          p.style.display = p.getAttribute("data-map-panel") === key ? "" : "none";
        });
        const firstPin = widget.querySelector('[data-map-panel="' + key + '"] .map-pin-btn');
        if (firstPin) firstPin.click();
      });
    });

    widget.querySelectorAll(".map-pin-btn").forEach((pin) => {
      pin.addEventListener("click", () => {
        const panel = pin.closest("[data-map-panel]");
        if (panel) {
          panel.querySelectorAll(".map-pin-btn").forEach((p) => p.classList.remove("active"));
        }
        pin.classList.add("active");
        if (detailTitle) detailTitle.textContent = pin.getAttribute("data-title") || "";
        if (detailText) detailText.textContent = pin.getAttribute("data-desc") || "";
      });
    });
  });

  // 5. インタラクティブ漢詩カード
  document.querySelectorAll("[data-poem-card]").forEach((card) => {
    card.querySelectorAll("[data-poem-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cls = btn.getAttribute("data-poem-toggle");
        const isHide = cls.startsWith("hide-");
        if (isHide) {
          card.classList.toggle(cls);
          btn.classList.toggle("active", !card.classList.contains(cls));
        } else {
          card.classList.toggle(cls);
          btn.classList.toggle("active", card.classList.contains(cls));
        }
      });
    });
  });

  // 6. 出典区分A〜Dフィルター
  const credBtns = document.querySelectorAll("[data-cred-filter]");
  const credRows = document.querySelectorAll("[data-cred-row]");
  credBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.getAttribute("data-cred-filter");
      credBtns.forEach((b) => b.classList.toggle("active", b === btn));
      credRows.forEach((row) => {
        const g = row.getAttribute("data-cred-row") || "";
        row.style.display = val === "all" || g.includes(val) ? "" : "none";
      });
    });
  });
  // 7. 「↑ 上へ」ボタンの表示切替
  const backTop = document.getElementById("back-top-btn");
  if (backTop) {
    window.addEventListener("scroll", () => {
      backTop.classList.toggle("show", window.scrollY > 420);
    }, { passive: true });
    backTop.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
})();
