/* ============================================================
   [7] 바로가기 · 비상연락망  (data/links.js)
   ------------------------------------------------------------
   ● shortcuts : 화면 아래 '바로가기' 버튼들
   ● contacts  : 비상연락망 (전화번호는 내부 규정에 맞게 수정하세요)
   ============================================================ */

window.DATA_LINKS = {
  shortcuts: [
    { icon: "📝", name: "안전 건의 · 시설 보수 신고", desc: "휴대폰으로 사진 찍어 바로 신고", url: "https://jameswee21.github.io/facility-safety-report/" },
    { icon: "📋", name: "위험성평가 서식 내려받기",   desc: "부서용 평가표 · 작성 예시",     url: "resources.html?cat=위험성평가+서식" },
    { icon: "📚", name: "안전보건 자료실",            desc: "교육자료 · 안전수칙 게시물",     url: "resources.html" },
    { icon: "🏛️", name: "안전보건공단 KOSHA",         desc: "법령 · 재해예방 자료",          url: "https://www.kosha.or.kr" },
    { icon: "⚖️", name: "국가법령정보센터",           desc: "산업안전보건법 원문 확인",       url: "https://www.law.go.kr" },
    { icon: "🚨", name: "고용노동부 중대재해 사이렌", desc: "최근 중대재해 속보",            url: "https://www.moel.go.kr" }
  ],

  contacts: [
    { role: "시설안전과 총괄",  name: "시설안전과장",   tel: "내선 6265" },
    { role: "안전보건 총괄",   name: "안전보건팀장",   tel: "내선 6060" },
    { role: "시설관련 총괄",  name: "시설팀장",       tel: "내선 6340" },
    { role: "보건관리자",      name: "산업보건담당", tel: "내선 6339" },
    { role: "안전관리자",      name: "산업안전담당", tel: "내선 6047" },
    { role: "중대재해전담",      name: "중대재해담당", tel: "내선 6398" }
  ]
};
