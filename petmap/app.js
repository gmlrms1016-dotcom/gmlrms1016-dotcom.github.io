'use strict';
(() => {
const VER = '2.0.1', SITE = 'https://gmlrms1016-dotcom.github.io';
const CAT = {
  c: { n: '카페', e: '☕', col: '#9A6A3F' }, f: { n: '식당', e: '🍽️', col: '#E2603F' }, b: { n: '빵집', e: '🥐', col: '#D98E1F' },
  p: { n: '술집', e: '🍺', col: '#7A6BB5' }, o: { n: '나들이', e: '🌳', col: '#3F8F5F' }
};
const CHIPS = [['food', '🍴 먹는 곳'], ['c', '☕ 카페'], ['f', '🍽️ 식당'], ['b', '🥐 빵집'], ['p', '🍺 술집'], ['o', '🌳 나들이'], ['fav', '⭐ 저장']];
const VISIT = { ok: ['👍', '그냥 들어감', '내가 확인 · 들어감'], cart: ['🛒', '개모차로 들어감', '내가 확인 · 개모차'], no: ['🙅', '안 된다고 함', '내가 확인 · 안 됨'] };
const $ = s => document.querySelector(s);
/* 가게마다 다르게 — 종류 아이콘 + 이름 두 글자 로고 + 내가 넣은 사진 */
const KIND = [[/애견|댕댕|멍|도그|dog|펫|pet|개카페|강아지|퍼피|puppy/i, '🐶', 'food'], ['피자', '🍕'], ['치킨', '🍗'], ['돼지고기', '🥓'], ['소고기', '🥩'], ['정육', '🥩'], ['족발', '🍖'], ['곱창', '🍲'], ['초밥', '🍣'], ['횟집', '🐟'], ['해산물', '🦐'], ['냉면', '🍜'], ['국수', '🍜'], ['베트남', '🍜'], ['마라탕', '🌶️'], ['중국', '🥟'], ['중식', '🥟'], ['파스타', '🍝'], ['양식', '🍝'], ['패밀리', '🍝'], ['버거', '🍔'], ['분식', '🍢'], ['돈가스', '🍛'], ['일식', '🍱'], ['국·탕', '🍲'], ['닭', '🍗'], ['한식', '🍚'], ['토스트', '🥪'], ['간이', '🥪'], ['세계', '🌮'], ['동남아', '🍛'], ['아이스크림', '🍧'], ['맥주', '🍺'], ['요리주점', '🍶'], ['술집', '🍻'], ['주점', '🍻'],
  ['놀이터', '🐕'], ['글램핑', '⛺'], ['숙소', '🏡'], ['펜션', '🏡'], ['바다', '🌊'], ['항구', '⚓'], ['계곡', '💧'], ['폭포', '💦'], ['호수', '🏞️'], ['습지', '🦆'], ['산책길', '🥾'], ['휴양림', '🌲'], ['산', '⛰️'], ['출렁다리', '🌉'], ['사찰', '🛕'], ['성지', '⛪'], ['역사', '🏯'], ['마을', '🏘️'], ['테마파크', '🎡'], ['전시', '🖼️'], ['복합', '🏬'], ['레포츠', '🚣'], ['체험', '🧺'], ['명소', '📸']];
const emo = p => { if (p.e) return p.e; const h = KIND.find(([k, , f]) => typeof k === 'string' ? p.k.includes(k) : f && p.c !== 'o' && k.test(p.n)); return p.e = h ? h[1] : CAT[p.c].e; };
const TONE = [['#FFE3D6', '#9A3D17'], ['#FFEFC4', '#7A5200'], ['#E3F3DA', '#336B22'], ['#D9F1EC', '#11645A'], ['#DCECFB', '#1D5287'], ['#E6E3FB', '#4A3C9B'], ['#F9DFEC', '#97305F'], ['#F0E4D8', '#6B4524'], ['#E4EAEF', '#3B4F60'], ['#FBE0E0', '#96302F']];
const hue = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return TONE[h % TONE.length]; };
function mono(p) {                                    // 카페로아1 → 로아 · hebe coffee(헤베 커피) → he
  const n = p.n.replace(/\([^)]*\)/g, ' ').trim() || p.n, town = p.a.split(' ').map(t => t.replace(/\d.*$/, '').replace(/(로|길|시|군|구|읍|면)$/, '')).concat((p.d || '').replace(/\d*(동|가|읍|면|리)$/, '')).filter(t => t.length > 1);
  let s = n; for (let i = 0; i < 3; i++) { const t = s.replace(/^(애견동반|애견|카페|까페|커피|cafe|coffee|the)[\s&]*/i, '').trim(), w = town.find(x => t.startsWith(x)), u = w ? t.slice(w.length).trim() : t; if (u === s || !/[가-힣A-Za-z]{2}/.test(u)) { if (/[가-힣A-Za-z]{2}/.test(t)) s = t; break; } s = u; }   // 동네 이름 · 카페 같은 흔한 말은 빼고
  const h = s.search(/[가-힣]/), e = s.search(/[A-Za-z]/);
  if (h >= 0 && (e < 0 || h < e)) return s.slice(h).match(/^[가-힣]+/)[0].slice(0, 2); if (e >= 0) return s.slice(e).match(/^[A-Za-z]+/)[0].slice(0, 2); return [...s].slice(0, 2).join('');
}
const shot = new Map();                               // 내가 넣은 사진 (이 폰에만 · IndexedDB)
const DB = () => new Promise((ok, no) => { const r = indexedDB.open('petmap', 1); r.onupgradeneeded = () => r.result.createObjectStore('photo'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function photos() { try { const d = await DB(), t = d.transaction('photo').objectStore('photo'), k = t.getAllKeys(), v = t.getAll(); await new Promise((ok, no) => { t.transaction.oncomplete = ok; t.transaction.onerror = no; }); k.result.forEach((id, i) => shot.set(id, URL.createObjectURL(v.result[i]))); if (shot.size) { last = ''; if (!cur) draw(true); } } catch { } }
async function putPhoto(id, file) {
  try {
    const u = URL.createObjectURL(file), im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }), k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
    const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85)), d = await DB(), t = d.transaction('photo', 'readwrite'); t.objectStore('photo').put(b, id); await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = no; });
    shot.set(id, URL.createObjectURL(b)); last = ''; if (cur && cur.id === id) detail(cur); toast('사진을 넣었어요. 이 폰에만 저장돼요');
  } catch { toast('이 사진은 넣지 못했어요'); }
}
async function delPhoto(id) { try { const d = await DB(), t = d.transaction('photo', 'readwrite'); t.objectStore('photo').delete(id); await new Promise(ok => { t.oncomplete = ok; }); } catch { } shot.delete(id); last = ''; if (cur && cur.id === id) detail(cur); }
function logo(p) {
  const pic = shot.get(p.id) || (p.w && p.w.gt), [bg, fg] = hue(p.n);
  return pic ? `<span class="em pic" aria-hidden="true"><img src="${esc(pic)}" alt="" loading="lazy"><i>${emo(p)}</i></span>` : `<span class="em lg" aria-hidden="true" style="background:${bg};color:${fg}"><u>${esc(mono(p))}</u><i>${emo(p)}</i></span>`;
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('petmap.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('petmap.' + k, JSON.stringify(v)); } catch { toast('저장 공간이 막혀 있어서 저장하지 못했어요'); } }
};
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), AND = /Android/.test(UA);
const APP = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const WIDE = matchMedia('(min-width:860px)');

