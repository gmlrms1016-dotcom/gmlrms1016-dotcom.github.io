'use strict';
(() => {
const VER = '3.3.0', SITE = 'https://gmlrms1016-dotcom.github.io';
{ const m = /[?&]p=(\w+)/.exec(location.search); if (m) try { history.replaceState(null, '', location.pathname + '#' + m[1]); } catch { } }   // 카카오톡 안에서 크롬으로 넘어올 때: 보던 가게 그대로
const CAT = {
  c: { n: '카페', i: 'cafe', col: '#8A5A33' }, f: { n: '식당', i: 'dish', col: '#D4502E' }, b: { n: '빵집', i: 'bread', col: '#B96F0C' }, p: { n: '술집', i: 'beer', col: '#6857AE' },
  h: { n: '숙소', i: 'hotel', col: '#2C6BAE' }, o: { n: '나들이', i: 'tree', col: '#2E7B4E' }, v: { n: '동물병원', i: 'vet', col: '#C4324C' },
  r: { n: '동물약국', i: 'pill', col: '#0E7C86' }, s: { n: '용품샵', i: 'petshop', col: '#A83F86' }, g: { n: '미용', i: 'scissors', col: '#7A5AC8' }, d: { n: '호텔 · 유치원', i: 'kennel', col: '#5B7A1E' }, z: { n: '장례', i: 'heart', col: '#5F6672' }
};
const EAT = 'cfbp', FAR = 'vrsgdz';                    // 먹는 곳 · 고를 때만 따로 받는 종류 (cat/<글자>.json)
/* 종류 고르는 판 — 'o:말' = 나들이 가운데 그 종류만 */
const CATS = [
  ['먹기', [['food', 'food', '먹는 곳 전체'], ['c', 'cafe', '카페'], ['f', 'dish', '식당'], ['b', 'bread', '빵집'], ['p', 'beer', '술집'], ['dog', 'dog', '애견카페']]],
  ['놀기 · 자기', [['o', 'tree', '나들이 전체'], ['h', 'hotel', '숙소'], ['o:놀이터', 'paw', '놀이터'], ['o:공원|산책', 'sign', '공원 · 산책'], ['o:바다|항구', 'sea', '바다'], ['o:^산$|계곡|폭포|휴양림|출렁', 'mountain', '산 · 계곡'], ['o:호수|습지', 'lake', '호수 · 강'], ['o:박물관|미술관|전시|복합', 'museum', '박물관 · 미술관'], ['o:역사|사찰|성지|마을', 'hanok', '한옥 · 마을'], ['o:쇼핑|기념품|서점', 'bag', '쇼핑몰 · 시장'], ['o:테마|체험|레포츠|명소|캠핑', 'ferris', '체험 · 명소']]],
  ['강아지 돌보기', [['v', 'vet', '동물병원'], ['r', 'pill', '동물약국'], ['s', 'petshop', '용품샵'], ['g', 'scissors', '미용'], ['d', 'kennel', '호텔 · 유치원'], ['z', 'heart', '장례']]]
];
const CHIPS = ['food', 'c', 'f', 'b', 'dog', 'h', 'o', 's', 'v', 'g', 'd', 'r', 'p', 'z'], CAT1 = Object.fromEntries(CATS.flatMap(g => g[1]).concat([['fav', 'star', '저장']]).map(c => [c[0], c]));
const VISIT = { ok: ['thumb', '그냥 들어감', '내가 확인 · 들어감'], cart: ['stroller', '개모차로 들어감', '내가 확인 · 개모차'], no: ['no', '안 된다고 함', '내가 확인 · 안 됨'] };
const $ = s => document.querySelector(s);
const ic = (n, c) => `<svg class="ic${c ? ' ' + c : ''}" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;   // 전용 아이콘 (icons.js)
/* 가게마다 다르게 — 종류 아이콘 + 내가 넣은 사진 */
const KIND = [[/애견|댕댕|멍|도그|dog|펫|pet|개카페|강아지|퍼피|puppy/i, 'dog', 'food'], ['피자', 'pizza'], ['치킨', 'leg'], ['돼지고기', 'meat'], ['소고기', 'meat'], ['정육', 'meat'], ['족발', 'meat'], ['곱창', 'stew'], ['초밥', 'sushi'], ['횟집', 'fish'], ['해산물', 'shrimp'], ['냉면', 'noodle'], ['국수', 'noodle'], ['베트남', 'noodle'], ['마라탕', 'chili'], ['중국', 'dumpling'], ['중식', 'dumpling'], ['파스타', 'pasta'], ['양식', 'pasta'], ['버거', 'burger'], ['분식', 'skewer'], ['돈가스', 'rice'], ['일식', 'onigiri'], ['국·탕', 'stew'], ['닭', 'leg'], ['한식', 'rice'], ['토스트', 'toast'], ['간이', 'toast'], ['세계', 'globe'], ['동남아', 'noodle'], ['아이스크림', 'ice'], ['맥주', 'beer'], ['주점', 'sake'], ['술집', 'sake'],
  ['놀이터', 'paw'], ['글램핑', 'tent'], ['펜션', 'house'], ['바다', 'sea'], ['항구', 'anchor'], ['계곡', 'drop'], ['폭포', 'drop'], ['호수', 'lake'], ['습지', 'reed'], ['산책길', 'sign'], ['휴양림', 'pine'], ['산', 'mountain'], ['출렁다리', 'bridge'], ['사찰', 'pagoda'], ['성지', 'church'], ['역사', 'hanok'], ['마을', 'village'], ['테마파크', 'ferris'], ['전시', 'frame'], ['복합', 'shop'], ['레포츠', 'boat'], ['체험', 'basket'], ['명소', 'camera'], ['박물관', 'museum'], ['미술관', 'frame'], ['쇼핑', 'bag'], ['캠핑', 'tent'], ['공원', 'tree'], ['기념품', 'bag'], ['서점', 'shop']];
const NODOG = /핫\s*도그|슬로우\s*도그|도그도그|hot\s*dog|slaw\s*dog|칩멍크|모멍트|어멍/gi;   // 강아지 이름이 아닌 말
const emo = p => { if (p.e) return p.e; const h = KIND.find(([k, , f]) => typeof k === 'string' ? p.k.includes(k) : f && EAT.includes(p.c) && k.test(p.n.replace(NODOG, ' '))); return p.e = h ? h[1] : CAT[p.c].i; };
const shot = new Map();                               // 내가 넣은 사진 (이 폰에만 · IndexedDB)
const DB = () => new Promise((ok, no) => { const r = indexedDB.open('petmap', 1); r.onupgradeneeded = () => r.result.createObjectStore('photo'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function photos() { try { const d = await DB(), t = d.transaction('photo').objectStore('photo'), k = t.getAllKeys(), v = t.getAll(); await new Promise((ok, no) => { t.transaction.oncomplete = ok; t.transaction.onerror = no; }); k.result.forEach((id, i) => shot.set(id, URL.createObjectURL(v.result[i]))); if (shot.size) { face(); last = ''; if (!cur) draw(true); } } catch { } }
async function savePic(id, file, max) {
  const u = URL.createObjectURL(file), im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }), k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
  const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85)), d = await DB(), t = d.transaction('photo', 'readwrite'); t.objectStore('photo').put(b, id); await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = no; }); shot.set(id, URL.createObjectURL(b));
}
async function putPhoto(id, file) { try { await savePic(id, file, 1000); last = ''; if (cur && cur.id === id) detail(cur); toast('사진을 넣었어요. 이 폰에만 저장돼요'); } catch { toast('이 사진은 넣지 못했어요'); } }
async function delPhoto(id) { try { const d = await DB(), t = d.transaction('photo', 'readwrite'); t.objectStore('photo').delete(id); await new Promise(ok => { t.oncomplete = ok; }); } catch { } shot.delete(id); last = ''; if (cur && cur.id === id) detail(cur); }
function logo(p) {
  const pic = shot.get(p.id) || (p.w && p.w.gt);
  return pic ? `<span class="em pic" aria-hidden="true"><img src="${esc(pic)}" alt="" loading="lazy"><i>${ic(emo(p))}</i></span>` : `<span class="em" aria-hidden="true">${ic(emo(p))}</span>`;
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* 저장 — 크롬은 localStorage 를 1분쯤 모았다가 디스크에 써서, 저장하고 곧 나간 앱이 꺼지면 사라짐 (안드로이드에서 확인).
   그래서 IndexedDB 에도 그 자리에서 적고(날씨만 빼고), 켤 때 두 곳 중 더 새 것을 씀 */
let kdb = null, kt = 0, kp = false, stuck = false;          // stuck = 이 브라우저는 저장이 막혀 있음
const kbox = () => kdb ||= new Promise((ok, no) => { const r = indexedDB.open('petmap-keep', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { r.result.onclose = () => { kdb = null; }; ok(r.result); }; r.onerror = () => no(r.error); });
function keep(k, j) {
  const t = kt = Math.max(Date.now(), kt + 1); try { localStorage.setItem('petmap.t.' + k, t); } catch { }
  kbox().then(d => d.transaction('kv', 'readwrite').objectStore('kv').put({ j, t }, k)).catch(() => { kdb = null; });
  if (!kp && navigator.storage && navigator.storage.persist && !/Firefox/.test(navigator.userAgent)) { kp = true; navigator.storage.persist().catch(() => { }); }   // 폰 저장 공간이 모자라도 지우지 말아 달라고 (파이어폭스는 창이 떠서 빼 둠)
}
async function unkeep() { // 바뀐 것이 있으면 true
  const o = (await kbox()).transaction('kv').objectStore('kv'), [K, V] = await Promise.all([o.getAllKeys(), o.getAll()].map(r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }))); let ch = false;
  for (const k of new Set([...K, ...Object.keys(localStorage).filter(x => /^petmap\.(?!t\.|wx$)/.test(x)).map(x => x.slice(7))])) {
    const a = V[K.indexOf(k)], j = localStorage.getItem('petmap.' + k), t = +localStorage.getItem('petmap.t.' + k) || 0; kt = Math.max(kt, t, a ? a.t : 0);
    if (a && a.t > t) { localStorage.setItem('petmap.t.' + k, a.t); if (a.j !== j) { localStorage.setItem('petmap.' + k, a.j); ch = true; } } else if (j !== null && (!a || a.j !== j)) keep(k, j);
  } return ch;
}
const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('petmap.' + k)) ?? d; } catch { return d; } },
  set(k, v) { const j = JSON.stringify(v); try { localStorage.setItem('petmap.' + k, j); } catch { stuck = true; toast('저장 공간이 막혀 있어서 저장하지 못했어요'); return false; } if (k !== 'wx') keep(k, j); return true; },
  list(k) { const v = LS.get(k, []); return Array.isArray(v) ? v : []; }, map(k) { const v = LS.get(k, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
};
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), AND = /Android/.test(UA);
const APP = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const PLAY = AND && (() => { try { if (document.referrer.startsWith('android-app://')) sessionStorage.setItem('petmap.play', 1); return !!sessionStorage.getItem('petmap.play'); } catch { return false; } })();   // 플레이 스토어 앱으로 열었는지
// 홈 화면에 추가: 크롬이 “설치할 수 있음” 을 알려 주면 방법을 읽을 것 없이 단추 한 번으로 (그 전이나 다른 브라우저는 방법 창)
// 카카오톡 안에서 열린 화면은 홈 화면에 추가가 안 되고 저장한 것도 따로 남음 → 브라우저로 옮겨 가게 (안 넘어가면 손으로 하는 방법)
let inst = null; const KT = /KAKAOTALK/i.test(UA), tipB = () => KT ? '열기' : inst ? '추가' : '방법', addBtn = () => { const b = document.querySelector('.tip [data-act=how]'); if (b) b.textContent = tipB(); };
const outUrl = () => { const u = location.origin + location.pathname, h = location.hash; return IOS ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u + h) : `intent://${u.replace(/^https?:\/\//, '')}${/^#\w+$/.test(h) ? '?p=' + h.slice(1) : ''}#Intent;scheme=${location.protocol.slice(0, -1)};package=com.android.chrome;end`; };
const goOut = () => { location.href = outUrl(); setTimeout(() => { if (!document.hidden) dlg(HOW()); }, 1500); };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); inst = e; addBtn(); });
addEventListener('appinstalled', () => { inst = null; LS.set('tip', 1); document.querySelector('.tip')?.remove(); toast('홈 화면에 애견동반을 추가했어요'); });
const addHome = async () => { if (KT) return goOut(); const e = inst; if (!e) return dlg(HOW()); inst = null; addBtn(); try { await e.prompt(); } catch { dlg(HOW()); } };
const WIDE = matchMedia('(min-width:860px)');

let wide = false, P = [], ID = new Map(), DAY = '', map = null, me = null, cat = 'food', VDAY = '', q = '', cur = null, only = null, more = 40, pin = null, meDot = null, fixed = false;
const okId = k => typeof k === 'string' && /^[a-zA-Z]\w{3,24}$/.test(k), okSeen = v => !!v && Object.hasOwn(VISIT, v.r) && /^\d{4}-\d\d-\d\d$/.test(v.t);
let fav = {}, seen = {}, my = null, wk = null, crs = null, wx = LS.get('wx', null); const FLT = new Set();   // 우리 강아지 · 오늘의 코스 · 날씨 · 산책 중 · 켜 둔 조건 (지금 열린 곳 조건은 켤 때마다 끔)
if (!wx || !Array.isArray(wx.h)) wx = null;
function mine() { // 저장해 둔 내 것 읽기 (켤 때 · IndexedDB 에서 되살렸을 때)
  cat = LS.get('cat', 'food'); if (!Object.hasOwn(CAT1, cat)) cat = 'food'; FLT.clear(); for (const k of LS.list('flt')) if (['dog', 'in', 'cart', 'park', 'free', 'reg'].includes(k)) FLT.add(k); own();
}
function own() { // 저장한 곳 · 가 봤어요 · 강아지 · 산책
  fav = Object.fromEntries(Object.entries(LS.map('fav')).filter(([k, v]) => okId(k) && v)); seen = Object.fromEntries(Object.entries(LS.map('seen')).filter(([k, v]) => okId(k) && okSeen(v))); my = dogOk(LS.get('dog', null));
  wk = LS.get('walk', null); if (!wk || !Array.isArray(wk.p) || !(wk.t > 0) || !(wk.m >= 0)) wk = null; else wk.l = wk.l > 0 ? wk.l : wk.t;
}

/* ───────── 작은 도구 ───────── */
const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/[\s()\[\]·.,'"&\-_/]/g, '');
const dist = (a, b) => { const r = Math.PI / 180, x = (b.x - a.x) * r * Math.cos((a.y + b.y) / 2 * r), y = (b.y - a.y) * r; return Math.hypot(x, y) * 6371000; };
const km = m => m < 995 ? Math.max(10, Math.round(m / 10) * 10) + 'm' : (m < 9950 ? (m / 1000).toFixed(1) : Math.round(m / 1000)) + 'km';
const area = p => p.a.split(' ').slice(0, 3).filter((t, i) => !i || /[시군구]$/.test(t)).join(' ') + (p.d ? ' ' + p.d : '');
const day = d => { const t = String(d).replace(/\D/g, ''); return t.slice(0, 4) + '.' + t.slice(4, 6) + '.' + t.slice(6, 8); };
let tt; function toast(s) { const t = $('#toast'), d = $('#dlg'), b = d.open ? d : document.body; if (t.parentNode !== b) b.append(t); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), Math.max(2600, s.length * 100)); }

/* ───────── 거르기 ───────── */
let sub = null;                                         // 'o:바다' 같은 세부 종류의 정규식
function inCat(p) { return cat === 'food' ? EAT.includes(p.c) : cat === 'fav' ? !!fav[p.id] : cat === 'dog' ? EAT.includes(p.c) && emo(p) === 'dog' : cat[1] === ':' ? p.c === 'o' && (sub && sub.k === cat ? sub : (sub = { k: cat, r: new RegExp(cat.slice(2)) })).r.test(p.k) : p.c === cat; }
/* 이런 말로 찾으면 따로 받는 종류까지 */
const ASK = [['v', /병원|의료|메디|수의/], ['r', /약국/], ['s', /용품|사료|간식|펫샵|펫마트|몰리스/], ['g', /미용|그루밍|살롱|목욕/], ['d', /호텔|유치원|위탁|데이케어/], ['z', /장례|화장/]];
const asked = q => ASK.filter(a => a[1].test(q)).map(a => a[0]);
function words() { return q.split(/\s+/).map(norm).filter(Boolean); }
function hits() {
  const w = words(), F = fl();
  if (only) return only;
  if (!w.length) return P.filter(F ? p => inCat(p) && F(p) : inCat);
  const ok = asked(q).concat(cat), all = (LATE.some(p => !p.y) ? P.concat(LATE.filter(p => !p.y)) : P).filter(p => (!FAR.includes(p.c) || ok.includes(p.c) || deepQ === q) && w.every(t => p.z.includes(t)) && (!F || F(p))), a = all.filter(p => cat === 'fav' ? fav[p.id] : cat === 'food' || inCat(p));
  wide = !a.length && all.length > 0; return wide ? all : a; // 고른 종류에 없으면 전체에서
}
function seenBox() { // 검색창 아래 ~ 판 위 = 실제로 보이는 지도
  if (nav) { const m = $('#map').offsetWidth / 2, R = Math.min(m, 210), J = map.getProjection(), P1 = kakao.maps.Point, p = J.coordsFromContainerPoint(new P1(m - R, m + R)), q1 = J.coordsFromContainerPoint(new P1(m + R, m - R)); return { s: p.getLat(), n: q1.getLat(), w: p.getLng(), e: q1.getLng() }; }   // 나침반 모드: 나를 가운데로 한 네모
  const w = $('#map').offsetWidth, h = $('#map').offsetHeight, t = WIDE.matches ? 0 : 60, b = WIDE.matches ? h : Math.min(h, innerHeight - (sheet.offsetHeight - (snap === 'full' ? snaps().half : snaps()[snap]))), P2 = kakao.maps.Point, j = map.getProjection();
  const a = j.coordsFromContainerPoint(new P2(0, b)), c = j.coordsFromContainerPoint(new P2(w, t)); return { s: a.getLat(), n: c.getLat(), w: a.getLng(), e: c.getLng() };
}
function center() { if (map) { const b = seenBox(); return { y: (b.s + b.n) / 2, x: (b.w + b.e) / 2 }; } return me || { y: 37.5665, x: 126.978 }; }
let mineD = false;                                      // 거리를 내 위치에서 쟀는지
function shown() {
  let a = hits();
  if (map && !q && !only && cat !== 'fav') { const b = seenBox(); a = a.filter(p => p.y > b.s && p.y < b.n && p.x > b.w && p.x < b.e); }
  mineD = !!me && (cat === 'fav' && !q || dist(me, center()) < 60000); const o = mineD ? me : center();
  const k = a.length > 40 ? '' : words()[0], rank = p => { if (!k) return 0; const n = norm(p.n); return n === k ? 0 : n.startsWith(k) ? 1 : n.includes(k) ? 2 : 3; };
  return a.map(p => [dist(o, p), p, rank(p)]).sort((m, n) => m[2] - n[2] || m[0] - n[0]);
}

/* ───────── 목록 ───────── */
function tagHtml(p, list) {
  const t = [], v = seen[p.id], add = (c, x) => t.push(`<em class="tag ${c}">${x}</em>`);
  if (v) add(v.r === 'no' ? 'no' : 'ok', `${ic(VISIT[v.r][0])}${VISIT[v.r][2]} ${esc(v.t.slice(5).replace('-', '/'))}`);
  if (p.nw && Date.now() - Date.parse(p.nw) < 30 * 864e5) add('new', ic('new') + '새로 등록');
  if (p.s & 1 && !list) add('ok', ic('check') + '식약처 등록');
  if (p.s & 16 && !list) add('', '착한가격업소');
  if (p.c === 'v' && /24\s*시/.test(p.n)) add('cart', ic('moon') + '24시');
  if (p.w) {
    if (p.w.st) add('cart', ic('stroller') + (p.w.st > 1 ? '안고 들어가기' : '개모차 · 이동장'));
    if (p.w.sz) add('', esc(p.w.sz));
    if (p.w.z1) add('', '일부 구역');
  }
  { const f = list && fits(p), o = !list || CARE[p.c] || FLT.has('open') ? openAt(p) : null; if (f && f[0] === 'no') add('no', ic('no') + '크기가 안 맞아요'); if (o) add(o.ask ? 'cart' : o.on ? 'ok' : '', ic('clock') + (o.on ? when(o) : '닫힌 시간')); }
  { const s = pkTag(pk(p)); if (s) add('pk', ic('park') + esc(s)); }
  return t.length ? `<span class="tags">${t.join('')}</span>` : '';
}
const nearby = p => region(p, 2)[1] + (p.d ? ' ' + region(p, 1)[1] : '');   // 목록에서 거리가 나올 때는 짧게 — 성동구 성수동 (좁은 폰에서 동 이름이 안 잘리게)
function row(d, p) {
  return `<div class="it"><button type="button" class="go" data-go="${p.id}">${logo(p)}<span class="tx"><b>${esc(p.n)}</b><span>${mineD && p.y ? `<strong>${p.q ? '약 ' : ''}${km(d)}</strong> · ` : ''}${esc(p.k)} · ${esc(mineD ? nearby(p) : area(p))}</span>${tagHtml(p, true)}</span></button><button type="button" class="star" data-fav="${p.id}" aria-pressed="${!!fav[p.id]}" aria-label="${esc(p.n)} 저장">${ic(fav[p.id] ? 'starf' : 'star')}</button></div>`;
}
let last = '';
function draw(keep) {
  sync(); $('#about').hidden = !!(cur || q || only || crs || cat === 'fav' || document.activeElement === $('#q'));   // 지역 목록 칸은 그냥 둘러볼 때만
  const R = !q && !cur && !only && document.activeElement === $('#q') ? RECENT() : ''; quick(R); if (R) { $('#title').textContent = '최근에 찾은 곳'; if (R !== last) { $('#list').innerHTML = last = R; $('#body').scrollTop = 0; } return; }
  if (crs && !cur) return drawCrs();
  const a = shown(), L = $('#list'); let h = '';
  const name = only ? '이 자리에 있는 곳' : q ? `‘${q}’` : cat === 'fav' ? '저장한 곳' : map ? '이 화면에' : '전국';
  const t = `${esc(name)} <small>${a.length.toLocaleString()}곳${q && wide ? ' · 전체에서 찾음' : a.length > 1 && mineD ? ' · 가까운 순' : ''}${fn() && !only ? ` · 조건 ${fn()}개` : ''}</small>`;
  if (!cur) $('#title').innerHTML = t;
  if (!APP && (IOS || AND) && !LS.get('tip', 0) && !q && !only) h += '<div class="tip">${TIP}<span>${T}</span><button type="button" data-act="how">${B}</button><button type="button" data-act="tipx" aria-label="안내 닫기">${X}</button></div>'.replace('${TIP}', ic('addhome')).replace('${B}', tipB()).replace('${T}', KT ? '카카오톡 안에서 열렸어요. 브라우저로 열면 앱처럼 쓸 수 있어요' : IOS ? '홈 화면에 추가해 두면 저장한 곳이 안 지워져요' : '홈 화면에 추가하면 앱처럼 열려요').replace('${X}', ic('close'));
  if (cat === 'v' && FLT.has('open') && !only) h += `<p class="sm" style="margin:0 4px 9px">병원 시간은 2022년 11월에 조사한 거라 바뀌었을 수 있어요. <b>가기 전에 꼭 전화</b>해 주세요.</p>`;
  if (FLT.has('open') && !FAR.includes(cat) && !only) { FLT.delete('open'); const n = shown().filter(x => !openAt(x[1])).length; FLT.add('open'); if (n) h += `<p class="sm" style="margin:0 4px 9px">영업시간을 모르는 ${n.toLocaleString()}곳은 빠져 있어요.</p>`; }
  if (!me && map && !q && !only && cat !== 'fav' && !LS.get('nogeo', 0)) h += '<button type="button" class="big near" data-act="locate">' + ic('locate') + '내 주변에서 찾기</button>';
  if (q && map) h += `<button type="button" class="move" data-act="place">${ic('pin')}<span>지도를 ‘${esc(q)}’ 근처로 옮기기</span></button>`;
  if (only) h += '<button type="button" class="move" data-act="all">' + ic('back') + '전체 목록으로</button>';
  if (!a.length) {
    h += fn() && !only ? `<div class="msg"><b>조건에 맞는 곳이 없어요</b>${q || !map ? '' : '지도를 넓히거나 '}조건을 꺼 보세요.${q || !map ? '' : '<button type="button" class="big" data-act="near">가장 가까운 곳 보기</button>'}<button type="button" class="big w" data-do="fltoff">조건 모두 끄기</button></div>`
      : cat === 'fav' && !q ? '<div class="msg"><b>아직 저장한 곳이 없어요</b>마음에 드는 곳의 별을 누르면 여기에 모여요.</div>'
      : q && deepQ !== q ? '<div class="msg"><b>이 이름의 가게는 없어요</b>병원 · 약국 · 용품샵까지 다 찾아볼까요?<button type="button" class="big" data-act="deep">모든 종류에서 찾기</button></div>'
      : q ? '<div class="msg"><b>이 이름으로는 못 찾았어요</b>역이나 동네 이름이면 위의 ‘근처로 옮기기’를 눌러 보세요.</div>'
      : '<div class="msg"><b>이 화면에는 없어요</b>지도를 조금 넓혀 보세요.<button type="button" class="big" data-act="near">가장 가까운 곳 보기</button></div>';
  } else {
    h += a.slice(0, more).map((x, i) => row(...x) + (i === 5 || i > 5 && (i - 5) % 20 === 0 ? ad('list', 320, 100) : '')).join('');
    if (a.length > more) h += `<button type="button" class="big w" data-act="more">더 보기 (${(a.length - more).toLocaleString()}곳 남음)</button>`;
  }
  if (h !== last) { const y = $('#body').scrollTop; L.innerHTML = last = h; if (!cur) $('#body').scrollTop = keep ? y : 0; ads(); }
}

