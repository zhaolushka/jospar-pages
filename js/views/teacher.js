/* КАБИНЕТ УЧИТЕЛЯ: Мой класс → Обновить КТП (4 шага) → Мои КТП.
   Ничего не меняется без решения учителя; при недостатке данных план не меняется. */
window.DDC = window.DDC || {};
DDC.teacher = (function () {
  const U = DDC.ui, E = DDC.engine, R = DDC.RULES;
  const tk = { cls: null, step: 1, ktp: null, prop: null, dec: {}, why: {}, how: {}, applied: null, savedId: null, showAll: false, msg: '' };
  const STEPS = ['Загрузка', 'Проверка', 'Предложение', 'Готово'];
  const codesOf = E.codesOf;
  const wiz = () => `<div class="wiz">${STEPS.map((s, i) => `<span class="${i + 1 === tk.step ? 'on' : i + 1 < tk.step ? 'done' : ''}"><i>${i + 1 < tk.step ? '✓' : i + 1}</i>${s}</span>`).join('')}</div>`;
  const typeTag = l => l.type === 'Повторение' ? '<span class="tag ac">повторение</span>' : l.type === 'Контрольная' ? `<span class="tag">${U.esc(l.kind || 'контрольная')}</span>` : '<span class="tag line">основной</span>';
  const me = () => DDC.db.session() || {};

  /* ================= МОЙ КЛАСС ================= */
  function home(el, head) {
    head('');
    const u = me(); const classes = u.classes || [u.cls || '5А']; if (!classes.includes(tk.cls)) tk.cls = classes[0]; const cls = tk.cls; const all = DDC.db.allRows();
    const mine = all.filter(r => r.cls === cls); const school = all;
    const mM = E.mastery(mine); const mS = Object.fromEntries(E.mastery(school).map(x => [x.code, x]));
    const shown = mM.filter(x => x.status !== 'insufficient').sort((a, b) => a.pc - b.pc);
    const hard = shown.filter(x => x.status === 'problem');
    const tb = mine[0] ? mine[0].textbook : '—', lang = mine[0] ? mine[0].lang : '—';
    const last = DDC.db.get().ktpHistory[0];
    const chips = classes.length > 1 ? `<div class="filters" style="margin-bottom:14px"><span class="mut small" style="margin-right:4px">Мои классы:</span>${classes.map(c => `<button class="chip ${c === cls ? 'on' : ''}" data-cls="${U.esc(c)}" type="button">${U.esc(c)}</button>`).join('')}</div>` : '';
    if (!mine.length) {
      el.innerHTML = chips + `<div class="banner"><div class="txt"><h2>Класс ${U.esc(cls)}</h2><p>По этому классу в базе школы пока нет результатов диагностики. Как только методист загрузит входную и итоговую диагностику, здесь появятся трудные темы класса. Загрузить КТП можно уже сейчас — без данных план не изменится.</p><div class="row" style="margin-top:16px"><a class="btn lime big" href="#ktp">${U.icon('upload', 18)} Обновить КТП</a></div></div><div class="art">${U.persona(230)}</div></div>`;
      el.querySelectorAll('[data-cls]').forEach(b => b.addEventListener('click', () => { tk.cls = b.dataset.cls; DDC.app.refresh(); })); return;
    }
    el.innerHTML = chips + `<div class="banner"><div class="txt"><h2>Класс ${U.esc(cls)} · ${U.esc(tb)} · ${U.esc(lang)} язык</h2>
        <p>${hard.length ? `По диагностике у класса <b>${U.plural(hard.length, 'трудная тема', 'трудные темы', 'трудных тем')}</b>. Загрузите годовой КТП — платформа предложит, какие уроки повторения отдать этим темам. Учебник, основные уроки, БЖБ и ТЖБ не меняются.` : 'Трудных тем с надёжными данными нет — план можно оставить как есть.'}</p>
        <div class="row" style="margin-top:16px"><a class="btn lime big" href="#ktp">${U.icon('upload', 18)} Обновить КТП</a>${last ? `<a class="btn big" href="#my">Мои КТП ${U.statusTag2(last.status)}</a>` : ''}</div></div><div class="art">${U.persona(230)}</div></div>
    <div class="grid g21 mt">
      <div class="card"><div class="card-h"><h2>Освоение целей: класс ${U.esc(cls)} и школа</h2><div class="sp"></div><span class="legend"><span><i style="background:#111111"></i>${U.esc(cls)}</span><span><i style="background:#d1d1d6"></i>Школа</span></span></div>
        <div class="card-sub">Доля учеников с итоговым баллом ≥ ${R.masteryThreshold}. Пунктир — граница трудной темы.</div>
        <div class="chart" style="height:${Math.max(280, shown.length * 40 + 40)}px"><canvas id="tGoals"></canvas></div></div>
      <div class="grid" style="align-content:start">
        <div class="card"><h2>Темы, где классу нужна помощь</h2>
          ${hard.length ? hard.map(x => `<div class="hard"><div class="pc num">${U.pct(x.pc)}<small>n = ${x.n}</small></div><div><b>${U.esc(x.code)} · ${U.esc(x.name)}</b><div class="small mut" style="margin-top:4px">в школе ${U.pct(mS[x.code] && mS[x.code].pc)} · ${x.low.length} уч. ниже порога</div></div></div>`).join('') : '<p class="mut" style="margin-top:8px">Нет.</p>'}</div>
        <div class="card"><h2>Что сделает платформа</h2>${['Прочитает ваш КТП/ҚТЖ в Word', 'Найдёт уроки повторения хорошо освоенных тем', 'Предложит отдать их трудным темам', 'Вы решаете по каждой правке', 'Выдаст КТП в той же форме Word'].map((t, i) => `<div class="check"><i class="y">${i + 1}</i><div>${t}</div></div>`).join('')}</div>
      </div></div>`;
    el.querySelectorAll('[data-cls]').forEach(b => b.addEventListener('click', () => { tk.cls = b.dataset.cls; DDC.app.refresh(); }));
    const S = shown;
    U.chart('tGoals', { type: 'bar', data: { labels: S.map(x => x.code), datasets: [
      { label: cls, data: S.map(x => Math.round(x.pc)), backgroundColor: '#111111', borderRadius: 5, barThickness: 13 },
      { label: 'Школа', data: S.map(x => mS[x.code] ? Math.round(mS[x.code].pc) : null), backgroundColor: '#d1d1d6', borderRadius: 5, barThickness: 13 }] },
      options: { indexAxis: 'y', layout: { padding: { top: 18 } }, scales: { x: { min: 0, max: 100, grid: U.grid, border: { display: false }, ticks: { callback: v => v + '%' } }, y: { grid: U.noGrid, ticks: { color: '#3a3a3c', font: { weight: '600' } } } },
        plugins: { tooltip: { callbacks: { title: i => S[i[0].dataIndex].code + ' · ' + S[i[0].dataIndex].name, label: i => ` ${i.dataset.label}: ${i.raw}%` } } } },
      plugins: [U.thresholdLine(R.problemBelowPct, R.problemBelowPct + '%', 'x')] });
  }

  /* ================= ОБНОВИТЬ КТП ================= */
  function context() {
    const c = DDC.db.get().constraints; const k = tk.ktp; const all = DDC.db.allRows();
    const rows = E.filterRows(all, { year: c.useYears, textbook: k.meta.textbook, lang: k.meta.lang }).filter(r => !k.meta.grade || r.grade === k.meta.grade);
    const editionFor = code => E.compareEditions(E.filterRows(all, { year: c.useYears }), code).verdict;
    return { rows, demo: rows.some(r => r.demo), constraints: c, explain: ch => DDC.ai.explainChange(ch, { textbook: k.meta.textbook, edition: editionFor(ch.to.code) }) };
  }

  function ktp(el, head) {
    head('');
    if (tk.step === 1) el.innerHTML = wiz() + `<div class="grid g21">
      <div class="card"><label class="drop" id="kdrop" for="kfile"><input type="file" id="kfile" accept=".docx"><div class="ic">${U.icon('upload', 28)}</div>
        <h2>Перетащите годовой КТП / ҚТЖ (.docx)</h2><span class="mut">или нажмите, чтобы выбрать файл · русская и казахская форма по приказу №130</span>
        <span class="small mut">Файл обрабатывается прямо в браузере и никуда не отправляется</span></label>
        ${tk.msg ? `<div class="note bad" style="margin-top:12px">${U.esc(tk.msg)}</div>` : ''}</div>
      <div class="card" style="display:flex;flex-direction:column;gap:12px"><div class="row">${U.icon('doc', 22)}<h2>Пример для показа</h2></div>
        <p class="small" style="color:var(--ink2)">Настоящая форма ҚТЖ: математика, 5 сынып, 2026–2027. 4 тоқсан, БЖБ и ТЖБ, 4 урока «қайталау» в конце года. Учебник Алдамуратова («Атамұра»).</p>
        <button class="btn pri" id="useDemo" type="button">Открыть пример</button>
        <div style="display:flex;gap:10px;align-items:center;margin-top:auto">${U.mascot(44)}<p class="small mut">Без вашего решения платформа ничего не меняет.</p></div></div></div>`;
    if (tk.step === 2) renderCheck(el);
    if (tk.step === 3) renderPropose(el);
    if (tk.step === 4) renderDone(el);
    bind(el);
  }

  function quarters(lessons, changes) {
    const qs = [...new Set(lessons.map(l => l.quarter))];
    return `<div class="quarters">${qs.map(q => { const L = lessons.filter(l => l.quarter === q);
      return `<button class="q" type="button" data-q="${U.esc(q)}" title="Открыть уроки четверти"><b>${U.esc((q || '').replace(/\s*\d+\s*сағат/i, '') || 'Четверть')}</b><small>${L.length} ур. · БЖБ/ТЖБ ${L.filter(l => l.type === 'Контрольная').length} · повт. ${L.filter(l => l.type === 'Повторение').length}</small>
        <div class="lessons">${L.map(l => `<i class="${changes && changes.has(l.no) ? 'c' : l.check ? 'x' : l.type === 'Повторение' ? 'r' : l.type === 'Контрольная' ? 'k' : ''}" title="№${l.no} ${U.esc(l.topic)}"></i>`).join('')}</div><span class="open">Открыть уроки →</span></button>`; }).join('')}</div>
      <div class="legend" style="margin-top:10px"><span><i style="background:#e5e5ea"></i>основной</span><span><i style="background:#86868b"></i>БЖБ/ТЖБ</span><span><i style="background:var(--ac)"></i>повторение</span><span><i style="background:var(--warn)"></i>проверьте</span>${changes ? '<span><i style="background:var(--edB)"></i>предложено изменить</span>' : ''}</div>`;
  }

  function quarterModal(q) {
    const L = tk.ktp.lessons.filter(l => l.quarter === q); const chg = new Map((tk.prop ? tk.prop.changes : []).map(c => [c.no, c]));
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="card-h"><h2>${U.esc((q || '').replace(/\s*\d+\s*сағат/i, ''))} · ${L.length} ур.</h2><div class="sp"></div><button class="btn" data-close type="button">Закрыть ✕</button></div>
      <div class="card-sub">Так уроки записаны в вашем документе. Жёлтым — строки без кода цели, оранжевым — предложенные изменения.</div>
      <div class="tbl" style="max-height:62vh"><table class="t"><thead><tr><th>№</th><th>Дата</th><th>Тема урока</th><th>Коды целей</th><th>Тип</th></tr></thead><tbody>
      ${L.map(l => `<tr class="${chg.has(l.no) ? 'chg' : l.check ? 'chk' : ''}"><td>${l.no}</td><td>${U.esc(l.date)}</td><td>${U.esc(l.topic)}${chg.has(l.no) ? `<br><b>→ ${U.esc(chg.get(l.no).after.topic)}</b>` : ''}</td><td>${U.esc(codesOf(l).join(', ') || '—')}</td><td>${typeTag(l)}</td></tr>`).join('')}</tbody></table></div></div>`;
    document.body.appendChild(m); DDC.i18n.apply(m);
    const close = () => m.remove(); m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) close(); });
    addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); removeEventListener('keydown', esc); } });
  }
  function renderCheck(el) {
    const k = tk.ktp; const all = DDC.db.allRows();
    const codes = new Set(k.lessons.flatMap(codesOf)); const toCheck = k.lessons.filter(l => l.check);
    const hours = k.lessons.reduce((s, l) => s + Number(l.hours), 0);
    const rows = tk.showAll ? k.lessons : toCheck;
    el.innerHTML = wiz() + `<div class="grid g4">
      <div class="card kpi"><div class="l">Уроков найдено</div><div class="v num">${k.lessons.length}</div><div class="d mut">${hours} ч в таблице</div></div>
      <div class="card kpi"><div class="l">Кодов целей</div><div class="v num">${codes.size}</div><div class="d mut">из столбца «Оқу мақсаттары»</div></div>
      <div class="card kpi"><div class="l">Уроков повторения</div><div class="v num">${k.lessons.filter(l => l.type === 'Повторение').length}</div><div class="d mut">только их можно менять</div></div>
      <div class="card kpi ${toCheck.length ? 'hl' : ''}"><div class="l">Требуют проверки</div><div class="v num" style="color:${toCheck.length ? 'var(--warn)' : 'var(--ok)'}">${toCheck.length}</div><div class="d mut">нет кода цели в документе</div></div></div>
    <div class="grid g21 mt" style="align-items:start">
      <div class="card"><h2>Год целиком</h2><div class="card-sub">Каждая полоска — урок. Нажмите на четверть, чтобы увидеть все её уроки.</div>${quarters(k.lessons)}</div>
      <div class="card"><h2>Данные документа</h2>
        <div class="grid" style="gap:10px;margin-top:10px">
          <label class="f">Класс<input type="text" id="mCls" value="${U.esc(k.meta.cls || (k.meta.grade ? k.meta.grade + 'А' : ''))}"></label>
          <label class="f">Язык обучения<select id="mLang">${U.options(U.uniq(all, 'lang'), k.meta.lang)}</select></label>
          <label class="f">Учебник в документе<input type="text" value="${U.esc(k.meta.textbookDoc || '—')}" readonly style="background:var(--soft)"></label>
          <div class="hint">${k.meta.textbookLine ? `Взято из строки над таблицей: «${U.esc(k.meta.textbookLine)}»` : 'В документе учебник не указан.'}</div>
          <label class="f">С каким учебником из базы школы сравнивать<select id="mTb">${U.options(U.uniq(all, 'textbook'), k.meta.textbook)}</select></label>
          <div class="hint">В демо-базе два учебника обезличены — «Издание А» и «Издание Б», у них синтетические результаты. В реальной школе здесь будут настоящие названия, например «Атамұра».</div>
          <label class="f">Учебный год<input type="text" id="mYear" value="${U.esc(k.meta.year)}"></label></div>
        ${(k.warnings || []).map(w => `<div class="note warn" style="margin-top:10px">${U.esc(w)}</div>`).join('')}</div></div>
    <div class="card mt"><div class="card-h"><h2>${tk.showAll ? 'Все уроки' : 'Строки, которые стоит проверить'}</h2><div class="sp"></div><button class="btn" id="toggleAll" type="button">${tk.showAll ? 'Только строки для проверки' : `Показать все ${k.lessons.length} уроков`}</button></div>
      <div class="note warn" style="margin-bottom:12px"><b>Что это за строки?</b> У этих уроков в столбце «Оқу мақсаттары» не написан код цели (например, 5.1.2.16). Без кода система не знает, к какой цели относится урок. Она попробовала подобрать цель по названию темы — проверьте и, если нужно, впишите код сами. Урок без кода просто не будет меняться.</div>
      <div class="tbl" style="max-height:${tk.showAll ? 460 : 320}px"><table class="t"><thead><tr><th>№ урока</th><th>Дата</th><th>Тема урока</th><th>Код цели</th><th>${tk.showAll ? 'Тип' : 'Что сделала система'}</th></tr></thead><tbody>
        ${rows.map(l => { const i = k.lessons.indexOf(l); const how = l.matchedBy === 'цель не найдена' ? '<span class="tag">не смогла подобрать — урок не изменится</span>' : '<span class="tag warn">подобрала по названию темы — проверьте</span>'; return `<tr class="${l.check ? 'chk' : ''}"><td>${l.no}</td><td>${U.esc(l.date)}</td><td>${U.esc(l.topic)}</td><td>${l.check ? `<input type="text" data-code="${i}" value="${U.esc(codesOf(l).join(', '))}" placeholder="5.1.2.…" style="width:120px">` : `<b>${U.esc(codesOf(l).join(', ') || '—')}</b>`}</td><td>${tk.showAll && !l.check ? typeTag(l) : l.check ? how : typeTag(l)}</td></tr>`; }).join('') || '<tr><td colspan="5" class="mut">Все строки распознаны.</td></tr>'}
      </tbody></table></div>
      <div class="row" style="margin-top:16px"><button class="btn" id="back1" type="button">← Другой файл</button><div class="sp"></div><button class="btn pri big" id="toPlan" type="button">Сопоставить с данными школы ${U.icon('arrow', 18)}</button></div></div>`;
  }

  function renderPropose(el) {
    const k = tk.ktp; const ctx = context();
    const mList = E.mastery(ctx.rows);
    if (!tk.prop) { tk.prop = E.propose(k, mList, ctx.constraints); tk.dec = {}; tk.why = {}; tk.how = {}; }
    const P = tk.prop; const decided = P.changes.filter(c => tk.dec[c.no]).length;
    const preview = E.apply(k, P, tk.dec, ctx.constraints);
    const chg = new Set(P.changes.filter(c => tk.dec[c.no] !== 'reject').map(c => c.no));
    el.innerHTML = wiz() + `<div class="card" style="display:flex;gap:18px;align-items:center">${U.mascot(60)}
      <div style="flex:1"><h2>${P.changes.length ? `Предлагаю ${U.plural(P.changes.length, 'изменение', 'изменения', 'изменений')}` : 'Изменений не предлагаю'}</h2><p style="margin-top:4px;color:var(--ink2)">${U.esc(DDC.ai.summary(P))}</p>
        <p class="small mut" style="margin-top:6px">Сравнено с ${new Set(ctx.rows.map(r => r.studentId)).size} учениками · ${U.esc(k.meta.textbook)} · ${U.esc(k.meta.lang)} язык ${ctx.demo ? '· <span class="tag warn">демонстрационные данные</span>' : ''}</p></div></div>
    ${P.notes.map(n => `<div class="note ${n.kind === 'warn' ? 'warn' : ''}" style="margin-top:12px">${U.esc(n.text)}</div>`).join('')}
    <div class="grid mt" style="grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);align-items:start">
      <div class="grid">
        ${P.changes.map(c => { const d = tk.dec[c.no]; return `<div class="card change ${d || ''}">
          <div class="row"><b>Урок №${c.no}</b><span class="mut">${U.esc(c.date)}</span><span class="tag ac">повторение</span><div class="sp"></div>${d === 'accept' ? '<span class="tag ok">✓ принято</span>' : d === 'reject' ? '<span class="tag">✕ отклонено</span>' : '<span class="tag warn">ждёт решения</span>'}</div>
          <div class="diff"><div class="was"><span>Было</span><b>${U.esc(c.before.topic)}</b><small>${U.esc(codesOf(c.before).join(', '))} · освоили ${U.pct(c.from.pc)} — тема хорошо усвоена</small></div>
            <div class="arrow">${U.icon('arrow', 22)}</div>
            <div class="now"><span>Станет</span><b>${U.esc(c.after.topic)}</b><small>${U.esc(c.to.code)} · освоили только ${U.pct(c.to.pc)} · ${c.to.low} уч. ниже порога</small></div></div>
          <div class="row"><button class="btn ${d === 'accept' ? 'pri' : ''}" data-acc="${c.no}" type="button">✓ Принять</button><button class="btn" data-rej="${c.no}" type="button">✕ Отклонить</button><button class="btn ghost" data-why="${c.no}" type="button">${U.icon('spark', 16)} Почему?</button>${DDC.METHODS && DDC.METHODS[c.to.code] ? `<button class="btn ghost" data-how="${c.no}" type="button">Как провести урок</button>` : ''}</div>
          ${tk.how && tk.how[c.no] ? DDC.methodsCard(c.to.code, true) : ''}${tk.why[c.no] ? `<div class="why" style="margin-top:12px">${U.esc(ctx.explain(c))}<small>${U.esc(DDC.ai.LABEL)}</small></div>` : ''}</div>`; }).join('') || '<div class="card empty">План остаётся без изменений — это тоже результат.</div>'}
        <div class="card"><h2>Где изменения в году</h2><div class="card-sub">Даты, порядок и часы уроков остаются прежними</div>${quarters(k.lessons, chg)}</div>
      </div>
      <div class="card sticky"><h2>Проверки</h2><div class="card-sub">Пересчитываются после каждого решения</div>
        ${preview.checks.map(c => `<div class="check"><i class="${c.ok ? 'y' : 'n'}">${c.ok ? '✓' : '✗'}</i><div><b>${U.esc(c.name)}</b><br><span class="mut small">${U.esc(c.detail)}</span></div></div>`).join('')}
        <div style="margin:14px 0 8px"><div class="row small"><span>Решено правок</span><div class="sp"></div><b>${decided} из ${P.changes.length}</b></div><div class="bar" style="margin-top:6px"><i style="width:${P.changes.length ? 100 * decided / P.changes.length : 100}%;background:var(--ac)"></i></div></div>
        <button class="btn pri big" id="applyBtn" type="button" style="width:100%"${decided === P.changes.length ? '' : ' disabled'}>Применить решения</button>
        <button class="btn ghost" id="back2" type="button" style="width:100%;margin-top:6px">← Назад к проверке</button></div></div>`;
  }

  function renderDone(el) {
    const a = tk.applied; const saved = tk.savedId && DDC.db.get().ktpHistory.find(x => x.id === tk.savedId);
    el.innerHTML = wiz() + `<div class="card success" style="background:linear-gradient(120deg,#efebff,#f7f3ff)">${U.mascot(76)}
      <div style="flex:1"><h2 style="font-size:22px">${a.accepted.length ? `Готово! Принято ${U.plural(a.accepted.length, 'изменение', 'изменения', 'изменений')}` : 'Готово! План без изменений'}</h2>
        <p style="margin-top:6px;color:var(--ink2)">${a.accepted.length ? 'В Word изменённые уроки выделены жёлтым, в «Ескерту / Примечание» — пометка, в конце — обоснование и проверки.' : 'Скачайте КТП — он останется в исходном виде.'}</p>
        <div class="row" style="margin-top:14px"><button class="btn pri big" id="dl" type="button">${U.icon('download', 18)} Скачать КТП (.docx)</button>${saved && saved.status === 'confirmed' ? `<button class="btn big" id="send" type="button">Отправить руководителю МО</button>` : ''}</div>
        <div class="small" id="dlMsg" role="status" style="margin-top:8px"></div></div></div>
    <div class="grid g2 mt">
      <div class="card"><h2>Все проверки пройдены</h2>${a.checks.map(c => `<div class="check"><i class="${c.ok ? 'y' : 'n'}">${c.ok ? '✓' : '✗'}</i><div>${U.esc(c.name)}</div></div>`).join('')}</div>
      <div class="card"><h2>Согласование</h2><div class="card-sub">Внутренняя практика школы, можно пропустить</div>
        ${saved && saved.status === 'confirmed' ? '<div class="note warn" style="margin-bottom:8px">План сохранён как <b>черновик</b> — методист его пока не видит. Нажмите «Отправить руководителю МО», и план появится у методиста в разделе «КТП учителей».</div>' : saved && saved.status === 'sent' ? '<div class="note" style="margin-bottom:8px">✓ Отправлено. Методист увидит план в разделе «КТП учителей» (войдите как методист, чтобы проверить).</div>' : ''}
        ${saved ? U.stepper(saved) : ''}<a class="btn ghost" href="#my" style="padding-left:0;margin-top:8px">Все мои КТП →</a></div></div>
    <div class="row mt"><button class="btn" id="back3" type="button">← Изменить решения</button><div class="sp"></div><button class="btn" id="restart" type="button">Загрузить другой КТП</button></div>`;
  }

  function save(status) {
    const k = tk.ktp; const a = tk.applied; const u = me();
    if (!tk.savedId) {
      tk.savedId = 'ktp-' + Date.now();
      DDC.db.addKtpHistory({ id: tk.savedId, at: new Date().toISOString(), teacher: u.name || 'Учитель', cls: k.meta.cls, subject: k.meta.subject, textbook: k.meta.textbook, lang: k.meta.lang, year: k.meta.year,
        changes: a.accepted.map(c => ({ no: c.no, date: c.date, from: c.from.codes.join(', '), to: c.to.code, toName: c.to.name, fromPc: c.from.pc, toPc: c.to.pc })), status: 'confirmed',
        log: [{ at: new Date().toISOString(), who: u.name || 'Учитель', role: 'teacher', action: 'Подтверждено учителем' }], ktp: { meta: k.meta, lessons: a.final }, original: k.lessons, accepted: a.accepted, checks: a.checks, demo: context().demo, origB64: k.buffer ? DDC.ktpIO.toB64(k.buffer) : null, fileName: k.meta.source });
    }
    if (status === 'sent') DDC.db.updateKtp(tk.savedId, { status: 'sent' }, { who: u.name || 'Учитель', role: 'teacher', action: 'Отправлено руководителю МО' });
  }

  function bind(el) {
    const $ = U.$; const re = () => DDC.app.refresh();
    if (tk.step === 1) {
      const d = $('kdrop');
      $('kfile').addEventListener('change', e => e.target.files[0] && open(e.target.files[0], e.target.files[0].name));
      ['dragover', 'dragenter'].forEach(x => d.addEventListener(x, e => { e.preventDefault(); d.classList.add('over'); }));
      ['dragleave', 'drop'].forEach(x => d.addEventListener(x, e => { e.preventDefault(); d.classList.remove('over'); }));
      d.addEventListener('drop', e => e.dataTransfer.files[0] && open(e.dataTransfer.files[0], e.dataTransfer.files[0].name));
      $('useDemo').addEventListener('click', () => open(DDC.ktpIO.demoBuffer(), DDC.DEMO_KTP.name));
    }
    el.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => quarterModal(b.dataset.q)));
    if (tk.step === 2) {
      $('back1').addEventListener('click', () => { tk.step = 1; re(); });
      $('toggleAll').addEventListener('click', () => { tk.showAll = !tk.showAll; re(); });
      el.querySelectorAll('[data-code]').forEach(inp => inp.addEventListener('change', () => { const l = tk.ktp.lessons[+inp.dataset.code]; l.codes = (inp.value.match(/\d{1,2}\.\d{1,2}\.\d{1,2}\.\d{1,2}/g) || []); l.code = l.codes[0] || ''; l.matchedBy = 'исправлено учителем'; }));
      $('toPlan').addEventListener('click', () => {
        Object.assign(tk.ktp.meta, { cls: $('mCls').value.trim(), lang: $('mLang').value, textbook: $('mTb').value, year: $('mYear').value.trim() });
        tk.ktp.meta.grade = parseInt(tk.ktp.meta.cls) || tk.ktp.meta.grade; tk.prop = null; tk.savedId = null; tk.step = 3; re(); scrollTo(0, 0);
      });
    }
    if (tk.step === 3) {
      el.querySelectorAll('[data-acc]').forEach(b => b.addEventListener('click', () => { tk.dec[b.dataset.acc] = 'accept'; re(); }));
      el.querySelectorAll('[data-rej]').forEach(b => b.addEventListener('click', () => { tk.dec[b.dataset.rej] = 'reject'; re(); }));
      el.querySelectorAll('[data-why]').forEach(b => b.addEventListener('click', () => { tk.why[b.dataset.why] = !tk.why[b.dataset.why]; re(); }));
      el.querySelectorAll('[data-how]').forEach(b => b.addEventListener('click', () => { tk.how = tk.how || {}; tk.how[b.dataset.how] = !tk.how[b.dataset.how]; re(); }));
      $('back2').addEventListener('click', () => { tk.step = 2; re(); });
      $('applyBtn').addEventListener('click', () => { tk.applied = E.apply(tk.ktp, tk.prop, tk.dec, context().constraints); tk.savedId = null; save('confirmed'); tk.step = 4; re(); scrollTo(0, 0); });
    }
    if (tk.step === 4) {
      $('back3').addEventListener('click', () => { tk.step = 3; re(); });
      $('restart').addEventListener('click', () => { Object.assign(tk, { step: 1, ktp: null, prop: null, dec: {}, applied: null, savedId: null }); re(); });
      const send = $('send'); if (send) send.addEventListener('click', () => { save('sent'); re(); });
      $('dl').addEventListener('click', () => download(DDC.db.get().ktpHistory.find(x => x.id === tk.savedId), $('dlMsg')));
    }
  }

  async function download(item, msgEl) {
    try {
      const f = a => item.log.find(x => x.action === a); const mo = f('Рассмотрено МО'), zd = f('Согласовано ЗДУР'); const approval = [];
      if (mo) approval.push(`Рассмотрено на МО: ${new Date(mo.at).toLocaleDateString('ru-RU')} (${mo.who})`);
      if (zd) approval.push(`Согласовано ЗДУР: ${new Date(zd.at).toLocaleDateString('ru-RU')} (${zd.who})`);
      const ctx = { demo: item.demo, explain: ch => DDC.ai.explainChange(ch, { textbook: item.textbook }), explainLang: (ch, lang) => DDC.ai.explainChange(ch, { textbook: item.textbook, lang }), approval };
      const kt = { meta: item.ktp.meta, lessons: item.original };
      const blob = item.origB64 ? await DDC.ktpIO.patchOriginal(DDC.ktpIO.fromB64(item.origB64), kt, item.accepted, item.checks, ctx)
        : await DDC.ktpIO.buildKtpDocx(kt, item.ktp.lessons, item.accepted, item.checks, ctx);
      const base = (item.fileName || `КТП_${item.cls || ''}.docx`).replace(/\.docx$/i, '');
      DDC.ktpIO.download(blob, `${base}_жаңартылған.docx`);
      if (msgEl) { msgEl.style.color = 'var(--ok)'; msgEl.textContent = 'Файл скачан — он в папке «Загрузки».'; }
    } catch (e) { if (msgEl) { msgEl.style.color = 'var(--bad)'; msgEl.textContent = 'Не удалось создать файл: ' + e; } }
  }

  async function open(src, name) {
    try { tk.ktp = await DDC.ktpIO.readKtp(src, name); const myCls = tk.cls || (me().classes || [me().cls])[0]; const r0 = DDC.db.allRows().find(r => r.cls === myCls); tk.ktp.meta.textbook = r0 ? r0.textbook : U.uniq(DDC.db.allRows(), 'textbook')[0]; if (r0 && !tk.ktp.meta.lang) tk.ktp.meta.lang = r0.lang; tk.ktp.meta.cls = tk.ktp.meta.cls || myCls || ''; tk.step = 2; tk.msg = ''; tk.showAll = false; }
    catch (e) { tk.msg = String(e && e.message || e); }
    DDC.app.refresh();
  }

  /* ================= МОИ КТП ================= */
  function list(el, head) {
    head('<a class="btn pri" href="#ktp">' + U.icon('upload', 16) + ' Обновить КТП</a>');
    const items = DDC.db.get().ktpHistory.filter(x => x.teacher === me().name);
    el.innerHTML = items.length ? `<div class="grid g2">${items.map(x => `<div class="card"><div class="card-h"><h2>${U.esc(x.subject || 'КТП')} · ${U.esc(x.cls || '')}</h2><div class="sp"></div>${U.statusTag2(x.status)}</div>
      <div class="card-sub">${U.esc(x.textbook)} · ${U.esc(x.lang)} · ${U.esc(x.year || '')} · ${U.plural(x.changes.length, 'изменение', 'изменения', 'изменений')}</div>${U.stepper(x)}
      <div class="row" style="margin-top:12px"><button class="btn" data-dl="${U.esc(x.id)}" type="button">${U.icon('download', 16)} Скачать .docx</button>${x.status === 'confirmed' || x.status === 'returned' ? `<button class="btn pri" data-send="${U.esc(x.id)}" type="button">${x.status === 'returned' ? 'Отправить повторно' : 'Отправить руководителю МО'}</button>` : ''}</div><div class="small" data-msg="${U.esc(x.id)}"></div></div>`).join('')}</div>`
      : `<div class="card empty"><div class="ic">${U.icon('folder', 26)}</div>Пока нет сохранённых КТП.<div style="margin-top:12px"><a class="btn pri" href="#ktp">Обновить КТП</a></div></div>`;
    el.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => download(items.find(x => x.id === b.dataset.dl), el.querySelector(`[data-msg="${b.dataset.dl}"]`))));
    el.querySelectorAll('[data-send]').forEach(b => b.addEventListener('click', () => { DDC.db.updateKtp(b.dataset.send, { status: 'sent' }, { who: me().name, role: 'teacher', action: 'Отправлено руководителю МО' }); DDC.app.refresh(); }));
  }
  return { home, ktp, list, download };
})();
