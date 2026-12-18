/* ЕДИНАЯ БАЗА ДАННЫХ ПЛАТФОРМЫ (MVP).
   Хранится в браузере (localStorage), общая для кабинета методиста и кабинета учителя.
   Позже этот модуль заменяется на запросы к серверу/СУБД без изменения остального кода. */
window.DDC = window.DDC || {};

DDC.db = (function () {
  const KEY = 'ddc-db-v4';
  const empty = () => ({
    schools: [{ id: 'silkway', name: (DDC.SCHOOL && DDC.SCHOOL.name) || 'Школа', type: 'частная школа', demo: true }],
    users: [
      { id: 'u-meth', schoolId: 'silkway', role: 'methodist', name: 'Методист школы', login: 'methodist (демо)' },
      { id: 'u-teach', schoolId: 'silkway', role: 'teacher', name: 'Учитель математики (5А, 5В · казахские классы)', login: 'teacher (демо)', cls: '5А', classes: ['5А', '5В'] },
      { id: 'u-teach2', schoolId: 'silkway', role: 'teacher', name: 'Учитель математики (5Б, 5Г · русские классы)', login: 'teacher2 (демо)', cls: '5Б', classes: ['5Б', '5Г'] },
      { id: 'u-zdur', schoolId: 'silkway', role: 'zdur', name: 'Заместитель директора по УР', login: 'zdur (демо)' }
    ],
    datasets: [],        // { id, name, year, source:'demo'|'upload', demo:true/false, uploadedAt, rows:[...] }
    constraints: {       // настройки методиста
      lockedGoals: [],          // коды целей, часы которых нельзя трогать
      lockedLessonNos: [],      // номера уроков КТП, которые нельзя менять
      maxMovedHours: 2,         // сколько часов повторения можно перенести за один план
      useYears: 'all'           // 'all' или конкретный учебный год для расчётов учителя
    },
    ktpHistory: []       // КТП учителей: { id, at, teacher, cls, subject, textbook, changes, status: confirmed|sent|mo|approved|returned, log: [...], ktp, accepted, checks }
  });
  let state;
  function load() {
    try { state = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { state = null; }
    if (!state) { state = empty(); seedDemo(); save(); }
    const e = empty(); for (const k of ['schools', 'users']) if (!state[k]) { state[k] = e[k]; save(); }
    for (const u of e.users) if (!state.users.some(x => x.id === u.id)) { state.users.push(u); save(); }
    return state;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Не удалось сохранить базу', e); } }
  function seedDemo() {
    const rows = DDC.buildDemoDiagnostics();
    for (const y of [...new Set(rows.map(r => r.year))]) {
      state.datasets.push({ id: 'demo-' + y, name: `Демонстрационная диагностика ${DDC.SCHOOL ? DDC.SCHOOL.name + ' ' : ''}` + y, year: y, source: 'demo', demo: true, uploadedAt: new Date().toISOString(), rows: rows.filter(r => r.year === y) });
    }
  }

  /* ===== ОБЛАЧНАЯ БАЗА (онлайн-версия) =====
     Если страница открыта по ссылке Claude, данные хранятся в облачной базе артефакта:
     config/main — ограничения и удалённые демо-наборы; datasets — загруженные диагностики;
     ktp — КТП учителей. Большие записи режутся на части (документ ≤ 256 КБ).
     Без облака (файл index.html) всё работает как раньше — через localStorage. */
  const PART = 60000;               // символов JSON в одной части
  const cloud = { db: null, status: 'local', note: '', ready: false, versions: {} };
  const listeners = [];
  const emit = () => listeners.forEach(f => { try { f(cloud.status); } catch (e) {} });
  const setStatus = (st, note) => { cloud.status = st; cloud.note = note || ''; emit(); };
  let queue = Promise.resolve();
  const enqueue = fn => { queue = queue.then(fn).catch(e => { console.warn('Облако: ошибка записи', e); setStatus('error', e && e.code === 'quota_exceeded' ? 'База заполнена' : 'Не удалось сохранить в облако'); }); return queue; };

  async function putBig(coll, id, obj, head) {
    const json = JSON.stringify(obj); const n = Math.max(1, Math.ceil(json.length / PART)); const v = Date.now();
    for (let i = 0; i < n; i++) await cloud.db.doc(`${coll}_p/${id}__${i}`).set({ s: json.slice(i * PART, (i + 1) * PART), v });
    cloud.versions[coll + '/' + id] = v;
    await cloud.db.doc(`${coll}/${id}`).set({ ...(head || {}), n, v });
    // старые лишние части, если запись стала короче
    const prev = cloud.versions['n:' + coll + '/' + id] || 0;
    for (let i = n; i < prev; i++) await cloud.db.doc(`${coll}_p/${id}__${i}`).delete();
    cloud.versions['n:' + coll + '/' + id] = n;
  }
  async function getBig(coll, head) {
    const h = head.data(); let json = '';
    for (let i = 0; i < (h.n || 1); i++) { const p = await cloud.db.doc(`${coll}_p/${head.id}__${i}`).get(); if (!p.exists || p.data().v !== h.v) return null; json += p.data().s; }
    cloud.versions[coll + '/' + head.id] = h.v; cloud.versions['n:' + coll + '/' + head.id] = h.n || 1;
    try { return JSON.parse(json); } catch (e) { return null; }
  }
  async function delBig(coll, id) {
    const n = cloud.versions['n:' + coll + '/' + id] || 1;
    await cloud.db.doc(`${coll}/${id}`).delete();
    for (let i = 0; i < n; i++) await cloud.db.doc(`${coll}_p/${id}__${i}`).delete();
    delete cloud.versions[coll + '/' + id];
  }
  const cfgBody = () => ({ constraints: state.constraints, removedDemo: state.removedDemo || [], v: Date.now() });
  const pushCfg = () => cloud.db && enqueue(async () => { setStatus('saving'); const b = cfgBody(); cloud.versions.cfg = b.v; await cloud.db.doc('config/main').set(b); setStatus('cloud'); });
  const pushKtp = k => cloud.db && enqueue(async () => { setStatus('saving'); await putBig('ktp', k.id, k, { at: k.at, status: k.status, teacher: k.teacher, cls: k.cls }); setStatus('cloud'); });
  const pushDs = d => cloud.db && enqueue(async () => { setStatus('saving'); await putBig('datasets', d.id, d, { name: d.name, year: d.year }); setStatus('cloud'); });
  const dropDs = id => cloud.db && enqueue(async () => { setStatus('saving'); await delBig('datasets', id); setStatus('cloud'); });

  function applyDemo() {   // демо-наборы строятся в браузере, в облаке хранится только список удалённых
    const removed = new Set(state.removedDemo || []);
    const uploaded = state.datasets.filter(d => !d.demo);
    state.datasets = []; seedDemo(); state.datasets = state.datasets.filter(d => !removed.has(d.id)).concat(uploaded);
  }
  async function pullAll(onlyChanged) {
    const db = cloud.db; let changed = false;
    const cfg = await db.doc('config/main').get();
    if (cfg.exists) { const c = cfg.data(); if (c.v !== cloud.versions.cfg) { cloud.versions.cfg = c.v; state.constraints = Object.assign(empty().constraints, c.constraints || {}); state.removedDemo = c.removedDemo || []; changed = true; } }
    else if (!onlyChanged) { state.removedDemo = []; state.constraints = empty().constraints; }
    const kh = await db.collection('ktp').get(); const ktp = [];
    for (const h of kh.docs) { const known = state.ktpHistory.find(x => x.id === h.id); if (known && cloud.versions['ktp/' + h.id] === h.data().v) { ktp.push(known); continue; } const k = await getBig('ktp', h); if (k) { ktp.push(k); changed = true; } else if (known) ktp.push(known); }
    if (ktp.length !== state.ktpHistory.length) changed = true;
    ktp.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    const dh = await db.collection('datasets').get(); const up = [];
    for (const h of dh.docs) { const known = state.datasets.find(x => x.id === h.id); if (known && cloud.versions['datasets/' + h.id] === h.data().v) { up.push(known); continue; } const d = await getBig('datasets', h); if (d) { up.push(d); changed = true; } }
    if (up.length !== state.datasets.filter(d => !d.demo).length) changed = true;
    state.ktpHistory = ktp; state.datasets = state.datasets.filter(d => d.demo).concat(up); applyDemo();
    save(); return changed;
  }
  async function connect() {
    if (!(window.claude && typeof window.claude.use === 'function')) { setStatus('local'); return; }
    setStatus('connecting');
    const timer = setTimeout(() => { if (!cloud.ready) setStatus('offline', 'Облачная база пока не отвечает — работаем с данными в браузере'); }, 10000);
    let db = null; try { db = await window.claude.use('db'); } catch (e) { db = null; }
    if (!db) { clearTimeout(timer); setStatus('local'); return; }
    cloud.db = db;
    try { await pullAll(false); cloud.ready = true; clearTimeout(timer); setStatus('cloud'); if (DDC.app && DDC.app.refresh) DDC.app.refresh(); }
    catch (e) { clearTimeout(timer); cloud.db = null; setStatus('offline', 'Облачная база недоступна — работаем с данными в браузере'); return; }
    // живые обновления: изменения с других компьютеров
    let busy = false, again = false;
    const sync = async () => { if (busy) { again = true; return; } busy = true; try { if (await pullAll(true) && DDC.app && DDC.app.refresh) { const a = document.activeElement; if (!a || !/INPUT|TEXTAREA|SELECT/.test(a.tagName)) DDC.app.refresh(); } } catch (e) {} busy = false; if (again) { again = false; sync(); } };
    const onErr = () => {};
    db.collection('ktp').onSnapshot(s => { if (!s.metadata.hasPendingWrites && s.docs.some(d => cloud.versions['ktp/' + d.id] !== d.data().v) || s.size !== state.ktpHistory.length) sync(); }, onErr);
    db.collection('datasets').onSnapshot(s => { if (!s.metadata.hasPendingWrites && s.docs.some(d => cloud.versions['datasets/' + d.id] !== d.data().v)) sync(); }, onErr);
    db.doc('config/main').onSnapshot(s => { if (s.exists && !s.metadata.hasPendingWrites && s.data().v !== cloud.versions.cfg) sync(); }, onErr);
  }
  setTimeout(connect, 0);

  return {
    cloud: () => ({ status: cloud.status, note: cloud.note }),
    onCloud(f) { listeners.push(f); },
    get: () => state || load(),
    save,
    allRows() { return this.get().datasets.flatMap(d => d.rows.map(r => ({ ...r, demo: d.demo }))); },
    addDataset(ds) { this.get().datasets.push(ds); save(); if (!ds.demo) pushDs(ds); },
    removeDataset(id) { const s = this.get(); const d = s.datasets.find(x => x.id === id); s.datasets = s.datasets.filter(x => x.id !== id); if (d && d.demo) { s.removedDemo = [...new Set([...(s.removedDemo || []), id])]; save(); pushCfg(); } else { save(); dropDs(id); } },
    setConstraints(patch) { Object.assign(this.get().constraints, patch); save(); pushCfg(); },
    addKtpHistory(item) { this.get().ktpHistory.unshift(item); save(); pushKtp(item); },
    updateKtp(id, patch, logEntry) { const k = this.get().ktpHistory.find(x => x.id === id); if (!k) return; Object.assign(k, patch); if (logEntry) k.log.push({ at: new Date().toISOString(), ...logEntry }); save(); pushKtp(k); return k; },
    reset() { const old = state; state = empty(); state.removedDemo = []; seedDemo(); save();
      if (cloud.db) enqueue(async () => { setStatus('saving'); for (const k of old.ktpHistory) await delBig('ktp', k.id); for (const d of old.datasets.filter(x => !x.demo)) await delBig('datasets', d.id); const b = cfgBody(); cloud.versions.cfg = b.v; await cloud.db.doc('config/main').set(b); setStatus('cloud'); }); },
    hasDemo() { return this.get().datasets.some(d => d.demo); },
    /* сессия (кто вошёл) — хранится отдельно от базы */
    session() { try { const id = localStorage.getItem('ddc-session'); return this.get().users.find(u => u.id === id) || null; } catch (e) { return null; } },
    login(userId) { try { localStorage.setItem('ddc-session', userId); } catch (e) {} },
    addUser(u) { const st = this.get(); st.users.push(u); save(); return u; },
    logout() { try { localStorage.removeItem('ddc-session'); } catch (e) {} }
  };
})();
