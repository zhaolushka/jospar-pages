/* ЭКРАН ВХОДА. В MVP — демо-аккаунты без пароля; в продакшене — учётная запись школы. */
window.DDC = window.DDC || {};
DDC.login = (function () {
  const U = DDC.ui;
  const ROLE = {
    methodist: ['Методист / руководитель МО', 'Трудные темы, сравнение учебников, рассмотрение КТП', 'trend'],
    teacher: ['Учитель', 'Мой класс и обновление КТП в Word', 'doc'],
    zdur: ['Завуч (ЗДУР)', 'Согласование КТП и сводка по школе', 'shield']
  };
  function landing(el) {
    const B = DDC.BRAND;
    const steps = [['upload', 'Методист загружает диагностику', 'Входная и итоговая диагностика по кодам учебных целей — обычный файл из Excel.'],
      ['target', 'Платформа находит трудные темы', 'Процент освоения по каждой цели, число учеников, динамика по годам и сравнение двух учебников.'],
      ['doc', 'Учитель получает обновлённый КТП', 'Загружает свой ҚТЖ в Word — платформа предлагает отдать часы повторения трудным темам. Каждую правку учитель принимает сам.']];
    const roles = [['doc', 'Учителю', ['Видит, какие темы класс не освоил', 'Получает готовый КТП в той же форме Word', 'Решает сам по каждой правке']],
      ['trend', 'Методисту', ['Трудные темы по всей школе', 'Какой учебник объясняет тему лучше', 'Рассматривает КТП учителей']],
      ['shield', 'Завучу', ['Согласует КТП в один клик', 'Видит журнал решений', 'Сводка по школе']]];
    el.innerHTML = `<div class="lp">
      <header class="lp-top"><div class="brand" style="padding:0">${U.logo(36)}<b>${U.wordmark(20)}</b></div>
        <nav><a href="#how" data-scroll="how">Как это работает</a><a href="#for" data-scroll="for">Для кого</a></nav><div class="sp"></div>
        ${DDC.i18n.toggle()}<button class="btn" data-go="login" type="button">Войти</button><button class="btn pri" data-go="register" type="button">Регистрация</button></header>
      <section class="lp-hero">
        <div class="lp-txt"><span class="tag ac">Для школ Казахстана · пилот ${U.esc(DDC.SCHOOL.name)}</span>
          <h1>Находим трудные темы и&nbsp;обновляем КТП по&nbsp;данным диагностики</h1>
          <p class="lead">Jospar показывает, какие учебные цели ученики не освоили, и предлагает учителю перенести часы повторения на эти темы — не меняя учебник, общее число часов и контрольные.</p>
          <div class="row" style="margin-top:22px"><button class="btn pri big" data-go="login" type="button">Попробовать демо ${U.icon('arrow', 18)}</button><button class="btn big" data-scroll="how" type="button">Как это работает</button></div>
          <div class="lp-proof"><span>✓ Коды целей типовой программы</span><span>✓ КТП в Word: рус. и каз.</span><span>✓ Решает учитель</span></div></div>
        <div class="lp-shot"><div class="frame"><i></i><i></i><i></i></div><img src="assets/preview-dashboard.jpg" alt="Экран методиста: освоение целей и трудные темы">
          <img class="lp-card" src="assets/preview-change.jpg" alt="Предложение: урок повторения переносится на трудную тему"><div class="lp-persona">${U.persona(250)}</div></div>
      </section>
      <section class="lp-fact"><div class="big">48,6%</div><p>четвероклассников по стране справились с заданием на сравнение дробей — худший результат МОДО-2025. Такие темы нужно находить в каждой школе и давать на них время.</p></section>
      <section id="how" class="lp-sec"><h2>Как это работает</h2><div class="lp-steps">${steps.map((x, i) => `<div class="card"><div class="n">${i + 1}</div><div class="ico">${U.icon(x[0], 22)}</div><h3>${x[1]}</h3><p class="mut">${x[2]}</p></div>`).join('')}</div></section>
      <section id="for" class="lp-sec"><h2>Для кого</h2><div class="lp-steps">${roles.map(r => `<div class="card"><div class="ico">${U.icon(r[0], 22)}</div><h3>${r[1]}</h3>${r[2].map(t => `<div class="check"><i class="y">✓</i><div>${t}</div></div>`).join('')}</div>`).join('')}</div></section>
      <section class="lp-rules"><h2>Что платформа никогда не меняет</h2><div class="row" style="gap:10px;justify-content:center">${['Учебник', 'Общее число часов', 'Основные уроки', 'БЖБ и ТЖБ', 'Без решения учителя — ничего'].map(t => `<span class="pill">🔒 ${t}</span>`).join('')}</div></section>
      <section class="lp-cta"><h2>Посмотрите на своём КТП</h2><p>Демо-вход без регистрации: методист, учитель и завуч.</p><button class="btn lime big" data-go="login" type="button">Открыть демо ${U.icon('arrow', 18)}</button></section>
      <footer class="lp-foot">${U.wordmark(16)} <span class="mut small">· ${B.nameKz} · демо-версия для хакатона · результаты диагностики синтетические</span></footer></div>`;
    el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.go; err = ''; scrollTo(0, 0); DDC.app.refresh(); }));
    el.querySelectorAll('[data-scroll]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); document.getElementById(b.dataset.scroll).scrollIntoView({ behavior: 'smooth' }); }));
  }
  function render(el) {
    if (mode === 'landing') return landing(el);
    const db = DDC.db.get(); const B = DDC.BRAND;
    el.innerHTML = `<div class="login">
      <div class="l"><div class="brand" style="padding:0">${U.logo(46)}<div><b>${U.wordmark(26)}</b><small style="display:block;margin-top:4px">${B.nameKz} · ${B.tagline}</small></div></div>
        <div><h1>Данные диагностики → <em>понятный план</em> для трудных тем</h1>
        <p class="lead" style="margin-top:14px">Платформа находит учебные цели, которые ученики не освоили, сравнивает издания учебников в сопоставимых классах и предлагает учителю перенести часы повторения — в рамках правил школы.</p></div>
        <div class="row" style="gap:8px">${["По кодам целей, как МОДО", "Выборка рядом с каждой цифрой", "КТП в Word: рус. и каз.", "Решает учитель"].map(t => `<span class="tag line" style="font-size:13px;padding:6px 12px">${t}</span>`).join("")}</div>
        <div style="margin-top:auto;display:flex;align-items:flex-end;gap:10px;margin-bottom:-44px">${U.persona(300)}<div style="flex:1;padding-bottom:60px">${U.hero()}</div></div></div>
      <div class="r"><div style="position:absolute;top:28px;right:40px">${DDC.i18n.toggle()}</div><button class="btn ghost" data-go="landing" type="button" style="position:absolute;top:28px;left:48px;padding-left:0">← На главную</button><div><span class="tag ac">Пилот · ${U.esc(db.schools[0].name)}</span><h2 style="font-size:28px;margin-top:12px">Добро пожаловать в Jospar</h2><p class="mut" style="margin-top:6px">Войдите в свой аккаунт или зарегистрируйтесь. Кабинет откроется по вашей роли.</p></div>
        <div id="lgPanel">${panel(db)}</div>
        <p class="small mut" style="margin-top:4px">Все результаты диагностики в демо-версии — демонстрационные, не реальные данные школы.</p></div></div>`;
    bindPanel(el);
    el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { mode = 'landing'; DDC.app.refresh(); }));
  }
  let mode = 'landing'; let err = ''; let regRole = 'teacher'; let picked = []; let clsErr = '';
  const hash = async (pw, salt) => { try { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pw)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); } catch (e) { return 'x' + btoa(unescape(encodeURIComponent(salt + pw))); } };
  function panel(db) {
    const tabs = `<div class="tabs"><button type="button" class="${mode === 'login' ? 'on' : ''}" data-mode="login">Вход</button><button type="button" class="${mode === 'register' ? 'on' : ''}" data-mode="register">Регистрация</button></div>`;
    const e = err ? `<div class="note bad">${U.esc(err)}</div>` : '';
    if (mode === 'login') {
      const demo = r => db.users.find(u => u.role === r);
      return tabs + `<form class="form" id="lgForm" autocomplete="on">
        <label class="f">Email или логин<input type="text" id="lgEmail" autocomplete="username" placeholder="name@silkway.kz"></label>
        <label class="f">Пароль<input type="password" id="lgPass" autocomplete="current-password" placeholder="••••••••"></label>
        ${e}<button class="btn pri big" type="submit">Войти</button>
        <p class="small mut" style="text-align:center">Нет аккаунта? <a href="#" data-mode="register">Зарегистрируйтесь</a></p></form>
        <div class="demo-quick"><span class="small mut">Быстрый демо-вход для показа:</span>
          <div class="row" style="gap:8px">${[['methodist', 'Методист'], ['teacher', 'Учитель'], ['zdur', 'Завуч']].map(([r, t]) => `<button class="chip" type="button" data-user="${U.esc(demo(r).id)}">${t}</button>`).join('')}</div></div>`;
    }
    const classes = U.uniq(DDC.db.allRows(), 'cls');
    return tabs + `<form class="form" id="rgForm" autocomplete="on">
      <div class="f">Кто вы<div class="seg">${[['teacher', 'Учитель'], ['methodist', 'Методист / рук. МО'], ['zdur', 'Завуч']].map(([r, t]) => `<button type="button" data-role="${r}" class="${regRole === r ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <label class="f">Имя и фамилия<input type="text" id="rgName" autocomplete="name" placeholder="Например: Айгерим Сериккызы"></label>
      <label class="f">Email<input type="email" id="rgEmail" autocomplete="email" placeholder="name@silkway.kz"></label>
      <label class="f">Пароль<input type="password" id="rgPass" autocomplete="new-password" placeholder="не меньше 6 символов"></label>
      ${regRole === 'teacher' ? `<label class="f">Предмет<select id="rgSubj">${[["Математическая грамотность", ["Математика", "Алгебра", "Геометрия"]], ["Естественнонаучная грамотность", ["Естествознание", "Физика", "Химия", "Биология", "География"]], ["Читательская грамотность", ["Казахский язык", "Русский язык", "Казахская литература", "Русская литература", "Английский язык"]]].map(([g, l]) => `<optgroup label="${g}">${l.map(x => `<option>${x}</option>`).join("")}</optgroup>`).join("")}</select><div class="hint" style="margin-top:4px">Предметы сгруппированы по трём направлениям МОДО. Демо-данные есть только по математике.</div></label>
      <div class="f">Мои классы <span class="mut" style="font-weight:500">— впишите класс и нажмите «Добавить»</span>
        <div class="row" style="margin-top:6px;flex-wrap:nowrap"><input type="text" id="rgCls" placeholder="например: 5А, 7Ә, 9Ғ" style="flex:1"><button class="btn" id="rgAdd" type="button">Добавить</button></div>
        ${clsErr ? `<div class="small" style="color:var(--bad);margin-top:4px">${U.esc(clsErr)}</div>` : ''}
        <div class="small mut" style="margin-top:8px">Классы с данными в базе школы: ${classes.map(c => `<button type="button" class="linkbtn" data-pick="${U.esc(c)}">${U.esc(c)}</button>`).join(' ')}</div>
        <div class="picked">${picked.length ? picked.map(c => `<span class="tag ac">${U.esc(c)} <button type="button" data-unpick="${U.esc(c)}" aria-label="Убрать ${U.esc(c)}">×</button></span>`).join('') : '<span class="small mut">Классы не выбраны</span>'}</div></div>` : ''}
      ${e}<button class="btn pri big" type="submit">Создать аккаунт</button>
      <p class="small mut" style="text-align:center">Уже есть аккаунт? <a href="#" data-mode="login">Войдите</a></p>
      <p class="small mut">Демо-версия: аккаунт хранится только в этом браузере. В рабочей версии — вход через учётную запись школы, роль и классы подтверждает администратор.</p></form>`;
  }
  function bindPanel(root) {
    root.querySelectorAll('[data-user]').forEach(b => b.addEventListener('click', () => { DDC.db.login(b.dataset.user); mode = 'landing'; location.hash = ''; DDC.app.refresh(); }));
    root.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); mode = b.dataset.mode; err = ''; rerender(root); }));
    root.querySelectorAll('[data-role]').forEach(b => b.addEventListener('click', () => { regRole = b.dataset.role; rerender(root, true); }));
    const addCls = raw => {
      const v = String(raw || '').replace(/\s+/g, '').toUpperCase();
      if (!v) return;
      if (!/^(1[01]|[1-9])[A-ZА-ЯЁӘҒҚҢӨҰҮҺІ]{1,2}$/.test(v)) { clsErr = 'Класс пишется как цифра и буква: 5А, 7Ә, 10Б.'; return rerender(root, true); }
      clsErr = ''; if (!picked.includes(v)) picked = [...picked, v].sort((a, b) => parseInt(a) - parseInt(b) || a.localeCompare(b));
      rerender(root, true); const j = root.querySelector('#rgCls'); if (j) { j.value = ''; j.focus(); }
    };
    const add = root.querySelector('#rgAdd'); if (add) add.addEventListener('click', () => addCls(root.querySelector('#rgCls').value));
    const ci = root.querySelector('#rgCls'); if (ci) ci.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addCls(ci.value); } });
    root.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => addCls(b.dataset.pick)));
    root.querySelectorAll('[data-unpick]').forEach(b => b.addEventListener('click', () => { picked = picked.filter(x => x !== b.dataset.unpick); rerender(root, true); }));
    const lf = root.querySelector('#lgForm');
    if (lf) lf.addEventListener('submit', async ev => {
      ev.preventDefault(); const em = root.querySelector('#lgEmail').value.trim().toLowerCase(), pw = root.querySelector('#lgPass').value;
      const u = DDC.db.get().users.find(x => (x.email || '').toLowerCase() === em || (x.login || '').toLowerCase() === em);
      if (!em || !pw) { err = 'Введите email и пароль.'; return rerender(root); }
      if (!u || !u.pass || u.pass !== await hash(pw, u.id)) { err = 'Неверный email или пароль.'; return rerender(root); }
      DDC.db.login(u.id); mode = 'landing'; location.hash = ''; DDC.app.refresh();
    });
    const rf = root.querySelector('#rgForm');
    if (rf) rf.addEventListener('submit', async ev => {
      ev.preventDefault();
      const name = root.querySelector('#rgName').value.trim(), email = root.querySelector('#rgEmail').value.trim().toLowerCase(), pw = root.querySelector('#rgPass').value;
      const pend = root.querySelector('#rgCls'); if (pend && pend.value.trim()) { addCls(pend.value); if (clsErr) return; }
      const cls = picked.slice();
      if (!name) { err = 'Введите имя и фамилию.'; return rerender(root, true); }
      if (!/^\S+@\S+\.\S+$/.test(email)) { err = 'Введите корректный email.'; return rerender(root, true); }
      if (DDC.db.get().users.some(x => (x.email || '') === email)) { err = 'Такой email уже зарегистрирован — войдите.'; return rerender(root, true); }
      if (pw.length < 6) { err = 'Пароль — не меньше 6 символов.'; return rerender(root, true); }
      if (regRole === 'teacher' && !cls.length) { err = 'Выберите хотя бы один класс.'; return rerender(root, true); }
      const id = 'u-' + regRole + '-' + Date.now();
      const u = { id, schoolId: 'silkway', role: regRole, name, email, pass: await hash(pw, id) };
      if (regRole === 'teacher') Object.assign(u, { subject: root.querySelector('#rgSubj').value, cls: cls[0], classes: cls });
      DDC.db.addUser(u); DDC.db.login(id); mode = 'landing'; picked = []; location.hash = ''; DDC.app.refresh();
    });
  }
  function rerender(root, keep) {
    const p = root.querySelector('#lgPanel');
    const vals = keep ? Object.fromEntries([...p.querySelectorAll('input[id],select[id]')].map(i => [i.id, i.value])) : {};
    const checked = keep ? [...p.querySelectorAll('[data-rgcls]:checked')].map(x => x.value) : [];
    p.innerHTML = panel(DDC.db.get()); DDC.i18n.apply(p);
    Object.entries(vals).forEach(([k, v]) => { const i = p.querySelector('#' + k); if (i) i.value = v; });
    p.querySelectorAll('[data-rgcls]').forEach(cb => { if (checked.includes(cb.value)) { cb.checked = true; cb.parentElement.classList.add('on'); } });
    bindPanel(root);
  }
  return { render, ROLE };
})();