/* ───────── 상세 ───────── */
function url(p) { return SITE + '/petmap/#' + p.id; }
const full = p => p.a.replace(/^서울 /, '서울특별시 ').replace(/^경기 /, '경기도 ').replace(/^전남광주 /, '전남광주통합특별시 ');
function find(p) { return p.n.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim() + ' ' + (p.d || p.a.split(' ')[1]); }
const rest = w => (w.m || '').split(/\s*,\s*/).filter(t => t && !(w.st === 1 && /유모차|이동장|켄넬|이동가방|케이지/.test(t))).join(', ');
const newH = p => String(p.od || '').endsWith('v');   // 대한민국 구석구석 시간 (쉬는 시간까지 있어서 먼저 씀)
function hours(p) { // 공공데이터에 시간이 있으면 보여 주고, 지금 시간은 네이버 가게 화면으로
  const v = newH(p), o = !v && p.w && p.w.o || p.o, d = String(!v && p.w && p.w.o ? p.w.src === 'k' ? p.w.day : '' : p.od || '');
  const n = openAt(p); return `${n ? `<b class="${n.on && !n.ask ? 'on' : 'off'}">${n.on && !n.all ? '열려 있을 시간 · ' : ''}${when(n)}</b><br>` : ''}${o ? esc(o.replace(/(\S+) (\d\d:\d\d~\d\d:\d\d), \1 (?=\d\d:)/g, '$1 $2, ')).replace(/(\d\d|\)), (?=[가-힣])/g, '$1<br>') + (d ? ` <span class="sm">${d.slice(0, 4)}년 ${+d.slice(4, 6)}월 ${{ v: '한국관광공사', s: '서울관광재단', d: '대구푸드' }[d[6]] || '조사'}</span>` : '') + '<br>' : ''}<a class="lk" style="margin:0;padding:0" href="${esc(links(p, 'search').web)}" target="_blank" rel="noopener">${o ? '지금 시간 확인하기' : '네이버에서 시간 보기'}</a>`;
}
const CARE = { v: p => (/24\s*시/.test(p.n) ? '이름에 24시가 들어간 병원이에요. 밤에는 응급만 보는 곳도 있으니 ' : '진료 시간은 병원마다 달라요. ') + '<b>가기 전에 전화로 확인</b>해 주세요.', r: () => '강아지 약을 파는 약국으로 조사된 곳이에요. 찾는 약이 있는지 <b>전화로 먼저 확인</b>해 주세요.', s: () => '강아지 · 고양이 용품을 파는 가게예요. 강아지랑 같이 들어갈 수 있는지는 가게마다 달라요.', g: () => '예약제인 곳이 많아요. <b>전화로 예약</b>하고 가 주세요.', d: () => '맡기기 전에 <b>예방접종 · 중성화 조건</b>을 전화로 확인해 주세요.', z: () => '24시간 상담하는 곳이 많아요. 먼저 전화해 보세요.' };
function detail(p) {
  const w = p.w, v = seen[p.id], K = KK.get(p.id), tel = p.t || (K && K.t) || '', T = tel ? `<a href="tel:${esc(tel)}">${esc(tel)}</a>${p.t ? '' : ' <span class="sm">카카오맵</span>'}` : '';
  const dl = [['주소', `${esc(p.a)}${p.l ? ' <span class="sm">' + esc(p.l) + '</span>' : ''}<button type="button" class="lk" data-act="copy">복사</button>`], ['전화', T], ['업종', K && K.k && esc(K.k)], ['대표 메뉴', p.gm && `${esc(p.gm)} <span class="sm">착한가격업소 ${p.gd.replace('-', '.')} 등록</span>`], ['영업시간', hours(p)], ['쉬는 날', esc(newH(p) && p.f || w && w.d || p.f)], ['홈페이지', w && w.h && `<a href="${esc(w.h)}" target="_blank" rel="noopener">열기</a>`]].filter(x => x[1]);
  let cond;
  if (w) {
    cond = [w.z && `<p><b>${esc(w.z)}</b></p>`, w.p && `<p>${ic('dog')} ${esc(w.p)}</p>`, w.st && `<p>${ic('stroller')} <b>${w.st > 1 ? '안고 있으면' : '개모차나 이동장에 태우면'} 들어갈 수 있어요</b></p>`, rest(w) && `<p>${ic('collar')} ${esc(rest(w))}</p>`, w.e && w.e.length && `<ul>${w.e.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, w.f && `<p>시설: ${esc(w.f)}</p>`, w.b && `<p>비치 용품: ${esc(w.b)}</p>`, w.r && `<p>빌려주는 것: ${esc(w.r)}</p>`].filter(Boolean).join('');
  } else if (CARE[p.c]) cond = `<p>${CARE[p.c](p)}</p>`;
  else if (p.s & 16) cond = `<p>행정안전부 착한가격업소 목록에 <b>‘반려동물 동반’ 으로 적힌 가게</b>예요 (${p.gd.replace('-', '.')} 등록).</p><p>크기 제한이나 앉는 자리 조건은 안 적혀 있어요. 가기 전에 <b>꼭 물어보고</b> 가 주세요.</p>`;
  else cond = '<p>사장님이 구청 · 시청에 <b>반려동물 동반 음식점으로 등록한 곳</b>이에요.</p><p>크기 제한이나 개모차 · 이동장 조건은 가게마다 달라서, 처음 가기 전에 한 번 확인하는 게 좋아요.</p>';
  $('#detail').innerHTML = `<div class="d"><h2>${esc(p.n)}</h2><p class="s">${ic(emo(p))} ${esc(p.k)} · ${me && (p.y || p.at) ? (p.q ? '약 ' : '') + km(dist(me, at0(p))) + ' · ' : ''}${esc(area(p))}</p>${tagHtml(p)}${fitHtml(p)}
  <section class="box"><h3>길찾기</h3>${p.q ? '' : `<div class="row4">${MODES.map(m => `<button type="button" class="rt" data-rt="${m[0]}">${ic(m[1])}${m[2]}</button>`).join('')}</div><p class="sm" style="margin:12px 0 7px">네이버 지도 앱으로 안내받기</p>`}${p.q ? '<button type="button" class="nv" style="width:100%" data-nv="addr">네이버에서 주소로 찾기</button><p class="sm" style="margin-top:8px">정확한 좌표가 없는 곳이라 주소로 찾아 드려요.</p>' : `<div class="row">${[['car', '자동차'], ['walk', '걷기'], ['public', '대중교통']].map(([k, n]) => `<button type="button" class="nv" data-nv="${k}">${ic(k === 'public' ? 'bus' : k)}${n}</button>`).join('')}</div>`}${tel ? `<a class="big" href="tel:${esc(tel)}">${ic('phone')} 전화로 확인하기</a>` : ''}</section>
  ${parkHtml(p)}
  <section class="box"><h3>후기 · 별점 · 사진${EAT.includes(p.c) ? ' · 메뉴' : ''}</h3><a class="big" style="margin-top:0" href="${esc(links(p, 'search').web)}" target="_blank" rel="noopener">${ic('camera')} 네이버에서 사진${EAT.includes(p.c) ? ' · 메뉴' : ''} · 후기 보기</a><a class="big w" href="${esc(kurl(p))}" target="_blank" rel="noopener">${ic('star')} 카카오맵에서 ${K && K.no ? '찾아보기' : '후기 · 별점 보기'}</a>${K && K.no ? '<p class="sm" style="margin-top:10px">카카오맵에서 같은 이름을 못 찾았어요. 이름이 바뀌었거나 문을 닫았을 수 있으니 가기 전에 꼭 확인해 주세요.</p>' : ''}</section>
  ${w && w.g ? `<figure class="ph"><img src="${esc(w.g)}" alt="${esc(p.n)} 사진" loading="lazy"><figcaption>사진 한국관광공사</figcaption></figure>` : ''}
  <section class="box"><h3>${CARE[p.c] ? '가기 전에' : '강아지 동반 조건'}</h3>${cond}${w && w.src === 'k' ? `<p class="sm" style="margin-top:8px">${w.day.slice(0, 4)}년 ${+w.day.slice(4, 6)}월에 조사한 자료예요. 예약할 때 강아지랑 간다고 꼭 말해 주세요.</p>` : ''}</section>
  ${shot.get(p.id) ? `<figure class="ph"><img src="${esc(shot.get(p.id))}" alt="내가 넣은 ${esc(p.n)} 사진"><figcaption>내가 넣은 사진 · 이 폰에만 있어요 <button type="button" class="lk" data-act="delpic">지우기</button></figcaption></figure>` : ''}
  ${CARE[p.c] ? '' : `<section class="box"><h3>직접 가 봤어요?</h3><div class="row">${Object.entries(VISIT).map(([k, x]) => `<button type="button" class="vi" data-vi="${k}" aria-pressed="${!!v && v.r === k}">${ic(x[0])}${x[1]}${SHP ? '<i></i>' : ''}</button>`).join('')}</div>${SHP ? '<p class="sm shl" id="shl"></p>' : ''}${v ? `<input id="memo" maxlength="80" placeholder="메모 (예: 테라스만 됨)" aria-label="메모" value="${esc(v.m || '')}">` : ''}<p class="sm" style="margin-top:8px">${v ? esc(v.t.replace(/-/g, '.')) + '에 표시했어요. ' : ''}<span id="shn">${shNote(p.id)}</span></p><label class="big w" style="margin-top:10px;cursor:pointer">${ic('camera')} ${shot.get(p.id) ? '사진 바꾸기' : '내가 찍은 사진 넣기'}<input type="file" id="pic" accept="image/*" hidden></label></section>`}
  <section class="box"><dl>${dl.map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl></section>
  ${ad('detail', 300, 250)}
  ${w && w.u ? `<section class="box"><h3>어떤 곳이에요?</h3><p>${esc(w.u)}</p></section>` : ''}
  <div class="bar" style="margin-top:12px"><button type="button" class="big w" style="margin:0" data-fav="${p.id}" aria-pressed="${!!fav[p.id]}">${ic(fav[p.id] ? 'starf' : 'star')} ${fav[p.id] ? '저장됨' : '저장'}</button><button type="button" class="big w" style="margin:0" data-act="share">${ic('share')} 친구에게 보내기</button></div>
  <p class="sm" style="margin:14px 4px 0">자료: ${[p.s & 1 && `식품의약품안전처 등록 명단 (${day(DAY)})`, p.s & 16 && `행정안전부 착한가격업소 (${p.gd.replace('-', '.')} 등록)`, p.s & 4 && w && `한국문화정보원 반려동물 동반 문화시설 (${w.day.slice(0, 4)}.${w.day.slice(4, 6)})`, p.s & 8 && p.o && !newH(p) && '한국문화정보원 반려동물 문화시설 (영업시간 2022.11)', newH(p) && '한국관광공사 대한민국 구석구석 (영업시간)', p.s & 12 && p.c !== 'o' && `소상공인시장진흥공단 상가정보${VDAY ? ` (${VDAY.slice(0, 4)}.${VDAY.slice(4)})` : ''}`, w && !(p.s & 4) && `한국관광공사 (${day(w.day)} 수정)`, K && (K.t || K.k) && '카카오맵 (지금 받은 정보)'].filter(Boolean).join(' · ')}</p></div>`;
  if ($('#shl')) { shLoad(p.id); shDraw(); }
  ads();
}
/* ───────── 주차 — 가게 건물의 주차부터 (park.json · cat 의 10번째 칸: "되는지|칸|무료|요금|자리|출처|때") · 안 되거나 모르는 곳만 근처 주차장 (lot/<타일>.json + 카카오맵) ───────── */
const PKS = { k: '한국관광공사', v: '한국관광공사 대한민국 구석구석', h: '행정안전부 착한가격업소', c: '한국문화정보원' }, LOT = new Map(); let pkd = null, pkOn = false, near0 = [];
const pk = p => { if (!p.pv) { const f = (p.pk || '').split('|'), n = (f[1] || '').split('m'); p.pv = { ok: f[0] || '', n: n[0] ? +n[0] : -1, m: +n[1] || 0, free: f[2] || '', fee: f[3] || '', lot: f[4] || '', src: f[5] || '', when: f[6] || '' }; } return p.pv; };
const pkTag = v => v.ok === 'Y' ? v.free === '무료' ? '주차 무료' : /무료|지원/.test(v.free) ? v.free.length < 11 ? '주차 ' + v.free : '주차 무료 있음' : v.fee && !/무료/.test(v.fee) ? '유료 주차' : '주차돼요' : !v.ok && v.n > 9 ? `건물 주차 ${v.n.toLocaleString()}칸` : '';
function pk2() { return pkd || (pkd = fetch('park.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { for (const id in j) { const p = ID.get(id); if (p) { p.pk = j[id]; p.pv = null; } } pkOn = true; last = ''; if (FLT.has('park') || FLT.has('free')) pins(); if (!cur && !rt) draw(true); }).catch(() => { pkd = null; })); }
const OPENLOT = /공영|노상|노외|유료|환승|민영|주차타워|파킹|파크인|나이스파크|(KM|케이엠|GS) *파크|카카오 *T|모두의 *주차|타임즈/i, BLDLOT = /빌딩|타워|플라자|프라자|센터|스퀘어|백화점|마트|쇼핑|시장/;   // 카카오맵 주차장 가운데 누구나 대는 곳 · 건물 주차장 (식당 · 아파트 전용은 뺌)
const tile = p => Math.floor(p.y * 2) + '_' + Math.floor(p.x * 2), at0 = p => p.at ? { y: p.at.getLat(), x: p.at.getLng() } : p;
function lotGo(p) { const k = tile(at0(p)); if (!LOT.has(k)) LOT.set(k, fetch(`lot/${k}.json`).then(r => r.ok ? r.json() : r.status === 404 ? [] : Promise.reject()).then(j => { LOT.set(k, j); }).catch(() => { LOT.delete(k); })); return Promise.resolve(LOT.get(k)); }
function lots(p) { // 가까운 순 4곳 — 공공 자료(요금 있음) + 카카오맵(이름 · 거리) · 무료가 하나도 없으면 1km 안의 제일 가까운 무료도
  const o = at0(p), T = LOT.get(tile(o)), a = Array.isArray(T) && !(p.q && !p.at) ? T.map(r => ({ n: r[0], y: r[1], x: r[2], f: r[3] || 0, t: r[4] || '', two: r[5] || 0, c: r[6] || 0, h: r[7] || '', d: dist(o, { y: r[1], x: r[2] }) })).filter((x, i, A) => x.d < 1000 && A.findIndex(z => z.n === x.n && dist(z, x) < 60) === i) : [];
  for (const g of [1, 2]) { if (g > 1 && a.filter(x => x.d < 700).length > 1) break; for (const k of (KK.get(p.id) || {}).pk || []) if (k.g === g && (g < 2 || a.length < 3) && !a.some(x => dist(x, k) < 45 || dist(x, k) < 160 && alike(x.n, k.n) > .8)) a.push(k); } a.sort((m, n) => m.d - n.d);
  const L = a.filter(x => x.d < 700).slice(0, 4), f = a.find(x => x.f === 1); if (f && !L.some(x => x.f === 1)) { if (L.length > 3) L.pop(); L.push(f); } return L;
}
const foot = d => `걸어서 약 ${Math.max(1, Math.round(d * 1.3 / 67))}분`;
function parkHtml(p) {
  const v = pk(p), tel = p.t || (KK.get(p.id) || {}).t || '', call = t => tel ? `<a class="lk" style="margin:0;padding:0" href="tel:${esc(tel)}">${t}</a>` : t, wh = s => s ? ` ${s.slice(0, 4)}년${s[5] ? ` ${+s.slice(5, 7)}월` : ''}` : '', row = (k, t) => t ? `<div><dt>${k}</dt><dd>${t}</dd></div>` : '';
  const has = v.n > 0 ? `${v.n.toLocaleString()}칸${v.m ? ` (기계식 ${v.m.toLocaleString()}칸)` : ''}` : ''; let h, b, s = '';
  if (v.ok === 'Y') {
    h = ['ok', '주차돼요' + (v.free === '무료' ? ' · 무료' : v.free && v.free.length < 11 ? ' · ' + v.free : v.fee && !v.free && !/무료/.test(v.fee) ? ' · 유료' : '')];
    b = `<dl>${row('무료', v.free !== '무료' && v.free.length > 10 && esc(v.free))}${row(/^\d+(시간|분)( \d+분)? (무료|지원)$/.test(v.free) ? '그다음' : '요금', v.fee === '유료' ? v.free && v.free !== '무료' && '유료' : esc(v.fee))}${row('자리', [esc(v.lot), has && !/\d+\s*여?\s*대/.test(v.lot) && '건물 ' + has].filter(Boolean).join(' · '))}</dl>` + (v.free || v.fee && v.fee !== '유료' ? '' : `<p class="sm">${v.fee ? '얼마인지는' : '무료인지, 몇 시간까지인지는'} 아직 몰라요. ${call('전화로 물어보면')} 정확해요.</p>`);
  } else if (v.ok === 'N') { h = ['no', `${/[oh]/.test(p.c) ? '' : '가게에 '}주차장이 없어요`]; b = v.lot ? `<p>${esc(v.lot)}</p>` : ''; }
  else if (v.n > 0) { h = ['', `건물에 주차 자리 ${has}`]; b = `<p>손님도 댈 수 있는지, 몇 시간 무료인지는 ${call('전화로')} 물어봐 주세요.</p>`; s = '국토교통부 건축물대장 2026년 11월'; }
  else if (!v.n) { h = ['', '건물에 주차 자리가 없어 보여요']; b = '<p>가게 앞마당이나 따로 빌린 주차장이 있을 수 있어요.</p>'; s = '국토교통부 건축물대장 2026년 11월'; }
  else { h = ['', pkOn || FAR.includes(p.c) ? '주차 정보를 아직 못 찾았어요' : '주차 정보를 찾는 중이에요…']; b = pkOn || FAR.includes(p.c) ? `<p>가기 전에 ${call('전화로')} 물어봐 주세요.</p>` : ''; }
  if (v.ok) s = /^http/.test(v.src) ? `<a class="lk" style="margin:0;padding:0" href="${esc(v.src)}" target="_blank" rel="noopener">확인한 글 보기</a>${wh(v.when)}` : esc(PKS[v.src] || v.src.slice(1)) + wh(v.when);
  if (v.ok === 'Y' && has && !/\d+\s*여?\s*대/.test(v.lot)) s += ' · 국토교통부 건축물대장 2026년 11월';
  const L = near0 = v.ok === 'Y' ? [] : lots(p), won = x => x.f === 1 ? '<em class="f">무료</em>' : x.two ? `<em>2시간 ${x.two.toLocaleString()}원</em>` : x.f === 2 ? '<em>일부 무료</em>' : x.u ? '<em class="u">요금 보기</em>' : '<em>유료</em>';
  const li = (x, i) => { const t = `<span><b>${esc(x.n)}</b><small>${[foot(x.d) + ' · ' + km(x.d), x.g === 2 && '건물 손님만 될 수 있어요', x.t !== '무료' && x.t !== '유료' && x.t, x.c > 0 && x.c.toLocaleString() + '칸', x.h].filter(Boolean).map(esc).join(' · ')}</small></span>${won(x)}`; return `<li>${x.u ? `<a href="${esc(x.u)}" target="_blank" rel="noopener">${t}</a>` : `<button type="button" data-lot="${i}">${t}</button>`}</li>`; };
  return `<section class="box" id="park"><h3>${ic('park')} 주차</h3><p class="pkh ${h[0]}">${h[1]}</p>${b}${L.length ? `<h4>근처 주차장</h4><ul class="lots">${L.map(li).join('')}</ul><p class="sm" style="margin-top:8px">${L.every(x => x.u) ? '누르면 카카오맵에서 요금을 볼 수 있어요.' : '누르면 가는 길이 나와요.'} 거리는 직선으로 잰 거라 조금 더 걸을 수 있어요.</p>` : ''}${s || L.length ? `<p class="sm" style="margin-top:8px">자료: ${[s, L.some(x => !x.u) && '전국주차장정보표준데이터 2026년', L.some(x => x.u) && '카카오맵'].filter(Boolean).join(' · ')} · 바뀔 수 있어요</p>` : ''}</section>`;
}
function parkUp(p) { if (cur !== p || rt) return; const e = $('#park'); if (e) e.outerHTML = parkHtml(p); lotPins(near0); }   // 주차 칸만 다시 그림
let lotPin = [];
function lotPins(L) { lotPin.forEach(o => o.setMap(null)); lotPin = []; if (!map) return; const K = kakao.maps; for (const x of L) { const e = document.createElement('div'); e.className = 'mk'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<b class="lp${x.f === 1 ? ' f' : ''}">P</b>`; const o = new K.CustomOverlay({ position: new K.LatLng(x.y, x.x), content: e, xAnchor: 0, yAnchor: 0, zIndex: 5 }); o.setMap(map); lotPin.push(o); } }
/* ───────── 카카오맵 정보 — 가게를 열 때마다 받아서 화면에만 보여 줌 (파일 · 저장소에 남기지 않고, 네이버 링크에도 쓰지 않음) ───────── */
const KK = new Map();
const kname = p => p.n.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
const kurl = p => (KK.get(p.id) || {}).u || (IOS || AND ? 'https://m.map.kakao.com/actions/searchView?q=' : 'https://map.kakao.com/link/search/') + encodeURIComponent(kname(p) + ' ' + (p.d || p.a.split(' ')[1]));
const names = p => { const o = kname(p), i = (p.n.match(/\(([^)]{2,})\)/) || [])[1], k = (p.n.match(/[가-힣0-9][가-힣0-9\s]*/g) || []).sort((a, b) => b.length - a.length)[0]; return [...new Set([o, i, k].map(s => (s || '').trim()).filter(s => s.length > 1))]; };   // 달파도(dalpado) → 바깥 이름 · 괄호 안 이름 · 한글만
const road = s => { const m = String(s || '').replace(/\s+/g, '').match(/([가-힣0-9·]+(?:로|길))(\d+(?:-\d+)?)/); return m ? m[1].replace(/^.*[시군구읍면]/, '') + m[2] : ''; };
function alike(a, b) { // 이름이 얼마나 같은지 0 ~ 1 (두 글자씩 겹치는 비율)
  const f = s => norm(s).replace(/cafe|까페/g, '카페').replace(/coffee/g, '커피').replace(/bakery/g, '베이커리'); a = f(a); b = f(b); if (!a || !b) return 0; if (a === b) return 1; if (a.includes(b) || b.includes(a)) return .9;
  const g = s => new Set([...s].slice(1).map((c, i) => s[i] + c)), x = g(a), y = g(b); let n = 0; x.forEach(t => { if (y.has(t)) n++; }); return n / Math.max(1, Math.min(x.size, y.size));
}
function kakaoInfo(p) {
  if (!map || !kakao.maps.services || KK.has(p.id)) return;
  const k = kakao.maps, S = k.services, ps = new S.Places(), o = { t: '', k: '', u: '', pk: [] }, at = new k.LatLng(p.y, p.x), R = road(p.a);
  const show = () => { if (cur !== p || rt) return; const y = $('#body').scrollTop; detail(p); $('#body').scrollTop = y; };
  const park = async where => { await pk2(); if (pk(p).ok === 'Y') return; ps.categorySearch('PK6', (r, ok) => { if (ok === S.Status.OK) { o.pk = r.map(x => ({ n: x.place_name, d: +x.distance, y: +x.y, x: +x.x, u: safe(x.place_url), g: OPENLOT.test(x.place_name + x.category_name) ? 1 : BLDLOT.test(x.place_name) ? 2 : 0 })).filter(x => x.u && x.g); if (o.pk.length) parkUp(p); } }, { location: where, radius: 700, sort: S.SortBy.DISTANCE }); };
  const safe = u => /^https?:\/\/place\.map\.kakao\.com\/\d+$/.test(u) ? u.replace(/^http:/, 'https:') : '';
  KK.set(p.id, o);
  const N = names(p);
  const find = i => ps.keywordSearch(N[i], (r, ok) => {
    const b = ok !== S.Status.OK ? null : r.filter(x => x.category_group_code !== 'PK6').map(x => { const n = Math.max(...N.map(t => alike(x.place_name, t))), same = R && road(x.road_address_name) === R, d = +x.distance; return { x, s: n + (same ? .6 : 0) - (p.q ? 0 : d / 1000), good: n >= .9 && (same || p.q || d < 150) || n >= .5 && (same || !p.q && d < 40) }; }).filter(x => x.good).sort((m, n) => n.s - m.s)[0];
    if (!b && i + 1 < N.length) return find(i + 1);
    if (!b && (ok === S.Status.OK || ok === S.Status.ZERO_RESULT)) { o.no = 1; show(); }
    if (b) { o.t = b.x.phone || ''; o.k = b.x.category_name.replace(/ > /g, ' › '); o.u = safe(b.x.place_url); show(); }
    if (!p.q) park(at); else if (b) park(new k.LatLng(+b.x.y, +b.x.x));
  }, { location: at, radius: p.q ? 3000 : 400 });
  find(0);
}
/* ───────── 광고 자리 — config.js 의 AD 에 광고 단위 번호를 넣으면 켜짐 (비어 있으면 자리도 안 보임 · 주소 뒤에 ?ad=1 이면 자리만 미리 보기) ───────── */
const AD = window.AD || {}, ADV = /[?&]ad=1/.test(location.search);
const ad = (k, w, h) => ADV ? `<div class="ad" style="height:${h}px;max-width:${w}px">광고 자리 ${w} × ${h}</div>` : AD[k] ? `<div class="ad" style="min-height:${h}px"><ins class="kakao_ad_area" style="display:none" data-ad-unit="${esc(AD[k])}" data-ad-width="${w}" data-ad-height="${h}"></ins></div>` : '';
function ads() { // 광고 자리가 새로 생기면 애드핏을 한 번 부름
  const n = [...document.querySelectorAll('.kakao_ad_area:not([data-on])')]; if (!n.length) return; n.forEach(e => { e.dataset.on = 1; }); const s = document.createElement('script'); s.async = true; s.src = 'https://t1.daumcdn.net/kas/static/ba.min.js'; document.body.append(s);
}
let LATE = [];
function late() { if (!map || !kakao.maps.services) return; const S = kakao.maps.services, G = new S.Geocoder(); let n = LATE.length, T; LATE.forEach(p => G.addressSearch(full(p), (r, ok) => { if (ok === S.Status.OK && r.length) { p.y = +r[0].y; p.x = +r[0].x; P.push(p); if (cur === p && !rt) { const y = $('#body').scrollTop; detail(p); $('#body').scrollTop = y; } } clearTimeout(T); T = setTimeout(() => { pins(); if (!cur) draw(true); }, --n ? 150 : 0); })); }   // 하나가 늦어도 온 것부터 목록 · 지도에
const got = {}; let deepQ = '';                          // 동물병원 · 약국 · 용품샵 … 는 고르거나 찾을 때만 받음
function need(c) {
  if (!FAR.includes(c) || got[c]) return got[c] || Promise.resolve();
  return got[c] = fetch(`cat/${c}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => {
    VDAY = j.day; for (const [id, n, a, d, y, x, t, o, f, v] of j.p) { const p = { id, n, a, d, y, x, c, k: CAT[c].n, s: 8, t, o, f, od: o && '202211', pk: v }; p.z = norm(n + a + d + p.k); P.push(p); ID.set(id, p); }
    last = ''; pins(); if (!cur) draw();
  }).catch(() => { delete got[c]; toast(`${CAT[c].n} 자료를 못 받았어요. 인터넷을 확인해 주세요`); });
}
let deep = null;                                        // 나들이의 자세한 글(detail.json) — 지도가 뜬 뒤에 한 번만 받음
function more2() { return deep || (deep = fetch('detail.json').then(r => r.json()).then(j => { for (const id in j) { const p = ID.get(id); if (p) p.w = Object.assign(p.w || {}, j[id], { full: 1 }); } }).catch(() => { deep = null; })); }
let from0 = null;                                       // 가게를 열기 전 — 판 높이 · 목록 자리 · 지도 (손으로 지도를 옮기면 지도는 지움)
const hand = () => { if (from0) from0.c = null; };
const listBack = () => { $('#title').innerHTML = `<button type="button" id="back" class="lk" style="margin:0;font-size:1rem;min-height:44px">${ic('back')}목록으로</button>`; };
function openP(id, from) {
  const p = ID.get(id); if (!p) return; if (from !== 'pop') backY = null;
  const was = cur; if (!was) from0 = { s: snap, y: $('#body').scrollTop, c: map && map.getCenter(), l: map && map.getLevel() }; cur = p; detail(p); if (p.w && !p.w.full) more2().then(() => { if (cur === p && p.w.full && !rt) { const y = $('#body').scrollTop; detail(p); $('#body').scrollTop = y; } }); $('#list').hidden = true; $('#detail').hidden = false; $('#body').scrollTop = 0; quick(); if (from !== 'pop') recent('rec', id, 12); kakaoInfo(p); lotPins(near0); pk2().then(() => { parkUp(p); if (pk(p).ok !== 'Y') lotGo(p).then(() => parkUp(p)); });
  clearRoute(); listBack();
  if (!WIDE.matches && snap !== 'half') setSnap('half');
  mark(p, true); sync();
}
function closeP(from) { // from = '목록으로' · 뒤로 가기: 보던 목록 · 지도 그대로 (지도를 눌러 닫거나 다른 종류를 고르면 없음)
  if (!cur) return; const f = from && from0; from0 = null; clearRoute(); cur = null; lotPins([]); $('#detail').hidden = true; $('#detail').innerHTML = ''; $('#list').hidden = false; mark(null);
  if (f) { if (f.c) { map.setLevel(f.l); map.setCenter(f.c); } if (f.s === 'full' && !WIDE.matches) setSnap('full'); }
  last = ''; draw(true); if (crs) crsLine(); $('#body').scrollTop = f && (f.c || !map) ? f.y : 0; sync();
}
let backY = null;   // 주차장 길에서 돌아오면 보던 주차 칸으로
function rtBack() { const b = backY; backY = null; openP(cur.id, 'pop'); if (b) { setSnap(b[1]); $('#body').scrollTop = b[0]; } }   // 길찾기 → 가게 정보
/* 뒤로 가기 — 화면이 한 겹 열릴 때마다 기록도 한 칸, 뒤로 = 맨 위 한 겹만 닫음
   h = 찾기 · 코스 · 한 자리에 있는 곳 · 다 올린 목록 → 가게 번호 → r = 길찾기 → d = 안내 창 */
const have = () => history.state && history.state.L || [], layers = () => [(q || crs || only || (cur ? from0 && from0.s : snap) === 'full' && !WIDE.matches) && 'h', cur && cur.id, cur && rt && 'r', $('#dlg').open && 'd'].filter(Boolean);
const step = (how, L) => { const id = L.find(x => x.length > 1); try { history[how]({ L }, '', id ? '#' + id : location.pathname); } catch { } };
let going = 0, syT = 0;
function sync() { // 지금 열린 화면과 기록을 맞춤 (화면의 단추로 닫았으면 그만큼 기록도 치움)
  clearTimeout(syT); syT = setTimeout(() => {
    if (going) return; const W = layers(), H = have(); let i = 0; while (i < W.length && W[i] === H[i]) i++;
    if (i < H.length) { if (i === H.length - 1 && i === W.length - 1) return step('replaceState', W); going = setTimeout(() => { going = 0; step('replaceState', layers()); }, 900); return history.go(i - H.length); }
    for (; i < W.length; i++) step('pushState', W.slice(0, i + 1));
  });
}
const openQ = h => { let s = ''; try { s = decodeURIComponent(h).trim().slice(0, 40); } catch { } if (!s) return draw(); if (cat !== 'food') pick('food'); DO.again(s); };   // 지역 페이지의 ‘지도로 보기’ (#q=강원 강릉시) — 그 동네의 모든 곳
async function link(h) { // 앱을 켜 둔 채 가게(#번호) · 코스(#c=…) · 동네(#q=…) 링크를 열었을 때
  const c = /^[cq]=/.test(h); step('replaceState', [c ? 'h' : h]); if ($('#dlg').open) $('#dlg').close(); if (h[0] === 'q' && c) openQ(h.slice(2)); else if (c) await course(h.slice(2)); else { await need(h[0]); if (ID.has(h)) openP(h); else if (cur) closeP(); } sync();
}
addEventListener('popstate', () => {
  if (going) { clearTimeout(going); going = 0; return sync(); } const h = location.hash.slice(1); if (!history.state && h) return link(h);
  const L = have(), id = L.find(x => x.length > 1); if ($('#dlg').open && !L.includes('d')) $('#dlg').close();
  if (cur && cur.id === id) { if (rt && !L.includes('r')) rtBack(); } else if (ID.has(id)) openP(id, 'pop'); else if (cur) closeP('pop');
  if (!cur && !L.includes('h') && layers().includes('h')) { setQ(''); if (snap === 'full') setSnap('half'); $('#q').blur(); } sync();
});

/* ───────── 네이버로 보내기 (좌표 · 이름은 공공데이터만 씀) ───────── */
const seek = p => { const g = region(p, 2)[1]; return kname(p) + ' ' + (p.d && (p.c === 'r' || P.some(o => o !== p && o.n === p.n && region(o, 2)[1] === g)) ? p.d : g); };   // 찾을 말 — 동 이름을 넣으면 아파트 광고가 먼저 떠서 구 이름으로 (약국 · 같은 구에 같은 이름이 또 있으면 동으로)
function links(p, how) {
  const n = encodeURIComponent(p.n), s = encodeURIComponent(how === 'addr' ? full(p) : find(p)), a = 'appname=' + encodeURIComponent(SITE), web = IOS || AND ? 'https://m.search.naver.com/search.naver?query=' + (how === 'addr' ? s : encodeURIComponent(seek(p))) : 'https://map.naver.com/p/search/' + s;   // 휴대폰의 map.naver.com 은 앱 설치 안내에서 멈춤 → 별점 · 사진 · 메뉴가 바로 나오는 찾기 화면
  const path = how === 'search' || how === 'addr' ? `search?query=${s}&${a}` : `route/${how}?dlat=${p.y}&dlng=${p.x}&dname=${n}&${a}`;
  return { web, ios: 'nmap://' + path, and: `intent://${path}#Intent;scheme=nmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.nhn.android.nmap;S.browser_fallback_url=${encodeURIComponent(web)};end` };
}
function naver(p, how) {
  const { web, ios, and } = links(p, how);
  if (AND) { location.href = and; return; }
  if (!IOS) { open(web, '_blank', 'noopener'); return; }
  const t0 = Date.now(), t = setTimeout(() => { if (!document.hidden && Date.now() - t0 < 3200) ask(web); }, 1800);
  const off = () => { if (document.hidden) { clearTimeout(t); document.removeEventListener('visibilitychange', off); } };
  document.addEventListener('visibilitychange', off); addEventListener('pagehide', () => clearTimeout(t), { once: true });
  location.href = ios;
}
function ask(web) { dlg(`<h2>네이버 지도가 안 열렸나요?</h2><p>폰에 네이버 지도 앱이 없으면 길찾기가 안 열려요.</p><a class="big" href="https://apps.apple.com/kr/app/id311867728" target="_blank" rel="noopener">네이버 지도 앱 받기</a><a class="big w" href="${esc(web)}" target="_blank" rel="noopener">웹에서 보기</a>`); }

/* ───────── 앱 안에서 길찾기 — 걷기 · 자전거 · 자동차는 OpenStreetMap 길찾기 서버(config.js 의 ROUTE), 대중교통은 네이버 지도 ───────── */
const MODES = [['foot', 'walk', '걷기'], ['bike', 'bike', '자전거'], ['car', 'taxi', '자동차 · 택시'], ['bus', 'bus', '대중교통']];
const LINE = { foot: '#1F66D8', bike: '#0E7C4A', car: '#D4502E' };
let line = [], rt = null, rtAt = 0, rtTo = null, rtN = 0, far14 = 0;   // rtTo = 가게 말고 근처 주차장으로 갈 때 그 주차장 · rtN = 몇 번째 찾기인지 (늦게 온 옛 답은 버림)
function clearRoute() { line.forEach(l => l.setMap(null)); line = []; rtN++; if (far14) { far14 = 0; if (map.getLevel() > 13) map.setLevel(13); map.setMaxLevel(13); } if (rt) { rt = null; rtTo = null; marks(); } }
const mins = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + '분' : `${Math.floor(m / 60)}시간${m % 60 ? ' ' + m % 60 + '분' : ''}`; };
const taxi = m => Math.ceil((4800 + Math.max(0, m - 1600) / 131 * 100) / 100) * 100;   // 서울 중형택시 낮 요금: 1.6km 4,800원 + 131m 마다 100원
function turn(s) { // 갈림길 → [아이콘, 말]
  const m = s.maneuver, d = m.modifier || '', t = m.type; if (t === 'arrive') return ['flag', '도착']; if (t === 'depart') return ['straight', '출발'];
  if (/roundabout|rotary/.test(t)) return ['uturn', `회전교차로${m.exit ? ` ${m.exit}번째 길로` : ''}`]; if (d === 'uturn') return ['uturn', '유턴'];
  if (/left/.test(d)) return ['left', /slight/.test(d) ? '왼쪽 길로' : '왼쪽으로 꺾기']; if (/right/.test(d)) return ['right', /slight/.test(d) ? '오른쪽 길로' : '오른쪽으로 꺾기']; return ['straight', '그대로 직진'];
}
function routeHtml(p, k, r) {
  const tab = `<div class="row4">${MODES.map(m => `<button type="button" class="rt" data-rt="${m[0]}" aria-pressed="${m[0] === k}">${ic(m[1])}${m[2]}</button>`).join('')}</div>`; let b;
  if (k === 'bus') b = `<section class="box"><h3>버스 · 지하철</h3><p>지금 시간에 맞는 버스 · 지하철은 네이버 지도에서 보여 줘요. 도착지를 넣어서 열어 드릴게요.</p><button type="button" class="big" data-nv="public">${ic('bus')} 대중교통 길 보기</button></section>`;
  else if (!r) b = '<div class="msg"><b>길을 찾는 중이에요…</b></div>';
  else if (r === 'x') b = '<div class="msg"><b>길을 못 찾았어요</b>' + (k === 'foot' ? '걸어서 가기에 너무 멀거나' : '이어진 길이 없거나') + ' 잠깐 연결이 안 되는 걸 수 있어요.<button type="button" class="big w" data-nv="' + (k === 'car' ? 'car' : k === 'bike' ? 'bicycle' : 'walk') + '">네이버 지도로 찾기</button></div>';
  else {
    const at = new Date(Date.now() + r.duration * 1000), dd = Math.round((new Date(at).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5), sea = r.legs[0].steps.some(s => s.mode === 'ferry'), S = []; for (const s of r.legs[0].steps) { const t = turn(s), z = S[S.length - 1]; if (z && (t[1] === '그대로 직진' || /^exit r/.test(s.maneuver.type))) { z.d += s.distance; continue; } S.push({ i: t[0], t: t[1], n: s.name, d: s.distance }); }
    b = `<section class="box sum"><p class="t"><b>${mins(r.duration)}</b> <span>${km(r.distance)}</span></p><p class="sm">${dd > 1 ? dd + '일 뒤 ' : dd ? '내일 ' : ''}${at.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })} 도착${k === 'car' ? ' · 막히지 않을 때' : ''}${sea ? ' · 배 타는 길이 있어요 (배 시간은 따로 확인)' : ''}</p>${k === 'car' && !rtTo && !sea ? `<p class="taxi">${ic('taxi')} 택시 약 <b>${taxi(r.distance).toLocaleString()}원</b></p><p class="sm">서울 낮 요금으로 계산했어요. 막히거나 밤이면 더 나오고, 지역마다 달라요.</p>` : ''}</section>${ad('route', 320, 50)}
    <section class="box"><ol class="st">${S.map(s => `<li>${ic(s.i)}<span>${s.t}${s.n ? ` <b>${esc(s.n)}</b>` : ''}</span>${s.d > 9 ? `<em>${km(s.d)}</em>` : ''}</li>`).join('')}</ol></section>
    ${k === 'car' ? '' : `<button type="button" class="big" data-act="follow">${ic('compass')} 이 길 따라가기</button>`}<button type="button" class="big w" data-nv="${k === 'car' ? 'car' : k === 'bike' ? 'bicycle' : 'walk'}">네이버 지도로 안내받기</button>`;
  }
  return `<div class="d"><h2>${esc((rtTo || p).n)}</h2><p class="s">${rtTo ? `${esc(p.n)}까지 ${foot(rtTo.ds)}` : esc(area(p))}</p><div style="margin-top:12px">${tab}</div>${b}<p class="sm" style="margin:14px 4px 0">길 자료 © <a class="lk" style="margin:0;padding:0" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> 기여자 · <a class="lk" style="margin:0;padding:0" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">길이 틀렸어요</a><br>길을 찾을 때 출발지와 도착지 좌표를 길찾기 서버로 보내요. 실제 도로 표지를 먼저 봐 주세요.</p></div>`;
}
async function route(k, lot) {
  const p = cur; if (!p) return; const to = lot || rt && rtTo || null, g = to || p; if (!me && k !== 'bus') { toast('내 위치를 먼저 찾을게요'); await locate(false, 1); if (!me || cur !== p) return; }
  else if (me && k !== 'bus' && Date.now() - meT > 60000) { await Promise.race([locate(true, 1), new Promise(r => setTimeout(r, 5000))]); if (cur !== p) return; }   // 그새 움직였을 수 있으니
  clearRoute(); rt = k; rtTo = to; const no = ++rtN, on = () => cur === p && no === rtN; marks(); lotPins(to ? [to] : []); sync(); const show = r => { if (on()) { $('#detail').innerHTML = routeHtml(p, k, r); $('#body').scrollTop = 0; ads(); } };
  $('#title').innerHTML = `<button type="button" id="back" data-rtx class="lk" style="margin:0;font-size:1rem;min-height:44px">${ic('back')}가게 정보</button>`; show(null); if (k === 'bus') return;
  const wait = rtAt + 1100 - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait)); if (!on()) return; rtAt = Date.now();   // 서버 규칙: 1초에 한 번
  try {
    const f = n => n.toFixed(5), j = await (await fetch(`${window.ROUTE || 'https://routing.openstreetmap.de'}/routed-${k}/route/v1/driving/${f(me.x)},${f(me.y)};${f(g.x)},${f(g.y)}?overview=full&geometries=geojson&steps=true`, { signal: AbortSignal.timeout(15000) })).json();
    if (!on()) return; if (j.code !== 'Ok') throw 0; const r = j.routes[0]; if (map) {
      const K = kakao.maps, path = r.geometry.coordinates.map(c => new K.LatLng(c[1], c[0])), mk = (w, c, z) => { const l = new K.Polyline({ path, strokeWeight: w, strokeColor: c, strokeOpacity: 1, zIndex: z }); l.setMap(map); return l; };
      line = [mk(10, '#fff', 1), mk(6, LINE[k], 2)]; if (!WIDE.matches && snap !== 'half') setSnap('half'); const b = new K.LatLngBounds(); path.forEach(x => b.extend(x)); if (nav) compassOff(); follow = false; locBtn(); far14 = 1; map.setMaxLevel(14); map.setBounds(b, 140, 40, WIDE.matches ? 40 : Math.max(60, sheet.offsetHeight - offY - 40), 40);   // 제주 → 서울처럼 아주 긴 길도 한 화면에
    } show(r);
  } catch { show('x'); }
}

