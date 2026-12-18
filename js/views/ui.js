/* Общие помощники интерфейса: экранирование, иконки, логотип, маскот, графики (Chart.js). */
window.DDC = window.DDC || {};
DDC.BRAND = { name: 'Jospar', nameKz: 'Жоспар', tagline: 'план для трудных тем', mascot: 'Зерек' };
DDC.ui = (function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const R = () => DDC.RULES;
  const I = {
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2zM20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2z"/>',
    inbox: '<path d="M4 13l2.5-8h11L20 13v6H4z"/><path d="M4 13h5l1 2h4l1-2h5"/>',
    db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    doc: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 7M21 20c0-2.6-1.7-4.9-4-5.7"/>',
    trend: '<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'
  };
  const icon = (n, s = 20, w = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;

  /* Логотип Jospar: сетка плана (жоспар) + буква J; лаймовая клетка — найденная трудная тема. */
  const logo = (s = 40) => `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-label="Jospar" style="flex:none"><rect width="48" height="48" rx="11" fill="#111111"/><path transform="translate(6.371,36.457) scale(0.03394,-0.03394)" d="M18 369H221V344Q221 256 257.5 209.5Q294 163 379 163Q462 163 500.0 206.5Q538 250 538 328V750H745V317Q745 213 699.0 138.0Q653 63 571.0 23.5Q489 -16 379 -16Q271 -16 189.5 25.0Q108 66 63.5 143.5Q19 221 19 328Z" fill="#fff"/><rect x="34.00" y="11.00" width="7.02" height="7.02" fill="#ffc857"/></svg>`;
  const wordmark = (h = 20, ink = '#111111', dot = '#ffc857') => `<svg height="${h}" width="${Math.round(h * 3.7658)}" viewBox="0 0 451.9 120" aria-label="Jospar" style="display:block"><path transform="translate(0.00,96.29) scale(0.09677,-0.09677)" d="M18 369H221V344Q221 256 257.5 209.5Q294 163 379 163Q462 163 500.0 206.5Q538 250 538 328V750H745V317Q745 213 699.0 138.0Q653 63 571.0 23.5Q489 -16 379 -16Q271 -16 189.5 25.0Q108 66 63.5 143.5Q19 221 19 328Z" fill="${ink}"/><path transform="translate(77.03,96.29) scale(0.09677,-0.09677)" d="M396 -16Q286 -16 204.0 21.5Q122 59 76.0 127.5Q30 196 30 285Q30 376 76.0 444.0Q122 512 204.0 550.0Q286 588 396 588Q505 588 587.5 550.0Q670 512 716.0 444.0Q762 376 762 285Q762 196 716.0 127.5Q670 59 587.5 21.5Q505 -16 396 -16ZM396 135Q446 135 481.5 153.0Q517 171 536.0 205.0Q555 239 555 285Q555 333 536.0 366.5Q517 400 481.5 418.0Q446 436 396 436Q346 436 310.0 418.0Q274 400 255.0 366.5Q236 333 236 286Q236 239 255.0 205.0Q274 171 310.0 153.0Q346 135 396 135Z" fill="${ink}"/><path transform="translate(152.71,96.29) scale(0.09677,-0.09677)" d="M718 186Q718 120 678.0 75.0Q638 30 564.0 7.0Q490 -16 386 -16Q279 -16 198.5 10.0Q118 36 73.0 83.0Q28 130 25 192H232Q239 169 259.5 152.5Q280 136 314.0 127.5Q348 119 395 119Q456 119 487.5 131.0Q519 143 519 167Q519 186 495.0 195.5Q471 205 413 210L312 218Q211 225 151.5 248.5Q92 272 66.0 309.5Q40 347 40 395Q40 460 80.5 502.5Q121 545 193.5 566.5Q266 588 363 588Q459 588 534.0 563.0Q609 538 654.0 493.5Q699 449 706 389H499Q494 408 477.0 423.5Q460 439 430.0 449.0Q400 459 353 459Q298 459 269.5 447.0Q241 435 241 413Q241 396 258.5 386.0Q276 376 324 372L457 362Q556 356 613.0 333.5Q670 311 694.0 274.0Q718 237 718 186Z" fill="${ink}"/><path transform="translate(224.13,96.29) scale(0.09677,-0.09677)" d="M56 571H261V407L252 383V223L261 176V-165H56ZM196 285Q209 378 250.5 445.5Q292 513 356.0 550.5Q420 588 501 588Q585 588 648.5 550.0Q712 512 747.5 444.0Q783 376 783 285Q783 196 747.5 127.5Q712 59 648.5 21.5Q585 -16 501 -16Q420 -16 356.0 21.5Q292 59 251.0 127.0Q210 195 196 285ZM577 285Q577 328 559.5 361.0Q542 394 510.5 413.0Q479 432 439 432Q398 432 361.0 413.0Q324 394 296.0 361.0Q268 328 253 285Q268 243 296.0 210.0Q324 177 361.0 158.5Q398 140 439 140Q479 140 510.5 158.5Q542 177 559.5 210.0Q577 243 577 285Z" fill="${ink}"/><path transform="translate(302.03,96.29) scale(0.09677,-0.09677)" d="M572 0 546 206 573 285 546 364 572 571H784L748 286L784 0ZM620 285Q606 195 564.5 127.0Q523 59 459.5 21.5Q396 -16 315 -16Q231 -16 167.5 21.5Q104 59 68.0 127.5Q32 196 32 285Q32 376 68.0 444.0Q104 512 167.5 550.0Q231 588 315 588Q396 588 459.5 550.5Q523 513 565.0 445.5Q607 378 620 285ZM239 285Q239 243 256.5 210.0Q274 177 305.0 158.5Q336 140 376 140Q418 140 455.0 158.5Q492 177 520.0 210.0Q548 243 562 285Q548 328 520.0 361.0Q492 394 455.0 413.0Q418 432 376 432Q336 432 305.0 413.0Q274 394 256.5 361.0Q239 328 239 285Z" fill="${ink}"/><path transform="translate(381.00,96.29) scale(0.09677,-0.09677)" d="M29 571H237L271 367V0H67V379ZM539 580V406Q509 412 482.5 414.5Q456 417 434 417Q390 417 353.0 399.5Q316 382 293.5 342.0Q271 302 271 235L232 283Q240 345 256.0 399.5Q272 454 299.5 496.5Q327 539 368.0 563.5Q409 588 468 588Q485 588 503.0 586.0Q521 584 539 580Z" fill="${ink}"/><path transform="translate(435.48,96.29) scale(0.09677,-0.09677)" d="M0 0H150V150H0Z" fill="${dot}"/></svg>`;

  /* Вместо маскота — фирменный знак-помощник (плоский, в стиле логотипа). mood не используется, оставлен для совместимости. */
  function mascot(s = 64) {
    return `<span style="flex:none;display:inline-grid;place-items:center;width:${s}px;height:${s}px;border-radius:${Math.round(s * .28)}px;background:#f2f2f4">${logo(Math.round(s * .62))}</span>`;
  }
  /* Персонаж-помощник (иллюстрация команды, assets/teacher-mascot.png). */
  const persona = (h = 220, style = '') => `<img src="assets/teacher-mascot.png" alt="" height="${h}" style="display:block;height:${h}px;width:auto;${style}">`;
  /* Иллюстрация для экрана входа: диаграмма → найденная тема → строка КТП. Плоско, в цветах бренда. */
  const hero = () => `<svg viewBox="0 0 520 300" width="100%" style="max-width:560px;display:block" aria-hidden="true">
    <g transform="translate(10 40) rotate(-4)"><rect width="250" height="200" rx="18" fill="#fff"/>
      <rect x="22" y="22" width="90" height="10" rx="5" fill="#17211d"/><rect x="22" y="40" width="140" height="7" rx="3.5" fill="#d9e2de"/>
      ${[70, 92, 58, 104, 34, 86].map((h, i) => `<rect x="${26 + i * 36}" y="${176 - h}" width="24" height="${h}" rx="4" fill="${i === 4 ? '#ff453a' : '#d1d1d6'}"/>`).join('')}
      <path d="M18 112h214" stroke="#17211d" stroke-dasharray="4 5" stroke-width="1.5" opacity=".5"/><rect x="180" y="96" width="44" height="18" rx="9" fill="#17211d"/><text x="202" y="109" font-size="11" font-weight="700" fill="#fff" text-anchor="middle" font-family="Segoe UI,Inter,sans-serif">60%</text></g>
    <g transform="translate(232 92) rotate(3)"><rect width="268" height="180" rx="18" fill="#fff"/>
      <rect x="22" y="22" width="70" height="10" rx="5" fill="#17211d"/><rect x="100" y="22" width="40" height="10" rx="5" fill="#d9e2de"/>
      ${[0, 1, 2, 3].map(i => `<rect x="22" y="${50 + i * 30}" width="224" height="22" rx="7" fill="${i === 2 ? '#ffc857' : '#f2effa'}"/><rect x="32" y="${58 + i * 30}" width="${[120, 96, 140, 84][i]}" height="6" rx="3" fill="${i === 2 ? '#17211d' : '#c9d3cf'}"/>`).join('')}
      <rect x="198" y="113" width="40" height="14" rx="7" fill="#17211d"/><text x="218" y="123.5" font-size="10" font-weight="700" fill="#ffc857" text-anchor="middle" font-family="Segoe UI,Inter,sans-serif">+1 ч</text></g>
    <g transform="translate(452 70)">${logo(50)}</g></svg>`;

  /* цвета статусов (с подписью рядом — цвет не единственный носитель смысла) */
  const statusColor = m => m.status === 'insufficient' ? '#b9c3bf' : m.status === 'problem' ? '#d9573f' : m.status === 'mastered' ? '#3a3a3c' : '#636366';
  const statusTag = m => m.status === 'insufficient' ? '<span class="tag">мало данных</span>' : m.status === 'problem' ? '<span class="tag bad">трудная тема</span>' : m.status === 'mastered' ? '<span class="tag ok">освоена</span>' : '<span class="tag warn">средне</span>';
  const relTag = m => m.rel === 'hidden' ? `<span class="tag">n &lt; ${R().hideBelow}, скрыто</span>` : m.rel === 'low' ? `<span class="tag line" title="Выборка ${R().hideBelow}–${R().reliableFrom - 1}: погрешность большая">низкая надёжность ±${Math.round(m.ci)}</span>` : '<span class="tag ok">надёжно</span>';
  function heat(pc) { if (pc == null) return '#f5f5f7'; return pc < 60 ? '#fff1f0' : pc < 80 ? '#6e6e73' : '#1d1d1f'; }

  /* ---------- графики ---------- */
  const charts = {};
  const FONT = '"Inter","Segoe UI",system-ui,sans-serif';
  function chart(id, cfg) {
    if (charts[id]) { charts[id].destroy(); delete charts[id]; }
    const el = document.getElementById(id); if (!el || !window.Chart) return;
    Chart.defaults.font.family = FONT; Chart.defaults.font.size = 12; Chart.defaults.color = '#86868b';
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, animation: { duration: 500 } }, cfg.options || {});
    cfg.options.plugins = Object.assign({ legend: { display: false }, tooltip: { backgroundColor: '#17211d', padding: 10, cornerRadius: 10, titleFont: { weight: '600' }, displayColors: true, boxPadding: 4 } }, cfg.options.plugins || {});
    if (DDC.i18n && DDC.i18n.lang() === 'kz') {
      const T = DDC.i18n.tr; const d = cfg.data;
      if (d.labels) d.labels = d.labels.map(T); (d.datasets || []).forEach(x => { if (x.label) x.label = T(x.label); });
      Object.values(cfg.options.scales || {}).forEach(sc => { if (sc.title && sc.title.text) sc.title.text = T(sc.title.text); });
      const cb = (cfg.options.plugins.tooltip && cfg.options.plugins.tooltip.callbacks) || {};
      ['title', 'label'].forEach(k => { if (cb[k]) { const f = cb[k]; cb[k] = (...a) => { const v = f(...a); return Array.isArray(v) ? v.map(T) : T(v); }; } });
      (cfg.plugins || []).forEach(pl => { if (pl.afterDatasetsDraw && pl.id && pl.id.startsWith('thr')) { } });
    }
    charts[id] = new Chart(el, cfg); return charts[id];
  }
  /* вертикальная/горизонтальная линия порога */
  const thresholdLine = (value, label, axis = 'x') => ({ id: 'thr' + axis, afterDatasetsDraw(c) {
    const { ctx, chartArea: a, scales } = c; const sc = scales[axis]; if (!sc) return; const p = sc.getPixelForValue(value);
    ctx.save(); ctx.strokeStyle = '#17211d'; ctx.globalAlpha = .55; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2; ctx.beginPath();
    if (axis === 'x') { ctx.moveTo(p, a.top - 6); ctx.lineTo(p, a.bottom); } else { ctx.moveTo(a.left, p); ctx.lineTo(a.right, p); }
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.fillStyle = '#3c4844'; ctx.font = '600 11px ' + FONT;
    if (axis === 'x') { ctx.textAlign = 'center'; ctx.fillText(label, p, a.top - 10); } else { ctx.textAlign = 'right'; ctx.fillText(label, a.right, p - 6); }
    ctx.restore(); } });
  const grid = { color: 'rgba(0,0,0,.06)', drawTicks: false }, noGrid = { display: false };

  return {
    $: id => document.getElementById(id), esc, icon, logo, wordmark, mascot, hero, persona,
    f0: v => Math.round(v), f1: v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ','),
    pct: v => v == null ? '—' : Math.round(v) + '%',
    statusColor, statusTag, relTag, heat, chart, thresholdLine, grid, noGrid,
    uniq: (rows, k) => [...new Set(rows.map(r => r[k]))].sort(),
    options(list, cur, allLabel) { return (allLabel ? `<option value="all">${esc(allLabel)}</option>` : '') + list.map(v => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(v)}</option>`).join(''); },
    plural(n, a, b, c) { const m10 = n % 10, m100 = n % 100; return n + ' ' + (m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c); },
    STATUS: { confirmed: ['Черновик', ''], sent: ['На рассмотрении МО', 'warn'], mo: ['Рассмотрено МО', 'ac'], approved: ['Согласовано', 'ok'], returned: ['Возвращено', 'bad'] },
    statusTag2(s) { const x = DDC.ui.STATUS[s] || [s, '']; return `<span class="tag ${x[1]}">${x[0]}</span>`; },
    stepper(item) {
      const order = ['confirmed', 'sent', 'mo', 'approved'], names = ['Черновик', 'Отправлено', 'Рассмотрено МО', 'Согласовано ЗДУР'];
      const cur = item.status === 'returned' ? 0 : order.indexOf(item.status);
      const back = item.status === 'returned' ? [...item.log].reverse().find(l => l.action.startsWith('Возвращено')) : null;
      return `<div class="stepper">${names.map((n, i) => `<span class="${i <= cur ? 'done' : i === cur + 1 ? 'on' : ''}"><i>${i <= cur ? '✓' : i + 1}</i>${n}</span>`).join('')}</div>` +
        (back ? `<div class="note bad" style="margin-top:8px"><b>Вернули на доработку:</b> ${esc(back.comment || '')} <span class="mut">— ${esc(back.who)}</span></div>` : '') +
        `<details class="log"><summary>Журнал действий (${item.log.length})</summary>${item.log.map(l => `<div><span class="mut">${new Date(l.at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span> · <b>${esc(l.who)}</b>: ${esc(l.action)}${l.comment ? ' — «' + esc(l.comment) + '»' : ''}</div>`).join('')}</details>`;
    }
  };
})();
