/* ЧТЕНИЕ И СОЗДАНИЕ КТП / ҚТЖ В WORD (.docx). Работает в браузере, без сервера:
   чтение — библиотека mammoth, создание — библиотека docx (обе лежат в папке vendor).
   Понимает русскую и казахскую форму по приказу №130: Бөлім/Раздел, Сабақтың тақырыбы/Тема,
   Оқу мақсаттары/Цели, Сағат саны/Часы, Мерзімі/Сроки, Ескерту/Примечание; строки четвертей; БЖБ/ТЖБ, СОР/СОЧ, қайталау/повторение. */
window.DDC = window.DDC || {};
DDC.ktpIO = (function () {
  const CODE_RE = /\b\d{1,2}\.\d{1,2}\.\d{1,2}\.\d{1,2}\b/g;
  function normType(topic) {
    const s = topic.toLowerCase();
    if (/қайталау|повторени/.test(s)) return 'Повторение';
    if (/тоқсан бойынша жиынтық|жиынтық бағалау|тжб|соч|суммативн|бжб|сор\b|контрольн/.test(s)) return 'Контрольная';
    return 'Основной';
  }
  const kindOf = topic => /тоқсан бойынша|тжб|соч|четверт/i.test(topic) ? 'ТЖБ/СОЧ' : /бжб|сор/i.test(topic) ? 'БЖБ/СОР' : '';

  /* Таблица HTML → сетка с учётом colspan и rowspan (объединённые ячейки), чтобы столбцы не съезжали. */
  function grid(table) {
    const out = []; const carry = []; // carry[col] = { text, left }
    for (const tr of table.querySelectorAll('tr')) {
      const row = []; let col = 0;
      const take = () => { while (carry[col] && carry[col].left > 0) { row[col] = carry[col].text; carry[col].left--; col++; } };
      for (const td of tr.querySelectorAll('td,th')) {
        take();
        const cs = Number(td.getAttribute('colspan') || 1), rs = Number(td.getAttribute('rowspan') || 1);
        const t = td.textContent.replace(/\s+/g, ' ').trim();
        for (let k = 0; k < cs; k++) { row[col] = t; if (rs > 1) carry[col] = { text: t, left: rs - 1 }; col++; }
      }
      take();
      out.push(Array.from(row, v => v || ''));
    }
    return out;
  }

  async function readKtp(source, fileName) {
    const buf = source instanceof ArrayBuffer ? source : await source.arrayBuffer();
    const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buf });
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const text = [...doc.querySelectorAll('p')].map(p => p.textContent.trim()).filter(Boolean).join('\n');
    const pick = re => { const m = text.match(re); return m ? (m[1] || '').trim() : ''; };
    const kzLetters = (text.match(/[әғқңөұүһі]/gi) || []).length;
    const meta = {
      school: pick(/(?:Школа|Мектеп)[:\s]+(.+)/i) || (DDC.SCHOOL && DDC.SCHOOL.name) || '',
      subject: pick(/[«"]([^»"]+)[»"]/) || pick(/(?:Предмет|Пән)[:\s]+(.+)/i),
      grade: parseInt(pick(/(\d{1,2})\s*-?\s*(?:сынып|класс)/i)) || null,
      cls: pick(/(?:Класс|Сынып)[:\s]+(\d{1,2}\s?[А-ЯЁӘҒҚҢӨҰҮҺІA-Z])/i).replace(/\s/g, ''),
      lang: pick(/(?:Язык обучения|Оқыту тілі)[:\s]+([а-яёәғқңөұүһі]+)/i).toLowerCase() || (kzLetters > 50 ? 'казахский' : ''),
      textbookDoc: pick(/(?:Учебник|Оқулық)[:\s]+(.+)/i),
      textbookLine: (text.split(/\n/).find(l => /(?:Учебник|Оқулық)[:\s]/i.test(l)) || '').trim(),
      hoursDeclared: parseInt(pick(/(?:барлығы|всего)[:\s]*(\d+)/i)) || null,
      year: pick(/(?:Учебный год|Оқу жылы)[:\s]+(\S+)/i) || ((fileName || '').match(/20\d\d-20\d\d/) || [''])[0],
      source: fileName || 'КТП.docx', docLang: kzLetters > 50 ? 'kz' : 'ru'
    };
    if (!meta.lang && kzLetters > 50) meta.lang = 'казахский';
    const warnings = [];
    const table = [...doc.querySelectorAll('table')].find(t => /тақырыб|тақырып|тема/i.test(t.textContent));
    if (!table) throw 'В документе не найдена таблица КТП (нужен столбец «Тема урока» / «Сабақтың тақырыбы»).';
    const rows = grid(table);
    const hi = rows.findIndex(r => r.some(c => /тақырыб|тақырып|тема/i.test(c)));
    const head = rows[hi].map(h => h.toLowerCase());
    const col = (...k) => head.findIndex(h => k.some(x => h.includes(x)));
    const secIx = col('бөлім', 'раздел');
    const ix = { no: col('№', 'номер'), section: secIx, topic: head.findIndex((h, i) => i !== secIx && /тақырыб|тақырып|тема/.test(h)), goals: col('мақсат', 'цел', 'код'), hours: col('сағат', 'час'), date: col('мерзім', 'дата', 'срок', 'күні'), note: col('ескерту', 'примеч') };
    if (ix.topic < 0) throw 'Не найден столбец «Тема урока».';
    if (ix.goals < 0) warnings.push('Нет столбца с целями обучения — коды искались в названиях тем.');
    DDC.KTP_GOAL_TEXT = DDC.KTP_GOAL_TEXT || {};
    const lessons = []; let quarter = '', section = '', no = 0;
    for (const [ri, r] of rows.entries()) {
      if (ri <= hi) continue;
      const uniq = [...new Set(r.filter(Boolean))];
      if (uniq.length === 1 && /тоқсан|четверт/i.test(uniq[0])) { quarter = uniq[0]; continue; }
      const topic = r[ix.topic] || '';
      if (!topic || /тоқсан\s+\d+\s*сағат/i.test(topic)) continue;
      if (ix.section >= 0 && r[ix.section] && r[ix.section] !== topic) section = r[ix.section];
      const goalsText = ix.goals >= 0 ? (r[ix.goals] || '') : topic;
      const codes = [...new Set(goalsText.match(CODE_RE) || [])];
      // формулировки целей из самого документа: «5.1.2.16 жай бөлшектерді ортақ бөлімге келтіру;»
      for (const c of codes) { const m = goalsText.match(new RegExp(c.replace(/\./g, '\\.') + '\\s*([^;\\d][^;]*)')); if (m && !DDC.KTP_GOAL_TEXT[c]) DDC.KTP_GOAL_TEXT[c] = m[1].trim().replace(/\.+$/, ''); }
      const hoursRaw = ix.hours >= 0 ? r[ix.hours] : '1';
      const hours = parseFloat((hoursRaw.match(/^\s*(\d+(?:[.,]\d+)?)/) || [0, '1'])[1].replace(',', '.')) || 1;
      const type = normType(topic);
      no++;
      const l = { no: ix.no >= 0 && parseInt(r[ix.no]) ? parseInt(r[ix.no]) : no, quarter, section, topic, codes, code: codes[0] || '', hours, date: ix.date >= 0 ? r[ix.date] : '', note: ix.note >= 0 ? r[ix.note] : '', type, kind: kindOf(topic), rowIndex: ri };
      if (type !== 'Контрольная' && !codes.length) { const m = DDC.ai.matchGoal(l); if (m.code) { l.codes = [m.code]; l.code = m.code; l.matchedBy = m.how; l.check = true; } else { l.matchedBy = 'цель не найдена'; l.check = true; } }
      else l.matchedBy = type === 'Контрольная' && !codes.length ? 'контрольная работа' : 'по коду цели';
      lessons.push(l);
    }
    if (!meta.textbookDoc) warnings.push('Учебник не указан в документе — выберите издание вручную.');
    if (!meta.cls) warnings.push('Буква класса не указана в документе — укажите класс.');
    const total = lessons.reduce((s, l) => s + l.hours, 0);
    if (meta.hoursDeclared && meta.hoursDeclared !== total) warnings.push(`В пояснительной записке указано ${meta.hoursDeclared} ч, в таблице найдено ${total} ч.`);
    return { meta, lessons, warnings, buffer: buf };
  }

  async function buildKtpDocx(ktp, final, accepted, checks, ctx) {
    const D = window.docx; const kz = ktp.meta.docLang === 'kz';
    const changed = new Map(accepted.map(c => [c.no, c]));
    const W = [500, 2100, 4300, 3800, 700, 1000, 2300];
    const cell = (t, w, opt = {}) => new D.TableCell({ width: { size: w, type: D.WidthType.DXA }, columnSpan: opt.span, shading: opt.fill ? { fill: opt.fill, type: D.ShadingType.CLEAR, color: 'auto' } : undefined,
      children: [new D.Paragraph({ children: [new D.TextRun({ text: String(t ?? ''), bold: !!opt.bold, size: 18, font: 'Arial' })] })] });
    const heads = kz ? ['№', 'Бөлім / Ауыспалы тақырыптар', 'Сабақтың тақырыбы', 'Оқу мақсаттары', 'Сағат саны', 'Мерзімі', 'Ескерту'] : ['№', 'Раздел / Сквозные темы', 'Тема урока', 'Цели обучения', 'Часы', 'Сроки', 'Примечание'];
    const trs = [new D.TableRow({ tableHeader: true, children: heads.map((t, i) => cell(t, W[i], { bold: true, fill: 'E4F4EE' })) })];
    let q = '', sec = '';
    for (const l of final) {
      if (l.quarter && l.quarter !== q) { q = l.quarter; trs.push(new D.TableRow({ children: [cell(q, W.reduce((a, b) => a + b, 0), { bold: true, span: 7, fill: 'F3F5F6' })] })); }
      const ch = changed.has(l.no);
      const goals = (l.codes || []).map(c => `${c} ${DDC.engine.goalNameKz(c)}`).join('; ');
      trs.push(new D.TableRow({ children: [l.no, l.section !== sec ? l.section : '', l.topic, goals, l.hours, l.date, ch ? (l.note || '') : (l.note || '')].map((t, i) => cell(t, W[i], { fill: ch ? 'FFF3C4' : undefined })) }));
      sec = l.section;
    }
    const P = (text, o = {}) => new D.Paragraph({ spacing: { after: 60 }, heading: o.h, children: [new D.TextRun({ text, bold: !!o.bold, size: o.size || 21, font: 'Arial', color: o.color })] });
    const children = [
      P(kz ? 'Күнтізбелік-тақырыптық жоспар (жаңартылған)' : 'Календарно-тематическое планирование (обновлённое)', { h: D.HeadingLevel.HEADING_1, bold: true, size: 30 }),
      P(`${kz ? 'Мектеп' : 'Школа'}: ${ktp.meta.school || '—'}   ·   ${kz ? 'Пән' : 'Предмет'}: ${ktp.meta.subject || '—'}   ·   ${kz ? 'Сынып' : 'Класс'}: ${ktp.meta.cls || ktp.meta.grade || '—'}   ·   ${kz ? 'Оқыту тілі' : 'Язык обучения'}: ${ktp.meta.lang || '—'}`),
      P(`${kz ? 'Оқулық' : 'Учебник'}: ${ktp.meta.textbookDoc || ktp.meta.textbook || '—'}   ·   ${kz ? 'Оқу жылы' : 'Учебный год'}: ${ktp.meta.year || '—'}`),
      P(`${kz ? 'Өзгерістерді мұғалім растады' : 'Изменения подтверждены учителем'} ${new Date().toLocaleDateString('ru-RU')}. ${kz ? 'Есептеу' : 'Расчёт'}: ${DDC.RULES.version}.`, { color: '555555', size: 19 }),
      ...(ctx.approval || []).map(a => P(a, { color: '167A5F', size: 19, bold: true })),
      ...(ctx.demo ? [P(kz ? 'Есептеу демонстрациялық (синтетикалық) деректер бойынша жүргізілді.' : 'Расчёт выполнен на демонстрационных (синтетических) данных.', { color: 'B45309', size: 19, bold: true })] : []),
      new D.Table({ width: { size: W.reduce((a, b) => a + b, 0), type: D.WidthType.DXA }, columnWidths: W, rows: trs }),
      P(''), P(kz ? 'Өзгерістердің негіздемесі' : 'Обоснование изменений', { h: D.HeadingLevel.HEADING_2, bold: true, size: 25 }),
      ...(accepted.length ? accepted.map(c => P('• ' + ctx.explain(c), { size: 19 })) : [P(kz ? 'Өзгеріс жоқ.' : 'Изменений нет.')]),
      P(''), P(kz ? 'Міндетті шектеулерді тексеру' : 'Проверка обязательных ограничений', { h: D.HeadingLevel.HEADING_2, bold: true, size: 25 }),
      ...checks.map(c => P(`${c.ok ? '✓' : '✗'} ${c.name}. ${c.detail}`, { size: 19 }))
    ];
    const doc = new D.Document({ styles: { default: { document: { run: { font: 'Arial', size: 20 } } } },
      sections: [{ properties: { page: { size: { orientation: D.PageOrientation.LANDSCAPE, width: 11906, height: 16838 }, margin: { top: 800, bottom: 800, left: 800, right: 800 } } }, children }] });
    return D.Packer.toBlob(doc);
  }

  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function demoBuffer() { const bin = atob(DDC.DEMO_KTP.b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }

  /* ПРАВКА ИСХОДНОГО ФАЙЛА: берём документ учителя как есть и меняем только принятые строки.
     Вся вёрстка, шрифты, нумерация и шапка остаются прежними; изменённые ячейки — жёлтые, в «Ескерту» — пометка,
     в конце документа — обоснование и проверки. */
  async function patchOriginal(buffer, ktp, accepted, checks, ctx) {
    const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const zip = await JSZip.loadAsync(buffer);
    const xml = await zip.file('word/document.xml').async('string');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const el = (n, attrs) => { const e = doc.createElementNS(W, 'w:' + n); Object.entries(attrs || {}).forEach(([k, v]) => e.setAttributeNS(W, 'w:' + k, v)); return e; };
    const kids = (node, name) => [...node.childNodes].filter(n => n.localName === name);
    const tbl = [...doc.getElementsByTagNameNS(W, 'tbl')].find(t => /тақырыб|тақырып|тема/i.test(t.textContent));
    if (!tbl) throw 'Таблица КТП не найдена в исходном файле.';
    const trs = kids(tbl, 'tr');
    const head = trs.findIndex(tr => /тақырыб|тақырып|тема/i.test(tr.textContent));
    const htxt = kids(trs[head], 'tc').map(tc => tc.textContent.toLowerCase());
    const find = re => htxt.findIndex(re);
    const sec = find(h => /бөлім|раздел/.test(h));
    const cTopic = htxt.findIndex((h, i) => i !== sec && /тақырыб|тақырып|тема/.test(h));
    const cGoal = find(h => /мақсат|цел/.test(h)), cNote = find(h => /ескерту|примеч/.test(h));
    const kz = ktp.meta.docLang === 'kz';
    function setText(tc, text, bold) {
      const ps = kids(tc, 'p'); const p = ps[0] || tc.appendChild(el('p'));
      ps.slice(1).forEach(x => tc.removeChild(x));
      const runs = kids(p, 'r'); const rPr = runs[0] && kids(runs[0], 'rPr')[0];
      [...p.childNodes].filter(n => n.localName !== 'pPr').forEach(n => p.removeChild(n));
      const r = el('r'); const pr = rPr ? rPr.cloneNode(true) : el('rPr'); if (bold && !kids(pr, 'b').length) pr.insertBefore(el('b'), pr.firstChild); r.appendChild(pr);
      const t = el('t'); t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); t.textContent = text; r.appendChild(t); p.appendChild(r);
    }
    function shade(tc) {
      let pr = kids(tc, 'tcPr')[0]; if (!pr) { pr = el('tcPr'); tc.insertBefore(pr, tc.firstChild); }
      kids(pr, 'shd').forEach(x => pr.removeChild(x));
      const sh = el('shd', { val: 'clear', color: 'auto', fill: 'FFF3C4' });
      const after = ['noWrap', 'tcMar', 'textDirection', 'tcFitText', 'vAlign', 'hideMark'];
      const before = [...pr.childNodes].find(n => after.includes(n.localName));
      before ? pr.insertBefore(sh, before) : pr.appendChild(sh);
    }
    const changed = [];
    for (const ch of accepted) {
      const l = ktp.lessons.find(x => x.no === ch.no); if (!l || l.rowIndex == null) continue;
      const tr = trs[l.rowIndex]; if (!tr) continue;
      const tcs = kids(tr, 'tc');
      if (tcs[cTopic]) setText(tcs[cTopic], ch.after.topic, true);
      const gtxt = (DDC.KTP_GOAL_TEXT && DDC.KTP_GOAL_TEXT[ch.to.code]) || (kz ? DDC.engine.goalNameKz(ch.to.code) : ch.to.name);
      if (cGoal >= 0 && tcs[cGoal]) setText(tcs[cGoal], `${ch.to.code} ${gtxt};`);
      if (cNote >= 0 && tcs[cNote]) setText(tcs[cNote], kz ? '+1 сағ қайталау — диагностика деректері бойынша' : '+1 ч повторения по данным диагностики');
      tcs.forEach(shade); changed.push(ch);
    }
    // приложение в конце документа
    const body = doc.getElementsByTagNameNS(W, 'body')[0]; const sect = kids(body, 'sectPr')[0];
    const para = (text, o = {}) => { const p = el('p'); const r = el('r'); const pr = el('rPr'); if (o.b) pr.appendChild(el('b')); if (o.color) pr.appendChild(el('color', { val: o.color })); pr.appendChild(el('sz', { val: String(o.sz || 22) })); r.appendChild(pr); const t = el('t'); t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); t.textContent = text; r.appendChild(t); p.appendChild(r); body.insertBefore(p, sect || null); };
    para('');
    para(kz ? 'Өзгерістердің негіздемесі (Jospar)' : 'Обоснование изменений (Jospar)', { b: true, sz: 26, color: '5B45E0' });
    if (!changed.length) para(kz ? 'Жоспар өзгеріссіз қалды.' : 'План оставлен без изменений.');
    changed.forEach(ch => para('• ' + (ctx.explainLang ? ctx.explainLang(ch, kz ? 'kz' : 'ru') : ctx.explain ? ctx.explain(ch) : ch.after.topic)));
    para(kz ? 'Міндетті шектеулерді тексеру' : 'Проверка обязательных ограничений', { b: true, sz: 24 });
    const T = kz && DDC.i18n ? DDC.i18n.trKz : (x => x);
    (checks || []).forEach(c => para(`${c.ok ? '✓' : '✗'} ${T(c.name)}${c.detail ? ' — ' + T(c.detail) : ''}`));
    (ctx.approval || []).forEach(a => para(kz && DDC.i18n ? a.replace('Рассмотрено на МО', 'ӘБ қарады').replace('Согласовано ЗДУР', 'ОІМ келісті') : a, { b: true, color: '5B45E0' }));
    if (ctx.demo) para(kz ? 'Есептеу демонстрациялық (синтетикалық) деректер бойынша жүргізілді.' : 'Расчёт выполнен на демонстрационных (синтетических) данных.', { color: '9A6700', sz: 18 });
    zip.file('word/document.xml', new XMLSerializer().serializeToString(doc));
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  const toB64 = buf => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
  const fromB64 = b64 => { const bin = atob(b64); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a.buffer; };
  return { readKtp, buildKtpDocx, patchOriginal, toB64, fromB64, download, demoBuffer };
})();