/* ───────── 아래 판 ───────── */
const sheet = $('#sheet'), root = document.documentElement; let snap = 'half', offY = 0;
const peek = () => 92 + (parseFloat(getComputedStyle(root).getPropertyValue('--sbx')) || 0);
function snaps() { const h = sheet.offsetHeight; return { full: 0, half: Math.max(0, h - Math.round(innerHeight * .47)), peek: Math.max(0, h - peek()) }; }
function put(y) { offY = y; root.style.setProperty('--off', y + 'px'); root.style.setProperty('--vis', (sheet.offsetHeight - y) + 'px'); }
function setSnap(s) {
  snap = s; sheet.dataset.snap = s; $('#locate').hidden = s === 'full' && !WIDE.matches; if (WIDE.matches) return;
  sync(); put(snaps()[s]); if (nav) turnLay(); if (map && !cur && !only) draw(true); $('#snapbtn').setAttribute('aria-label', s === 'full' ? '목록 접기' : '목록 펼치기');
}
(() => {
  const g = $('#grab'); let y0 = 0, o0 = 0, on = false, mv = 0, P = [];
  const at = (y, t) => { P.push([y, t]); while (P.length > 2 && t - P[1][1] > 100) P.shift(); }, spd = t => { const a = P[0], b = P[P.length - 1]; return P.length < 2 || t - b[1] > 100 ? 0 : (b[0] - a[0]) / Math.min(100, Math.max(30, b[1] - a[1])); };   // 손을 떼기 직전 0.1초의 빠르기
  g.addEventListener('pointerdown', e => { if (WIDE.matches || e.target.closest('button')) return; on = true; y0 = e.clientY; o0 = offY; mv = 0; P = []; at(y0, e.timeStamp); g.setPointerCapture(e.pointerId); sheet.classList.add('drag'); });
  g.addEventListener('pointermove', e => { if (!on) return; mv = e.clientY - y0; at(e.clientY, e.timeStamp); const s = snaps(); put(Math.min(s.peek, Math.max(0, o0 + mv))); });
  const end = t => {
    sheet.classList.remove('drag'); const s = snaps(), v = spd(t), o = ['full', 'half', 'peek'];
    if (Math.abs(v) > .45) return setSnap(o[Math.min(2, Math.max(0, o.indexOf(snap) + (v > 0 ? 1 : -1)))]);
    setSnap(o.reduce((a, b) => Math.abs(s[b] - offY) < Math.abs(s[a] - offY) ? b : a));
  };
  const up = e => {
    if (!on) return; on = false; if (Math.abs(mv) < 6) { sheet.classList.remove('drag'); return setSnap(snap === 'half' ? 'full' : 'half'); }
    end(e.timeStamp);
  };
  // 아이폰 지도처럼: 반쯤 열린 목록을 밀어 올리면 판이 먼저 올라가고, 맨 위에서 당기면 내려옴
  const b = $('#body'); let f = null;
  b.addEventListener('touchstart', e => { const t = e.touches[0]; f = WIDE.matches || e.touches.length > 1 || e.target.closest('input') ? null : { x: t.clientX, y: t.clientY, o: offY, k: 0 }; P = []; at(t.clientY, e.timeStamp); }, { passive: true });
  b.addEventListener('touchmove', e => {
    if (!f) return; const t = e.touches[0], dy = t.clientY - f.y, dx = t.clientX - f.x;
    if (!f.k) { if (Math.hypot(dx, dy) < 7) return; if (Math.abs(dx) > Math.abs(dy)) { f = null; return; } f.k = (snap !== 'full' && (dy < 0 || b.scrollTop <= 0)) || (snap === 'full' && dy > 0 && b.scrollTop <= 0) ? 1 : 2; if (f.k === 1) sheet.classList.add('drag'); }
    if (f.k === 1) { if (e.cancelable) e.preventDefault(); at(t.clientY, e.timeStamp); const s = snaps(); put(Math.min(s.peek, Math.max(0, f.o + dy))); }
  }, { passive: false });
  const fin = e => { if (f && f.k === 1) end(e.timeStamp); f = null; };
  b.addEventListener('touchend', fin); b.addEventListener('touchcancel', fin);
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  $('#snapbtn').onclick = () => setSnap(snap === 'full' ? 'half' : snap === 'half' ? 'full' : 'half');
})();

