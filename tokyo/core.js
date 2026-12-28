// 도쿄 여행 앱 — 화면과 상관없는 계산만 모은 곳 (node 에서도 그대로 불러와 검사함)
/* ───────── 바이트 · 글자 ───────── */
export const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const te = new TextEncoder(), td = new TextDecoder();
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
export const rid = (n = 6) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => (x % 36).toString(36)).join('');

/* ───────── 도장 : 언제 · 어느 폰이 적었는지 (8글자 시각 + 4글자 폰) ───────── */
export const tOf = s => parseInt(s.slice(0, 8), 36), dOf = s => s.slice(8);
const mk = (t, d) => t.toString(36).padStart(8, '0') + d;

/* ───────── 함께 쓰는 자료 : 기록마다 · 칸마다 도장을 찍어 두고 합침 ─────────
   doc = { 기록 id: { 칸: [값, 도장], '~': [지울 때 본 것, 도장] } }
   vv  = { 폰: 그 폰이 적은 것 중 어디까지 봤는지 }
   · 같은 칸을 둘이 동시에 고치면 나중 것이 보이고, 진 값은 x: 기록으로 남아 화면에서 고를 수 있음
   · 지운 뒤에(또는 지운 줄 모르고) 고친 게 있으면 기록이 다시 살아남 → 사라지는 게 없음 */
const KEEP = new Set(['name', 'note', 'title', 'amt', 'start', 'nights', 'base', 'hotel', 't', 'date', 'end', 'code', 'url', 'v', 'text', 'stay', 'pos', 'by', 'split', 'xa', 'cur']);
export class Store {
  constructor(dev, data, now = Date.now) { this.dev = dev; this.now = now; this.doc = data?.doc || {}; this.vv = data?.vv || {}; this.last = Math.max(0, ...Object.values(this.vv)); }
  tick() { this.last = Math.max(this.now(), this.last + 1); this.vv[this.dev] = this.last; return mk(this.last, this.dev); }
  static alive(r) { if (!r) return false; const d = r['~']?.[0]; for (const f in r) if (f !== '~' && (!d || tOf(r[f][1]) > (d[dOf(r[f][1])] || 0))) return true; return false; }
  get(id) { const r = this.doc[id]; if (!Store.alive(r)) return null; const o = { id }; for (const f in r) if (f !== '~') o[f] = r[f][0]; return o; }
  all(pre) { const L = []; for (const id in this.doc) if (id.startsWith(pre)) { const o = this.get(id); if (o) L.push(o); } return L; }
  set(id, o, s) { const r = this.doc[id], dead = r && !Store.alive(r); let n = 0; for (const f in o) { const v = o[f] === undefined ? null : o[f]; if (!dead && r?.[f] && same(r[f][0], v)) continue; s = s || this.tick(); (this.doc[id] = this.doc[id] || {})[f] = [v, s]; n++; } return n ? s : null; }
  batch(list) { const s = this.tick(); for (const [id, o] of list) o ? this.set(id, o, s) : this.del(id, s); return s; }
  del(id, s) { const r = this.doc[id]; if (!r || !Store.alive(r)) return; const seen = { ...(r['~']?.[0] || {}) }; for (const f in r) if (f !== '~') { const d = dOf(r[f][1]); seen[d] = Math.max(seen[d] || 0, tOf(r[f][1])); } r['~'] = [seen, s || this.tick()]; }
  back(id) { const r = this.doc[id]; if (!r || Store.alive(r)) return; const o = {}, s = this.tick(); for (const f in r) if (f !== '~') r[f] = [r[f][0], s]; return o; }
  export() { return { doc: this.doc, vv: this.vv }; }
  /* 상대 자료 합치기 → { ids: 바뀐 기록, lost: 겹쳐서 밀려난 값 } */
  merge(o) {
    const A = this.doc, B = o.doc || {}, va = { ...this.vv }, vb = o.vv || {}, ids = new Set(), lost = [];
    for (const id in B) {
      const b = B[id], was = Store.alive(A[id]), a = A[id] = A[id] || {};
      for (const f in b) {
        const [v, s] = b[f];
        if (f === '~') { const m = { ...(a['~']?.[0] || {}) }; let c = !a['~']; for (const d in v) if ((m[d] || 0) < v[d]) { m[d] = v[d]; c = true; } if (c || s > a['~'][1]) { a['~'] = [m, !a['~'] || s > a['~'][1] ? s : a['~'][1]]; } continue; }
        const x = a[f]; if (!x) { a[f] = [v, s]; ids.add(id); continue; }
        if (x[1] === s) continue;
        const heSaw = (vb[dOf(x[1])] || 0) >= tOf(x[1]), iSaw = (va[dOf(s)] || 0) >= tOf(s), win = s > x[1];
        if (!heSaw && !iSaw && !same(v, x[0]) && KEEP.has(f) && id[0] !== 'x') { const L = win ? x : [v, s]; if (L[0] !== null && L[0] !== '') lost.push({ r: id, f, v: L[0], s: L[1] }); }
        if (win) { if (!same(v, x[0])) ids.add(id); a[f] = [v, s]; }
      }
      if (was !== Store.alive(a)) ids.add(id);
    }
    for (const d in vb) if ((this.vv[d] || 0) < vb[d]) this.vv[d] = vb[d];
    this.last = Math.max(this.last, ...Object.values(this.vv), 0);
    for (const L of lost) { const k = 'x:' + L.r + '/' + L.f + '/' + L.s; if (!A[k]) { this.set(k, { r: L.r, f: L.f, v: L.v, w: dOf(L.s), at: tOf(L.s) }); ids.add(k); } }
    return { ids: [...ids], lost };
  }
}

/* ───────── 잠그기 : 둘만 아는 열쇠(16바이트)에서 잠금 열쇠와 방 이름을 만듦 ───────── */
export const newKey = () => b64(crypto.getRandomValues(new Uint8Array(16)));
const hk = async (secret, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('tokyo-trip'), info: te.encode(info) }, await crypto.subtle.importKey('raw', unb64(secret), 'HKDF', false, ['deriveBits']), n * 8));
export const roomOf = async secret => b64(await hk(secret, 'room', 18));
const aes = async secret => crypto.subtle.importKey('raw', await hk(secret, 'lock', 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
const pipe = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
export const zip = u => pipe(u, new CompressionStream('deflate-raw')), unzip = u => pipe(u, new DecompressionStream('deflate-raw'));
export async function lockBytes(secret, u) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(secret), u)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o; }
export async function openBytes(secret, u) { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, await aes(secret), u.subarray(12))); }
export const lock = async (secret, obj) => b64(await lockBytes(secret, await zip(te.encode(JSON.stringify(obj)))));
export const unlock = async (secret, s) => JSON.parse(td.decode(await unzip(await openBytes(secret, unb64(s)))));

