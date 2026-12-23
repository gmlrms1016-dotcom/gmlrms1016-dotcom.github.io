'use strict';
(() => {
const VER = '2.4.5', SITE = 'https://gmlrms1016-dotcom.github.io';
const CAT = {
  c: { n: '카페', i: 'cafe', col: '#8A5A33' }, f: { n: '식당', i: 'dish', col: '#D4502E' }, b: { n: '빵집', i: 'bread', col: '#B96F0C' }, p: { n: '술집', i: 'beer', col: '#6857AE' },
  h: { n: '숙소', i: 'hotel', col: '#2C6BAE' }, o: { n: '나들이', i: 'tree', col: '#2E7B4E' }, v: { n: '동물병원', i: 'vet', col: '#C4324C' },
  r: { n: '동물약국', i: 'pill', col: '#0E7C86' }, s: { n: '용품샵', i: 'petshop', col: '#A83F86' }, g: { n: '미용', i: 'scissors', col: '#7A5AC8' }, d: { n: '호텔 · 유치원', i: 'kennel', col: '#5B7A1E' }, z: { n: '장례', i: 'heart', col: '#5F6672' }
};
const EAT = 'cfbp', FAR = 'vrsgdz';                    // 먹는 곳 · 고를 때만 따로 받는 종류 (cat/<글자>.json)
/* 종류 고르는 판 — 'o:말' = 나들이 가운데 그 종류만 */
const CATS = [
  ['먹기', [['food', 'food', '먹는 곳 전체'], ['c', 'cafe', '카페'], ['f', 'dish', '식당'], ['b', 'bread', '빵집'], ['p', 'beer', '술집'], ['dog', 'dog', '애견카페']]],
  ['놀기 · 자기', [['o', 'tree', '나들이 전체'], ['h', 'hotel', '숙소'], ['o:놀이터', 'paw', '놀이터'], ['o:공원', 'sign', '공원 · 산책'], ['o:바다|항구', 'sea', '바다'], ['o:^산$|계곡|폭포|휴양림|출렁', 'mountain', '산 · 계곡'], ['o:호수|습지', 'lake', '호수 · 강'], ['o:박물관|미술관|전시|복합', 'museum', '박물관 · 미술관'], ['o:역사|사찰|성지|마을', 'hanok', '한옥 · 마을'], ['o:쇼핑|기념품|서점', 'bag', '쇼핑몰 · 시장'], ['o:테마|체험|레포츠|명소|캠핑', 'ferris', '체험 · 명소']]],
  ['강아지 돌보기', [['v', 'vet', '동물병원'], ['r', 'pill', '동물약국'], ['s', 'petshop', '용품샵'], ['g', 'scissors', '미용'], ['d', 'kennel', '호텔 · 유치원'], ['z', 'heart', '장례']]]
];
const CHIPS = ['food', 'c', 'f', 'b', 'dog', 'h', 'o', 's', 'v', 'g', 'd', 'r', 'p', 'z'], CAT1 = Object.fromEntries(CATS.flatMap(g => g[1]).concat([['fav', 'star', '저장']]).map(c => [c[0], c]));
const VISIT = { ok: ['thumb', '그냥 들어감', '내가 확인 · 들어감'], cart: ['stroller', '개모차로 들어감', '내가 확인 · 개모차'], no: ['no', '안 된다고 함', '내가 확인 · 안 됨'] };
const $ = s => document.querySelector(s);
const ic = (n, c) => `<svg class="ic${c ? ' ' + c : ''}" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;   // 전용 아이콘 (icons.js)
/* 가게마다 다르게 — 종류 아이콘 + 내가 넣은 사진 */
const KIND = [[/애견|댕댕|멍|도그|dog|펫|pet|개카페|강아지|퍼피|puppy/i, 'dog', 'food'], ['피자', 'pizza'], ['치킨', 'leg'], ['돼지고기', 'meat'], ['소고기', 'meat'], ['정육', 'meat'], ['족발', 'meat'], ['곱창', 'stew'], ['초밥', 'sushi'], ['횟집', 'fish'], ['해산물', 'shrimp'], ['냉면', 'noodle'], ['국수', 'noodle'], ['베트남', 'noodle'], ['마라탕', 'chili'], ['중국', 'dumpling'], ['중식', 'dumpling'], ['파스타', 'pasta'], ['양식', 'pasta'], ['버거', 'burger'], ['분식', 'skewer'], ['돈가스', 'rice'], ['일식', 'onigiri'], ['국·탕', 'stew'], ['닭', 'leg'], ['한식', 'rice'], ['토스트', 'toast'], ['간이', 'toast'], ['세계', 'globe'], ['동남아', 'noodle'], ['아이스크림', 'ice'], ['맥주', 'beer'], ['주점', 'sake'], ['술집', 'sake'],
  ['놀이터', 'paw'], ['글램핑', 'tent'], ['펜션', 'house'], ['바다', 'sea'], ['항구', 'anchor'], ['계곡', 'drop'], ['폭포', 'drop'], ['호수', 'lake'], ['습지', 'reed'], ['산책길', 'sign'], ['휴양림', 'pine'], ['산', 'mountain'], ['출렁다리', 'bridge'], ['사찰', 'pagoda'], ['성지', 'church'], ['역사', 'hanok'], ['마을', 'village'], ['테마파크', 'ferris'], ['전시', 'frame'], ['복합', 'shop'], ['레포츠', 'boat'], ['체험', 'basket'], ['명소', 'camera'], ['박물관', 'museum'], ['미술관', 'frame'], ['쇼핑', 'bag'], ['캠핑', 'tent'], ['공원', 'tree'], ['기념품', 'bag'], ['서점', 'shop']];
const emo = p => { if (p.e) return p.e; const h = KIND.find(([k, , f]) => typeof k === 'string' ? p.k.includes(k) : f && EAT.includes(p.c) && k.test(p.n)); return p.e = h ? h[1] : CAT[p.c].i; };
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
  const pic = shot.get(p.id) || (p.w && p.w.gt);
  return pic ? `<span class="em pic" aria-hidden="true"><img src="${esc(pic)}" alt="" loading="lazy"><i>${ic(emo(p))}</i></span>` : `<span class="em" aria-hidden="true">${ic(emo(p))}</span>`;
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('petmap.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('petmap.' + k, JSON.stringify(v)); } catch { toast('저장 공간이 막혀 있어서 저장하지 못했어요'); } }
};
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), AND = /Android/.test(UA);
const APP = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const PLAY = AND && (() => { try { if (document.referrer.startsWith('android-app://')) sessionStorage.setItem('petmap.play', 1); return !!sessionStorage.getItem('petmap.play'); } catch { return false; } })();   // 플레이 스토어 앱으로 열었는지
const WIDE = matchMedia('(min-width:860px)');

let wide = false, P = [], ID = new Map(), DAY = '', map = null, me = null, cat = LS.get('cat', 'food'), VDAY = '', q = '', cur = null, only = null, more = 40, pin = null, meDot = null, fixed = false;
let fav = LS.get('fav', {}), seen = LS.get('seen', {});
if (!CAT1[cat]) cat = 'food';

/* ───────── 작은 도구 ───────── */
const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/[\s()\[\]·.,'"&\-_/]/g, '');
const dist = (a, b) => { const r = Math.PI / 180, x = (b.x - a.x) * r * Math.cos((a.y + b.y) / 2 * r), y = (b.y - a.y) * r; return Math.hypot(x, y) * 6371000; };
const km = m => m < 995 ? Math.max(10, Math.round(m / 10) * 10) + 'm' : (m < 9950 ? (m / 1000).toFixed(1) : Math.round(m / 1000)) + 'km';
const area = p => p.a.split(' ').slice(0, 3).filter((t, i) => !i || /[시군구]$/.test(t)).join(' ') + (p.d ? ' ' + p.d : '');
const day = d => { const t = String(d).replace(/\D/g, ''); return t.slice(0, 4) + '.' + t.slice(4, 6) + '.' + t.slice(6, 8); };
let tt; function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }

/* ───────── 거르기 ───────── */
let sub = null;                                         // 'o:바다' 같은 세부 종류의 정규식
function inCat(p) { return cat === 'food' ? EAT.includes(p.c) : cat === 'fav' ? !!fav[p.id] : cat === 'dog' ? EAT.includes(p.c) && emo(p) === 'dog' : cat[1] === ':' ? p.c === 'o' && (sub && sub.k === cat ? sub : (sub = { k: cat, r: new RegExp(cat.slice(2)) })).r.test(p.k) : p.c === cat; }
/* 이런 말로 찾으면 따로 받는 종류까지 */
const ASK = [['v', /병원|의료|메디|수의/], ['r', /약국/], ['s', /용품|사료|간식|펫샵|펫마트|몰리스/], ['g', /미용|그루밍|살롱|목욕/], ['d', /호텔|유치원|위탁|데이케어/], ['z', /장례|화장/]];
const asked = q => ASK.filter(a => a[1].test(q)).map(a => a[0]);
function words() { return q.split(/\s+/).map(norm).filter(Boolean); }
function hits() {
  const w = words();
  if (only) return only;
  if (!w.length) return P.filter(inCat);
  const ok = asked(q).concat(cat), all = P.filter(p => (!FAR.includes(p.c) || ok.includes(p.c) || deepQ === q) && w.every(t => p.z.includes(t))), a = all.filter(p => cat === 'fav' ? fav[p.id] : cat === 'food' || inCat(p));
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
  mineD = !!me && dist(me, center()) < 60000; const o = mineD ? me : center();
  const k = a.length > 40 ? '' : words()[0], rank = p => { if (!k) return 0; const n = norm(p.n); return n === k ? 0 : n.startsWith(k) ? 1 : n.includes(k) ? 2 : 3; };
  return a.map(p => [dist(o, p), p, rank(p)]).sort((m, n) => m[2] - n[2] || m[0] - n[0]);
}

/* ───────── 목록 ───────── */
function tagHtml(p, list) {
  const t = [], v = seen[p.id], add = (c, x) => t.push(`<em class="tag ${c}">${x}</em>`);
  if (v) add(v.r === 'no' ? 'no' : 'ok', `${ic(VISIT[v.r][0])}${VISIT[v.r][2]} ${esc(v.t.slice(5).replace('-', '/'))}`);
  if (p.nw && Date.now() - Date.parse(p.nw) < 30 * 864e5) add('new', ic('new') + '새로 등록');
  if (p.s & 1 && !list) add('ok', ic('check') + '식약처 등록');
  if (p.c === 'v' && /24\s*시/.test(p.n)) add('cart', ic('moon') + '24시');
  if (p.w) {
    if (p.w.st) add('cart', ic('stroller') + '개모차 · 이동장');
    if (p.w.sz) add('', esc(p.w.sz));
    if (p.w.z1) add('', '일부 구역');
  }
  return t.length ? `<span class="tags">${t.join('')}</span>` : '';
}
const nearby = p => region(p, 2)[1] + (p.d ? ' ' + region(p, 1)[1] : '');   // 목록에서 거리가 나올 때는 짧게 — 성동구 성수동 (좁은 폰에서 동 이름이 안 잘리게)
function row(d, p) {
  return `<div class="it"><button type="button" class="go" data-go="${p.id}">${logo(p)}<span class="tx"><b>${esc(p.n)}</b><span>${mineD ? `<strong>${p.q ? '약 ' : ''}${km(d)}</strong> · ` : ''}${esc(p.k)} · ${esc(mineD ? nearby(p) : area(p))}</span>${tagHtml(p, true)}</span></button><button type="button" class="star" data-fav="${p.id}" aria-pressed="${!!fav[p.id]}" aria-label="${esc(p.n)} 저장">${ic(fav[p.id] ? 'starf' : 'star')}</button></div>`;
}
let last = '';
function draw(keep) {
  const a = shown(), L = $('#list'); let h = '';
  const name = only ? '이 자리에 있는 곳' : q ? `‘${q}’` : cat === 'fav' ? '저장한 곳' : map ? '이 화면에' : '전국';
  const t = `${esc(name)} <small>${a.length.toLocaleString()}곳${q && wide ? ' · 전체에서 찾음' : a.length > 1 && mineD ? ' · 가까운 순' : ''}</small>`;
  if (!cur) $('#title').innerHTML = t;
  if (!APP && (IOS || AND) && !LS.get('tip', 0) && !q && !only) h += '<div class="tip">${TIP}<span>홈 화면에 추가하면 앱처럼 열려요</span><button type="button" data-act="how">방법</button><button type="button" data-act="tipx" aria-label="안내 닫기">${X}</button></div>'.replace('${TIP}', ic('addhome')).replace('${X}', ic('close'));
  if (!me && map && !q && !only && cat !== 'fav' && !LS.get('nogeo', 0)) h += '<button type="button" class="big near" data-act="locate">' + ic('locate') + '내 주변에서 찾기</button>';
  if (q && map) h += `<button type="button" class="move" data-act="place">${ic('pin')}<span>지도를 ‘${esc(q)}’ 근처로 옮기기</span></button>`;
  if (only) h += '<button type="button" class="move" data-act="all">' + ic('back') + '전체 목록으로</button>';
  if (!a.length) {
    h += cat === 'fav' && !q ? '<div class="msg"><b>아직 저장한 곳이 없어요</b>마음에 드는 곳의 별을 누르면 여기에 모여요.</div>'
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
const rest = w => (w.m || '').split(/\s*,\s*/).filter(t => t && !/유모차|이동장|켄넬|이동가방|케이지/.test(t)).join(', ');
function hours(p) { // 공공데이터에 시간이 있으면 보여 주고, 지금 시간은 네이버 가게 화면으로
  const o = p.w && p.w.o || p.o, d = String(p.w && p.w.o ? p.w.src === 'k' ? p.w.day : '' : p.od || '');
  return `${o ? esc(o) + (d ? ` <span class="sm">${d.slice(0, 4)}년 ${+d.slice(4, 6)}월 조사</span>` : '') + '<br>' : ''}<a class="lk" style="margin:0;padding:0" href="${esc(links(p, 'search').web)}" target="_blank" rel="noopener">${o ? '지금 시간 확인하기' : '네이버에서 시간 보기'}</a>`;
}
const CARE = { v: p => (/24\s*시/.test(p.n) ? '이름에 24시가 들어간 병원이에요. 밤에는 응급만 보는 곳도 있으니 ' : '진료 시간은 병원마다 달라요. ') + '<b>가기 전에 전화로 확인</b>해 주세요.', r: () => '강아지 약을 파는 약국으로 조사된 곳이에요. 찾는 약이 있는지 <b>전화로 먼저 확인</b>해 주세요.', s: () => '강아지 · 고양이 용품을 파는 가게예요. 강아지랑 같이 들어갈 수 있는지는 가게마다 달라요.', g: () => '예약제인 곳이 많아요. <b>전화로 예약</b>하고 가 주세요.', d: () => '맡기기 전에 <b>예방접종 · 중성화 조건</b>을 전화로 확인해 주세요.', z: () => '24시간 상담하는 곳이 많아요. 먼저 전화해 보세요.' };
function detail(p) {
  const w = p.w, v = seen[p.id], K = KK.get(p.id), tel = p.t || (K && K.t) || '', T = tel ? `<a href="tel:${esc(tel)}">${esc(tel)}</a>${p.t ? '' : ' <span class="sm">카카오맵</span>'}` : '';
  const dl = [['주소', `${esc(p.a)}${p.l ? ' <span class="sm">' + esc(p.l) + '</span>' : ''}<button type="button" class="lk" data-act="copy">복사</button>`], ['전화', T], ['업종', K && K.k && esc(K.k)], ['영업시간', hours(p)], ['쉬는 날', esc(w && w.d || p.f)], ['주차', w && esc(w.pk)], ['홈페이지', w && w.h && `<a href="${esc(w.h)}" target="_blank" rel="noopener">열기</a>`]].filter(x => x[1]);
  let cond;
  if (w) {
    cond = [w.z && `<p><b>${esc(w.z)}</b></p>`, w.p && `<p>${ic('dog')} ${esc(w.p)}</p>`, w.st && `<p>${ic('stroller')} <b>개모차나 이동장에 태우면 들어갈 수 있어요</b></p>`, rest(w) && `<p>${ic('collar')} ${esc(rest(w))}</p>`, w.e && w.e.length && `<ul>${w.e.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, w.f && `<p>시설: ${esc(w.f)}</p>`, w.b && `<p>비치 용품: ${esc(w.b)}</p>`, w.r && `<p>빌려주는 것: ${esc(w.r)}</p>`].filter(Boolean).join('');
  } else if (CARE[p.c]) cond = `<p>${CARE[p.c](p)}</p>`;
  else cond = '<p>사장님이 구청 · 시청에 <b>반려동물 동반 음식점으로 등록한 곳</b>이에요.</p><p>크기 제한이나 개모차 · 이동장 조건은 가게마다 달라서, 처음 가기 전에 한 번 확인하는 게 좋아요.</p>';
  $('#detail').innerHTML = `<div class="d"><h2>${esc(p.n)}</h2><p class="s">${ic(emo(p))} ${esc(p.k)} · ${me ? km(dist(me, p)) + ' · ' : ''}${esc(area(p))}</p>${tagHtml(p)}
  <section class="box"><h3>길찾기</h3>${p.q ? '' : `<div class="row4">${MODES.map(m => `<button type="button" class="rt" data-rt="${m[0]}">${ic(m[1])}${m[2]}</button>`).join('')}</div><p class="sm" style="margin:12px 0 7px">네이버 지도 앱으로 안내받기</p>`}${p.q ? '<button type="button" class="nv" style="width:100%" data-nv="addr">네이버에서 주소로 찾기</button><p class="sm" style="margin-top:8px">정확한 좌표가 없는 곳이라 주소로 찾아 드려요.</p>' : `<div class="row">${[['car', '자동차'], ['walk', '걷기'], ['public', '대중교통']].map(([k, n]) => `<button type="button" class="nv" data-nv="${k}">${ic(k === 'public' ? 'bus' : k)}${n}</button>`).join('')}</div>`}${tel ? `<a class="big" href="tel:${esc(tel)}">${ic('phone')} 전화로 확인하기</a>` : ''}</section>
  <section class="box"><h3>후기 · 별점 · 사진${EAT.includes(p.c) ? ' · 메뉴' : ''}</h3><a class="big" style="margin-top:0" href="${esc(links(p, 'search').web)}" target="_blank" rel="noopener">${ic('camera')} 네이버에서 사진${EAT.includes(p.c) ? ' · 메뉴' : ''} · 후기 보기</a><a class="big w" href="${esc(kurl(p))}" target="_blank" rel="noopener">${ic('star')} 카카오맵에서 ${K && K.no ? '찾아보기' : '후기 · 별점 보기'}</a>${K && K.no ? '<p class="sm" style="margin-top:10px">카카오맵에서 같은 이름을 못 찾았어요. 이름이 바뀌었거나 문을 닫았을 수 있으니 가기 전에 꼭 확인해 주세요.</p>' : ''}</section>
  ${w && w.g ? `<figure class="ph"><img src="${esc(w.g)}" alt="${esc(p.n)} 사진" loading="lazy"><figcaption>사진 한국관광공사</figcaption></figure>` : ''}
  <section class="box"><h3>${CARE[p.c] ? '가기 전에' : '강아지 동반 조건'}</h3>${cond}${w && w.src === 'k' ? `<p class="sm" style="margin-top:8px">${w.day.slice(0, 4)}년 ${+w.day.slice(4, 6)}월에 조사한 자료예요. 예약할 때 강아지랑 간다고 꼭 말해 주세요.</p>` : ''}</section>
  ${shot.get(p.id) ? `<figure class="ph"><img src="${esc(shot.get(p.id))}" alt="내가 넣은 ${esc(p.n)} 사진"><figcaption>내가 넣은 사진 · 이 폰에만 있어요 <button type="button" class="lk" data-act="delpic">지우기</button></figcaption></figure>` : ''}
  ${CARE[p.c] ? '' : `<section class="box"><h3>직접 가 봤어요?</h3><div class="row">${Object.entries(VISIT).map(([k, x]) => `<button type="button" class="vi" data-vi="${k}" aria-pressed="${!!v && v.r === k}">${ic(x[0])}${x[1]}</button>`).join('')}</div>${v ? `<input id="memo" maxlength="80" placeholder="메모 (예: 테라스만 됨)" aria-label="메모" value="${esc(v.m || '')}">` : ''}<p class="sm" style="margin-top:8px">${v ? esc(v.t.replace(/-/g, '.')) + '에 표시했어요. ' : ''}이 기록은 이 폰에만 저장돼요.</p><label class="big w" style="margin-top:10px;cursor:pointer">${ic('camera')} ${shot.get(p.id) ? '사진 바꾸기' : '내가 찍은 사진 넣기'}<input type="file" id="pic" accept="image/*" hidden></label></section>`}
  <section class="box"><dl>${dl.map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl></section>
  ${K && K.pk && K.pk.length ? `<section class="box"><h3>${ic('park')} 근처 주차장</h3><ul class="pk">${K.pk.map(x => `<li><a href="${esc(x.u)}" target="_blank" rel="noopener"><b>${esc(x.n)}</b><span>${km(x.d)}</span></a></li>`).join('')}</ul><p class="sm" style="margin-top:8px">가게에서 직선으로 잰 거리예요. 요금 · 시간은 눌러서 카카오맵에서 확인해 주세요.</p></section>` : ''}
  ${ad('detail', 300, 250)}
  ${w && w.u ? `<section class="box"><h3>어떤 곳이에요?</h3><p>${esc(w.u)}</p></section>` : ''}
  <div class="bar" style="margin-top:12px"><button type="button" class="big w" style="margin:0" data-fav="${p.id}" aria-pressed="${!!fav[p.id]}">${ic(fav[p.id] ? 'starf' : 'star')} ${fav[p.id] ? '저장됨' : '저장'}</button><button type="button" class="big w" style="margin:0" data-act="share">${ic('share')} 친구에게 보내기</button></div>
  <p class="sm" style="margin:14px 4px 0">자료: ${[p.s & 1 && `식품의약품안전처 등록 명단 (${day(DAY)})`, p.s & 4 && w && `한국문화정보원 반려동물 동반 문화시설 (${w.day.slice(0, 4)}.${w.day.slice(4, 6)})`, p.s & 8 && p.o && '한국문화정보원 반려동물 문화시설 (영업시간 2022.11)', p.s & 12 && p.c !== 'o' && `소상공인시장진흥공단 상가정보${VDAY ? ` (${VDAY.slice(0, 4)}.${VDAY.slice(4)})` : ''}`, w && !(p.s & 4) && `한국관광공사 (${day(w.day)} 수정)`, K && (K.t || K.k || K.pk && K.pk.length) && '카카오맵 (지금 받은 정보)'].filter(Boolean).join(' · ')}</p></div>`;
  ads();
}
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
  const park = where => ps.categorySearch('PK6', (r, ok) => { if (ok === S.Status.OK) { o.pk = r.filter(x => !/전기차|충전/.test(x.category_name + x.place_name)).slice(0, 3).map(x => ({ n: x.place_name, d: +x.distance, u: safe(x.place_url) })).filter(x => x.u); if (o.pk.length) show(); } }, { location: where, radius: 500, sort: S.SortBy.DISTANCE });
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
function late() { if (!map || !kakao.maps.services) return; const S = kakao.maps.services, G = new S.Geocoder(); let n = LATE.length; LATE.forEach(p => G.addressSearch(full(p), (r, ok) => { if (ok === S.Status.OK && r.length) { p.y = +r[0].y; p.x = +r[0].x; P.push(p); } if (!--n) { pins(); if (!cur) draw(true); } })); }
const got = {}; let deepQ = '';                          // 동물병원 · 약국 · 용품샵 … 는 고르거나 찾을 때만 받음
function need(c) {
  if (!FAR.includes(c) || got[c]) return got[c] || Promise.resolve();
  return got[c] = fetch(`cat/${c}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => {
    VDAY = j.day; for (const [id, n, a, d, y, x, t, o, f] of j.p) { const p = { id, n, a, d, y, x, c, k: CAT[c].n, s: 8, t, o, f, od: o && '202211' }; p.z = norm(n + a + d + p.k); P.push(p); ID.set(id, p); }
    last = ''; pins(); if (!cur) draw();
  }).catch(() => { delete got[c]; toast(`${CAT[c].n} 자료를 못 받았어요. 인터넷을 확인해 주세요`); });
}
let deep = null;                                        // 나들이의 자세한 글(detail.json) — 지도가 뜬 뒤에 한 번만 받음
function more2() { return deep || (deep = fetch('detail.json').then(r => r.json()).then(j => { for (const id in j) { const p = ID.get(id); if (p) p.w = Object.assign(p.w || {}, j[id], { full: 1 }); } }).catch(() => { deep = null; })); }
let from0 = null;                                       // 가게를 열기 전 — 판 높이 · 목록 자리 · 지도 (손으로 지도를 옮기면 지도는 지움)
const hand = () => { if (from0) from0.c = null; };
const listBack = () => { $('#title').innerHTML = `<button type="button" id="back" class="lk" style="margin:0;font-size:16px;min-height:44px">${ic('back')}목록으로</button>`; };
function openP(id, from) {
  const p = ID.get(id); if (!p) return;
  const was = cur; if (!was) from0 = { s: snap, y: $('#body').scrollTop, c: map && map.getCenter(), l: map && map.getLevel() }; cur = p; detail(p); if (p.w && !p.w.full) more2().then(() => { if (cur === p && p.w.full && !rt) { const y = $('#body').scrollTop; detail(p); $('#body').scrollTop = y; } }); $('#list').hidden = true; $('#detail').hidden = false; $('#body').scrollTop = 0; kakaoInfo(p);
  clearRoute(); listBack();
  if (from !== 'pop') history[was ? 'replaceState' : 'pushState']({ id }, '', '#' + id);
  if (!WIDE.matches && snap !== 'half') setSnap('half');
  mark(p, true);
}
function closeP(from) { // from = '목록으로' · 뒤로 가기: 보던 목록 · 지도 그대로 (지도를 눌러 닫거나 다른 종류를 고르면 없음)
  if (!cur) return; const f = from && from0; from0 = null; clearRoute(); cur = null; $('#detail').hidden = true; $('#detail').innerHTML = ''; $('#list').hidden = false; mark(null);
  if (from !== 'pop') { if (history.state && history.state.id) history.go(history.state.r ? -2 : -1); else history.replaceState(null, '', location.pathname); }
  if (f) { if (f.c) { map.setLevel(f.l); map.setCenter(f.c); } if (f.s === 'full' && !WIDE.matches) setSnap('full'); }
  last = ''; draw(true); $('#body').scrollTop = f && (f.c || !map) ? f.y : 0;
}
addEventListener('popstate', () => { const id = location.hash.slice(1); if (id && ID.has(id)) openP(id, 'pop'); else closeP('pop'); });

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
let line = [], rt = null, rtAt = 0;
function clearRoute() { line.forEach(l => l.setMap(null)); line = []; if (rt) { rt = null; marks(); } }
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
  else if (r === 'x') b = '<div class="msg"><b>길을 못 찾았어요</b>걸어서 가기에 너무 멀거나 잠깐 연결이 안 되는 걸 수 있어요.<button type="button" class="big w" data-nv="' + (k === 'car' ? 'car' : 'walk') + '">네이버 지도로 찾기</button></div>';
  else {
    const at = new Date(Date.now() + r.duration * 1000), S = []; for (const s of r.legs[0].steps) { const t = turn(s), z = S[S.length - 1]; if (z && t[1] === '그대로 직진') { z.d += s.distance; continue; } S.push({ i: t[0], t: t[1], n: s.name, d: s.distance }); }
    b = `<section class="box sum"><p class="t"><b>${mins(r.duration)}</b> <span>${km(r.distance)}</span></p><p class="sm">${at.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })} 도착${k === 'car' ? ' · 막히지 않을 때' : ''}</p>${k === 'car' ? `<p class="taxi">${ic('taxi')} 택시 약 <b>${taxi(r.distance).toLocaleString()}원</b></p><p class="sm">서울 낮 요금으로 계산했어요. 막히거나 밤이면 더 나오고, 지역마다 달라요.</p>` : ''}</section>${ad('route', 320, 50)}
    <section class="box"><ol class="st">${S.map(s => `<li>${ic(s.i)}<span>${s.t}${s.n ? ` <b>${esc(s.n)}</b>` : ''}</span>${s.d > 9 ? `<em>${km(s.d)}</em>` : ''}</li>`).join('')}</ol></section>
    ${k === 'car' ? '' : `<button type="button" class="big" data-act="follow">${ic('compass')} 이 길 따라가기</button>`}<button type="button" class="big w" data-nv="${k === 'car' ? 'car' : k === 'bike' ? 'bicycle' : 'walk'}">네이버 지도로 안내받기</button>`;
  }
  return `<div class="d"><h2>${esc(p.n)}</h2><p class="s">${esc(area(p))}</p><div style="margin-top:12px">${tab}</div>${b}<p class="sm" style="margin:14px 4px 0">길 자료 © <a class="lk" style="margin:0;padding:0" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> 기여자 · <a class="lk" style="margin:0;padding:0" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">길이 틀렸어요</a><br>길을 찾을 때 출발지와 도착지 좌표를 길찾기 서버로 보내요. 실제 도로 표지를 먼저 봐 주세요.</p></div>`;
}
async function route(k) {
  const p = cur; if (!p) return; if (!me && k !== 'bus') { toast('내 위치를 먼저 찾을게요'); await locate(false); if (!me || cur !== p) return; }
  else if (me && k !== 'bus' && Date.now() - meT > 60000) { await Promise.race([locate(true), new Promise(r => setTimeout(r, 5000))]); if (cur !== p) return; }   // 그새 움직였을 수 있으니
  if (!rt && !(history.state && history.state.r)) history.pushState({ id: p.id, r: 1 }, '', '#' + p.id);   // 뒤로 가기 = 가게 정보로
  clearRoute(); rt = k; marks(); const show = r => { if (cur === p && rt === k) { $('#detail').innerHTML = routeHtml(p, k, r); $('#body').scrollTop = 0; ads(); } };
  $('#title').innerHTML = `<button type="button" id="back" data-rtx class="lk" style="margin:0;font-size:16px;min-height:44px">${ic('back')}가게 정보</button>`; show(null); if (k === 'bus') return;
  const wait = rtAt + 1100 - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait)); rtAt = Date.now(); if (rt !== k || cur !== p) return;   // 서버 규칙: 1초에 한 번
  try {
    const f = n => n.toFixed(5), j = await (await fetch(`${window.ROUTE || 'https://routing.openstreetmap.de'}/routed-${k}/route/v1/driving/${f(me.x)},${f(me.y)};${f(p.x)},${f(p.y)}?overview=full&geometries=geojson&steps=true`, { signal: AbortSignal.timeout(15000) })).json();
    if (rt !== k || cur !== p) return; if (j.code !== 'Ok') throw 0; const r = j.routes[0]; if (map) {
      const K = kakao.maps, path = r.geometry.coordinates.map(c => new K.LatLng(c[1], c[0])), mk = (w, c, z) => { const l = new K.Polyline({ path, strokeWeight: w, strokeColor: c, strokeOpacity: 1, zIndex: z }); l.setMap(map); return l; };
      line = [mk(10, '#fff', 1), mk(6, LINE[k], 2)]; if (!WIDE.matches && snap !== 'half') setSnap('half'); const b = new K.LatLngBounds(); path.forEach(x => b.extend(x)); if (nav) compassOff(); follow = false; locBtn(); map.setBounds(b, 140, 40, WIDE.matches ? 40 : Math.max(60, sheet.offsetHeight - offY - 40), 40);
    } show(r);
  } catch { if (rt === k && cur === p) show('x'); }
}

