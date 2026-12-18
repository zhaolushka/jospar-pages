/* Общие помощники интерфейса. */
window.DDC = window.DDC || {};
DDC.ui = {
  $: id => document.getElementById(id),
  esc: v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  f0: v => Math.round(v), f1: v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ','),
  statusTag(m) {
    if (m.status === 'insufficient') return '<span class="tag t-gray">скрыто: n &lt; ' + DDC.RULES.hideBelow + '</span>';
    if (m.status === 'problem') return '<span class="tag t-bad">проблемная</span>';
    if (m.status === 'mastered') return '<span class="tag t-ok">освоена</span>';
    return '<span class="tag t-mid">средняя</span>';
  },
  color(m) { return m.status === 'insufficient' ? 'var(--mut)' : m.status === 'problem' ? 'var(--bad)' : m.status === 'mastered' ? 'var(--ok)' : 'var(--mid)'; },
  bar(pc, color, mark) { return `<div class="bar"><i style="width:${Math.max(0, Math.min(100, pc))}%;background:${color}"></i>${mark != null ? `<b style="left:${mark}%"></b>` : ''}</div>`; },
  options(list, cur, allLabel) { return (allLabel ? `<option value="all">${allLabel}</option>` : '') + list.map(v => `<option value="${DDC.ui.esc(v)}"${v === cur ? ' selected' : ''}>${DDC.ui.esc(v)}</option>`).join(''); },
  uniq: (rows, k) => [...new Set(rows.map(r => r[k]))].sort(),
  relTag(m) { return m.rel === 'hidden' ? '<span class="tag t-gray">мало данных</span>' : m.rel === 'low' ? `<span class="tag t-line" title="Выборка ${DDC.RULES.hideBelow}–${DDC.RULES.reliableFrom - 1}: доверительный интервал широкий">низкая надёжность ±${Math.round(m.ci)}</span>` : '<span class="tag t-okl">надёжно</span>'; },
  spark(trend) { if (!trend || trend.length < 2) return '<span class="mut">—</span>'; const d = trend[trend.length - 1].pc - trend[0].pc; return `<span class="trend ${d <= -3 ? 'dn' : d >= 3 ? 'up' : ''}" title="${trend.map(t => t.year + ': ' + Math.round(t.pc) + '% (n=' + t.n + ')').join('; ')}">${trend.map(t => Math.round(t.pc)).join(' → ')}% ${d <= -3 ? '↓' : d >= 3 ? '↑' : '→'}</span>`; },
  heat(pc) { if (pc == null) return '#f1f3f2'; const t = Math.max(0, Math.min(1, pc / 100)); const a = [234, 244, 239], b = [14, 94, 72]; const c = a.map((v, i) => Math.round(v + (b[i] - v) * t)); return `rgb(${c.join(',')})`; },
  STATUS: { confirmed: ['Черновик', 't-gray'], sent: ['Отправлено МО', 't-mid'], mo: ['Рассмотрено МО', 't-ac'], approved: ['Согласовано ЗДУР', 't-ok'], returned: ['Возвращено на доработку', 't-bad'] },
  statusTag2(s) { const x = DDC.ui.STATUS[s] || [s, 't-gray']; return `<span class="tag ${x[1]}">${x[0]}</span>`; },
  stepper(item) {
    const order = ['confirmed', 'sent', 'mo', 'approved']; const names = ['Черновик', 'Отправлено', 'Рассмотрено МО', 'Согласовано ЗДУР'];
    const cur = item.status === 'returned' ? 0 : order.indexOf(item.status);
    const back = item.status === 'returned' ? [...item.log].reverse().find(l => l.action.startsWith('Возвращено')) : null;
    return `<div class="stepper">${names.map((n, i) => `<span class="${i < cur ? 'done' : i === cur ? 'on' : ''}"><i>${i < cur ? '✓' : i + 1}</i>${n}</span>`).join('')}</div>` +
      (back ? `<div class="note warn" style="margin-top:8px"><b>Возвращено:</b> ${DDC.ui.esc(back.comment || 'без комментария')} <span class="mut">— ${DDC.ui.esc(back.who)}</span></div>` : '') +
      `<details class="log"><summary>Журнал (${item.log.length})</summary>${item.log.map(l => `<div><span class="mut">${new Date(l.at).toLocaleString('ru-RU')}</span> · <b>${DDC.ui.esc(l.who)}</b>: ${DDC.ui.esc(l.action)}${l.comment ? ' — «' + DDC.ui.esc(l.comment) + '»' : ''}</div>`).join('')}</details>`;
  }
};