/* ───────── 지도 ───────── */
/* ───────── 지도 위 표시 — 멀리서는 동네 이름표(성동구 56) · 가까이서는 가게 핀과 이름 · 자리가 없으면 작은 점 ───────── */
const CITY = /^(서울|부산|대구|인천|대전|울산|세종|광주)$/;
function region(p, n) { // n = 1 동 · 2 구/시/군 · 3 시/군 (큰 도시는 하나로) · 4 시/도 → [묶는 열쇠, 보여 줄 이름]
  if (!p.g) {
    const [a, b = '', c = ''] = p.a.split(' '), one = a === '세종', gu = /시$/.test(b) && /구$/.test(c) ? c : '', part = one ? a : gu || b, city = CITY.test(a) ? a : a === '전남광주' && /구$/.test(b) ? '광주' : b, dong = (p.d || '').replace(/\d+가$/, '') || part, k = one ? a : a + b + gu;
    p.g = [[k + dong, dong], [k, part], [a + city, city], [a, a]];
  }
  return p.g[n - 1];
}
let pool = [], areaC = {}, tier = 0; const SEAT = { 서울: [37.6, 127], 경기: [37.22, 127.5], 인천: [37.42, 126.38], 부산: [35.12, 129.12], 울산: [35.55, 129.3] };   // 전국 화면에서 서로 안 겹치는 자리
function areas(n) {
  if (areaC[n]) return areaC[n]; const G = new Map();
  for (const p of pool) { const [k, t] = region(p, n); let g = G.get(k); if (!g) G.set(k, g = { k: n + k, t, L: [], y: 0, x: 0 }); g.L.push(p); g.y += p.y; g.x += p.x; }
  for (const g of G.values()) { const c = g.L.length, y = g.y / c, x = g.x / c; let b = 1e9; for (const p of g.L) { const d = (p.y - y) ** 2 + ((p.x - x) * .8) ** 2; if (d < b) { b = d; g.y = p.y; g.x = p.x; } } if (n === 4 && SEAT[g.t]) [g.y, g.x] = SEAT[g.t]; }   // 한가운데에서 가장 가까운 가게 자리 (강 · 산 위에 뜨지 않게)
  return areaC[n] = [...G.values()].sort((a, b) => b.L.length - a.L.length);
}
const TX = document.createElement('canvas').getContext('2d'), textW = (s, f) => { TX.font = f + 'px -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif'; return TX.measureText(s).width; };
const WORDS = /(?:종합|한방|외과|안과|치과|내과|피부과|전문)?동물(?:종합)?(?:병원|의료|메디컬|의학|클리닉)|(?:애견|강아지|반려견)(?:미용|카페|호텔|유치원|운동장|놀이터|용품)|온누리약국|약국|박물관|미술관|기념관|미용(?:학원|실)|할인매장|테마파크|놀이터|(?:커피)?로스터[스리]|캠핑장|글램핑|펜션|풀빌라|호텔|리조트|카페|베이커리|레스토랑/g;
function two(s, max) { // 긴 이름은 두 줄로 (띄어쓰기 · 뜻이 나뉘는 곳에서) · 그래도 길면 …
  const F = '700 12', w = t => textW(t, F), cut = t => { if (w(t) <= max) return t; while (t.length > 2 && w(t + '…') > max) t = t.slice(0, -1); return t.trim() + '…'; }; if (w(s) <= max) return [s];
  const at = [...s].map((c, i) => c === ' ' ? i : 0).filter(Boolean).map(i => [Math.max(w(s.slice(0, i)), w(s.slice(i + 1))), i]).sort((a, b) => a[0] - b[0])[0];
  const lim = max * 1.15, even = a => { const t = a.map(i => [s.slice(0, i).trim(), s.slice(i).trim()]).map(t => [Math.max(w(t[0]), w(t[1])), t]).filter(t => t[0] <= lim).sort((a, b) => a[0] - b[0])[0]; return t && t[1]; };
  if (at && at[0] <= lim) return [s.slice(0, at[1]), s.slice(at[1] + 1)];                                                    // 띄어쓰기에서
  const m = even([...s.matchAll(WORDS)].map(m => m.index).filter(i => i > 1)); if (m) return m;                              // '동물병원' · '카페' 같은 말 앞에서
  if (at && w(s.slice(0, at[1])) <= lim) return [s.slice(0, at[1]), cut(s.slice(at[1] + 1))];
  const h = even(Array.from({ length: Math.max(1, s.length - 3) }, (_, i) => i + 2)); if (h) return h;                       // 반으로
  let i = s.length; while (i > 2 && w(s.slice(0, i)) > max) i--; return [s.slice(0, i).trim(), cut(s.slice(i).trim())];
}
const pinSvg = {};
function pinOf(p) {
  const key = p.c + emo(p); return pinSvg[key] = pinSvg[key] || `<svg class="pn" width="36" height="43" viewBox="0 0 36 43" fill="none" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="18" cy="40.4" rx="5" ry="1.7" fill="#000" fill-opacity=".22"/><path d="M18 40.2c-.7 0-1.3-.3-1.7-.9C11.200 32.300 3 26.300 3 17.600a15 15 0 1 1 30 0c0 8.700-8.200 14.700-13.300 21.700-.4.6-1 .9-1.700.9Z" fill="${CAT[p.c].col}" stroke="#fff" stroke-width="1.800"/><g transform="translate(7.900 7.300) scale(.84)" style="color:#fff">${IC[emo(p)]}</g></svg>`;
}
const same = (a, b) => Math.abs(a.x - b.x) < 3e-5 && Math.abs(a.y - b.y) < 3e-5;
function group(a) { if (a.length === 1) return openP(a[0].id); if (cur) closeP(); only = a; more = 40; draw(); if (snap === 'peek') setSnap('half'); }
function pins() { if (!map) return; const F = fl(); pool = (crs ? crs.L : only && !q ? P.filter(p => inCat(p) && (!F || F(p))) : hits()).filter(p => p.y); areaC = {}; marks(); }
const spot = p => p.at || new kakao.maps.LatLng(p.y, p.x), MK = new Map();
const TIER = l => l <= 6 ? 0 : l === 7 ? 1 : l <= 9 ? 2 : l <= 11 ? 3 : 4;   // 확대 단계 → 가게 · 동 · 구 · 시 · 도
const TRY = (a => { const b = a.concat([[-.4, -17], [.4, -17], [-.4, 17], [.4, 17], [-1, 0], [1, 0], [-.4, -33], [.4, -33], [-.4, 33], [.4, 33], [-1, -14], [1, -14], [-1, 14], [1, 14]]); return [a, b, b.map(i => [i[0], -i[1]])]; })([[0, 0], [0, -17], [0, 17], [-.6, 0], [.6, 0], [0, -33], [0, 33], [-.8, -24], [.8, -24], [-.8, 24], [.8, 24]]);   // 이름표가 겹치면 옮겨 볼 자리 (가로는 이름표 반 폭의 배수)
let laid = 0;
function marks() {
  if (!map) return; const M = $('#map'), W = M.offsetWidth, H = M.offsetHeight, j = map.getProjection(), B = map.getBounds(), s = B.getSouthWest(), n = B.getNorthEast(), my = (n.getLat() - s.getLat()) * .15, mx = (n.getLng() - s.getLng()) * .15, S = s.getLat() - my, N = n.getLat() + my, WE = s.getLng() - mx, E = n.getLng() + mx, inn = p => p.y > S && p.y < N && p.x > WE && p.x < E;
  const h = nav ? nav.h * Math.PI / 180 : 0, co = Math.cos(h), si = Math.sin(h), xy = at => { const c = j.containerPointFromCoords(at), x = c.x - W / 2, y = c.y - H / 2; return h ? [x * co + y * si, y * co - x * si] : [x, y]; }; laid = nav ? nav.h : 0;
  const out = [], box = [], free = (r, g = 2) => !box.some(b => r[0] < b[2] + g && r[2] > b[0] - g && r[1] < b[3] + g && r[3] > b[1] - g), v = rt ? null : seenBox();
  let few = 0; if (v) for (const p of pool) if (p.y > v.s && p.y < v.n && p.x > v.w && p.x < v.e && ++few > 14) break;
  const base = rt ? 0 : TIER(map.getLevel()), inV = o => o.y > v.s && o.y < v.n && o.x > v.w && o.x < v.e; tier = few <= 14 ? 0 : base;
  while (tier && areas(tier).filter(inV).length < 2) tier--;   // 보이는 이름표가 하나뿐이면 한 단계 더 자세히 ('홍천군 20' 하나 → 가게들)
  if (!tier && base && few > 14) { let a = 99, b = 0, c = 999, d = 0; for (const p of pool) if (inV(p)) { a = Math.min(a, p.y); b = Math.max(b, p.y); c = Math.min(c, p.x); d = Math.max(d, p.x); } if (b - a < (v.n - v.s) * .3 && d - c < (v.e - v.w) * .3) tier = Math.min(base, 2); }   // 멀리서 봐 한 덩어리면 이름표 하나로
  let mine = null; if (me) { const [x, y] = xy(new kakao.maps.LatLng(me.y, me.x)); mine = [x - 11, y - 11, x + 11, y + 11]; }
  if (!tier) {
    const rank = p => (p === cur ? 99 : 0) + (fav[p.id] ? 8 : 0) + (seen[p.id] ? 4 : 0) + (p.w ? p.w.gt ? 3 : 1 : 0), G = new Map(), L0 = rt ? [cur] : cur && !pool.includes(cur) ? pool.concat(cur) : pool;
    for (const p of L0) if (inn(p)) { const k = Math.round(p.y * 2e4) + ':' + Math.round(p.x * 2e4), g = G.get(k); if (g) g.push(p); else G.set(k, [p]); }
    const put = [], rest = [], lab = (t, x, y) => { const w = Math.max(...t.map(i => textW(i, '700 12'))) / 2 + 7; return [x - w, y + 2, x + w, y + 7 + 15 * t.length]; }, onMe = r => mine && r[0] < mine[2] && r[2] > mine[0] && r[1] < mine[3] && r[3] > mine[1];
    for (const L of [...G.values()].map(L => (L.length > 1 && L.sort((a, b) => rank(b) - rank(a)), L)).sort((a, b) => rank(b[0]) - rank(a[0]) || b.length - a.length || (a[0].id < b[0].id ? -1 : 1))) {
      const p = L[0], [x, y] = xy(spot(p)), pr = [x - 15, y - 38, x + 15, y], big = p === cur; let t = null;
      if (!free(pr, 1) && !big) { rest.push({ L, p, x, y }); continue; } box.push(pr);
      if (!big) { t = crs ? two(crs.L.indexOf(p) + 1 + '. ' + (kname(p) || p.n), 96) : p.nl = p.nl || two(kname(p) || p.n, 96); const r = lab(t, x, y); if (!free(r, 1) || onMe(r)) t = null; else box.push(r); }
      put.push({ L, p, x, y, t, big });
    }
    for (const o of rest) {
      if (free([o.x - 3, o.y - 3, o.x + 3, o.y + 3], 0)) { box.push([o.x - 6, o.y - 6, o.x + 6, o.y + 6]); put.push({ ...o, dot: 1 }); continue; }
      let b = null, d = 1e9; for (const m of put) if (!m.big) { const k = Math.hypot(m.x - o.x, (m.dot ? m.y : m.y - 12) - o.y) + (m.dot ? 40 : 0); if (k < d) { d = k; b = m; } } if (b) b.L = b.L.concat(o.L);   // 가려서 점도 못 찍는 곳은 제일 가까운 핀의 '외 N곳' 에 (지도에서 사라지는 곳이 없게)
    }
    for (const { L, p, x, y, t, big, dot } of put) {
      if (dot) { out.push({ k: 'd' + p.id, at: spot(p), z: 2, y, L, dot: 1, html: `<i class="dt" style="background:${CAT[p.c].col}"></i>` }); continue; }
      let n = t, c = L.length > 1 && !big; if (t && c) { const u = [t.length > 1 ? t[0].replace(/…?$/, '…') : t[0], `외 ${L.length - 1}곳`], r = lab(u, x, y); if (t.length > 1 || free([r[0], y + 24, r[2], r[3]], 0) && !onMe(r)) { n = u; c = false; box.push(r); } }
      out.push({ k: `p${p.id}|${L.length}|${n ? n.join('/') : ''}`, at: spot(p), z: big ? 6 : 4, y, L, html: pinOf(p) + (n ? `<b class="nm">${n.map(esc).join('<br>')}</b>` : '') + (c ? `<b class="nx">${L.length}</b>` : '') });
    }
  } else {
    const far = tier > 2 ? 1 : .55, dy = (b, r) => (b[0] - r[0]) ** 2 + ((b[1] - r[1]) * .8) ** 2; if (mine) box.push(mine); const n0 = box.length, lb = $('#locate').getBoundingClientRect(), mb = M.getBoundingClientRect(), key = [lb.left - mb.left - W / 2 - 4, lb.top - mb.top - H / 2 - 4, lb.right - mb.left - W / 2 + 4, lb.bottom - mb.top - H / 2 + 4], see = v && !h ? [6 - W / 2, xy(new kakao.maps.LatLng(v.n, v.w))[1] + (WIDE.matches ? 6 : 44), W / 2 - 6, xy(new kakao.maps.LatLng(v.s, v.w))[1] - 4] : null, A0 = [];
    for (const g of areas(tier)) {
      let { y, x } = g; if (v && !inV(g)) { const S = g.L.filter(inV); if (S.length) { const c = [S.reduce((n, p) => n + p.y, 0) / S.length, S.reduce((n, p) => n + p.x, 0) / S.length], p = S.reduce((a, b) => dy([b.y, b.x], c) < dy([a.y, a.x], c) ? b : a); y = p.y; x = p.x; } else if (!inn(g)) continue; }   // 가운데가 판 뒤에 있으면 보이는 가게들 쪽으로
      const at = new kakao.maps.LatLng(y, x), [X, Y] = xy(at); A0.push({ k: g.k, t: [g.t], n: [g.L.length], L: g.L, y, x, at, X, Y });
    }
    const name = o => o.t.length < 2 ? o.t[0] : o.t.length === 2 && o.n[1] > 1 && (o.t[0] + o.t[1]).length < 9 ? o.t.join('·') : o.t[0] + ' 일대';
    const lay = T => { let A = A0.map(o => ({ ...o })); for (let turn = 0; ; turn++) {
      const rest = [], late = [], hold = (o, i) => { o.o = i; box.push([o.X + i[0] - o.w, o.Y + i[1] - 15, o.X + i[0] + o.w, o.Y + i[1] + 15]); }; box.length = n0;
      for (const o of A) if (o.L.length > 1) {
        const { X, Y } = o, w = o.w = (textW(name(o), '700 13.5') + textW(o.L.length.toLocaleString(), '800 12.5') + 36) / 2, f = mine && Math.abs(X - (mine[0] + mine[2]) / 2) < w + 16 && Math.abs(Y - (mine[1] + mine[3]) / 2) < 34 ? 1 : far;   // 내가 있는 동네는 파란 점을 비켜서라도 이름을 보여 줌
        const O = T.map(i => [i[0] * w * f, i[1] * f]), at = i => [X + i[0] - w, Y + i[1] - 15, X + i[0] + w, Y + i[1] + 15];
        const on = see && X > see[0] - 6 && X < see[2] + 6 && Y > see[1] - 8 && Y < see[3] + 5, sx = on ? Math.max(0, see[0] - X + w) + Math.min(0, see[2] - X - w) : 0, sy = on ? Math.max(0, see[1] - Y + 15) + Math.min(0, see[3] - Y - 15) : 0;
        const off = i => { const r = at(i); return !(r[0] < key[2] && r[2] > key[0] && r[1] < key[3] && r[3] > key[1]) && free(r, 3); }, whole = i => { const r = at(i); return r[0] > see[0] - 1 && r[1] > see[1] - 1 && r[2] < see[2] + 1 && r[3] < see[3] + 1 && off(i); };   // 화면 끝 · 판 · 내 위치 단추에 잘리지 않는 자리
        const i = on ? O.map(i => [i[0] + sx, i[1] + sy]).find(whole) : O.find(i => free(at(i), 3)); if (i) hold(o, i); else late.push([o, () => (on && [[key[0] - X - w, sy], [sx, key[1] - Y - 15], [sx, key[3] - Y + 15]].filter(i => Math.hypot(...i) < w + 40).find(whole)) || O.find(off) || O.find(i => free(at(i), 3))]);
      }
      for (const [o, f] of late) { const i = f(); if (i) hold(o, i); else rest.push(o); }   // 제자리에 놓을 것부터 다 놓고, 비켜 갈 것은 나중에
      for (const o of A) if (o.L.length === 1) { const { X, Y } = o, r = [X - 15, Y - 38, X + 15, Y]; o.dot = 0; if (free(r, 1)) box.push(r); else if (free([X - 4, Y - 4, X + 4, Y + 4], 1)) { o.dot = 1; box.push([X - 6, Y - 6, X + 6, Y + 6]); } else rest.push(o); }   // 한 곳뿐이면 이름표 대신 그 가게
      if (!rest.length) break; A = A.filter(o => !rest.includes(o)); if (!A.length) break;
      for (const o of rest) { const m = A.reduce((a, b) => dy([b.X, b.Y], [o.X, o.Y]) < dy([a.X, a.Y], [o.X, o.Y]) ? b : a), big = o.n[0] > m.n[0] * 2; m.t = big ? o.t.concat(m.t) : m.t.concat(o.t); m.n = big ? o.n.concat(m.n) : m.n.concat(o.n); m.L = m.L.concat(o.L); m.k += '+' + o.k; }   // 자리가 없는 동네는 바로 옆 동네와 합침 ('강문동·초당동 30') — 지도에서 빠지는 가게가 없게
      A.sort((a, b) => b.L.length - a.L.length); if (turn > 6) break;
    } return A; };
    let A = null; for (const T of TRY) { const r = lay(T); if (!A || r.length > A.length) A = r; if (r.length === A0.length) break; }   // 비켜 앉는 순서를 바꿔 가며 제일 안 합쳐지는 배치로
    for (const o of A) {
      const { L, at, Y: y } = o, p = L[0]; if (L.length === 1) { out.push(o.dot ? { k: 'd' + p.id, at, z: 2, y, L, dot: 1, html: `<i class="dt" style="background:${CAT[p.c].col}"></i>` } : { k: 'o' + p.id, at, z: 3, y, L, html: pinOf(p) }); continue; }
      const c = L.length.toLocaleString(), i = o.o || [0, 0]; out.push({ k: `a${o.k}|${c}|${i.map(Math.round)}|${o.y},${o.x}`, at, z: 4, y, L, g: o, html: `<span class="ar" style="left:${i[0].toFixed(1)}px;top:${i[1].toFixed(1)}px"><b>${esc(name(o))}</b><i>${c}</i></span>` });
    }
  }
  const keep = new Set(out.map(o => o.k)); MK.forEach((m, k) => { if (!keep.has(k)) { m.ov.setMap(null); MK.delete(k); } });
  for (const o of out) { if (MK.has(o.k)) { Object.assign(MK.get(o.k), { L: o.L, g: o.g }); continue; } const el = document.createElement('div'); el.className = 'mk'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = o.html; const ov = new kakao.maps.CustomOverlay({ position: o.at, content: el, xAnchor: 0, yAnchor: 0, zIndex: o.z }); ov.setMap(map); MK.set(o.k, { ov, el, L: o.L, g: o.g, dot: o.dot }); }
  if (pin) { const b = pin.getContent().firstChild, x = j.containerPointFromCoords(pin.getPosition()).x, w = b.offsetWidth / 2, most = Math.max(0, w - 20); b.style.transform = h ? '' : `translateX(${Math.round(x - w < 8 ? Math.min(8 - x + w, most) : x + w > W - 8 ? Math.max(W - 8 - x - w, -most) : 0)}px)`; }   // 고른 가게 이름표가 화면 밖으로 잘리지 않게 옆으로 조금 (핀은 제자리)
}
function hitMark(x, y) { // 손가락이 닿은 표시 (표시는 터치를 받지 않아서 그 위에서도 지도를 밀고 확대할 수 있음)
  let b = null, d = 1e9; MK.forEach(m => { for (const e of m.el.children) { const r = e.getBoundingClientRect(), g = m.dot ? 11 : 4; if (x > r.left - g && x < r.right + g && y > r.top - g && y < r.bottom + g) { const k = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2) + (m.dot ? 6 : 0); if (k < d) { d = k; b = m; } } } }); return b;
}
function tapMark(m) {
  if (m.L.length === 1) return openP(m.L[0].id); if (m.L.every(p => dist(p, m.L[0]) < 45)) return group(m.L);   // 한 건물이면 목록, 떨어져 있으면 확대해서 나눔
  let t = tier; while (t > 0 && new Set(m.L.map(p => region(p, t)[0])).size < 2) t--;   // 더 나뉘는 단계까지 바로 들어감 (가평군 → 읍 · 면) · 합친 이름표(강문동·초당동)는 둘 다 보이게
  const r = f => { const a = m.L.map(f).sort((a, b) => a - b), c = Math.floor(a.length * .04); return [a[c], a[a.length - 1 - c]]; }, [s, n] = r(p => p.y), [w, e] = r(p => p.x), vw = $('#map').offsetWidth - 80, vh = (WIDE.matches ? innerHeight : innerHeight * .53 - 118) - 60;
  const need = Math.ceil(Math.log2(Math.max(dist({ y: s, x: w }, { y: s, x: e }) / vw, dist({ y: s, x: w }, { y: n, x: w }) / vh, .02))) + 3, cap = [6, 7, 9, 11, 13][Math.max(0, t)], lv = Math.max(2, Math.min(need, cap, map.getLevel() - 1));
  goTo(need > lv ? new kakao.maps.LatLng((m.g || m.L[0]).y, (m.g || m.L[0]).x) : new kakao.maps.LatLng((s + n) / 2, (w + e) / 2), lv);
}
function goTo(at, lv) { // 검색창과 아래 판 사이 = 보이는 곳 가운데에 오게
  if (nav) compassOff(); follow = false; locBtn();
  if (lv) map.setLevel(lv); map.setCenter(at); if (WIDE.matches) return;
  const h = sheet.offsetHeight - (snap === 'peek' ? snaps().peek : snaps().half), top = 118, mid = (top + innerHeight - h) / 2 + (innerHeight - h - top < 150 ? 20 : 0), j = map.getProjection(), c = j.containerPointFromCoords(at);
  map.setCenter(j.coordsFromContainerPoint(new kakao.maps.Point(c.x, c.y + $('#map').offsetHeight / 2 - mid)));
}
function exact(p) { // 좌표가 대략인 곳은 카카오 지도 위의 핀만 주소로 다시 맞춤 (저장하거나 네이버 링크에 쓰지 않음)
  if (!p.q || p.at || !map || !kakao.maps.services) return; const S = kakao.maps.services;
  new S.Geocoder().addressSearch(full(p), (r, ok) => {
    if (ok !== S.Status.OK || !r.length) return; const at = new kakao.maps.LatLng(+r[0].y, +r[0].x);
    p.at = at; marks(); if (cur === p) { if (pk(p).ok !== 'Y') lotGo(p).then(() => parkUp(p)); if (pin) pin.setPosition(at); goTo(at, Math.min(4, map.getLevel())); }
  });
}
function mark(p, move) {
  if (!map) return; if (pin) { pin.setMap(null); pin = null; } if (!p) return marks();
  const k = kakao.maps, at = spot(p), el = document.createElement('div'); el.className = 'pin'; el.innerHTML = `<b>${esc(p.n)}</b><i></i>`;
  pin = new k.CustomOverlay({ position: at, content: el, yAnchor: 1.55, zIndex: 9 }); pin.setMap(map);
  if (move && (p.y || p.at)) goTo(at, Math.min(4, map.getLevel())); marks(); exact(p);
}
function fit(a) {
  if (nav) compassOff(); follow = false; locBtn();
  a = a.filter(p => p.y); if (!map || !a.length) return; const k = kakao.maps, b = new k.LatLngBounds(); a.forEach(p => b.extend(new k.LatLng(p.y, p.x)));
  if (a.length === 1) goTo(new k.LatLng(a[0].y, a[0].x), 4); else map.setBounds(b, 130, 74, WIDE.matches ? 40 : Math.max(40, sheet.offsetHeight - offY - 20), 74);
}
function start() {
  const k = kakao.maps, v0 = LS.get('view', null), v = v0 && v0.y > 32 && v0.y < 39.5 && v0.x > 123 && v0.x < 133 && v0.l > 0 ? v0 : null; map = new k.Map($('#map'), { center: new k.LatLng(v ? v.y : 36.25, v ? v.x : 127.85), level: v ? v.l : 13 });
  map.setMaxLevel(13); map.setCopyrightPosition(k.CopyrightPosition.BOTTOMLEFT, true);
  let t; k.event.addListener(map, 'idle', () => { $('#map').classList.remove('zm'); marks(); clearTimeout(t); t = setTimeout(() => { const c = map.getCenter(); LS.set('view', { y: +c.getLat().toFixed(5), x: +c.getLng().toFixed(5), l: map.getLevel() }); if (!cur && !only) draw(); }, 120); });
  for (const [n, g] of [['wheel', hand], ['touchstart', e => { if (e.touches.length > 1) hand(); }], ['dblclick', hand]]) $('#map').addEventListener(n, g, { passive: true, capture: true });
  k.event.addListener(map, 'dragstart', () => { hand(); if (follow) { follow = false; locBtn(); } if (only && !cur && !crs) { only = null; } });
  let tapT = 0; const calm = () => clearTimeout(tapT);   // 두 번 탭 · 두 손가락 확대는 '지도 누름'이 아님
  let px = 0, py = 0, pt = 0; $('#map').addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; }, true);
  k.event.addListener(map, 'click', () => { calm(); if (Date.now() - pt < 420) return; const h = hitMark(px, py); if (h) { pt = Date.now(); return tapMark(h); } const lv = map.getLevel(); tapT = setTimeout(() => { if (map.getLevel() !== lv) return; if (rt) { if (!WIDE.matches) setSnap(snap === 'peek' ? 'half' : 'peek'); } else if (cur) closeP(); else if (!WIDE.matches) setSnap('peek'); }, 320); });
  k.event.addListener(map, 'dblclick', calm); k.event.addListener(map, 'zoom_start', () => { calm(); $('#map').classList.add('zm'); }); k.event.addListener(map, 'dragstart', calm);
  k.event.addListener(map, 'zoom_changed', () => setTimeout(() => line.forEach(l => { l.setMap(null); l.setMap(map); }), 60));   // 아이폰: 확대한 뒤 선을 다시 그림
  pins(); if (!v) goTo(map.getCenter());
}
function town(name, big, all) { // 동네 이름이면 그 동네 가게들 — big = 시 · 군 · 구 · 도 (중구 · 경주 · 대구), 아니면 동 · 읍 · 면과 '구' 를 뺀 이름 (성수동 · 송도 · 마포)
  const s = name.replace(/\s/g, ''), b = s.replace(/(특별자치시|특별자치도|특별시|광역시|시|도)$/, ''), c = map.getCenter(), o = me || { y: c.getLat(), x: c.getLng() }; let best = [], top = 0; if (s.length < 2) return best;
  const w = (t, n) => big ? (n > 1 && t === s || n === 4 && t === b ? 1000 : n > 1 && (t === s + '시' || t === s + '군') ? 1 : 0) : n === 1 && t === s ? 1000 : n === 1 && [...'동읍면'].some(c => t === s + c) || n === 2 && t === s + '구' ? 1 : 0;
  for (let n = 4; n; n--) {
    const G = new Map(); for (const p of P) { if (!all && cat !== 'fav' && !inCat(p)) continue; const [k, t] = region(p, n), v = w(t, n); if (!v) continue; const g = G.get(k); if (g) g.L.push(p); else G.set(k, { v, L: [p] }); }
    for (const { v, L } of G.values()) { const k = L.length, x = v * k / (1 + dist(o, { y: L.reduce((a, p) => a + p.y, 0) / k, x: L.reduce((a, p) => a + p.x, 0) / k }) / 40000); if (x > top) { top = x; best = L; } }   // 여러 곳이면 가깝고 많은 쪽
  }
  return best;
}
function few(a) { // '공원' · '동물병원' 처럼 전국에 아주 많은 말은 가까운 12곳만 화면에 맞춤
  const c = center(), o = map.getLevel() < 10 && !(me && dist(me, c) < 60000) ? c : me; return a.length > 40 && o ? a.map(p => [dist(o, p), p]).sort((x, y) => x[0] - y[0]).slice(0, 12).map(x => x[1]) : a;
}
async function place(a) { // 검색한 이름 근처로: 시 · 군 · 구 → 역 → 동네 → 명소 · 도로 (카카오의 첫 결과를 그냥 쓰면 '신촌' → 안산자락길, '판교' → 운중천)
  // a = 검색 단추로 왔을 때 이미 찾은 곳들: 가게 이름(몰리스 · 말티즈)이면 엉뚱한 데로 옮기지 않음 · '근처로 옮기기' 를 직접 누르면 a 없이 와서 무엇이든 찾아감
  if (!map || !kakao.maps.services) return; const s = q, S = kakao.maps.services, n = norm(s), rail = n.length > 2 && /역$/.test(n), b = rail ? n.slice(0, -1) : n;
  const show = L => { setQ(''); fit(L); $('#q').blur(); toast(`‘${s}’ 근처예요`); }, city = rail ? [] : town(s, 1); if (city.length) return show(city);
  const wait = f => new Promise(r => { setTimeout(() => r([]), 5000); f((a, st) => r(st === S.Status.OK ? a : [])); }), ask = (w, o) => wait(r => new S.Places().keywordSearch(w, r, o));
  const [line, spot, road] = await Promise.all([ask(b + '역', { category_group_code: 'SW8' }), ask(s, { location: map.getCenter() }), wait(r => new S.Geocoder().addressSearch(s, r))]); if (q !== s) return;
  const rank = p => { const t = norm(p.place_name || ''), k = p.category_group_code; return k === 'SW8' && t.startsWith(b + '역') ? 0 : /^(SW8|AT4|CT1|SC4)$/.test(k) && t.startsWith(b) ? 1 : p.address_type ? 2 : 3; }, r = [...line.filter(p => rank(p) < 2), ...spot, ...road].sort((x, y) => rank(x) - rank(y))[0], v = r ? rank(r) : 9;
  const L = rail ? [] : town(s), near = v ? -1 : P.filter(p => (cat === 'fav' || inCat(p)) && dist(p, { y: +r.y, x: +r.x }) < 1200).length, none = !L.length && v > 2;   // '송도' 처럼 역(송도역)보다 동네(송도동)에 가게가 훨씬 많으면 동네로
  if (a && a.length && v && (none || a.some(p => norm(p.n).includes(n)))) return fit(few(a)); if (a && none) return;
  if (L.length && (v || L.length >= 3 * Math.max(near, 1))) return show(L); if (!r) { const A = rail ? [] : town(s, 0, 1); return A.length ? show(A) : toast(`‘${s}’ 위치를 못 찾았어요`); }
  setQ(''); goTo(new kakao.maps.LatLng(+r.y, +r.x), 5); $('#q').blur(); toast(`‘${s}’ 근처예요`);
}

