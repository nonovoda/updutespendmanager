(function(){
  const ROOT_ID = 'fbsm-ui-root';
  const STYLE_ID = 'fbsm-ui-style';
  const GRAPH_URL = 'https://adsmanager-graph.facebook.com/v23.0/';
  const VERSION = '2026.04.09';

  if (!location.hostname.includes('facebook.com')) {
    if (confirm('Скрипт работает только в FB Ads Manager. Перейти в Ads Manager?')) {
      location.href = 'https://www.facebook.com/adsmanager/manage/campaigns';
    }
    return;
  }

  const accessToken = window.__accessToken;
  if (!accessToken) {
    alert('Не удалось получить access token. Открой Ads Manager и попробуй снова.');
    return;
  }

  const existing = document.getElementById(ROOT_ID);
  if (existing) {
    existing.remove();
    return;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      ':root{--fbtool-z:2147483647;--fbtool-panel-bg:#0f1715;--fbtool-panel-text:#e8fff0;--fbtool-panel-border:#2b433a;--fbtool-panel-shadow:0 24px 60px rgba(0,0,0,.45);--fbtool-accent:#4dff8f;--fbtool-accent-muted:#99b3a6;--fbtool-accent-text:#052012;--fbtool-label:#c7e0d2;--fbtool-control-bg:#121f1b;--fbtool-control-border:#2f4a40;--fbtool-control-text:#e8fff0;--fbtool-log-bg:#0b1210;--fbtool-log-border:#22372f;--fbtool-success:#9bff7d;--fbtool-warning:#ffd27d;--fbtool-error:#ff8f8f;--fbtool-radius-control:9px;--fbtool-radius-log:10px;--fbtool-radius-modal:14px;--fbtool-space-panel:14px;--fbtool-space-control:9px;--fbtool-gap:8px;--fbtool-section:10px;--fbtool-width:min(420px,calc(100vw - 24px));--fbtool-maxh:calc(100vh - 40px);--fbtool-log-minh:120px;--fbtool-log-maxh:320px;--fbtool-loading-opacity:.72;--fbtool-disabled-opacity:.5;}' +
      '#' + ROOT_ID + '.fbtool{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:var(--fbtool-width);max-height:var(--fbtool-maxh);overflow:auto;z-index:var(--fbtool-z);background:var(--fbtool-panel-bg);color:var(--fbtool-panel-text);border:1px solid var(--fbtool-panel-border);border-radius:var(--fbtool-radius-modal);box-shadow:var(--fbtool-panel-shadow);padding:var(--fbtool-space-panel);font:13px/1.4 Inter,"Segoe UI",Arial,sans-serif;}' +
      '#' + ROOT_ID + '.fbtool,*{box-sizing:border-box;}' +
      '#' + ROOT_ID + ' .fbtool__header{position:relative;padding-right:34px;margin-bottom:var(--fbtool-section);}' +
      '#' + ROOT_ID + ' .fbtool__title{margin:0;color:var(--fbtool-accent);font-size:32px;line-height:1.05;font-weight:800;letter-spacing:.01em;}' +
      '#' + ROOT_ID + ' .fbtool__version,.fbtool__note{color:var(--fbtool-accent-muted);font-size:11px;}' +
      '#' + ROOT_ID + ' .fbtool__close{position:absolute;top:0;right:0;background:transparent;border:0;color:#d3e8dc;padding:0;cursor:pointer;line-height:1;font-size:24px;font-weight:700;}' +
      '#' + ROOT_ID + ' label{display:block;margin:8px 0 4px;color:var(--fbtool-label);font-size:12px;font-weight:500;}' +
      '#' + ROOT_ID + ' .fbtool select,#' + ROOT_ID + ' .fbtool input,#' + ROOT_ID + ' .fbtool button:not(.fbtool__close){width:100%;border-radius:var(--fbtool-radius-control);border:1px solid var(--fbtool-control-border);background:var(--fbtool-control-bg);color:var(--fbtool-control-text);padding:var(--fbtool-space-control);}' +
      '#' + ROOT_ID + ' .fbtool button:not(.fbtool__close){cursor:pointer;font-weight:700;}' +
      '#' + ROOT_ID + ' .fbtool button:not(.fbtool__close):hover{border-color:var(--fbtool-accent);}' +
      '#' + ROOT_ID + ' .fbtool button:not(.fbtool__close):disabled{opacity:var(--fbtool-disabled-opacity);cursor:not-allowed;}' +
      '#' + ROOT_ID + ' select[multiple]{min-height:110px;}' +
      '#' + ROOT_ID + ' .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;}' +
      '#' + ROOT_ID + ' .fbtool__btn--primary{background:var(--fbtool-accent);color:var(--fbtool-accent-text);border-color:var(--fbtool-accent);}' +
      '#' + ROOT_ID + ' .fbtool__btn--loading{opacity:var(--fbtool-loading-opacity)!important;cursor:not-allowed!important;}' +
      '#' + ROOT_ID + ' .fbtool__log{margin-top:10px;background:var(--fbtool-log-bg);border:1px solid var(--fbtool-log-border);border-radius:var(--fbtool-radius-log);padding:8px;min-height:var(--fbtool-log-minh);max-height:var(--fbtool-log-maxh);overflow:auto;font-size:12px;white-space:pre-wrap;}' +
      '#' + ROOT_ID + ' .fbtool__success{color:var(--fbtool-success);}' +
      '#' + ROOT_ID + ' .fbtool__warning{color:var(--fbtool-warning);}' +
      '#' + ROOT_ID + ' .fbtool__error{color:var(--fbtool-error);}';
    document.head.appendChild(style);
  }

  function makeDateISO(date) {
    const d = new Date(date);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function buildDateParams(mode, since, until) {
    const today = new Date();

    if (mode === 'today' || mode === 'yesterday') {
      return { date_preset: mode };
    }

    if (mode === 'last_3d' || mode === 'last_7d') {
      const days = mode === 'last_3d' ? 2 : 6;
      const start = new Date(today);
      start.setDate(today.getDate() - days);
      return { time_range: JSON.stringify({ since: makeDateISO(start), until: makeDateISO(today) }) };
    }

    const manualSince = since || makeDateISO(today);
    const manualUntil = until || manualSince;
    return { time_range: JSON.stringify({ since: manualSince, until: manualUntil }) };
  }

  async function fetchJSON(url, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(function(){ controller.abort(); }, timeoutMs || 20000);
    try {
      const res = await fetch(url, { credentials: 'include', signal: controller.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function apiGet(path, params) {
    const q = new URLSearchParams(params || {});
    q.set('access_token', accessToken);
    return fetchJSON(GRAPH_URL + path + '?' + q.toString(), 20000);
  }

  async function apiGetAll(path, params) {
    const first = await apiGet(path, params);
    let items = Array.isArray(first.data) ? first.data.slice() : [];
    let next = first.paging && first.paging.next;
    let pages = 0;

    while (next && pages < 100) {
      const page = await fetchJSON(next, 20000);
      if (Array.isArray(page.data)) items = items.concat(page.data);
      next = page.paging && page.paging.next;
      pages += 1;
    }

    return items;
  }

  function log(el, text, kind) {
    if (el.childElementCount > 250) {
      el.removeChild(el.firstElementChild);
    }
    const row = document.createElement('div');
    if (kind) row.className = kind;
    const ts = new Date().toTimeString().slice(0, 8);
    row.textContent = '[' + ts + '] ' + text;
    el.appendChild(row);
    el.scrollTop = el.scrollHeight;
  }

  function sleep(ms) {
    return new Promise(function(resolve){ setTimeout(resolve, ms); });
  }

  injectStyles();

  const root = document.createElement('section');
  root.id = ROOT_ID;
  root.className = 'fbtool';
  root.innerHTML = '' +
    '<div class="fbtool__header"><div class="fbtool__title">FB Spend Manager</div><div class="fbtool__version">v ' + VERSION + '</div><button class="fbtool__close" id="fbsm-close">×</button></div>' +
    '<label for="fbsm-date">Период</label>' +
    '<select id="fbsm-date"><option value="today" selected>Сегодня</option><option value="yesterday">Вчера</option><option value="last_3d">Последние 3 дня</option><option value="last_7d">Последние 7 дней</option><option value="manual">Своя дата / диапазон</option></select>' +
    '<div class="grid" id="fbsm-manual" style="display:none;margin-top:8px;"><input id="fbsm-since" type="date" /><input id="fbsm-until" type="date" /></div>' +
    '<label class="r" style="margin-top:10px;"><input id="fbsm-all" type="checkbox" checked style="width:auto;padding:0;margin:0;" /> Сканировать все аккаунты</label>' +
    '<label for="fbsm-accounts">Аккаунты (Ctrl/Cmd для мультивыбора)</label>' +
    '<select id="fbsm-accounts" multiple disabled></select>' +
    '<button id="fbsm-run" class="fbtool__btn--primary" style="margin-top:10px;">Запустить подсчёт</button>' +
    '<button id="fbsm-copy" style="margin-top:8px;" disabled>Копировать результат</button>' +
    '<div id="fbsm-log" class="fbtool__log"></div>' +
    '<div class="fbtool__note" style="margin-top:8px;">Безопасный режим: сканирование последовательно, с мягкой нагрузкой на API.</div>';

  document.body.appendChild(root);

  const el = {
    close: root.querySelector('#fbsm-close'),
    date: root.querySelector('#fbsm-date'),
    manual: root.querySelector('#fbsm-manual'),
    since: root.querySelector('#fbsm-since'),
    until: root.querySelector('#fbsm-until'),
    all: root.querySelector('#fbsm-all'),
    accounts: root.querySelector('#fbsm-accounts'),
    run: root.querySelector('#fbsm-run'),
    copy: root.querySelector('#fbsm-copy'),
    log: root.querySelector('#fbsm-log')
  };

  const state = { accounts: [], total: 0 };

  el.close.onclick = function(){ root.remove(); };
  el.date.onchange = function(){ el.manual.style.display = el.date.value === 'manual' ? 'grid' : 'none'; };
  el.all.onchange = function(){ el.accounts.disabled = el.all.checked; };

  el.copy.onclick = async function(){
    const text = Number(state.total || 0).toFixed(2).replace('.', ',');
    try {
      await navigator.clipboard.writeText(text);
      log(el.log, 'Скопировано: ' + text, 'fbtool__success');
      el.copy.textContent = 'Результат скопирован';
      el.copy.style.background = '#2a5f41';
      el.copy.style.borderColor = '#4dff8f';
      el.copy.style.color = '#d9ffe9';
    } catch (_) {
      log(el.log, 'Не удалось скопировать в буфер обмена.', 'fbtool__error');
      el.copy.textContent = 'Ошибка копирования';
    }
  };

  async function loadAccounts() {
    log(el.log, 'Загружаю список аккаунтов...');
    const list = await apiGetAll('me/adaccounts', { fields: 'name,account_id' });
    state.accounts = list;

    if (!list.length) {
      log(el.log, 'Аккаунты не найдены.', 'fbtool__error');
      return;
    }

    const fragment = document.createDocumentFragment();
    el.accounts.innerHTML = '';
    list.forEach(function(acc){
      const opt = document.createElement('option');
      opt.value = acc.account_id;
      opt.textContent = acc.name || ('act_' + acc.account_id);
      fragment.appendChild(opt);
    });
    el.accounts.appendChild(fragment);

    log(el.log, 'Доступно аккаунтов: ' + list.length, 'fbtool__success');
  }

  async function runReport() {
    const dateParams = buildDateParams(el.date.value, el.since.value, el.until.value);
    const selectedIds = new Set(Array.from(el.accounts.selectedOptions).map(function(o){ return o.value; }));
    const targets = el.all.checked ? state.accounts : state.accounts.filter(function(a){ return selectedIds.has(a.account_id); });

    if (!targets.length) {
      log(el.log, 'Выбери минимум один аккаунт или включи "Сканировать все".', 'fbtool__error');
      return;
    }

    state.total = 0;
    el.run.disabled = true;
    el.run.classList.add('fbtool__btn--loading');
    const runOriginal = el.run.textContent;
    el.run.textContent = 'Обработка...';
    el.copy.disabled = true;
    el.copy.textContent = 'Копировать результат';
    el.copy.style.background = '#121f1b';
    el.copy.style.borderColor = '#2f4a40';
    el.copy.style.color = '#e8fff0';
    el.log.innerHTML = '';

    log(el.log, 'Старт. Аккаунтов к сканированию: ' + targets.length);
    const started = Date.now();

    for (let i = 0; i < targets.length; i += 1) {
      const acc = targets[i];
      const name = acc.name || ('act_' + acc.account_id);
      log(el.log, '[' + (i + 1) + '/' + targets.length + '] ' + name + '...');

      try {
        const resp = await apiGet('act_' + acc.account_id + '/insights', Object.assign({ fields: 'spend', limit: '1' }, dateParams));
        const spend = Number(resp && resp.data && resp.data[0] ? resp.data[0].spend : 0) || 0;
        state.total += spend;
        log(el.log, name + ': $' + spend.toFixed(2), 'fbtool__success');
      } catch (err) {
        log(el.log, name + ': ошибка (' + (err && err.message ? err.message : 'unknown') + ')', 'fbtool__error');
      }

      const pauseMs = 500 + Math.floor(Math.random() * 600);
      await sleep(pauseMs);
    }

    const took = ((Date.now() - started) / 1000).toFixed(1);
    const totalText = '$' + state.total.toFixed(2);
    log(el.log, 'ИТОГО: ' + totalText + ' (за ' + took + 'с)', 'fbtool__success');
    
    // Юмористические комментарии по итогу работы
    if (state.total <= 500) log(el.log, 'Слабенько... Сам не мог посчитать?');
    else if (state.total <= 1000) log(el.log, 'Всего лишь? Не заставляй меня краснеть за тебя!');
    else if (state.total <= 2000) log(el.log, 'Есть куда расти, не расслабляйся');
    else if (state.total <= 3000) log(el.log, 'Другое дело, уже не стыдно работать на тебя');
    else log(el.log, 'Ебать ты зверь! Надеюсь в плюс?');

    el.copy.textContent = 'Копировать результат (' + state.total.toFixed(2).replace('.', ',') + ')';
    el.copy.disabled = false;
    el.run.disabled = false;
    el.run.classList.remove('fbtool__btn--loading');
    el.run.textContent = runOriginal;
  }

  el.run.onclick = function(){ runReport(); };

  loadAccounts().catch(function(err){
    log(el.log, 'Не удалось загрузить аккаунты: ' + (err && err.message ? err.message : 'unknown'), 'fbtool__error');
  });
})();
