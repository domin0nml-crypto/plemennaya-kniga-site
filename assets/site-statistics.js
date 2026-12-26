/* Optional statistics on the public website. The two books have their own counters. */
(() => {
  'use strict';
  const origin = 'https://breedbook.ru';
  if (location.origin !== origin) return;
  const choiceKey = 'breedbook_site_statistics_v1';
  const settings = document.querySelector('[data-statistics-settings]');
  if (!settings) return;
  const page = location.pathname === '/index.html' ? '/' : location.pathname;
  const bookGoals = new Map([
    ['https://plemennaya-kniga-larisa.website.yandexcloud.net', 'site_open_cats'],
    ['https://plemennaya-kniga-dogs-larisa.website.yandexcloud.net', 'site_open_dogs']
  ]);
  const sources = [
    ['vk.com', 'vk'], ['vk.ru', 'vk'], ['t.me', 'telegram'], ['telegram.me', 'telegram'],
    ['max.ru', 'max'], ['facebook.com', 'facebook'], ['google.com', 'google'],
    ['google.ru', 'google'], ['yandex.ru', 'yandex'], ['ya.ru', 'yandex']
  ];
  const tags = new Map([['vk','vk'], ['vkontakte','vk'], ['tg','telegram'], ['telegram','telegram'],
    ['fb','facebook'], ['facebook','facebook'], ['max','max'], ['yandex','yandex'], ['google','google']]);
  let choice = readChoice();
  let frame, port, finishNavigation;
  let openedFromSettings = false;

  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(choiceKey));
      const value = saved?.choice;
      if (value === 'allow' && saved.scope !== 2) return null;
      return value === 'allow' || value === 'decline' ? value : null;
    } catch { return null; }
  }
  // Once per document. Do not retain activity while consent is absent.
  const observed = new Set();
  function record(name) {
    if (choice !== 'allow' || navigator.onLine === false || !port || observed.has(name)) return;
    port.postMessage(name);
    observed.add(name);
  }
  window.addEventListener('breedbook-pregnancy-calculated', () => record('site_pregnancy_calc'));
  window.addEventListener('gift-goal', event => {
    if (page === '/gift/' && ['gift_product','gift_checkout'].includes(event.detail)) record(event.detail);
  });
  function section() {
    if (choice !== 'allow' || navigator.onLine === false || !port) return;
    if (['/cats.html','/dogs.html'].includes(page) && location.hash === '#pro') record('site_pro_view');
    if ((page === '/' && location.hash === '#benefits') || (['/cats.html','/dogs.html'].includes(page) && location.hash === '#functions')) record('site_features');
  }
  window.addEventListener('hashchange', section);
  window.addEventListener('scroll', () => {
    if (choice !== 'allow' || navigator.onLine === false || !port || window.scrollY <= 0) return;
    const height = document.documentElement.scrollHeight;
    if (height <= window.innerHeight) return;
    const depth = (window.scrollY + window.innerHeight) / height;
    if (depth >= 0.5) record('site_scroll_50');
    if (depth >= 0.9) record('site_scroll_90');
  }, {passive:true});
  function campaign() {
    const params = new URLSearchParams(location.search);
    if (['utm_source','utm_medium','utm_campaign'].some(key => params.getAll(key).length !== 1)) return '';
    if (params.get('utm_source') !== 'yandex' || params.get('utm_medium') !== 'cpc') return '';
    const name = params.get('utm_campaign');
    return ['breedbook_search_717701607', 'breedbook_rsya_717710136', 'breedbook_rsya_717710155'].includes(name) ? name : '';
  }
  function source() {
    const tag = new URLSearchParams(location.search).get('utm_source');
    if (tag && tags.has(tag.toLowerCase())) return tags.get(tag.toLowerCase());
    try {
      const ref = new URL(document.referrer);
      if (ref.origin === origin) return ref.pathname;
      return sources.find(([domain]) => ref.hostname === domain || ref.hostname.endsWith('.' + domain))?.[1] || '';
    } catch { return ''; }
  }
  function stop() {
    port?.close();
    port = null;
    if (frame) {
      frame.onload = null;
      frame.remove();
      frame = null;
    }
  }
  function start() {
    if (frame || choice !== 'allow' || navigator.onLine === false || !window.MessageChannel) return;
    const channel = new MessageChannel();
    const next = document.createElement('iframe');
    next.hidden = true;
    next.title = 'Статистика сайта';
    next.tabIndex = -1;
    next.setAttribute('aria-hidden', 'true');
    next.setAttribute('sandbox', 'allow-same-origin allow-scripts');
    next.referrerPolicy = 'no-referrer';
    next.src = '/assets/statistics-frame.html';
    next.onload = () => {
      if (next === frame && choice === 'allow' && navigator.onLine !== false) {
        next.contentWindow.postMessage({type:'breedbook-site-visit', page, source:source(), campaign:campaign()}, origin, [channel.port2]);
        if (page === '/gift/') record('gift_view');
      }
    };
    frame = next;
    port = channel.port1;
    port.onmessage = event => { if (event.data === 'sent') finishNavigation?.(); };
    document.body.append(next);
    section();
  }

  const panel = document.createElement('aside');
  panel.id = 'site-statistics-choice';
  panel.className = 'site-statistics-panel';
  panel.setAttribute('aria-labelledby', 'site-statistics-title');
  panel.innerHTML = '<strong id="site-statistics-title">Разрешить статистику сайта?</strong>' +
    '<p>Яндекс Метрика учитывает источник и рекламную кампанию, прокрутку, интерес к функциям и Pro, чтение инструкций, использование калькулятора без дат и результатов и переходы в книги. С вашего разрешения Яндекс получит технические данные о посещении и сможет использовать cookie. <a href="/privacy.html#metrics">Подробнее о данных</a></p>' +
    '<p data-choice-status></p><div class="site-statistics-actions"><button type="button" data-allow>Разрешить статистику</button><button type="button" data-decline>Без статистики</button></div>';
  const allow = panel.querySelector('[data-allow]');
  function show(visible) {
    panel.hidden = !visible;
    settings.setAttribute('aria-expanded', String(visible));
    const status = panel.querySelector('[data-choice-status]');
    status.textContent = choice === 'allow' ? 'Сейчас статистика включена.' : choice === 'decline' ? 'Сейчас статистика выключена.' : '';
  }
  function apply() {
    if (choice === 'allow') start(); else stop();
    show(!choice);
  }
  function choose(value) {
    choice = value;
    try { localStorage.setItem(choiceKey, JSON.stringify({choice:value, scope:2, date:new Date().toISOString()})); } catch { if (value === 'decline') { try { localStorage.removeItem(choiceKey); } catch {} } }
    apply();
    if (openedFromSettings) settings.focus();
    openedFromSettings = false;
  }
  settings.hidden = false;
  settings.setAttribute('aria-controls', panel.id);
  settings.addEventListener('click', () => { openedFromSettings = true; show(true); allow.focus(); });
  allow.addEventListener('click', () => choose('allow'));
  panel.querySelector('[data-decline]').addEventListener('click', () => choose('decline'));
  document.body.append(panel);
  apply();

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link || event.defaultPrevented || !port || choice !== 'allow' || navigator.onLine === false) return;
    const goal = link.pathname === '/' && bookGoals.get(link.origin);
    if (!goal) return;
    port.postMessage(goal);
    if (event.button !== 0 || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey ||
        (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    event.preventDefault();
    if (finishNavigation) return;
    const timer = setTimeout(navigate, 250);
    function navigate() {
      if (!finishNavigation) return;
      finishNavigation = null;
      clearTimeout(timer);
      location.assign(link.href);
    }
    finishNavigation = navigate;
  });
  window.addEventListener('storage', event => {
    if (event.key === choiceKey || event.key === null) { choice = readChoice(); apply(); }
  });
  window.addEventListener('offline', stop);
  window.addEventListener('online', start);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', event => { if (event.persisted) { choice = readChoice(); apply(); } });
})();
