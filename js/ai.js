/* ИИ-МОДУЛЬ (в MVP работает на правилах и шаблонах, без внешнего API).
   Отвечает за: 1) сопоставление строк КТП с целями, когда кода нет, 2) объяснение рекомендаций простым языком.
   В продакшене функции этого модуля можно переключить на языковую модель (LLM):
   интерфейс (входы и выходы) останется тем же, а все числа и проверки по-прежнему считает engine.js. */
window.DDC = window.DDC || {};

DDC.ai = (function () {
  const f0 = v => Math.round(v);
  const LABEL = '✨ Сформулировано ИИ-модулем · расчёт — ' + (DDC.RULES ? DDC.RULES.version : 'алгоритм');

  /* Сопоставление строки КТП с целью по похожим словам темы (если в строке нет кода цели). */
  function matchGoal(lesson) {
    const t = (lesson.topic || '').toLowerCase();
    let best = null, bestScore = 0;
    for (const g of DDC.GOALS) {
      const STOP = /^(натурал|сандар|сандарды|сандардың|бөлшектер|бөлшектерді|орындау|қолдану|табу|чисел|дробей)$/;
      const words = (g.kz + ' ' + g.name).toLowerCase().split(/[^а-яёәғқңөұүһіa-z0-9]+/).filter(w => w.length > 4 && !STOP.test(w));
      const score = words.filter(w => t.includes(w.slice(0, Math.max(5, w.length - 3)))).length;
      if (score > bestScore) { bestScore = score; best = g; }
    }
    return bestScore >= 2 ? { code: best.code, how: 'по названию темы — проверьте' } : { code: '', how: '' };
  }

  const KZ = () => DDC.i18n && DDC.i18n.lang() === 'kz';
  const gkz = code => { const g = (DDC.GOALS || []).find(x => x.code === code); return g && g.kz ? g.kz : code; };
  function explainChange(ch, ctx) {
    if (ctx && ctx.lang ? ctx.lang === 'kz' : KZ()) {
      const ed = ctx.edition && ctx.edition.better ? (ctx.edition.better === ctx.textbook ? ' Сіздің басылымыңыз бұл тақырыпта жоғары өсім береді — соның тапсырмаларын қолданыңыз.' : ` Мектеп деректері бойынша «${ctx.edition.better.replace('Издание ', '')}» басылымы бұл тақырыпты жақсырақ түсіндіреді — қайталау сабағында ұқсас тапсырмаларды алуға болады (оқулық өзгермейді).`) : '';
      return `№${ch.no} сабақ (${ch.date}) ${ch.from.codes.join(', ')} мақсатын қайталауға арналған еді — оны оқушылардың ${f0(ch.from.pc)}% меңгерген (n = ${ch.from.n}, сенімділік жоғары). ${ch.to.code} «${gkz(ch.to.code)}» мақсатын тек ${f0(ch.to.pc)}% меңгерген (шек — ${DDC.RULES.problemBelowPct}%), n = ${ch.to.n}; ${ch.to.low} оқушыға көмек керек. Сондықтан бұл қайталау сағатын ${ch.to.code} мақсатына беру ұсынылады.${ed}`;
    }
    const why = ch.to.reasons && ch.to.reasons.length ? ` (${ch.to.reasons.join(', ')})` : '';
    const ed = ctx.edition && ctx.edition.better ? (ctx.edition.better === ctx.textbook ? ` Ваше издание по этой теме даёт больший прирост — используйте его задания.` : ` По данным школы издание «${ctx.edition.better}» объясняет эту тему лучше — на повторении можно взять похожие задания (учебник при этом не меняется).`) : '';
    return `Урок №${ch.no} (${ch.date}) был повторением цели ${ch.from.codes.join(', ')} — её освоили ${f0(ch.from.pc)}% учеников (n = ${ch.from.n}, надёжность высокая). Цель ${ch.to.code} «${ch.to.name}» освоили только ${f0(ch.to.pc)}%${why}, n = ${ch.to.n}; ${ch.to.low} ученикам нужна помощь. Поэтому этот час повторения предлагается отдать цели ${ch.to.code}.${ed}`;
  }

  function summary(prop) {
    if (KZ()) {
      if (prop.status === 'proposed') return `${prop.changes.length} сағат қайталауды қиын мақсаттарға ауыстыру ұсынылады. Әр түзетуді қабылдаңыз немесе қабылдамаңыз — сіздің шешіміңізсіз ештеңе өзгермейді.`;
      if (prop.status === 'insufficient') return 'Мақсаттарыңыз бойынша деректер сенімді қорытындыға жеткіліксіз, сондықтан жоспар өзгермейді.';
      return 'Сағатты ауыстыруды қажет ететін қиын мақсаттар табылмады. Жоспар өзгеріссіз қалады.';
    }
    if (prop.status === 'proposed') return `Предлагаем перенести ${prop.changes.length} ч повторения на проблемные цели. Примите или отклоните каждую правку — без вашего решения ничего не меняется.`;
    if (prop.status === 'insufficient') return 'Данных по вашим целям недостаточно для надёжного вывода, поэтому план не меняется. Это честный результат: алгоритм не делает выводов по маленьким выборкам.';
    return 'Проблемных целей, требующих переноса часов, не найдено. План остаётся без изменений.';
  }
  return { matchGoal, explainChange, summary, get LABEL() { return KZ() ? '✨ ЖИ-модуль тұжырымдады · есептеу — алгоритм v1.0 (демо-әдістеме)' : LABEL; } };
})();
