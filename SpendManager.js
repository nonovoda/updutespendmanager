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
      '#' + ROOT_ID + '{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,calc(100vw - 24px));max-height:calc(100vh - 40px);overflow:auto;z-index:2147483647;background:#0f1715;color:#e8fff0;border:1px solid #2b433a;border-radius:14px;box-shadow:0 24px 60px rgba(0,0,0,.45);font:13px/1.4 Inter,Segoe UI,Arial,sans-serif;padding:14px;}' +
      '#' + ROOT_ID + ' *{box-sizing:border-box;}' +
      '#' + ROOT_ID + ' .r{display:flex;gap:8px;align-items:center;}' +
      '#' + ROOT_ID + ' .sp{justify-content:space-between;position:relative;padding-right:34px;}' +
      '#' + ROOT_ID + ' .t{font-size:32px;line-height:1.05;font-weight:800;color:#4dff8f;letter-spacing:.01em;}' +
      '#' + ROOT_ID + ' .m{color:#99b3a6;font-size:11px;margin-top:4px;}' +
      '#' + ROOT_ID + ' .x{position:absolute;top:0;right:0;background:transparent;border:0;color:#d3e8dc;padding:0;cursor:pointer;line-height:1;font-size:24px;font-weight:700;}' +
      '#' + ROOT_ID + ' label{display:block;margin:8px 0 4px;color:#c7e0d2;font-size:12px;}' +
      '#' + ROOT_ID + ' select,#' + ROOT_ID + ' input,#' + ROOT_ID + ' button:not(.x){width:100%;border-radius:9px;border:1px solid #2f4a40;background:#121f1b;color:#e8fff0;padding:9px;}' +
      '#' + ROOT_ID + ' select[multiple]{min-height:110px;}' +
      '#' + ROOT_ID + ' .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;}' +
      '#' + ROOT_ID + ' .btn{cursor:pointer;font-weight:700;}' +
      '#' + ROOT_ID + ' .btn-main{background:#4dff8f;color:#052012;border-color:#4dff8f;}' +
      '#' + ROOT_ID + ' .btn-copy{margin-top:8px;}' +
      '#' + ROOT_ID + ' .log{margin-top:10px;background:#0b1210;border:1px solid #22372f;border-radius:10px;padding:8px;max-height:180px;overflow:auto;font-size:12px;white-space:pre-wrap;}' +
      '#' + ROOT_ID + ' .ok{color:#9bff7d;}' +
      '#' + ROOT_ID + ' .err{color:#ff8f8f;}' +
      '#' + ROOT_ID + ' .note{margin-top:8px;color:#99b3a6;font-size:11px;}';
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
    row.textContent = text;
    el.appendChild(row);
    el.scrollTop = el.scrollHeight;
  }

  function sleep(ms) {
    return new Promise(function(resolve){ setTimeout(resolve, ms); });
  }

  injectStyles();

  const root = document.createElement('section');
  root.id = ROOT_ID;
  root.innerHTML = '' +
    '<div class="r sp"><div><div class="t">FB Spend Manager</div><div class="m">v ' + VERSION + '</div></div><button class="x" id="fbsm-close">×</button></div>' +
    '<label for="fbsm-date">Период</label>' +
    '<select id="fbsm-date"><option value="today" selected>Сегодня</option><option value="yesterday">Вчера</option><option value="last_3d">Последние 3 дня</option><option value="last_7d">Последние 7 дней</option><option value="manual">Своя дата / диапазон</option></select>' +
    '<div class="grid" id="fbsm-manual" style="display:none;margin-top:8px;"><input id="fbsm-since" type="date" /><input id="fbsm-until" type="date" /></div>' +
    '<label class="r" style="margin-top:10px;"><input id="fbsm-all" type="checkbox" checked style="width:auto;padding:0;margin:0;" /> Сканировать все аккаунты</label>' +
    '<label for="fbsm-accounts">Аккаунты (Ctrl/Cmd для мультивыбора)</label>' +
    '<select id="fbsm-accounts" multiple disabled></select>' +
    '<button id="fbsm-run" class="btn btn-main" style="margin-top:10px;">Запустить подсчёт</button>' +
    '<button id="fbsm-copy" class="btn btn-copy" disabled>Копировать результат</button>' +
    '<div id="fbsm-log" class="log"></div>' +
    '<div class="note">Безопасный режим: сканирование последовательно, с мягкой нагрузкой на API.</div>';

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
      log(el.log, 'Скопировано: ' + text, 'ok');
      el.copy.textContent = 'Результат скопирован';
      el.copy.style.background = '#2a5f41';
      el.copy.style.borderColor = '#4dff8f';
      el.copy.style.color = '#d9ffe9';
    } catch (_) {
      log(el.log, 'Не удалось скопировать в буфер обмена.', 'err');
      el.copy.textContent = 'Ошибка копирования';
    }
  };

  async function loadAccounts() {
    log(el.log, 'Загружаю список аккаунтов...');
    const list = await apiGetAll('me/adaccounts', { fields: 'name,account_id' });
    state.accounts = list;

    if (!list.length) {
      log(el.log, 'Аккаунты не найдены.', 'err');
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

    log(el.log, 'Доступно аккаунтов: ' + list.length, 'ok');
  }

  async function runReport() {
    const dateParams = buildDateParams(el.date.value, el.since.value, el.until.value);
    const selectedIds = new Set(Array.from(el.accounts.selectedOptions).map(function(o){ return o.value; }));
    const targets = el.all.checked ? state.accounts : state.accounts.filter(function(a){ return selectedIds.has(a.account_id); });

    if (!targets.length) {
      log(el.log, 'Выбери минимум один аккаунт или включи "Сканировать все".', 'err');
      return;
    }

    state.total = 0;
    el.run.disabled = true;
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
        log(el.log, name + ': $' + spend.toFixed(2), 'ok');
      } catch (err) {
        log(el.log, name + ': ошибка (' + (err && err.message ? err.message : 'unknown') + ')', 'err');
      }

      const pauseMs = 500 + Math.floor(Math.random() * 600);
      await sleep(pauseMs);
    }

    const took = ((Date.now() - started) / 1000).toFixed(1);
    const totalText = '$' + state.total.toFixed(2);
    log(el.log, 'ИТОГО: ' + totalText + ' (за ' + took + 'с)', 'ok');
    
    // Юмористические комментарии по итогу работы
    if (state.total <= 500) log(el.log, 'Слабенько... Сам не мог посчитать?');
    else if (state.total <= 1000) log(el.log, 'Всего лишь? Не заставляй меня краснеть за тебя!');
    else if (state.total <= 2000) log(el.log, 'Есть куда расти, не расслабляйся');
    else if (state.total <= 3000) log(el.log, 'Другое дело, уже не стыдно работать на тебя');
    else log(el.log, 'Ебать ты зверь! Надеюсь в плюс?');

    el.copy.textContent = 'Копировать результат (' + state.total.toFixed(2).replace('.', ',') + ')';
    el.copy.disabled = false;
    el.run.disabled = false;
  }

  el.run.onclick = function(){ runReport(); };

  loadAccounts().catch(function(err){
    log(el.log, 'Не удалось загрузить аккаунты: ' + (err && err.message ? err.message : 'unknown'), 'err');
  });
})();
