/* ============================================================
   안전보건현황판 - 화면 동작 스크립트
   ------------------------------------------------------------
   ※ 내용을 바꾸실 때 이 파일은 건드리지 않으셔도 됩니다.
     data/ 폴더의 파일만 수정하면 화면이 바뀝니다.
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 공통 도우미 ---------- */
  var WEEK = ["일", "월", "화", "수", "목", "금", "토"];

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* 링크 주소는 http/https 와 사이트 안쪽 경로만 허용합니다.
     (편집 화면으로 누구나 내용을 넣을 수 있으므로 javascript: 같은 주소를 막습니다) */
  function safeUrl(u) {
    var s = String(u == null ? "" : u).trim();
    if (!s || s === "#") return "";
    if (/^(https?:\/\/|mailto:|tel:)/i.test(s)) return s;  // 허용하는 주소
    if (/^[a-z][a-z0-9+.\-]*:/i.test(s)) return "";         // javascript: 등 나머지 스킴은 차단
    if (/^\/\//.test(s)) return "";                        // //다른사이트 형태 차단
    return s;                                               // 사이트 안쪽 경로 (물음표 뒤 조건 포함)
  }

  function toDate(s) {
    if (!s) return null;
    var p = String(s).split("-");
    if (p.length < 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  }

  function midnight(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

  function diffDays(a, b) {
    return Math.round((midnight(b) - midnight(a)) / 86400000);
  }

  function pad(n, len) {
    var s = String(n);
    while (s.length < len) s = "0" + s;
    return s;
  }

  function fmtDate(s) {
    var d = toDate(s);
    if (!d) return esc(s);
    return d.getFullYear() + "." + pad(d.getMonth() + 1, 2) + "." + pad(d.getDate(), 2);
  }

  /* ---------- 1. 기본 설정 · 무사고 카운터 ---------- */
  function renderConfig() {
    var c = window.DATA_CONFIG || {};
    var now = new Date();

    document.title = (c.orgName ? c.orgName + " " : "") + (c.boardTitle || "안전보건현황판");
    if (c.slogan) $("slogan").textContent = c.slogan;
    $("orgName").textContent = (c.orgName || "") + " " + (c.boardTitle || "안전보건현황판");
    $("orgNameBoard").textContent = c.orgName || "우리 사업장";
    $("today").textContent =
      now.getFullYear() + "년 " + (now.getMonth() + 1) + "월 " + now.getDate() + "일 (" + WEEK[now.getDay()] + ")";

    var na = c.noAccident || {};
    var start = toDate(na.startDate);
    if (start) {
      $("startY").textContent = start.getFullYear();
      $("startM").textContent = pad(start.getMonth() + 1, 2);
      $("startD").textContent = pad(start.getDate(), 2);
      var days = Math.max(diffDays(start, now) + 1, 0);   // 시작일을 1일째로 셈
      $("days").textContent = pad(days, 4);
    }
    $("noAccidentNote").textContent = na.note ? "· " + na.note : "";

    $("footUpdated").textContent =
      "최종 갱신 " + fmtDate(c.updatedAt) + (c.updatedBy ? " · " + c.updatedBy : "");

    if (c.autoReloadMinutes > 0) {
      setTimeout(function () { location.reload(); }, c.autoReloadMinutes * 60000);
    }
  }

  /* ---------- 2. 경보단계 게이지 ---------- */
  function polar(cx, cy, r, deg) {
    var a = deg * Math.PI / 180;
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  }

  function arcPath(cx, cy, rOut, rIn, from, to) {
    var p1 = polar(cx, cy, rOut, from), p2 = polar(cx, cy, rOut, to);
    var p3 = polar(cx, cy, rIn, to), p4 = polar(cx, cy, rIn, from);
    /* SVG 는 y축이 아래로 향하므로 반시계 방향은 sweep-flag 0 */
    return "M" + p1[0] + "," + p1[1] +
           "A" + rOut + "," + rOut + " 0 0 0 " + p2[0] + "," + p2[1] +
           "L" + p3[0] + "," + p3[1] +
           "A" + rIn + "," + rIn + " 0 0 1 " + p4[0] + "," + p4[1] + "Z";
  }

  function renderAlert() {
    var c = window.DATA_CONFIG || {};
    var a = c.alert || {};
    var levels = a.levels || [];
    if (!levels.length) return;

    var count = Number(a.currentCount) || 0;
    var idx = 0;
    levels.forEach(function (lv, i) {
      if (count >= lv.min && count <= lv.max) idx = i;
    });
    var cur = levels[idx];

    $("alertYear").textContent = a.year || new Date().getFullYear();

    /* 게이지 그리기 */
    var cx = 160, cy = 165, rOut = 130, rIn = 82;
    var span = 180 / levels.length;
    var arcs = "", labels = "";
    levels.forEach(function (lv, i) {
      var from = 180 - (i + 1) * span, to = 180 - i * span;
      arcs += '<path d="' + arcPath(cx, cy, rOut, rIn, from, to) + '" fill="' + lv.color +
              '" stroke="#fff" stroke-width="2"' + (i === idx ? '' : ' opacity=".45"') + '/>';
      var mid = 180 - i * span - span / 2;
      var pt = polar(cx, cy, (rOut + rIn) / 2, mid);
      labels += '<text x="' + pt[0].toFixed(1) + '" y="' + pt[1].toFixed(1) + '" text-anchor="middle" ' +
                'dominant-baseline="middle" font-size="17" font-weight="800" fill="#ffffff" ' +
                'stroke="rgba(0,0,0,.35)" stroke-width="3" paint-order="stroke">' + esc(lv.name) + "</text>";
    });
    $("gaugeArcs").innerHTML = arcs;
    $("gaugeLabels").innerHTML = labels;

    var midDeg = 180 - idx * span - span / 2;
    $("gaugeNeedle").setAttribute("transform",
      "rotate(" + (90 - midDeg).toFixed(1) + " " + cx + " " + cy + ")");

    $("alertNow").textContent = cur.name;
    $("alertNow").style.color = cur.color;
    $("alertCount").textContent = "올해 안전사고 " + count + "건";

    /* 하단 기준표 */
    $("alertHead").innerHTML = levels.map(function (lv) {
      return '<th style="background:' + lv.color + '">' + esc(lv.name) + "</th>";
    }).join("");
    $("alertBody").innerHTML = levels.map(function (lv, i) {
      return '<td class="' + (i === idx ? "on" : "") + '">' + esc(lv.desc) + "</td>";
    }).join("");

    $("alertNote").textContent = (c.noAccident && c.noAccident.note) ? "· " + c.noAccident.note : "";
  }

  /* ---------- 3. 재해사례 ---------- */
  function renderCases() {
    var list = window.DATA_ACCIDENTS || [];
    var sorted = list.slice().sort(function (x, y) {
      return String(y.date).localeCompare(String(x.date));
    });
    $("caseList").innerHTML = sorted.map(function (c) {
      var src = safeUrl(c.photo);
      var photo = src
        ? '<img class="case-photo" src="' + esc(src) + '" alt="' + esc(c.type) + ' 사례 사진" loading="lazy">'
        : "";
      return '<div class="case">' +
        '<div class="case-head">' +
          '<span class="case-kind k-' + esc(c.kind || "재해") + '">' + esc(c.kind || "재해") + "</span>" +
          '<span class="case-type">' + esc(c.type) + "</span>" +
          '<span class="case-date">' + fmtDate(c.date) + "</span>" +
        "</div>" +
        photo +
        '<p class="case-place">📍 ' + esc(c.place) + "</p>" +
        "<p>" + esc(c.summary) + "</p>" +
        (c.cause ? '<p><span class="lbl">원인</span> ' + esc(c.cause) + "</p>" : "") +
        (c.action ? '<p><span class="lbl">재발방지</span> ' + esc(c.action) + "</p>" : "") +
        "</div>";
    }).join("");
  }

  /* ---------- 4. 공지 ---------- */
  function renderNotices() {
    var list = (window.DATA_NOTICES || []).slice().sort(function (x, y) {
      if (!!x.pin !== !!y.pin) return x.pin ? -1 : 1;
      return String(y.date).localeCompare(String(x.date));
    });
    $("noticeList").innerHTML = list.map(function (n) {
      return '<li class="notice">' +
        '<div class="notice-head">' +
          '<span class="tag tag-' + esc(n.tag || "공지") + '">' + esc(n.tag || "공지") + "</span>" +
          (n.pin ? '<span class="pin">📌 고정</span>' : "") +
          '<span class="notice-date">' + fmtDate(n.date) + "</span>" +
        "</div>" +
        '<p class="notice-title">' + esc(n.title) + "</p>" +
        '<p class="notice-body">' + esc(n.body) + "</p>" +
        (safeUrl(n.link) ? '<a href="' + esc(safeUrl(n.link)) + '" target="_blank" rel="noopener">관련 자료 열기 →</a>' : "") +
        "</li>";
    }).join("");
  }

  /* ---------- 5. 교육일정 ---------- */
  function renderEducation() {
    var now = new Date();
    var list = (window.DATA_EDUCATION || []).slice().sort(function (x, y) {
      return String(x.date).localeCompare(String(y.date));
    });
    var upcoming = list.filter(function (e) { return toDate(e.date) && diffDays(now, toDate(e.date)) >= 0; });
    var past = list.filter(function (e) { return !toDate(e.date) || diffDays(now, toDate(e.date)) < 0; }).reverse();

    $("eduList").innerHTML = upcoming.concat(past).map(function (e) {
      var d = toDate(e.date);
      var gap = d ? diffDays(now, d) : null;
      var isPast = gap !== null && gap < 0;
      var dday = gap === 0 ? '<span class="dday">오늘</span>'
               : (gap > 0 && gap <= 14 ? '<span class="dday">D-' + gap + "</span>" : "");
      return '<li class="edu' + (isPast ? " past" : "") + '">' +
        '<div class="edu-date"><b>' + (d ? d.getDate() : "-") + "</b><small>" +
          (d ? (d.getMonth() + 1) + "월" : "") + "</small></div>" +
        "<div><div class=\"edu-title\">" + esc(e.title) + dday + "</div>" +
        '<div class="edu-meta">' +
          [e.target, e.place, e.hours].filter(Boolean).map(esc).join(" · ") +
        "</div></div></li>";
    }).join("");
  }

  /* ---------- 6. 순회점검 조치현황 ----------
     '시설 보수 신고' 시스템(facility-safety-report)의 신고 내역을 그대로 불러옵니다.
     불러오기에 실패하면 data/inspections.js 의 예비 자료를 대신 보여 줍니다. */

  /* 신고 시스템과 동일한 상태 판정 : 완료 → 담당자 지정됨 → 미지정 */
  function statusOf(r) {
    if (r.status === "조치완료") return "조치완료";
    return (r.assignee && String(r.assignee).trim()) ? "진행중" : "접수";
  }

  /* 담당자 이름 가운데를 ○ 로 가립니다.
     홍길동 → 홍○동 / 김철 → 김○ / 남궁민수 → 남○○수 */
  function maskName(name) {
    var s = String(name || "").trim();
    if (s.length < 2) return s;
    if (s.length === 2) return s.charAt(0) + "○";
    return s.charAt(0) + new Array(s.length - 1).join("○") + s.charAt(s.length - 1);
  }

  function fmtDateTime(s) {
    var d = s ? new Date(s) : null;
    if (!d || isNaN(d.getTime())) return esc(s);
    return d.getFullYear() + "." + pad(d.getMonth() + 1, 2) + "." + pad(d.getDate(), 2) +
           " " + pad(d.getHours(), 2) + ":" + pad(d.getMinutes(), 2);
  }

  function drawInspections(rows, note) {
    var n = { "조치완료": 0, "진행중": 0, "접수": 0, "미조치": 0 };
    rows.forEach(function (r) { if (n[r.status] !== undefined) n[r.status]++; });

    $("inspSummary").innerHTML =
      '<span class="chip">최근 ' + rows.length + "건</span>" +
      '<span class="chip done">조치완료 ' + n["조치완료"] + "건</span>" +
      '<span class="chip ing">진행중 ' + n["진행중"] + "건</span>" +
      '<span class="chip none">미조치 ' + (n["접수"] + n["미조치"]) + "건</span>";

    $("inspBody").innerHTML = rows.map(function (r) {
      return "<tr>" +
        "<td>" + esc(r.date) + "</td>" +
        "<td>" + esc(r.place) + "</td>" +
        "<td>" + esc(r.item) + "</td>" +
        "<td>" + esc(r.dept || "-") + "</td>" +
        "<td>" + (r.doneDate ? fmtDate(r.doneDate) : "-") + "</td>" +
        '<td><span class="st st-' + esc(r.status) + '">' + esc(r.status) + "</span></td>" +
        "</tr>";
    }).join("");

    $("inspNote").innerHTML = note;
  }

  /* 예비 자료 (data/inspections.js) */
  function drawFallback(reason) {
    var rows = (window.DATA_INSPECTIONS || []).slice()
      .sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); })
      .map(function (r) {
        return { date: fmtDate(r.date), place: r.place, item: r.item,
                 dept: r.dept, doneDate: r.doneDate, status: r.status };
      });
    drawInspections(rows, '<b class="warn">' + esc(reason) +
      "</b> 아래는 최근 자동 갱신 이전에 저장해 둔 예비 자료입니다.");
  }

  function renderInspections() {
    var src = (window.DATA_CONFIG || {}).reportSource || {};

    if (!src.enabled || !src.url || !src.anonKey) {
      drawFallback("자동 연동이 꺼져 있습니다.");
      return;
    }

    /* 개인정보(연락처)는 아예 가져오지 않습니다. */
    var cols = "occurred_at,location,description,assignee,status,completed_at,created_at";
    var url = String(src.url).replace(/\/+$/, "") + "/rest/v1/reports" +
              "?select=" + cols +
              "&order=created_at.desc" +
              "&limit=" + (Number(src.limit) > 0 ? Number(src.limit) : 8);

    fetch(url, { headers: { apikey: src.anonKey, Authorization: "Bearer " + src.anonKey } })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!Array.isArray(data)) throw new Error("형식 오류");
        var rows = data.map(function (r) {
          var st = statusOf(r);
          var who = (r.assignee && String(r.assignee).trim())
            ? (src.showAssignee === false ? "지정됨" : maskName(r.assignee)) : "";
          return {
            date: fmtDateTime(r.occurred_at),
            place: r.location,
            item: r.description,
            dept: who,
            doneDate: r.completed_at,
            status: st
          };
        });
        drawInspections(rows, "시설 보수 신고 시스템의 최근 신고 " + rows.length +
          "건입니다. (" + fmtDateTime(new Date().toISOString()) + " 기준 자동 연동)");
      })
      .catch(function (err) {
        console.error(err);
        drawFallback("신고 시스템에서 자료를 불러오지 못했습니다.");
      });
  }

  /* ---------- 7. 바로가기 · 비상연락망 ---------- */
  function renderLinks() {
    var L = window.DATA_LINKS || {};
    $("shortcutGrid").innerHTML = (L.shortcuts || []).map(function (s) {
      var href = safeUrl(s.url);
      var ext = /^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : "";
      return '<a class="shortcut" href="' + esc(href || "#") + '"' + ext + ">" +
        '<span class="ic">' + esc(s.icon || "🔗") + "</span>" +
        "<span><b>" + esc(s.name) + "</b><small>" + esc(s.desc || "") + "</small></span></a>";
    }).join("");

    $("contactList").innerHTML = (L.contacts || []).map(function (c) {
      return '<li class="contact">' +
        '<span class="contact-role">' + esc(c.role) + "</span>" +
        '<span class="contact-name">' + esc(c.name) + "</span>" +
        '<span class="contact-tel">' + esc(c.tel) + "</span></li>";
    }).join("");
  }

  /* ---------- 오류 안내 ---------- */
  function showError(msg) {
    var box = document.createElement("div");
    box.style.cssText = "margin:16px 20px;padding:14px 18px;border:2px solid #e03131;border-radius:10px;" +
                        "background:#fff;color:#e03131;font-weight:700;font-size:14px;line-height:1.6";
    box.textContent = "⚠ " + msg;
    document.body.insertBefore(box, document.body.firstChild);
  }

  /* ---------- 실행 ---------- */
  /* 데이터 파일에 문법 오류가 있으면 그 파일만 통째로 읽히지 않습니다.
     화면이 조용히 비어 버리지 않도록, 어떤 파일이 문제인지 먼저 알려 줍니다. */
  var REQUIRED = [
    { key: "DATA_CONFIG",      file: "data/config.js" },
    { key: "DATA_NOTICES",     file: "data/notices.js" },
    { key: "DATA_ACCIDENTS",   file: "data/accidents.js" },
    { key: "DATA_INSPECTIONS", file: "data/inspections.js" },
    { key: "DATA_EDUCATION",   file: "data/education.js" },
    { key: "DATA_LINKS",       file: "data/links.js" }
  ];
  var missing = [];
  REQUIRED.forEach(function (r) { if (!window[r.key]) missing.push(r.file); });
  if (missing.length) {
    showError(missing.join(" , ") + " 파일에 문법 오류가 있어 해당 내용이 표시되지 않습니다. " +
      "대부분 줄 끝의 쉼표( , )가 빠졌거나 따옴표( \" )의 짝이 맞지 않아 생깁니다. " +
      "목록의 맨 마지막 줄에만 쉼표를 붙이지 않고, 나머지 줄에는 모두 붙여야 합니다.");
  }

  function renderAll() {
    try {
      renderConfig();
      renderAlert();
      renderCases();
      renderNotices();
      renderEducation();
      renderInspections();
      renderLinks();
    } catch (err) {
      console.error(err);
      showError("데이터 파일에 오류가 있습니다. data/ 폴더에서 마지막으로 수정한 파일의 쉼표( , )와 따옴표( \" )를 확인해 주세요. (" + err.message + ")");
    }
  }

  /* 편집 화면(edit.html)에서 저장한 내용을 data/*.js 위에 덮어씁니다.
     저장된 적이 없는 항목은 data/*.js 의 내용이 그대로 쓰입니다. */
  function applyOverrides(rows) {
    var C = window.DATA_CONFIG || {};
    (rows || []).forEach(function (row) {
      var p = row && row.payload;
      if (!p) return;

      if (row.section === "config") {
        ["orgName", "boardTitle", "slogan", "updatedAt", "updatedBy"].forEach(function (k) {
          if (p[k] != null && p[k] !== "") C[k] = p[k];
        });
        if (p.noAccident) {
          C.noAccident = C.noAccident || {};
          if (p.noAccident.startDate) C.noAccident.startDate = p.noAccident.startDate;
          if (p.noAccident.note != null) C.noAccident.note = p.noAccident.note;
        }
        if (p.alert) {
          C.alert = C.alert || {};
          if (p.alert.year != null) C.alert.year = p.alert.year;
          if (p.alert.currentCount != null) C.alert.currentCount = p.alert.currentCount;
        }
      } else if (row.section === "notices"   && Array.isArray(p)) { window.DATA_NOTICES = p; }
      else if (row.section === "accidents"  && Array.isArray(p)) { window.DATA_ACCIDENTS = p; }
      else if (row.section === "education"  && Array.isArray(p)) { window.DATA_EDUCATION = p; }
      else if (row.section === "links"      && p.shortcuts)      { window.DATA_LINKS = p; }
    });
  }

  var store = (window.DATA_CONFIG || {}).contentStore || {};
  if (!store.enabled || !store.url || !store.anonKey) {
    renderAll();
  } else {
    fetch(String(store.url).replace(/\/+$/, "") + "/rest/v1/board_content?select=section,payload", {
      headers: { apikey: store.anonKey, Authorization: "Bearer " + store.anonKey }
    })
      .then(function (res) { return res.ok ? res.json() : Promise.reject(new Error("HTTP " + res.status)); })
      .then(function (rows) { applyOverrides(rows); })
      .catch(function (err) { console.warn("저장된 내용을 불러오지 못해 파일 내용으로 표시합니다.", err); })
      .then(renderAll);
  }
})();
