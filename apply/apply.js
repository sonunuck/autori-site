/* 오토리 우선 상담 신청 (2026-12-14)
   보내는 곳: 구글 설문지 '오토리 — 우선 상담 신청 (홈페이지)' (응답은 설문지 안에만, 구글 시트 없음)
   설정은 도구/우선상담_설문_만들기.gs 실행 로그의 JSON을 그대로 넣는다. */
var APPLY_CONFIG = {
  FORM_ID: '1FAIpQLSfnEX-JI6pmqwdFKevNWj3kvGc70qfMvIM4lnGYNsfQtn1Adw',
  ENTRY: {
    name: 'entry.843709731', company: 'entry.385404695', honorific: 'entry.1442922706', phone: 'entry.1436656811',
    contact: 'entry.644858804', calltime: 'entry.1868696270', email: 'entry.1693195937', size: 'entry.503633110',
    branches: 'entry.1582046945', interest: 'entry.1504299252', when: 'entry.204847016', budget: 'entry.36138813',
    pain: 'entry.980872890', source: 'entry.999962954', path: 'entry.268117205', consent: 'entry.328612758'
  },
  CONSENT: '위 내용에 동의합니다'
};

(function () {
  var form = document.getElementById('apply-form');
  if (!form) return;
  var err = document.getElementById('form-error');
  var btn = document.getElementById('apply-submit');
  var done = document.getElementById('apply-done');

  function showError(msg, el) {
    err.textContent = msg; err.hidden = false;
    if (el) { el.focus(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }

  function val(name) { var el = form.elements[name]; return el ? (el.value || '').trim() : ''; }
  function checked(name) {
    return Array.prototype.slice.call(form.querySelectorAll('input[name="' + name + '"]:checked')).map(function (i) { return i.value; });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    err.hidden = true;

    if (!val('name')) return showError('성함을 적어 주세요.', form.elements.name);
    if (!val('honorific')) return showError('불러 드릴 호칭을 적어 주세요.', form.elements.honorific);
    var phone = val('phone').replace(/[^0-9]/g, '');
    if (!/^01[016789][0-9]{7,8}$/.test(phone)) return showError('휴대폰 번호를 확인해 주세요. (예: 010-1234-5678)', form.elements.phone);
    if (!checked('contact').length) return showError('연락받을 방법을 골라 주세요.', form.querySelector('input[name="contact"]'));
    var email = val('email');
    if (checked('contact')[0] === '이메일' && !email) return showError('이메일로 연락받으시려면 이메일 주소를 적어 주세요.', form.elements.email);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('이메일 주소를 확인해 주세요.', form.elements.email);
    if (!checked('when').length) return showError('언제쯤 시작하고 싶으신지 골라 주세요.', form.querySelector('input[name="when"]'));
    if (!checked('budget').length) return showError('예산 범위를 골라 주세요. 모르시면 "아직 모르겠음"을 골라 주세요.', form.querySelector('input[name="budget"]'));
    if (val('pain').length < 5) return showError('지금 손이 가장 많이 가는 일을 한두 줄 적어 주세요.', form.elements.pain);
    if (!form.elements.consent.checked) return showError('개인정보 수집·이용에 동의해 주셔야 신청이 접수됩니다.', form.elements.consent);

    var C = APPLY_CONFIG;
    if (!C.FORM_ID || !C.ENTRY.name) {
      return showError('신청 양식을 준비하고 있습니다. 지금은 전화(010-5906-7514)나 이메일(autori580@gmail.com)로 연락 주세요.');
    }

    var phoneFmt = phone.length === 11 ? phone.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3') : phone.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
    var data = new URLSearchParams();
    function put(key, v) { if (C.ENTRY[key] && v) data.append(C.ENTRY[key], v); }
    put('name', val('name'));
    put('company', val('company'));
    put('honorific', val('honorific'));
    put('phone', phoneFmt);
    checked('contact').forEach(function (v) { put('contact', v); });
    checked('calltime').forEach(function (v) { put('calltime', v); });
    put('email', email);
    checked('size').forEach(function (v) { put('size', v); });
    checked('branches').forEach(function (v) { put('branches', v); });
    checked('interest').forEach(function (v) { put('interest', v); });
    checked('when').forEach(function (v) { put('when', v); });
    checked('budget').forEach(function (v) { put('budget', v); });
    /* 하시는 일·셀러 답은 설문지 칸을 새로 만들지 않고 '손이 가장 많이 가는 일' 맨 앞에 붙여 보낸다 (2026-12-18) */
    var head = [];
    var biz = checked('biz')[0];
    if (biz) head.push('[하시는 일] ' + biz);
    if (biz === '온라인 셀러 (위탁·사입)' || biz === '도매 + 온라인') {
      if (checked('markets').length) head.push('[마켓] ' + checked('markets').join(', '));
      if (checked('orders').length) head.push('[하루 주문] ' + checked('orders')[0]);
      if (checked('suppliers').length) head.push('[공급사] ' + checked('suppliers')[0]);
      if (checked('longest').length) head.push('[제일 오래 걸리는 일] ' + checked('longest')[0]);
    }
    put('pain', head.length ? head.join(' / ') + '\n---\n' + val('pain') : val('pain'));
    put('source', val('source'));
    put('path', (location.pathname + location.search).slice(0, 200));
    put('consent', C.CONSENT);

    btn.disabled = true; btn.textContent = '보내는 중…';
    fetch('https://docs.google.com/forms/d/e/' + C.FORM_ID + '/formResponse', {
      method: 'POST', mode: 'no-cors', body: data
    }).then(function () {
      form.hidden = true; done.hidden = false; done.focus();
      var bar0 = document.getElementById('ap-bar'); if (bar0) bar0.hidden = true;
      if (window.goatcounter && window.goatcounter.count) {
        window.goatcounter.count({ path: 'apply-submit', title: '우선 상담 신청', event: true });
      }
    }).catch(function () {
      btn.disabled = false; btn.textContent = '우선 신청하기';
      showError('보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요. 계속 안 되면 010-5906-7514로 전화 주세요.');
    });
  });
})();

/* 아래 고정 바: 신청 양식이 화면에 들어오면 숨김 */
(function () {
  var bar = document.getElementById('ap-bar'), sec = document.getElementById('apply');
  if (!bar || !sec) return;
  function check() {
    var r = sec.getBoundingClientRect();
    var inView = r.top < window.innerHeight * 0.7 && r.bottom > 0;
    bar.classList.toggle('is-hidden', inView);
  }
  window.addEventListener('scroll', check, { passive: true });
  window.addEventListener('resize', check);
  check();
})();

/* 고른 연락 방법에 맞게: 통화일 때만 '통화하기 편한 때', 이메일이면 이메일 필수 */
(function () {
  var form = document.getElementById('apply-form'); if (!form) return;
  var box = document.getElementById('calltime-box'), opt = document.getElementById('email-opt');
  function sync() {
    var c = form.querySelector('input[name="contact"]:checked'); var v = c ? c.value : '';
    if (box) { box.hidden = !(v === '' || v === '전화 통화'); if (box.hidden) box.querySelectorAll('input').forEach(function (i) { i.checked = false; }); }
    if (opt) { opt.textContent = v === '이메일' ? '*' : '(선택)'; opt.className = v === '이메일' ? 'req' : 'opt'; }
  }
  form.addEventListener('change', function (e) { if (e.target.name === 'contact') sync(); });
  sync();
})();

/* '어떤 일을 하세요?'에서 셀러·도매를 고르면 셀러 질문 4개를 보임 (2026-12-18) */
(function () {
  var form = document.getElementById('apply-form'); if (!form) return;
  var box = document.getElementById('seller-box'); if (!box) return;
  function sync() {
    var c = form.querySelector('input[name="biz"]:checked'); var v = c ? c.value : '';
    var on = v === '온라인 셀러 (위탁·사입)' || v === '도매 + 온라인';
    box.hidden = !on;
    if (!on) box.querySelectorAll('input').forEach(function (i) { i.checked = false; });
  }
  form.addEventListener('change', function (e) { if (e.target.name === 'biz') sync(); });
  sync();
})();