/* ───────── 내 위치 ───────── */
function askPlay(exact) { // exact = 산책: ‘대략적인 위치’만 허용한 사람에게 ‘정확한 위치’ 창 / 플레이 스토어 앱: 권한 창을 앱이 직접 띄움 (petmap://locate) → 창이 닫히면 이어서 · 안내 창을 닫으며 기록을 되돌리는 중이면 끝난 뒤에 (겹치면 권한 창이 안 열릴 수 있음)
  return new Promise(ok => { let t = 0; const go = () => { clearTimeout(t); removeEventListener('focus', go); setTimeout(ok, 250); }, fire = () => {
    if (going) return setTimeout(fire, 60); addEventListener('blur', () => addEventListener('focus', go), { once: true }); t = setTimeout(go, 60000); setTimeout(() => { if (document.hasFocus()) go(); }, 2500); location.href = `intent://locate${exact ? '?exact=1' : ''}#Intent;scheme=petmap;package=io.github.gmlrms1016.petmap;end`;
  }; setTimeout(fire, 80); });
}
function hear(ok, no) { // 위치 계속 받기 — 신호가 한 번 끊긴 뒤 폰이 영영 조용한 일이 있어서(안드로이드 앱에서 확인), 35초 넘게 소식이 없으면 새로 물어봄
  const g = navigator.geolocation; let w, t; const on = () => { t = Date.now(); w = g.watchPosition(r => { t = Date.now(); ok(r); }, no, { enableHighAccuracy: true, maximumAge: 2000, timeout: 30000 }); };
  on(); const I = setInterval(() => { if (!document.hidden && Date.now() - t > 35000) { g.clearWatch(w); on(); } }, 5000); return () => { clearInterval(I); g.clearWatch(w); };
}
const touched = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;   // 켠 뒤 화면을 한 번이라도 눌렀는지
let geoYes = null; function askTap() { // 앱: 바로 가기로 막 켜서 아직 아무것도 안 누른 화면 — 이때 권한 창을 저절로 열면 크롬이 ‘다른 앱으로 넘겨주고 끝난 화면’ 으로 보고 앱을 뒤로 보내 버림 → 단추를 보여 주고, 누르면 그때 엶
  return new Promise(ok => { let y = false; geoYes = () => { y = true; $('#dlg').close(); }; dlg(`<h2>위치를 켜면 가까운 곳부터 보여요</h2><p>아래 단추를 누르면 위치를 써도 되는지 폰이 물어봐요.</p><button type="button" class="big" data-do="geo">${ic('locate')} 위치 켜기</button><p>위치를 안 켜도 동네나 역 이름으로 찾을 수 있어요.</p>`, 'f'); $('#dlg').addEventListener('close', () => { geoYes = null; ok(y); }, { once: true }); });
}
async function locate(quiet, keep) { // keep = 길찾기 때문에 내 위치만 필요할 때 (보던 지도 · 코스는 그대로)
  let ask = PLAY && !quiet; if (ask && touched() && !LS.get('geo', 0)) { ask = false; await askPlay(); }
  if (await new Promise(done => locate1(quiet, done, keep, ask)) === 'ask') { if (!touched() && !await askTap()) return; await askPlay(); await new Promise(done => locate1(quiet, done, keep)); }   // 앱: 전에 받은 허용이 풀렸으면(이번만 허용 · 앱을 다시 깖) 권한 창부터 다시
}
const FAKE = location.hostname === 'localhost' && /[?&]me=([\d.]+),([\d.]+)/.exec(location.search);   // 시험용: localhost 에서 ?me=37.5,127.0
function geoOff(more) { // 위치를 거부했을 때 (more = 산책처럼 덧붙일 말)
  LS.set('geo', 0); LS.set('nogeo', 1); last = ''; if (!cur) draw(true); $('#toast').classList.remove('on');   // 방금 뜬 “산책 시작!” 은 내리고 까닭만
  dlg(`<h2>위치 권한이 꺼져 있어요</h2>${more ? `<p>${more}</p>` : ''}${IOS ? '<p>아이폰 <b>설정 → 개인정보 보호 및 보안 → 위치 서비스 → Safari 웹사이트</b>에서 <b>앱을 사용하는 동안</b>으로 바꿔 주세요.</p>' : PLAY ? '<p>폰 <b>설정 → 애플리케이션 → 애견동반 → 권한 → 위치</b>에서 <b>앱 사용 중에만 허용</b>으로 바꿔 주세요.</p>' : '<p>브라우저 설정에서 이 사이트의 위치 권한을 허용해 주세요.</p>'}<p>위치를 안 켜도 동네나 역 이름으로 찾을 수 있어요.</p>`);
}
function locate1(quiet, done, keep, ask) {
  if (!navigator.geolocation) { if (!quiet) toast('이 기기에서는 위치를 쓸 수 없어요'); return done(); }
  const b = $('#locate'), at1 = () => map && map.getCenter().toString() + map.getLevel(), was = at1(); b.classList.add('wait');
  (FAKE ? f => f({ coords: { latitude: +FAKE[1], longitude: +FAKE[2] } }) : (...a) => navigator.geolocation.getCurrentPosition(...a))(r => {
    b.classList.remove('wait'); const at0 = { y: r.coords.latitude, x: r.coords.longitude };
    LS.set('geo', 1); if (P.length && P.every(p => dist(at0, p) > 60000)) { if (!quiet) toast('지금 있는 곳 근처에는 아직 없어요'); return done(); }
    b.classList.add('on'); me = at0; meT = Date.now(); const stay = keep || quiet && (cur || crs || q || only || at1() !== was); if (!stay) out(); LS.set('nogeo', 0); weather();
    if (map) { const at = meAt(r.coords); if (!stay) goTo(at, 5); }
    if (cur && !rt) detail(cur); else if (!cur) draw(); done();
  }, e => {
    b.classList.remove('wait'); if (e.code === 1) LS.set('geo', 0); if (e.code === 1 && ask) return done('ask'); done(); if (quiet) return;
    if (e.code === 1) geoOff(); else toast('위치를 못 찾았어요. 잠시 뒤에 다시 눌러 주세요');
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: quiet ? 60000 : 5000 });
}

/* ───────── 나침반 모드 — 현위치 단추를 한 번 더 누르면 폰이 보는 쪽이 위로 오게 지도를 돌림 ─────────
   카카오 지도에는 회전이 없어서, 지도를 화면보다 크게 깔고 지도 층만 돌림 (핀 · 이름은 바로 세우고, 카카오 로고는 돌리지 않음) */
let follow = false, nav = null, meT = 0;
const headOf = e => { // 폰 위쪽이 가리키는 방향 (북 0 · 동 90)
  let h = typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0 ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha + (Math.abs(e.beta) > 90 ? 180 : 0) : null;
  return h === null ? null : (h + ((screen.orientation && screen.orientation.angle) || 0) + 360) % 360;
};
function turnLay() { // 돌려도 귀퉁이가 비지 않게 정사각형으로 크게 · 나는 보이는 지도 가운데
  const M = $('#map'), W = innerWidth, x = WIDE.matches ? 400 + (W - 400) / 2 : W / 2, bot = WIDE.matches ? innerHeight : innerHeight - (sheet.offsetHeight - snaps()[snap === 'full' ? 'half' : snap]), top = WIDE.matches ? 0 : 118, y = (top + bot) / 2, r = Math.ceil(Math.hypot(W - Math.min(x, W - x), Math.max(y, bot - y))) + 24;
  Object.assign(M.style, { left: x - r + 'px', top: y - r + 'px', right: 'auto', bottom: 'auto', width: 2 * r + 'px', height: 2 * r + 'px' }); map.relayout(); map.setCenter(new kakao.maps.LatLng(me.y, me.x));
  const k = M.children[1]; if (k) Object.assign(k.style, { left: r - x + (WIDE.matches ? 400 : 0) + 'px', bottom: r - (bot - y) + 4 + 'px' });
}
function spin(h) { if (!nav || h === null) return; const d = ((h - nav.h + 540) % 360) - 180; nav.h += nav.n++ ? d * .22 : d; if (!nav.f) nav.f = requestAnimationFrame(() => { if (!nav) return; nav.f = 0; $('#map').style.setProperty('--hd', nav.h.toFixed(1)); if (Math.abs(nav.h - laid) > 20) marks(); }); }
function meAt(c) { // 파란 점을 그 자리로 (처음이면 만듦)
  me = { y: c.latitude, x: c.longitude }; meT = Date.now(); const at = new kakao.maps.LatLng(me.y, me.x); if (meDot) { meDot.setPosition(at); return at; }
  const e = document.createElement('div'); e.className = 'me'; meDot = new kakao.maps.CustomOverlay({ position: at, content: e, zIndex: 8, xAnchor: .5, yAnchor: .5 }); meDot.setMap(map); $('#locate').classList.add('on'); return at;
}
async function compass() {
  const D = window.DeviceOrientationEvent; if (!D) return toast('이 기기는 방향을 알려 주지 않아요');
  if (D.requestPermission) { let ok = ''; try { ok = await D.requestPermission(); } catch { } if (ok !== 'granted') return dlg('<h2>방향을 쓸 수 없어요</h2><p>폰이 보는 방향을 알려면 <b>동작 및 방향 접근</b>을 허용해야 해요. 앱을 완전히 껐다 켠 뒤 다시 누르고 <b>허용</b>을 골라 주세요.</p>'); }
  const M = $('#map'), on = e => { const h = headOf(e); if (h !== null) { nav && (nav.ok = 1); spin(h); } };
  nav = { h: 0, n: 0, ok: 0, f: 0, off: [] }; M.classList.add('turn'); M.style.setProperty('--hd', 0); map.setDraggable(false); map.setZoomable(false); turnLay();
  const add = (t, n, f, o) => { t.addEventListener(n, f, o); nav.off.push(() => t.removeEventListener(n, f, o)); };
  add(window, 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', on);
  if (!FAKE) nav.off.push(hear(r => { if (nav) map.setCenter(meAt(r.coords)); }, () => { }));
  let t0 = null; const gap = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);   // 한 손가락으로 밀면 북쪽 위로 돌아가고, 두 손가락은 확대
  add(M, 'touchstart', e => { t0 = e.touches.length > 1 ? { g: gap(e.touches) } : { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  add(M, 'touchmove', e => { if (!t0) return; if (t0.g && e.touches.length > 1) { const k = gap(e.touches) / t0.g; if (k > 1.4 || k < .7) { map.setLevel(Math.min(9, Math.max(1, map.getLevel() + (k > 1 ? -1 : 1)))); map.setCenter(new kakao.maps.LatLng(me.y, me.x)); t0.g = gap(e.touches); } } else if (!t0.g && Math.hypot(e.touches[0].clientX - t0.x, e.touches[0].clientY - t0.y) > 14) compassOff(); }, { passive: true });
  locBtn(); if (map.getLevel() > 3) map.setLevel(3); map.setCenter(new kakao.maps.LatLng(me.y, me.x)); const fh = FAKE && /[?&]hd=(\d+)/.exec(location.search); if (fh) { nav.ok = 1; const go = n => { if (nav && n) { spin(+fh[1]); setTimeout(go, 30, n - 1); } }; go(40); }   // 시험용 방향 (localhost 만)
  const mine = nav; setTimeout(() => { if (nav === mine && !nav.ok) { compassOff(); toast('이 기기는 방향을 알려 주지 않아요'); } }, 2500);
}
function compassOff() {
  if (!nav) return; const M = $('#map'); nav.off.forEach(f => f()); cancelAnimationFrame(nav.f); nav = null; M.classList.remove('turn'); for (const k of ['left', 'top', 'right', 'bottom', 'width', 'height']) M.style[k] = ''; const l = M.children[1]; if (l) { l.style.left = '0px'; l.style.bottom = '0px'; }
  map.setDraggable(true); map.setZoomable(true); map.relayout(); goTo(new kakao.maps.LatLng(me.y, me.x)); follow = true; locBtn();
}
function locBtn() { const b = $('#locate'); $('#locate span').innerHTML = ic(nav ? 'compass' : 'locate'); b.classList.toggle('turn', !!nav); b.setAttribute('aria-label', nav ? '북쪽이 위로 오게 되돌리기' : follow ? '한 번 더 누르면 내가 보는 방향으로 지도 돌리기' : '내 위치로 이동'); }

/* ───────── 안내 창 ───────── */
function dlg(h, c) { $('#dlgbody').innerHTML = h; const d = $('#dlg'); d.className = c || ''; $('#dlgx').textContent = '닫기'; if (!d.open) d.showModal(); $('#dlgbody').focus({ preventScroll: true }); d.scrollTop = 0; sync(); }
const HOW = () => KT ? `<h2>${IOS ? '사파리' : '크롬'}에서 열기</h2><ol>${IOS ? '<li>카카오톡 화면의 <b>공유</b> 버튼을 눌러요.</li><li><b>사파리(Safari)</b>를 골라요.</li>' : '<li>화면 오른쪽 아래 <b>⋮</b> 를 눌러요.</li><li><b>다른 브라우저로 열기</b>를 눌러요.</li>'}</ol><p class="sm">카카오톡 안에서 저장한 곳은 브라우저로 옮겨지지 않아요.</p>` : IOS ? '<h2>홈 화면에 추가하기</h2><ol><li>사파리에서 이 화면을 열어요.</li><li>주소창 왼쪽의 <b>≡</b> 를 누르고 <b>공유</b>를 눌러요. (아래에 네모와 화살표 모양 버튼이 보이면 그걸 바로 눌러요.)</li><li><b>더 보기 ∨</b> 를 누르고 <b>홈 화면에 추가</b>를 눌러요.</li><li>오른쪽 위 <b>추가</b>를 누르면 끝이에요.</li></ol>' : '<h2>홈 화면에 추가하기</h2><ol><li>크롬 오른쪽 위 <b>⋮</b> 를 눌러요.</li><li><b>홈 화면에 추가</b>를 눌러요.</li></ol>';
const INFO = () => { const n = f => P.filter(f).length.toLocaleString(); return `<h2>애견동반</h2><div class="grid">${[['dog', 'dog', '우리 강아지'], ['walkui', 'walk', '산책 기록'], ['bak', 'swap', '기록 옮기기'], ...(APP ? [['course', 'course', '오늘의 코스']] : [['how', 'addhome', KT ? '브라우저로 열기' : '홈 화면에 추가']])].map(([d, i, n]) => `<button type="button" data-do="${d}"><span class="em">${ic(i)}</span>${n}</button>`).join('')}</div><p>강아지랑 같이 들어갈 수 있는 곳을 모은 지도예요. <b>전국</b>을 볼 수 있어요.</p><p>먹는 곳 <b>${n(p => EAT.includes(p.c))}곳</b> · 숙소 <b>${n(p => p.c === 'h')}곳</b> · 나들이 <b>${n(p => p.c === 'o')}곳</b> · 동물병원 · 동물약국 · 용품샵까지 모두 <b>2만여 곳</b></p>
<h3>이렇게 봐 주세요</h3><ul><li><b>식약처 등록</b>: 사장님이 구청 · 시청에 반려동물 동반 음식점으로 등록한 곳이에요.</li><li><b>개모차 · 이동장</b>: 강아지를 태우거나 넣으면 들어갈 수 있는 곳이에요.</li><li>조건이 바뀌었을 수 있으니 처음 가는 곳은 미리 확인하는 게 좋아요.</li></ul>
<h3>자료</h3><p>정부 기관이 만든 앱이 아니고, 공개된 자료를 모아 보여 줘요.</p><ul><li>식품의약품안전처 식품안전나라 「반려동물 동반출입 음식점」 (${day(DAY)} 명단)</li><li>한국관광공사 「반려동물 동반여행 서비스」</li><li>행정안전부 「착한가격업소」 — ‘반려동물 동반’ 으로 적힌 식당 · 카페와 대표 메뉴</li><li>한국문화정보원 「전국 반려동물 동반 가능 문화시설 위치 데이터」 — 펜션 · 공원 · 박물관, 병원 · 약국 영업시간</li><li>음식점 · 카페 영업시간: 한국관광공사 대한민국 구석구석, 서울관광재단, 대구푸드</li><li>위치 · 업종 · 병원 · 약국 · 용품샵: 소상공인시장진흥공단 상가정보, 서울 열린데이터광장 음식점 인허가</li><li>주차: 가게 홈페이지 등 공개된 글, 한국관광공사, 한국문화정보원 (2022.11), 행정안전부 착한가격업소, 지방자치단체 자료, 국토교통부 건축물대장 (2026.11)</li><li>근처 주차장 요금: 전국주차장정보표준데이터 (2026)</li><li>지도 · 전화 · 근처 주차장: 카카오맵</li><li>앱 안 길찾기: © OpenStreetMap 기여자</li><li>산책 날씨: MET Norway (노르웨이 기상청)</li></ul>
${SHP ? `<h3>가 봤어요 함께 나누기</h3><div id="shi">${SHI()}</div>` : ''}
<h3>내 정보</h3><p>내 위치는 이 앱이 따로 모으지 않아요. 저장 · 방문 · 산책 기록, 강아지 정보와 사진은 이 폰에${SHP ? ' 있어요. ‘가 봤어요 함께 나누기’를 켜면 답한 가게 · 고른 답 · 날짜만 다른 분들에게도 보여요.' : '만 있어요.'}${AND ? ' 앱을 지워도 크롬에 남을 수 있어요.' : IOS && !APP ? ' 사파리로만 쓰면 한동안 안 열었을 때 지워질 수 있으니 홈 화면에 추가해 주세요.' : ' 앱을 지우면 같이 지워져요.'}</p><p><a class="lk" style="margin:0;padding:0" href="privacy.html">개인정보처리방침</a></p><p class="sm">버전 ${VER}</p>`; };
$('#dlgx').onclick = () => $('#dlg').close(); $('#dlg').onclick = e => { if (e.target === $('#dlg')) $('#dlg').close(); };
$('#info').onclick = () => dlg(INFO());

for (const [k, i] of [['clear', 'close'], ['info', 'info'], ['snapbtn', 'up']]) $('#' + k).innerHTML = ic(i); $('#locate span').innerHTML = ic('locate');

/* ───────── 누르기 ───────── */
function setQ(s) { q = norm(s) ? s.trim() : ''; deepQ = ''; asked(q).forEach(need); if ($('#q').value.trim() !== q) $('#q').value = s; $('#clear').hidden = !s; out(); more = 40; if (cur) closeP(); pins(); draw(); }
function chips() {
  const L = [...CHIPS]; if (!L.includes(cat) && cat !== 'fav') L.unshift(cat); L.push('fav');
  $('#chips').innerHTML = `<button type="button" data-all aria-label="종류 전체 보기">${ic('grid')}</button><button type="button" data-flt aria-label="조건 고르기${fn() ? `, ${fn()}개 켜짐` : ''}" aria-pressed="${!!fn()}">${ic('filter')}${fn() || ''}</button>` + L.map(k => `<button type="button" data-cat="${k}" aria-pressed="${k === cat}">${ic(CAT1[k][1])}${CAT1[k][2].replace(' 전체', '')}</button>`).join('');
  const on = $('#chips [data-cat][aria-pressed=true]'), c = $('#chips'); if (on && !WIDE.matches) c.scrollTo({ left: on.offsetLeft - (c.offsetWidth - on.offsetWidth) / 2, behavior: map ? 'smooth' : 'auto' });
}
function pick(k) { if (k !== cat) FLT.delete('open'); cat = k; LS.set('cat', cat); need(cat); out(); more = 40; if (cur) closeP(); chips(); pins(); draw(); if (snap === 'peek') setSnap('half'); if (cat === 'fav' && !q) { const a = hits(); if (a.length) fit(a); } }
const GRID = () => '<h2>무엇을 찾아요?</h2>' + CATS.map(([t, L]) => `<h3>${t}</h3><div class="grid">${L.map(([k, i, n]) => `<button type="button" data-pick="${k}" aria-pressed="${k === cat}"><span class="em">${ic(i)}</span>${n}</button>`).join('')}</div>`).join('');
$('#dlgbody').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { $('#dlg').close(); pick(b.dataset.pick); } });
$('#chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('all' in b.dataset) dlg(GRID()); else if ('flt' in b.dataset) { dlg(FLTUI(), 'f'); $('#dlgx').textContent = `${shown().length.toLocaleString()}곳 보기`; } else pick(b.dataset.cat); };
let qt; $('#q').oninput = e => { clearTimeout(qt); const s = e.target.value; $('#clear').hidden = !s; qt = setTimeout(() => setQ(s), 220); };
$('#q').onfocus = () => { if (!WIDE.matches) setSnap('full'); if (!q && !cur && !only) { last = ''; draw(); } };
$('#clear').onclick = () => { setQ(''); $('#q').focus(); };
$('#search').onsubmit = async e => { e.preventDefault(); clearTimeout(qt); setQ($('#q').value); $('#q').blur(); if (!q) return; recent('qs', q, 8); if (!WIDE.matches) setSnap('half'); const s = q; await Promise.all(asked(s).map(need)); if (q !== s) return;
  const a = hits().filter(p => p.y), far = k => { let lo = 1e9, hi = -1e9; for (const p of a) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); } return hi - lo > .45; }; if (!a.length || far('y') || far('x')) place(a); else fit(a); };   // 주소에 '신촌' 이 든 전국 9곳이 아니라 신촌으로
$('#locate').onclick = async () => { hand(); if (nav) return compassOff(); if (follow && me && map) return compass(); await locate(false); if (me && map && !nav) { follow = true; locBtn(); if (!LS.get('turntip', 0)) { LS.set('turntip', 1); toast('한 번 더 누르면 내가 보는 방향으로 지도가 돌아요'); } } };
$('#body').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) return openP(d.go);
  if (d.fav) { if (fav[d.fav]) delete fav[d.fav]; else fav[d.fav] = 1; const kept = LS.set('fav', fav), on = !!fav[d.fav]; b.setAttribute('aria-pressed', on); b.innerHTML = ic(on ? 'starf' : 'star') + (b.classList.contains('star') ? '' : on ? ' 저장됨' : ' 저장'); last = ''; if (cat === 'fav') { pins(); if (!cur) draw(true); } if (kept) toast(on ? '저장했어요' : '저장을 지웠어요'); return; }
  if (d.rt) return route(d.rt);
  if (d.nv) return naver(rt && rtTo || cur, d.nv);
  if (d.lot) { const x = near0[d.lot]; if (!x) return; backY = [$('#body').scrollTop, snap]; return route('car', { ...cur, n: x.n, y: x.y, x: x.x, ds: x.d, f: x.f, q: 0, at: null, c: 'r' }); }
  if (d.vi) { const o = seen[cur.id]; if (o && o.r === d.vi) delete seen[cur.id]; else seen[cur.id] = { r: d.vi, t: new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), m: o ? o.m : '' }; LS.set('seen', seen); shTell(cur.id); const y = $('#body').scrollTop; detail(cur); $('#body').scrollTop = y; last = ''; return; }
  switch (d.act) {
    case 'deep': { const s = q; b.disabled = true; await Promise.all([...FAR].map(need)); if (q !== s) return; deepQ = q; last = ''; pins(); draw(); const a = hits(); if (a.length) fit(a.slice(0, 60)); return; }
    case 'more': more += 60; return draw(true);
    case 'how': return addHome();
    case 'tipx': LS.set('tip', 1); last = ''; return draw(true);
    case 'place': return place();
    case 'delpic': return delPhoto(cur.id);
    case 'locate': return $('#locate').click();
    case 'follow': if (!nav) { if (snap === 'full') setSnap('half'); await compass(); } return;
    case 'all': out(); pins(); return draw();
    case 'near': { const c = me || center(), a = hits().map(p => [dist(c, p), p]).sort((m, n) => m[0] - n[0]); if (a.length) { fit(a.slice(0, 1).map(x => x[1])); openP(a[0][1].id); from0 = null; } return; }
    case 'copy': try { await navigator.clipboard.writeText(cur.a + (cur.l ? ' ' + cur.l : '')); toast('주소를 복사했어요'); } catch { toast(cur.a); } return;
    case 'share': { const s = { title: cur.n, text: `${cur.n} — 강아지랑 갈 수 있는 ${CAT[cur.c].n}\n${cur.a}${pk(cur).ok === 'Y' ? '\n' + pkTag(pk(cur)) : ''}`, url: url(cur) }; if (navigator.share) { try { await navigator.share(s); } catch { } } else { try { await navigator.clipboard.writeText(s.text + '\n' + s.url); toast('링크를 복사했어요'); } catch { toast(s.url); } } }
  }
};
$('#body').addEventListener('change', e => {
  if (e.target.id === 'pic' && cur && e.target.files[0]) return putPhoto(cur.id, e.target.files[0]); if (e.target.id === 'memo' && cur && seen[cur.id]) { seen[cur.id].m = e.target.value.trim(); if (LS.set('seen', seen)) toast('메모를 저장했어요'); } });
$('#body').addEventListener('input', e => { if (e.target.id === 'memo' && cur && seen[cur.id]) { seen[cur.id].m = e.target.value.trim(); LS.set('seen', seen); } });   // 적다가 뒤로 가도 남게
$('#title').onclick = e => { const b = e.target.closest('#back'); if (!b) return; if ('rtx' in b.dataset) rtBack(); else closeP('back'); };
$('#body').addEventListener('error', e => { if (e.target.tagName === 'IMG') { const f = e.target.closest('figure'); if (f) f.remove(); else e.target.remove(); } }, true);

/* 켜 둔 앱으로 돌아왔을 때 새 버전이 있으면 새로 엶 (가게 · 찾기 · 코스 · 산책 · 적는 중일 때는 그대로) */
let hid = 0, booted = false;                                 // booted = 처음 켜기가 끝났는지
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { hid = Date.now(); return; }
  const busy = () => cur || q || crs || wk || $('#dlg').open; if (!hid || Date.now() - hid < 60000 || busy()) return;
  try { const v = ((await (await fetch('sw.js', { cache: 'no-store' })).text()).match(/petmap-([\d.]+)/) || [])[1]; if (v && v !== VER && !busy()) location.reload(); } catch { }
});

/* ───────── 3.0 우리 강아지 · 조건 · 영업시간 · 날씨 · 코스 · 산책 · 최근 본 곳 · 기록 옮기기 (모두 이 폰에만 저장) ───────── */
const nm = () => my && my.n || '우리 강아지', jo = (s, a, b) => { const c = s.charCodeAt(s.length - 1); return s + (c >= 0xAC00 && c < 0xD7A4 && (c - 0xAC00) % 28 ? a : b); };   // 콩이는 · 별은
const ymd = d => String(d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate()), iso = d => ymd(d).replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3');
const limit = s => { // '10kg 이하' → { kg, u: 미만 } · '소형까지' → { g: 대략 몇 kg } · 애매하면 { ask }
  if (!s) return null; const m = s.match(/(\d+)\s*kg/i); if (m) return { kg: +m[1], u: /미만/.test(s), room: /^객실/.test(s), box: /^이동장까지/.test(s) }; if (/이동장에/.test(s)) return { g: 8 };
  return /^대형견은/.test(s) ? { ask: 1, from: 15 } : /^(소형\/대형|중형\/대형|미리)/.test(s) ? { ask: 1 } : /중|대형견 안/.test(s) ? { g: 25 } : /소형/.test(s) ? { g: 10 } : { ask: 1 };
};
function fits(p) { // 우리 강아지가 들어갈 수 있는지 → [ok · cart · ask · no, 말] · 강아지를 안 적었거나 병원 · 약국이면 null
  if (!my || CARE[p.c]) return null; const w = p.w || {}, s = limit(w.sz), k = my.kg;
  if (s && k && (s.kg ? !s.room && (s.u ? k >= s.kg : k > s.kg) : s.g && k > s.g)) return ['no', `여기는 ${w.sz} · ${jo(nm(), '은', '는')} ${k}kg`];
  if (w.st === 1 && !my.cart) return ['cart', '개모차나 이동장이 있어야 들어가요'];
  if (s && (s.ask && !(k && k <= s.from) || !k || s.room && k > s.kg || s.box && k > s.kg * .8 || s.g && k > s.g * .8)) return ['ask', /미리/.test(w.sz) ? '크기를 미리 물어보고 가야 해요' : `크기 조건(${w.sz})이 있어요. 전화로 물어보고 가세요`];
  if (w.st > 1 && !(k <= 10)) return ['ask', '안고 있어야 하는 곳이에요. 큰 강아지는 전화로 물어보고 가세요'];
  if (w.st) return ['ok', w.st > 1 ? '안고 있으면 들어가요' : '개모차나 이동장을 챙기면 들어가요'];
  if (w.z1) return ['ok', '일부 구역만 같이 들어가요'];
  if (w.z) return ['ok', /실내|전구역/.test(w.z) ? '안에도 같이 들어가요' : /야외/.test(w.z) ? '야외 자리에 같이 있어요' : '같이 들어가요'];
  if (p.s & 16) return ['ask', '동반 조건이 안 적혀 있어요. 가기 전에 물어보고 가세요'];
  return k >= 10 ? ['ask', '크기 제한이 안 적혀 있어요. 큰 강아지는 전화로 물어보고 가세요'] : ['ok', p.s & 1 && EAT.includes(p.c) ? '식약처에 등록한 강아지 동반 가게예요' : '크기 제한은 안 적혀 있어요'];
}
const FITT = { ok: ['thumb', () => `${jo(nm(), '이랑', '랑')} 갈 수 있어요`], cart: ['stroller', () => '개모차를 챙겨야 해요'], ask: ['phone', () => '물어보고 가면 좋아요'], no: ['no', () => `${jo(nm(), '은', '는')} 못 들어가요`] };
function fitHtml(p) {
  if (CARE[p.c]) return ''; const f = fits(p);
  if (!f) { const n = LS.get('dogtip', 0); if (n > 20) return ''; LS.set('dogtip', n + 1); return `<button type="button" class="fit" data-do="dog">${ic('dog')}<span><b>우리 강아지 등록하기</b>몸무게를 적어 두면 갈 수 있는 곳인지 바로 알려 줘요</span></button>`; }
  return `<div class="fit ${f[0]}">${ic(FITT[f[0]][0])}<span><b>${esc(FITT[f[0]][1]())}</b>${esc(f[1])}</span>${EAT.includes(p.c) && f[0] !== 'no' ? `<button type="button" data-do="pass">${ic('card')}입장 카드</button>` : ''}</div>`;
}

