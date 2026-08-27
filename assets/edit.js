/* ============================================================
   안전보건현황판 - 내용 편집 화면
   ------------------------------------------------------------
   비밀번호를 입력하면 GitHub 계정 없이 게시판 내용을 고칠 수 있습니다.
   저장된 내용은 데이터베이스에 들어가며, data/*.js 파일보다 우선 적용됩니다.
   ※ 이 파일은 담당자가 수정할 필요가 없습니다.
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
  function today() { return new Date().toISOString().slice(0, 10); }
  function msg(el, text, kind) {
    el.textContent = text || "";
    el.className = "ed-msg" + (kind ? " " + kind : "");
  }

  /* ---------- 서버 통신 ---------- */
  function rpc(fn, body) {
    return fetch(BASE + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: KEY,
        Authorization: "Bearer " + KEY
      },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) { /* 문자열 응답 */ }
        if (!res.ok) {
          throw new Error((j && (j.message || j.hint)) || t || ("HTTP " + res.status));
        }
        return j;
      });
    });
  }

  function loadAll() {
    return fetch(BASE + "/rest/v1/board_content?select=section,payload,updated_at,updated_by", {
      headers: { apikey: KEY, Authorization: "Bearer " + KEY }
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }

  /* ---------- 항목 정의 ---------- */
  var TAGS  = ["공지", "교육", "점검", "행사", "법령"];
  var KINDS = ["재해", "아차", "타사"];

  var NOTICE_FIELDS = [
    { k: "date",  t: "date",   label: "날짜",        def: today },
    { k: "tag",   t: "select", label: "분류",        opts: TAGS },
    { k: "title", t: "text",   label: "제목",        ph: "예) 혹서기 온열질환 예방 특별 관리기간 운영", title: true },
    { k: "body",  t: "area",   label: "내용",        ph: "여러 줄로 적어도 됩니다." },
    { k: "link",  t: "text",   label: "링크(선택)",  ph: "https://" },
    { k: "pin",   t: "check",  label: "맨 위 고정" }
  ];

  var ACCIDENT_FIELDS = [
    { k: "kind",    t: "select", label: "구분",            opts: KINDS },
    { k: "date",    t: "date",   label: "발생일",          def: today },
    { k: "type",    t: "text",   label: "재해유형",        ph: "예) 넘어짐 · 떨어짐 · 부딪힘 · 감전", title: true },
    { k: "place",   t: "text",   label: "발생장소",        ph: "예) 본관 3층 병동 복도" },
    { k: "photo",   t: "text",   label: "사진 경로(선택)", ph: "img/accidents/파일이름.jpg" },
    { k: "summary", t: "area",   label: "사고 개요" },
    { k: "cause",   t: "area",   label: "원인" },
    { k: "action",  t: "area",   label: "재발방지대책" }
  ];

  var EDU_FIELDS = [
    { k: "date",   t: "date", label: "일자",   def: today },
    { k: "title",  t: "text", label: "교육명", ph: "예) 관리감독자 정기교육", title: true },
    { k: "target", t: "text", label: "대상",   ph: "예) 전 직원" },
    { k: "place",  t: "text", label: "장소",   ph: "예) 본관 대강당" },
    { k: "hours",  t: "text", label: "시간",   ph: "예) 2시간" }
  ];

  var SHORTCUT_FIELDS = [
    { k: "icon", t: "text", label: "아이콘", ph: "📝" },
    { k: "name", t: "text", label: "이름",   ph: "예) 안전보건 자료실", title: true },
    { k: "desc", t: "text", label: "설명",   ph: "예) 교육자료 · 안전수칙" },
    { k: "url",  t: "text", label: "주소",   ph: "https://" }
  ];

  var CONTACT_FIELDS = [
    { k: "role", t: "text", label: "구분", ph: "예) 안전보건 총괄", title: true },
    { k: "name", t: "text", label: "부서·담당", ph: "예) 안전보건팀장" },
    { k: "tel",  t: "text", label: "연락처", ph: "예) 내선 0000" }
  ];

  var SECTIONS = [
    { id: "config",    name: "기본 설정",       hint: "기관명 · 슬로건 · 무사고 시작일 · 올해 안전사고 건수를 정합니다." },
    { id: "notices",   name: "공지 · 활동",     hint: "가장 최근 날짜가 위에 표시됩니다. '맨 위 고정'을 켜면 날짜와 상관없이 맨 위에 붙습니다.",
      list: true, fields: NOTICE_FIELDS, blank: { date: "", tag: "공지", title: "", body: "", link: "", pin: false } },
    { id: "accidents", name: "재해 · 아차사고", hint: "사진을 넣으려면 img/accidents/ 폴더에 올린 뒤 파일 경로를 적어 주세요. (사진 업로드는 GitHub에서 합니다)",
      list: true, fields: ACCIDENT_FIELDS, blank: { kind: "재해", date: "", type: "", place: "", photo: "", summary: "", cause: "", action: "" } },
    { id: "education", name: "교육 · 일정",     hint: "지난 일정은 게시판에서 자동으로 흐리게 처리됩니다. 지우지 않아도 됩니다.",
      list: true, fields: EDU_FIELDS, blank: { date: "", title: "", target: "", place: "", hours: "" } },
    { id: "links",     name: "바로가기 · 연락망", hint: "적어 놓은 순서대로 게시판에 표시됩니다. ↑ ↓ 로 순서를 바꿀 수 있습니다." },
    { id: "resources", name: "자료실",           hint: "위험성평가 서식 · 교육자료 등을 올리는 곳입니다. 자료실은 항목마다 따로 저장됩니다.",
      standalone: true }
  ];

  /* 자료실에서 쓰는 분류 (필요하면 직접 입력할 수도 있습니다) */
  var RES_CATS = ["위험성평가 서식", "안전보건 교육자료", "안전수칙 게시물", "법령 · 지침", "각종 서식", "기타"];
  var RES_BUCKET = "board-files";

  /* ---------- 자료실 ---------- */
  var resources = [];

  function fmtSize(n) {
    n = Number(n);
    if (!n || n <= 0) return "";
    if (n < 1024 * 1024) return Math.round(n / 1024) + " KB";
    return (n / 1024 / 1024).toFixed(1) + " MB";
  }

  function loadResources() {
    return fetch(BASE + "/rest/v1/board_resources?select=*&order=sort_order.asc,updated_at.desc", {
      headers: { apikey: KEY, Authorization: "Bearer " + KEY }
    }).then(function (res) {
      if (res.status === 404) return null;          // 아직 설치 전
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }

  function uploadFile(file) {
    var ext  = (String(file.name).match(/\.[A-Za-z0-9]+$/) || [""])[0].toLowerCase();
    var path = Date.now() + "_" + Math.random().toString(36).slice(2, 8) + ext;
    return fetch(BASE + "/storage/v1/object/" + RES_BUCKET + "/" + encodeURIComponent(path), {
      method: "POST",
      headers: {
        apikey: KEY,
        Authorization: "Bearer " + KEY,
        "Content-Type": file.type || "application/octet-stream"
      },
      body: file
    }).then(function (res) {
      return res.text().then(function (t) {
        if (!res.ok) {
          var j = null; try { j = JSON.parse(t); } catch (e) {}
          var m = (j && (j.message || j.error)) || t || ("HTTP " + res.status);
          if (/bucket not found/i.test(m)) {
            m = "파일 보관함(board-files)이 없습니다. Supabase의 Storage에서 board-files 버킷을 Public 으로 만들어 주세요.";
          }
          throw new Error(m);
        }
        return {
          file_url:  BASE + "/storage/v1/object/public/" + RES_BUCKET + "/" + path,
          file_name: file.name,
          file_size: file.size
        };
      });
    });
  }

  function resFormHtml(r, isNew) {
    var k = r.kind || "file";
    return '<div class="ed-row"><label>분류</label><div>' +
        '<select data-k="category">' + RES_CATS.map(function (c) {
          return "<option" + (c === (r.category || "기타") ? " selected" : "") + ">" + esc(c) + "</option>";
        }).join("") +
        (RES_CATS.indexOf(r.category) < 0 && r.category
          ? '<option selected>' + esc(r.category) + "</option>" : "") +
        "</select></div></div>" +
      '<div class="ed-row"><label>종류</label><div><select data-k="kind">' +
        '<option value="file"' + (k === "file" ? " selected" : "") + ">파일 (내려받기)</option>" +
        '<option value="link"' + (k === "link" ? " selected" : "") + ">링크 (다른 사이트로 이동)</option>" +
        '<option value="post"' + (k === "post" ? " selected" : "") + ">글 (본문만 표시)</option>" +
      "</select></div></div>" +
      '<div class="ed-row"><label>제목</label><div><input type="text" data-k="title" value="' +
        esc(r.title || "") + '" placeholder="예) 부서용 위험성평가표 (2026년판)"></div></div>' +
      '<div class="ed-row"><label>설명</label><div><input type="text" data-k="description" value="' +
        esc(r.description || "") + '" placeholder="예) 작성 예시 포함 · 분기마다 갱신"></div></div>' +
      '<div class="ed-row"><label>파일</label><div>' +
        '<input type="file" data-k="file">' +
        (r.file_url
          ? '<p class="ed-hint">현재 파일 : <a href="' + esc(r.file_url) + '" target="_blank" rel="noopener">' +
            esc(r.file_name || "파일") + "</a> " + esc(fmtSize(r.file_size)) +
            " — 새 파일을 고르면 교체됩니다.</p>"
          : '<p class="ed-hint">종류가 \'파일\'일 때만 사용합니다. 한 개당 20MB 이하를 권장합니다.</p>') +
      "</div></div>" +
      '<div class="ed-row"><label>링크 주소</label><div><input type="text" data-k="link_url" value="' +
        esc(r.link_url || "") + '" placeholder="종류가 \'링크\'일 때만 입력 (https://)"></div></div>' +
      '<div class="ed-row"><label>본문</label><div><textarea data-k="body" placeholder="종류가 \'글\'일 때만 입력">' +
        esc(r.body || "") + "</textarea></div></div>" +
      '<div class="ed-row"><label>정렬 순서</label><div><input type="number" data-k="sort_order" value="' +
        esc(r.sort_order == null ? 0 : r.sort_order) + '"><p class="ed-hint">숫자가 작을수록 위에 표시됩니다.</p></div></div>' +
      '<div class="ed-btns">' +
        '<button type="button" class="ed-btn" data-res="' + (isNew ? "add" : "save") + '">' +
          (isNew ? "＋ 등록하기" : "저장") + "</button>" +
        (isNew ? "" : '<button type="button" class="ed-btn danger" data-res="del">삭제</button>') +
      "</div>";
  }

  function drawResources() {
    if (resources === null) {
      $("secBody").innerHTML = '<div class="ed-empty">자료실 기능이 아직 설치되지 않았습니다.<br>' +
        "Supabase의 SQL Editor에서 <b>supabase-resources-setup.sql</b> 을 한 번 실행해 주세요.</div>";
      return;
    }
    $("secBody").innerHTML =
      '<div class="ed-sub">새 자료 등록</div>' +
      '<div class="ed-item" data-new="1">' + resFormHtml({}, true) + "</div>" +
      '<div class="ed-sub">등록된 자료 ' + resources.length + "건</div>" +
      (resources.length
        ? resources.map(function (r, i) {
            return '<div class="ed-item" data-id="' + esc(r.id) + '">' +
              '<div class="ed-item-head">' +
                '<span class="ed-item-no">' + (i + 1) + "</span>" +
                '<span class="ed-item-name">' + esc(r.title) + "</span>" +
              "</div>" + resFormHtml(r, false) + "</div>";
          }).join("")
        : '<div class="ed-empty">아직 등록된 자료가 없습니다.</div>');
  }

  function readResForm(el) {
    function v(k) {
      var n = el.querySelector('[data-k="' + k + '"]');
      return n ? n.value.trim() : "";
    }
    return {
      category:    v("category"),
      kind:        v("kind"),
      title:       v("title"),
      description: v("description"),
      link_url:    v("link_url"),
      body:        v("body"),
      sort_order:  v("sort_order") || "0"
    };
  }

  function submitResource(el, id) {
    var row = readResForm(el);
    if (!row.title) { msg($("editMsg"), "제목을 입력해 주세요.", "err"); return; }

    var fileInput = el.querySelector('[data-k="file"]');
    var file = fileInput && fileInput.files && fileInput.files[0];
    var existing = id ? resources.filter(function (r) { return r.id === id; })[0] : null;

    if (file && file.size > 20 * 1024 * 1024 &&
        !confirm("파일이 20MB가 넘습니다(" + fmtSize(file.size) + "). 그래도 올릴까요?")) return;

    msg($("editMsg"), file ? "파일을 올리는 중입니다…" : "저장하는 중입니다…", "");

    var step = file ? uploadFile(file) : Promise.resolve(existing ? {
      file_url: existing.file_url, file_name: existing.file_name, file_size: existing.file_size
    } : {});

    step.then(function (f) {
      row.file_url  = f.file_url  || "";
      row.file_name = f.file_name || "";
      row.file_size = f.file_size == null ? "" : String(f.file_size);
      return rpc("board_resource_save", { p_id: id || null, p_row: row, p_pw: pw, p_by: who });
    })
      .then(function () { return loadResources(); })
      .then(function (rows) {
        resources = rows;
        drawResources();
        msg($("editMsg"), id ? "저장했습니다." : "자료를 등록했습니다.", "ok");
      })
      .catch(function (err) {
        msg($("editMsg"), "저장하지 못했습니다 : " + err.message, "err");
      });
  }

  function deleteResource(id, title) {
    if (!confirm("'" + title + "' 자료를 삭제할까요?")) return;
    msg($("editMsg"), "삭제하는 중입니다…", "");
    rpc("board_resource_delete", { p_id: id, p_pw: pw })
      .then(function () { return loadResources(); })
      .then(function (rows) {
        resources = rows;
        drawResources();
        msg($("editMsg"), "삭제했습니다.", "ok");
      })
      .catch(function (err) { msg($("editMsg"), "삭제하지 못했습니다 : " + err.message, "err"); });
  }

  /* ---------- 상태 ---------- */
  var pw = "", who = "";
  var data  = {};   // section -> payload
  var meta  = {};   // section -> {updated_at, updated_by}
  var dirty = {};
  var cur   = "config";

  function defaults(section) {
    if (section === "resources") return null;   // 자료실은 서버에서만 관리합니다
    if (section === "config") {
      return {
        orgName:    CFG.orgName || "",
        boardTitle: CFG.boardTitle || "안전보건현황판",
        slogan:     CFG.slogan || "",
        noAccident: {
          startDate: (CFG.noAccident || {}).startDate || "",
          note:      (CFG.noAccident || {}).note || ""
        },
        alert: {
          year:         (CFG.alert || {}).year || new Date().getFullYear(),
          currentCount: (CFG.alert || {}).currentCount || 0
        }
      };
    }
    if (section === "notices")   return (window.DATA_NOTICES   || []).slice();
    if (section === "accidents") return (window.DATA_ACCIDENTS || []).slice();
    if (section === "education") return (window.DATA_EDUCATION || []).slice();
    if (section === "links") {
      var L = window.DATA_LINKS || {};
      return { shortcuts: (L.shortcuts || []).slice(), contacts: (L.contacts || []).slice() };
    }
    return null;
  }

  /* ---------- 입력칸 그리기 ---------- */
  function fieldHtml(f, value) {
    var id = "";   // 이름은 data-k 로 찾습니다
    var v = value == null ? "" : value;
    if (f.t === "select") {
      return '<select data-k="' + f.k + '">' + f.opts.map(function (o) {
        return '<option' + (String(v) === o ? " selected" : "") + ">" + esc(o) + "</option>";
      }).join("") + "</select>";
    }
    if (f.t === "area") {
      return '<textarea data-k="' + f.k + '" placeholder="' + esc(f.ph || "") + '">' + esc(v) + "</textarea>";
    }
    if (f.t === "check") {
      return '<label class="ed-check"><input type="checkbox" data-k="' + f.k + '"' + (v ? " checked" : "") + "> 켜기</label>";
    }
    if (f.t === "number") {
      return '<input type="number" data-k="' + f.k + '" value="' + esc(v) + '" min="0">';
    }
    return '<input type="' + (f.t === "date" ? "date" : "text") + '" data-k="' + f.k +
           '" value="' + esc(v) + '" placeholder="' + esc(f.ph || "") + '">';
  }

  function rowHtml(f, value) {
    return '<div class="ed-row"><label>' + esc(f.label) + "</label><div>" + fieldHtml(f, value) + "</div></div>";
  }

  function itemHtml(fields, item, i, listKey) {
    var titleField = fields.filter(function (f) { return f.title; })[0] || fields[0];
    var caption = item[titleField.k] || "(제목 없음)";
    return '<div class="ed-item" data-list="' + listKey + '">' +
      '<div class="ed-item-head">' +
        '<span class="ed-item-no">' + (i + 1) + "</span>" +
        '<span class="ed-item-name">' + esc(caption) + "</span>" +
        '<span class="ed-item-tools">' +
          '<button type="button" class="ed-btn tiny" data-act="up" title="위로">↑</button>' +
          '<button type="button" class="ed-btn tiny" data-act="down" title="아래로">↓</button>' +
          '<button type="button" class="ed-btn danger" data-act="del">삭제</button>' +
        "</span>" +
      "</div>" +
      fields.map(function (f) { return rowHtml(f, item[f.k]); }).join("") +
      "</div>";
  }

  function listHtml(fields, list, listKey, addLabel) {
    var body = list.length
      ? list.map(function (it, i) { return itemHtml(fields, it, i, listKey); }).join("")
      : '<div class="ed-empty">아직 등록된 내용이 없습니다. 아래 [' + esc(addLabel) + '] 를 눌러 추가하세요.</div>';
    return body +
      '<div class="ed-btns"><button type="button" class="ed-btn sub" data-add="' + listKey + '">＋ ' +
      esc(addLabel) + "</button></div>";
  }

  /* ---------- 화면 그리기 ---------- */
  function drawTabs() {
    $("tabs").innerHTML = SECTIONS.map(function (s) {
      return '<button type="button" class="ed-tab' + (s.id === cur ? " on" : "") + '" data-sec="' + s.id + '">' +
        esc(s.name) + (dirty[s.id] ? ' <span class="dot">●</span>' : "") + "</button>";
    }).join("");
  }

  function drawSection() {
    var sec = SECTIONS.filter(function (s) { return s.id === cur; })[0];
    var d = data[cur];

    $("secTitle").firstChild.nodeValue = sec.name + " ";
    $("secHint").textContent = sec.hint;

    /* 자료실은 항목마다 따로 저장하므로 아래 공용 저장 버튼을 쓰지 않습니다. */
    var isRes = (cur === "resources");
    $("saveBtn").classList.toggle("hidden", isRes);
    $("reloadBtn").textContent = isRes ? "새로고침" : "되돌리기";

    var m = meta[cur];
    $("savedInfo").textContent = isRes ? ""
      : (m ? "마지막 저장 " + String(m.updated_at || "").slice(0, 10) + (m.updated_by ? " · " + m.updated_by : "")
           : "아직 저장된 적이 없습니다 (파일 기본값 표시 중)");

    if (isRes) {
      drawResources();
    } else if (cur === "config") {
      $("secBody").innerHTML =
        rowHtml({ k: "orgName",    t: "text", label: "기관명",   ph: "예) 홍성의료원" }, d.orgName) +
        rowHtml({ k: "boardTitle", t: "text", label: "게시판 이름" },                    d.boardTitle) +
        rowHtml({ k: "slogan",     t: "text", label: "슬로건" },                         d.slogan) +
        '<div class="ed-sub">무사고 현황판</div>' +
        rowHtml({ k: "startDate",  t: "date", label: "무사고 시작일" },                  d.noAccident.startDate) +
        '<p class="ed-hint">사고가 발생하면 사고 <b>다음 날짜</b>로 바꾸면 일수가 다시 1일부터 시작됩니다.</p>' +
        rowHtml({ k: "note",       t: "text", label: "아래 설명글" },                    d.noAccident.note) +
        '<div class="ed-sub">안전보건 경보단계</div>' +
        rowHtml({ k: "year",         t: "number", label: "기준 연도" },                  d.alert.year) +
        rowHtml({ k: "currentCount", t: "number", label: "올해 안전사고 건수" },          d.alert.currentCount) +
        '<p class="ed-hint">건수에 따라 관심 → 주의 → 경계 → 심각 단계가 자동으로 표시됩니다.</p>';
    } else if (cur === "links") {
      $("secBody").innerHTML =
        '<div class="ed-sub">바로가기 버튼</div>' +
        '<p class="ed-hint">주소 칸에 넣을 수 있는 값 —<br>' +
          '· 이 사이트의 자료실 : <b>resources.html</b><br>' +
          '· 자료실의 특정 분류만 열기 : <b>resources.html?cat=위험성평가+서식</b> ' +
          '(분류 이름의 띄어쓰기는 + 로 씁니다)<br>' +
          '· 바깥 사이트 : <b>https://</b> 로 시작하는 주소 전체</p>' +
        listHtml(SHORTCUT_FIELDS, d.shortcuts, "shortcuts", "바로가기 추가") +
        '<div class="ed-sub">비상연락망</div>' +
        listHtml(CONTACT_FIELDS, d.contacts, "contacts", "연락처 추가");
    } else {
      $("secBody").innerHTML = listHtml(sec.fields, d, "main", sec.name + " 추가");
    }
  }

  /* ---------- 입력값 읽기 ---------- */
  function readItem(el, fields) {
    var o = {};
    fields.forEach(function (f) {
      var input = el.querySelector('[data-k="' + f.k + '"]');
      if (!input) return;
      if (f.t === "check") o[f.k] = !!input.checked;
      else if (f.t === "number") o[f.k] = Number(input.value) || 0;
      else o[f.k] = input.value.trim();
    });
    return o;
  }

  function readList(listKey, fields) {
    var out = [];
    var nodes = $("secBody").querySelectorAll('.ed-item[data-list="' + listKey + '"]');
    Array.prototype.forEach.call(nodes, function (el) { out.push(readItem(el, fields)); });
    return out;
  }

  function collect() {
    var body = $("secBody");
    function val(k) {
      var el = body.querySelector('[data-k="' + k + '"]');
      return el ? el.value.trim() : "";
    }
    if (cur === "config") {
      return {
        orgName:    val("orgName"),
        boardTitle: val("boardTitle"),
        slogan:     val("slogan"),
        noAccident: { startDate: val("startDate"), note: val("note") },
        alert:      { year: Number(val("year")) || new Date().getFullYear(),
                      currentCount: Number(val("currentCount")) || 0 }
      };
    }
    if (cur === "links") {
      return { shortcuts: readList("shortcuts", SHORTCUT_FIELDS), contacts: readList("contacts", CONTACT_FIELDS) };
    }
    var sec = SECTIONS.filter(function (s) { return s.id === cur; })[0];
    return readList("main", sec.fields);
  }

  /* 화면의 현재 입력값을 메모리에 반영 (탭 이동·항목 추가 전에 호출) */
  function sync() {
    if (cur === "resources") return;   // 자료실은 항목마다 바로 저장됩니다
    data[cur] = collect();
  }

  function markDirty() {
    if (cur === "resources") return;   // 자료실은 항목마다 바로 저장되므로 표시하지 않습니다
    if (!dirty[cur]) { dirty[cur] = true; drawTabs(); }
  }

  /* ---------- 저장 ---------- */
  function saveCurrent() {
    sync();
    var payload = data[cur];
    var btn = $("saveBtn");
    btn.disabled = true;
    msg($("editMsg"), "저장하는 중입니다…", "");

    rpc("board_save", { p_section: cur, p_payload: payload, p_pw: pw, p_by: who })
      .then(function () {
        /* 어느 항목을 고쳤든 게시판의 '최종 갱신' 날짜를 함께 새로 씁니다. */
        if (cur === "config") return null;
        var c = data.config || defaults("config");
        c.updatedAt = today();
        c.updatedBy = who || c.updatedBy || "";
        data.config = c;
        return rpc("board_save", { p_section: "config", p_payload: c, p_pw: pw, p_by: who });
      })
      .then(function () {
        dirty[cur] = false;
        meta[cur] = { updated_at: today(), updated_by: who };
        drawTabs();
        drawSection();
        msg($("editMsg"), "저장했습니다. 게시판을 새로고침하면 바로 반영됩니다.", "ok");
      })
      .catch(function (err) {
        msg($("editMsg"), "저장하지 못했습니다 : " + err.message, "err");
      })
      .then(function () { btn.disabled = false; });
  }

  /* ---------- 불러오기 ---------- */
  function fetchInto(then) {
    Promise.all([loadAll(), loadResources().catch(function () { return null; })])
      .then(function (both) {
      var rows = both[0];
      resources = both[1];
      SECTIONS.forEach(function (s) { data[s.id] = defaults(s.id); });
      (rows || []).forEach(function (row) {
        if (!row || !row.payload) return;
        if (row.section === "config") {
          var d = data.config;
          ["orgName", "boardTitle", "slogan"].forEach(function (k) {
            if (row.payload[k] != null) d[k] = row.payload[k];
          });
          if (row.payload.noAccident) d.noAccident = row.payload.noAccident;
          if (row.payload.alert) d.alert = row.payload.alert;
        } else if (data.hasOwnProperty(row.section)) {
          data[row.section] = row.payload;
        }
        meta[row.section] = { updated_at: row.updated_at, updated_by: row.updated_by };
      });
      dirty = {};
      then(null);
    }).catch(function (err) { then(err); });
  }

  /* ---------- 로그인 ---------- */
  function login() {
    var val = $("pw").value;
    if (!val) { msg($("loginMsg"), "비밀번호를 입력해 주세요.", "err"); return; }
    if (!BASE || !KEY || STORE.enabled === false) {
      msg($("loginMsg"), "편집 기능이 꺼져 있습니다. data/config.js 의 contentStore 를 확인해 주세요.", "err");
      return;
    }
    $("loginBtn").disabled = true;
    msg($("loginMsg"), "확인 중입니다…", "");

    rpc("board_check_pw", { p_pw: val })
      .then(function (ok) {
        if (!ok) throw new Error("비밀번호가 올바르지 않습니다.");
        pw = val;
        who = $("who").value.trim();
        return new Promise(function (resolve, reject) {
          fetchInto(function (err) { err ? reject(err) : resolve(); });
        });
      })
      .then(function () {
        $("loginView").classList.add("hidden");
        $("editView").classList.remove("hidden");
        $("whoLabel").textContent = who ? who + " 님으로 편집 중" : "편집 중";
        drawTabs();
        drawSection();
        msg($("loginMsg"), "", "");
      })
      .catch(function (err) {
        var m = err.message || "";
        if (/Could not find the function|schema cache|board_check_pw/i.test(m)) {
          m = "편집 기능이 아직 설치되지 않았습니다. Supabase의 SQL Editor에서 " +
              "supabase-board-setup.sql 파일 내용을 한 번 실행해 주세요.";
        }
        msg($("loginMsg"), m, "err");
      })
      .then(function () { $("loginBtn").disabled = false; });
  }

  /* ---------- 이벤트 ---------- */
  $("loginBtn").addEventListener("click", login);
  $("pw").addEventListener("keydown", function (e) { if (e.key === "Enter") login(); });
  $("who").addEventListener("keydown", function (e) { if (e.key === "Enter") login(); });

  $("tabs").addEventListener("click", function (e) {
    var b = e.target.closest(".ed-tab");
    if (!b) return;
    var next = b.getAttribute("data-sec");
    if (next === cur) return;
    sync();
    if (dirty[cur] && !confirm("저장하지 않은 내용이 있습니다. 그래도 이동할까요?")) return;
    cur = next;
    drawTabs();
    drawSection();
    msg($("editMsg"), "", "");
  });

  $("secBody").addEventListener("input", markDirty);
  $("secBody").addEventListener("change", markDirty);

  $("secBody").addEventListener("click", function (e) {
    /* --- 자료실 : 항목마다 바로 등록·저장·삭제 --- */
    var resBtn = e.target.closest("[data-res]");
    if (resBtn) {
      var card = resBtn.closest(".ed-item");
      var act = resBtn.getAttribute("data-res");
      if (act === "add") { submitResource(card, null); }
      else if (act === "save") { submitResource(card, card.getAttribute("data-id")); }
      else if (act === "del") {
        var t = card.querySelector('[data-k="title"]');
        deleteResource(card.getAttribute("data-id"), t ? t.value : "");
      }
      return;
    }

    var addBtn = e.target.closest("[data-add]");
    if (addBtn) {
      var key = addBtn.getAttribute("data-add");
      sync();
      if (cur === "links") {
        data.links[key].push(key === "shortcuts"
          ? { icon: "🔗", name: "", desc: "", url: "" }
          : { role: "", name: "", tel: "" });
      } else {
        var sec = SECTIONS.filter(function (s) { return s.id === cur; })[0];
        var blank = {};
        Object.keys(sec.blank).forEach(function (k) { blank[k] = sec.blank[k]; });
        if (!blank.date) blank.date = today();
        data[cur].unshift(blank);
      }
      markDirty();
      drawSection();
      return;
    }

    var tool = e.target.closest("[data-act]");
    if (!tool) return;
    var item = tool.closest(".ed-item");
    var listKey = item.getAttribute("data-list");
    var siblings = Array.prototype.slice.call(
      $("secBody").querySelectorAll('.ed-item[data-list="' + listKey + '"]'));
    var idx = siblings.indexOf(item);
    var act = tool.getAttribute("data-act");

    sync();
    var arr = (cur === "links") ? data.links[listKey] : data[cur];

    if (act === "del") {
      if (!confirm((idx + 1) + "번 항목을 삭제할까요?")) return;
      arr.splice(idx, 1);
    } else if (act === "up" && idx > 0) {
      arr.splice(idx - 1, 0, arr.splice(idx, 1)[0]);
    } else if (act === "down" && idx < arr.length - 1) {
      arr.splice(idx + 1, 0, arr.splice(idx, 1)[0]);
    } else {
      return;
    }
    markDirty();
    drawSection();
  });

  $("saveBtn").addEventListener("click", saveCurrent);

  $("reloadBtn").addEventListener("click", function () {
    if (dirty[cur] && !confirm("저장하지 않은 내용이 사라집니다. 되돌릴까요?")) return;
    msg($("editMsg"), "다시 불러오는 중입니다…", "");
    fetchInto(function (err) {
      if (err) { msg($("editMsg"), "불러오지 못했습니다 : " + err.message, "err"); return; }
      drawTabs(); drawSection();
      msg($("editMsg"), "저장된 내용을 다시 불러왔습니다.", "ok");
    });
  });

  $("logoutBtn").addEventListener("click", function () {
    sync();
    var unsaved = SECTIONS.some(function (s) { return dirty[s.id]; });
    if (unsaved && !confirm("저장하지 않은 내용이 있습니다. 그래도 나갈까요?")) return;
    pw = ""; who = ""; data = {}; meta = {}; dirty = {};
    $("pw").value = "";
    $("editView").classList.add("hidden");
    $("loginView").classList.remove("hidden");
    $("whoLabel").textContent = "비밀번호를 입력하면 편집할 수 있습니다";
  });

  /* ---------- 비밀번호 변경 ---------- */
  $("pwBtn").addEventListener("click", function () {
    $("pwOld").value = ""; $("pwNew").value = ""; $("pwNew2").value = "";
    msg($("pwMsg"), "", "");
    $("pwModal").classList.remove("hidden");
  });
  $("pwCancelBtn").addEventListener("click", function () { $("pwModal").classList.add("hidden"); });

  $("pwSaveBtn").addEventListener("click", function () {
    var o = $("pwOld").value, n = $("pwNew").value, n2 = $("pwNew2").value;
    if (n !== n2) { msg($("pwMsg"), "새 비밀번호가 서로 다릅니다.", "err"); return; }
    if (n.length < 6) { msg($("pwMsg"), "새 비밀번호는 6자 이상이어야 합니다.", "err"); return; }
    $("pwSaveBtn").disabled = true;
    rpc("board_set_pw", { p_old: o, p_new: n })
      .then(function () {
        pw = n;
        msg($("pwMsg"), "변경했습니다. 팀원들에게 새 비밀번호를 알려 주세요.", "ok");
        setTimeout(function () { $("pwModal").classList.add("hidden"); }, 1600);
      })
      .catch(function (err) { msg($("pwMsg"), err.message, "err"); })
      .then(function () { $("pwSaveBtn").disabled = false; });
  });

  window.addEventListener("beforeunload", function (e) {
    if (!pw) return;
    var unsaved = SECTIONS.some(function (s) { return dirty[s.id]; });
    if (unsaved) { e.preventDefault(); e.returnValue = ""; }
  });
})();
