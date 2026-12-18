/* ВХОД И РАЗДЕЛ «БАЗА ДАННЫХ». В MVP вход без пароля — демо-аккаунты.
   В продакшене здесь будет вход через учётную запись школы (сервер + проверка прав). */
window.DDC = window.DDC || {};
DDC.auth = (function () {
  const U = DDC.ui;
  const ROLE_NAME = { methodist: 'Методист / рук. МО', teacher: 'Учитель', zdur: 'Завуч (ЗДУР)' };
  const ROLE_DESC = { methodist: 'Данные, трудные темы, сравнение учебников, ограничения, рассмотрение КТП', teacher: 'Загрузка ҚТЖ/КТП в Word и обновлённый план', zdur: 'Согласование КТП и сводка по школе' };
  function renderLogin() {
    const db = DDC.db.get(); const school = db.schools[0];
    U.$('v-login').innerHTML = `<div class="login">
      <div class="lg-brand"><i><svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M4 18V9m5.3 9V5m5.4 13v-6M20 18V8" stroke="#c8e64c" stroke-width="2.4" stroke-linecap="round"/></svg></i>
        <div><b>${U.esc(school.name)}</b><span>Data-Driven Curriculum</span></div></div>
      <h1>Вход в платформу</h1>
      <p class="mut">Выберите роль. У каждой роли свой кабинет, но одна база данных школы.</p>
      <div class="roles">
        ${db.users.map(u => `<button class="rolecard" data-user="${U.esc(u.id)}" type="button">
          <span class="ic">${u.role === 'zdur' ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M5 12l4 4 10-10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : u.role === 'methodist' ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M4 19V10m5 9V5m5 14v-7m5 7V8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M6 3h9l4 4v14H6z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 12h7M9 16h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'}</span>
          <b>${ROLE_NAME[u.role]}</b>
          <span class="mut">${U.esc(u.name)}</span>
          <small>${ROLE_DESC[u.role]}</small>
          <em>Войти →</em></button>`).join('')}
      </div>
      <p class="mut" style="margin-top:18px">Демо-аккаунты без пароля (MVP). Все данные — демонстрационные, не реальные данные школы.</p>
    </div>`;
    U.$('v-login').querySelectorAll('[data-user]').forEach(b => b.addEventListener('click', () => {
      DDC.db.login(b.dataset.user);
      const u = DDC.db.session();
      location.hash = u.role === 'teacher' ? 't-ktp' : u.role === 'zdur' ? 'z-wait' : 'intro';
      DDC.app.refresh();
    }));
  }

  function renderDb() {
    const db = DDC.db.get();
    const tbl = (title, desc, head, rows) => `<div class="card"><div class="row"><h3>${title}</h3><div class="sp"></div><span class="tag t-ac">${rows.length} записей</span></div><p class="mut">${desc}</p>
      <div class="tbl" style="margin-top:8px;max-height:260px"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${head.length}" class="mut">Пусто</td></tr>`}</tbody></table></div></div>`;
    const sample = DDC.db.allRows().slice(0, 12);
    U.$('v-m-db').innerHTML = `<div class="note info">Единая база школы. Сейчас хранится в браузере (MVP); структура таблиц та же, что будет на сервере.</div>
    <div class="grid g2" style="margin-top:12px;align-items:start">
      ${tbl('schools — школы', 'Пилот на одной школе.', ['id', 'Название', 'Тип'], db.schools.map(s => [U.esc(s.id), U.esc(s.name), U.esc(s.type)]))}
      ${tbl('users — пользователи', 'Роли определяют, какой кабинет открывается.', ['id', 'Роль', 'Имя'], db.users.map(u => [U.esc(u.id), ROLE_NAME[u.role], U.esc(u.name)]))}
      ${tbl('datasets — наборы диагностики', 'Ежегодные результаты, загруженные методистом.', ['Набор', 'Год', 'Записей', 'Источник'], db.datasets.map(d => [U.esc(d.name), U.esc(d.year), d.rows.length, d.demo ? 'демо' : 'загружено']))}
      ${tbl('constraints — ограничения', 'Задаёт методист, учитывает расчёт учителя.', ['Параметр', 'Значение'], [['Закреплённые цели', U.esc(db.constraints.lockedGoals.join(', ') || '—')], ['Закреплённые уроки', U.esc(db.constraints.lockedLessonNos.join(', ') || '—')], ['Лимит переноса', db.constraints.maxMovedHours + ' ч'], ['Годы для расчёта', U.esc(db.constraints.useYears === 'all' ? 'все' : db.constraints.useYears)]])}
      ${tbl('ktp_history — КТП учителей', 'Пишется, когда учитель применяет решения. Статус меняется при согласовании.', ['Когда', 'Класс', 'Учебник', 'Правок', 'Статус'], db.ktpHistory.map(h => [new Date(h.at).toLocaleString('ru-RU'), U.esc(h.cls), U.esc(h.textbook), h.changes.length, U.statusTag2(h.status)]))}
      ${tbl('results — результаты (первые 12)', 'Одна строка — один ученик по одной цели.', ['Год', 'Ученик', 'Класс', 'Язык', 'Учебник', 'Цель', 'Вход', 'Итог'], sample.map(r => [U.esc(r.year), U.esc(r.studentId), U.esc(r.cls), U.esc(r.lang), U.esc(r.textbook), U.esc(r.goal), r.pre, r.post]))}
    </div>`;
  }

  function renderHistory() {
    const h = DDC.db.get().ktpHistory;
    U.$('v-t-hist').innerHTML = `<div class="card"><h3>Мои подтверждённые КТП</h3><p class="mut">Каждый раз, когда вы подтверждаете и скачиваете план, запись попадает в базу школы — методист её видит.</p>
      <div class="tbl" style="margin-top:8px"><table><thead><tr><th>Когда</th><th>Класс</th><th>Учебник</th><th>Изменений</th></tr></thead><tbody>
      ${h.map(x => `<tr><td>${new Date(x.at).toLocaleString('ru-RU')}</td><td>${U.esc(x.cls)}</td><td>${U.esc(x.textbook)}</td><td>${x.changes}</td></tr>`).join('') || '<tr><td colspan="4" class="mut">Пока нет подтверждённых КТП.</td></tr>'}
      </tbody></table></div></div>`;
  }
  return { renderLogin, renderDb, renderHistory };
})();
