/* ИСТОРИЯ (сценарий показа): вступительный экран «Проблема». */
window.DDC = window.DDC || {};
DDC.story = (function () {
  const U = DDC.ui;
  function renderIntro() {
    const rows = DDC.db.allRows();
    const m = DDC.engine.mastery(rows).sort((a, b) => a.pc - b.pc);
    const worst = m[0];
    U.$('v-intro').innerHTML = `
    <div class="grid g3">
      ${[
        ['1', 'Трудные темы не видны по целям', 'Результаты диагностики есть, но методист не видит, сколько учеников освоили каждую учебную цель и насколько надёжна выборка.'],
        ['2', 'Учебники не сравниваются по результатам', 'Издание выбирают по мнению, а не по приросту знаний в сопоставимых классах с одним языком обучения.'],
        ['3', 'Часы повторения не меняются по данным', 'Слабую тему находят, пишут справку, а КТП остаётся прежним: час повторения уходит туда, где всё и так освоено.']
      ].map(([n, h, t]) => `<div class="card"><span class="tag t-bad">Проблема ${n}</span><h3 style="margin-top:10px">${h}</h3><p class="mut" style="margin:6px 0 0">${t}</p></div>`).join('')}
    </div>
    <div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);margin-top:16px;align-items:stretch">
      <div class="card"><h3>Как платформа решает это — по шагам</h3>
        <div class="flow">${[
          ['Данные', 'методист загружает диагностику школы', 'Методист'],
          ['Трудные темы', 'система считает освоение по каждой цели', 'Методист'],
          ['Учебники', 'сравнение прироста по двум изданиям', 'Методист'],
          ['Ограничения', 'что запрещено менять в КТП', 'Методист'],
          ['Новый КТП', 'учитель загружает Word и получает обновлённый план', 'Учитель']
        ].map(([h, t, r], i) => `<div class="fl"><b>${i + 2}</b><div><span>${h}</span><small>${t}</small></div><em>${r}</em></div>`).join('')}</div></div>
      <div class="card fact"><span class="tag t-ac">МОДО-2025 · по стране</span>
        <div class="big">48,6%</div><p>четвероклассников справились с заданием на сравнение дробей — худший результат из 20 заданий по математике (табл. 26).</p>
        ${worst ? `<p style="margin-top:10px"><b>В школе ${U.esc(DDC.SCHOOL.name)}:</b> самая слабая цель — ${U.esc(worst.code)} «${U.esc(worst.name)}», освоили ${U.f0(worst.pc)}% учеников.</p>` : ''}
        <span class="mut">${U.esc(DDC.SCHOOL.note)}</span></div>
    </div>`;
  }
  return { renderIntro };
})();