/* ───────── 날짜 (모두 일본 시각 · 한국과 같음) ───────── */
export const D = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
export const iso = t => new Date(t).toISOString().slice(0, 10);
export const addDays = (s, n) => iso(D(s) + n * 864e5), diffDays = (a, b) => Math.round((D(b) - D(a)) / 864e5), dow = s => new Date(D(s)).getUTCDay();
export const okDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && iso(D(s)) === s;
export const jst = (t = Date.now()) => { const d = new Date(t + 9 * 36e5); return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
export const WD = ['일', '월', '화', '수', '목', '금', '토'];
export const md = s => `${+s.slice(5, 7)}/${+s.slice(8, 10)}(${WD[dow(s)]})`;
export const m2 = m => { m = Math.round(m); const x = ((m % 1440) + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
export const mm = s => { const [h, m] = s.split(':'); return h * 60 + +m; };
export const dur = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? h + '시간' + (r ? ' ' + r + '분' : '') : r + '분'; };
/* 일본 공휴일 : 내각부 표 (2028년 것은 아직 안 나옴) */
export const HOL = { '2026-12-29': '', '2027-01-01': '새해 첫날', '2027-01-11': '성인의 날', '2027-02-11': '건국기념일', '2027-02-23': '천황 생일', '2027-03-21': '춘분', '2027-03-22': '대체휴일', '2027-04-29': '쇼와의 날', '2027-05-03': '헌법기념일', '2027-05-04': '녹색의 날', '2027-05-05': '어린이날', '2027-07-19': '바다의 날', '2027-08-11': '산의 날', '2027-09-20': '경로의 날', '2027-09-23': '추분', '2027-10-11': '스포츠의 날', '2027-11-03': '문화의 날', '2027-11-23': '근로감사의 날' };
delete HOL['2026-12-29'];
export const isHol = s => !!HOL[s], isOff = s => isHol(s) || dow(s) % 6 === 0;

/* 그날 쉬는지 : { closed, why } · 규칙 = 매주 쉬는 요일(cw) · 공휴일이면 열고 다음 평일에 쉼(hr='shift') · 정해진 날(cd) · 행사 기간(from~to) */
export function closedOn(p, s) {
  if (!p || !s) return { closed: false };
  if (p.stt === 'closed_permanently') return { closed: true, why: '문을 닫은 곳이에요' };
  if (p.from && s < p.from) return { closed: true, why: `${md(p.from)}부터 열려요` };
  if (p.to && s > p.to) return { closed: true, why: `${md(p.to)}에 끝나요` };
  if (p.cd?.includes(s)) return { closed: true, why: p.cy || '쉰다고 미리 알린 날이에요' };
  const cw = p.cw || []; if (!cw.length || p.od?.includes(s)) return { closed: false };
  const w = dow(s), shift = p.hr === 'shift';
  if (cw.includes(w) && !(shift && isHol(s))) return { closed: true, why: `${WD[w]}요일은 쉬는 날이에요` };
  if (shift && !isHol(s)) for (let k = 1, d = addDays(s, -1); k < 8 && isHol(d); k++, d = addDays(d, -1)) if (cw.includes(dow(d))) return { closed: true, why: `${WD[dow(d)]}요일이 공휴일이라 대신 쉬는 날이에요` };
  return { closed: false };
}
/* 그날 여는 시각 : { open, close, last } 분 · 모르면 null */
export function hoursOn(p, s) { const x = p?.hx?.[s]; if (x) return { open: mm(x[0]), close: mm(x[1]), last: null }; const L = p?.h || []; if (!L.length) return null; const k = s ? (isHol(s) && L.some(r => r[0].includes('H')) ? 'H' : String(dow(s))) : null, r = k ? L.find(r => r[0].includes(k)) : L[0]; return r ? { open: mm(r[1]), close: mm(r[2]), last: r[3] ? mm(r[3]) : null } : null; }

/* 해 뜨고 지는 시각 (NOAA 식 · 분) */
export function sun(s, la = 35.68, lo = 139.76) {
  const r = Math.PI / 180, n = D(s) / 864e5 + 2440588 - 2451545 - lo / 360; let out = [];
  for (const g of [-1, 1]) { let j = n; for (let k = 0; k < 3; k++) { const M = (357.5291 + 0.98560028 * j) % 360, C = 1.9148 * Math.sin(M * r) + 0.02 * Math.sin(2 * M * r) + 0.0003 * Math.sin(3 * M * r), L = (M + C + 282.9372) % 360, T = n + 0.0053 * Math.sin(M * r) - 0.0069 * Math.sin(2 * L * r), de = Math.asin(Math.sin(L * r) * Math.sin(23.4397 * r)), w = Math.acos((Math.sin(-0.833 * r) - Math.sin(la * r) * Math.sin(de)) / (Math.cos(la * r) * Math.cos(de))) / r; j = T + g * w / 360; } out.push(j); }
  return out.map(j => (((j + 2451545 + 0.5) % 1) * 1440 + 540) % 1440);
}

/* ───────── 거리 · 가는 시간(어림) ───────── */
export const km = (a, b) => { const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
export const walkMin = k => Math.max(1, Math.round(k * 1.3 / 4.5 * 60));
export function ride(a, b, pa, pb) { // 걷기 1.1km 까지 · 그보다 멀면 전철(역까지 · 기다림 · 타는 시간 어림) · 당일치기는 확인한 시간
  if (!a || !b) return { min: 20, how: '?' }; const k = km(a, b), g = (pb?.go && k > 18 ? pb.go : 0) || (pa?.go && k > 18 ? pa.go : 0);
  if (g) return { min: g + (pb?.go && pa?.go ? 0 : 0), how: 'train', k }; if (k <= 1.1) return { min: Math.max(3, walkMin(k)), how: 'walk', k };
  return { min: Math.round((16 + 2.2 * Math.min(k, 25) + Math.max(0, k - 25) * 1.3) / 5) * 5, how: 'train', k };
}

/* ───────── 하루 시간표 : 순서와 정한 시각만 저장하고 나머지 시각은 그때그때 계산 ─────────
   items: [{ id, p(장소), stay, mv(직접 적은 이동 분), fix(정한 시각 분), kind }]  →  rows: [{ mv, how, leave, start, end, wait, warn }] */
export const PAD = 10; // 정한 시각보다 먼저 도착할 여유
/* 한 곳 : t 에 pos 를 떠나 it 에 가면 언제 시작해서 언제 끝나는지 (leg = 다시 짤 때 지금 자리에서 잰 이동) */
function visit(t, pos, pp, it, date, sset, leg) {
  const p = it.p, w = [], here = p?.la ? [p.la, p.lo] : null, r = leg || (it.kind === 'rest' || !here ? { min: 0, how: '' } : ride(pos, here, pp, p)), mv = leg ? leg.min : it.mv ?? r.min, arr = t + mv, H = p ? hoursOn(p, date) : null, stay = it.stay ?? p?.stay ?? 60; let st;
  if (it.fix != null) { st = it.fix; if (arr > st) w.push({ k: 'late', t: `앞 일정이 늦게 끝나요. ${m2(st)}까지 ${dur(arr - st)} 모자라요` }); }
  else { st = arr; if (it.meal === 'L') st = Math.max(st, 660); if (it.meal === 'D') st = Math.max(st, 1020); if (p?.best === 'night') st = Math.max(st, sset - 30); if (p?.best === 'evening') st = Math.max(st, 960); if (H && st < H.open && H.open < 1440) st = H.open; }
  let end = st + stay; const c = date ? closedOn(p, date) : { closed: false };
  if (c.closed) w.push({ k: 'closed', t: c.why }); else if (H && !(H.open === 0 && H.close >= 1440)) {
    if (it.fix != null && st < H.open) w.push({ k: 'hours', t: `${m2(H.open)}에 열어요` });
    if (H.last != null && st > H.last) w.push({ k: 'hours', t: `${m2(H.last)}까지만 들어갈 수 있어요` }); else if (st >= H.close) w.push({ k: 'hours', t: `${m2(H.close)}에 닫아요` }); else if (end > H.close + 5) w.push({ k: 'short', t: `${m2(H.close)}에 닫아서 ${dur(H.close - st)}만 볼 수 있어요` });
    if (it.cut && st < H.close) end = Math.min(end, H.close); // 다시 짠 날의 하루짜리는 닫을 때까지만
  }
  return { id: it.id, it, mv, est: !!leg || it.mv == null, how: r.how, k: r.k, leave: st - mv - (it.fix != null ? PAD : 0), start: st, end, wait: Math.max(0, st - arr - (it.fix != null ? PAD : 0)), warn: w };
}
/* re = 다시 짠 기준 { t: 떠나는 시각, id: 첫 곳, mv, walk, from(it): 여기부터인지 } : 그 앞(다녀온 곳)은 그대로 두고, 그 뒤는 t 부터 다시 셈 */
export function timeline({ date, start = 600, base, items, re = null, home = base }) { // home = 돌아갈 숙소 (비행기로 온 날은 떠난 곳(base)이 공항이라 다름)
  let t = start, pos = base, pp = null, on = 0; const rows = [], sset = date ? sun(date)[1] : 1050;
  for (const it of items) {
    let leg = null; if (re && !on && re.from(it)) { on = 1; t = re.t; for (const r of rows) { if (r.end > t) { r.end = t; if (r.start >= t) { r.start = t; r.wait = 0; } } r.warn = []; } }
    if (on && !re.from(it)) { const r = visit(re.t, pos, pp, it, date, sset, { min: 0, how: '' }); r.start = r.end = re.t; r.wait = 0; r.warn = []; rows.push(r); continue; } // 다시 짠 뒤쪽에 섞인 다녀온 곳은 시간을 안 씀
    if (on === 1 && it.p?.la) { on = 2; if (it.id === re.id) leg = { min: re.mv, how: re.walk ? 'walk' : 'train' }; } // 지금 자리에서 잰 이동은 처음 가는 곳에만 (그 앞에 쉬는 시간이 있어도)
    const r = visit(t, pos, pp, it, date, sset, leg); if (leg) r.re = 1; rows.push(r); t = r.end; if (it.p?.la) { pos = [it.p.la, it.p.lo]; pp = it.p; }
  }
  const b = on === 1 && !re.id && re.mv ? { min: re.mv } : pos && home && pos !== home ? ride(pos, home, pp, null) : { min: 0 }; // 다시 짠 뒤에 장소가 없으면 지금 자리에서 숙소로
  return { rows, end: t, home: t + b.min, back: b.min };
}

/* ───────── 일정 초안 ─────────
   places: 후보(먼저 넣고 싶은 순서) · days: [{ n, date, from, to, keep: [이미 있는 items] }] · full = 하루가 다 가는 곳 */
const perm = (n, f) => { const a = [...Array(n).keys()], c = Array(n).fill(0); f(a); for (let i = 0; i < n;) if (c[i] < i) { const k = i % 2 ? c[i] : 0;[a[k], a[i]] = [a[i], a[k]]; f(a); c[i]++; i = 0; } else c[i++] = 0; };
const rowCost = r => { let c = r.mv + r.wait * 0.6; for (const w of r.warn) c += w.k === 'closed' ? 900 : w.k === 'short' ? 120 : 400; const f = r.it.p?.cat === 'food' && !r.it.p.cafe; if (f) c += r.start < 660 ? (660 - r.start) * 2 : r.start > 810 && r.start < 1020 ? Math.min(r.start - 810, 1020 - r.start) * 1.5 : 0; if (r.it.p?.best === 'morning') c += Math.max(0, r.start - 690) * 0.8; return c; };
export const cost = T => T.rows.reduce((c, r) => c + rowCost(r), 0) + T.back;
const dayCost = (T, d) => T.rows.reduce((c, r) => c + rowCost(r), 0) + T.back + Math.max(0, T.home - d.to) * 4;
export function arrange(d, base, L) { // 하루 안에서 제일 나은 순서 (6곳까지 모두 해 봄)
  const keep = d.keep || [], n = L.length; let best = null; if (!n) return { items: keep, cost: 0, T: timeline({ date: d.date, start: d.from, base, items: keep }) };
  const all = [...keep, ...L]; const go = o => { const items = o.map(i => all[i]), T = timeline({ date: d.date, start: d.from, base, items }), c = dayCost(T, d, items); if (!best || c < best.cost - 1e-9) best = { items, cost: c, T }; };
  if (all.length <= 6) perm(all.length, go); else go(all.map((_, i) => i)); return best;
}
/* ───────── 오늘 남은 곳만 다시 짜기 ─────────
   t0 에 from 을 떠나서 : 정한 시각(fix)은 그대로 두고, 닫기 전 · 마지막 입장 전에 다 보고 to 까지 숙소에 갈 수 있는 순서를 모두 따져 봄
   L(지금 순서) : { id, p, stay, fix, kind, mv, prev(지금 앞 곳), must(꼭 넣음), soft(시간이 안 맞아도 넣음), v(하트), last(떠나는 비행기) }
   고르는 기준 = 많이 들르기 → 하트 → 이동 · 기다림이 적은 순서 (이동은 어림이라 SWAP 분보다 덜 줄면 지금 순서를 안 바꿈) */
export const LATE = 1365, SWAP = 3; // 숙소에 22:45 까지 (일정 화면의 “빡빡해요” 와 같은 기준)
const minStay = it => { const s = it.stay ?? it.p?.stay ?? 60; return it.p?.full ? s / 2 : s - 5; }; // 하루짜리는 절반만 볼 수 있어도 감
export function replan({ date, t0, from, fp = null, base, to = LATE, L, cap = 4e5 }) {
  const sset = date ? sun(date)[1] : 1050, X = L.filter(i => i.fix != null).sort((a, b) => !!a.last - !!b.last || a.fix - b.fix), F = L.filter(i => i.fix == null), fly = X.at(-1)?.last ? 1 : 0, lax = F.some(i => i.soft && i.p?.la), N = F.length, at = i => i.p?.la ? [i.p.la, i.p.lo] : null, ix = new Map(L.map((x, i) => [x, i]));
  const homeOf = i => fly || !at(i) ? 0 : ride(at(i), base, i.p, null).min;
  // 이 시각까지 도착해야 하는 한계 (넘으면 못 봄)
  const lim = F.map(i => { if (i.soft) return 1e9; const p = i.p, st = i.stay ?? p?.stay ?? 60; if (date && closedOn(p, date).closed) return -1; const H = p ? hoursOn(p, date) : null; let m = fly || i.cut && H && H.close + homeOf(i) <= to ? 1e9 : to - st - homeOf(i); if (H && !(H.open === 0 && H.close >= 1440)) m = Math.min(m, H.close - minStay(i), H.close - 1, H.last ?? 1e9); const lo = visit(0, at(i), p, i, date, sset, { min: 0 }).start; return lo > m ? -1 : m; });
  const inn = F.map(i => { const h = at(i); if (!h) return 0; let m = i.mv ?? 1e9; for (const o of [...L.filter(x => x !== i && at(x)).map(x => [at(x), x.p]), [from, fp]]) m = Math.min(m, ride(o[0], h, o[1], i.p).min); return m; });
  const fe = X.map((_, k) => Math.min(...X.slice(k).map(x => x.fix + (x.stay ?? 60)))); // 예약끼리 겹치면 시각이 뒤로 갈 수 있음
  let best = null, n = 0; const used = F.map(() => 0);
  const go = (t, pos, pp, prev, xi, seq, cnt, val, cost, hard, must) => {
    if (n++ > cap) return;
    if (xi === X.length && !must) { const b = fly || !pos ? 0 : ride(pos, base, pp, null).min, c = cost + b + (fly ? 0 : Math.max(0, t + b - to) * 4); if (!best || cnt > best.cnt || cnt === best.cnt && (val > best.val || val === best.val && c < best.cost - 1e-9)) best = { cnt, val, cost: c, seq: seq.slice() }; }
    if (fly && xi === X.length) return;
    let mc = cnt, mv = val; const tm = xi < X.length ? Math.min(t, fe[xi]) : t; for (let i = 0; i < N; i++) if (!used[i] && !F[i].must && tm + inn[i] <= lim[i]) { mc++; mv += F[i].v || 0; } if (best && (mc < best.cnt || mc === best.cnt && (mv < best.val || mv === best.val && cost >= best.cost - 1e-9))) return;
    const K = [], leg = i => i.mv != null && i.prev !== prev ? { ...i, mv: null } : i, turn = i => { let c = 0; for (const y of seq) if (ix.get(y) > ix.get(i)) c += SWAP; return c; };
    for (let i = 0; i < N; i++) if (!used[i]) { const r = visit(t, pos, pp, leg(F[i]), date, sset); if (t + r.mv > lim[i]) continue; K.push([rowCost(r) + turn(F[i]), i, r]); }
    if (xi < X.length) { const x = X[xi], r = visit(t, pos, pp, leg(x), date, sset); if (!(hard && t + r.mv > x.fix - PAD) || x.last && (hard === 1 || lax)) K.push([rowCost(r) + turn(x), -1, r]); }
    K.sort((a, b) => a[0] - b[0]);
    for (const [c, i, r] of K) { const it = i < 0 ? X[xi] : F[i], h = at(it), np = h || pos, q = h ? it.p : pp; seq.push(it); if (i < 0) go(r.end, np, q, it.id, xi + 1, seq, cnt, val, cost + c, 0, must); else { used[i] = 1; go(r.end, np, q, it.id, xi, seq, cnt + (it.must ? 0 : 1), val + (it.must ? 0 : it.v || 0), cost + c, it.soft ? hard || 1 : 2, must - (it.must ? 1 : 0)); used[i] = 0; } seq.pop(); }
  };
  go(t0, from, fp, null, 0, [], 0, 0, 0, 0, F.filter(i => i.must).length);
  const seq = best?.seq || L.slice(), out = L.filter(i => !seq.includes(i));
  // 왜 안 되는지 : 지금 바로 그곳으로 가도 안 되는지부터
  const why = i => { const r = visit(t0, from, fp, { ...i, mv: null }, date, sset); if (r.warn.length && !(i.p?.full && r.warn[0].k === 'short' && r.start <= lim[F.indexOf(i)])) return r.warn[0].t; const h = r.end + homeOf(i); return !fly && h > to ? `지금 가도 숙소에 ${m2(h)}쯤 도착해요` : '다른 곳까지 가기엔 시간이 모자라요'; };
  return { seq, out: out.map(i => ({ it: i, why: why(i) })), cost: best?.cost ?? null, cnt: best?.cnt || 0, val: best?.val || 0, n, all: n <= cap };
}
const mid = L => [L.reduce((s, p) => s + p.la, 0) / L.length, L.reduce((s, p) => s + p.lo, 0) / L.length];
export function draft({ places, more = [], days, base, restEvery = 4 }) {
  const it = p => ({ id: 'n:' + p.id, p, stay: p.stay }), N = days.length, inner = days.filter(d => !d.edge), used = new Set(), left = [];
  const early = (d, p) => p?.full && !d.hand ? { ...d, from: Math.min(d.from, 480), to: Math.max(d.to, 1350) } : d; // 하루짜리는 8시에 나섬
  const free = inner.filter(d => !(d.keep || []).some(k => k.p?.full)), FULL = places.filter(p => p.full), CITY = places.filter(p => !p.full);
  const maxFull = Math.max(0, Math.min(Math.ceil(free.length / 2), free.length - 1)), F = FULL.slice(0, free.length < 2 ? 0 : maxFull); left.push(...FULL.slice(F.length));
  // 1) 하루짜리를 뺀 날 수만큼 동네 묶음 만들기
  const cityDays = Math.max(0, free.length - F.length), cap = { min: 400, sight: 3, food: 2 }, fits = (L, p) => { const X = [...L, p], fd = X.filter(q => q.cat === 'food').length; return fd <= cap.food && X.length - fd <= cap.sight + (X.every(q => q.stay <= 60) ? 1 : 0) && X.reduce((s, q) => s + q.stay + 20, 0) <= cap.min && X.filter(q => q.best === 'night').length <= 1; };
  const bags = []; for (const p of CITY) { let b = null, bc = 1e9; for (const g of bags) if (fits(g, p)) { const k = km(mid(g), [p.la, p.lo]); if (k < 2.6 && k < bc) { bc = k; b = g; } } if (b) b.push(p); else bags.push([p]); }
  while (bags.length > cityDays) { let bi = -1, bj = -1, bc = 1e9; for (let i = 0; i < bags.length; i++) for (let j = i + 1; j < bags.length; j++) { const X = [...bags[i], ...bags[j]]; let ok = true, acc = []; for (const p of X) { if (!fits(acc, p)) { ok = false; break; } acc.push(p); } const k = km(mid(bags[i]), mid(bags[j])); if (ok && k < bc && k < 9) { bc = k; bi = i; bj = j; } } if (bi < 0) break; bags[bi].push(...bags[bj]); bags.splice(bj, 1); }
  // 2) 첫날 · 마지막 날엔 숙소 가까운 작은 것만
  const edge = days.filter(d => d.edge), rank = g => Math.min(...g.map(p => places.indexOf(p))); bags.sort((a, b) => rank(a) - rank(b)); const over = bags.splice(cityDays), extra = over.flat(), plan = new Map(days.map(d => [d.n, []]));
  // 3) 어느 날에 둘지 : 쉬는 날 · 주말 · 연달아 멀리 가기 를 피해서 제일 나은 배치
  const B = [...F.map(p => [p]), ...bags], G = free.slice(0), M = B.map(g => G.map(d => { const r = arrange(early(d, g[0]), base, g.map(it)); let c = r.cost; if (g[0].full && d.date && isOff(d.date)) c += 150; if (g.some(p => p.un?.length) && d.date) c += 5; return { c, r }; }));
  const isF = B.map(g => !!g[0].full), K = G.length; let best = null; const seq = o => { let c = 0; for (let i = 0; i < K; i++) { const b = o[i]; if (b < B.length) { c += M[b][i].c; if (i && o[i - 1] < B.length && isF[b] && isF[o[i - 1]] && G[i].n === G[i - 1].n + 1) c += 260; } } return c; };
  if (K) { const take = o => { const c = seq(o); if (!best || c < best.c - 1e-9) best = { c, o: o.slice() }; }; if (K <= 8) perm(K, take); else { let o = [...Array(K).keys()], c = seq(o), go = true; while (go) { go = false; for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) { [o[i], o[j]] = [o[j], o[i]]; const n = seq(o); if (n < c - 1e-9) { c = n; go = true; } else[o[i], o[j]] = [o[j], o[i]]; } } best = { c, o }; }
    best.o.forEach((b, i) => { if (b < B.length) plan.set(G[i].n, M[b][i].r.items); }); }
  // 쉬는 날에 걸린 것 · 시간이 넘치는 것은 빼서 다른 날을 찾아 줌
  const trim = d => { const old = x => (d.keep || []).includes(x); let L = plan.get(d.n).filter(x => !old(x)); const shut = L.filter(x => d.date && closedOn(x.p, d.date).closed); if (shut.length) { extra.push(...shut.map(x => x.p)); L = L.filter(x => !shut.includes(x)); } const dd = early(d, L.find(x => x.p.full)?.p); let x = arrange(dd, base, L); while (L.length && !L[0].p.full && x.T.home > d.to + 20) { const o = L.slice().sort((a, b) => places.indexOf(a.p) - places.indexOf(b.p)).pop(); L = L.filter(y => y !== o); extra.push(o.p); x = arrange(dd, base, L); } plan.set(d.n, x.items); }; for (const d of free) trim(d);
  // 4) 하루짜리 다음 날 아침은 쉬기 (여행 4일에 한 번쯤)
  let rest = Math.floor(N / restEvery); const R = new Set(), big = n => (plan.get(n) || []).some(x => x.p?.full) || (days.find(d => d.n === n)?.keep || []).some(x => x.p?.full);
  const cand = [...inner.filter(d => big(d.n - 1) && !big(d.n)), ...inner.filter(d => !big(d.n))]; for (const d of cand) { if (R.size >= rest) break; if (R.has(d.n) || [...R].some(n => Math.abs(n - d.n) < 3)) continue; const L = plan.get(d.n).filter(x => !(d.keep || []).includes(x)); R.add(d.n); const d2 = { ...d, from: Math.max(d.from, 780) }; let x = arrange(d2, base, L), drop = []; while (L.length > 1 && (x.T.home > d.to || x.T.rows.some(r => r.warn.length))) { const o = L.sort((a, b) => places.indexOf(a.p) - places.indexOf(b.p)).pop(); drop.push(o.p); x = arrange(d2, base, L); } plan.set(d.n, x.items); extra.unshift(...drop); }
  // 5) 남은 작은 곳은 여유 있는 날(가까운 동네)이나 첫날 · 마지막 날에
  const put = (d, p, lim) => { if (d.date && closedOn(p, d.date).closed) return false; const L = (plan.get(d.n) || []).filter(x => !(d.keep || []).includes(x)), n = L.concat(d.keep || []); if (n.some(x => x.p?.full)) return false; if (!fits(n.map(x => x.p).filter(Boolean), p)) return false; const d2 = R.has(d.n) ? { ...d, from: Math.max(d.from, 780) } : d, r = arrange(d2, base, [...L, it(p)]); if (r.T.home > d.to + (d.edge ? 0 : 15) || r.T.rows.some(x => x.warn.length)) return false; const near = n.length ? Math.min(...n.filter(x => x.p?.la).map(x => km([x.p.la, x.p.lo], [p.la, p.lo])), 99) : km(base, [p.la, p.lo]); if (near > (lim || (d.edge ? 3 : 4.5))) return false; return { r, near }; };
  for (const lim of [0, 7, 12]) for (const p of extra.splice(0)) { let b = null; for (const d of p.full ? [] : days) { const x = put(d, p, lim && (d.edge ? lim * .6 : lim)); if (x && (!b || x.near < b.x.near)) b = { d, x }; } if (b) plan.set(b.d.n, b.x.r.items); else (lim === 12 ? left : extra).push(p); }
  // 6) 추천은 하트한 곳을 다 넣고 남은 날 · 빈 자리에만
  const mF = more.filter(p => p.full), mC = more.filter(p => !p.full), taken = new Set(), isBig = n => (plan.get(n) || []).some(x => x.p?.full), okOn = (p, d) => !taken.has(p.id) && !closedOn(p, d.date).closed, good = (d, p) => { const T = arrange(d, base, [it(p)]).T; return T.home <= d.to + 15 && !T.rows.some(r => r.warn.length); }; let nF = inner.filter(d => isBig(d.n)).length;
  for (const d of inner) { if (plan.get(d.n).length || d.keep?.length) continue; const f = nF < Math.floor(inner.length / 3) && !isBig(d.n - 1) && !isBig(d.n + 1) && !(d.date && isOff(d.date)) && mF.find(p => okOn(p, d) && good(early(d, p), p)), p = f || mC.find(p => okOn(p, d) && p.cat !== 'food' && p.best !== 'night' && p.stay >= 60 && good(d, p)); if (p) { plan.set(d.n, arrange(early(d, p), base, [it(p)]).items); taken.add(p.id); if (f) nF++; } }
  for (let k = 0; k < 4; k++) for (const d of days) { const L = plan.get(d.n).concat(d.keep && !plan.get(d.n).length ? d.keep : []); if (L.some(x => x.p?.full) || L.length > (d.edge ? 1 : 3)) continue; const fd = L.some(x => x.p?.cat === 'food' && !x.p.cafe); let b = null; for (const p of mC) if (okOn(p, d)) { const x = put(d, p, k === 3 && L.length === 1 && !d.edge && L[0].stay < 200 ? 9.5 : 0); if (!x) continue; const s = x.near * 14 + (p.rk || 60) + (p.cat === 'food' ? fd ? 60 : -40 : 0) + (p.rs === 2 ? 25 : 0); if (!b || s < b.s) b = { p, x, s }; } if (b) { plan.set(d.n, b.x.r.items); taken.add(b.p.id); } }
  return { days: days.map(d => ({ n: d.n, rest: R.has(d.n), items: (plan.get(d.n).length ? plan.get(d.n) : d.keep || []) })), left };
}

/* ───────── 돈 ─────────
   e: { amt, cur: 'JPY'|'KRW', by: 'a'|'b'|'ab'(같이 모은 돈), split: 'half'|'a'|'b'|'x', xa(a 몫), kind: 'pay'(정산해서 건넨 돈 · by → 상대) } · rate = 1엔이 몇 원 */
export const krw = (amt, cur, rate) => cur === 'KRW' ? amt : amt * rate;
export function share(e) { const a = e.amt; if (e.kind === 'pay') return { a: 0, b: 0 }; return e.split === 'a' ? { a, b: 0 } : e.split === 'b' ? { a: 0, b: a } : e.split === 'x' ? { a: Math.min(Math.max(e.xa || 0, 0), a), b: a - Math.min(Math.max(e.xa || 0, 0), a) } : { a: a / 2, b: a / 2 }; }
export function settle(list, rate) {
  const z = () => ({ a: 0, b: 0 }), paid = { JPY: z(), KRW: z() }, mine = { JPY: z(), KRW: z() }, net = { JPY: 0, KRW: 0 }, sum = { JPY: 0, KRW: 0 };
  for (const e of list) { const c = e.cur === 'KRW' ? 'KRW' : 'JPY'; if (!(e.amt > 0)) continue;
    if (e.kind === 'pay') { net[c] += e.by === 'a' ? e.amt : -e.amt; continue; }
    const s = share(e), p = e.by === 'ab' ? { a: s.a, b: s.b } : e.by === 'b' ? { a: 0, b: e.amt } : { a: e.amt, b: 0 };
    sum[c] += e.amt; for (const w of 'ab') { paid[c][w] += p[w]; mine[c][w] += s[w]; } net[c] += p.a - s.a; }
  const all = net.JPY * rate + net.KRW, won = o => ({ a: o.JPY.a * rate + o.KRW.a, b: o.JPY.b * rate + o.KRW.b }); return { paid, mine, net, sum, pk: won(paid), mk: won(mine), total: sum.JPY * rate + sum.KRW, all, from: Math.round(Math.abs(all)) === 0 ? null : all > 0 ? 'b' : 'a', krw: Math.round(Math.abs(all)), jpy: Math.round(Math.abs(all) / rate) };
}

/* ───────── 예약이 열리는 날 ───────── */
export function bookOpen(p, visit) { const b = p.bo; if (!b || !visit || b.type === 'none' || b.type === 'unknown') return null; let d;
  if (b.fx) { const f = b.fx.find(f => visit >= f[0] && visit <= f[1]); return f ? { date: f[2], time: f[3] || '' } : null; }
  if (b.type === 'days_before') d = addDays(visit, -b.n); else if (b.type === 'months_before') { const y = +visit.slice(0, 4), m = +visit.slice(5, 7) - 1 - b.n, dd = +visit.slice(8, 10), last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); d = iso(Date.UTC(y, m, Math.min(dd, last))); } else if (b.type === 'monthly_day') { const y = +visit.slice(0, 4), m = +visit.slice(5, 7) - 1 - (b.n || 1); d = iso(Date.UTC(y, m, Math.min(b.day, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()))); }
  return d ? { date: d, time: b.time || '' } : null; }

// 여행 날짜를 아직 모를 때 : 오늘 뒤로 처음 표가 열리는 날과, 그때 열리는 표가 언제 것인지
export function nextOpen(p, today) { const b = p.bo; if (!b) return null; if (b.fx) { const f = b.fx.find(f => f[2] >= today); return f ? { date: f[2], time: f[3] || '', what: `${md(f[0])}~${md(f[1])}` } : null; }
  if (b.type !== 'monthly_day') return null; for (let i = 0; i < 2; i++) { const y = +today.slice(0, 4), m = +today.slice(5, 7) - 1 + i, d = iso(Date.UTC(y, m, Math.min(b.day, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()))); if (d >= today) return { date: d, time: b.time || '', what: `${(m + (b.n || 1)) % 12 + 1}월` }; } return null; }

/* ───────── 아이폰 달력 (.ics) ───────── */
const icsT = (s, m) => new Date(D(s) + m * 6e4).toISOString().replace(/[-:]|\.\d+|Z/g, ''), esc = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const fold = l => { const b = te.encode(l); if (b.length <= 75) return l; let o = '', n = 0; for (const ch of l) { const k = te.encode(ch).length; if (n + k > 73) { o += '\r\n '; n = 1; } o += ch; n += k; } return o; };
export function ics(ev, now = Date.now()) { // ev: { uid, date, min, end(분) | allDay, title, place, note, url, alarms: [몇 분 전] }
  const st = new Date(now).toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//tokyo trip//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:도쿄 여행', 'BEGIN:VTIMEZONE', 'TZID:Asia/Tokyo', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0900', 'TZOFFSETTO:+0900', 'TZNAME:JST', 'END:STANDARD', 'END:VTIMEZONE'];
  for (const e of ev) { L.push('BEGIN:VEVENT', 'UID:' + e.uid + '@tokyo-trip', 'DTSTAMP:' + st, 'SEQUENCE:' + Math.floor(now / 6e4 % 1e8)); if (e.allDay) L.push('DTSTART;VALUE=DATE:' + e.date.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + addDays(e.endDate || e.date, 1).replace(/-/g, '')); else L.push('DTSTART;TZID=Asia/Tokyo:' + icsT(e.date, e.min), 'DTEND;TZID=Asia/Tokyo:' + icsT(e.date, Math.max(e.end ?? e.min + 60, e.min + 5)));
    L.push('SUMMARY:' + esc(e.title)); if (e.place) L.push('LOCATION:' + esc(e.place)); if (e.note) L.push('DESCRIPTION:' + esc(e.note)); if (e.url) L.push('URL:' + e.url); for (const a of e.alarms || []) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.title), `TRIGGER:-PT${Math.max(0, Math.round(a))}M`, 'END:VALARM'); L.push('END:VEVENT'); }
  L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
}

