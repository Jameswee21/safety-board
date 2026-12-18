/* ============================================================
   [1] 기본 설정 파일  (data/config.js)
   ------------------------------------------------------------
   ● 여기서 바꾸는 것 : 기관명 · 슬로건 · 무사고 시작일 · 경보단계 기준
   ● 편집 규칙
     - 따옴표(" ") 안의 글자만 바꾸세요.
     - 줄 끝의 쉼표( , )는 지우지 마세요.
     - 날짜는 반드시 "YYYY-MM-DD" 형식입니다.
   ============================================================ */

window.DATA_CONFIG = {

  /* 기관 정보 --------------------------------------------- */
  orgName:  "홍성의료원",
  boardTitle: "안전보건현황판",
  slogan:   "안전보건의 시작은 당신의 관심입니다",

  /* 최종 갱신일 : 내용을 수정할 때마다 이 날짜를 바꿔 주세요 */
  updatedAt: "2026-08-27",
  updatedBy: "안전보건팀",

  /* 무사고 카운터 ------------------------------------------
     - startDate 하루만 정해 두면 경과일수는 매일 자동으로 올라갑니다.
     - 사고가 발생하면 그 다음 날짜로 startDate 만 바꾸면 초기화됩니다. */
  noAccident: {
    startDate: "2026-01-02",
    note: "안전사고는 우리 사업장 내에서 발생한 모든 사고를 말함"
  },

  /* 안전보건 경보단계 --------------------------------------
     - currentCount : 올해 발생한 안전사고 건수 (숫자만 입력)
     - levels 의 min ~ max 구간에 따라 단계가 자동으로 표시됩니다. */
  alert: {
    year: 2026,
    currentCount: 1,
    levels: [
      { name: "관심", color: "#2f6fd0", min: 0, max: 1, desc: "안전사고 1건 이하" },
      { name: "주의", color: "#f2c500", min: 2, max: 2, desc: "안전사고 2건" },
      { name: "경계", color: "#f28c00", min: 3, max: 3, desc: "안전사고 3건" },
      { name: "심각", color: "#e03131", min: 4, max: 999, desc: "안전사고 4건 이상" }
    ]
  },

  /* 화면 자동 새로고침 (로비 모니터 상시 표출용) ------------
     - 0 으로 두면 새로고침하지 않습니다. 단위는 '분'. */
  autoReloadMinutes: 30,

  /* 비밀번호 편집 기능 --------------------------------------
     팀원이 GitHub 계정 없이 edit.html 에서 비밀번호만으로 내용을 고칠 수 있게 합니다.
     저장된 내용은 아래 data/*.js 파일보다 우선 적용됩니다.
       enabled : false 로 두면 편집 기능을 끄고 data/*.js 파일 내용만 씁니다.
     ※ 사용하려면 supabase-board-setup.sql 을 Supabase에서 한 번 실행해야 합니다. */
  contentStore: {
    enabled: true,
    url: "https://ndhicnagwfsulgdehbqg.supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5kaGljbmFnd2ZzdWxnZGVoYnFnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4Mzc2MTgsImV4cCI6MjEwMDQxMzYxOH0.ZZ-FnIKHNzsERJp06e62cF2sej480bqJJdm7PM5P-Ow"
  },

  /* 조치현황 자동 연동 --------------------------------------
     '시설 보수 신고' 시스템에서 최근 신고를 자동으로 불러옵니다.
       enabled      : false 로 두면 아래 data/inspections.js 내용을 그대로 씁니다.
       limit        : 화면에 보여줄 최근 신고 건수
       showAssignee : (2026-12-17 이후 사용 안 함 — 신고 시스템이 담당자 이름을 공개하지 않아 '지정됨'만 표시)
                      true  → 가운데를 가려서 표시 (예: 손영훈 → 손○훈)
                      false → 이름 없이 '지정됨' 으로만 표시
     ※ url·anonKey 는 신고 시스템(facility-safety-report)의 config.js 값과 같아야 합니다. */
  reportSource: {
    enabled: true,
    url: "https://ndhicnagwfsulgdehbqg.supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5kaGljbmFnd2ZzdWxnZGVoYnFnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4Mzc2MTgsImV4cCI6MjEwMDQxMzYxOH0.ZZ-FnIKHNzsERJp06e62cF2sej480bqJJdm7PM5P-Ow",
    limit: 8,
    showAssignee: true
  }
};