/* ───────── 아래 판 ───────── */
const sheet = $('#sheet'), root = document.documentElement; let snap = 'half', offY = 0;
const peek = () => 92 + (parseFloat(getComputedStyle(root).getPropertyValue('--sbx')) || 0);
function snaps() { const h = sheet.offsetHeight; return { full: 0, half: Math.max(0, h - Math.round(innerHeight * .47)), peek: Math.max(0, h - peek()) }; }
function put(y) { offY = y; root.style.setProperty('--off', y + 'px'); root.style.setProperty('--vis', (sheet.offsetHeight - y) + 'px'); }
function setSnap(s) {
  snap = s; sheet.dataset.snap = s; $('#locate').hidden = s === 'full' && !WIDE.matches; if (WIDE.matches) return;
  put(snaps()[s]); if (nav) turnLay(); if (map && !cur && !only) draw(true); $('#snapbtn').setAttribute('aria-label', s === 'full' ? '목록 접기' : '목록 펼치기');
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
function pins() { if (!map) return; pool = only && !q ? P.filter(inCat) : hits(); areaC = {}; marks(); }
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
      if (!big) { t = p.nl = p.nl || two(kname(p) || p.n, 96); const r = lab(t, x, y); if (!free(r, 1) || onMe(r)) t = null; else box.push(r); }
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
        const whole = i => { const r = at(i); return r[0] > see[0] - 1 && r[1] > see[1] - 1 && r[2] < see[2] + 1 && r[3] < see[3] + 1 && !(r[0] < key[2] && r[2] > key[0] && r[1] < key[3] && r[3] > key[1]) && free(r, 3); };   // 화면 끝 · 판 · 내 위치 단추에 잘리지 않는 자리
        const i = on ? O.map(i => [i[0] + sx, i[1] + sy]).find(whole) : O.find(i => free(at(i), 3)); if (i) hold(o, i); else late.push([o, () => (on && [[key[0] - X - w, sy], [sx, key[1] - Y - 15], [sx, key[3] - Y + 15]].filter(i => Math.hypot(...i) < w + 40).find(whole)) || O.find(i => free(at(i), 3))]);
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
  const h = sheet.offsetHeight - (snap === 'peek' ? snaps().peek : snaps().half), top = 118, mid = (top + innerHeight - h) / 2, j = map.getProjection(), c = j.containerPointFromCoords(at);
  map.setCenter(j.coordsFromContainerPoint(new kakao.maps.Point(c.x, c.y + $('#map').offsetHeight / 2 - mid)));
}
function exact(p) { // 좌표가 대략인 곳은 카카오 지도 위의 핀만 주소로 다시 맞춤 (저장하거나 네이버 링크에 쓰지 않음)
  if (!p.q || !map || !kakao.maps.services) return; const S = kakao.maps.services;
  new S.Geocoder().addressSearch(full(p), (r, ok) => {
    if (ok !== S.Status.OK || !r.length) return; const at = new kakao.maps.LatLng(+r[0].y, +r[0].x);
    p.at = at; marks(); if (cur === p) { if (pin) pin.setPosition(at); goTo(at, Math.min(4, map.getLevel())); }
  });
}
function mark(p, move) {
  if (!map) return; if (pin) { pin.setMap(null); pin = null; } if (!p) return marks();
  const k = kakao.maps, at = new k.LatLng(p.y, p.x), el = document.createElement('div'); el.className = 'pin'; el.innerHTML = `<b>${esc(p.n)}</b><i></i>`;
  pin = new k.CustomOverlay({ position: at, content: el, yAnchor: 1.55, zIndex: 9 }); pin.setMap(map);
  if (move) goTo(at, Math.min(4, map.getLevel())); marks(); exact(p);
}
function fit(a) {
  if (nav) compassOff(); follow = false; locBtn();
  if (!map || !a.length) return; const k = kakao.maps, b = new k.LatLngBounds(); a.forEach(p => b.extend(new k.LatLng(p.y, p.x)));
  if (a.length === 1) goTo(new k.LatLng(a[0].y, a[0].x), 4); else map.setBounds(b, 130, 30, WIDE.matches ? 30 : Math.max(40, sheet.offsetHeight - offY - 60), 30);
}
function start() {
  const k = kakao.maps, v = LS.get('view', null); map = new k.Map($('#map'), { center: new k.LatLng(v ? v.y : 36.25, v ? v.x : 127.85), level: v ? v.l : 13 });
  map.setMaxLevel(13); map.setCopyrightPosition(k.CopyrightPosition.BOTTOMLEFT, true);
  let t; k.event.addListener(map, 'idle', () => { $('#map').classList.remove('zm'); marks(); clearTimeout(t); t = setTimeout(() => { const c = map.getCenter(); LS.set('view', { y: +c.getLat().toFixed(5), x: +c.getLng().toFixed(5), l: map.getLevel() }); if (!cur && !only) draw(); }, 120); });
  for (const [n, g] of [['wheel', hand], ['touchstart', e => { if (e.touches.length > 1) hand(); }], ['dblclick', hand]]) $('#map').addEventListener(n, g, { passive: true, capture: true });
  k.event.addListener(map, 'dragstart', () => { hand(); if (follow) { follow = false; locBtn(); } if (only && !cur) { only = null; } });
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
function askPlay() { // 플레이 스토어 앱: 권한 창을 앱이 직접 띄움 (petmap://locate) → 창이 닫히면 이어서
  return new Promise(ok => { let t = 0; const go = () => { clearTimeout(t); removeEventListener('focus', go); setTimeout(ok, 250); }; addEventListener('blur', () => addEventListener('focus', go), { once: true }); t = setTimeout(go, 60000); setTimeout(() => { if (document.hasFocus()) go(); }, 2500); location.href = 'intent://locate#Intent;scheme=petmap;package=io.github.gmlrms1016.petmap;end'; });
}
async function locate(quiet) {
  if (PLAY && !quiet && !LS.get('geo', 0)) await askPlay();
  return new Promise(done => locate1(quiet, done));
}
const FAKE = location.hostname === 'localhost' && /[?&]me=([\d.]+),([\d.]+)/.exec(location.search);   // 시험용: localhost 에서 ?me=37.5,127.0
function locate1(quiet, done) {
  if (!navigator.geolocation) { if (!quiet) toast('이 기기에서는 위치를 쓸 수 없어요'); return done(); }
  const b = $('#locate'); b.classList.add('wait');
  (FAKE ? f => f({ coords: { latitude: +FAKE[1], longitude: +FAKE[2] } }) : (...a) => navigator.geolocation.getCurrentPosition(...a))(r => {
    b.classList.remove('wait'); const at0 = { y: r.coords.latitude, x: r.coords.longitude };
    LS.set('geo', 1); if (P.length && P.every(p => dist(at0, p) > 60000)) { if (!quiet) toast('지금 있는 곳 근처에는 아직 없어요'); return done(); }
    b.classList.add('on'); me = at0; meT = Date.now(); only = null; LS.set('nogeo', 0);
    if (map) { const at = new kakao.maps.LatLng(me.y, me.x); if (meDot) meDot.setMap(null); const e = document.createElement('div'); e.className = 'me'; meDot = new kakao.maps.CustomOverlay({ position: at, content: e, zIndex: 8, xAnchor: .5, yAnchor: .5 }); meDot.setMap(map); if (!(quiet && cur)) goTo(at, 5); }
    if (cur && !rt) detail(cur); else if (!cur) draw(); done();
  }, e => {
    b.classList.remove('wait'); done(); if (e.code === 1) LS.set('geo', 0); if (quiet) return;
    if (e.code === 1) { LS.set('nogeo', 1); last = ''; if (!cur) draw(true); }
    if (e.code === 1) dlg(`<h2>위치 권한이 꺼져 있어요</h2>${IOS ? '<p>아이폰 <b>설정 → 개인정보 보호 및 보안 → 위치 서비스 → Safari 웹사이트</b>에서 <b>앱을 사용하는 동안</b>으로 바꿔 주세요.</p>' : PLAY ? '<p>폰 <b>설정 → 애플리케이션 → 애견동반 → 권한 → 위치</b>에서 <b>앱 사용 중에만 허용</b>으로 바꿔 주세요.</p>' : '<p>브라우저 설정에서 이 사이트의 위치 권한을 허용해 주세요.</p>'}<p>위치를 안 켜도 동네나 역 이름으로 찾을 수 있어요.</p>`); else toast('위치를 못 찾았어요. 잠시 뒤에 다시 눌러 주세요');
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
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
function meAt(c) { me = { y: c.latitude, x: c.longitude }; meT = Date.now(); const at = new kakao.maps.LatLng(me.y, me.x); if (meDot) meDot.setPosition(at); return at; }
async function compass() {
  const D = window.DeviceOrientationEvent; if (!D) return toast('이 기기는 방향을 알려 주지 않아요');
  if (D.requestPermission) { let ok = ''; try { ok = await D.requestPermission(); } catch { } if (ok !== 'granted') return dlg('<h2>방향을 쓸 수 없어요</h2><p>폰이 보는 방향을 알려면 <b>동작 및 방향 접근</b>을 허용해야 해요. 앱을 완전히 껐다 켠 뒤 다시 누르고 <b>허용</b>을 골라 주세요.</p>'); }
  const M = $('#map'), on = e => { const h = headOf(e); if (h !== null) { nav && (nav.ok = 1); spin(h); } };
  nav = { h: 0, n: 0, ok: 0, f: 0, off: [] }; M.classList.add('turn'); M.style.setProperty('--hd', 0); map.setDraggable(false); map.setZoomable(false); turnLay();
  const add = (t, n, f, o) => { t.addEventListener(n, f, o); nav.off.push(() => t.removeEventListener(n, f, o)); };
  add(window, 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', on);
  if (!FAKE) { const w = navigator.geolocation.watchPosition(r => { if (nav) map.setCenter(meAt(r.coords)); }, () => { }, { enableHighAccuracy: true, maximumAge: 2000 }); nav.off.push(() => navigator.geolocation.clearWatch(w)); }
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
function dlg(h) { $('#dlgbody').innerHTML = h; const d = $('#dlg'); if (!d.open) d.showModal(); $('#dlgbody').focus({ preventScroll: true }); d.scrollTop = 0; }
const HOW = () => IOS ? '<h2>홈 화면에 추가하기</h2><ol><li>사파리에서 이 화면을 열어요.</li><li>주소창 왼쪽의 <b>≡</b> 를 누르고 <b>공유</b>를 눌러요. (아래에 네모와 화살표 모양 버튼이 보이면 그걸 바로 눌러요.)</li><li><b>더 보기 ∨</b> 를 누르고 <b>홈 화면에 추가</b>를 눌러요.</li><li>오른쪽 위 <b>추가</b>를 누르면 끝이에요.</li></ol>' : '<h2>홈 화면에 추가하기</h2><ol><li>크롬 오른쪽 위 <b>⋮</b> 를 눌러요.</li><li><b>홈 화면에 추가</b>를 눌러요.</li></ol>';
const INFO = () => { const n = f => P.filter(f).length.toLocaleString(); return `<h2>애견동반</h2><p>강아지랑 같이 들어갈 수 있는 곳을 모은 지도예요. <b>전국</b>을 볼 수 있어요.</p><p>먹는 곳 <b>${n(p => EAT.includes(p.c))}곳</b> · 숙소 <b>${n(p => p.c === 'h')}곳</b> · 나들이 <b>${n(p => p.c === 'o')}곳</b> · 동물병원 · 동물약국 · 용품샵까지 모두 <b>2만여 곳</b></p>
<h3>이렇게 봐 주세요</h3><ul><li><b>식약처 등록</b>: 사장님이 구청 · 시청에 반려동물 동반 음식점으로 등록한 곳이에요.</li><li><b>개모차 · 이동장</b>: 강아지를 태우거나 넣으면 들어갈 수 있는 곳이에요.</li><li>조건이 바뀌었을 수 있으니 처음 가는 곳은 미리 확인하는 게 좋아요.</li></ul>
<h3>자료</h3><p>정부 기관이 만든 앱이 아니고, 공개된 자료를 모아 보여 줘요.</p><ul><li>식품의약품안전처 식품안전나라 「반려동물 동반출입 음식점」 (${day(DAY)} 명단)</li><li>한국관광공사 「반려동물 동반여행 서비스」</li><li>한국문화정보원 「전국 반려동물 동반 가능 문화시설 위치 데이터」 — 펜션 · 공원 · 박물관, 병원 · 약국 영업시간</li><li>위치 · 업종 · 병원 · 약국 · 용품샵: 소상공인시장진흥공단 상가정보, 서울 열린데이터광장 음식점 인허가</li><li>지도 · 전화 · 주차장: 카카오맵</li><li>앱 안 길찾기: © OpenStreetMap 기여자</li></ul>
<h3>내 정보</h3><p>내 위치는 이 앱이 따로 모으지 않아요. 저장 · 방문 기록과 사진은 이 폰에만 있어요.${AND ? ' 앱을 지워도 크롬에 남을 수 있어요.' : ' 앱을 지우면 같이 지워져요.'}</p><p><a class="lk" style="margin:0;padding:0" href="privacy.html">개인정보처리방침</a></p>${APP ? '' : HOW().replace('h2', 'h3').replace('/h2', '/h3')}<p class="sm">버전 ${VER}</p>`; };
$('#dlgx').onclick = () => $('#dlg').close(); $('#dlg').onclick = e => { if (e.target === $('#dlg')) $('#dlg').close(); };
$('#info').onclick = () => dlg(INFO());

for (const [k, i] of [['clear', 'close'], ['info', 'info'], ['snapbtn', 'up']]) $('#' + k).innerHTML = ic(i); $('#locate span').innerHTML = ic('locate');

/* ───────── 누르기 ───────── */
function setQ(s) { q = s.trim(); deepQ = ''; asked(q).forEach(need); if ($('#q').value.trim() !== q) $('#q').value = s; $('#clear').hidden = !s; only = null; more = 40; if (cur) closeP(); pins(); draw(); }
function chips() {
  const L = [...CHIPS]; if (!L.includes(cat) && cat !== 'fav') L.unshift(cat); L.push('fav');
  $('#chips').innerHTML = `<button type="button" data-all aria-label="종류 전체 보기">${ic('grid')}</button>` + L.map(k => `<button type="button" data-cat="${k}" aria-pressed="${k === cat}">${ic(CAT1[k][1])}${CAT1[k][2].replace(' 전체', '')}</button>`).join('');
  const on = $('#chips [aria-pressed=true]'), c = $('#chips'); if (on && !WIDE.matches) c.scrollTo({ left: on.offsetLeft - (c.offsetWidth - on.offsetWidth) / 2, behavior: map ? 'smooth' : 'auto' });
}
function pick(k) { cat = k; LS.set('cat', cat); need(cat); only = null; more = 40; if (cur) closeP(); chips(); pins(); draw(); if (snap === 'peek') setSnap('half'); if (cat === 'fav' && !q) { const a = hits(); if (a.length) fit(a); } }
const GRID = () => '<h2>무엇을 찾아요?</h2>' + CATS.map(([t, L]) => `<h3>${t}</h3><div class="grid">${L.map(([k, i, n]) => `<button type="button" data-pick="${k}" aria-pressed="${k === cat}"><span class="em">${ic(i)}</span>${n}</button>`).join('')}</div>`).join('');
$('#dlgbody').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { $('#dlg').close(); pick(b.dataset.pick); } });
$('#chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('all' in b.dataset) dlg(GRID()); else pick(b.dataset.cat); };
let qt; $('#q').oninput = e => { clearTimeout(qt); const s = e.target.value; $('#clear').hidden = !s; qt = setTimeout(() => setQ(s), 220); };
$('#q').onfocus = () => { if (!WIDE.matches) setSnap('full'); };
$('#clear').onclick = () => { setQ(''); $('#q').focus(); };
$('#search').onsubmit = async e => { e.preventDefault(); clearTimeout(qt); setQ($('#q').value); $('#q').blur(); if (!q) return; if (!WIDE.matches) setSnap('half'); const s = q; await Promise.all(asked(s).map(need)); if (q !== s) return;
  const a = hits(), far = k => { let lo = 1e9, hi = -1e9; for (const p of a) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); } return hi - lo > .45; }; if (!a.length || far('y') || far('x')) place(a); else fit(a); };   // 주소에 '신촌' 이 든 전국 9곳이 아니라 신촌으로
$('#locate').onclick = async () => { hand(); if (nav) return compassOff(); if (follow && me && map) return compass(); await locate(false); if (me && map && !nav) { follow = true; locBtn(); if (!LS.get('turntip', 0)) { LS.set('turntip', 1); toast('한 번 더 누르면 내가 보는 방향으로 지도가 돌아요'); } } };
$('#body').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) return openP(d.go);
  if (d.fav) { if (fav[d.fav]) delete fav[d.fav]; else fav[d.fav] = 1; LS.set('fav', fav); const on = !!fav[d.fav]; b.setAttribute('aria-pressed', on); b.innerHTML = ic(on ? 'starf' : 'star') + (b.classList.contains('star') ? '' : on ? ' 저장됨' : ' 저장'); last = ''; if (cat === 'fav') { pins(); if (!cur) draw(true); } return toast(on ? '저장했어요' : '저장을 지웠어요'); }
  if (d.rt) return route(d.rt);
  if (d.nv) return naver(cur, d.nv);
  if (d.vi) { const o = seen[cur.id]; if (o && o.r === d.vi) delete seen[cur.id]; else seen[cur.id] = { r: d.vi, t: new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), m: o ? o.m : '' }; LS.set('seen', seen); const y = $('#body').scrollTop; detail(cur); $('#body').scrollTop = y; last = ''; return; }
  switch (d.act) {
    case 'deep': { const s = q; b.disabled = true; await Promise.all([...FAR].map(need)); if (q !== s) return; deepQ = q; last = ''; pins(); draw(); const a = hits(); if (a.length) fit(a.slice(0, 60)); return; }
    case 'more': more += 60; return draw(true);
    case 'how': return dlg(HOW());
    case 'tipx': LS.set('tip', 1); last = ''; return draw(true);
    case 'place': return place();
    case 'delpic': return delPhoto(cur.id);
    case 'locate': return $('#locate').click();
    case 'follow': if (!nav) { if (snap === 'full') setSnap('half'); await compass(); } return;
    case 'all': only = null; return draw();
    case 'near': { const c = me || center(), a = hits().map(p => [dist(c, p), p]).sort((m, n) => m[0] - n[0]); if (a.length) { fit(a.slice(0, 1).map(x => x[1])); openP(a[0][1].id); from0 = null; } return; }
    case 'copy': try { await navigator.clipboard.writeText(cur.a + (cur.l ? ' ' + cur.l : '')); toast('주소를 복사했어요'); } catch { toast(cur.a); } return;
    case 'share': { const s = { title: cur.n, text: `${cur.n} — 강아지랑 갈 수 있는 ${CAT[cur.c].n}\n${cur.a}`, url: url(cur) }; if (navigator.share) { try { await navigator.share(s); } catch { } } else { try { await navigator.clipboard.writeText(s.text + '\n' + s.url); toast('링크를 복사했어요'); } catch { toast(s.url); } } }
  }
};
$('#body').addEventListener('change', e => {
  if (e.target.id === 'pic' && cur && e.target.files[0]) return putPhoto(cur.id, e.target.files[0]); if (e.target.id === 'memo' && cur && seen[cur.id]) { seen[cur.id].m = e.target.value.trim(); LS.set('seen', seen); toast('메모를 저장했어요'); } });