let wide = false, P = [], ID = new Map(), DAY = '', map = null, clu = null, me = null, cat = LS.get('cat', 'food'), q = '', cur = null, only = null, more = 40, pin = null, meDot = null, fixed = false;
let fav = LS.get('fav', {}), seen = LS.get('seen', {});
if (!CHIPS.some(c => c[0] === cat)) cat = 'food';

/* ───────── 작은 도구 ───────── */
const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/[\s()\[\]·.,'"&\-_/]/g, '');
const dist = (a, b) => { const r = Math.PI / 180, x = (b.x - a.x) * r * Math.cos((a.y + b.y) / 2 * r), y = (b.y - a.y) * r; return Math.hypot(x, y) * 6371000; };
const km = m => m < 995 ? Math.max(10, Math.round(m / 10) * 10) + 'm' : (m < 9950 ? (m / 1000).toFixed(1) : Math.round(m / 1000)) + 'km';
const area = p => p.a.split(' ').slice(0, 3).filter((t, i) => !i || /[시군구]$/.test(t)).join(' ') + (p.d ? ' ' + p.d : '');
const day = d => { const t = String(d).replace(/\D/g, ''); return t.slice(0, 4) + '.' + t.slice(4, 6) + '.' + t.slice(6, 8); };
let tt; function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }

/* ───────── 거르기 ───────── */
function inCat(p) { return cat === 'food' ? p.c !== 'o' : cat === 'fav' ? !!fav[p.id] : p.c === cat; }
function words() { return q.split(/\s+/).map(norm).filter(Boolean); }
function hits() {
  const w = words();
  if (only) return only;
  if (!w.length) return P.filter(inCat);
  const all = P.filter(p => w.every(t => p.z.includes(t))), a = all.filter(p => cat === 'fav' ? fav[p.id] : cat === 'food' || p.c === cat);
  wide = !a.length && all.length > 0; return wide ? all : a; // 고른 종류에 없으면 전체에서
}
function seenBox() { // 검색창 아래 ~ 판 위 = 실제로 보이는 지도
  const w = $('#map').offsetWidth, h = $('#map').offsetHeight, t = WIDE.matches ? 0 : 60, b = WIDE.matches ? h : Math.min(h, innerHeight - (sheet.offsetHeight - (snap === 'full' ? snaps().half : snaps()[snap]))), P2 = kakao.maps.Point, j = map.getProjection();
  const a = j.coordsFromContainerPoint(new P2(0, b)), c = j.coordsFromContainerPoint(new P2(w, t)); return { s: a.getLat(), n: c.getLat(), w: a.getLng(), e: c.getLng() };
}
function center() { if (map) { const b = seenBox(); return { y: (b.s + b.n) / 2, x: (b.w + b.e) / 2 }; } return me || { y: 37.5665, x: 126.978 }; }
function shown() {
  let a = hits();
  if (map && !q && !only && cat !== 'fav') { const b = seenBox(); a = a.filter(p => p.y > b.s && p.y < b.n && p.x > b.w && p.x < b.e); }
  const o = me && a.length && dist(me, center()) < 60000 ? me : center();
  const k = words()[0], rank = p => { if (!k) return 0; const n = norm(p.n); return n === k ? 0 : n.startsWith(k) ? 1 : n.includes(k) ? 2 : 3; };
  return a.map(p => [dist(o, p), p, rank(p)]).sort((m, n) => m[2] - n[2] || m[0] - n[0]);
}

