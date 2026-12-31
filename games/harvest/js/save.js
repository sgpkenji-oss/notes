// 保存。ブラウザ(localStorage)にはいつも書き、使えるときは Claude のアカウント側(db)にも写しを置く。
// アーティファクトは別サイトの枠の中で動くため、iPhone ではホーム画面やアプリを閉じるとブラウザ側の保存が消える。
//
// 1スロット = { G, last, pick, at, base }  at: 保存した時刻 / base: アカウント側と最後に一致したときの at（0 = まだ一度もない）
// sent: この畑が通ってきた at の控え。返事が届く前に閉じても、アカウント側にあるのが自分の書いたものだと分かる
// 両方が別々に進んでいたら、どちらも消さずに空きスロットへ分ける。
const Save = (() => {
  const SLOTS = 5, KEY = n => 'marugoto.save.1' + (n ? '.slot' + (n + 1) : ''), META = 'marugoto.meta.1', OPT = 'marugoto.opt.1';
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const copy = v => JSON.parse(JSON.stringify(v)), wait = ms => new Promise(r => setTimeout(r, ms));
  const WAIT = 12000, optHere = load(OPT);
  const meta = Object.assign({ clears: 0, best: null, runs: [] }, load(META));
  const opt = Object.assign({ se: .7, bg: .45, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches, auto: false, slot: 0 }, optHere);
  const mem = [...Array(SLOTS).keys()].map(n => { const s = load(KEY(n)); return s && s.G ? Object.assign({ at: 1, base: 0 }, s) : null; });
  const on = { state() { }, change() { }, takeover() { }, move() { } };
  // here: ブラウザだけの場所 / wait: 確認中 / ok / late: つながらない / local: アカウントに保存できない / err: 保存に失敗
  let state = window.claude && window.claude.use ? 'wait' : 'here', col = null, ready = false, active = -1, timer = 0, pulling = null;
  const dirty = new Set(), busy = new Set(), mine = mem.map(e => new Set(e ? [...(e.sent || []), e.base] : [])), held = new Set(), id = k => k === 'meta' ? k : 's' + (k + 1);
  const set = s => { if (state !== s) { state = s; on.state(s); } };
  const keepLocal = n => { const e = mem[n]; if (e && !e.del) store(KEY(n), Object.assign({}, e, { sent: [...mine[n]].slice(-30) })); else try { localStorage.removeItem(KEY(n)); } catch (x) { } };

  // ---- アカウント側へ書く（同じ文書へは1つずつ・続けて変わったらまとめて） ----
  function queue(k, ms = 900) { if (!ready || !col || held.has(k)) return; dirty.add(k); clearTimeout(timer); timer = setTimeout(flush, ms); }
  function flush() { clearTimeout(timer); if (ready && col) for (const k of [...dirty]) if (!busy.has(k)) send(k); }
  async function send(k) {
    const e = k === 'meta' ? null : mem[k]; dirty.delete(k); if (k !== 'meta' && !e) return; busy.add(k); const at = e && e.at; if (e) { mine[k].add(at); keepLocal(k); }
    const body = !e ? { meta: JSON.stringify(meta), opt: JSON.stringify(opt) } : e.del ? { at, del: true } : { at, body: JSON.stringify({ G: e.G, last: e.last, pick: e.pick }) }, late = new Promise((r, no) => setTimeout(() => no({ code: 'unavailable' }), 20000)); // 返事が来ないまま止まらないよう、20秒で失敗とみなしてやり直す
    try { await Promise.race([col.doc(id(k)).set(body), late]); if (e && mem[k] && mine[k].has(at)) { mem[k].base = at; keepLocal(k); } set('ok'); }
    catch (x) {
      const c = x && x.code; if (c === 'invalid_argument' || c === 'not_granted' || c === 'capability_disabled' || c === 'capability_removed') { col = null; set('local'); }
      else { dirty.add(k); set('err'); clearTimeout(timer); timer = setTimeout(flush, 8000); }
    }
    busy.delete(k); if (dirty.has(k) && state === 'ok') queue(k);
  }

  // ---- アカウント側を読んで合わせる ----
  function merge(docs, first) {
    const cloud = {}; for (const d of docs) cloud[d.id] = d.data();
    const live = n => { const c = cloud[id(n)]; return c && !c.del ? c : null; };
    const adopt = n => { const c = cloud[id(n)]; mine[n] = new Set([c.at]); mem[n] = c.del ? null : Object.assign(JSON.parse(c.body), { at: c.at, base: c.at }); keepLocal(n); };
    held.clear();
    for (let n = 0; n < SLOTS; n++) {
      const c = cloud[id(n)], l = mem[n]; if (!c) { if (l && !l.del) queue(n); continue; } if (!l) { if (!c.del) adopt(n); continue; }
      if (mine[n].has(c.at) || c.at === l.at) l.base = c.at;
      if (c.at === l.base) { if (l.at !== l.base) queue(n); continue; }
      if (l.at === l.base) { if (n !== active) adopt(n); else if (c.del) queue(n); else { adopt(n); on.takeover(n); } continue; }
      if (l.del) { adopt(n); continue; } if (c.del) { queue(n); continue; }
      const f = mem.findIndex((e, i) => i !== n && (!e || e.del) && !live(i));
      if (f < 0) { held.add(n); continue; }
      mem[f] = Object.assign(l, { base: 0 }); mine[f] = new Set(); keepLocal(f); adopt(n); queue(f); if (n === active) { active = f; on.move(f); }
    }
    const m = cloud.meta, was = m && m.meta, C = m && m.meta ? JSON.parse(m.meta) : {}, low = (a, b) => a == null ? b ?? null : b == null ? a : Math.min(a, b);
    if ((C.runs || []).length && ((C.clears || 0) > meta.clears || !meta.runs.length)) meta.runs = C.runs;
    meta.clears = Math.max(meta.clears, C.clears || 0); meta.best = low(meta.best, C.best); const re = low(meta.bestRe, C.bestRe); if (re != null) meta.bestRe = re; store(META, meta);
    if (first && !optHere && m && m.opt) { Object.assign(opt, JSON.parse(m.opt)); store(OPT, opt); }
    return m || meta.clears || optHere ? JSON.stringify(meta) !== was : false;
  }
  // 手元の写し(fromCache)は「無い」証拠にならないので、本物の返事が来るまで待つ
  async function read() { for (; ;) { const s = await col.get(); if (!s.metadata || !s.metadata.fromCache) return s.docs; await wait(1200); } }
  function pull() {
    if (!col) return Promise.resolve(); return pulling ||= (async () => {
      try { const docs = await read(), first = !ready; ready = true; if (merge(docs, first)) queue('meta'); if (first || !dirty.size && !busy.size) set('ok'); on.change(first); }
      catch (e) { if (!ready) { set('late'); setTimeout(pull, 10000); } }
      pulling = null;
    })();
  }

  async function start() {
    if (state !== 'wait') return; setTimeout(() => { if (state === 'wait') set('late'); }, WAIT);
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), uid = db && user && await user.id();
      if (!uid) return set('local'); col = db.collection('data/users/' + uid); await pull();
    } catch (e) { set('local'); }
  }
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else if (ready) pull(); });

  return {
    SLOTS, meta, opt, on, start, flush, blank: !optHere, // blank: このブラウザには何も残っていなかった
    get state() { return state; }, get held() { return held.has(active); },
    set active(n) { active = n; },
    read: n => mem[n] && !mem[n].del ? copy(mem[n]) : null,
    newest: () => mem.reduce((b, e, i) => e && !e.del && (b < 0 || e.at > mem[b].at) ? i : b, -1),
    put(n, v, now) { const o = mem[n]; mem[n] = Object.assign(copy(v), { at: Math.max(Date.now(), o ? o.at + 1 : 0), base: o ? o.base : 0 }); keepLocal(n); queue(n, now ? 0 : 900); },
    del(n) { const o = mem[n]; if (!o) return; mem[n] = { del: true, at: Math.max(Date.now(), o.at + 1), base: o.base }; keepLocal(n); queue(n, 0); },
    putMeta() { store(META, meta); queue('meta'); }, putOpt() { store(OPT, opt); queue('meta'); },
  };
})();