$('#title').onclick = e => { const b = e.target.closest('#back'); if (!b) return; if ('rtx' in b.dataset) history.back(); else closeP('back'); };
$('#body').addEventListener('error', e => { if (e.target.tagName === 'IMG') { const f = e.target.closest('figure'); if (f) f.remove(); else e.target.remove(); } }, true);

/* 켜 둔 앱으로 돌아왔을 때 새 버전이 있으면 새로 엶 (가게를 보고 있을 때는 그대로) */
let hid = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { hid = Date.now(); return; }
  if (!hid || Date.now() - hid < 60000 || cur) return;
  try { const v = ((await (await fetch('sw.js', { cache: 'no-store' })).text()).match(/petmap-([\d.]+)/) || [])[1]; if (v && v !== VER && !cur) location.reload(); } catch { }
});

window.petmap = { links, marks, get mk() { return MK; }, get pool() { return pool; }, get seen() { return seenBox(); }, get places() { return P; }, get map() { return map; }, ver: VER }; // 확인용

/* ───────── 시작 ───────── */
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
  const m = sdk().catch(e => e);
  try {
    const r = await fetch('data.json'); if (!r.ok) throw new Error(r.status); const j = await r.json(); DAY = j.day; P = j.p;
    LATE = P.filter(p => p.q === 2); P = P.filter(p => p.q !== 2);
    for (const p of [...P, ...LATE]) { p.z = norm([p.n, p.a, p.d || '', p.k, CAT[p.c].n, p.c === 'b' ? '베이커리' : ''].join(' ')); ID.set(p.id, p); }
  } catch { $('#title').textContent = '자료를 못 불러왔어요'; $('#list').innerHTML = '<div class="msg"><b>인터넷 연결을 확인해 주세요</b><button type="button" class="big" onclick="location.reload()">다시 불러오기</button></div>'; return; }
  await Promise.all([...new Set([cat, location.hash[1], ...Object.keys(fav).map(k => k[0])])].filter(c => c && FAR.includes(c)).map(need));
  draw(); const e = await m; if (e instanceof Error) { $('#map').classList.add('off'); console.warn('지도', e.message); } else start();
  const id = location.hash.slice(1); if (id && ID.has(id)) { history.replaceState(null, '', location.pathname); openP(id); from0 = null; } else draw();
  setTimeout(() => { more2(); late(); }, 1500); photos();
  try { const s = await navigator.permissions.query({ name: 'geolocation' }); if (s.state === 'granted') locate(true); } catch { }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
})();
