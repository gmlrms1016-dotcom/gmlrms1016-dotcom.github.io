// 도쿄 여행 앱 — 저장과 상태 (둘이 같이 쓰는 자료 S · 이 폰에만 있는 설정 L)
import * as C from './core.js';
import { PL, AREA, BASES, AIR } from './data/places.js';
import { TASKS } from './data/prep.js';
const LS = (() => { try { const s = globalThis.localStorage; s.setItem('tk.t', '1'); s.removeItem('tk.t'); return s; } catch { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; } })();
const rd = (k, d) => { try { return JSON.parse(LS.getItem(k)) ?? d; } catch { return d; } };
export const L = rd('tk.me', {}); if (!L.dev) L.dev = C.rid(4);
export const saveL = () => { try { LS.setItem('tk.me', JSON.stringify(L)); } catch { } kv('put', 'me', { ...L }); };
export const cache = { get: k => rd('tk.c.' + k, null), set: (k, v) => { try { LS.setItem('tk.c.' + k, JSON.stringify(v)); } catch { } } };

/* ── IndexedDB : 자료 사본 + 예약 사진 ── */
let dbp; const idb = () => dbp || (dbp = new Promise((ok, no) => { if (!globalThis.indexedDB) return no(new Error('no idb')); const r = indexedDB.open('tokyo', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('pic'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const tx = async (st, mode, f) => { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction(st, mode), r = f(t.objectStore(st)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const kv = (op, k, v) => op === 'get' ? tx('kv', 'readonly', s => s.get(k)).catch(() => null) : tx('kv', 'readwrite', s => s.put(v, k)).catch(() => null);
export const pic = { get: id => tx('pic', 'readonly', s => s.get(id)).catch(() => null), put: (id, u8) => tx('pic', 'readwrite', s => s.put(u8, id)), del: id => tx('pic', 'readwrite', s => s.delete(id)).catch(() => null), ids: () => tx('pic', 'readonly', s => s.getAllKeys()).catch(() => []) };

/* ── 시계 (주소에 ?now=2027-03-02T14:00 을 붙이면 그때인 것처럼 미리 볼 수 있음) ── */
let shift = 0; try { const q = new URLSearchParams(location.search).get('now'); if (q) shift = Date.parse(q.length > 10 ? q + '+09:00' : q + 'T09:00+09:00') - Date.now() || 0; } catch { }
export const faked = () => shift !== 0, now = () => Date.now() + shift, today = () => C.jst(now()).date;

/* ── 함께 쓰는 자료 ── */
export const S = new C.Store(L.dev, rd('tk.doc', null) || { doc: {}, vv: {} });
const subs = new Set(); export const on = f => { subs.add(f); return () => subs.delete(f); };
let tm = 0, bc = null; try { bc = new BroadcastChannel('tk'); bc.onmessage = e => { const r = S.merge(e.data); if (r.ids.length) { write(); emit('tab'); } }; } catch { }
const write = () => { const x = S.export(); try { LS.setItem('tk.doc', JSON.stringify(x)); } catch { } kv('put', 'doc', JSON.parse(JSON.stringify(x))); };
export const flush = () => { if (tm) { clearTimeout(tm); tm = 0; write(); } };
export const emit = why => { for (const f of [...subs]) f(why); };
export function edit(f) { const r = f(S); clearTimeout(tm); tm = setTimeout(() => { tm = 0; write(); try { bc?.postMessage(JSON.parse(JSON.stringify(S.export()))); } catch { } }, 120); emit('me'); return r; }
export function take(o) { const r = S.merge(o); if (r.ids.length) { write(); emit('in'); } return r; }
export async function boot() { const [a, m] = await Promise.all([kv('get', 'doc'), kv('get', 'me')]); if (m && !L.key && m.key) Object.assign(L, { ...m, dev: L.dev }); if (a && S.merge(a).ids.length) emit('idb'); saveL(); try { navigator.storage?.persist?.(); } catch { } }
export function wipe() { try { for (const k of Object.keys(globalThis.localStorage)) if (k.startsWith('tk.')) LS.removeItem(k); } catch { } clearTimeout(tm); return new Promise(ok => { idb().then(d => d.close()).catch(() => 0).finally(() => { dbp = null; const r = indexedDB.deleteDatabase('tokyo'); r.onsuccess = r.onerror = r.onblocked = () => ok(); }); }); }

/* ── 사람 ── */
export const me = () => L.who || 'a', you = () => me() === 'a' ? 'b' : 'a';
export const nm = w => S.get('u:' + w)?.name || (w === me() ? '나' : '짝꿍');
export const paired = () => S.all('v:').some(v => v.w && v.w !== me());
export const whoOf = dev => S.get('v:' + dev)?.w;
export const imHere = () => { if (L.who) edit(s => s.set('v:' + L.dev, { w: L.who })); };

/* ── 여행 정보 ── */
export function trip() {
  const t = S.get('t') || {}, start = C.okDate(t.start) ? t.start : '', nights = Number.isInteger(t.nights) && t.nights >= 0 && t.nights < 60 ? t.nights : null, days = (nights ?? 9) + 1, base = BASES[t.base] ? t.base : 'shinjuku', B = BASES[base];
  return { ...t, start, nights, days, baseSet: !!BASES[t.base], nightSet: nights != null, end: start ? C.addDays(start, days - 1) : '', base, baseKo: t.hotel || B[0], where: t.hotel || (BASES[t.base] ? B[0] : '숙소 아직 안 정함'), area: B[0], pos: Array.isArray(t.hpos) && t.hpos.length === 2 ? t.hpos : [B[1], B[2]] };
}
export const dateOf = n => { const T = trip(); return T.start ? C.addDays(T.start, n - 1) : ''; };
export function phase() { const T = trip(), d = today(); if (!T.start) return { k: 'none' }; const n = C.diffDays(T.start, d) + 1; return n < 1 ? { k: 'before', left: 1 - n } : n > T.days ? { k: 'after', ago: n - T.days } : { k: 'on', n }; }

/* ── 장소 ── */
const PM = new Map(PL.map(p => [p.id, p]));
export function P(id) { if (!id) return null; const o = S.get('o:' + id), b = PM.get(id); if (b) return o ? { ...b, ...(o.stay ? { stay: o.stay } : {}), ...(o.cw ? { cw: o.cw, hr: '' } : {}), memo: o.note || '' } : b;
  const c = S.get(id); if (!c || !id.startsWith('p:')) return AIR[id] || null; const A = AREA[c.area] || AREA.shinjuku; return { id, ko: c.name || '이름 없는 곳', ja: c.ja || '', cat: c.cat || 'walk', area: c.area || 'shinjuku', la: c.la ?? A[1], lo: c.lo ?? A[2], vague: c.la == null, stay: c.stay || 60, cw: c.cw || [], h: [], url: c.url || '', memo: c.note || '', mine: 1, in: c.in ? 1 : 0, best: c.best || 'any', un: [] }; }
export const allPlaces = () => [...PL.map(p => P(p.id)), ...S.all('p:').map(c => P(c.id))];
export const hearts = id => { const h = S.get('h:' + id) || {}; return { a: !!h.a, b: !!h.b, n: (h.a ? 1 : 0) + (h.b ? 1 : 0) }; };
export const toggleHeart = id => edit(s => s.set('h:' + id, { [me()]: hearts(id)[me()] ? 0 : 1 }));

/* ── 일정 ── */
export const items = n => S.all('i:').filter(i => Array.isArray(i.pos) && i.pos[0] === n && (i.kind || P(i.place))).sort((a, b) => a.pos[1] - b.pos[1] || (a.id < b.id ? -1 : 1));
export const planned = () => { const m = new Map(); for (const i of S.all('i:')) if (i.place && i.pos && i.pos[0] <= trip().days) m.set(i.place, i.pos[0]); return m; };
export const books = () => S.all('b:').sort((a, b) => ((a.date || '9') + (a.t || '')).localeCompare((b.date || '9') + (b.t || '')));
export function sched(n, alt = {}) { // alt = 저장하기 전에 미리 보기 { items, d, b }
  const T = trip(), date = T.start ? C.addDays(T.start, n - 1) : '', dd = { ...S.get('d:' + n), ...alt.d }, bk = date ? S.all('b:').filter(b => b.date === date && b.t && b.kind !== 'hotel') : [], used = new Set();
  let start = dd.t ? C.mm(dd.t) : n === 1 && T.days > 2 ? 900 : 600, base = T.pos;
  const rt = date && dd.rt && dd.rd === date ? C.mm(dd.rt) : null, rp = b => rt == null ? null : (alt.b && b.id in alt.b ? alt.b[b.id] : b.rp) ?? null, re = rt == null ? null : { t: rt, id: dd.ra, mv: dd.rm || 0, walk: dd.rw, from: it => it.i ? it.i.pos[1] > dd.rk : rp(it.bk) != null ? rp(it.bk) > dd.rk : it.fix + it.stay > rt };
  const its = (alt.items || items(n)).map(i => { const p = P(i.place), o = { id: i.id, i, p, kind: i.kind, meal: i.meal, stay: i.stay ?? p?.stay ?? 60, mv: i.mv ?? null, fix: i.t ? C.mm(i.t) : null, ...(re && p?.full ? { cut: 1 } : {}) }, b = i.place && bk.find(b => b.place === i.place && !used.has(b.id)); if (b) { used.add(b.id); o.bk = b; o.fix = C.mm(b.t); if (b.end && C.mm(b.end) > o.fix) o.stay = C.mm(b.end) - o.fix; } return o; });
  const inn = bk.find(b => b.kind === 'flight' && b.dir !== 'out'), out = bk.find(b => b.kind === 'flight' && b.dir === 'out'), pre = [];
  if (inn) { const A = AIR[inn.port] || AIR.NRT; start = C.mm(inn.t); base = [A.la, A.lo]; pre.push({ id: inn.id, bk: inn, p: A, stay: 70, fix: start, kind: 'fly', mv: 0 }); }
  const line = L => C.timeline({ date, start, base, items: L, re, home: T.pos }); let list = [...pre, ...its];
  for (const b of bk.filter(b => b !== inn && b !== out && !used.has(b.id)).sort((x, y) => x.t < y.t ? -1 : 1)) { const f = C.mm(b.t), x = { id: b.id, bk: b, p: P(b.place), stay: b.end && C.mm(b.end) > f ? C.mm(b.end) - f : 60, fix: f, kind: 'book' }, R = line(list).rows; let k = rp(b) != null ? list.findIndex((y, i) => i >= pre.length && (y.i ? y.i.pos[1] : rp(y.bk) ?? -1e9) > rp(b)) : R.findIndex((r, i) => i >= pre.length && (r.start >= f || r.end > f + 15)); if (k < 0) k = list.length; list = [...list.slice(0, k), x, ...list.slice(k)]; }
  if (out) { const A = AIR[out.port] || AIR.NRT; list.push({ id: out.id, bk: out, p: A, stay: 120, fix: Math.max(0, C.mm(out.t) - 120), kind: 'fly' }); }
  const R = line(list); return { n, date, start, rest: dd.rest, dd, arr: n === 1 && T.days > 2 && !inn, dep: n === T.days && T.days > 2 && !out, ...R, home: out ? null : R.home, back: out ? 0 : R.back };
}
/* 부딪히는 것 · 미리 할 것을 모두 모음 (날짜나 숙소가 바뀌면 저절로 다시 계산됨) */
export function problems() {
  const T = trip(), out = [], bs = S.all('b:'), pl = planned(), cnt = {};
  for (let n = 1; n <= T.days; n++) { const s = sched(n); for (const r of s.rows) for (const w of r.warn) out.push({ n, id: r.id, p: r.it.p, k: w.k, t: w.t }); const k = s.rows.filter(r => r.it.p && r.it.kind !== 'fly' && r.it.p.cat !== 'food').length; if (s.home && s.home > 1365 && s.rows.length > 1 || k > 5) out.push({ n, k: 'full', t: s.home > 1365 ? `숙소에 ${C.m2(s.home)}쯤 와요. 조금 빡빡해요` : `하루에 ${k}곳은 많아요` }); }
  for (const i of S.all('i:')) if (i.place && i.pos) { const p = P(i.place); if (!p) continue; cnt[i.place] = (cnt[i.place] || 0) + 1; if (cnt[i.place] === 2) out.push({ n: i.pos[0], id: i.id, p, k: 'dup', t: '일정에 두 번 들어 있어요' }); if (p.rs === 2 && i.pos[0] <= T.days && !bs.some(b => b.place === i.place)) { const o = C.bookOpen(p, dateOf(i.pos[0])); out.push({ n: i.pos[0], id: i.id, p, k: 'need', t: '예약해야 들어갈 수 있어요', open: o }); } if (i.pos[0] > T.days) out.push({ n: 0, id: i.id, p, k: 'over', t: '여행 날짜 밖이에요' }); }
  if (T.start) for (const b of bs) if (b.date) { const n = C.diffDays(T.start, b.date) + 1; if ((n < 1 || n > T.days) && b.kind !== 'flight') out.push({ n: 0, id: b.id, k: 'bout', t: `예약 날짜(${C.md(b.date)})가 여행 날짜 밖이에요`, b }); else if (b.place && pl.has(b.place) && !items(n).some(i => i.place === b.place)) out.push({ n: pl.get(b.place), id: b.id, p: P(b.place), k: 'bday', t: `예약은 ${n}일차(${C.md(b.date)})인데 일정은 ${pl.get(b.place)}일차예요`, b, to: n }); else if (b.place && b.kind !== 'hotel') { const c = C.closedOn(P(b.place), b.date); if (c.closed && !pl.has(b.place)) out.push({ n, id: b.id, p: P(b.place), k: 'closed', t: c.why, b }); } }
  return out;
}
const r5 = m => Math.ceil(m / 5) * 5;
/* 초안을 어느 날부터 짤지 : 여행 전에는 1일차 · 여행 중에는 내일(오늘이 비어 있고 아직 낮이면 오늘) */
export const draftFrom = () => { const ph = phase(); return ph.k === 'on' ? ph.n + (items(ph.n).length || C.jst(now()).min > 1020 ? 1 : 0) : ph.k === 'after' ? trip().days + 1 : 1; };
/* 일정 초안을 짜서 넣기 : 손으로 옮긴 것(auto 가 아닌 것)은 그대로 둠 */
export function makeDraft({ single = true, fill = true, rest = true } = {}) {
  const T = trip(), n1 = draftFrom(), lock = i => !!i.done || !!i.pos && i.pos[0] >= 1 && i.pos[0] < n1; if (n1 > T.days) return { left: [], put: 0, rest: [], over: 1, from: n1 };
  const old = S.all('i:').filter(i => i.auto && !lock(i)), keepI = S.all('i:').filter(i => i.pos && (!i.auto || lock(i))), kept = new Set(keepI.map(i => i.place).filter(Boolean)), bs = T.start ? S.all('b:') : [];
  for (const b of bs) if (b.place && b.kind !== 'hotel') kept.add(b.place);
  const days = []; for (let n = n1; n <= T.days; n++) { const date = dateOf(n), edge = T.days > 2 && (n === 1 || n === T.days), fl = bs.filter(b => b.kind === 'flight' && b.date === date && b.t), inn = fl.find(b => b.dir !== 'out'), out = fl.find(b => b.dir === 'out'), mini = T.days === 2; const dd = S.get('d:' + n) || {}, hand = !!dd.t && !dd.au && !dd.rest; let from = hand ? C.mm(dd.t) : 600, to = 1290;
    if (n === 1 && T.days > 1) from = inn ? C.mm(inn.t) + 70 + (AIR[inn.port] || AIR.NRT).go + 30 : mini ? 840 : 960; if (n === T.days && T.days > 1) to = out ? C.mm(out.t) - 150 - (AIR[out.port] || AIR.NRT).go : mini ? 960 : 780; if (date && date === today()) from = Math.max(from, r5(C.jst(now()).min) + 30);
    const keep = [...items(n).filter(i => !i.auto && !i.done).map(i => { const p = P(i.place), b = bs.find(b => b.place && b.place === i.place && b.date === date); return { id: i.id, p, kind: i.kind, stay: i.stay ?? p?.stay ?? 60, mv: i.mv ?? null, fix: b?.t ? C.mm(b.t) : i.t ? C.mm(i.t) : null, old: 1 }; }), ...bs.filter(b => b.date === date && b.t && b.kind !== 'flight' && b.kind !== 'hotel' && !items(n).some(i => (!i.auto || i.done) && i.place === b.place)).map(b => ({ id: b.id, p: P(b.place), stay: b.end && C.mm(b.end) > C.mm(b.t) ? C.mm(b.end) - C.mm(b.t) : P(b.place)?.stay || 60, fix: C.mm(b.t), old: 1 }))]; days.push({ n, date, from, to, edge, keep, hand }); }
  const ok = p => !kept.has(p.id) && p.stt !== 'closed_permanently' && !p.vagueCat && (!T.start || days.some(d => !C.closedOn(p, d.date).closed)), A = allPlaces().filter(ok), H = id => hearts(id).n, both = A.filter(p => H(p.id) === 2), one = single ? A.filter(p => H(p.id) === 1) : [], more = fill ? A.filter(p => !H(p.id) && p.rk).sort((x, y) => x.rk - y.rk) : [];
  const r = C.draft({ places: [...both, ...one], more, days, base: T.pos, restEvery: rest ? 4 : 1e9 }), list = [];
  for (const i of old) list.push([i.id, null]);
  for (const d of r.days) { d.items.forEach((x, k) => { if (x.old) { if (x.id.startsWith('i:')) list.push([x.id, { pos: [d.n, k + 1] }]); } else list.push(['i:' + C.rid(7), { place: x.p.id, pos: [d.n, k + 1], auto: 1, sug: H(x.p.id) ? 0 : 1 }]); }); const cur = S.get('d:' + d.n) || {}, hand = cur.t && !cur.au && !cur.rest, t = d.rest ? '13:00' : d.items.some(x => x.p?.full && !x.old) ? '08:00' : ''; if (!hand && ((cur.t || '') !== t || !!cur.rest !== !!d.rest)) list.push(['d:' + d.n, { t, rest: d.rest ? 1 : 0, au: t ? 1 : 0 }]); }
  edit(s => s.batch(list)); return { from: n1, left: r.left.filter(p => H(p.id)), put: r.days.reduce((s, d) => s + d.items.filter(x => !x.old).length, 0), rest: r.days.filter(d => d.rest).map(d => d.n) };
}
export const addItem = (n, o, at) => { const it = items(n), k = at == null ? (it.at(-1)?.pos[1] || 0) + 1 : at, id = 'i:' + C.rid(7); edit(s => s.set(id, { ...o, pos: [n, k], auto: 0 })); return id; };
export const moveItem = (id, n, k) => { const it = items(n).filter(i => i.id !== id); if (k == null) k = it.length; const a = it[k - 1]?.pos[1] ?? (it[0]?.pos[1] ?? 1) - 1, b = it[k]?.pos[1] ?? a + 2; edit(s => s.set(id, { pos: [n, (a + b) / 2], auto: 0 })); };

/* ── 지금 있는 곳에서 오늘 남은 곳만 다시 짜기 ──
   at = { pos, p } : 출발할 자리. 여기서 계산에만 쓰고 저장하지 않음 · gone = 방금 다녀왔다고 고른 것 · pick = { 못 가는 곳 id: 옮길 일차, 0 이면 오늘 그대로 } */
const isGone = r => !!(r.it.i?.done || r.it.bk?.done), NEAR = .5;
export const leftToday = () => { const ph = phase(); return ph.k === 'on' ? sched(ph.n).rows.filter(r => !isGone(r) && r.it.i && r.it.p && r.it.fix == null) : []; };
export function replan(at, { gone = new Set(), pick = {} } = {}) {
  const ph = phase(); if (ph.k !== 'on') return null; const T = trip(), n = ph.n, date = today(), s0 = sched(n), m = C.jst(now()).min, nw = Math.min(1439, r5(m)), night = m < 300, R = s0.rows, prev = new Map(R.map((r, i) => [r.id, R[i - 1]?.id ?? null]));
  let t0 = night ? s0.dd.t ? C.mm(s0.dd.t) : 600 : nw, pos = night ? T.pos : at.pos, fp = night ? null : at.p || null;
  const past = r => isGone(r) || gone.has(r.id) || r.it.fix != null && r.it.fix + r.it.stay <= t0, B = R.filter(past), A = R.filter(r => !past(r));
  // 지금 그곳에 있으면 하던 것부터 : 끝나는 시각은 그대로 / 아직 도착 전인 비행기는 내린 뒤부터
  const land = A.find(r => r.it.kind === 'fly' && r.it.bk.dir !== 'out'), cur = land || (night ? null : A.find(r => r.it.kind !== 'fly' && r.start <= m && m < r.end && r.it.p?.la && C.km(pos, [r.it.p.la, r.it.p.lo]) <= NEAR)) || null, rest = A.filter(r => r !== cur); let rt = t0;
  if (cur) { rt = land ? Math.min(t0, cur.it.fix) : cur.start; t0 = cur.end; pos = [cur.it.p.la, cur.it.p.lo]; fp = cur.it.p; }
  if (!fp) fp = PL.find(p => p.go && C.km(pos, [p.la, p.lo]) < 3) || null; // 하코네 같은 먼 곳에 있으면 확인해 둔 이동 시간으로
  const top = Math.max(0, ...B.filter(r => r.it.i).map(r => r.it.i.pos[1])), rk = B.some(r => r.it.i) ? top + .01 : -1e6;
  // 순서를 받아서 오늘 일정으로 : 화면에 보이는 것과 저장하는 것이 같은 계산
  const build = seq => { const o = cur && cur.it.kind !== 'fly' ? [cur.it, ...seq] : seq, L = [], bp = {}, set = [], put = (id, rp) => { bp[id] = rp; set.push([id, { rp }]); }; let k = top; for (const { id, it } of B) if (!it.i && (it.bk.rp != null ? it.bk.rp > rk : it.fix + it.stay > rt)) put(id, rk); /* 일찍 끝낸 예약은 앞쪽으로 */ o.forEach((it, i) => { if (it.kind === 'fly') { if (it.bk.rp != null) put(it.id, null); return; } k++; if (it.i) { const before = i ? o[i - 1].id : cur ? cur.id : null, x = { pos: [n, k], ...(it.i.mv != null && it.id !== cur?.id && prev.get(it.id) !== before ? { mv: null } : {}) }; L.push({ ...it.i, ...x }); set.push([it.id, x]); } else put(it.id, k); });
    const f = cur ? null : seq.find(x => x.p?.la), g = f?.p?.la ? C.ride(pos, [f.p.la, f.p.lo], fp, f.p) : cur || !seq.length ? { min: 0, how: '' } : C.ride(pos, T.pos, fp, null), d = { rd: date, rt: C.m2(rt), ra: land ? '' : cur ? cur.id : f?.id || '', rm: cur ? 0 : g.min, rw: cur || g.how === 'walk' ? 1 : 0, rk }; const s = sched(n, { items: [...B.filter(r => r.it.i).map(r => r.it.i), ...L].sort((a, b) => a.pos[1] - b.pos[1]), d, b: bp }), ids = new Set(o.map(x => x.id)), rows = s.rows.filter(r => ids.has(r.id));
    return { s, rows, set, d, move: rows.reduce((c, r) => c + r.mv, 0) + (s.back || 0) }; };
  const other = (it, plus) => { const p = it.p, out = []; for (let q = n + 1; q <= T.days; q++) { const day = dateOf(q); if (C.closedOn(p, day).closed) continue; const its = plus[q] || items(q), a = sched(q, { items: its }), wn = s => s.rows.reduce((c, r) => c + r.warn.length, 0), top = Math.max(a.dep ? 780 : C.LATE, a.dep ? 0 : a.home || 0); if (a.rows.some(r => r.it.p?.full) || p.full && a.rows.length || p.cat !== 'food' && a.rows.filter(r => r.it.p && r.it.kind !== 'fly' && r.it.p.cat !== 'food').length > 4) continue;
      let b = null; for (let k = 0; k <= its.length; k++) { const x = k ? its[k - 1].pos[1] : (its[0]?.pos[1] ?? 1) - 1, y = its[k]?.pos[1] ?? x + 2, rec = { ...it.i, pos: [q, (x + y) / 2], mv: null }, L = [...its.slice(0, k), rec, ...its.slice(k)], s = sched(q, { items: L }); if (wn(s) > wn(a) || s.home && s.home > top) continue; const c = C.cost(s) - C.cost(a); if (!b || c < b.c - 1e-9) b = { n: q, date: day, c, rec, L }; } if (b) out.push(b); } return out.sort((a, b) => a.c + a.n * 2 - b.c - b.n * 2); };
  const L = rest.map(r => ({ ...r.it, prev: prev.get(r.id), ...(r.it.p?.full ? { cut: 1 } : {}), ...(r.it.kind === 'fly' ? { last: 1 } : {}), ...(!r.it.p && r.it.fix == null ? { must: 1, soft: 1 } : {}), v: r.it.p && r.it.fix == null ? hearts(r.it.p.id).n + (other(r.it, {}).length ? 0 : 4) : 0 })), arg = { date, t0, from: pos, fp, base: T.pos };
  const r1 = C.replan({ ...arg, L }), plus = {}, out = r1.out.map(({ it, why }) => { const opt = other(it, plus).slice(0, 2), to = pick[it.id] === 0 ? 0 : opt.find(o => o.n === pick[it.id])?.n ?? opt[0]?.n ?? 0, o = opt.find(o => o.n === to); if (o) plus[to] = o.L; return { id: it.id, it, p: it.p, why, opt: opt.map(o => ({ n: o.n, date: o.date })), to, rec: o?.rec }; }), stay = out.filter(o => !o.to);
  const seq = stay.length ? C.replan({ ...arg, L: [...r1.seq.map(i => i.fix == null ? { ...i, must: 1 } : i), ...stay.map(o => ({ ...o.it, must: 1, soft: 1 }))] }).seq : r1.seq, v = build(seq), w = build(L);
  const list = [...v.set, ...out.filter(o => o.to).map(o => [o.id, { pos: o.rec.pos, mv: null, auto: 0 }]), ...[...gone].filter(id => S.get(id)).map(id => [id, { done: 1 }]), ['d:' + n, v.d]];
  return { n, date, now: nw, night, cur, land, before: rest.length || cur ? A.filter(r => r !== land) : [], after: v.rows, was: w.rows, home: v.s.home, back: v.s.back, move: [w.move, v.move], same: !out.some(o => o.to) && seq.every((x, i) => x.id === L[i]?.id), out, ask: R.filter(r => !isGone(r) && r.it.p && r.it.kind !== 'fly' && r.start <= m), list, all: r1.all };
}
export function applyReplan(v) { const old = v.list.map(([id, o]) => { const r = S.get(id) || {}; return [id, Object.fromEntries(Object.keys(o).map(k => [k, r[k] ?? null]))]; }); edit(s => s.batch(v.list)); cache.set('redo', { date: v.date, n: v.n, at: v.now, old, set: v.list }); }
/* 다시 짠 것을 그 뒤에 손으로 바꾸지 않았을 때만 되돌릴 수 있음 */
export const redo = () => { const c = cache.get('redo'); return c && c.date === today() && c.set.every(([id, o]) => { const r = S.get(id); return r && ['pos', 'rt', 'rk', 'rp'].every(k => !(k in o) || JSON.stringify(r[k] ?? null) === JSON.stringify(o[k])); }) ? c : null; };
export const undoReplan = () => { const c = cache.get('redo'); if (!c) return; cache.set('redo', null); edit(s => s.batch(c.old.filter(([id]) => S.get(id)))); };

/* ── 비 오는 날 바꿔 갈 곳 : 그날 여는 실내 · 아직 일정에 없는 곳 · 가까운 순 ── */
export function rainy(n) { const s = sched(n), pl = planned(), here = s.rows.filter(r => r.it.p?.la && r.it.kind !== 'fly').map(r => r.it.p), c = here.length ? [here.reduce((x, p) => x + p.la, 0) / here.length, here.reduce((x, p) => x + p.lo, 0) / here.length] : trip().pos; return { out: s.rows.filter(r => r.it.p && !r.it.p.in && r.it.kind !== 'fly' && r.it.i), alt: allPlaces().filter(p => p.in && !p.full && !pl.has(p.id) && p.stt !== 'closed_permanently' && !C.closedOn(p, s.date).closed).map(p => ({ p, k: C.km(c, [p.la, p.lo]), h: hearts(p.id).n })).filter(x => x.k < 14).sort((a, b) => a.k - a.h * 2 - (b.k - b.h * 2)).slice(0, 8) }; }

/* ── 할 일 : 기본 목록 + 직접 적은 것 + 가고 싶은 곳의 예약 열리는 날 ── */
export function tasks() {
  const T = trip(), out = [], done = (id, w) => { const c = S.get('c:' + id) || {}; return w ? !!c[w] : !!c.a || !!c.b; };
  for (const t of TASKS) { const each = !!t.each, d = T.start && t.d != null ? C.addDays(T.start, t.d) : T.end && t.e != null ? C.addDays(T.end, t.e) : ''; out.push({ ...t, date: d, each, done: each ? done(t.id, 'a') && done(t.id, 'b') : done(t.id), mine: done(t.id, me()), his: done(t.id, you()) }); }
  for (const c of S.all('c:u')) if (c.text) out.push({ id: c.id.slice(2), g: c.g || 'do', ko: c.text, date: c.date || '', own: 1, done: !!(c.a || c.b), mine: !!c.a, his: !!c.b });
  const pl = planned(), bs = S.all('b:'); for (const p of allPlaces()) if (p.bo && p.bo.type !== 'none' && (pl.has(p.id) || hearts(p.id).n) && !bs.some(b => b.place === p.id)) { const v = pl.has(p.id) ? dateOf(pl.get(p.id)) : T.start, o = v ? C.bookOpen(p, v) : null, w = v ? null : C.nextOpen(p, today()); out.push({ id: 'bk-' + p.id, g: 'book', ko: `${p.ko} 예약`, sub: (pl.has(p.id) && v ? `${C.md(v)}에 갈 표 · ` : '') + (o ? `${C.md(o.date)}${o.time ? ' ' + o.time : ''}부터 열려요` : w ? `${w.what} 표가 ${C.md(w.date)}${w.time ? ' ' + w.time : ''}에 열려요. 여행 날짜를 적으면 딱 맞는 날을 알려 드려요` : p.bo.text || p.rt || ''), date: o?.date || w?.date || '', time: o?.time || w?.time, what: w?.what, link: p.ru || p.url, place: p.id, done: done('bk-' + p.id), mine: done('bk-' + p.id, me()), his: done('bk-' + p.id, you()) }); }
  return out;
}
export const setTask = (id, v, w = me()) => edit(s => s.set('c:' + id, { [w]: v ? 1 : 0 }));

/* ── 돈 ── */
export const rate = () => { const r = S.get('rate'); return r?.v > 0 ? { v: r.v, at: r.at || '', hand: !!r.hand } : { v: 0, at: '', hand: false }; };
export const exps = () => S.all('e:').sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.at || 0) - (a.at || 0));
export async function pullRate(force) {
  const r = rate(); if (r.hand && !force) return r; const c = cache.get('rate'); if (!force && c && Date.now() - c.t < 6 * 36e5 && r.v) return r;
  const get = async u => { const a = new AbortController(), t = setTimeout(() => a.abort(), 9000); try { const x = await fetch(u, { signal: a.signal }); if (!x.ok) throw 0; return await x.json(); } finally { clearTimeout(t); } };
  let v = 0, at = '', src = ''; try { const j = await get('https://api.frankfurter.dev/v1/latest?base=JPY&symbols=KRW'); v = j.rates.KRW; at = j.date; src = 'frankfurter'; } catch { try { const j = await get('https://open.er-api.com/v6/latest/JPY'); v = j.rates.KRW; at = C.iso(j.time_last_update_unix * 1000); src = 'er-api'; } catch { return null; } }
  if (!(v > 1 && v < 100)) return null; cache.set('rate', { t: Date.now(), v, at }); if (rate().v !== v || rate().hand) edit(s => s.set('rate', { v, at, src, hand: 0 })); return rate();
}
/* ── 날씨 (Open-Meteo · 16일 앞까지) ── */
export async function pullWx() { const c = cache.get('wx'); if (c && Date.now() - c.t < 2 * 36e5) return c; try { const a = new AbortController(), t = setTimeout(() => a.abort(), 9000), T = trip().pos, r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${T[0].toFixed(2)}&longitude=${T[1].toFixed(2)}&current=temperature_2m,weather_code,apparent_temperature&hourly=precipitation_probability,weather_code,temperature_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo&forecast_days=16`, { signal: a.signal }); clearTimeout(t); if (!r.ok) throw 0; const j = await r.json(), o = { t: Date.now(), now: [j.current.temperature_2m, j.current.weather_code, j.current.apparent_temperature], d: Object.fromEntries(j.daily.time.map((d, i) => [d, [j.daily.weather_code[i], Math.round(j.daily.temperature_2m_max[i]), Math.round(j.daily.temperature_2m_min[i]), j.daily.precipitation_probability_max[i]]])), h: Object.fromEntries(j.hourly.time.map((d, i) => [d, [j.hourly.precipitation_probability[i], j.hourly.weather_code[i], Math.round(j.hourly.temperature_2m[i])]]).filter(([d]) => +d.slice(11, 13) % 3 === 0)) }; cache.set('wx', o); emit('wx'); return o; } catch { return c; } }
export const wxOf = d => cache.get('wx')?.d?.[d] || null;
export const wmo = c => c == null ? ['', ''] : c < 1 ? ['맑음', 'sun'] : c < 3 ? ['구름 조금', 'sun'] : c < 50 ? [c < 4 ? '흐림' : '안개', 'cloud'] : c < 70 || c >= 80 && c < 85 || c >= 95 ? [c < 60 ? '이슬비' : c >= 95 ? '천둥 비' : '비', 'rain'] : ['눈', 'snow'];