/* ───────── QR 만들기 (바이트 모드 · 오류 정정 L 또는 M · 1~40판) ───────── */
const EC = { L: [[7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25], 1], M: [[10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28], [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49], 0] };
const raw = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return r; };
const cwN = (v, e) => Math.floor(raw(v) / 8) - EC[e][0][v - 1] * EC[e][1][v - 1];
export const qrCap = (v, e = 'L') => cwN(v, e) - (v < 10 ? 2 : 3);
const EX = new Uint8Array(512), LG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EX[i] = EX[i + 255] = x; LG[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); }
const gm = (a, b) => a && b ? EX[LG[a] + LG[b]] : 0;
const rs = (d, n) => { let g = [1]; for (let i = 0; i < n; i++) { const h = Array(g.length + 1).fill(0); g.forEach((c, j) => { h[j] ^= c; h[j + 1] ^= gm(c, EX[i]); }); g = h; } const r = Array(n).fill(0); for (const b of d) { const f = b ^ r.shift(); r.push(0); for (let i = 0; i < n; i++) r[i] ^= gm(g[i + 1], f); } return r; };
export function qr(text, ec = 'L', minV = 1) {
  const u = typeof text === 'string' ? te.encode(text) : text; let v = minV; while (v <= 40 && qrCap(v, ec) < u.length) v++; if (v > 40) throw new Error('QR 에 담기엔 너무 길어요');
  const bits = []; const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >>> i & 1); }; put(4, 4); put(u.length, v < 10 ? 8 : 16); for (const b of u) put(b, 8); const C = cwN(v, ec); put(0, Math.min(4, C * 8 - bits.length)); while (bits.length % 8) bits.push(0); const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 236; cw.length < C; p ^= 253) cw.push(p);
  const nb = EC[ec][1][v - 1], ne = EC[ec][0][v - 1], tot = Math.floor(raw(v) / 8), sh = nb - tot % nb, sl = Math.floor(tot / nb), bl = []; for (let i = 0, k = 0; i < nb; i++) { const d = cw.slice(k, k + sl - ne + (i < sh ? 0 : 1)); k += d.length; bl.push([d, rs(d, ne)]); }
  const out = []; for (let i = 0; i <= sl - ne; i++) for (const [d] of bl) if (i < d.length) out.push(d[i]); for (let i = 0; i < ne; i++) for (const [, e] of bl) out.push(e[i]);
  const n = v * 4 + 17, m = Array.from({ length: n }, () => new Uint8Array(n)), fx = Array.from({ length: n }, () => new Uint8Array(n)), S = (x, y, b) => { m[y][x] = b ? 1 : 0; fx[y][x] = 1; };
  for (let i = 0; i < n; i++) { S(6, i, i % 2 === 0); S(i, 6, i % 2 === 0); } for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); if (cx + x >= 0 && cx + x < n && cy + y >= 0 && cy + y < n) S(cx + x, cy + y, d !== 2 && d !== 4); }
  if (v > 1) { const k = Math.floor(v / 7) + 2, st = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2, P = [6]; for (let i = 0, p = n - 7; i < k - 1; i++, p -= st) P.splice(1, 0, p); P.forEach((x, i) => P.forEach((y, j) => { if (!(i === 0 && j === 0 || i === 0 && j === k - 1 || i === k - 1 && j === 0)) for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) S(x + a, y + b, Math.max(Math.abs(a), Math.abs(b)) !== 1); })); }
  const fmt = k => { const d = EC[ec][2] << 3 | k; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 1335; const b = (d << 10 | r) ^ 21522, g = i => b >>> i & 1; for (let i = 0; i < 6; i++) S(8, i, g(i)); S(8, 7, g(6)); S(8, 8, g(7)); S(7, 8, g(8)); for (let i = 9; i < 15; i++) S(14 - i, 8, g(i)); for (let i = 0; i < 8; i++) S(n - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) S(8, n - 15 + i, g(i)); S(8, n - 8, 1); }; fmt(0);
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 7973; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const c = b >>> i & 1, a = n - 11 + i % 3, d = Math.floor(i / 3); S(a, d, c); S(d, a, c); } }
  let i = 0; for (let r = n - 1; r > 0; r -= 2) { if (r === 6) r = 5; for (let q = 0; q < n; q++) for (let j = 0; j < 2; j++) { const x = r - j, y = (r + 1 & 2) === 0 ? n - 1 - q : q; if (!fx[y][x] && i < out.length * 8) { m[y][x] = out[i >>> 3] >>> 7 - (i & 7) & 1; i++; } } }
  const MK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2], ap = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fx[y][x] && MK[k](x, y) === 0) m[y][x] ^= 1; };
  const pen = () => { let p = 0, dk = 0; for (const T of [0, 1]) for (let y = 0; y < n; y++) { let run = 0, c = -1, s = ''; for (let x = 0; x < n; x++) { const b = T ? m[x][y] : m[y][x]; s += b; if (b === c) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else { c = b; run = 1; } } for (let k = s.indexOf('1011101'); k >= 0; k = s.indexOf('1011101', k + 1)) if (s.slice(Math.max(0, k - 4), k) === '0000' || s.slice(k + 7, k + 11) === '0000') p += 40; } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dk += m[y][x]; if (x && y) { const b = m[y][x]; if (b === m[y - 1][x] && b === m[y][x - 1] && b === m[y - 1][x - 1]) p += 3; } } return p + Math.floor(Math.abs(dk * 20 - n * n * 10) / (n * n)) * 10; };
  let bk = 0, bp = 1e9; for (let k = 0; k < 8; k++) { ap(k); fmt(k); const p = pen(); if (p < bp) { bp = p; bk = k; } ap(k); } ap(bk); fmt(bk); return { n, v, m };
}
export const qrPath = q => { let s = ''; for (let y = 0; y < q.n; y++) for (let x = 0; x < q.n; x++) if (q.m[y][x]) { let w = 1; while (x + w < q.n && q.m[y][x + w]) w++; s += `M${x} ${y}h${w}v1h-${w}z`; x += w; } return s; };
/* 긴 내용은 여러 장으로 : TK1.<묶음>.<몇 번째>.<모두>.<조각> */
export const qrParts = (s, size = 700) => { const id = rid(3), n = Math.ceil(s.length / size); return Array.from({ length: n }, (_, i) => `TK1.${id}.${i + 1}.${n}.${s.slice(i * size, i * size + size)}`); };
export function qrJoin(st, txt) { const m = /^TK1\.(\w+)\.(\d+)\.(\d+)\.(.*)$/s.exec(txt); if (!m) return null; if (st.id !== m[1]) { st.id = m[1]; st.n = +m[3]; st.got = {}; } st.got[+m[2]] = m[4]; const k = Object.keys(st.got).length; return { have: k, need: st.n, text: k === st.n ? Array.from({ length: st.n }, (_, i) => st.got[i + 1]).join('') : null }; }

