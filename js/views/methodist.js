/* КАБИНЕТ МЕТОДИСТА: Обзор (дашборд), Учебные цели, Учебники, Данные, Ограничения. */
window.DDC = window.DDC || {};
DDC.methodist = (function () {
  const U = DDC.ui, E = DDC.engine, R = DDC.RULES;
  const st = { f: { year: 'all', cls: 'all', lang: 'all', textbook: 'all' }, goal: '5.1.2.16', cmpGoal: '5.1.2.16' };
  const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
  const okShare = rows => rows.length ? 100 * rows.filter(r => r.post >= R.masteryThreshold).length / rows.length : null;
  const short = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const ED = { 'Издание А': '#00b894', 'Издание Б': '#f47230' };
  const edColor = t => ED[t] || '#86868b';

  function filters(all, keys = ['year', 'cls', 'lang', 'textbook']) {
    const L = { year: 'Все годы', cls: 'Все классы', lang: 'Все языки', textbook: 'Все издания' };
    return `<div class="filters">${keys.map(k => `<label class="sel" title="Фильтр"><select data-f="${k}" class="${st.f[k] !== 'all' ? 'set' : ''}">${U.options(U.uniq(all, k), st.f[k], L[k])}</select></label>`).join('')}${keys.some(k => st.f[k] !== 'all') ? '<button class="btn ghost" data-reset type="button">Сбросить</button>' : ''}</div>`;
  }
  function bindFilters(el, rerender) {
    el.querySelectorAll('[data-f]').forEach(s => s.addEventListener('change', () => { st.f[s.dataset.f] = s.value; rerender(); }));
    const r = el.querySelector('[data-reset]'); if (r) r.addEventListener('click', () => { Object.keys(st.f).forEach(k => st.f[k] = 'all'); rerender(); });
  }
  /* мягкий градиент для столбиков: светлее у основания */
  function grad(ctx, color, horizontal) {
    const c = ctx.chart, a = c.chartArea; if (!a) return color;
    const g = horizontal ? c.ctx.createLinearGradient(a.left, 0, a.right, 0) : c.ctx.createLinearGradient(0, a.bottom, 0, a.top);
    g.addColorStop(0, color + '88'); g.addColorStop(1, color); return g;
  }
  function openGoal(code) { st.goal = code; location.hash = 'goals'; }

  /* ================= ОБЗОР ================= */
  function overview(el, head) {
    const all = DDC.db.allRows(); const rows = E.filterRows(all, st.f);
    const m = E.mastery(rows); const shown = m.filter(x => x.status !== 'insufficient').sort((a, b) => a.pc - b.pc);
    const hard = shown.filter(x => x.status === 'problem');
    const years = U.uniq(rows, 'year'); const byYear = years.map(y => ({ y, pc: okShare(rows.filter(r => r.year === y)) }));
    const last = byYear[byYear.length - 1], prev = byYear[byYear.length - 2];
    const students = new Set(rows.map(r => r.year + r.studentId)).size;
    const gain = mean(rows.map(r => r.post - r.pre));
    head(filters(all));
    if (!rows.length) { el.innerHTML = `<div class="card empty"><div class="ic">${U.icon('db', 26)}</div>Нет данных под выбранные фильтры.</div>`; bindFilters(document.querySelector('.head'), () => DDC.app.refresh()); return; }
    const hardest = hard[0] || shown[0];
    const pend = DDC.approvals ? DDC.approvals.pending('methodist') : 0;
    el.innerHTML = `${pend ? `<a class="note" href="#review" style="display:flex;align-items:center;gap:10px;margin-bottom:14px;text-decoration:none;color:var(--ink);background:#fff4d6"><b>📥 Новый КТП на рассмотрении: ${pend}</b><span class="mut">учитель отправил план с правками</span><span class="sp"></span><b style="color:var(--ac)">Открыть →</b></a>` : ''}
    <div class="banner"><div class="txt"><h2>${hard.length ? `В школе ${U.plural(hard.length, 'трудная тема', 'трудные темы', 'трудных тем')}` : 'Трудных тем нет'}</h2>
      <p>${hardest ? `Хуже всего освоена цель ${U.esc(hardest.code)} — ${U.esc(hardest.name.toLowerCase())}: ${U.pct(hardest.pc)} учеников. ${hardest.code === '5.1.2.16' ? 'В МОДО-2025 по стране сравнение дробей — тоже худшее задание (48,6%).' : ''}` : ''}</p>
      <div class="row" style="margin-top:16px">${hardest ? `<button class="btn lime" data-goal="${U.esc(hardest.code)}" type="button">Разобрать тему</button>` : ''}<a class="btn" href="#editions">Сравнить учебники</a></div></div>
      <div class="art">${U.persona(230)}</div></div>
    <div class="grid g4 mt">
      <div class="card kpi"><div class="ico">${U.icon('users', 18)}</div><div class="l">Учеников в выборке</div><div class="v num">${students}</div><div class="d mut">${U.plural(U.uniq(rows, 'cls').length, 'класс', 'класса', 'классов')} · ${years.join(', ')}</div></div>
      <div class="card kpi"><div class="ico">${U.icon('target', 18)}</div><div class="l">Среднее освоение целей</div><div class="v num">${U.pct(last ? last.pc : okShare(rows))}</div>${prev ? `<div class="d"><span class="trend-chip ${last.pc < prev.pc ? '' : 'up'}">${last.pc < prev.pc ? '↘' : '↗'} ${Math.abs(Math.round(last.pc - prev.pc))} п.п.</span> <span class="mut">к ${U.esc(prev.y)}</span></div>` : '<div class="d mut">за выбранный период</div>'}</div>
      <div class="card kpi"><div class="ico">${U.icon('trend', 18)}</div><div class="l">Средний прирост за год</div><div class="v num">+${U.f1(gain)}<small> балла</small></div><div class="d mut">итоговая − входная диагностика</div></div>
      <div class="card kpi hl"><div class="ico" style="background:#fff">${U.icon('alert', 18)}</div><div class="l">Трудных тем</div><div class="v num" style="color:var(--bad)">${hard.length}<small> из ${shown.length}</small></div><div class="d mut">освоили меньше ${R.problemBelowPct}% учеников</div></div>
    </div>

    <div class="grid g21 mt">
      <div class="card"><div class="card-h"><h2>Освоение по учебным целям</h2><div class="sp"></div><span class="legend"><span><i style="background:#d9573f"></i>трудная</span><span><i style="background:#aeaeb2"></i>средне</span><span><i style="background:#d1d1d6"></i>освоена</span></span></div>
        <div class="card-sub">Доля учеников с итоговым баллом ≥ ${R.masteryThreshold}. Пунктир — граница трудной темы (${R.problemBelowPct}%). Нажмите на столбик, чтобы открыть цель.</div>
        <div class="chart" style="height:${Math.max(260, shown.length * 34 + 40)}px"><canvas id="cGoals"></canvas></div></div>
      <div class="grid" style="align-content:start">
        <div class="card"><div class="card-h"><h2>Трудные темы</h2><div class="sp"></div><span class="tag bad">${hard.length}</span></div>
          ${hard.length ? hard.map(x => `<div class="hard" data-goal="${U.esc(x.code)}" role="button" tabindex="0"><div class="pc num">${U.pct(x.pc)}<small>n = ${x.n}</small></div><div><b>${U.esc(x.code)} · ${U.esc(x.name)}</b><div class="reasons">${x.reasons.map(r => `<span class="tag bad">${U.esc(r)}</span>`).join('')}${x.rel === 'low' ? '<span class="tag line">низкая надёжность</span>' : ''}</div></div></div>`).join('') : '<p class="mut">Трудных тем с надёжными данными нет.</p>'}</div>
      </div>
    </div>

    <div class="grid g3 mt">
      <div class="card"><h2>Динамика по годам</h2><div class="card-sub">Освоение по школе и по самой трудной теме</div><div class="chart" style="height:220px"><canvas id="cYears"></canvas></div>
        <div class="legend" style="margin-top:10px"><span><i style="background:#111111"></i>Школа в среднем</span>${hardest ? `<span><i style="background:#e5342a"></i>${U.esc(hardest.code)}</span>` : ''}</div></div>
      <div class="card"><h2>Статус учебных целей</h2><div class="card-sub">Сколько целей освоено, а сколько требует внимания</div>
        <div class="donut-wrap"><div class="chart" style="height:200px;width:200px;flex:none"><canvas id="cDonut"></canvas></div>
          <div class="donut-legend" style="flex:1"><div><i style="background:#d1d1d6"></i>освоены<b>${shown.filter(x => x.status === 'mastered').length}</b></div><div><i style="background:#aeaeb2"></i>средне<b>${shown.filter(x => x.status === 'medium').length}</b></div><div><i style="background:#d9573f"></i>трудные<b>${shown.filter(x => x.status === 'problem').length}</b></div></div></div></div>
      <div class="card"><h2>Освоение по классам</h2><div class="card-sub">Цвет — издание учебника класса</div><div class="chart" style="height:220px"><canvas id="cCls"></canvas></div>
        <div class="legend" style="margin-top:10px">${U.uniq(rows, 'textbook').map(t => `<span><i style="background:${edColor(t)}"></i>${U.esc(t)}</span>`).join('')}</div></div>
    </div>

    <div class="card mt">${heatmap(E.filterRows(all, { ...st.f, cls: 'all' }))}</div>`;
    bindFilters(document.querySelector('.head'), () => DDC.app.refresh());
    el.querySelectorAll('[data-goal]').forEach(b => { b.addEventListener('click', () => openGoal(b.dataset.goal)); b.addEventListener('keydown', e => e.key === 'Enter' && openGoal(b.dataset.goal)); });

    U.chart('cGoals', { type: 'bar', data: { labels: shown.map(x => x.code + '  ' + short(x.name, 34)), datasets: [{ data: shown.map(x => Math.round(x.pc)), backgroundColor: ctx => grad(ctx, U.statusColor(shown[ctx.dataIndex]), true), borderRadius: 8, barThickness: 18 }] },
      options: { indexAxis: 'y', layout: { padding: { top: 18, right: 36 } }, scales: { x: { min: 0, max: 100, grid: U.grid, border: { display: false }, ticks: { callback: v => v + '%' } }, y: { grid: U.noGrid, border: { display: false }, ticks: { color: '#3a3a3c', font: { size: 12.5 } } } },
        onClick: (e, els) => els[0] && openGoal(shown[els[0].index].code), onHover: (e, els) => e.native.target.style.cursor = els[0] ? 'pointer' : 'default',
        plugins: { tooltip: { callbacks: { title: i => shown[i[0].dataIndex].code + ' · ' + shown[i[0].dataIndex].name, label: i => { const x = shown[i.dataIndex]; return [` Освоили: ${Math.round(x.pc)}%  (n = ${x.n})`, ` Вход → итог: ${U.f1(x.meanPre)} → ${U.f1(x.meanPost)}`]; } } } } },
      plugins: [U.thresholdLine(R.problemBelowPct, R.problemBelowPct + '%', 'x'), valueLabels('%')] });

    const yr = U.uniq(all, 'year'); const rowsNoYear = E.filterRows(all, { ...st.f, year: 'all' });
    U.chart('cYears', { type: 'line', data: { labels: yr, datasets: [
      { label: 'Школа в среднем', data: yr.map(y => okShare(rowsNoYear.filter(r => r.year === y))), borderColor: '#111111', backgroundColor: ctx => { const a = ctx.chart.chartArea; if (!a) return '#11111133'; const g = ctx.chart.ctx.createLinearGradient(0, a.top, 0, a.bottom); g.addColorStop(0, '#11111155'); g.addColorStop(1, '#11111105'); return g; }, fill: true, borderWidth: 3, pointRadius: 5, pointBackgroundColor: '#fff', pointBorderWidth: 2.5, tension: .4 },
      ...(hardest ? [{ label: hardest.code, data: yr.map(y => okShare(rowsNoYear.filter(r => r.year === y && r.goal === hardest.code))), borderColor: '#e5342a', backgroundColor: '#e5342a', borderWidth: 2.5, borderDash: [6, 5], pointRadius: 5, pointBackgroundColor: '#fff', pointBorderWidth: 2.5, tension: .4 }] : [])] },
      options: { layout: { padding: { top: 10, left: 6, right: 12 } }, scales: { y: { min: 0, max: 100, grid: U.grid, border: { display: false }, ticks: { callback: v => v + '%', stepSize: 25 } }, x: { grid: U.noGrid, offset: true } }, plugins: { tooltip: { callbacks: { label: i => ` ${i.dataset.label}: ${Math.round(i.raw)}%` } } } } });

    const nO = shown.filter(x => x.status === 'mastered').length, nM = shown.filter(x => x.status === 'medium').length, nP = shown.filter(x => x.status === 'problem').length;
    U.chart('cDonut', { type: 'doughnut', data: { labels: ['освоены', 'средне', 'трудные'], datasets: [{ data: [nO, nM, nP], backgroundColor: ['#d1d1d6', '#aeaeb2', '#d9573f'], borderColor: '#fff', borderWidth: 3, hoverOffset: 6 }] },
      options: { cutout: '68%', plugins: { tooltip: { callbacks: { label: i => ` ${i.label}: ${i.raw} ${i.raw === 1 ? 'цель' : 'целей'}` } } } },
      plugins: [{ id: 'center', afterDraw(c) { const { ctx, chartArea: a } = c; ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#111111'; ctx.font = '750 30px "Inter","Segoe UI",sans-serif'; ctx.fillText(Math.round(100 * nO / Math.max(1, shown.length)) + '%', (a.left + a.right) / 2, (a.top + a.bottom) / 2 + 6); ctx.fillStyle = '#8e8e93'; ctx.font = '600 11px "Inter","Segoe UI",sans-serif'; ctx.fillText(DDC.i18n.tr('освоено'), (a.left + a.right) / 2, (a.top + a.bottom) / 2 + 24); ctx.restore(); } }] });

    const cls = U.uniq(rows, 'cls');
    U.chart('cCls', { type: 'bar', data: { labels: cls, datasets: [{ data: cls.map(c => Math.round(okShare(rows.filter(r => r.cls === c)))), backgroundColor: ctx => grad(ctx, edColor(rows.find(r => r.cls === cls[ctx.dataIndex]).textbook)), borderRadius: 8, barThickness: 34 }] },
      options: { layout: { padding: { top: 18 } }, scales: { y: { min: 0, max: 100, grid: U.grid, border: { display: false }, ticks: { callback: v => v + '%', stepSize: 25 } }, x: { grid: U.noGrid } }, plugins: { tooltip: { callbacks: { label: i => { const r = rows.filter(x => x.cls === cls[i.dataIndex]); return [` Освоение: ${i.raw}%`, ` ${r[0].textbook} · ${r[0].lang}`, ` учеников: ${new Set(r.map(x => x.year + x.studentId)).size}`]; } } } } },
      plugins: [valueLabels('%', true)] });
  }

  /* подписи значений у концов столбиков */
  function valueLabels(suffix, vertical) { return { id: 'vl' + (vertical ? 'v' : 'h'), afterDatasetsDraw(c) {
    const { ctx } = c; ctx.save(); ctx.font = '650 11.5px "Inter","Segoe UI",sans-serif'; ctx.fillStyle = '#3a3a3c';
    c.getDatasetMeta(0).data.forEach((b, i) => { const v = c.data.datasets[0].data[i]; if (v == null) return;
      if (vertical) { ctx.textAlign = 'center'; ctx.fillText(v + suffix, b.x, b.y - 6); } else { ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(v + suffix, b.x + 6, b.y); } });
    ctx.restore(); } }; }

  function heatmap(rows) {
    const mx = E.matrix(rows);
    return `<div class="card-h"><h2>Карта освоения: цели × классы</h2><div class="sp"></div><span class="legend"><span><i style="background:${U.heat(10)};box-shadow:inset 0 0 0 2px #e5342a"></i>трудно · ниже 60%</span><span><i style="background:${U.heat(70)}"></i>средне · 60–79%</span><span><i style="background:${U.heat(95)}"></i>освоено · 80%+</span><span>* низкая надёжность</span></span></div>
      <div class="card-sub">Темнее — лучше освоено. Светлые клетки в рамке — ниже 60%, тема «проседает». Под процентом — сколько учеников освоили тему. При n &lt; ${R.hideBelow} клетка пустая.</div>
      <div style="overflow:auto"><table class="heat"><thead><tr><th>Учебная цель</th>${mx.classes.map(c => `<th>${U.esc(c)}<br><span style="font-weight:500">${U.esc((rows.find(r => r.cls === c) || {}).textbook || '')}</span></th>`).join('')}</tr></thead><tbody>
      ${mx.cells.map(r => `<tr><td class="g"><b>${U.esc(r.code)}</b> <span>${U.esc(short(r.name, 40))}</span></td>${r.byClass.map(c => { const pc = c.rel === 'hidden' ? null : c.pc; return `<td><div class="c" style="background:${U.heat(pc)};color:${pc != null && pc >= 60 ? '#fff' : '#111111'}${pc != null && pc < 60 ? ';box-shadow:inset 0 0 0 2px #e5342a' : ''}" title="${U.esc(r.code)} · ${U.esc(c.cls)} · n = ${c.n}">${pc == null ? (c.n ? `<span class="mut small">n=${c.n}</span>` : '') : `<span class="hc-p">${Math.round(pc)}%${c.rel === 'low' ? '*' : ''}</span><span class="hc-n">${Math.round(pc * c.n / 100)} из ${c.n}</span>`}</div></td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div>`;
  }

  /* ================= УЧЕБНЫЕ ЦЕЛИ ================= */
  function goals(el, head) {
    const all = DDC.db.allRows(); const rows = E.filterRows(all, st.f);
    const m = E.mastery(rows).sort((a, b) => (a.status === 'insufficient') - (b.status === 'insufficient') || a.pc - b.pc);
    head(filters(all));
    if (!m.length) { el.innerHTML = '<div class="card empty">Нет данных.</div>'; bindFilters(document.querySelector('.head'), () => DDC.app.refresh()); return; }
    if (!m.some(x => x.code === st.goal)) st.goal = m[0].code;
    const g = m.find(x => x.code === st.goal); const gr = rows.filter(r => r.goal === g.code); const meta = DDC.GOALS.find(x => x.code === g.code) || {};
    const cls = U.uniq(gr, 'cls'); const cmp = E.compareEditions(E.filterRows(all, { year: st.f.year }), g.code);
    const hid = g.status === 'insufficient';
    el.innerHTML = `<div class="grid" style="grid-template-columns:340px minmax(0,1fr);align-items:start">
      <div class="card" style="padding:14px"><div class="glist">${m.map(x => `<button class="gi ${x.code === g.code ? 'on' : ''}" data-g="${U.esc(x.code)}" type="button"><span class="dot" style="background:${U.statusColor(x)}"></span><span class="c">${U.esc(x.code)}</span><span class="n" title="${U.esc(x.name)}">${U.esc(x.name)}</span><span class="p num">${x.status === 'insufficient' ? '—' : U.pct(x.pc)}</span></button>`).join('')}</div></div>
      <div class="grid">
        <div class="card"><div class="row" style="align-items:flex-start;gap:24px">
          <div style="flex:1;min-width:260px"><div class="gmeta"><span class="st" style="color:${U.statusColor(g)}"><i style="background:${U.statusColor(g)}"></i>${g.status === 'insufficient' ? 'мало данных' : g.status === 'problem' ? 'трудная тема' : g.status === 'mastered' ? 'освоена' : 'средне'}</span>${meta.mandatory ? '<span>обязательная цель</span>' : ''}<span>${g.rel === 'hidden' ? 'скрыто' : g.rel === 'low' ? 'низкая надёжность' : 'надёжно'}</span></div>
            <h2 style="font-size:22px;margin-top:10px">${U.esc(g.code)} · ${U.esc(g.name)}</h2>${meta.kz ? `<p class="mut" style="margin-top:4px">${U.esc(meta.kz)}</p>` : ''}
            <div class="row" style="gap:26px;margin-top:18px">
              <div><div class="mut small">Вход → итог</div><b style="font-size:18px" class="num">${U.f1(g.meanPre)} → ${U.f1(g.meanPost)}</b></div>
              <div><div class="mut small">Прирост</div><b style="font-size:18px" class="num">+${U.f1(g.meanGain)}</b></div>
              <div><div class="mut small">Ниже порога</div><b style="font-size:18px" class="num">${g.low.length} из ${g.n}</b></div>
              <div><div class="mut small">Часы на тему</div><b style="font-size:18px" class="num">${g.hours} ч</b></div></div></div>
          <div style="text-align:right"><div class="big-pc num" style="color:${U.statusColor(g)}">${hid ? '—' : U.pct(g.pc)}</div><div class="mut small" style="margin-top:6px">освоили · n = ${g.n}${g.rel === 'low' ? ` · ±${Math.round(g.ci)}` : ''}</div>${g.reasons.length ? `<div class="gwhy">${g.reasons.map(r => `<div>${U.esc(r)}</div>`).join('')}</div>` : ''}</div></div>
          ${g.code === '5.1.2.16' ? '<div class="note" style="margin-top:14px"><b>Сверка с МОДО-2025:</b> по стране задание на сравнение дробей (4 класс, цель 3.1.1.5) выполнили 48,6% — худший результат из 20 заданий (табл. 26). Школа видит ту же проблему на своих данных.</div>' : ''}</div>
        <div class="grid g2">
          <div class="card"><h2>Вход и итог по классам</h2><div class="card-sub">Средний балл, 0–100</div><div class="chart" style="height:240px"><canvas id="gCls"></canvas></div>
            <div class="legend" style="margin-top:10px"><span><i style="background:#d1d1d6"></i>Входная</span><span><i style="background:#111111"></i>Итоговая</span></div></div>
          <div class="card"><h2>Распределение итоговых баллов</h2><div class="card-sub">Пунктир — порог освоения ${R.masteryThreshold}</div><div class="chart" style="height:240px"><canvas id="gDist"></canvas></div></div>
        </div>
        <div class="card"><div class="card-h"><h2>Какое издание объясняет тему лучше</h2><div class="sp"></div><a class="btn" href="#editions" data-cmp="${U.esc(g.code)}">Подробное сравнение →</a></div>
          <p class="small" style="margin-top:6px">${cmp.verdict ? (cmp.verdict.better ? `В сопоставимых группах <b>${U.esc(cmp.verdict.better)}</b> даёт прирост выше в среднем на <b>${U.f1(Math.abs(cmp.verdict.diff))} балла</b>. Надёжных сравнений: ${cmp.verdict.reliable} из ${cmp.verdict.total}.` : `Заметной разницы между изданиями нет (${U.f1(Math.abs(cmp.verdict.diff))} балла).`) : U.esc(cmp.reason || '')}</p></div>
      </div></div>`;
    bindFilters(document.querySelector('.head'), () => DDC.app.refresh());
    el.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { st.goal = b.dataset.g; DDC.app.refresh(); }));
    el.querySelectorAll('[data-cmp]').forEach(b => b.addEventListener('click', () => { st.cmpGoal = b.dataset.cmp; }));
    U.chart('gCls', { type: 'bar', data: { labels: cls.map(c => c + (gr.find(r => r.cls === c).textbook === 'Издание А' ? ' · А' : ' · Б')), datasets: [
      { label: 'Входная', data: cls.map(c => Math.round(mean(gr.filter(r => r.cls === c).map(r => r.pre)))), backgroundColor: '#d1d1d6', borderRadius: 5 },
      { label: 'Итоговая', data: cls.map(c => Math.round(mean(gr.filter(r => r.cls === c).map(r => r.post)))), backgroundColor: '#111111', borderRadius: 5 }] },
      options: { scales: { y: { min: 0, max: 100, grid: U.grid, border: { display: false }, ticks: { stepSize: 25 } }, x: { grid: U.noGrid, ticks: { font: { size: 11 } } } }, plugins: { tooltip: { callbacks: { label: i => ` ${i.dataset.label}: ${i.raw} · n = ${gr.filter(r => r.cls === cls[i.dataIndex]).length}` } } } } });
    const bins = Array.from({ length: 10 }, (_, i) => i * 10);
    U.chart('gDist', { type: 'bar', data: { labels: bins.map(b => String(b)), datasets: [{ data: bins.map(b => gr.filter(r => r.post >= b && (b === 90 ? r.post <= 100 : r.post < b + 10)).length), backgroundColor: bins.map(b => b < R.masteryThreshold ? '#f2b8a9' : '#111111'), borderRadius: 5, barPercentage: .92, categoryPercentage: .96 }] },
      options: { layout: { padding: { top: 18 } }, scales: { y: { grid: U.grid, border: { display: false } }, x: { grid: U.noGrid } }, plugins: { tooltip: { callbacks: { title: i => `Баллы ${i[0].label}–${+i[0].label + 9}`, label: i => ` Учеников: ${i.raw}` } } } },
      plugins: [U.thresholdLine(5.5, DDC.i18n.tr('порог ' + R.masteryThreshold), 'x')] });
  }

  /* ================= УЧЕБНИКИ ================= */
  function editions(el, head) {
    const all = DDC.db.allRows(); const rows = E.filterRows(all, { year: st.f.year });
    const goalsList = U.uniq(rows, 'goal'); if (!goalsList.includes(st.cmpGoal)) st.cmpGoal = goalsList[0];
    head(`<div class="filters"><label class="sel"><select data-cg>${goalsList.map(g => `<option value="${U.esc(g)}"${g === st.cmpGoal ? ' selected' : ''}>${U.esc(g)} — ${U.esc(short(E.goalName(g), 46))}</option>`).join('')}</select></label><label class="sel"><select data-f="year" class="${st.f.year !== 'all' ? 'set' : ''}">${U.options(U.uniq(all, 'year'), st.f.year, 'Все годы')}</select></label></div>`);
    const c = E.compareEditions(rows, st.cmpGoal); const [A, B] = c.eds;
    const byClass = rows.filter(r => r.goal === st.cmpGoal); const keys = [...new Set(byClass.map(r => r.year + '|' + r.cls))].sort();
    el.innerHTML = `<div class="note warn"><b>Это наблюдательное сравнение, а не эксперимент.</b> Классы распределены не случайно, поэтому разница может объясняться не только учебником. Мы сравниваем только группы с одним языком обучения и близкими входными баллами (разница ≤ ${R.comparableDelta}) и показываем фактические часы. Учебник в текущем году платформа не меняет.</div>
    <div class="grid g21 mt">
      <div class="card"><div class="card-h"><h2>Прирост знаний по изданиям</h2><div class="sp"></div><span class="legend">${c.eds.map(e => `<span><i style="background:${edColor(e)}"></i>${U.esc(e)}</span>`).join('')}</span></div>
        <div class="card-sub">Средний прирост балла (итог − вход) в сопоставимых группах по языку обучения</div>
        <div class="chart" style="height:300px"><canvas id="eGain"></canvas></div></div>
      <div class="card" style="display:flex;flex-direction:column;gap:12px"><h2>Вывод</h2>
        ${c.verdict ? `<div class="big-pc num" style="font-size:44px;color:${c.verdict.better ? edColor(c.verdict.better) : 'var(--ink)'}">${c.verdict.better ? '+' + U.f1(Math.abs(c.verdict.diff)) : '≈ 0'}</div>
          <p>${c.verdict.better ? `балла прироста в пользу <b>${U.esc(c.verdict.better)}</b> по цели ${U.esc(st.cmpGoal)}.` : 'Заметной разницы между изданиями нет.'}</p>
          <p class="small mut">Надёжных сравнений: ${c.verdict.reliable} из ${c.verdict.total}. Это сигнал для методсовета при следующем выборе учебника и подсказка учителю: на уроках повторения можно брать похожие задания.</p>` : `<p class="mut">${U.esc(c.reason || 'Нет данных.')}</p>`}
        <div style="display:flex;gap:12px;align-items:center;margin-top:auto">${U.mascot(44)}<p class="small mut">Сравниваем только похожие классы — иначе вывод был бы нечестным.</p></div></div>
    </div>
    <div class="grid g2 mt">${c.groups.map(g => `<div class="card"><div class="card-h"><h2>${U.esc(g.lang[0].toUpperCase() + g.lang.slice(1))} язык обучения</h2><div class="sp"></div>${!g.comparable ? '<span class="tag bad">несопоставимы</span>' : g.small ? '<span class="tag warn">мало данных</span>' : '<span class="tag ok">сопоставимы</span>'}</div>
      <div class="card-sub">Входной балл ${U.f1(g.a.pre)} и ${U.f1(g.b.pre)} (разница ${U.f1(g.dPre)}) · ${g.hoursEqual ? 'часы одинаковые' : '<b>часы различаются</b>'}</div>
      ${[[A, g.a], [B, g.b]].map(([ed, s]) => `<div style="margin:12px 0"><div class="row"><span class="dot" style="background:${edColor(ed)}"></span><b>${U.esc(ed)}</b><span class="mut small">${s.n} уч. · ${U.f1(s.hours)} ч · ${U.f1(s.pre)} → ${U.f1(s.post)}</span><div class="sp"></div><b class="num">+${U.f1(s.gain)}</b></div><div class="bar" style="margin-top:6px"><i style="width:${Math.max(4, Math.min(100, s.gain * 2))}%;background:${edColor(ed)}"></i></div></div>`).join('')}</div>`).join('')}</div>
    <div class="card mt"><h2>По классам</h2><div class="tbl" style="margin-top:12px"><table class="t"><thead><tr><th>Год</th><th>Класс</th><th>Язык</th><th>Издание</th><th>Учеников</th><th>Часы</th><th>Вход</th><th>Итог</th><th>Прирост</th></tr></thead><tbody>
      ${keys.map(k => { const [y, cl] = k.split('|'); const r = byClass.filter(x => x.year === y && x.cls === cl);
        return `<tr><td>${U.esc(y)}</td><td><b>${U.esc(cl)}</b></td><td>${U.esc(r[0].lang)}</td><td><span class="dot" style="display:inline-block;background:${edColor(r[0].textbook)};margin-right:6px"></span>${U.esc(r[0].textbook)}</td><td>${r.length}${r.length < R.reliableFrom ? ' <span class="tag warn">мало</span>' : ''}</td><td>${r[0].hours}</td><td class="num">${U.f1(mean(r.map(x => x.pre)))}</td><td class="num">${U.f1(mean(r.map(x => x.post)))}</td><td class="num"><b>+${U.f1(mean(r.map(x => x.post - x.pre)))}</b></td></tr>`; }).join('')}
    </tbody></table></div></div>`;
    const hd = document.querySelector('.head');
    hd.querySelector('[data-cg]').addEventListener('change', e => { st.cmpGoal = e.target.value; DDC.app.refresh(); });
    bindFilters(hd, () => DDC.app.refresh());
    if (c.groups.length) U.chart('eGain', { type: 'bar', data: { labels: c.groups.map(g => g.lang[0].toUpperCase() + g.lang.slice(1) + ' язык' + (g.comparable ? '' : ' (несопоставимы)')), datasets: [
      { label: A, data: c.groups.map(g => +g.a.gain.toFixed(1)), backgroundColor: ctx => grad(ctx, edColor(A)), borderRadius: 8, maxBarThickness: 56 },
      { label: B, data: c.groups.map(g => +g.b.gain.toFixed(1)), backgroundColor: ctx => grad(ctx, edColor(B)), borderRadius: 8, maxBarThickness: 56 }] },
      options: { layout: { padding: { top: 20 } }, scales: { y: { beginAtZero: true, grid: U.grid, border: { display: false }, title: { display: true, text: 'прирост, баллы' } }, x: { grid: U.noGrid } }, plugins: { tooltip: { callbacks: { label: i => { const g = c.groups[i.dataIndex]; const s = i.datasetIndex ? g.b : g.a; return ` ${i.dataset.label}: +${U.f1(s.gain)} (n = ${s.n}, вход ${U.f1(s.pre)})`; } } } } },
      plugins: [{ id: 'gl', afterDatasetsDraw(ch) { const { ctx } = ch; ctx.save(); ctx.font = '650 12px "Inter","Segoe UI",sans-serif'; ctx.fillStyle = '#3a3a3c'; ctx.textAlign = 'center';
        ch.data.datasets.forEach((d, di) => ch.getDatasetMeta(di).data.forEach((b, i) => ctx.fillText('+' + U.f1(d.data[i]), b.x, b.y - 6))); ctx.restore(); } }] });
  }

  /* ================= ДАННЫЕ ================= */
  function parseCSV(txt, defYear) {
    const lines = txt.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) throw 'В файле нет строк с данными.';
    const sep = [';', '\t', ','].sort((a, b) => lines[0].split(b).length - lines[0].split(a).length)[0];
    const head = lines[0].split(sep).map(h => h.trim().toLowerCase());
    const find = (...k) => head.findIndex(h => k.some(x => h.includes(x)));
    const ix = { year: find('год'), id: find('id', 'ученик'), cls: find('класс'), lang: find('язык'), tb: find('учебник', 'издан'), goal: find('код', 'цель'), h: find('час'), pre: find('вход'), post: find('итог') };
    const need = { id: 'id', cls: 'класс', lang: 'язык', tb: 'учебник', goal: 'код цели', h: 'часы', pre: 'входной', post: 'итоговый' };
    const miss = Object.keys(need).filter(k => ix[k] < 0).map(k => need[k]);
    if (miss.length) throw 'Не найдены столбцы: ' + miss.join(', ') + '.';
    const num = v => +String(v || '').replace(',', '.');
    const rows = lines.slice(1).map(l => { const c = l.split(sep).map(x => x.trim()); const cls = c[ix.cls] || '';
      return { year: ix.year >= 0 && c[ix.year] ? c[ix.year] : defYear, studentId: c[ix.id], grade: parseInt(cls) || 5, cls, lang: (c[ix.lang] || '').toLowerCase(), textbook: c[ix.tb], goal: c[ix.goal], hours: num(c[ix.h]), pre: num(c[ix.pre]), post: num(c[ix.post]) }; })
      .filter(r => r.studentId && r.goal && !isNaN(r.pre) && !isNaN(r.post));
    if (!rows.length) throw 'Не удалось прочитать ни одной строки с баллами.';
    return rows;
  }
  function data(el, head) {
    const db = DDC.db.get(); head('');
    el.innerHTML = `<div class="grid g2">
      <div class="card"><h2>Загрузить диагностику</h2><div class="card-sub">CSV из Excel: одна строка — один ученик по одной цели</div>
        <div class="row" style="margin-bottom:12px"><label class="f">Учебный год<input type="text" id="upYear" value="2026-2027" style="width:140px"></label><label class="f">Название<input type="text" id="upName" placeholder="Диагностика 5 классов" style="width:220px"></label></div>
        <label class="drop" id="drop" for="csv" style="padding:30px"><input type="file" id="csv" accept=".csv,.txt"><div class="ic">${U.icon('upload', 26)}</div><b>Перетащите CSV или нажмите</b><span class="mut small">Столбцы: год; id; класс; язык; учебник; код цели; часы; входной; итоговый</span></label>
        <div class="row" style="margin-top:12px"><button class="btn" id="copyTpl" type="button">Скопировать шаблон</button><button class="btn" id="resetDb" type="button">Вернуть демо-данные</button><span class="small" id="upMsg" role="status"></span></div></div>
      <div class="card"><h2>База школы</h2><div class="card-sub">Одна база для всех кабинетов. Онлайн — в облаке, все кабинеты видят изменения сразу. Без интернета — в браузере.</div>
        ${[['schools', 'школы', db.schools.length], ['users', 'пользователи и роли', db.users.length], ['datasets', 'наборы диагностики', db.datasets.length], ['results', 'результаты учеников по целям', DDC.db.allRows().length], ['constraints', 'ограничения методиста', 1], ['ktp_history', 'КТП учителей со статусами', db.ktpHistory.length]].map(([t, d, n]) => `<div class="check"><i class="y">${U.icon('db', 12, 2.4)}</i><div style="flex:1"><b>${t}</b> <span class="mut">— ${d}</span></div><b class="num">${n}</b></div>`).join('')}</div>
    </div>
    <div class="card mt"><h2>Наборы данных</h2><div class="tbl" style="margin-top:12px"><table class="t"><thead><tr><th>Набор</th><th>Учебный год</th><th>Учеников</th><th>Записей</th><th>Источник</th><th></th></tr></thead><tbody>
      ${db.datasets.map(d => `<tr><td><b>${U.esc(d.name)}</b></td><td>${U.esc(d.year)}</td><td>${new Set(d.rows.map(r => r.studentId)).size}</td><td>${d.rows.length}</td><td>${d.demo ? '<span class="tag warn">демонстрационные</span>' : '<span class="tag ac">загружено</span>'}</td><td style="text-align:right"><button class="btn" data-del="${U.esc(d.id)}" type="button">Удалить</button></td></tr>`).join('') || '<tr><td colspan="6" class="mut">База пуста.</td></tr>'}
    </tbody></table></div></div>`;
    const drop = U.$('drop'); const msg = U.$('upMsg');
    const load = file => { const fr = new FileReader(); fr.onload = () => { try { const rows = parseCSV(fr.result, U.$('upYear').value.trim() || 'без года'); DDC.db.addDataset({ id: 'up-' + Date.now(), name: U.$('upName').value.trim() || file.name, year: [...new Set(rows.map(r => r.year))].join(', '), source: 'upload', demo: false, uploadedAt: new Date().toISOString(), rows }); DDC.app.refresh(); } catch (e) { msg.style.color = 'var(--bad)'; msg.textContent = String(e); } }; fr.readAsText(file, 'utf-8'); };
    U.$('csv').addEventListener('change', e => e.target.files[0] && load(e.target.files[0]));
    ['dragover', 'dragenter'].forEach(x => drop.addEventListener(x, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(x => drop.addEventListener(x, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => e.dataTransfer.files[0] && load(e.dataTransfer.files[0]));
    el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { DDC.db.removeDataset(b.dataset.del); DDC.app.refresh(); }));
    U.$('resetDb').addEventListener('click', () => { DDC.db.reset(); DDC.app.refresh(); });
    U.$('copyTpl').addEventListener('click', async () => { try { await navigator.clipboard.writeText('год;id;класс;язык;учебник;код цели;часы;входной;итоговый\n2026-2027;S0001;5А;казахский;Издание А;5.1.2.16;4;38;52'); msg.textContent = 'Шаблон скопирован.'; } catch (e) { msg.textContent = 'Не удалось скопировать.'; } });
  }

  /* ================= ОГРАНИЧЕНИЯ ================= */
  function limits(el, head) {
    const c = DDC.db.get().constraints; const years = U.uniq(DDC.db.allRows(), 'year'); head('');
    el.innerHTML = `<div class="grid g2" style="align-items:start">
      <div class="card"><h2>Темы, которые нельзя трогать</h2><div class="card-sub">Часы повторения у отмеченных целей не забираются и не добавляются</div>
        ${DDC.GOALS.map(g => `<label class="check" style="cursor:pointer;align-items:center"><input type="checkbox" data-lock="${g.code}"${c.lockedGoals.includes(g.code) ? ' checked' : ''}><div style="flex:1"><b>${g.code}</b> ${U.esc(g.name)}</div>${g.mandatory ? '<span class="tag ac">обязательная</span>' : ''}</label>`).join('')}</div>
      <div class="grid">
        <div class="card"><h2>Уроки и часы</h2>
          <label class="f" style="margin-top:12px">Номера уроков КТП, которые нельзя менять<input type="text" id="lockNos" value="${U.esc(c.lockedLessonNos.join(', '))}" placeholder="например: 170, 171"></label>
          <label class="f" style="margin-top:12px">Сколько часов повторения можно перенести за один план<input type="number" id="maxMoved" min="0" max="10" value="${c.maxMovedHours}" style="width:100px"></label>
          <label class="f" style="margin-top:12px">Данные для расчётов учителя<select id="useYears">${U.options(years, c.useYears, 'Все учебные годы')}</select></label>
          <div class="row" style="margin-top:16px"><button class="btn pri" id="saveLim" type="button">Сохранить</button><span class="small" id="limMsg" role="status"></span></div></div>
        <div class="card"><h2>Правила, которые действуют всегда</h2>
          ${['Учебник не меняется', 'Обязательные цели сохраняются', 'Общее количество часов не меняется', 'Основные уроки, БЖБ и ТЖБ не затрагиваются', 'Меняются только разрешённые уроки повторения', `При выборке меньше ${R.planMinSample} учеников план не меняется автоматически`].map(t => `<div class="check"><i class="y">✓</i><div>${t}</div></div>`).join('')}
          <p class="small mut" style="margin-top:10px">Методология ${U.esc(R.version)}: порог освоения ${R.masteryThreshold}, трудная тема ниже ${R.problemBelowPct}%, донор от ${R.donorAtLeastPct}%.</p></div>
      </div></div>`;
    U.$('saveLim').addEventListener('click', () => {
      DDC.db.setConstraints({ lockedGoals: [...el.querySelectorAll('[data-lock]:checked')].map(x => x.dataset.lock), lockedLessonNos: U.$('lockNos').value.split(/[,;\s]+/).map(Number).filter(n => n > 0), maxMovedHours: Math.max(0, +U.$('maxMoved').value || 0), useYears: U.$('useYears').value });
      U.$('limMsg').style.color = 'var(--ok)'; U.$('limMsg').textContent = 'Сохранено — учитель увидит новые рамки.';
    });
  }

  return { overview, goals, editions, data, limits, heatmap, edColor, okShare, st };
})();
