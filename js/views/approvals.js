/* СОГЛАСОВАНИЕ КТП (необязательная внутренняя практика школы, не требование приказа №130).
   Методист / руководитель МО: «Рассмотрено МО» или вернуть с комментарием.
   ЗДУР: «Согласовать» или вернуть с комментарием. Учитель видит статус и журнал. */
window.DDC = window.DDC || {};
DDC.approvals = (function () {
  const U = DDC.ui;
  const ROLE = {
    methodist: { wait: 'sent', ok: 'mo', okLabel: '✓ Рассмотрено МО', okAction: 'Рассмотрено МО', title: 'КТП на рассмотрении МО' },
    zdur: { wait: 'mo', ok: 'approved', okLabel: '✓ Согласовать', okAction: 'Согласовано ЗДУР', title: 'КТП на согласовании' }
  };

  function card(x, r, actionable) {
    return `<div class="card"><div class="card-h"><h2>${U.esc(x.subject || 'КТП')} · ${U.esc(x.cls || '')}</h2><div class="sp"></div>${U.statusTag2(x.status)}</div>
      <div class="card-sub">${U.esc(x.teacher)} · ${U.esc(x.textbook)} · ${U.esc(x.lang)} · ${U.esc(x.year || '')}</div>
      ${x.changes.length ? `<div class="tbl"><table class="t"><thead><tr><th>Урок</th><th>Было (повторение)</th><th>Стало</th></tr></thead><tbody>${x.changes.map(c => `<tr><td>№${c.no} · ${U.esc(c.date)}</td><td>${U.esc(c.from)} <span class="mut">${Math.round(c.fromPc)}%</span></td><td><b>${U.esc(c.to)}</b> <span class="mut">${Math.round(c.toPc)}%</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="mut">План без изменений.</p>'}
      <div style="margin-top:12px">${x.checks.map(c => `<span class="tag ${c.ok ? 'ok' : 'bad'}" style="margin:0 4px 4px 0">${c.ok ? '✓' : '✗'} ${U.esc(c.name)}</span>`).join('')}</div>
      ${U.stepper(x)}
      <div class="row" style="margin-top:10px"><button class="btn" data-dl="${U.esc(x.id)}" type="button">Скачать .docx</button>
      ${actionable ? `<div class="sp"></div><button class="btn" data-ret="${U.esc(x.id)}" type="button">Вернуть с комментарием</button><button class="btn pri" data-ok="${U.esc(x.id)}" type="button">${r.okLabel}</button>` : ''}</div>
      ${actionable ? `<div class="retbox" data-box="${U.esc(x.id)}" hidden><textarea rows="2" placeholder="Что исправить? Например: оставьте урок 170 — там повторение к итоговой" data-com="${U.esc(x.id)}"></textarea><button class="btn pri" data-retok="${U.esc(x.id)}" type="button">Вернуть учителю</button></div>` : ''}
      <div class="small" data-msg="${U.esc(x.id)}"></div></div>`;
  }

  function render(v, head, mode) {
    head('');
    const u = DDC.db.session(); const r = ROLE[u.role]; const all = DDC.db.get().ktpHistory;
    const waiting = all.filter(x => x.status === r.wait); const done = all.filter(x => x.status !== r.wait && x.status !== 'confirmed');
    const list = mode === 'done' ? done : waiting;
    const flash = DDC.approvals._flash; DDC.approvals._flash = '';
    v.innerHTML = `${flash ? `<div class="note" style="background:#e7f5ee;margin-bottom:12px"><b>✓ ${U.esc(flash)}</b></div>` : ''}<div class="note">Согласование — внутренняя практика школы (не требование приказа №130). Платформа не добавляет новой отчётности: учитель отправляет тот же КТП, а решение и комментарий видны в его кабинете.</div>
      <div class="grid g2" style="margin-top:12px;align-items:start">${list.map(x => card(x, r, mode !== 'done')).join('') || `<div class="card empty" style="grid-column:1/-1"><div class="ic">${U.icon('inbox', 26)}</div><p>${mode === 'done' ? 'Пока нет рассмотренных КТП.' : 'Нет КТП, ожидающих решения. Когда учитель нажмёт «Отправить руководителю МО», план появится здесь.'}</p></div>`}</div>
      ${mode !== 'done' && done.length ? `<h2 style="margin:26px 0 4px">Уже рассмотрены</h2><div class="card-sub">Планы, по которым вы приняли решение. Здесь видно, на каком они шаге сейчас.</div><div class="grid g2" style="align-items:start">${done.map(x => card(x, r, false)).join('')}</div>` : ''}`;
    v.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => DDC.teacher.download(all.find(x => x.id === b.dataset.dl), v.querySelector(`[data-msg="${b.dataset.dl}"]`))));
    v.querySelectorAll('[data-ok]').forEach(b => b.addEventListener('click', () => { DDC.db.updateKtp(b.dataset.ok, { status: r.ok }, { who: u.name, role: u.role, action: r.okAction }); DDC.approvals._flash = u.role === 'zdur' ? 'Согласовано. Учитель видит статус «Согласовано» в своём кабинете.' : 'Рассмотрено МО. План передан завучу на согласование — он ниже, в «Уже рассмотрены».'; DDC.app.refresh(); }));
    v.querySelectorAll('[data-ret]').forEach(b => b.addEventListener('click', () => { const box = v.querySelector(`[data-box="${b.dataset.ret}"]`); box.hidden = !box.hidden; }));
    v.querySelectorAll('[data-retok]').forEach(b => b.addEventListener('click', () => {
      const com = v.querySelector(`[data-com="${b.dataset.retok}"]`).value.trim();
      if (!com) { v.querySelector(`[data-msg="${b.dataset.retok}"]`).style.color = 'var(--bad)'; v.querySelector(`[data-msg="${b.dataset.retok}"]`).textContent = 'Напишите, что исправить — учитель увидит комментарий.'; return; }
      DDC.db.updateKtp(b.dataset.retok, { status: 'returned' }, { who: u.name, role: u.role, action: u.role === 'zdur' ? 'Возвращено ЗДУР' : 'Возвращено МО', comment: com }); DDC.approvals._flash = 'Возвращено учителю с комментарием.'; DDC.app.refresh();
    }));
  }
  const pending = role => DDC.db.get().ktpHistory.filter(x => x.status === ROLE[role].wait).length;
  return { render, pending, _flash: '' };
})();
