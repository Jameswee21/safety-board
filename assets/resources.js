/* ============================================================
   안전보건 자료실 - 목록 화면
   ------------------------------------------------------------
   자료는 Supabase 의 board_resources 표에서 불러옵니다.
   등록·수정은 edit.html(비밀번호 편집 화면)에서 합니다.
   ※ 담당자가 이 파일을 수정할 필요는 없습니다.
   ============================================================ */
(function () {
  "use strict";

  var CFG   = window.DATA_CONFIG || {};
  var STORE = CFG.contentStore || {};
  var BASE  = String(STORE.url || "").replace(/\/+$/, "");
  var KEY   = STORE.anonKey || "";

  var $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function safeUrl(u) {
    var s = String(u == null ? "" : u).trim();
    if (!s || s === "#") return "";
    if (/^(https?:\/\/|mailto:|tel:)/i.test(s)) return s;  // 허용하는 주소
    if (/^[a-z][a-z0-9+.\-]*:/i.test(s)) return "";        // javascript: 등 나머지 스킴은 차단
    if (/^\/\//.test(s)) return "";                        // //다른사이트 형태 차단
    return s;                                              // 사이트 안쪽 경로
  }

  function fmtDate(s) {
    var d = s ? new Date(s) : null;
    if (!d || isNaN(d.getTime())) return "";
    function p(n) { return n < 10 ? "0" + n : String(n); }
    return d.getFullYear() + "." + p(d.getMonth() + 1) + "." + p(d.getDate());
  }

  function fmtSize(n) {
    n = Number(n);
    if (!n || n <= 0) return "";
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return Math.round(n / 1024) + " KB";
    return (n / 1024 / 1024).toFixed(1) + " MB";
  }

  /* 확장자에 따라 아이콘을 골라 줍니다. */
  function iconOf(item) {
    if (item.kind === "link") return "🔗";
    if (item.kind === "post") return "📄";
    var name = String(item.file_name || item.file_url || "").toLowerCase();
    if (/\.(hwp|hwpx)$/.test(name)) return "📗";
    if (/\.(xls|xlsx|csv)$/.test(name)) return "📊";
    if (/\.(doc|docx)$/.test(name)) return "📘";
    if (/\.(ppt|pptx)$/.test(name)) return "📙";
    if (/\.pdf$/.test(name)) return "📕";
    if (/\.(png|jpe?g|gif|webp)$/.test(name)) return "🖼️";
    if (/\.(zip|7z|rar)$/.test(name)) return "🗜️";
    return "📎";
  }

  function extOf(item) {
    var m = String(item.file_name || item.file_url || "").match(/\.([a-z0-9]{1,5})$/i);
    return m ? m[1].toUpperCase() : "";
  }

  /* ---------- 상태 ---------- */
  var all = [];
  var keyword = "";

  /* 주소 뒤에 ?cat=위험성평가+서식 처럼 붙이면 그 분류만 펼친 채로 열립니다.
     (게시판 '바로가기'의 위험성평가 서식 버튼이 이 방식을 씁니다) */
  var curCat = "전체";
  var m = location.search.match(/[?&]cat=([^&]*)/);
  if (m) {
    try { curCat = decodeURIComponent(m[1].replace(/\+/g, " ")); }
    catch (e) { curCat = "전체"; }
  }

  function visible() {
    var kw = keyword.trim().toLowerCase();
    return all.filter(function (it) {
      if (curCat !== "전체" && it.category !== curCat) return false;
      if (!kw) return true;
      return [it.title, it.description, it.body, it.category, it.file_name]
        .some(function (v) { return String(v || "").toLowerCase().indexOf(kw) >= 0; });
    });
  }

  function drawCats() {
    var counts = {};
    all.forEach(function (it) { counts[it.category] = (counts[it.category] || 0) + 1; });
    var cats = Object.keys(counts).sort();
    cats.unshift("전체");
    counts["전체"] = all.length;

    $("resCats").innerHTML = cats.map(function (c) {
      return '<button type="button" class="res-cat' + (c === curCat ? " on" : "") +
        '" data-cat="' + esc(c) + '">' + esc(c) + " <span>" + counts[c] + "</span></button>";
    }).join("");
  }

  function drawList() {
    var list = visible();
    $("resCount").textContent = list.length + "건";

    if (!list.length) {
      $("resList").innerHTML = '<p class="res-empty">' +
        (all.length ? "조건에 맞는 자료가 없습니다." :
          "아직 등록된 자료가 없습니다. 편집 화면에서 자료를 등록해 주세요.") + "</p>";
      return;
    }

    $("resList").innerHTML = list.map(function (it) {
      var href = safeUrl(it.kind === "link" ? it.link_url : it.file_url);
      var meta = [it.category, extOf(it), fmtSize(it.file_size), fmtDate(it.updated_at)]
        .filter(Boolean).map(esc).join(" · ");

      var action = "";
      if (href && it.kind === "link") {
        action = '<a class="res-btn" href="' + esc(href) + '" target="_blank" rel="noopener">열기 →</a>';
      } else if (href) {
        action = '<a class="res-btn" href="' + esc(href) + '" download="' +
                 esc(it.file_name || "") + '" target="_blank" rel="noopener">내려받기 ↓</a>';
      }

      return '<article class="res-item">' +
        '<div class="res-ic">' + iconOf(it) + "</div>" +
        '<div class="res-main">' +
          '<h3 class="res-title">' + esc(it.title) + "</h3>" +
          (it.description ? '<p class="res-desc">' + esc(it.description) + "</p>" : "") +
          (it.body ? '<p class="res-body">' + esc(it.body) + "</p>" : "") +
          '<p class="res-meta">' + meta + "</p>" +
        "</div>" +
        (action ? '<div class="res-act">' + action + "</div>" : "") +
        "</article>";
    }).join("");
  }

  function draw() { drawCats(); drawList(); }

  /* ---------- 불러오기 ---------- */
  function load() {
    if (!STORE.enabled || !BASE || !KEY) {
      $("resList").innerHTML = '<p class="res-empty">자료실이 아직 설정되지 않았습니다. ' +
        "data/config.js 의 contentStore 를 확인해 주세요.</p>";
      return;
    }
    fetch(BASE + "/rest/v1/board_resources?select=*&order=sort_order.asc,updated_at.desc", {
      headers: { apikey: KEY, Authorization: "Bearer " + KEY }
    })
      .then(function (res) {
        if (res.status === 404) throw new Error("NOT_INSTALLED");
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (rows) {
        all = (rows || []).map(function (r) {
          r.category = r.category || "기타";
          return r;
        });
        /* 주소로 지정한 분류에 자료가 하나도 없으면 전체를 보여 줍니다. */
        if (curCat !== "전체" && !all.some(function (r) { return r.category === curCat; })) {
          curCat = "전체";
        }
        draw();
      })
      .catch(function (err) {
        console.error(err);
        $("resList").innerHTML = '<p class="res-empty">' +
          (err.message === "NOT_INSTALLED"
            ? "자료실 기능이 아직 설치되지 않았습니다. Supabase에서 supabase-resources-setup.sql 을 한 번 실행해 주세요."
            : "자료를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.") + "</p>";
        $("resCount").textContent = "";
      });
  }

  /* ---------- 이벤트 ---------- */
  $("resCats").addEventListener("click", function (e) {
    var b = e.target.closest(".res-cat");
    if (!b) return;
    curCat = b.getAttribute("data-cat");
    draw();
  });

  var timer = null;
  $("resSearch").addEventListener("input", function (e) {
    keyword = e.target.value;
    clearTimeout(timer);
    timer = setTimeout(drawList, 150);
  });

  $("orgName").textContent = (CFG.orgName || "") + " 안전보건 자료실";
  document.title = (CFG.orgName ? CFG.orgName + " " : "") + "안전보건 자료실";

  load();
})();
