(() => {
  'use strict';
  // F's existing public project endpoint and publishable key.
  const SUPABASE_URL = 'https://xgjnmhedqwehxgwnlggo.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_p_Y0qsHy4W4cv5f--pprEg_5Bdq1-kt';
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
  const api = (local ? location.origin : SUPABASE_URL) + '/rest/v1/';
  const pages = new URLSearchParams(location.search).getAll('page');
  const page = pages[0];
  const $ = id => document.getElementById(id);
  const form = $('consultation');
  const submit = form.querySelector('button[type=submit]');

  function unavailable(retry) {
    document.title = retry ? '載入失敗' : '404 | Page Not Found';
    $('notice-title').textContent = retry ? '暫時無法載入' : '404';
    $('notice-description').textContent = retry ? '請檢查網路連線後再試一次。' : '找不到此頁面。';
    $('retry').hidden = !retry;
    $('retry').onclick = () => location.reload();
  }

  async function post(path, body) {
    const key = local ? 'preview-anon' : SUPABASE_KEY;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(api + path, {
        method: 'POST',
        headers: {
          apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json',
          ...(path === 'f_subsidy_leads' ? { Prefer: 'return=minimal' } : {})
        },
        body: JSON.stringify(body), signal: controller.signal
      });
      if (!response.ok) throw new Error('Request failed: ' + response.status);
      return response;
    } finally {
      clearTimeout(timer);
    }
  }

  function setMenu(open) {
    $('menu').setAttribute('aria-expanded', String(open));
    $('menu').setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
  }

  function setChat(open) {
    $('greeting').hidden = !open;
    $('chat').setAttribute('aria-expanded', String(open));
  }

  function navigation() {
    const items = Array.from($('nav').querySelectorAll('a'));
    const sections = items.map(a => $(a.hash.slice(1)));
    const onScroll = () => {
      const current = sections.filter(s => s.getBoundingClientRect().top <= 100).pop() || sections[0];
      items.forEach(a => {
        if (a.hash === '#' + current.id) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
      document.body.classList.toggle('in-form', $('5').getBoundingClientRect().top < innerHeight * .55);
      document.body.classList.toggle('editing', form.getBoundingClientRect().top < 54 && !form.hidden);
    };
    $('menu').onclick = () => setMenu($('menu').getAttribute('aria-expanded') !== 'true');
    $('chat').onclick = () => setChat($('greeting').hidden);
    document.addEventListener('click', event => {
      if (!event.target.closest('#menu')) setMenu(false);
      if (!event.target.closest('.support') || event.target.closest('a')) setChat(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') { setChat(false); setMenu(false); }
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    function followHash() {
      const id = location.hash.replace(/^#_?/, '');
      if (id === '1') window.scrollTo({ top: 0 });
      else if (/^[2-5]$/.test(id)) $(id).scrollIntoView({ block: 'start' });
    }
    window.addEventListener('hashchange', followHash);
    followHash();
    onScroll();
    requestAnimationFrame(() => document.documentElement.classList.add('ready'));
  }

  function setupEvents(config) {
    if (local || !Array.isArray(config.pixel_ids)) return;
    const ids = new Set();
    for (const setting of config.pixel_ids) {
      const item = typeof setting === 'string' ? { id: setting } : setting;
      if (!item || item.enabled === false || (item.platform && item.platform !== 'facebook')) continue;
      const id = String(item.id).trim();
      if (/^\d+$/.test(id)) ids.add(id);
    }
    if (!ids.size) return;
    const fbq = window.fbq = function (...args) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    };
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';
    window._fbq = fbq;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
    // Do not pass form fields or enable automatic event detection.
    for (const id of ids) {
      fbq('set', 'autoConfig', false, id);
      fbq('init', id);
    }
    fbq('track', 'PageView');
  }

  function contactLink(config) {
    const id = String(config.line_id || '').trim();
    try {
      const link = new URL(config.line_url);
      if (link.protocol === 'https:' && ['lin.ee', 'line.me'].includes(link.hostname) &&
          !link.username && !link.password && !link.port && link.pathname !== '/') {
        if (link.hostname === 'line.me' && /^\/R\/ti\/p\/@[\w.-]+\/?$/i.test(link.pathname)) {
          link.pathname = link.pathname.replace('@', '%40');
        }
        return link.href;
      }
    } catch { /* A Page can have only a LINE ID configured. */ }
    return /^@[\w.-]+$/.test(id) ? 'https://line.me/R/ti/p/' + encodeURIComponent(id) : '';
  }

  function receipt(config, id) {
    form.hidden = true;
    $('receipt').hidden = false;
    $('reference').textContent = '預約編號 F-' + id.slice(0, 8).toUpperCase();
    const url = local ? '' : contactLink(config);
    if (url) {
      $('line').href = url;
      $('line').hidden = false;
    }
    if (config.line_id && !local) {
      $('line-id').textContent = 'LINE ID：' + config.line_id;
      $('line-id').hidden = false;
    }
    $('next').textContent = local ? '本機預覽已送達測試後台，未發送至正式網站或 LINE。'
      : url || config.line_id ? '請主動加入專員 LINE，傳送預約編號以便接續諮詢。' : '您的諮詢已送達，請保留預約編號。';
    $('receipt').focus({ preventScroll: true });
    $('5').scrollIntoView({ block: 'start' });
  }

  function saveLead(fields, id) {
    const record = {
      id, page_slug: page, apply_type: 'SBIR 補助諮詢',
      name: fields.name, phone: fields.phone, line_id: fields.line_id,
      warning_account: fields.warning_account,
      apply_amount: '', age: '', residence: '', id_number: '', payout_bank: '',
      source_url: location.origin + location.pathname + '?page=' + page,
      user_agent: navigator.userAgent, status: 'new'
    };
    if (page === 'main') {
      // The existing SBIR table stores the customer's response in message.
      // This version has a selected purpose in place of the free-text field.
      record.message = '申請用途：' + fields.apply_purpose;
      record.apply_amount = fields.apply_amount;
    } else {
      record.message = fields.message;
    }
    return post('f_subsidy_leads', record);
  }

  function trackSavedLead() {
    if (!local && typeof window.fbq === 'function') {
      window.fbq('track', 'Lead', { page_slug: page });
      window.fbq('track', 'CompleteRegistration');
    }
  }

  function setupForm(config) {
    let sending = false;
    let submissionId;
    form.addEventListener('input', event => {
      event.target.setCustomValidity('');
      $('error').textContent = '';
      if (!sending) submissionId = undefined;
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (sending || form.hidden) return;
      const fields = Object.fromEntries(new FormData(form));
      for (const key of ['name','phone','message','line_id']) {
        if (!fields[key]?.trim()) {
          form.elements.namedItem(key).setCustomValidity('此欄位不可留白。');
          form.reportValidity();
          return;
        }
      }
      sending = true;
      submit.disabled = true;
      submit.textContent = '正在送出…';
      $('error').textContent = '';
      try {
        submissionId ||= crypto.randomUUID();
        await saveLead(fields, submissionId);
      } catch {
        $('error').textContent = '暫時無法確認預約。已保留您填寫的內容，請稍後再試。';
        submit.disabled = false;
        submit.textContent = '聯絡賴試算';
        sending = false;
        return;
      }
      form.reset();
      receipt(config, submissionId);
      trackSavedLead();
    });
  }

  async function start() {
    if (pages.length !== 1 || !/^(main|page[1-9][0-9]*)$/.test(page)) return unavailable(false);
    let config;
    try {
      const result = await post('rpc/get_f_page_config', { target_slug: page });
      config = await result.json();
    } catch {
      return unavailable(true);
    }
    if (!config?.active || config.slug !== page) return unavailable(false);
    if (page === 'main') {
      if (typeof mountRegistration !== 'function') return unavailable(true);
      mountRegistration(form, {
        saveLead, trackSavedLead, local,
        lineURL: local ? '' : contactLink(config),
        lineId: local ? '' : String(config.line_id || '').trim()
      });
    } else {
      setupForm(config);
    }
    $('notice').hidden = true;
    $('site').hidden = false;
    if (page !== 'main') navigation();
    setupEvents(config);
  }
  start();
})();
