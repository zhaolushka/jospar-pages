/* Каркас приложения: вход → боковое меню роли → страница. */
window.DDC = window.DDC || {};
DDC.app = (function () {
  const U = DDC.ui, M = DDC.methodist, T = DDC.teacher, A = DDC.approvals;
  // id, пункт меню, иконка, заголовок, подзаголовок, рендер(el, head)
  const MENU = {
    methodist: [
      ['Аналитика'],
      ['overview', 'Обзор школы', 'home', 'Обзор школы', 'Освоение учебных целей по итогам диагностики: где трудные темы и как они меняются.', M.overview],
      ['goals', 'Учебные цели', 'target', 'Учебные цели', 'Подробно по каждой цели: классы, распределение баллов, учебники.', M.goals],
      ['editions', 'Учебники', 'book', 'Сравнение учебников', 'Какое издание лучше объясняет тему — в сопоставимых классах.', M.editions],
      ['КТП'],
      ['review', 'КТП учителей', 'inbox', 'КТП учителей', 'Планы с принятыми правками. Отметьте «Рассмотрено МО» или верните с комментарием.', (el, h) => A.render(el, h)],
      ['Настройки'],
      ['data', 'Данные', 'db', 'Данные диагностики', 'Загрузка результатов и база школы.', M.data],
      ['limits', 'Ограничения', 'lock', 'Ограничения', 'Что нельзя менять в планах учителей.', M.limits]
    ],
    teacher: [
      ['Учитель'],
      ['home', 'Мой класс', 'home', 'Мой класс', 'Как класс освоил учебные цели по сравнению со школой.', T.home],
      ['ktp', 'Обновить КТП', 'upload', 'Обновить КТП', 'Загрузите годовой КТП — платформа предложит, какие уроки повторения отдать трудным темам.', T.ktp],
      ['my', 'Мои КТП', 'folder', 'Мои КТП', 'Сохранённые планы и статус согласования.', T.list]
    ],
    zdur: [
      ['Согласование'],
      ['wait', 'На согласовании', 'inbox', 'КТП на согласовании', 'Планы, которые уже рассмотрел МО.', (el, h) => A.render(el, h)],
      ['done', 'Решения', 'check', 'Рассмотренные КТП', 'История решений с журналом действий.', (el, h) => A.render(el, h, 'done')],
      ['Аналитика'],
      ['overview', 'Обзор школы', 'home', 'Обзор школы', 'Освоение учебных целей по итогам диагностики.', M.overview],
      ['editions', 'Учебники', 'book', 'Сравнение учебников', 'Какое издание лучше объясняет тему.', M.editions]
    ]
  };
  const ROLE_NAME = { methodist: 'методист · рук. МО', teacher: 'учитель', zdur: 'завуч (ЗДУР)' };

  function route() {
    const root = U.$('app'); const user = DDC.db.session();
    if (!user) { DDC.login.render(root); DDC.i18n.apply(root); DDC.i18n.bind(root); return; }
    const items = MENU[user.role].filter(x => x.length > 1);
    const h = location.hash.slice(1);
    const cur = items.find(x => x[0] === h) || items[0];
    if (h !== cur[0]) history.replaceState(null, '', '#' + cur[0]);
    const badge = id => { const n = id === 'review' ? A.pending('methodist') : id === 'wait' ? A.pending('zdur') : 0; return n ? `<span class="cnt">${n}</span>` : ''; };
    root.innerHTML = `<div class="shell"><aside class="side">
        <div class="brand">${U.logo(40)}<div><b>${U.wordmark(18, '#111111', '#ffc857')}</b><small style="display:block;margin-top:3px">${U.esc(DDC.SCHOOL.name)} · пилот</small></div></div>
        ${MENU[user.role].map(x => x.length === 1 ? `<div class="menu-lbl">${x[0]}</div>` : `<a class="mi ${x === cur ? 'on' : ''}" href="#${x[0]}">${U.icon(x[2], 19)}${x[1]}${badge(x[0])}</a>`).join('')}
        <div class="side-foot">${DDC.i18n.toggle(true)}<div class="db-pill" id="dbPill"></div>${DDC.db.hasDemo() ? '<div class="demo-pill"><b>Демо-режим.</b> Результаты синтетические, не реальные данные школы.</div>' : ''}
          <div class="me"><span class="av">${U.esc(user.name.trim()[0])}</span><div><b>${U.esc(user.name)}</b><small>${ROLE_NAME[user.role]}</small></div><button class="icon-btn" id="logout" type="button" title="Выйти" aria-label="Выйти">${U.icon('logout', 18)}</button></div></div>
      </aside>
      <main class="main"><div class="head ${cur[0] === 'overview' || cur[0] === 'home' ? 'hello' : ''}"><div><h1>${cur[0] === 'overview' || cur[0] === 'home' ? 'Здравствуйте!' : cur[3]}</h1><p>${cur[0] === 'overview' || cur[0] === 'home' ? cur[4] : cur[4]}</p></div><div class="sp"></div><div id="headR"></div></div><div id="page"></div></main></div>`;
    U.$('logout').addEventListener('click', () => { DDC.db.logout(); location.hash = ''; route(); });
    const head = html => { U.$('headR').innerHTML = html; };
    cur[5](U.$('page'), head);
    DDC.i18n.apply(root); DDC.i18n.bind(root);
  }
  addEventListener('hashchange', () => { route(); scrollTo(0, 0); });
  DDC.db.get(); route();
  return { refresh: route };
})();

/* статус базы данных в боковой панели */
(function () {
  const T = { cloud: ['ok', 'База в облаке · синхронизировано'], saving: ['busy', 'Сохраняем в облако…'], connecting: ['busy', 'Подключаемся к базе…'], local: ['', 'База хранится в этом браузере'], offline: ['warn', ''], error: ['warn', ''] };
  function paint() { const el = document.getElementById('dbPill'); if (!el) return; const c = DDC.db.cloud(); const t = T[c.status] || T.local; el.className = 'db-pill ' + t[0]; el.textContent = ''; const i = document.createElement('i'); el.appendChild(i); el.appendChild(document.createTextNode(c.note || t[1])); if (DDC.i18n && DDC.i18n.apply) DDC.i18n.apply(el); }
  DDC.db.onCloud(paint); new MutationObserver(() => { const el = document.getElementById('dbPill'); if (el && !el.firstChild) paint(); }).observe(document.body, { childList: true, subtree: true });
})();