/* ───────── 구글 지도에서 복사한 링크 · 글에서 이름과 자리 꺼내기 ───────── */
export function parseMap(s) {
  const url = (/(https?:\/\/[^\s]+)/.exec(s) || [])[1] || '', rest = s.replace(url, '').trim(), o = { url, name: '', la: null, lo: null }; let u = url; try { u = decodeURIComponent(url.replace(/\+/g, ' ')); } catch { }
  const c = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(u) || /[?&](?:q|query|ll|destination|center)=(-?\d+\.\d+), ?(-?\d+\.\d+)/.exec(u) || /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(u) || (!url && /(-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})/.exec(s)); if (c) { o.la = +c[1]; o.lo = +c[2]; }
  const n = /\/place\/([^/@]+)/.exec(u); o.name = (n ? n[1] : (/[?&](?:q|query)=([^&]+)/.exec(u) || [])[1] || '').trim(); if (/^-?\d+\.\d+, ?-?\d/.test(o.name)) o.name = ''; if (!o.name) o.name = rest.split('\n')[0].trim(); return o;
}
export const gmap = { // 구글 지도 공식 링크 (Maps URLs)
  go: (to, from, mode = 'transit') => 'https://www.google.com/maps/dir/?api=1' + (from ? '&origin=' + encodeURIComponent(from) : '') + '&destination=' + encodeURIComponent(to) + '&travelmode=' + mode,
  see: q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q) };
export const spot = p => p.ja && p.adr ? p.ja.replace(/（.*?）|\(.*?\)/g, '').split(/[·・]/)[0].trim() + ' ' + p.adr.replace(/^〒?\s*\d{3}-?\d{4}\s*/, '') : p.la ? p.la + ',' + p.lo : p.ja || p.ko || p.name;
/* 조사 : ‘(으)로’ — 받침이 없거나 ㄹ 이면 ‘로’ */
export const ro = w => { const c = String(w || '').charCodeAt(String(w || '').length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 && c % 28 !== 8 ? '으로' : '로'; };