/* ───────── 목록 ───────── */
function tagHtml(p, list) {
  const t = [], v = seen[p.id], add = (c, x) => t.push(`<em class="tag ${c}">${x}</em>`);
  if (v) add(v.r === 'no' ? 'no' : 'ok', `${VISIT[v.r][0]} ${VISIT[v.r][2]} ${esc(v.t.slice(5).replace('-', '/'))}`);
  if (p.nw && Date.now() - Date.parse(p.nw) < 30 * 864e5) add('new', '🆕 새로 등록');
  if (p.s & 1 && !list) add('ok', '식약처 등록');
  if (p.w) {
    if (p.w.st) add('cart', '🛒 개모차 · 이동장');
    if (p.w.sz) add('', esc(p.w.sz));
    if (p.w.z1) add('', '일부 구역');
  }
  return t.length ? `<span class="tags">${t.join('')}</span>` : '';
}
function row(d, p) {
  return `<div class="it"><button type="button" class="go" data-go="${p.id}">${logo(p)}<span class="tx"><b>${esc(p.n)}</b><span>${me ? `<strong>${p.q ? '약 ' : ''}${km(d)}</strong> · ` : ''}${esc(p.k)} · ${esc(area(p))}</span>${tagHtml(p, true)}</span></button><button type="button" class="star" data-fav="${p.id}" aria-pressed="${!!fav[p.id]}" aria-label="${esc(p.n)} 저장">${fav[p.id] ? '★' : '☆'}</button></div>`;
}
let last = '';
function draw(keep) {
  const a = shown(), L = $('#list'); let h = '';
  const name = only ? '이 자리에 있는 곳' : q ? `‘${q}’` : cat === 'fav' ? '저장한 곳' : map ? '이 화면에' : '전국';
  const t = `${esc(name)} <small>${a.length.toLocaleString()}곳${q && wide ? ' · 전체에서 찾음' : a.length && me ? ' · 가까운 순' : ''}</small>`;
  if (!cur) $('#title').innerHTML = t;
  if (!APP && (IOS || AND) && !LS.get('tip', 0) && !q && !only) h += '<div class="tip"><span>📲 홈 화면에 추가하면 앱처럼 열려요</span><button type="button" data-act="how">방법</button><button type="button" data-act="tipx" aria-label="안내 닫기">✕</button></div>';
  if (!me && map && !q && !only && cat !== 'fav' && !LS.get('nogeo', 0)) h += '<button type="button" class="big near" data-act="locate">📍 내 주변에서 찾기</button>';
  if (q && map) h += `<button type="button" class="move" data-act="place">📍 <span>지도를 ‘${esc(q)}’ 근처로 옮기기</span></button>`;
  if (only) h += '<button type="button" class="move" data-act="all">‹ 전체 목록으로</button>';
  if (!a.length) {
    h += cat === 'fav' && !q ? '<div class="msg"><b>아직 저장한 곳이 없어요</b>마음에 드는 곳의 ☆ 를 누르면 여기에 모여요.</div>'
      : q ? '<div class="msg"><b>이 이름으로는 못 찾았어요</b>역이나 동네 이름이면 위의 📍 를 눌러 보세요.</div>'
      : '<div class="msg"><b>이 화면에는 없어요</b>지도를 조금 넓혀 보세요.<button type="button" class="big" data-act="near">가장 가까운 곳 보기</button></div>';
  } else {
    h += a.slice(0, more).map(x => row(...x)).join('');
    if (a.length > more) h += `<button type="button" class="big w" data-act="more">더 보기 (${(a.length - more).toLocaleString()}곳 남음)</button>`;
  }
  if (h !== last) { const y = $('#body').scrollTop; L.innerHTML = last = h; if (!cur) $('#body').scrollTop = keep ? y : 0; }
}

