'use strict';
// Only the main Page mounts this form. Other Pages keep the original consultation.
function mountRegistration(form, { saveLead, trackSavedLead, local, lineURL, lineId }) {
  const $ = id => document.getElementById(id);
  const submit = form.querySelector('button[type=submit]');
  const caption = $('continue');
  const amount = $('apply-amount');
  const error = $('error');
  const inputs = Array.from(form.querySelectorAll('input, select'));
  const prompts = {
    apply_purpose: '請選擇一項補助類型。',
    apply_amount: '請選擇申請金額。',
    name: '請填寫姓名。',
    phone: '請填寫手機號碼。',
    line_id: '請填寫 LINE ID。',
    warning_account: '請選擇帳戶狀態。'
  };
  let sending = false;
  let submissionId;

  // Keep a real history entry for the form and preserve entries when returning from the homepage.
  function renderLocation(initial) {
    const inForm = /^#_?5$/.test(location.hash);
    const atFAQ = location.hash === '#faq';
    $('overview').hidden = inForm;
    $('registration-panel').hidden = !inForm;
    $('questions').hidden = inForm;
    $('back-home').hidden = !inForm;
    if (!inForm) {
      $('start-caption').textContent = form.hidden ? '查看預約結果'
        : inputs.some(input => input.type === 'radio' ? input.checked : input.value) ? '繼續登記' : '開始登記';
    }
    if (initial && !atFAQ) return;
    const focus = atFAQ ? $('faq') : inForm && form.hidden ? $('receipt') : $('main-title');
    const move = () => {
      focus.focus({ preventScroll: true });
      if (atFAQ) focus.scrollIntoView({ block: 'start' });
      else window.scrollTo({ top: 0 });
    };
    if (initial) requestAnimationFrame(move);
    else move();
  }
  window.addEventListener('hashchange', () => renderLocation(false));
  renderLocation(true);

  function clearError() {
    const previous = form.querySelector('[aria-invalid]');
    if (previous) {
      previous.removeAttribute('aria-invalid');
      if (previous === amount) previous.setAttribute('aria-describedby', 'amount-help');
      else previous.removeAttribute('aria-describedby');
    }
    error.textContent = '';
  }

  function validate() {
    clearError();
    const invalid = inputs.find(input => !input.validity.valid || !input.value.trim());
    if (!invalid) return true;
    // Keep the prompt next to the missing field, even when the submit button is off screen.
    const group = invalid.closest('fieldset, .field');
    group.appendChild(error);
    error.textContent = prompts[invalid.name];
    invalid.setAttribute('aria-invalid', 'true');
    invalid.setAttribute('aria-describedby', invalid === amount ? 'error amount-help' : 'error');
    invalid.focus({ preventScroll: true });
    group.scrollIntoView({ block: 'center' });
    return false;
  }

  function updateChoices() {
    if (amount.value) amount.querySelector('option[value=""]')?.remove();
    $('advisory').hidden = form.elements.namedItem('warning_account').value !== '警示戶';
  }
  updateChoices();
  function onEdit() {
    if (sending) return;
    clearError();
    updateChoices();
    submissionId = undefined;
    caption.textContent = '送出諮詢預約';
  }
  form.addEventListener('input', onEdit);
  form.addEventListener('change', onEdit);
  form.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    const targets = { name: $('phone'), phone: $('customer-line'),
      line_id: form.querySelector('[name="warning_account"]:checked') || form.querySelector('[name="warning_account"]') };
    const next = targets[event.target.name];
    if (!next) return;
    event.preventDefault();
    next.focus();
  });

  function showReceipt(name) {
    form.hidden = true;
    form.reset();
    $('receipt-name').textContent = name;
    $('reference').textContent = '預約編號 F-' + submissionId.slice(0, 8).toUpperCase();
    const link = $('line');
    if (lineURL || local) {
      link.href = local ? '#receipt' : lineURL;
      link.hidden = false;
      link.onclick = event => {
        if (local) event.preventDefault();
        // Keep the LINE navigation directly on the tap. A clipboard denial never blocks it.
        const status = $('copy-status');
        const failure = () => { status.textContent = '請長按上方姓名手動複製。'; };
        if (!navigator.clipboard?.writeText) return failure();
        try {
          navigator.clipboard.writeText(name).then(() => {
            status.textContent = local ? '姓名已複製。本機預覽不會開啟 LINE。' : '姓名已複製，請在 LINE 貼上並傳送。';
          }, failure);
        } catch { failure(); }
      };
    }
    if (lineId) {
      $('line-id').textContent = 'LINE ID：' + lineId;
      $('line-id').hidden = false;
    }
    $('next').textContent = local
      ? '本機預覽已送達示範後台，您可試用複製姓名功能，不會連到正式 LINE。'
      : lineURL || lineId
        ? '請加入專員 LINE，將上方姓名貼到對話中並傳送，方便專員核對您的預約。'
        : '已收到您的諮詢，請保留預約編號。';
    $('receipt').hidden = false;
    $('start-caption').textContent = '查看預約結果';
    if ($('registration-panel').hidden) return;
    $('receipt').focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || form.hidden || $('registration-panel').hidden) return;
    if (!validate()) return;
    const fields = Object.fromEntries(new FormData(form));
    sending = true;
    submit.disabled = true;
    for (const input of inputs) input.disabled = true;
    caption.textContent = '正在送出…';
    try {
      submissionId ||= crypto.randomUUID();
      await saveLead(fields, submissionId);
    } catch {
      sending = false;
      submit.disabled = false;
      for (const input of inputs) input.disabled = false;
      caption.textContent = '重新送出';
      form.querySelector('.actions').before(error);
      error.textContent = '暫時無法確認預約。您的資料仍在本頁，請稍後再試。';
      if (!$('registration-panel').hidden) error.focus();
      return;
    }
    showReceipt(fields.name);
    trackSavedLead();
  });
}