/* 영업시간 글 → 지금 열려 있을지 (조사한 때 기준) · 글을 다 알아들었을 때만 말하고, 아니면 null(모름) */
const DW = '일월화수목금토', LUN = { 설: ['20270207', '20270206', '20270208', '20270209'], 추석: ['20270915', '20270914', '20270916'] }, HOL = new Set('20261225 20270101 20270206 20270207 20270208 20270209 20270301 20270501 20270503 20270505 20270513 20270606 20270717 20270719 20270815 20270816 20270914 20270915 20270916 20271003 20271004 20271009 20271011 20271225 20271227'.split(' '));
const ring = (a, b, n) => { const o = []; for (let i = a; ; i = (i + 1) % n) { o.push(i); if (i === b) return o; } };
function dows(s) { // '월~금, 일' → [1,2,3,4,5,0] (0 일 ~ 6 토 · 7 공휴일) · 모르는 말이 섞이면 null
  const o = []; for (const t of s.replace(/요일/g, '').replace(/법정\s*공휴일/g, '공휴일').replace(/\s*~\s*/g, '~').split(/[\s,/·()]+/)) {
    const m = t.match(/^([일월화수목금토])~([일월화수목금토])$/);
    if (!t || t === '및') continue; if (t === '매일' || t === '연중무휴') o.push(0, 1, 2, 3, 4, 5, 6, 7); else if (t === '평일' || t === '주중') o.push(1, 2, 3, 4, 5); else if (t === '주말') o.push(6, 0); else if (t === '공휴일') o.push(7);
    else if (m) o.push(...ring(DW.indexOf(m[1]), DW.indexOf(m[2]), 7)); else if (/^[일월화수목금토]+$/.test(t)) o.push(...[...t].map(c => DW.indexOf(c))); else return null;
  } return o;
}
const T1 = String.raw`(\d{1,2}):(\d\d)`, NOPE = /휴무|휴관|휴장|휴업|휴진|요일|평일|주말|공휴일|시즌|절기|봄|여름|가을|겨울|기간|[가-힣]만\s*(?:운영|영업|개장|개방|오픈)|\d|\[/;
function hoursOf(s) { // → [{ m: 달들|null, H: [요일마다 [[여는 분, 닫는 분]…]] }] | null
  if (/오전|오후/.test(s)) return null; s = s.replace(/[∼～–]/g, '~').replace(/(\d{1,2})시(?!간)(?:\s*(\d{1,2})분)?/g, (_, h, m) => `${h}:${(m || '0').padStart(2, '0')}`).replace(/요일/g, '')
    .replace(/~{2,}/g, '~').replace(/(\d{1,2}:\d\d)분/g, '$1').replace(/(\d{1,2}):\s+(?=\d\d(?!\d))/g, '$1:').replace(/([일월화수목금토])\s*:\s*(?=\d)/g, '$1 ').replace(/(^|[^\d:])(\d\d) (\d\d)(?=\s*~)/g, '$1$2:$3').replace(/(\d:\d\d)\.(?=\s*(,|$))/g, '$1').replace(/(^|[\s,])(?:법정\s*)?(?:공휴일|공휴|휴일|공)(?=[\s,])/g, '$1공휴일');   // 원본의 오타: '월~금 : 08:30' · '09 00~' · '토, 공 09:30'
  if (/상시\s*(개방|이용|오픈)|^\s*24\s*시간/.test(s)) return [{ m: null, H: Array(8).fill([[0, 1440]]) }];
  s = s.replace(/\[?\s*(?:춘추기|[하동]절기|[하동]계|여름|겨울)?\s*\(?\s*(\d{1,2})월?\s*~\s*(\d{1,2})월\s*\)?\s*\]?/g, ' ⟦$1-$2⟧ ').replace(/\[?\s*(동절기|동계|겨울철?)\s*\]?/g, ' ⟦12-2?⟧ ').replace(/\[?\s*(하절기|하계|여름철?)\s*\]?/g, ' ⟦6-8?⟧ ')
    .replace(/\(([^()]*)\)?/g, (a, t) => /휴게|브레이크|준비\s*시간|점심/.test(t) ? ' ⟨' + t.replace(/[^\d:~/]+/g, ' ') + '⟩ ' : /마감|라스트|오더|주문|매표|발권/.test(t) ? ' ' : new RegExp(`^\\s*[${DW}]\\s*${T1}\\s*$`).test(t) ? ' ⟪' + t.trim() + '⟫ ' : dows(t) ? ' ' + t + ' ' : a)
    .replace(new RegExp(`·?\\s*준비\\s*시간\\s*(${T1}\\s*~\\s*${T1})`, 'g'), ' ⟨$1⟩ ').replace(new RegExp(`[·/,]?\\s*(?:(?:입장|매표|발권|판매|접수|탑승|주문)[^\\d·\\[\\]/~]*|마지막\\s*주문\\s*|라스트\\s*오더\\s*)${T1}(?:\\s*~\\s*${T1})?`, 'g'), ' ');
  const R = [...s.matchAll(new RegExp(`${T1}\\s*~\\s*(?:익일\\s*|다음\\s*날\\s*)?${T1}((?:\\s*[⟨⟪][^⟩⟫]*[⟩⟫])*)`, 'g'))], O = []; let at = 0, S = null, D = null; if (!R.length) return null;
  const use = m => { S = O.find(x => String(x.m) === String(m)); if (!S) O.push(S = { m, H: Array(8).fill(null), b: Array(8).fill(null) }); D = null; };
  for (const r of R) {
    let g = s.slice(at, r.index); at = r.index + r[0].length; const mm = [...g.matchAll(/⟦(\d+)-(\d+)(\??)⟧/g)].pop(); if (mm) { if (mm[1] > 12 || mm[2] > 12) return null; use(ring(mm[1] - 1, mm[2] - 1, 12)); if (mm[3]) S.v = mm[1] > 9 ? [10, 2] : [3, 4, 8, 9]; g = g.replace(mm[0], ' , '); if (/⟦/.test(g)) return null; } else if (!S) use(null);
    let d = [], any = 0, skip = 0; for (const t of g.split(/\s*[,·/]\s*/)) { if (!t.trim()) continue; any = 1; const x = dows(t); if (x) d.push(...x); else { const y = t.trim(), z = y.match(/^(?:(마지막\s*주?|\d\s*째\s*주?)\s*)?([^\d]*?)\s*(변동|상이|휴진|휴무|휴관|\d|$)/), e = z && z[2] && dows(z[2]); if (!e || !e.length || !z[1] && !z[3]) return null; d = []; for (const i of e) if (/휴/.test(z[3])) S.H[i] = []; else (S.q = S.q || new Set()).add(i); if (z[1]) skip = 1; } }
    if (skip) { D = null; continue; } const all = !any && !D || /매일|연중무휴/.test(g); if (any && !d.length) return null; if (!any) d = D || [0, 1, 2, 3, 4, 5, 6, 7]; D = d;
    const a = r[1] * 60 + +r[2]; let b = r[3] * 60 + +r[4]; if (b <= a) b += 1440; let P = [[a, b]];
    for (const [, t] of (r[5] || '').matchAll(/⟨([^⟩]*)⟩/g)) for (const q of t.matchAll(new RegExp(`${T1}\\s*~\\s*${T1}`, 'g'))) { const x = q[1] * 60 + +q[2], y = q[3] * 60 + +q[4]; P = P.flatMap(([u, v]) => x > u && y < v ? [[u, x], [y, v]] : [[u, v]]); }
    for (const i of new Set(d)) { const K = all ? 'b' : 'H', was = S[K][i] || [], old = was.filter(([u, v]) => v <= a || u >= b); if (!any && was.some(([u, v]) => v > a && u < b && (u !== a || v !== b))) (S.q = S.q || new Set()).add(i); S[K][i] = [...old, ...P]; }
    for (const [, c, h, n] of (r[5] || '').matchAll(new RegExp(`⟪([${DW}])\\s*${T1}⟫`, 'g'))) S.H[DW.indexOf(c)] = [[a, h * 60 + +n]];
  }
  let rest = s.slice(at).replace(/^\s*[/,]\s*$/, ''); const z = rest.match(/^\s*,\s*([^\d]*?)\s*(변동|상이|휴진|휴무|휴관|\d[\d:~\s]*)\s*$/), e = z && dows(z[1]); if (e && e.length) { for (const i of e) if (/휴/.test(z[2])) S.H[i] = []; else (S.q = S.q || new Set()).add(i); rest = ''; }
  if (rest.trim() && (!/^\s*[·※,]/.test(rest) || NOPE.test(rest))) return null;
  return O.map(x => ({ m: x.m, v: x.v, e: !!x.H[7], H: x.H.map((h, i) => x.q && x.q.has(i) ? null : h || x.b[i]) }));   // e = 공휴일 시간이 따로 적힘
}
const NAMED = { 삼일절: '0301', 광복절: '0815', 개천절: '1003', 한글날: '1009', 현충일: '0606', 어린이날: '0505' };
function closedOf(f) { // 쉬는 날 글 → { w 매주, n 몇째 주, s 날짜, k 설 · 추석, m 달, md 매달 며칠, u 모르는 요일, h 공휴일, h1 공휴일 다음 날, x 공휴일이면 여는지, mv 그러면 다음 날 쉬는지, y 연중무휴 } | null
  const F = { w: new Set(), n: [], s: [], k: [], uk: [], m: [], md: [], u: new Set(), h: 0, h1: 0, x: 0, mv: 0, y: 0, op: [] }; f = f.replace(/법정\s+(?=법정|공휴일)/g, '').replace(/법정공휴일/g, '공휴일').replace(/설(날?)\s*·\s*추석/g, '설$1 추석').replace(/3\s*·\s*1절/g, '삼일절'); if (!f.trim()) return F;
  if (/^\s*연중\s*무휴/.test(f)) { F.y = 1; const e = f.match(/단,\s*(설[·,\s]*추석\s*연휴)\s*휴무/); if (/시즌|겨울|여름|절기/.test(f)) return null; if (!e) return F; f = e[1]; } else if (/\[|상이|절기 *매|시즌|성수기|비수기|개화기|무휴|연중휴무|운영중|한달간/.test(f)) return null;
  f = f.replace(/[(※·]?\s*(?:단\s*,?\s*)?[^()※·/,]*(?:공휴일|휴무일|휴일)[^()※·/]*(?:경우|이면|일시|일\s*시|공휴일은|날인)[^()※]*\)?/g, t => { if (/임시공휴일/.test(t)) F.x = 2; else if (/다음|[화수목금토일월]요일\s*휴무/.test(t)) F.x = F.mv = 1; else F.x = /정상|개관|개장|개방|운영|운항|영업|제외/.test(t) ? 1 : 2; return ' '; })
    .replace(/공휴일[\s,]*(?:설날?\s*추석\s*(?:연휴|당일)?\s*)?(?:정상\s*)?(?:운영|개방|개관|개장|영업)/, () => { F.x = 1; return ' '; }).replace(/[^/·※,]*(?:삼일절|광복절|개천절|한글날|현충일|어린이날)[^/·※]*(?:운영|개방|개관|개장|영업)/g, t => { for (const [n, d] of Object.entries(NAMED)) if (t.includes(n)) F.op.push(d); return ' '; });
  f = f.replace(/\(([^()]*)\)/g, (a, t) => /^\s*\d{1,2}월?\s*~\s*\d{1,2}월\s*$/.test(t) ? ' ' + t + ' ' : /(오전|오후|진료실|일부)/.test(t) ? '⟨?⟩' : ' ');
  f = f.replace(/([일월화수목금토])(?:요일)?\s*⟨\?⟩/g, (_, c) => { F.u.add(DW.indexOf(c)); return ' '; }).replace(/신정/g, '1월 1일').replace(/크리스마스|성탄절?/g, '12월 25일').replace(/근로자의\s*날|노동절/g, '5월 1일');
  if (/동절기|겨울/.test(f) && !/(\d{1,2})월?\s*~\s*(\d{1,2})월/.test(f)) { F.cold = 1; f = f.replace(/동절기|겨울철?/g, ' '); } f = f.replace(/동절기|하절기/g, ' ');
  if (/\d{1,2}월?\s*~\s*\d{1,2}월\s*\d/.test(f)) return null; f = f.replace(/(?:매년\s*)?(\d{1,2})월?\s*~\s*(\d{1,2})월/g, (_, a, b) => { F.m.push(...ring(a - 1, b - 1, 12)); return ' '; });
  f = f.replace(/(\d{1,2})월\s*(\d{1,2})일/g, (_, a, b) => { F.s.push(a.padStart(2, '0') + b.padStart(2, '0')); return ' '; }).replace(/(?:매달|매월)\s*(\d{1,2})일/g, (_, a) => { F.md.push(+a); return ' '; });
  for (const n of ['설', '추석']) { const re = n === '설' ? /구정|설날?/ : /추석/; if (!re.test(f)) continue; const L = LUN[n], i = f.search(re), t = f.slice(i).split(/\/|매주|매달|매월|공휴일/)[0]; if (/연휴(?!\s*당일)/.test(t)) F.k.push(...L); else { F.k.push(L[0]); if (new RegExp(`${n}날?\\s*다음\\s*날`).test(f)) F.k.push(L[2]); } }
  if (/명절/.test(f)) { F.k.push(LUN.설[0], LUN.추석[0]); F.uk.push(...LUN.설, ...LUN.추석); } f = f.replace(/(구정|설날?|추석)[\s·,]*((다음\s*날|당일|연휴|명절|3일)[\s·,]*)*/g, ' , ').replace(/연휴|명절/g, ' ');
  f = f.replace(/공휴일\s*다음\s*날/g, () => { F.h1 = 1; return ' '; }).replace(/(주중\s*)?공휴일(\s*당일)?/g, (_, a) => { F.h = a ? 2 : 1; return ' , '; });
  f = f.replace(/요일/g, '').replace(/(첫|둘|셋|넷|다섯)\s*번?째/g, (_, c) => ['첫', '둘', '셋', '넷', '다섯'].indexOf(c) + 1 + '째').replace(/(\d)\s*(?:번째|주째)/g, '$1째').replace(/(\d)\s*~\s*(\d)\s*째/g, (_, a, b) => ring(+a, +b, 9).join(',') + '째');
  const LS = String.raw`((?:[일월화수목금토](?:\s*~\s*[일월화수목금토])?(?=[\s,·/]|$)[\s,·]*)+)`;
  f = f.replace(new RegExp(String.raw`((?:\d\s*째?\s*주?[\s,·]*)*\d\s*째)\s*주?\s*` + LS, 'g'), (_, a, b) => { for (const j of dows(b)) F.n.push([a.match(/\d/g).map(Number), j]); return ' , '; }).replace(new RegExp(String.raw`마지막\s*주?\s*` + LS, 'g'), (_, b) => { for (const j of dows(b)) F.n.push([null, j]); return ' , '; }).replace(new RegExp(String.raw`격주\s*` + LS, 'g'), (_, b) => { dows(b).forEach(j => F.u.add(j)); return ' , '; });
  if (/\d\s*째|격주|마지막/.test(f)) return null; f = f.replace(/월\s*\d\s*회/g, ' ');
  for (const t of f.replace(/\s*~\s*/g, '~').split(/[\s,/·※()]+/)) { const d = /^(주말|평일|주중|[일월화수목금토]+|[일월화수목금토]~[일월화수목금토])$/.test(t) ? dows(t) : null; if (d) d.forEach(j => F.w.add(j)); }
  for (const j of F.u) F.w.delete(j); return F;
}
const hw = p => { const w = !newH(p) && p.w && p.w.o; return [w ? p.w.o : p.o || '', String((w ? p.w.d : p.f) || '')]; };   // [시간 글, 쉬는 날 글]
function week(p) { const [o, f] = hw(p); if (!o) return null; if (p.hk === o) return p.hr; p.hk = o; const S = hoursOf(o), F = S && closedOf(f); return p.hr = S && F ? { S, F } : null; }
function dayOf(W, c, x) { // 그날 여는 시간들 · [] = 쉼 · null = 모름
  const { S, F } = W, k = ymd(x), w = x.getDay(), n = Math.ceil(x.getDate() / 7), last = x.getDate() + 7 > new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(), day = i => new Date(x.getFullYear(), x.getMonth(), x.getDate() - i);
  if (F.s.includes(k.slice(4)) || F.k.includes(k) || F.m.includes(x.getMonth()) || F.md.includes(x.getDate()) || F.n.some(([a, j]) => j === w && (a ? a.includes(n) : last))) return []; if (F.uk.includes(k) || F.u.has(w) || F.cold && [10, 11, 0, 1, 2].includes(x.getMonth())) return null;
  const M = x.getMonth(), s = S.find(z => z.m && z.m.includes(M)) || !S.some(z => z.v && z.v.includes(M)) && S.find(z => !z.m), H = s && s.H; if (!H) return null; const hol = HOL.has(k);
  if (hol) { if (F.op.includes(k.slice(4))) return H[7] || H[w] || H[0]; if (F.h === 1 || F.h === 2 && w % 6) return []; if (F.w.has(w)) return F.x === 1 ? H[7] || H[w] || H[0] : F.x ? null : []; return CARE[c] && !F.y && !s.e ? null : H[7] || H[w]; }   // 병원 · 약국은 공휴일 말이 없으면 모름
  if (F.h1 && HOL.has(ymd(day(1)))) return []; if (F.mv) for (let i = 1; HOL.has(ymd(day(i))); i++) if (F.w.has(day(i).getDay())) return []; return F.w.has(w) ? [] : H[w];
}
function openAt(p, d = new Date()) { // → null(모름) · { on, till } · { on: 0, i: 며칠 뒤, a: 여는 때 } · ask = 이름만 24시 (자료 시간은 닫힘 · 모름)
  const N = p.c === 'v' && /24\s*시/.test(p.n), W = week(p), m = d.getHours() * 60 + d.getMinutes(), at = i => dayOf(W, p.c, new Date(d.getFullYear(), d.getMonth(), d.getDate() + i));
  const r = W && (() => { for (const [, b] of at(-1) || []) if (b > 1440 && m < b - 1440) return { on: 1, till: b - 1440 }; const t = at(0); if (!t) return null; for (const [a, b] of t) if (m >= a && m < b) return { on: 1, till: b, all: b - a >= 1440 }; for (let i = 0; i < 8; i++) { const r = (at(i) || []).filter(x => i || x[0] > m).sort((a, b) => a[0] - b[0])[0]; if (r) return { on: 0, i, a: r[0] }; } return { on: 0 }; })();
  return N && !(r && r.on) ? { on: 1, till: 1440, all: true, ask: 1 } : r;
}
const hm = m => { m %= 1440; const h = Math.floor(m / 60), x = m % 60; return (!h ? '밤 12시' : h < 6 ? `새벽 ${h}시` : h < 12 ? `오전 ${h}시` : h === 12 ? '낮 12시' : h < 18 ? `오후 ${h - 12}시` : h < 21 ? `저녁 ${h - 12}시` : `밤 ${h - 12}시`) + (x ? ` ${x}분` : ''); };
const when = o => o.ask ? '이름은 24시 · 전화 먼저' : o.on ? o.all ? '24시간 열어요' : `${hm(o.till)}까지` : o.a === undefined ? '닫힌 시간' : `닫힌 시간 · ${o.i ? o.i === 1 ? '내일' : DW[(new Date().getDay() + o.i) % 7] + '요일' : '오늘'} ${hm(o.a)}에 열어요`;

/* 조건 고르기 */
const FL = {
  dog: { i: 'dog', n: () => `${jo(nm(), '이', '가')} 못 가는 곳 빼기`, s: () => my ? [my.kg && my.kg + 'kg', my.cart ? '개모차 있음' : '개모차 없음'].filter(Boolean).join(' · ') + ' 기준' : '누르면 몸무게부터 적어요', on: p => !CARE[p.c], ok: p => { const f = fits(p); return !f || f[0] === 'ok' || f[0] === 'ask'; } },
  open: { i: 'clock', n: () => '지금 열려 있을 곳만', s: () => '영업시간을 아는 곳 가운데', on: () => true, ok: (p, d) => { const o = openAt(p, d); return !!o && !!o.on; } },
  in: { i: 'house', n: () => '야외만 되는 곳 빼기', s: () => '안에도 들어가는 곳만', on: p => !CARE[p.c], ok: p => !(p.w && /야외만/.test(p.w.z || '')) },
  cart: { i: 'stroller', n: () => '개모차 없으면 안 되는 곳 빼기', s: () => '걸어서 들어가는 곳만', on: p => !CARE[p.c], ok: p => !(p.w && p.w.st) },
  park: { i: 'park', n: () => '주차 되는 곳만', s: () => '주차된다고 확인된 곳', on: () => true, ok: p => pk(p).ok === 'Y' },
  free: { i: 'park', n: () => '주차 무료인 곳만', s: () => '무료거나 몇 시간은 무료인 곳', on: p => !CARE[p.c], ok: p => /무료|지원/.test(pk(p).free) },
  reg: { i: 'check', n: () => '식약처에 등록한 곳만', s: () => '사장님이 직접 등록한 가게', on: p => EAT.includes(p.c), ok: p => !!(p.s & 1) }
};
const fk = () => FAR.includes(cat) ? ['open', 'park'] : ['dog', 'open', 'in', 'cart', 'park', 'free', ...(cat === 'h' || cat[0] === 'o' ? [] : ['reg'])], fn = () => fk().filter(k => FLT.has(k)).length;
const fl = () => { const K = [...FLT]; if (!K.length) return null; const d = new Date(); return p => K.every(k => !FL[k].on(p) || FL[k].ok(p, d)); };
const FLTUI = () => `<h2>조건 고르기</h2>${fk().map(k => `<button type="button" class="sw" role="switch" aria-checked="${FLT.has(k)}" data-do="flt" data-v="${k}">${ic(FL[k].i)}<span><b>${esc(FL[k].n())}</b><small>${esc(FL[k].s())}</small></span><i></i></button>`).join('')}`;
async function setFlt(k) {
  if (k === 'dog' && !(my && (my.kg || my.cart !== undefined))) { afterDog = () => { FLT.add('dog'); reFlt(); dlg(FLTUI(), 'f'); reFlt(); }; return dlg(DOGF(), 'f'); }
  FLT.has(k) ? FLT.delete(k) : FLT.add(k); if (k === 'open' && FLT.has(k) && !FAR.includes(cat)) await more2(); if (/park|free/.test(k) && FLT.has(k)) await pk2(); reFlt(); const b = $(`#dlgbody [data-v=${k}]`); if (b) b.setAttribute('aria-checked', FLT.has(k));
}
function reFlt() { LS.set('flt', [...FLT]); more = 40; last = ''; chips(); pins(); if (!cur) draw(); if ($('#dlg').open && $('#dlgbody .sw')) $('#dlgx').textContent = `${shown().length.toLocaleString()}곳 보기`; }
async function night() { // 지금 여는 병원 — 이 화면에 없으면 가까운 다섯 곳이 보이게 지도를 옮김
  if (cat === 'v' && FLT.has('open')) { FLT.delete('open'); return reFlt(); } if (cat !== 'v') pick('v'); FLT.add('open'); reFlt(); await need('v'); if (cat === 'v' && !me && !cur) await locate(false);
  if (cat !== 'v' || cur || q) return; reFlt(); if (shown().length) return; const c = me || center(), a = hits().map(p => [dist(c, p), p]).sort((x, y) => x[0] - y[0]).slice(0, 5).map(x => x[1]); if (a.length) { fit(a); toast('가까운 곳에는 없어서 지도를 넓혔어요'); }
}

/* 우리 강아지 · 입장 카드 */
let afterDog = null;
const face = () => { const u = shot.get('#dog'), i = $('#mydog img'); if (i) { i.src = u || 'icon-192.png'; i.classList.toggle('me', !!u); } };
const DOGF = () => `<h2>우리 강아지</h2><p class="sm">적어 두면 갈 수 있는 곳인지 바로 알려 줘요. 이 폰에만 저장돼요.</p>${my ? `<button type="button" class="big" data-do="pass">${ic('card')} 입장할 때 보여 주기</button>` : ''}
<form id="dogf" class="fm"><label class="fp" aria-label="강아지 사진 넣기"><span id="dogpic">${shot.get('#dog') ? `<img src="${esc(shot.get('#dog'))}" alt="">` : ic('camera')}</span>사진<input type="file" id="pdog" accept="image/*" hidden></label>
<label>이름<input name="n" maxlength="10" autocomplete="off" placeholder="예: 콩이" value="${esc(my && my.n || '')}"></label><label>몸무게 (kg)<input name="kg" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="예: 4.5" value="${esc(my && my.kg || '')}"></label>
<p class="lb">개모차나 이동장이 있어요?</p><div class="seg">${[[1, '있어요'], [0, '없어요']].map(([v, t]) => `<button type="button" data-do="seg" data-v="${v}" aria-pressed="${!!my && +!!my.cart === v}">${t}</button>`).join('')}</div>
<label>마지막 예방접종 날짜<input type="date" name="vac" max="${iso(new Date())}" value="${esc(my && my.vac || '')}"></label>
<label class="big w fv">${ic('camera')} <span id="vactxt">예방접종 증명서 ${shot.get('#vac') ? '사진 바꾸기' : '찍어 두기'}</span><input type="file" id="pvac" accept="image/*" hidden></label>
<button class="big">저장</button>${my || shot.get('#dog') || shot.get('#vac') ? `<button type="button" class="lk" style="display:block;margin:10px auto 0" data-do="dogdel">강아지 정보 지우기</button>` : ''}</form>`;
function pass() {
  if (!my) return dlg(DOGF(), 'f'); const d = my.vac, n = d ? Math.floor((Date.now() - new Date(d + 'T00:00')) / 864e5) : -1, old = d && (n > 365 || n < 0), f = shot.get('#dog'), v = shot.get('#vac');
  dlg(`<div class="pass"><p class="pt">강아지 입장 카드</p>${f ? `<img class="pf" src="${esc(f)}" alt="${esc(nm())} 사진">` : `<span class="pf">${ic('dog')}</span>`}<h2>${esc(nm())}</h2><p class="pg">${[my.kg && my.kg + 'kg', my.cart && '개모차 · 이동장 있음'].filter(Boolean).join(' · ') || '&nbsp;'}</p>
  <div class="fit ${d && !old ? 'ok' : 'ask'}">${ic(d && !old ? 'check' : 'info')}<span><b>${d ? `예방접종 ${day(d)}` : '예방접종 날짜를 안 적었어요'}</b>${!d ? '고치기를 눌러 적어 두세요' : n < 0 ? '아직 안 온 날이에요. 날짜를 다시 확인해 주세요' : old ? '1년이 지났어요. 다시 맞을 때인지 병원에 물어보세요' : n < 1 ? '오늘 맞았어요' : `${n}일 전에 맞았어요`}</span></div>
  ${v ? `<img class="pv" src="${esc(v)}" alt="예방접종 증명서 사진">` : '<p class="sm">접종 수첩이나 증명서를 찍어 두면 여기에 같이 보여요.</p>'}<button type="button" class="big w" data-do="dog">${ic('edit')} 고치기</button>
  <p class="sm">2026년 3월부터 강아지가 들어가는 식당은 예방접종을 했는지 확인해야 해요. 이 카드는 보호자가 직접 적은 내용이에요.</p></div>`, 'full'); awake(1);
}
let lock = null, want = 0; async function awake(on) { // 화면이 안 꺼지게 (산책 중 · 입장 카드)
  want = on; if (!navigator.wakeLock) return;
  try { if (on && !lock) { const l = await navigator.wakeLock.request('screen'); if (lock) { l.release(); return; } lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } if (!want && !wk && lock) { const l = lock; lock = null; await l.release(); } } catch { }
}

/* 산책 날씨 — 노르웨이 기상청(MET Norway) · 1km 쯤으로 뭉갠 위치만 보냄 */
const SKY = s => /snow/.test(s) ? 'snow' : /rain|sleet|thunder/.test(s) ? 'rain' : /clear|fair/.test(s) ? /night/.test(s) ? 'moon' : 'sun' : 'cloud';
const SAY = h => /snow|sleet/.test(h.s) ? ['눈이 와요', 1] : h.r >= .2 || /rain/.test(h.s) ? ['비가 와요', 1] : h.t >= 30 ? ['많이 더워요', 1] : h.t >= 26 ? ['더워요', 2] : h.t <= -8 ? ['많이 추워요', 1] : h.t <= 0 ? ['추우니 옷 입혀요', 2] : h.v >= 9 ? ['바람이 세요', 2] : ['산책하기 좋아요', 3];
const wxH = () => wx && me && wx.k === me.y.toFixed(1) + ',' + me.x.toFixed(1) ? wx.h.filter(h => Date.parse(h.d) > Date.now() - 36e5) : [];
let wxT = 0; async function weather() {
  if (!me || Date.now() - wxT < 6e4) return; const k = me.y.toFixed(1) + ',' + me.x.toFixed(1); if (wx && wx.k === k && Date.now() - wx.t < 36e5 && wxH().length > 8) return quick(); wxT = Date.now();
  try { const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${me.y.toFixed(2)}&lon=${me.x.toFixed(2)}`, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw 0; const j = await r.json(); wx = { k, t: Date.now(), h: j.properties.timeseries.filter(s => s.data.next_1_hours).slice(0, 26).map(s => { const a = s.data.instant.details, n = s.data.next_1_hours; return { d: s.time, t: a.air_temperature, v: a.wind_speed, s: n.summary.symbol_code, r: n.details.precipitation_amount || 0 }; }) }; LS.set('wx', wx); quick(); } catch { }
}
const hr = d => { const h = new Date(d).getHours(); return h < 12 ? `오전 ${h || 12}시` : `오후 ${h - 12 || 12}시`; };
function wxui() {
  const H = wxH().slice(0, 15); if (!H.length) return; const g = h => { const k = new Date(h.d).getHours(); return SAY(h)[1] * 10 - Math.abs(h.t - 15) * .4 - h.v * .3 - (k < 7 || k > 21 ? 9 : 0); }; let b = 0; for (let i = 1; i < H.length - 1; i++) if (g(H[i]) + g(H[i + 1]) > g(H[b]) + g(H[b + 1])) b = i;
  const wet = H.find(h => SAY(h)[0].endsWith('와요')), t = H[b].t, tip = t >= 25 ? '아스팔트는 공기보다 훨씬 뜨거워요. 손등을 5초 대 보고 뜨거우면 잔디로 걸어요.' : t <= 0 ? '눈 녹이는 약이 발에 묻을 수 있어요. 다녀오면 발을 닦아 주세요.' : wet ? '비 맞고 오면 발가락 사이까지 잘 말려 주세요.' : '물이랑 배변봉투 챙기고 나가요.';
  dlg(`<h2>오늘 산책 날씨</h2><p class="wb">${ic('walk')}<b>${b ? hr(H[b].d) + '부터' : '지금부터'} ${hr(Date.parse(H[b].d) + 72e5)}까지</b>가 제일 좋아요</p>${wet ? `<p class="wb">${ic(SKY(wet.s))}${wet === H[0] ? '지금' : hr(wet.d) + '쯤'} ${SAY(wet)[0].replace('와요', '올 수 있어요')}</p>` : ''}<div class="wx">${H.map((h, i) => `<div${i === b || i === b + 1 ? ' class="on"' : ''}><small>${i ? hr(h.d).replace('오전 ', '').replace('오후 ', '') : '지금'}</small>${ic(SKY(h.s))}<b>${Math.round(h.t)}°</b><small>${h.r >= .1 ? h.r + 'mm' : '&nbsp;'}</small></div>`).join('')}</div><p>${tip}</p><button type="button" class="big" data-do="walkgo">${ic('play')} 산책 시작</button><p class="sm" style="margin-top:10px">날씨: <a class="lk" style="margin:0;padding:0" href="https://api.met.no/" target="_blank" rel="noopener">MET Norway</a> (CC BY 4.0)</p>`);
}

/* 오늘의 코스 — 걷고 · 먹고 · 쉬고 (모두 강아지랑 가는 곳) */
const out = () => { only = null; if (crs || !rt) { crs = null; clearRoute(); } }, CRN = p => p.c === 'o' || p.c === 'h' ? '걷고' : p.c === 'c' || p.c === 'b' ? '쉬고' : '먹고';
async function course(ids) {
  if (cur) closeP(); let L; if (typeof ids === 'string') { L = [...new Set(ids.split('.'))].map(i => ID.get(i)).filter(Boolean).slice(0, 5); if (!L.length) return; }
  else {
    const c = me && dist(me, center()) < 20000 ? me : center(), F = p => !p.q && !/^(no|cart)$/.test((fits(p) || [])[0]), N = (f, o, r) => P.filter(p => f(p) && F(p)).map(p => [dist(o, p), p]).filter(x => x[0] < r).sort((a, b) => a[0] - b[0]).map(x => x[1]), one = (a, n) => a[Math.floor(Math.random() * Math.min(n, a.length))], was = crs ? crs.L.map(p => p.id).join() : '';
    for (const r of [1500, 3500, 8000, 20000]) { const A = N(p => p.c === 'f', c, r).slice(0, 14).sort(() => Math.random() - .5); for (const f of A) { const k = one(N(p => p.c === 'c' || p.c === 'b', f, 1500), 6); if (!k) continue; const w = one(N(p => p.c === 'o' && /공원|산책|바다|호수|숲|휴양림|놀이터|습지|계곡/.test(p.k), f, 3500), 4), l = [w, f, k].filter(Boolean); if (l.map(p => p.id).join() === was) continue; L = l; break; } if (L) break; }
    if (!L) return toast('이 근처는 코스로 묶을 곳이 모자라요. 지도를 옮기고 다시 눌러 주세요');
  }
  if (nav) compassOff(); if (q) { q = ''; $('#q').value = ''; $('#clear').hidden = true; } clearRoute(); const C = crs = { L }; only = L; more = 40; last = ''; if (!WIDE.matches) setSnap('half'); pins(); fit(L); draw(); $('#body').scrollTop = 0; if (L.length < 2) return;
  const wait = rtAt + 1100 - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait)); if (crs !== C) return; rtAt = Date.now();
  try { const j = await (await fetch(`${window.ROUTE || 'https://routing.openstreetmap.de'}/routed-foot/route/v1/driving/${L.map(p => p.x.toFixed(5) + ',' + p.y.toFixed(5)).join(';')}?overview=full&geometries=geojson`, { signal: AbortSignal.timeout(15000) })).json(); if (crs !== C || j.code !== 'Ok') return; const r = j.routes[0]; Object.assign(C, { s: r.duration, m: r.distance, g: r.legs, p: r.geometry.coordinates }); if (!cur) { crsLine(); last = ''; draw(true); } } catch { }
}
function crsLine() { if (!map || !crs || !crs.p) return; line.forEach(l => l.setMap(null)); line = draw2(crs.p.map(c => [c[1], c[0]]), LINE.foot); }
const draw2 = (p, c) => { const K = kakao.maps, path = p.map(x => new K.LatLng(x[0], x[1])); return [[10, '#fff', 1], [6, c, 2]].map(([w, k, z]) => { const l = new K.Polyline({ path, strokeWeight: w, strokeColor: k, strokeOpacity: 1, zIndex: z }); l.setMap(map); return l; }); };
function drawCrs() {
  const L = crs.L; mineD = !!me && dist(me, L[0]) < 60000; $('#title').innerHTML = `오늘의 코스 <small>${crs.s ? `걸어서 모두 ${mins(crs.s)} · ${km(crs.m)}` : L.length + '곳'}</small>`;
  const h = L.map((p, i) => `${i ? `<p class="leg">${ic('walk')}${crs.g ? `걸어서 ${mins(crs.g[i - 1].duration)} · ${km(crs.g[i - 1].distance)}` : '걸어서 이동'}</p>` : ''}<div class="cs"><p><i>${i + 1}</i>${CRN(p)}</p>${row(mineD ? dist(me, p) : 0, p)}</div>`).join('') + `<div class="bar" style="margin-top:12px"><button type="button" class="big" style="margin:0" data-do="course">${ic('course')} 다른 코스</button><button type="button" class="big w" style="margin:0" data-do="crsshare">${ic('share')} 친구에게 보내기</button></div><button type="button" class="big w" data-act="all">전체 목록으로</button><p class="sm" style="margin:12px 4px 0">길 자료 © OpenStreetMap 기여자 · 가기 전에 영업시간을 확인해 주세요.</p>`;
  if (h !== last) { $('#list').innerHTML = last = h; }
}

/* 산책 기록 — 화면을 켜 둔 동안 걸은 길 */
const walks = () => LS.list('walks').filter(w => w && w.t > 0 && w.m >= 0 && Array.isArray(w.p)), span = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; }, far = m => (m / 1000).toFixed(2) + 'km', wkText = () => wk ? `${span((Date.now() - wk.t) / 1000)} · ${far(wk.m)}` : '';
let wkW = null, wkI = 0, wkL = [], wkS = [], wkA = 0;                // wkA = 앱에서 위치 권한 창을 아직 띄울 수 있는지
function walkOn() { // 이어서 재기 (새로 고침 · 앱을 다시 열었을 때도)
  if (!wk || wkW !== null || !navigator.geolocation) return; awake(1); clearInterval(wkI); wkI = setInterval(() => document.querySelectorAll('.wkt').forEach(e => { e.textContent = wkText(); }), 1000);
  wkW = hear(r => {
    const c = r.coords; if (!wk) return; if (!stuck && LS.get('walk', {}).t !== wk.t) return other(); if (c.accuracy > 45) return vague(c.accuracy); clearTimeout(wkV); wkV = 0; wk.e = 0; const a = { y: c.latitude, x: c.longitude }, b = wk.p[wk.p.length - 1], now = Date.now(); if (map) { const was = me, at = meAt(c); if (follow && !nav && !cur) { goTo(at, was ? 0 : 3); follow = true; locBtn(); } if (!was) { LS.set('geo', 1); LS.set('nogeo', 0); last = ''; if (!cur) draw(true); weather(); } }
    if (b) { const d = dist({ y: b[0], x: b[1] }, a); if (d < Math.max(7, c.accuracy * .8)) return; if (d / Math.max(1, (now - wk.l) / 1000) > 6 && (wk.j = (wk.j || 0) + 1) < 5) return; if (!wk.j || wk.j < 5) wk.m += d; } // 갑자기 튄 위치는 거리에 안 넣음
    wk.j = 0; wk.l = now; wk.p.push([+a.y.toFixed(5), +a.x.toFixed(5)]); LS.set('walk', wk); wkDraw();
  }, e => { if (e.code === 1 && wkA) { wkA = 0; LS.set('geo', 0); wkW(); askPlay().then(() => { wkW = null; walkOn(); }); } else if (e.code === 1) { const w = walkStop(); if (w && w.m >= 30) { walkPut(w, Math.max(1, Math.round((w.l - w.t) / 1000))); geoOff('산책을 멈췄어요. <b>여기까지 걸은 길은 산책 기록에 저장했어요.</b>'); } else geoOff('그래서 산책을 기록할 수 없어요.'); } else if (wk && !wk.e) { wk.e = 1; toast('위치를 못 찾고 있어요. 하늘이 보이는 곳에서 잠시 기다려 주세요'); } });
}
let wkV = 0, wkQ = 0; function vague(a) { // 흐릿한 위치만 와서 시작도 못 하고 있으면 12초 뒤 까닭을 알려 줌 (산책마다 한 번 · 재다가 건물에 들어간 건 그냥 둠 · 다른 창에서 적는 중이면 그 창이 닫힌 뒤에) — ‘대략적인 위치’만 허용했거나 건물 안
  wkQ = a; if (wkV || wk.v) return; wkV = setTimeout(function say() {
    wkV = 0; if (!wk || wk.v || wk.p.length) return; if ($('#dlg').open) { wkV = setTimeout(say, 2000); return; } wk.v = 1; LS.set('walk', wk); if (wkQ < 500) return toast('위치가 흐릿해서 아직 못 재고 있어요. 하늘이 보이는 곳으로 가면 재기 시작해요');
    dlg(`<h2>걸은 길을 못 재고 있어요</h2><p>폰이 <b>대략적인 위치</b>만 알려 주고 있어서 그래요.</p>${PLAY ? `<p><b>정확한 위치</b>를 켜면 바로 재기 시작해요.</p><button type="button" class="big" data-do="exact">${ic('locate')} 정확한 위치 켜기</button>` : IOS ? '<p>아이폰 <b>설정 → 개인정보 보호 및 보안 → 위치 서비스 → Safari 웹사이트</b>에서 <b>정확한 위치</b>를 켜 주세요.</p>' : AND ? '<p>폰 <b>설정 → 애플리케이션 → Chrome → 권한 → 위치</b>에서 <b>정확한 위치 사용</b>을 켜 주세요.</p>' : '<p>컴퓨터는 위치를 대강만 알 수 있어요. 산책은 휴대폰으로 재 주세요.</p>'}`, PLAY ? 'f' : '');
  }, 12000);
}
async function walkExact() { $('#dlg').close(); await askPlay(1); if (!wk) return; if (wkW) wkW(); wkW = null; walkOn(); }
function wkDraw() { if (!map || !wk || wk.p.length < 2) return; wkL.forEach(l => l.setMap(null)); wkL = draw2(wk.p, '#E0572E'); }
async function walkGo() { $('#dlg').close(); if (!navigator.geolocation) return toast('이 기기에서는 위치를 쓸 수 없어요'); wkA = PLAY ? 1 : 0; if (wkA && !LS.get('geo', 0)) { wkA = 0; await askPlay(); } if (!wk) { wk = { t: Date.now(), l: Date.now(), m: 0, p: [] }; LS.set('walk', wk); } walkOn(); last = ''; quick(); $('#quick').scrollLeft = 0; toast('산책 시작! 화면을 켜 두면 걸은 길이 그려져요'); if (me && map && !nav) goTo(new kakao.maps.LatLng(me.y, me.x), 3); if (map && !nav) { follow = true; locBtn(); } }   // 내 자리를 아직 몰라도 처음 잡힌 자리로 지도가 옴 (walkOn)
function walkOff() { if (wkW) wkW(); wkW = null; clearInterval(wkI); clearTimeout(wkV); wkV = 0; wkL.forEach(l => l.setMap(null)); wkL = []; }
function walkStop() { walkOff(); const w = wk; wk = null; LS.set('walk', null); awake(0); quick(); return w; }
function walkEnd() {
  const w = walkStop(); if (!w) return; const s = Math.round((Date.now() - w.t) / 1000); if (w.m < 30) { $('#dlg').close(); return toast('걸은 거리가 짧아서 기록하지 않았어요'); }
  walkPut(w, s); walkSee(0, 1);
}
function walkPut(w, s) { const n = Math.max(1, Math.ceil(w.p.length / 240)), L = walks(), o = L.find(x => x.t === w.t), m = Math.round(w.m); if (o && o.m > m) return true; return LS.set('walks', [{ t: w.t, s, m, p: w.p.filter((x, i) => i % n === 0 || i === w.p.length - 1) }, ...L.filter(x => x !== o)].slice(0, 200)); }   // 같은 산책이 벌써 있으면 긴 쪽 하나만
function wkOld() { // 끝내기를 잊은 산책 — 마지막으로 움직인 지 3시간이 넘었으면 거기까지만 저장하고 끝냄
  if (!wk || Date.now() - wk.l < 3 * 36e5) return; const w = walkStop(); if (w.m >= 30 && walkPut(w, Math.round((w.l - w.t) / 1000))) toast('지난번 산책을 저장했어요');
}
function walkSee(i, done) { // 걸은 길을 지도에
  const w = done ? walks()[0] : wkS[i]; if (!w) return; $('#dlg').close(); out(); if (cur) closeP(); clearRoute(); if (!WIDE.matches) setSnap('half'); draw(true); if (map && w.p.length > 1) { line = draw2(w.p, '#E0572E'); const b = new kakao.maps.LatLngBounds(); w.p.forEach(x => b.extend(new kakao.maps.LatLng(x[0], x[1]))); map.setBounds(b, 140, 40, WIDE.matches ? 40 : Math.max(60, sheet.offsetHeight - offY - 40), 40); }
  toast(`${done ? '산책 끝! ' : ''}${span(w.s)} · ${far(w.m)}`);
}
function walkUi() {
  const W = wkS = walks(), mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7); const k = W.filter(w => w.t >= +mon), sum = k.reduce((a, w) => a + w.m, 0), D = t => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DW[d.getDay()]}요일`; };
  dlg(`<h2>산책 기록</h2>${wk ? `<div class="now"><small>산책 중</small><b class="wkt">${wkText()}</b></div><button type="button" class="big" data-do="walkend">${ic('stop')} 산책 끝내기</button>` : `<div class="now"><small>이번 주</small><b>${k.length ? `${k.length}번 · ${far(sum)}` : '아직 없어요'}</b></div><button type="button" class="big" data-do="walkgo">${ic('play')} 산책 시작</button>`}<p class="sm" style="margin-top:10px">화면을 켜 둔 동안만 걸은 길이 기록돼요. 기록은 이 폰에만 있어요.</p>
  ${W.length ? `<ul class="wl">${W.slice(0, 60).map((w, i) => `<li><button type="button" data-do="walksee" data-v="${i}"><b>${D(w.t)}</b><span>${span(w.s)} · ${far(w.m)}</span></button><button type="button" data-do="walkdel" data-v="${i}" aria-label="${D(w.t)} 산책 지우기">${ic('trash')}</button></li>`).join('')}</ul>` : ''}`, 'f');
}

/* 최근 찾은 말 · 최근 본 곳 */
const recent = (k, v, n) => LS.set(k, [v, ...LS.list(k).filter(x => x !== v)].slice(0, n));
function RECENT() {
  const S = LS.list('qs').filter(s => typeof s === 'string'), R = LS.list('rec').map(i => ID.get(i)).filter(Boolean).slice(0, 6), c = me || center(); if (!S.length && !R.length) return '';
  return `<div class="rc">${S.length ? `<h3>최근 찾은 말</h3><div class="cp">${S.map(s => `<button type="button" data-do="again" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}${R.length ? `<h3>최근 본 곳</h3>${R.map(p => row(dist(c, p), p)).join('')}` : ''}<button type="button" class="lk" style="margin:0 0 10px;padding:0" data-do="recdel">최근 기록 지우기</button></div>`;
}

/* ───────── 가 봤어요 함께 나누기 ─────────
   켠 사람이 고른 답만 가게별로 모음. 로그인 · 사람 번호 없음: 답마다 새 열쇠를 이 폰에만 두고(sent) 서버에는 열쇠의 지문(sha256)만 보내서, 그 폰만 고치고 지울 수 있음
   가게 하나 = 문서 하나 { v: { 지문: 종류 + 한국 날짜 (예: 120261224) }, k, s, d, c } · d · c = 그날 몇 번째 답인지 · 서버 규칙 = 도구/공유_설계/firestore.rules
   out = 아직 못 보낸 것 { 가게: 1 내가 고른 답과 같게 · 0 지우기 } · shw = 그 가게는 이 시각까지 쉬기 ('' = 모두) */
const SHP = /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(window.SHARE || '') ? `projects/${window.SHARE}/databases/(default)/documents` : '', VKIND = ['', 'ok', 'cart', 'no'], shC = new Map(), shQ = new Map(); let shOn = 0, shT = 0, shBad = 0, shWait = 0;
const kday = t => +new Date(t + 324e5).toISOString().slice(0, 10).replace(/-/g, ''), hex = a => [...new Uint8Array(a)].map(b => b.toString(16).padStart(2, '0')).join('');   // kday = 한국 날짜 8자리
const shKey = async s => 'h' + hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), shKeys = id => { const a = LS.map('sent')[id]; return Array.isArray(a) ? a.filter(s => /^[0-9a-f]{32}$/.test(s)) : []; };
const shRest = id => { const w = LS.map('shw'), t = Math.max(w[''] || 0, w[id] || 0) - Date.now(); return t > 0 && t < 9e7; };      // 쉬는 중 (하루보다 먼 때 = 폰 시계가 틀렸던 것 → 안 쉼)
function shPut(k, id, v) { const o = LS.map(k); if (v === undefined) delete o[id]; else o[id] = v; return LS.set(k, o); }
async function shAsk(m, b) { // text/plain 으로 보내면 미리 묻는 요청 없이 한 번에 감
  const r = await fetch(`https://firestore.googleapis.com/v1/${SHP}:${m}`, { method: 'POST', body: JSON.stringify(b), signal: AbortSignal.timeout && AbortSignal.timeout(12000) }); if (!r.ok) throw Object.assign(new Error('share ' + r.status), { s: r.status }); return r.json();
}
async function shRead(id) { // 그 가게의 답 모두
  const r = (await shAsk('batchGet', { documents: [`${SHP}/p/${id}`] }))[0], f = r.found && r.found.fields || {}, v = {};
  for (const [k, x] of Object.entries(f.v && f.v.mapValue && f.v.mapValue.fields || {})) if (/^h[0-9a-f]{64}$/.test(k) && /^[123]20\d{6}$/.test(x.stringValue)) v[k] = +x.stringValue;
  const o = { v, u: r.found ? r.found.updateTime : '', now: Date.parse(r.readTime), d: f.d ? +f.d.stringValue : 0, c: f.c ? +f.c.integerValue : 0, t: Date.now() }; shC.set(id, o); return o;
}
function shLoad(id) { // 5분 안에 읽었으면 그대로 · 못 읽었으면 20초 뒤부터 다시
  const o = shC.get(id); if (o && Date.now() - o.t < (o.bad ? 2e4 : 3e5)) return; if (shQ.has(id)) return;
  shQ.set(id, shRead(id).catch(() => { shC.set(id, { ...shC.get(id), bad: 1, t: Date.now() }); }).finally(() => { shQ.delete(id); shDraw(); }));
}
function shDraw() { // 자리는 미리 잡아 둬서 늦게 와도 단추가 안 밀림
  const e = $('#shl'); if (!e || !cur) return; const id = cur.id, o = shC.get(id), n = [0, 0, 0, 0], from = kday(Date.now() - 31536e6), hide = String(window.HIDE || '').split(',').includes(id); let day = 0, no = false;
  if (o && o.v && !hide) for (const x of Object.values(o.v)) { const d = x % 1e8, k = x / 1e8 | 0; if (d < from) continue; n[0]++; n[k]++; if (d > day) { day = d; no = false; } if (d === day && k === 3) no = true; }      // 1년 지난 답은 빼고 셈
  document.querySelectorAll('#detail .vi').forEach(b => { const c = n[VKIND.indexOf(b.dataset.vi)]; b.querySelector('i').textContent = c ? c + '개' : ''; });
  const y = day / 1e4 | 0, when = `${y === new Date().getFullYear() ? '' : y + '년 '}${(day / 100 | 0) % 100}월 ${day % 100}일`;
  e.textContent = hide ? '이 가게의 답은 지금 확인하고 있어요.' : !o ? '다른 분들 답을 보는 중이에요…' : !o.v ? '지금은 다른 분들 답을 못 받아 왔어요.' : !n[0] ? '아직 알려 준 답이 없어요. 다녀왔다면 알려 주세요.' : `앱을 쓰는 분들이 알려 준 답 ${n[0]}개 · 마지막 ${when}${no ? '에 ‘안 된다고 함’ 이 있어요. 가기 전에 전화로 확인해 주세요.' : ''}`;
  $('#shn').textContent = shNote(id);
}
const shNote = id => LS.get('share', null) !== 1 || !SHP || !seen[id] ? '이 기록은 이 폰에만 저장돼요.' : LS.map('out')[id] === 1 ? (!navigator.onLine ? '인터넷이 되면 다른 분들에게도 알려 줄게요.' : (shRest(id) || shBad) && !shOn ? '아직 못 알려 줬어요. 나중에 다시 보낼게요.' : '다른 분들에게도 알리고 있어요…') : shKeys(id).length ? '고른 답은 다른 분들에게도 알려 줬어요. 메모와 사진은 이 폰에만 있어요.' : '이 기록은 이 폰에만 저장돼요.';
const SHASK = id => `<h2>다른 분들에게도 알려 줄까요?</h2><p>강아지랑 들어갈 수 있는 곳인지 다른 분들도 알 수 있게, 내가 고른 답을 가게 숫자에 더해요.</p><ul><li><b>보내는 것</b>: 답한 가게 · 고른 답 · 답한 날짜와 시각</li><li><b>안 보내는 것</b>: 이름 · 내 위치 · 강아지 정보 · 메모 · 사진</li></ul><p>답은 구글 서버에 모아요. 접속 주소(IP)는 구글에 전해지지만, 누가 답했는지는 저장하지 않아요. <b>직접 겪은 일만</b> 알려 주세요.</p><button type="button" class="big" data-do="shyes" data-v="${esc(id)}">알려 주기</button><button type="button" class="big w" data-do="shno" data-v="${esc(id)}">내 폰에만 저장</button><p class="sm" style="margin-top:10px">다음부터는 묻지 않고 고른 대로 해요. ‘앱 정보’에서 언제든 바꿀 수 있어요. <a class="lk" style="margin:0;padding:0" href="privacy.html#share">자세히 보기</a></p>`;
const SHI = () => { const on = LS.get('share', null) === 1, n = Object.keys(LS.map('sent')).filter(k => shKeys(k).length).length, del = Object.values(LS.map('out')).filter(x => x === 0).length; return `<p>${del ? `알려 준 답을 지우고 있어요. ${del}개 남았어요. 인터넷이 끊기면 다음에 이어서 지워요.` : on ? '켜져 있어요. 새로 고른 답을 다른 분들에게도 알려 줘요.' : '꺼져 있어요. 새로 고른 답은 이 폰에만 저장돼요.' + (n ? ' 전에 알려 준 답은 그대로 있어요.' : '')}${IOS && !APP && (on || n) ? ' 사파리로만 쓰면 한동안 안 열었을 때 기록이 지워질 수 있고, 그러면 알려 준 답을 지울 수 없어요. 홈 화면에 추가해 주세요.' : ''}</p><button type="button" class="big w" data-do="share">${on ? '함께 나누기 끄기' : '함께 나누기 켜기'}</button>${n && !del ? `<button type="button" class="big w" data-do="unshare">내가 알려 준 답 모두 지우기 (${n}개)</button>` : ''}`; };
const SHDEL = () => `<h2>알려 준 답을 모두 지울까요?</h2><p>이 폰에서 알려 준 답 <b>${Object.keys(LS.map('sent')).filter(k => shKeys(k).length).length}개</b>를 서버에서 지워요. 이 폰에 있는 내 기록은 그대로 남아요. 지운 뒤에는 되돌릴 수 없어요.</p><button type="button" class="big" data-do="shdel">모두 지우기</button><button type="button" class="big w" data-do="info">그만두기</button>`;
const shBack = id => { if (id) { $('#dlg').close(); shDraw(); } else dlg(INFO()); }, shInfo = () => { const e = $('#shi'); if (e && $('#dlg').open) e.innerHTML = SHI(); };
function shYes(id) { // 껐다가 다시 켠 사람: 전에 알려 준 가게도 지금 고른 답과 같게 (지우던 것은 그대로 지움)
  const ok = LS.set('share', 1), o = LS.map('out'); if (ok) { for (const k in LS.map('sent')) if (!(k in o) && shKeys(k).length) o[k] = 1; LS.set('out', o); clearTimeout(shT); shT = setTimeout(shGo, 1200); }
  if (ok && id && seen[id]) shSend(id); shBack(id); if (ok && !id) toast('켰어요. 새로 고르는 답부터 알려 줘요'); }
function shFlip() { // 끄면 아직 못 보낸 답은 안 보냄 (지우던 것은 마저 지움)
  if (LS.get('share', null) !== 1) return dlg(SHASK(''), 'f'); LS.set('share', 0); const o = LS.map('out'); for (const k in o) if (o[k] === 1 && seen[k]) delete o[k]; LS.set('out', o); shInfo(); shDraw(); toast('껐어요. 이제 이 폰에만 저장돼요');
}
function shDel() { LS.set('share', 0); LS.set('out', Object.fromEntries(Object.keys(LS.map('sent')).filter(k => shKeys(k).length).sort(() => Math.random() - .5).map(k => [k, 0]))); LS.set('shw', Object.fromEntries(Object.entries(LS.map('shw')).filter(x => x[0] && x[1] < Date.now() + 2e4))); dlg(INFO()); shWait = 0; shGo(); }
function shSend(id) { shPut('out', id, 1); if ((LS.map('shw')[id] || 0) > Date.now() + 2e4) shPut('shw', id); clearTimeout(shT); shT = setTimeout(shGo, 1200); if (!navigator.onLine) toast('인터넷이 되면 다른 분들에게도 알려 줄게요'); }      // 잘못 누르고 바로 고치는 사람이 있어서 조금 기다렸다 보냄
function shTell(id) { const s = LS.get('share', null); if (!SHP) return; if (s === 1) shSend(id); else if (s === null && seen[id]) dlg(SHASK(id), 'f'); }
function shIn(j) { // 옛 폰에서 옮겨 온 열쇠
  if (!SHP || !j.sent || typeof j.sent !== 'object') return; if (LS.get('share', null) === null && j.share === 1) LS.set('share', 1); const S = LS.map('sent'), O = LS.map('out');
  for (const [k, a] of Object.entries(j.sent)) if (okId(k) && Array.isArray(a)) { S[k] = [...new Set([...shKeys(k), ...a.filter(s => /^[0-9a-f]{32}$/.test(s))])].slice(0, 20); if (LS.get('share', null) === 1) O[k] = 1; } LS.set('sent', S); LS.set('out', O); shGo();
}
async function shGo() { // 보낼 것이 없어질 때까지 하나씩 · 화면을 두 개 열어 둬도 한 번에 한 화면만
  if (!SHP || !Object.keys(LS.map('out')).length) return; if (shOn) { shOn = 2; return; }
  // 연결이 안 돼서 쉬는 중이면 그때까지 기다림 (켤 때 · 누를 때마다 다시 두드리지 않게)
  const h = shWait - Date.now(); if (h > 0 && h < 2e6) { clearTimeout(shT); shT = setTimeout(shGo, h + 200); return; } shOn = 1;
  const run = async () => { for (let id; (id = Object.keys(LS.map('out')).find(k => !shRest(k)));) { if (okId(id)) await shFix(id); else if (!shPut('out', id)) throw new Error('저장 공간'); shInfo(); shDraw(); } };
  // 429 = 오늘 받을 만큼 다 받음 → 한 시간 쉼 · 연결이 안 됨 → 20초 · 1분 · 3분 … 뒤에 다시
  try { await (navigator.locks ? navigator.locks.request('petmap.share', run) : run()); shBad = shWait = 0; } catch (e) { if (e.s === 429 && shPut('shw', '', Date.now() + 36e5)) shBad = 0; else shWait = Date.now() + 2e4 * 3 ** Math.min(shBad++, 4); }
  const more = shOn === 2; shOn = 0; shInfo(); shDraw(); if (more) return void shGo();
  // 남은 것은 쉬기가 끝나는 대로 이어서 · 인터넷이 끊긴 동안은 다시 이어질 때(online) 이어서
  const w = LS.map('shw'), t = Math.min(...Object.keys(LS.map('out')).map(k => Math.max(w[''] || 0, w[k] || 0))) - Date.now(); if (navigator.onLine && t < 37e5) { clearTimeout(shT); shT = setTimeout(shGo, Math.max(t, shWait - Date.now(), 0) + 200); }
}
async function shFix(id) { // 서버에 있는 내 답을 내가 고른 답과 같게 — 읽고 → 다르면 고치고 → 다시 읽어서 확인
  const want = () => LS.map('out')[id] === 1 && LS.get('share', null) === 1 && seen[id] ? VKIND.indexOf(seen[id].r) : 0, rest = t => { shPut('shw', id, Date.now() + t); }, end = () => { if (!shPut('out', id)) throw new Error('저장 공간'); shPut('shw', id); }; let did = 0, no = 0;
  for (let n = 0; n < 9; n++) {
    const keys = shKeys(id); if (!keys.length && !want()) return end();
    const o = await shRead(id), H = await Promise.all(keys.map(shKey)), on = keys.filter((s, i) => o.v[H[i]]), old = on[0] || '', hold = old && H[keys.indexOf(old)], has = old ? o.v[hold] / 1e8 | 0 : 0, k = want(), act = LS.map('out')[id], day = kday(o.now);
    // 서버에 없는 열쇠 = 안 들어갔거나 이미 지운 것 → 버림 (들어갔는지 모를 때는 20초 쉰 뒤에 읽으므로 확실)
    if (on.length < keys.length) shPut('sent', id, on.length ? on : undefined);
    // 그사이 함께 나누기를 끔 → 그만 (서버에 있는 답은 그대로 · 열쇠도 그대로)
    if (act === undefined) return;
    // 다 맞음. 같은 답이어도 다시 가서 다시 골랐으면 날짜를 새로 (서버 날짜보다 뒤로는 안 감: 폰 시계가 빨라도 끝없이 안 보냄)
    if (on.length < 2 && has === k && !(k && o.v[hold] % 1e8 < Math.min(+seen[id].t.replace(/-/g, ''), day))) { end(); if (did) toast(k ? '다른 분들에게도 알려 줬어요. 고마워요!' : act === 0 ? '알려 준 답을 지웠어요' : '알려 준 답도 지웠어요'); return; }
    // 한 가게에 하루(한국 날짜) 20번까지(장난 막기) · 네 번 거절 = 받기를 멈춘 때 → 틀린 옛 답만 먼저 지우고 새 답은 나중에
    const nth = o.d === day ? o.c + 1 : 1, shut = nth > 20 || no > 3, add = k && on.length < 2 && !shut; if (k && shut && on.length < 2 && (!old || has === k)) return rest(no > 3 ? 216e5 : 864e5 - (o.now + 324e5) % 864e5 + 6e4);
    const neu = add ? hex(crypto.getRandomValues(new Uint8Array(16))) : '', nk = neu && await shKey(neu), f = { k: { stringValue: nk }, s: { stringValue: old } }, m = ['k', 's']; if (old) m.push('v.' + hold);
    // 열쇠부터 적어 둠: 답이 끊겨도 다음에 읽어 보면 들어갔는지 알 수 있음
    if (add) { f.v = { mapValue: { fields: { [nk]: { stringValue: k + '' + day } } } }; f.d = { stringValue: day + '' }; f.c = { integerValue: nth + '' }; m.push('v.' + nk, 'd', 'c'); if (!shPut('sent', id, [...on, neu])) throw new Error('저장 공간'); }
    const w = { update: { name: `${SHP}/p/${id}`, fields: f }, updateMask: { fieldPaths: m }, currentDocument: o.u ? { updateTime: o.u } : { exists: false } }; rest(2e4);
    // 확실히 거절(4xx) = 안 들어감: 다른 사람이 먼저 답했을 수 있으니 다시 읽고 다시 · 모르면(끊김 · 5xx) 20초 뒤에 읽어 봄
    try { await shAsk('commit', { writes: [w] }); did = 1; } catch (e) { if (!(e.s > 399 && e.s < 500 && e.s !== 408)) throw e; if (add) shPut('sent', id, on.length ? on : undefined); shPut('shw', id); if (e.s === 429) throw e; no++; await new Promise(r => setTimeout(r, 300 + Math.random() * 900)); }
    shPut('shw', id);
  }
  rest(216e5);
}

/* 기록 옮기기 — 파일로 저장했다가 새 폰에서 가져오기 (웹 · 안드로이드 · 아이폰 앱 같은 모양) */
const BAK = () => `<h2>기록 옮기기</h2><p>폰을 바꿀 때 저장한 곳 · 가 본 곳 · 강아지 정보 · 산책 기록을 파일로 옮길 수 있어요. 사진은 빼고 옮겨요.</p><button type="button" class="big" data-do="save">${ic('share')} 파일로 저장하기</button><label class="big w" style="cursor:pointer">${ic('swap')} 파일에서 가져오기<input type="file" id="bakin" accept=".json,application/json,text/plain" hidden></label>`;
async function bakSave() {
  const f = new File([JSON.stringify({ app: 'petmap', v: 1, day: iso(new Date()), fav: Object.keys(fav), seen, dog: my, walks: walks(), share: LS.get('share', null), sent: LS.map('sent') })], `애견동반_기록_${ymd(new Date())}.json`, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); toast('기록을 파일로 저장했어요');
}
function dogOk(d) { if (!d || typeof d !== 'object' || Array.isArray(d)) return null; const kg = Math.round(parseFloat(d.kg) * 10) / 10; return { n: String(d.n || '').trim().slice(0, 10), kg: kg > 0 && kg < 100 ? kg : 0, cart: d.cart ? 1 : 0, vac: /^20\d\d-\d\d-\d\d$/.test(d.vac || '') && d.vac <= iso(new Date()) ? d.vac : '' }; }
async function bakLoad(file) {
  try {
    const j = JSON.parse(await file.text()); if (!j || j.app !== 'petmap') throw 0;
    for (const k of Array.isArray(j.fav) ? j.fav : []) if (okId(k)) fav[k] = 1; for (const [k, v] of Object.entries(j.seen && typeof j.seen === 'object' ? j.seen : {})) if (okId(k) && okSeen(v)) seen[k] = { r: v.r, t: v.t, m: String(v.m || '').slice(0, 80) };
    if (j.dog) my = dogOk(j.dog); const W = new Map(walks().map(w => [w.t, w])); for (const w of Array.isArray(j.walks) ? j.walks : []) if (w && w.t > 0 && w.s >= 0 && w.m >= 0 && Array.isArray(w.p)) W.set(+w.t, { t: +w.t, s: +w.s, m: +w.m, p: w.p.filter(x => Array.isArray(x) && isFinite(x[0]) && isFinite(x[1])).map(x => [+x[0], +x[1]]).slice(0, 400) });
    const kept = [LS.set('fav', fav), LS.set('seen', seen), LS.set('dog', my), LS.set('walks', [...W.values()].sort((a, b) => b.t - a.t).slice(0, 200))].every(Boolean); shIn(j); await Promise.all([...new Set(Object.keys(fav).map(k => k[0]))].map(need)); $('#dlg').close(); last = ''; pins(); draw(); again(); if (kept) toast(`가져왔어요. 저장한 곳 ${Object.keys(fav).length}곳`);
  } catch { toast('애견동반에서 저장한 파일이 아니에요'); }
}

/* 목록 위 바로 가기 줄 */
let qk = '', qo = null; function quick(off) {   // qo = 날씨 단추가 끼어들어 단추들이 밀리기 바로 전 자리
  const B = [], H = wxH()[0], S = H && SAY(H); if (wk) B.push(['walkui', 'walk', `산책 중 <b class="wkt">${wkText()}</b>`, 1]); if (cat === 'v') B.push(['night', 'moon', '지금 열려 있을 병원만', FLT.has('open')]);
  if (S) B.push(['wx', SKY(H.s), `<b>${Math.round(H.t)}°</b> ${S[0]}`]); B.push(['course', 'course', '오늘의 코스'], my ? ['pass', 'card', '입장 카드'] : ['dog', 'dog', '우리 강아지 등록']); if (!wk) B.push(['walkui', 'walk', '산책 기록']); if (cat !== 'v') B.push(['night', 'moon', '지금 여는 병원']);
  const h = off || q || only || cur || cat === 'fav' ? '' : B.map(([d, i, t, on]) => `<button type="button" data-do="${d}"${on ? ' class="on"' : ''}>${ic(i)}<span>${t}</span></button>`).join(''), e = $('#quick'); if (h.replace(/<b class="wkt">[^<]*/, '') !== qk) { if (qk && h.includes('data-do="wx"') && !qk.includes('data-do="wx"')) qo = { t: performance.now(), b: [...e.children].map(b => { const r = b.getBoundingClientRect(); return [b.dataset.do, r.left, r.right]; }) }; qk = h.replace(/<b class="wkt">[^<]*/, ''); e.innerHTML = h; } e.hidden = !h;
}
const again = () => { if (cur && !rt) { const y = $('#body').scrollTop; detail(cur); $('#body').scrollTop = y; } };   // 열린 가게를 보던 자리 그대로 다시 그림
const DO = {
  dog: () => dlg(DOGF(), 'f'), pass, course: () => course(), wx: wxui, walkui: walkUi, walkgo: walkGo, walkend: walkEnd, exact: walkExact, geo: () => geoYes && geoYes(), night, flt: setFlt, bak: () => dlg(BAK(), 'f'), save: bakSave, how: addHome, shyes: shYes, shno: v => { LS.set('share', 0); shBack(v); }, share: shFlip, unshare: () => dlg(SHDEL(), 'f'), shdel: shDel, info: () => dlg(INFO()),
  walksee: i => walkSee(+i), walkdel: i => { const W = walks(), o = wkS[+i] || {}, k = W.findIndex(w => w.t === o.t && w.m === o.m && w.s === o.s); if (k < 0) return walkUi(); W.splice(k, 1); const kept = LS.set('walks', W); walkUi(); if (kept) toast('산책 기록을 지웠어요'); },
  seg: (v, b) => b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)),
  dogdel: async () => { my = null; LS.set('dog', null); FLT.delete('dog'); for (const k of ['#dog', '#vac']) await delPhoto(k); face(); $('#dlg').close(); reFlt(); again(); toast('강아지 정보를 지웠어요'); },
  fltoff: () => { FLT.clear(); reFlt(); }, again: s => { $('#q').value = s; $('#search').requestSubmit(); }, recdel: () => { LS.set('qs', []); LS.set('rec', []); last = ''; draw(true); },
  crsshare: async () => { const s = { title: '오늘의 코스', text: '강아지랑 가는 오늘의 코스\n' + crs.L.map((p, i) => `${i + 1}. ${p.n}`).join('\n'), url: `${SITE}/petmap/#c=${crs.L.map(p => p.id).join('.')}` }; if (navigator.share) { try { await navigator.share(s); } catch { } } else { try { await navigator.clipboard.writeText(s.text + '\n' + s.url); toast('코스를 복사했어요'); } catch { toast(s.url); } } }
};
document.addEventListener('click', e => { if (document.activeElement === $('#q') && !e.target.closest('#search')) $('#q').blur(); }, true);   // 검색창 밖을 누르면 자판부터 닫음
document.addEventListener('click', e => { // 날씨 단추가 늦게 끼어들어 줄이 밀린 바로 그때 눌렀으면, 누르려던(밀리기 전 그 자리에 있던) 단추로
  const b = e.target.closest('[data-do]'); if (!b) return; const o = qo && e.detail && b.parentNode.id === 'quick' && e.timeStamp - qo.t < 450 && qo.b.find(x => e.clientX >= x[1] && e.clientX <= x[2]); DO[o ? o[0] : b.dataset.do](b.dataset.v, b);
});
$('#dlgbody').addEventListener('submit', e => {
  if (e.target.id !== 'dogf') return; e.preventDefault(); const f = e.target, t = f.kg.value.trim().replace(',', '.'), kg = Math.round(parseFloat(t) * 10) / 10; if (t && !(kg > 0 && kg < 100)) { toast('몸무게를 숫자로 적어 주세요 (예: 4.5)'); return f.kg.focus(); }
  const c = f.querySelector('.seg [aria-pressed=true]'); my = dogOk({ n: f.n.value, kg, cart: c ? +c.dataset.v : my ? my.cart : 0, vac: f.vac.value > iso(new Date()) ? '' : f.vac.value }); const kept = LS.set('dog', my); last = ''; again();
  const g = afterDog; afterDog = null; if (g) return g(); $('#dlg').close(); reFlt(); if (kept) toast(`${jo(nm(), '을', '를')} 저장했어요`);
});
$('#dlgbody').addEventListener('change', async e => {
  const i = e.target, f = i.files && i.files[0]; if (!f) return; if (i.id === 'bakin') return bakLoad(f);
  if (i.id === 'pdog' || i.id === 'pvac') { const k = i.id === 'pdog' ? '#dog' : '#vac'; try { await savePic(k, f, k === '#dog' ? 900 : 1800); if (k === '#dog') { $('#dogpic').innerHTML = `<img src="${esc(shot.get(k))}" alt="">`; face(); } else $('#vactxt').textContent = '예방접종 증명서 사진 바꾸기'; toast('사진을 넣었어요. 이 폰에만 저장돼요'); } catch { toast('이 사진은 넣지 못했어요'); } }
});
$('#dlg').addEventListener('close', () => { afterDog = null; awake(0); if (!$('#dlg').open) document.body.append($('#toast')); sync(); });
$('#q').addEventListener('blur', () => setTimeout(() => { if (!q && !cur && last.includes('class="rc"')) { last = ''; draw(true); if (!WIDE.matches && snap === 'full') setSnap('half'); } }, 260));
function other() { // 저장소가 이 화면이 아는 것과 다르면 다시 읽음 — 화면을 두 개 열어 둔 사람 (안 그러면 저쪽에서 끝낸 산책이 여기서 계속 돌고, 저쪽에서 저장한 별을 여기서 지워 버림)
  if (stuck) return; const J = () => JSON.stringify([fav, seen, my]), a = J(), w = wk; own(); if (!my && FLT.delete('dog')) chips();
  if (J() !== a) Promise.all([...new Set(Object.keys(fav).map(k => k[0]))].map(need)).then(() => { last = ''; pins(); face(); if (cur) again(); else draw(true); });
  if (w && (!wk || wk.t !== w.t)) { walkOff(); if (!wk) awake(0); } if (wk && booted && !document.hidden) { walkOn(); wkDraw(); }
  if (!w !== !wk) { last = ''; if (!cur) draw(true); } if ($('#dlg').open && $('#dlgbody .now') && (!w !== !wk || JSON.stringify(walks()) !== JSON.stringify(wkS))) walkUi();
}
let ot = 0; const others = () => addEventListener('storage', e => { if (e.key === null || /^petmap\.(fav|seen|dog|walks?)$/.test(e.key)) { clearTimeout(ot); ot = setTimeout(other, 80); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && booted) { other(); wkOld(); if (wk || $('#dlg').open && $('#dlgbody .pass')) awake(1); weather(); if (FLT.has('open') && !cur) reFlt(); } });
addEventListener('online', () => { shWait = 0; shGo(); }); addEventListener('offline', () => toast('인터넷이 끊겼어요. 목록은 그대로 볼 수 있어요'));

window.petmap = { pk, lots, links, marks, openAt, week, fits, course, hits, get crs() { return crs; }, get my() { return my; }, get mk() { return MK; }, get pool() { return pool; }, get seen() { return seenBox(); }, get places() { return P; }, get map() { return map; }, ver: VER }; // 확인용

/* ───────── 시작 ───────── */
mine();
function sdk() {
  return new Promise((ok, no) => {
    if (!window.KAKAO_KEY) return no(new Error('no key')); const s = document.createElement('script'); s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${window.KAKAO_KEY}&libraries=services&autoload=false`;
    s.onload = () => { try { kakao.maps.load(ok); } catch (e) { no(e); } }; s.onerror = () => no(new Error('sdk')); document.head.append(s); setTimeout(() => no(new Error('timeout')), 15000);
  });
}
function size() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;height:env(safe-area-inset-bottom,0px)'; document.body.append(d); root.style.setProperty('--sbx', d.offsetHeight + 'px'); d.remove(); setSnap(snap); if (nav) turnLay(); else if (map) map.relayout(); }
addEventListener('resize', () => { if (document.activeElement !== $('#q')) size(); }); WIDE.addEventListener('change', size);
(async () => {
  sheet.classList.add('drag'); chips(); size(); requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.remove('drag'))); setTimeout(() => sheet.classList.remove('drag'), 400);
  const m = sdk().catch(e => e), uk = unkeep().catch(() => false), wait = ms => Promise.race([uk, new Promise(r => setTimeout(r, ms, null))]);
  try {
    const r = await fetch('data.json'); if (!r.ok) throw new Error(r.status); const j = await r.json(); DAY = j.day; P = j.p;
    LATE = P.filter(p => p.q === 2); P = P.filter(p => p.q !== 2);
    for (const p of [...P, ...LATE]) { p.z = norm([p.n, p.a, p.d || '', p.k, CAT[p.c].n, p.c === 'b' ? '베이커리' : ''].join(' ')); ID.set(p.id, p); }
  } catch { $('#title').textContent = '자료를 못 불러왔어요'; $('#list').innerHTML = '<div class="msg"><b>인터넷 연결을 확인해 주세요</b><button type="button" class="big" onclick="location.reload()">다시 불러오기</button></div>'; return; }
  const k1 = await wait(1200); if (k1) { mine(); chips(); } else if (k1 === null) uk.then(c => { if (c) other(); });   // 늦게 온 답도 오는 대로 화면에 · IndexedDB 가 멈춰 있는 폰에서도 1.2초면 그냥 켬 (자료를 다 읽은 뒤부터 셈 — 느린 폰은 읽는 데만 그만큼 걸림)
  await Promise.all([...new Set([cat, location.hash[1], ...Object.keys(fav).map(k => k[0])])].filter(c => c && FAR.includes(c)).map(need));
  draw(); const e = await m; if (e instanceof Error) { $('#map').classList.add('off'); console.warn('지도', e.message); } else start();
  const id = location.hash.slice(1); if (!history.state || !history.state.L) history.replaceState({ L: [] }, '', location.pathname + location.search); if (ID.has(id)) { openP(id); from0 = null; } else if (/^c=/.test(id)) course(id.slice(2)); else if (/^q=/.test(id)) openQ(id.slice(2)); else draw();
  await Promise.race([photos(), new Promise(r => setTimeout(r, 1500))]);
  const go = new URLSearchParams(location.search).get('go'); if (go) { history.replaceState(history.state, '', location.pathname); if (/^(dog|pass|night|walkui|course|bak)$/.test(go)) { if (go === 'course' && !me) await locate(true); DO[go](); } else if (Object.hasOwn(CAT1, go)) { pick(go); if (!me) locate(false); } } 
  const on = () => { booted = true; others(); wkOld(); if (wk) { walkOn(); wkDraw(); quick(); } };      // 답이 아직이면 산책만 조금 기다렸다 이어감 (끝낸 산책이 다시 돌지 않게)
  if (k1 !== null) on(); else wait(4000).then(on);
  if (FLT.has('park') || FLT.has('free')) pk2(); setTimeout(() => { pk2(); more2(); late(); shGo(); }, 1500);
  try { const s = await navigator.permissions.query({ name: 'geolocation' }); if (s.state === 'granted') locate(true); } catch { }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
})();
