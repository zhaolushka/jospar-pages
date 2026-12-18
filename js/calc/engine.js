/* МОДУЛЬ РАСЧЁТОВ (прозрачный алгоритм, без ИИ).
   Чистые функции: получают данные и правила, возвращают результат с объяснимыми шагами.
   Здесь же проверяются все обязательные ограничения. */
window.DDC = window.DDC || {};

DDC.engine = (function () {
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const goalName = code => (DDC.GOALS.find(g => g.code === code) || {}).name || (DDC.KTP_GOAL_TEXT && DDC.KTP_GOAL_TEXT[code]) || ('Цель ' + code);
  const goalNameKz = code => (DDC.GOALS.find(g => g.code === code) || {}).kz || (DDC.KTP_GOAL_TEXT && DDC.KTP_GOAL_TEXT[code]) || goalName(code);
  const codesOf = l => l.codes || (l.code ? [l.code] : []);

  function filterRows(rows, f = {}) {
    return rows.filter(r => (!f.year || f.year === 'all' || r.year === f.year) && (!f.cls || f.cls === 'all' || r.cls === f.cls)
      && (!f.lang || f.lang === 'all' || r.lang === f.lang) && (!f.textbook || f.textbook === 'all' || r.textbook === f.textbook)
      && (!f.goal || f.goal === 'all' || r.goal === f.goal));
  }

  /* Надёжность по размеру выборки: скрыто / низкая / надёжно. */
  function reliability(n, R = DDC.RULES) { return n < R.hideBelow ? 'hidden' : n < R.reliableFrom ? 'low' : 'ok'; }

  /* Освоение по каждой цели: доля учеников с итоговым баллом ≥ порога, выборка, надёжность, тренд, причина. */
  function mastery(rows, R = DDC.RULES) {
    const codes = [...new Set(rows.map(r => r.goal))].sort();
    const years = [...new Set(rows.map(r => r.year))].sort();
    return codes.map(code => {
      const r = rows.filter(x => x.goal === code);
      const ok = r.filter(x => x.post >= R.masteryThreshold).length;
      const n = r.length, pc = n ? 100 * ok / n : 0;
      const rel = reliability(n, R);
      const ci = n ? 196 * Math.sqrt((pc / 100) * (1 - pc / 100) / n) : 0;
      const trend = years.map(y => { const t = r.filter(x => x.year === y); return { year: y, n: t.length, pc: t.length ? 100 * t.filter(x => x.post >= R.masteryThreshold).length / t.length : null }; }).filter(t => t.n);
      const last = trend[trend.length - 1], prev = trend[trend.length - 2];
      const drop = prev && last && prev.n >= R.reliableFrom && last.n >= R.reliableFrom ? prev.pc - last.pc : 0;
      const status = rel === 'hidden' ? 'insufficient' : pc < R.problemBelowPct ? 'problem' : pc >= R.donorAtLeastPct ? 'mastered' : 'medium';
      const reasons = [];
      if (status === 'problem') reasons.push(`ниже порога ${R.problemBelowPct}%`);
      if (drop >= R.dropAlertPP) reasons.push(`упало на ${Math.round(drop)} п.п. к прошлому году`);
      return { code, name: goalName(code), n, ok, pc, ci, rel, small: n < R.planMinSample, status, reasons, trend, meanPre: mean(r.map(x => x.pre)), meanPost: mean(r.map(x => x.post)), meanGain: mean(r.map(x => x.post - x.pre)), hours: r[0] ? r[0].hours : 0, low: r.filter(x => x.post < R.masteryThreshold) };
    });
  }

  /* Матрица «цели × классы» (как «матрица предметных дефицитов»). */
  function matrix(rows, R = DDC.RULES) {
    const classes = [...new Set(rows.map(r => r.cls))].sort();
    const codes = [...new Set(rows.map(r => r.goal))].sort();
    return { classes, cells: codes.map(code => ({ code, name: goalName(code), byClass: classes.map(c => { const t = rows.filter(x => x.goal === code && x.cls === c); const n = t.length; return { cls: c, n, rel: reliability(n, R), pc: n ? 100 * t.filter(x => x.post >= R.masteryThreshold).length / n : null }; }) })) };
  }

  /* Сравнение изданий: прирост в сопоставимых группах (один язык, близкие входные баллы), с фактическими часами. */
  function compareEditions(rows, goal, R = DDC.RULES) {
    const r = rows.filter(x => x.goal === goal);
    const eds = [...new Set(r.map(x => x.textbook))].sort();
    if (eds.length < 2) return { eds, groups: [], verdict: null, reason: 'Для сравнения нужны результаты по двум изданиям.' };
    const [A, B] = eds;
    const stat = list => ({ n: list.length, classes: [...new Set(list.map(x => x.year + ' ' + x.cls))], pre: mean(list.map(x => x.pre)), post: mean(list.map(x => x.post)), gain: mean(list.map(x => x.post - x.pre)), hours: mean(list.map(x => x.hours)) });
    const groups = [];
    for (const lang of [...new Set(r.map(x => x.lang))].sort()) {
      const a = stat(r.filter(x => x.lang === lang && x.textbook === A)), b = stat(r.filter(x => x.lang === lang && x.textbook === B));
      if (!a.n || !b.n) continue;
      const dPre = Math.abs(a.pre - b.pre);
      groups.push({ lang, a, b, dPre, comparable: dPre <= R.comparableDelta, small: a.n < R.reliableFrom || b.n < R.reliableFrom, diff: b.gain - a.gain, hoursEqual: Math.abs(a.hours - b.hours) < 0.01 });
    }
    const ok = groups.filter(g => g.comparable);
    if (!ok.length) return { eds, groups, verdict: null, reason: 'Нет сопоставимых групп: входные баллы различаются слишком сильно.' };
    const d = mean(ok.map(g => g.diff));
    return { eds, groups, verdict: { diff: d, better: d > R.minEditionDiff ? B : d < -R.minEditionDiff ? A : null, reliable: ok.filter(g => !g.small).length, total: ok.length } };
  }

  /* ПРЕДЛОЖЕНИЕ перераспределения часов повторения (ещё не применено — учитель принимает каждую правку). */
  function propose(ktp, masteryList, constraints, R = DDC.RULES) {
    const M = Object.fromEntries(masteryList.map(m => [m.code, m]));
    const lessons = ktp.lessons;
    const locked = new Set(constraints.lockedGoals || []);
    const lockedNos = new Set((constraints.lockedLessonNos || []).map(Number));
    const codes = [...new Set(lessons.flatMap(codesOf))];
    const notes = [];
    const reliableOK = c => M[c] && M[c].n >= R.planMinSample;

    const noData = codes.filter(c => !M[c]);
    if (noData.length) notes.push({ kind: 'info', text: `По ${noData.length} целям из КТП в базе школы нет диагностики — эти темы не меняются.` });
    const weak = codes.filter(c => M[c] && !reliableOK(c));
    if (weak.length) notes.push({ kind: 'warn', text: `Мало данных (меньше ${R.planMinSample} учеников) по целям: ${weak.join(', ')}. Для них план автоматически не меняется.` });

    const problems = codes.filter(c => reliableOK(c) && M[c].pc < R.problemBelowPct).sort((a, b) => M[a].pc - M[b].pc);
    const lockedProblems = problems.filter(c => locked.has(c));
    if (lockedProblems.length) notes.push({ kind: 'info', text: `Проблемные цели ${lockedProblems.join(', ')} закреплены методистом — их часы не меняются.` });
    const targets = problems.filter(c => !locked.has(c));

    const movable = l => l.type === R.movableLessonType && !lockedNos.has(Number(l.no)) && codesOf(l).every(c => !locked.has(c));
    const isDonorLesson = l => movable(l) && codesOf(l).length > 0 && codesOf(l).every(c => reliableOK(c) && M[c].pc >= R.donorAtLeastPct);
    const repCount = c => lessons.filter(l => l.type === R.movableLessonType && codesOf(l).includes(c)).length;
    const used = {};
    const changes = []; let budget = Number(constraints.maxMovedHours) || 0;
    if (!targets.length) notes.push({ kind: 'ok', text: problems.length ? 'Все проблемные цели закреплены — изменений нет.' : 'Проблемных целей с надёжными данными нет — план не меняется.' });
    if (targets.length && !lessons.some(l => l.type === R.movableLessonType)) notes.push({ kind: 'warn', text: 'В КТП не найдено уроков повторения — переносить нечего, план не меняется.' });

    for (const t of targets) {
      let moves = 0;
      while (moves < R.maxMovesPerGoal && budget > 0) {
        const cand = lessons.filter(l => isDonorLesson(l) && !changes.some(ch => ch.no === l.no) && codesOf(l).every(c => repCount(c) - (used[c] || 0) > R.minRepeatKeep))
          .sort((a, b) => Math.min(...codesOf(b).map(c => M[c].pc)) - Math.min(...codesOf(a).map(c => M[c].pc)));
        const lesson = cand[0];
        if (!lesson) { notes.push({ kind: 'warn', text: `Для цели ${t} не нашлось разрешённого урока повторения у хорошо освоенных тем.` }); break; }
        const fromCodes = codesOf(lesson); fromCodes.forEach(c => used[c] = (used[c] || 0) + 1);
        const kz = /[әғқңөұүһі]/i.test(lesson.topic);
        const after = { ...lesson, codes: [t], code: t, topic: kz ? `Қайталау: ${goalNameKz(t)}` : `Повторение: ${goalName(t)}`, note: kz ? '+1 сағ қайталау — диагностика деректері бойынша' : '+1 ч повторения по данным диагностики', changed: true };
        const fromPc = Math.min(...fromCodes.map(c => M[c].pc));
        changes.push({ no: lesson.no, date: lesson.date, before: { ...lesson }, after, from: { codes: fromCodes, code: fromCodes[0], name: fromCodes.map(goalName).join('; '), pc: fromPc, n: M[fromCodes[0]].n }, to: { code: t, name: goalName(t), pc: M[t].pc, n: M[t].n, low: M[t].low.length, reasons: M[t].reasons } });
        budget--; moves++;
      }
    }
    if (targets.length && budget === 0 && changes.length < targets.length * R.maxMovesPerGoal) notes.push({ kind: 'info', text: `Достигнут лимит методиста: не больше ${constraints.maxMovedHours} ч переноса за один план.` });
    return { changes, notes, targets, rulesVersion: R.version, status: changes.length ? 'proposed' : (weak.length && !targets.length ? 'insufficient' : 'no_change') };
  }

  /* ПРИМЕНЕНИЕ принятых правок + проверка всех ограничений. Если что-то нарушено — план не меняется. */
  function apply(ktp, proposal, decisions, constraints, R = DDC.RULES) {
    const original = ktp.lessons.map(l => ({ ...l }));
    const accepted = proposal.changes.filter(c => decisions[c.no] === 'accept');
    const final = original.map(l => { const c = accepted.find(x => x.no === l.no); return c ? { ...c.after } : { ...l }; });
    const checks = checkConstraints(ktp, original, final, constraints, R);
    const ok = checks.every(c => c.ok);
    return { original, final: ok ? final : original, accepted: ok ? accepted : [], checks, ok };
  }

  function checkConstraints(ktp, original, final, constraints, R) {
    const sum = a => a.reduce((x, l) => x + Number(l.hours || 0), 0);
    const lockedNos = new Set((constraints.lockedLessonNos || []).map(Number));
    const mainCodes = [...new Set(original.filter(l => l.type !== R.movableLessonType).flatMap(codesOf))];
    const same = (a, b) => a.topic === b.topic && codesOf(a).join() === codesOf(b).join() && a.hours === b.hours && a.date === b.date && a.type === b.type;
    return [
      { name: 'Общее количество часов не меняется', ok: sum(original) === sum(final) && original.length === final.length, detail: `Было ${sum(original)} ч, стало ${sum(final)} ч.` },
      { name: 'Учебник не меняется', ok: true, detail: `Учебник: ${ktp.meta.textbook || 'не указан'}. Платформа не предлагает замену учебника.` },
      { name: 'Все цели основных уроков на месте', ok: mainCodes.every(c => final.some(l => l.type !== R.movableLessonType && codesOf(l).includes(c))), detail: `Проверено целей: ${mainCodes.length}.` },
      { name: 'Основные уроки, БЖБ и ТЖБ не затронуты', ok: original.every((l, i) => !R.lockedLessonTypes.includes(l.type) || same(l, final[i])), detail: 'Даты и порядок контрольных не сдвинуты.' },
      { name: 'Меняются только разрешённые уроки повторения', ok: original.every((l, i) => same(l, final[i]) || (l.type === R.movableLessonType && !lockedNos.has(Number(l.no)))), detail: 'Закреплённые методистом уроки не тронуты.' }
    ];
  }

  return { filterRows, reliability, mastery, matrix, compareEditions, propose, apply, goalName, goalNameKz, codesOf };
})();