/* ───────── 상세 ───────── */
function url(p) { return SITE + '/petmap/#' + p.id; }
const full = p => p.a.replace(/^서울 /, '서울특별시 ').replace(/^경기 /, '경기도 ').replace(/^전남광주 /, '전남광주통합특별시 ');
function find(p) { return p.n.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim() + ' ' + (p.d || p.a.split(' ')[1]); }
const rest = w => (w.m || '').split(/\s*,\s*/).filter(t => t && !/유모차|이동장|켄넬|이동가방|케이지/.test(t)).join(', ');
function detail(p) {
  const c = CAT[p.c], w = p.w, v = seen[p.id], T = p.t ? `<a href="tel:${esc(p.t)}">${esc(p.t)}</a>` : '';
  const dl = [['주소', `${esc(p.a)}${p.l ? ' <span class="sm">' + esc(p.l) + '</span>' : ''}<button type="button" class="lk" data-act="copy">복사</button>`], ['전화', T], ['시간', w && esc(w.o)], ['쉬는 날', w && esc(w.d)], ['주차', w && esc(w.pk)], ['홈페이지', w && w.h && `<a href="${esc(w.h)}" target="_blank" rel="noopener">열기</a>`]].filter(x => x[1]);
  let cond;
  if (w) {
    cond = [w.z && `<p><b>${esc(w.z)}</b></p>`, w.p && `<p>🐕 ${esc(w.p)}</p>`, w.st && '<p>🛒 <b>개모차나 이동장에 태우면 들어갈 수 있어요</b></p>', rest(w) && `<p>🦮 ${esc(rest(w))}</p>`, w.e && w.e.length && `<ul>${w.e.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, w.f && `<p>시설: ${esc(w.f)}</p>`, w.b && `<p>비치 용품: ${esc(w.b)}</p>`, w.r && `<p>빌려주는 것: ${esc(w.r)}</p>`].filter(Boolean).join('');
  } else cond = '<p>사장님이 구청 · 시청에 <b>반려동물 동반 음식점으로 등록한 곳</b>이에요.</p><p>크기 제한이나 개모차 · 이동장 조건은 가게마다 달라서, 처음 가기 전에 한 번 확인하는 게 좋아요.</p>';
  $('#detail').innerHTML = `<div class="d"><h2>${esc(p.n)}</h2><p class="s">${emo(p)} ${esc(p.k)} · ${me ? km(dist(me, p)) + ' · ' : ''}${esc(area(p))}</p>${tagHtml(p)}
  <section class="box"><h3>네이버 길찾기</h3>${p.q ? '<button type="button" class="nv" style="width:100%" data-nv="addr">네이버에서 주소로 찾기</button><p class="sm" style="margin-top:8px">정확한 좌표가 없는 곳이라 주소로 찾아 드려요.</p>' : '<div class="row"><button type="button" class="nv" data-nv="car"><span aria-hidden="true">🚗</span>자동차</button><button type="button" class="nv" data-nv="walk"><span aria-hidden="true">🚶</span>걷기</button><button type="button" class="nv" data-nv="public"><span aria-hidden="true">🚌</span>대중교통</button></div>'}<button type="button" class="big w" data-nv="search">네이버에서 사진 · 메뉴 보기</button>${p.t ? `<a class="big" href="tel:${esc(p.t)}">📞 전화로 확인하기</a>` : ''}</section>
  ${w && w.g ? `<figure class="ph"><img src="${esc(w.g)}" alt="${esc(p.n)} 사진" loading="lazy"><figcaption>사진 한국관광공사</figcaption></figure>` : ''}
  <section class="box"><h3>강아지 동반 조건</h3>${cond}</section>
  ${shot.get(p.id) ? `<figure class="ph"><img src="${esc(shot.get(p.id))}" alt="내가 넣은 ${esc(p.n)} 사진"><figcaption>내가 넣은 사진 · 이 폰에만 있어요 <button type="button" class="lk" data-act="delpic">지우기</button></figcaption></figure>` : ''}
  <section class="box"><h3>직접 가 봤어요?</h3><div class="row">${Object.entries(VISIT).map(([k, x]) => `<button type="button" class="vi" data-vi="${k}" aria-pressed="${!!v && v.r === k}"><span aria-hidden="true">${x[0]}</span>${x[1]}</button>`).join('')}</div>${v ? `<input id="memo" maxlength="80" placeholder="메모 (예: 테라스만 됨)" aria-label="메모" value="${esc(v.m || '')}">` : ''}<p class="sm" style="margin-top:8px">${v ? esc(v.t.replace(/-/g, '.')) + '에 표시했어요. ' : ''}이 기록은 이 폰에만 저장돼요.</p><label class="big w" style="margin-top:10px;cursor:pointer">📷 ${shot.get(p.id) ? '사진 바꾸기' : '내가 찍은 사진 넣기'}<input type="file" id="pic" accept="image/*" hidden></label></section>
  <section class="box"><dl>${dl.map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl></section>
  ${w && w.u ? `<section class="box"><h3>어떤 곳이에요?</h3><p>${esc(w.u)}</p></section>` : ''}
  <div class="bar" style="margin-top:12px"><button type="button" class="big w" style="margin:0" data-fav="${p.id}" aria-pressed="${!!fav[p.id]}">${fav[p.id] ? '★ 저장됨' : '☆ 저장'}</button><button type="button" class="big w" style="margin:0" data-act="share">친구에게 보내기</button></div>
  <p class="sm" style="margin:14px 4px 0">자료: ${[p.s & 1 && `식품의약품안전처 등록 명단 (${day(DAY)})`, w && `한국관광공사 (${day(w.day)} 수정)`].filter(Boolean).join(' · ')}</p></div>`;
}
let LATE = [];
function late() { if (!map || !kakao.maps.services) return; const S = kakao.maps.services, G = new S.Geocoder(); let n = LATE.length; LATE.forEach(p => G.addressSearch(full(p), (r, ok) => { if (ok === S.Status.OK && r.length) { p.y = +r[0].y; p.x = +r[0].x; P.push(p); } if (!--n) { pins(); if (!cur) draw(true); } })); }
let deep = null;                                        // 나들이의 자세한 글(detail.json) — 지도가 뜬 뒤에 한 번만 받음
function more2() { return deep || (deep = fetch('detail.json').then(r => r.json()).then(j => { for (const id in j) { const p = ID.get(id); if (p) p.w = Object.assign(p.w || {}, j[id], { full: 1 }); } }).catch(() => { deep = null; })); }
function openP(id, from) {
  const p = ID.get(id); if (!p) return;
  const was = cur; cur = p; detail(p); if (p.w && !p.w.full) more2().then(() => { if (cur === p && p.w.full) { const y = $('#body').scrollTop; detail(p); $('#body').scrollTop = y; } }); $('#list').hidden = true; $('#detail').hidden = false; $('#body').scrollTop = 0;
  $('#title').innerHTML = '<button type="button" id="back" class="lk" style="margin:0;font-size:16px;min-height:44px">‹ 목록으로</button>';
  if (from !== 'pop') history[was ? 'replaceState' : 'pushState']({ id }, '', '#' + id);
  if (!WIDE.matches && snap !== 'half') setSnap('half');
  mark(p, true);
}
function closeP(from) {
  if (!cur) return; cur = null; $('#detail').hidden = true; $('#detail').innerHTML = ''; $('#list').hidden = false; mark(null);
  if (from !== 'pop') { if (history.state && history.state.id) history.back(); else history.replaceState(null, '', location.pathname); }
  last = ''; draw(true);
}
addEventListener('popstate', () => { const id = location.hash.slice(1); if (id && ID.has(id)) openP(id, 'pop'); else closeP('pop'); });

/* ───────── 네이버로 보내기 (좌표 · 이름은 공공데이터만 씀) ───────── */
function links(p, how) {
  const n = encodeURIComponent(p.n), s = encodeURIComponent(how === 'addr' ? full(p) : find(p)), a = 'appname=' + encodeURIComponent(SITE), web = 'https://map.naver.com/p/search/' + s;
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

/* ───────── 아래 판 ───────── */
const sheet = $('#sheet'), root = document.documentElement; let snap = 'half', offY = 0;
const peek = () => 92 + (parseFloat(getComputedStyle(root).getPropertyValue('--sbx')) || 0);
function snaps() { const h = sheet.offsetHeight; return { full: 0, half: Math.max(0, h - Math.round(innerHeight * .47)), peek: Math.max(0, h - peek()) }; }
function put(y) { offY = y; root.style.setProperty('--off', y + 'px'); root.style.setProperty('--vis', (sheet.offsetHeight - y) + 'px'); }
function setSnap(s) {
  snap = s; sheet.dataset.snap = s; $('#locate').hidden = s === 'full' && !WIDE.matches; if (WIDE.matches) return;
  put(snaps()[s]); if (map && !cur && !only) draw(true); $('#snapbtn').setAttribute('aria-label', s === 'full' ? '목록 접기' : '목록 펼치기');
}
(() => {
  const g = $('#grab'); let y0 = 0, o0 = 0, on = false, t0 = 0, mv = 0;
  g.addEventListener('pointerdown', e => { if (WIDE.matches || e.target.closest('button')) return; on = true; y0 = e.clientY; o0 = offY; mv = 0; t0 = e.timeStamp; g.setPointerCapture(e.pointerId); sheet.classList.add('drag'); });
  g.addEventListener('pointermove', e => { if (!on) return; mv = e.clientY - y0; const s = snaps(); put(Math.min(s.peek, Math.max(0, o0 + mv))); });
  const end = (mv, dt) => {
    sheet.classList.remove('drag'); const s = snaps(), v = mv / Math.max(1, dt), o = ['full', 'half', 'peek'];
    if (Math.abs(v) > .45) return setSnap(o[Math.min(2, Math.max(0, o.indexOf(snap) + (v > 0 ? 1 : -1)))]);
    setSnap(o.reduce((a, b) => Math.abs(s[b] - offY) < Math.abs(s[a] - offY) ? b : a));
  };
  const up = e => {
    if (!on) return; on = false; if (Math.abs(mv) < 6) { sheet.classList.remove('drag'); return setSnap(snap === 'half' ? 'full' : 'half'); }
    end(mv, e.timeStamp - t0);
  };
  // 아이폰 지도처럼: 반쯤 열린 목록을 밀어 올리면 판이 먼저 올라가고, 맨 위에서 당기면 내려옴
  const b = $('#body'); let f = null;
  b.addEventListener('touchstart', e => { const t = e.touches[0]; f = WIDE.matches || e.touches.length > 1 || e.target.closest('input') ? null : { x: t.clientX, y: t.clientY, o: offY, t: e.timeStamp, k: 0, m: 0 }; }, { passive: true });
  b.addEventListener('touchmove', e => {
    if (!f) return; const t = e.touches[0], dy = t.clientY - f.y, dx = t.clientX - f.x;
    if (!f.k) { if (Math.hypot(dx, dy) < 7) return; if (Math.abs(dx) > Math.abs(dy)) { f = null; return; } f.k = (snap !== 'full' && (dy < 0 || b.scrollTop <= 0)) || (snap === 'full' && dy > 0 && b.scrollTop <= 0) ? 1 : 2; if (f.k === 1) sheet.classList.add('drag'); }
    if (f.k === 1) { if (e.cancelable) e.preventDefault(); f.m = dy; const s = snaps(); put(Math.min(s.peek, Math.max(0, f.o + dy))); }
  }, { passive: false });
  const fin = e => { if (f && f.k === 1) end(f.m, e.timeStamp - f.t); f = null; };
  b.addEventListener('touchend', fin); b.addEventListener('touchcancel', fin);
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  $('#snapbtn').onclick = () => setSnap(snap === 'full' ? 'half' : snap === 'half' ? 'full' : 'half');
})();

/* ───────── 지도 ───────── */
const icons = {};
function icon(p) {
  const c = p.c, key = c + emo(p); if (icons[key]) return icons[key];
  const s = 34, r = 3, v = document.createElement('canvas'); v.width = s * r; v.height = (s + 7) * r; const g = v.getContext('2d'); g.scale(r, r);
  g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 5; g.shadowOffsetY = 1.5; g.fillStyle = CAT[c].col; g.beginPath(); g.arc(17, 17, 14, 0, 7); g.fill(); g.beginPath(); g.moveTo(11.5, 28); g.lineTo(17, 36); g.lineTo(22.5, 28); g.fill();
  g.shadowColor = 'transparent'; g.fillStyle = '#fff'; g.beginPath(); g.arc(17, 17, 11.6, 0, 7); g.fill(); g.font = '14.5px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(emo(p), 17, 18);
  const k = kakao.maps; return icons[key] = new k.MarkerImage(v.toDataURL(), new k.Size(s, s + 7), { offset: new k.Point(17, 36) });
}
const same = (a, b) => Math.abs(a.x - b.x) < 3e-5 && Math.abs(a.y - b.y) < 3e-5;
function group(a) { if (a.length === 1) return openP(a[0].id); if (cur) closeP(); only = a; more = 40; draw(); if (snap === 'peek') setSnap('half'); }
function pins() { if (!map) return; const a = (only && !q ? P.filter(inCat) : hits()); clu.clear(); clu.addMarkers(a.map(p => p.m || (p.m = mk(p)))); }
function mk(p) {
  const k = kakao.maps, m = new k.Marker({ position: new k.LatLng(p.y, p.x), image: icon(p), title: p.n, clickable: true }); m.p = p;
  k.event.addListener(m, 'click', () => { const h = hits(), g = (only && !q ? P.filter(inCat) : h).filter(x => same(x, p)); group(g.length ? g : [p]); }); return m;
}
function goTo(at, lv) { // 검색창과 아래 판 사이 = 보이는 곳 가운데에 오게
  if (lv) map.setLevel(lv); map.setCenter(at); if (WIDE.matches) return;
  const h = sheet.offsetHeight - (snap === 'peek' ? snaps().peek : snaps().half), top = 118, mid = (top + innerHeight - h) / 2, j = map.getProjection(), c = j.containerPointFromCoords(at);
  map.setCenter(j.coordsFromContainerPoint(new kakao.maps.Point(c.x, c.y + $('#map').offsetHeight / 2 - mid)));
}
function exact(p) { // 좌표가 대략인 곳은 카카오 지도 위의 핀만 주소로 다시 맞춤 (저장하거나 네이버 링크에 쓰지 않음)
  if (!p.q || !map || !kakao.maps.services) return; const S = kakao.maps.services;
  new S.Geocoder().addressSearch(full(p), (r, ok) => {
    if (ok !== S.Status.OK || !r.length) return; const at = new kakao.maps.LatLng(+r[0].y, +r[0].x);
    if (p.m) p.m.setPosition(at); if (cur === p) { if (pin) pin.setPosition(at); goTo(at, Math.min(4, map.getLevel())); }
  });
}
function mark(p, move) {
  if (!map) return; if (pin) { pin.setMap(null); pin = null; } if (!p) return;
  const k = kakao.maps, at = new k.LatLng(p.y, p.x), el = document.createElement('div'); el.className = 'pin'; el.innerHTML = `<b>${esc(p.n)}</b><i></i>`;
  pin = new k.CustomOverlay({ position: at, content: el, yAnchor: 1.55, zIndex: 9 }); pin.setMap(map);
  if (move) goTo(at, Math.min(4, map.getLevel())); exact(p);
}
function fit(a) {
  if (!map || !a.length) return; const k = kakao.maps, b = new k.LatLngBounds(); a.forEach(p => b.extend(new k.LatLng(p.y, p.x)));
  if (a.length === 1) goTo(new k.LatLng(a[0].y, a[0].x), 4); else map.setBounds(b, 130, 30, WIDE.matches ? 30 : Math.max(40, sheet.offsetHeight - offY - 60), 30);
}
function start() {
  const k = kakao.maps, v = LS.get('view', null); map = new k.Map($('#map'), { center: new k.LatLng(v ? v.y : 36.25, v ? v.x : 127.85), level: v ? v.l : 13 });
  map.setMaxLevel(13); map.setCopyrightPosition(k.CopyrightPosition.BOTTOMLEFT, true);
  const st = (n, f) => ({ width: n + 'px', height: n + 'px', borderRadius: '50%', background: 'rgba(255,200,61,.94)', border: '3px solid #fff', boxShadow: '0 1px 6px rgba(90,60,0,.4)', color: '#3B2F24', textAlign: 'center', lineHeight: (n - 6) + 'px', fontWeight: '700', fontSize: f + 'px', boxSizing: 'border-box' });
  clu = new k.MarkerClusterer({ map, averageCenter: true, minLevel: 4, gridSize: 58, disableClickZoom: true, calculator: [10, 50, 200], styles: [st(38, 14), st(46, 15), st(54, 16), st(62, 17)] });
  k.event.addListener(clu, 'clusterclick', c => { const a = c.getMarkers().map(m => m.p); if (a.every(p => same(p, a[0]))) return group(a); map.setLevel(Math.max(1, map.getLevel() - 2), { anchor: c.getCenter() }); });
  let t; k.event.addListener(map, 'idle', () => { clearTimeout(t); t = setTimeout(() => { const c = map.getCenter(); LS.set('view', { y: +c.getLat().toFixed(5), x: +c.getLng().toFixed(5), l: map.getLevel() }); if (!cur && !only) draw(); }, 120); });
  k.event.addListener(map, 'dragstart', () => { if (only && !cur) { only = null; } });
  k.event.addListener(map, 'click', () => { if (cur) closeP(); else if (!WIDE.matches) setSnap('peek'); });
  pins(); if (!v) goTo(map.getCenter());
}
function place() {
  if (!map || !kakao.maps.services) return; const s = q;
  new kakao.maps.services.Places().keywordSearch(s, (r, ok) => {
    if (ok !== kakao.maps.services.Status.OK || !r.length) return toast(`‘${s}’ 위치를 못 찾았어요`);
    setQ(''); goTo(new kakao.maps.LatLng(+r[0].y, +r[0].x), 5); $('#q').blur(); toast(`‘${s}’ 근처예요`);
  }, { location: map.getCenter() });
}

/* ───────── 내 위치 ───────── */
function locate(quiet) {
  if (!navigator.geolocation) return quiet || toast('이 기기에서는 위치를 쓸 수 없어요');
  const b = $('#locate'); b.classList.add('wait');
  navigator.geolocation.getCurrentPosition(r => {
    b.classList.remove('wait'); const at0 = { y: r.coords.latitude, x: r.coords.longitude };
    if (P.length && Math.min(...P.map(p => dist(at0, p))) > 60000) return quiet || toast('지금 있는 곳 근처에는 아직 없어요');
    b.classList.add('on'); me = at0; only = null; LS.set('nogeo', 0);
    if (map) { const at = new kakao.maps.LatLng(me.y, me.x); if (meDot) meDot.setMap(null); const e = document.createElement('div'); e.className = 'me'; meDot = new kakao.maps.CustomOverlay({ position: at, content: e, zIndex: 3, xAnchor: .5, yAnchor: .5 }); meDot.setMap(map); if (!(quiet && cur)) goTo(at, 5); }
    if (cur) detail(cur); else draw();
  }, e => {
    b.classList.remove('wait'); if (quiet) return;
    if (e.code === 1) { LS.set('nogeo', 1); last = ''; if (!cur) draw(true); }
    if (e.code === 1) dlg(`<h2>위치 권한이 꺼져 있어요</h2>${IOS ? '<p>아이폰 <b>설정 → 개인정보 보호 및 보안 → 위치 서비스 → Safari 웹사이트</b>에서 <b>앱을 사용하는 동안</b>으로 바꿔 주세요.</p>' : '<p>브라우저 설정에서 이 사이트의 위치 권한을 허용해 주세요.</p>'}<p>위치를 안 켜도 동네나 역 이름으로 찾을 수 있어요.</p>`); else toast('위치를 못 찾았어요. 잠시 뒤에 다시 눌러 주세요');
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}

/* ───────── 안내 창 ───────── */
function dlg(h) { $('#dlgbody').innerHTML = h; const d = $('#dlg'); if (!d.open) d.showModal(); $('#dlgbody').focus({ preventScroll: true }); d.scrollTop = 0; }
const HOW = () => IOS ? '<h2>홈 화면에 추가하기</h2><ol><li>사파리에서 이 화면을 열어요.</li><li>주소창 왼쪽의 <b>≡</b> 를 누르고 <b>공유</b>를 눌러요. (아래에 네모와 화살표 모양 버튼이 보이면 그걸 바로 눌러요.)</li><li><b>더 보기 ∨</b> 를 누르고 <b>홈 화면에 추가</b>를 눌러요.</li><li>오른쪽 위 <b>추가</b>를 누르면 끝이에요.</li></ol>' : '<h2>홈 화면에 추가하기</h2><ol><li>크롬 오른쪽 위 <b>⋮</b> 를 눌러요.</li><li><b>홈 화면에 추가</b>를 눌러요.</li></ol>';
const INFO = () => { const n = f => P.filter(f).length.toLocaleString(); return `<h2>애견동반</h2><p>강아지랑 같이 들어갈 수 있는 곳을 모은 지도예요. <b>전국</b>을 볼 수 있어요.</p><p>먹는 곳 <b>${n(p => p.c !== 'o')}곳</b> · 나들이 <b>${n(p => p.c === 'o')}곳</b></p>
<h3>이렇게 봐 주세요</h3><ul><li><b>식약처 등록</b>: 사장님이 구청 · 시청에 반려동물 동반 음식점으로 등록한 곳이에요.</li><li><b>개모차 · 이동장</b>: 강아지를 태우거나 넣으면 들어갈 수 있는 곳이에요.</li><li>조건이 바뀌었을 수 있으니 처음 가는 곳은 미리 확인하는 게 좋아요.</li></ul>
<h3>자료</h3><ul><li>식품의약품안전처 식품안전나라 「반려동물 동반출입 음식점」 (${day(DAY)} 명단)</li><li>한국관광공사 「반려동물 동반여행 서비스」</li><li>위치 · 업종: 소상공인시장진흥공단 상가정보, 서울 열린데이터광장 음식점 인허가</li><li>지도: 카카오맵</li></ul>
<h3>내 정보</h3><p>내 위치는 이 앱이 따로 모으지 않아요. 저장 · 방문 기록은 이 폰에만 있어서, 앱을 지우면 같이 지워져요.</p>${APP ? '' : HOW().replace('h2', 'h3').replace('/h2', '/h3')}<p class="sm">버전 ${VER}</p>`; };
$('#dlgx').onclick = () => $('#dlg').close(); $('#dlg').onclick = e => { if (e.target === $('#dlg')) $('#dlg').close(); };
$('#info').onclick = () => dlg(INFO());

/* ───────── 누르기 ───────── */
function setQ(s) { q = s.trim(); if ($('#q').value.trim() !== q) $('#q').value = s; $('#clear').hidden = !s; only = null; more = 40; if (cur) closeP(); pins(); draw(); }
function chips() { $('#chips').innerHTML = CHIPS.map(([k, n]) => `<button type="button" data-cat="${k}" aria-pressed="${k === cat}">${n}</button>`).join(''); const on = $('#chips [aria-pressed=true]'), c = $('#chips'); if (on && !WIDE.matches) c.scrollTo({ left: on.offsetLeft - (c.offsetWidth - on.offsetWidth) / 2, behavior: map ? 'smooth' : 'auto' }); }
$('#chips').onclick = e => { const b = e.target.closest('[data-cat]'); if (!b) return; cat = b.dataset.cat; LS.set('cat', cat); only = null; more = 40; if (cur) closeP(); chips(); pins(); draw(); if (snap === 'peek') setSnap('half'); if (cat === 'fav' && !q) { const a = hits(); if (a.length) fit(a); } };
let qt; $('#q').oninput = e => { clearTimeout(qt); const s = e.target.value; $('#clear').hidden = !s; qt = setTimeout(() => setQ(s), 220); };
$('#q').onfocus = () => { if (!WIDE.matches) setSnap('full'); };
$('#clear').onclick = () => { setQ(''); $('#q').focus(); };
$('#search').onsubmit = e => { e.preventDefault(); clearTimeout(qt); setQ($('#q').value); $('#q').blur(); if (!q) return; if (!WIDE.matches) setSnap('half'); const a = hits(); if (a.length) fit(a); else place(); };
$('#locate').onclick = () => locate(false);
$('#body').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) return openP(d.go);
  if (d.fav) { if (fav[d.fav]) delete fav[d.fav]; else fav[d.fav] = 1; LS.set('fav', fav); const on = !!fav[d.fav]; b.setAttribute('aria-pressed', on); b.textContent = b.classList.contains('star') ? (on ? '★' : '☆') : (on ? '★ 저장됨' : '☆ 저장'); last = ''; if (cat === 'fav') { pins(); if (!cur) draw(true); } return toast(on ? '저장했어요' : '저장을 지웠어요'); }
  if (d.nv) return naver(cur, d.nv);
  if (d.vi) { const o = seen[cur.id]; if (o && o.r === d.vi) delete seen[cur.id]; else seen[cur.id] = { r: d.vi, t: new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), m: o ? o.m : '' }; LS.set('seen', seen); const y = $('#body').scrollTop; detail(cur); $('#body').scrollTop = y; last = ''; return; }
  switch (d.act) {
    case 'more': more += 60; return draw(true);
    case 'how': return dlg(HOW());
    case 'tipx': LS.set('tip', 1); last = ''; return draw(true);
    case 'place': return place();
    case 'delpic': return delPhoto(cur.id);
    case 'locate': return locate(false);
    case 'all': only = null; return draw();
    case 'near': { const c = me || center(), a = hits().map(p => [dist(c, p), p]).sort((m, n) => m[0] - n[0]); if (a.length) { fit(a.slice(0, 1).map(x => x[1])); openP(a[0][1].id); } return; }
    case 'copy': try { await navigator.clipboard.writeText(cur.a + (cur.l ? ' ' + cur.l : '')); toast('주소를 복사했어요'); } catch { toast(cur.a); } return;
    case 'share': { const s = { title: cur.n, text: `${cur.n} — 강아지랑 갈 수 있는 ${CAT[cur.c].n}\n${cur.a}`, url: url(cur) }; if (navigator.share) { try { await navigator.share(s); } catch { } } else { try { await navigator.clipboard.writeText(s.text + '\n' + s.url); toast('링크를 복사했어요'); } catch { toast(s.url); } } }
  }
};
$('#body').addEventListener('change', e => {
  if (e.target.id === 'pic' && cur && e.target.files[0]) return putPhoto(cur.id, e.target.files[0]); if (e.target.id === 'memo' && cur && seen[cur.id]) { seen[cur.id].m = e.target.value.trim(); LS.set('seen', seen); toast('메모를 저장했어요'); } });
$('#title').onclick = e => { if (e.target.closest('#back')) closeP(); };
$('#body').addEventListener('error', e => { if (e.target.tagName === 'IMG') { const f = e.target.closest('figure'); if (f) f.remove(); else e.target.remove(); } }, true);

/* 켜 둔 앱으로 돌아왔을 때 새 버전이 있으면 새로 엶 (가게를 보고 있을 때는 그대로) */
let hid = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { hid = Date.now(); return; }
  if (!hid || Date.now() - hid < 60000 || cur) return;
  try { const v = ((await (await fetch('sw.js', { cache: 'no-store' })).text()).match(/petmap-([\d.]+)/) || [])[1]; if (v && v !== VER && !cur) location.reload(); } catch { }
});

window.petmap = { links, get places() { return P; }, get map() { return map; }, ver: VER }; // 확인용

/* ───────── 시작 ───────── */
function sdk() {
  return new Promise((ok, no) => {
    if (!window.KAKAO_KEY) return no(new Error('no key')); const s = document.createElement('script'); s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${window.KAKAO_KEY}&libraries=clusterer,services&autoload=false`;
    s.onload = () => { try { kakao.maps.load(ok); } catch (e) { no(e); } }; s.onerror = () => no(new Error('sdk')); document.head.append(s); setTimeout(() => no(new Error('timeout')), 15000);
  });
}
function size() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;height:env(safe-area-inset-bottom,0px)'; document.body.append(d); root.style.setProperty('--sbx', d.offsetHeight + 'px'); d.remove(); setSnap(snap); if (map) map.relayout(); }
addEventListener('resize', () => { if (document.activeElement !== $('#q')) size(); }); WIDE.addEventListener('change', size);
(async () => {
  sheet.classList.add('drag'); chips(); size(); requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.remove('drag'))); setTimeout(() => sheet.classList.remove('drag'), 400);
  const m = sdk().catch(e => e);
  try {
    const r = await fetch('data.json'); if (!r.ok) throw new Error(r.status); const j = await r.json(); DAY = j.day; P = j.p;
    LATE = P.filter(p => p.q === 2); P = P.filter(p => p.q !== 2);
    for (const p of [...P, ...LATE]) { p.z = norm([p.n, p.a, p.d || '', p.k, CAT[p.c].n, p.c === 'b' ? '베이커리' : ''].join(' ')); ID.set(p.id, p); }
  } catch { $('#title').textContent = '자료를 못 불러왔어요'; $('#list').innerHTML = '<div class="msg"><b>인터넷 연결을 확인해 주세요</b><button type="button" class="big" onclick="location.reload()">다시 불러오기</button></div>'; return; }
  draw(); const e = await m; if (e instanceof Error) { $('#map').classList.add('off'); console.warn('지도', e.message); } else start();
  const id = location.hash.slice(1); if (id && ID.has(id)) { history.replaceState(null, '', location.pathname); openP(id); } else draw();
  setTimeout(() => { more2(); late(); }, 1500); photos();
  try { const s = await navigator.permissions.query({ name: 'geolocation' }); if (s.state === 'granted') locate(true); } catch { }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
})();
