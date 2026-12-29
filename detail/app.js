/* 상세페이지 화면 — engine.js(그리기) · export.js(그림 저장) · store.js(기기 저장) 위에 얹는 화면
 *
 * 짜임
 *   A          지금 상태 (A.doc 열린 상품 · A.step 단계 1~7 · A.tab 폰에서 쓰기/미리보기 · A.shop 가게 기본값)
 *   home()     상품 목록 / editor() 쓰기 화면 — 글자는 모두 esc() 를 거쳐 넣음
 *   data-f     입력칸이 고치는 자료 자리 ('flow.2.name') · data-t 바꾸는 방법(text · lines · paras)
 *   data-do    누르면 DO[이름](버튼) 실행. 자료를 바꾸는 일은 edit() 하나로 → 되돌리기 · 저장 · 미리보기가 같이 따라옴
 *   PV         미리보기 (보이는 부분만 캔버스 조각으로) · sheet() 아래에서 올라오는 창 · drag 사진 끌기
 */
(function () {
  'use strict';
  const E = window.DetailEngine, X = window.DetailExport, S = window.DetailStore, $ = (q, r) => (r || document).querySelector(q), $$ = (q, r) => [...(r || document).querySelectorAll(q)];
  const A = { doc: null, step: 1, tab: 'write', docs: [], shop: { by: {} }, state: 'saved', past: [], next: [], cur: null, made: null, busy: null, adding: null };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const josa = (w, a, b) => { const m = /[가-힣](?=[^가-힣]*$)/.exec(w), n = m ? (m[0].charCodeAt(0) - 44032) % 28 : 0; return w + (n && !(a === '으로' && n === 8) ? a : b); };   // 받침이 있으면 a
  const zz = ms => new Promise(r => setTimeout(r, ms)), clone = v => JSON.parse(JSON.stringify(v)), touchy = () => matchMedia('(pointer: coarse)').matches, wide = () => matchMedia('(min-width: 960px)').matches, ios = !!window.CSS && CSS.supports('-webkit-touch-callout', 'none');
  const top = $('#top'), main = $('#main'), view = $('#view'), tabs = $('#tabs');

  /* ══ 아이콘 ══ 24칸 · 선 1.5 · 큰 면 16% · 강조 45% (한 가지 색) */
  const IC = {
    back: 's M14.5 5 7.5 12l7 7', plus: 's M12 5v14|s M5 12h14', minus: 's M5 12h14', up: 's M6 14.5l6-6 6 6', down: 's M6 9.5l6 6 6-6', left: 's M14.5 6l-6 6 6 6', right: 's M9.5 6l6 6-6 6', first: 's M17.5 6l-6 6 6 6|s M7 6v12', last: 's M6.5 6l6 6-6 6|s M17 6v12', x: 's M6.5 6.5l11 11|s M17.5 6.5l-11 11', check: 's M5 12.5l4.5 4.5L19 7.5',
    dots: 'o M5.5 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z|o M12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z|o M18.5 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
    undo: 's M8.5 5 4.5 9l4 4|s M4.5 9h9.5a5 5 0 0 1 0 10H9', redo: 's M15.5 5l4 4-4 4|s M19.5 9H10a5 5 0 0 0 0 10h5',
    crop: 's M7 3.5V17h13.5|s M3.5 7H17v13.5|a M7 7h10v10H7V7Z', turn: 's M18.5 12a6.5 6.5 0 1 1-2.2-4.9|s M18.8 3.8v4h-4',
    photo: 'f M5.5 4.5h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Z|a M4 17l4.6-5 3.6 3.9 2.7-2.7L20 17.6a2 2 0 0 1-1.5 1.9h-13A2 2 0 0 1 4 17Z|s M15.5 7.7a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z',
    text: 'f M5 4h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5 4Z|s M8 9h8|s M8 12.2h8|s M9.5 15.4h5',
    drop: 'f M12 3.2c3.5 4 6 7 6 10.3a6 6 0 0 1-12 0C6 10.2 8.5 7.2 12 3.2Z|a M6.3 13.2c2.5-1.3 4 1.2 6.2.8 2-.4 3-1.5 5.3-.9A5.9 5.9 0 0 1 12 19.5a6 6 0 0 1-5.7-6.3Z',
    pick: 'f M4.5 19.5l.6-3.1 8-8 2.5 2.5-8 8-3.1.6Z|a M14.3 5.4a2.3 2.3 0 0 1 3.3 0l1 1a2.3 2.3 0 0 1 0 3.3l-1.7 1.7-4.3-4.3 1.7-1.7Z|s M11.6 6.1l6.3 6.3',
    trash: 'f M6.2 7.5h11.6l-.8 11a1.7 1.7 0 0 1-1.7 1.5H8.7A1.7 1.7 0 0 1 7 18.5l-.8-11Z|s M4.5 7.5h15|s M9.2 7.3V5.5A1.5 1.5 0 0 1 10.7 4h2.6a1.5 1.5 0 0 1 1.5 1.5v1.8|s M10.3 11v5.5|s M13.7 11v5.5',
    copy: 'f M9.5 8.5h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z|s M7.5 15.5h-1a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v2',
    out: 'f M5 13.5v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4H5Z|s M12 15V4.5|s M8 8.3l4-3.8 4 3.8', save: 'f M5 13.5v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4H5Z|s M12 4.5V15|s M8 11.3l4 3.8 4-3.8',
    pen: 'f M4.5 19.5l.8-3.9L15.7 5.2a1.6 1.6 0 0 1 2.3 0l.8.8a1.6 1.6 0 0 1 0 2.3L8.4 18.7l-3.9.8Z|s M13.8 7.1l3.1 3.1', eye: 'f M2.8 12C5 8 8.2 6 12 6s7 2 9.2 6c-2.2 4-5.4 6-9.2 6s-7-2-9.2-6Z|a M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
    warn: 'f M10.5 5a1.7 1.7 0 0 1 3 0l6.7 12a1.7 1.7 0 0 1-1.5 2.5H5.3A1.7 1.7 0 0 1 3.8 17l6.7-12Z|s M12 9.7v4|o M12 15.5a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Z', info: 'f M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z|s M12 11.2v5|o M12 7.2a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Z',
    lock: 'f M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v6.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5V12a1.5 1.5 0 0 1 1.5-1.5Z|s M8.2 10.3V7.8a3.8 3.8 0 0 1 7.6 0v2.5|a M12 13.8a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z', repeat: 'f M12 7.8a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4Z|s M4.3 10A8 8 0 0 1 18.5 7.3|s M19 4v3.7h-3.7|s M19.7 14A8 8 0 0 1 5.5 16.7|s M5 20v-3.7h3.7',
    page: 'f M7 3.5h10A1.5 1.5 0 0 1 18.5 5v14a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z|a M8 9.5h8v5H8v-5Z|s M10 6.7h4|s M8 17.5h3|s M13.5 17.5H16', cut: 'f M7 3.5h10V8H7V3.5Z|a M7 10h10v4.5H7V10Z|f M7 16.5h10v4H7v-4Z', table: 'f M4 5.5h16v13H4v-13Z|a M4 5.5h16v4H4v-4Z|s M9.3 9.5v9|s M14.6 9.5v9|s M4 14h16', open: 's M13.5 4.5h6v6|s M19.5 4.5l-8 8|f M10 6.5H6a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 6 19.5h10a1.5 1.5 0 0 0 1.5-1.5v-4'
  };
  const ic = n => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '').split('|').map(p => `<path class="${p[0]}" d="${p.slice(2)}"/>`).join('') + '</svg>';

  /* ══ 알림 · 창 ══ */
  let toastT = 0; const say = t => { const l = $('#live'); l.textContent = ''; setTimeout(() => { l.textContent = t; }, 30); };
  function toast(text, act, run, ms) { // act 를 주면 단추가 붙음
    clearTimeout(toastT); const t = $('#toast'); t.innerHTML = `<div class="tst"><span>${esc(text)}</span>${act ? `<button type="button">${esc(act)}</button>` : ''}</div>`; if (act) $('button', t).onclick = () => { hush(); run(); };
    toastT = setTimeout(hush, ms || (act ? 9000 : 3500));
  }
  const hush = () => { clearTimeout(toastT); if (!A.adding) $('#toast').innerHTML = ''; };
  let sheets = [];
  function sheet(o) { // { title, body, cls, on:{이름:fn(버튼, 창)}, closed } → {el, close, set(body)}
    const d = document.createElement('dialog'), id = 'sh' + S.uid(); d.className = 'sheet ' + (o.cls || ''); d.setAttribute('aria-labelledby', id);
    d.innerHTML = `<div class="sh-in"><div class="sh-h"><h2 id="${id}" tabindex="-1" autofocus>${esc(o.title)}</h2><button type="button" class="icon" data-do="close" aria-label="닫기">${ic('x')}</button></div><div class="sh-b"></div></div>`;
    const back = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k, h = { el: d, on: o.on || {}, set: b => { $('.sh-b', d).innerHTML = b; hydrate(d); }, close: v => { if (!d.isConnected) return; sheets = sheets.filter(x => x !== h); d.close(); d.remove(); if (back && (!document.activeElement || document.activeElement === document.body)) focusKey(back); if (o.closed) o.closed(v); } };
    h.set(o.body || ''); document.body.appendChild(d); sheets.push(h); d.addEventListener('cancel', e => { e.preventDefault(); h.close(); });
    let down = null; d.addEventListener('pointerdown', e => { down = e.target; }); d.addEventListener('click', e => { if (e.target === d && down === d) h.close(); }); d.showModal(); return h;
  }
  const ask = (title, text, btns) => new Promise(ok => { // btns = [[값, 글자, 'main'|'bad'|'']] → 고른 값 또는 null
    const h = sheet({ title, cls: 'ask', body: `<div class="ask-t">${text}</div><div class="ask-b">${btns.map(([v, t, c]) => `<button type="button" class="btn ${c || ''}" data-do="pick" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`, on: { pick: b => h.close(b.dataset.v) }, closed: v => ok(v || null) });
  });

  /* ══ 작은 그림 ══ data-th 가 붙은 img 에 채움 */
  const urls = new Map();
  async function smallUrl(file, crop) { const key = file + (crop || ''); if (urls.has(key)) return urls.get(key); const p = (crop ? S.cutBlob(file, { crop: JSON.parse(crop) }, 320, .85) : S.small(file)).then(b => b ? URL.createObjectURL(b) : '', () => ''); urls.set(key, p); const u = await p; if (!u) urls.delete(key); return u; }
  function dropUrls() { for (const p of urls.values()) Promise.resolve(p).then(u => u && URL.revokeObjectURL(u)); urls.clear(); }
  function hydrate(root) {
    $$('img[data-th]', root).forEach(async im => { const u = await smallUrl(im.dataset.th, im.dataset.cr); if (u) im.src = u; else im.closest('.ph,.slot,.st')?.classList.add('lost'); });
    $$('textarea', root).forEach(grow);
  }
  const grow = t => { if (CSS.supports('field-sizing', 'content')) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  const img = (id, whole) => { const f = S.fileOf(A.doc, id), p = A.doc.photos[id]; return f ? `<img data-th="${esc(f)}" ${p.crop && !whole ? `data-cr="${esc(JSON.stringify(p.crop))}"` : ''} alt="" draggable="false">` : ''; };

  /* ══ 자료 ══ */
  const SIZES = [[860, '꽉 차게'], [760, '넓게'], [640, '보통'], [440, '작게']], sizeName = w => SIZES.reduce((a, b) => Math.abs(b[0] - w) < Math.abs(a[0] - w) ? b : a)[1];
  const KINDS = { 상의: ['어깨', '가슴 단면', '소매', '암홀', '밑단', '총장'], 아우터: ['어깨', '가슴 단면', '소매', '밑단', '총장'], 바지: ['허리', '밑위', '힙', '허벅지', '밑단', '총장'], 치마: ['허리', '힙', '밑단', '총장'], 원피스: ['어깨', '가슴 단면', '허리', '소매', '총장'], 신발: ['굽 높이', '발볼', '발길이'], 가방: ['가로', '세로', '폭', '끈 길이'] };
  const SETS = [['ONE SIZE', ['']], ['S · M', ['S', 'M']], ['S · M · L', ['S', 'M', 'L']], ['M · L', ['M', 'L']], ['S ~ XL', ['S', 'M', 'L', 'XL']]];
  const FAB = { 두께감: ['얇음', '적당함', '두꺼움'], 신축성: ['없음', '약간 있음', '있음'], 비침: ['없음', '약간 있음', '있음'], 안감: ['없음', '있음'], 촉감: ['부드러움', '적당함', '까슬함'], 계절감: ['봄/가을', '여름', '겨울', '봄/가을/겨울', '사계절'] };
  const YARN = ['폴리에스테르', '코튼', '레이온', '나일론', '울', '아크릴', '린넨', '스판'];
  const TONES = [['WHITE', '#f7f6f3'], ['OFF WHITE', '#efeeeb'], ['IVORY', '#ece8e1'], ['CREAM', '#f1e6d2'], ['BEIGE', '#d8c7b0'], ['CAMEL', '#b78c62'], ['BROWN', '#6a4b39'], ['PINK', '#f0cfcb'], ['ROSE', '#c78d92'], ['RED', '#b02a35'], ['BURGUNDY', '#5e2230'], ['YELLOW', '#efd98a'], ['KHAKI', '#716c4e'], ['MINT', '#bfd8cc'], ['GREEN', '#33604c'], ['SKY BLUE', '#b2c6d8'], ['BLUE', '#3a65a8'], ['NAVY', '#212b45'], ['PURPLE', '#80709a'], ['LIGHT GRAY', '#c2c1c2'], ['GRAY', '#8d8d90'], ['CHARCOAL', '#494647'], ['BLACK', '#1c1c1c']];
  const NOTES = ['[ 주문 및 배송 안내 ]', '[ 교환 및 반품 안내 ]', '[ 유의사항 ]', '[ 문의 안내 ]'];
  const oneDetail = photo => ({ labels: [], desc: [], side: '', photo: photo || null, pos: 'bottom' }), blank = () => ({ v: 1, id: S.uid(), rev: 0, updated: Date.now(), theme: 'beige', name: [], ko: '', best: [], tag: '', tagCaps: false, type: S.normType(), intro: [], flow: [{ t: 'color', name: '', hex: '' }, { t: 'photos', ids: [] }, { t: 'text', paras: [] }], detail: [oneDetail()], colors: { mode: 'card', items: [{ name: '', hex: '', photo: null }] }, fabric: Object.keys(FAB).map(k => [k, '']), size: { kind: '', title: '', fabric: '', fabricAfter: false, head: [], rows: [] }, gift: { on: false, lines: [], photo: null }, model: { on: false, rows: [['키', ''], ['몸무게', ''], ['발 사이즈', '']] }, notice: { on: false, items: NOTES.map(title => ({ title, lines: [] })) }, photos: {}, off: { detail: false, colors: false, fabric: false, size: false } });
  function dress(doc, part) { // 가게 기본값 입히기
    const v = A.shop[part]; if (!v) return; const c = clone(v); if (part === 'gift') { const p = c.photo; c.photo = null; if (p) { const id = S.uid(); doc.photos[id] = { ...p, width: 640 }; c.photo = id; } } doc[part] = c;
  }
  const txt = s => (s || '').trim(), any = a => a.some(x => txt(x)), nameOf = d => d.name.map(txt).filter(Boolean).join(' '), fileOf = d => txt(d.ko) || nameOf(d);   // 파일 이름 = 한글 이름, 없으면 상품 이름
  function forEngine(doc) { // 우리 자료 → 엔진 자료 (끈 칸은 비움)
    const d = { ...doc, tag: doc.tagCaps ? doc.tag.toUpperCase() : doc.tag, notice: { on: doc.notice.on, items: doc.notice.items.filter(n => any(n.lines)) } };
    if (Object.values(doc.photos).some(p => p.crop)) d.photos = Object.fromEntries(Object.entries(doc.photos).map(([id, p]) => [id, p.crop ? { ...p, ...S.dim(p) } : p])); if (doc.off.detail) d.detail = []; if (doc.off.colors) d.colors = { mode: 'card', items: [] }; if (doc.off.fabric) d.fabric = []; if (doc.off.size) d.size = {}; return d;
  }
  const newPool = (max, doc) => new E.Photos(async id => { const d = doc || A.doc, f = d && S.fileOf(d, id); return !f ? null : d.photos[id].crop ? S.cutPhoto(f, d.photos[id], 1720) : S.photo(f); }, { max });

  /* ══ 고치기 ══ 되돌리기 → 바꾸기 → 저장 → 다시 그리기 */
  let lastKey = '', lastAt = 0;
  function mark(key) { const now = Date.now(); if (key && key === lastKey && now - lastAt < 1500) { lastAt = now; return; } lastKey = key || ''; lastAt = now; A.past.push(JSON.stringify(A.doc)); if (A.past.length > 80) A.past.shift(); A.next = []; }
  function touched() { const d = A.doc; d.updated = Date.now(); S.draft(d); setState('saving'); clearTimeout(saveT); saveT = setTimeout(saveNow, 350); PV.chase = true; learn(); stale(); PV.soon(); heads(); }
  function stale() { // 내용 · 크기 · 이름이 바뀜 → 만들던 것은 멈추고 만든 것은 버림 (옛 그림을 받아 가지 않게)
    if (A.busy) { A.busy.edited = true; A.busy.abort(); } if (A.made) { A.made = null; if (A.step === 7) $('#made')?.replaceChildren(); }
  }
  function edit(fn, o) { // o = { key:이어 치는 칸, keep:화면을 다시 안 그림, focus:다 그린 뒤 초점, say:알림, undo:알림에 되돌리기 }
    o = o || {}; mark(o.key); fn(A.doc); touched(); if (!o.keep) { render(); if (o.focus) focusKey(o.focus); } if (o.undo) toast(o.undo, '되돌리기', undo); else if (o.say) say(o.say);
  }
  function travel(from, to, word) { if (A.adding || !from.length) return; to.push(JSON.stringify(A.doc)); const rev = A.doc.rev; A.doc = JSON.parse(from.pop()); A.doc.rev = rev; lastKey = ''; hush(); touched(); render(); say(word); }
  const undo = () => travel(A.past, A.next, '되돌렸어요'), redo = () => travel(A.next, A.past, '다시 했어요');
  const at = (o, path) => path.reduce((v, k) => v == null ? v : v[k], o);
  function put(path, v) { const p = path.split('.'), k = p.pop(), o = at(A.doc, p); if (o && Object.prototype.hasOwnProperty.call(o, k) || Array.isArray(o)) o[k] = v; }
  const READ = { text: v => v, lines: v => v.split('\n'), paras: v => v.split(/\n[ \t]*\n+/).map(p => p.split('\n')).filter(any) }, SHOW = { text: v => v || '', lines: v => (v || []).join('\n'), paras: v => (v || []).map(p => p.join('\n')).join('\n\n') };

  /* ══ 저장 ══ */
  let saveT = 0, saving = null, again = false, thumbT = 0;
  const STATE = { saved: '저절로 저장됨', saving: '저장하는 중…', bad: '저장 안 됨' };
  function setState(s) { A.state = s; const el = $('#state'); if (el) { el.textContent = STATE[s]; el.className = 'state ' + s; } if (s !== 'bad' && A.full) { A.full = false; bars(); } }
  function saveNow() {
    clearTimeout(saveT); saveT = 0; if (!A.doc) return saving || Promise.resolve(); if (saving) { again = true; return saving; }
    return saving = (async () => {
      do {
        again = false; const d = A.doc; if (!d) break;
        try { const r = await S.save(d); if (r.clash) await apart(d); else { if (A.doc && A.doc !== d && A.doc.id === d.id) A.doc.rev = r.rev; if (!again && !saveT) setState('saved'); clearTimeout(thumbT); thumbT = setTimeout(() => A.doc === d && cover(d), 2500); } }
        catch (e) { A.full = S.full(e) ? 'full' : 'fail'; setState('bad'); bars(); }
      } while (again);
    })().finally(() => { saving = null; });
  }
  async function apart(d) { // 다른 창이 먼저 저장함 → 덮지 않고 따로 한 벌
    const was = d.id; if (A.doc && A.doc !== d && A.doc.id === was) d = A.doc; d.id = S.uid(); d.rev = 0; await S.save(d); S.undraft(was); if (A.doc === d) history.replaceState({ from: 'home' }, '', '#/' + d.id); setState('saved');
    ask('따로 저장했어요', '<p>다른 창에서도 이 상품을 고치고 있어요. 서로 지워지지 않게, 여기서 쓴 것은 상품 목록에 한 벌 더 저장했어요.</p>', [['ok', '알겠어요', 'main']]);
  }
  async function cover(d) { // 상품 목록에 보일 작은 그림
    let cv; try { const L = E.layout(forEngine(d)); if (!L.height) return; const h = Math.min(430, Math.ceil(L.height * .372)); cv = E.hidden(320, h); const p = newPool(3, d); await E.render(cv, L, p, { scale: 320 / 860, top: 0, height: 430 }); p.clear(); const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .85)); if (b) await S.setThumb(d.id, b); } catch (e) { } finally { cv && cv.remove(); }
  }
  addEventListener('pagehide', () => { if (A.doc && A.state !== 'saved') saveNow(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && A.doc && A.state !== 'saved') saveNow(); });
  addEventListener('beforeunload', e => { if (A.busy || A.adding || A.doc && A.state === 'bad') { e.preventDefault(); e.returnValue = ''; } });
  S.onOther(async m => {
    if (m.kind === 'shop') { A.shop = await S.shop(); return; } if (!A.doc) return home();
    if (m.id !== A.doc.id || !m.rev || m.rev <= A.doc.rev || A.state !== 'saved' || A.adding) return; const d = await S.doc(m.id); if (!d || !A.doc || A.doc.id !== d.id || A.state !== 'saved' || A.adding) return; sheets.slice().forEach(h => h.close()); stale(); A.past = []; A.next = [];
    if (d.deleted) { shut(); history.replaceState(null, '', location.pathname + location.search); await route(); toast('다른 창에서 지운 상품이에요. 아래 「지운 상품」에서 되살릴 수 있어요.', null, null, 6000); return; }
    A.doc = d; render(); PV.soon(); toast('다른 창에서 고친 내용을 가져왔어요');
  });

  /* ══ 위에 뜨는 알림 줄 ══ */
  const inApp = () => { const u = navigator.userAgent; return /KAKAOTALK/i.test(u) ? 'kakao' : /Instagram|FBAN|FBAV|NAVER\(|Line\//i.test(u) ? 'other' : ''; };
  function bars() {
    const b = [], app = inApp();
    if (app) b.push(`<div class="ban warn">${ic('warn')}<p><b>${app === 'kakao' ? '카카오톡' : '다른 앱'} 안에서 열렸어요.</b> ${!droid() ? '여기서 만들면 나중에 안 보일 수 있어요.' : app === 'kakao' ? '여기서는 그림을 저장할 수 없어요.' : '여기서는 그림이 저장되지 않을 수 있어요.'} ${/iPhone|iPad/.test(navigator.userAgent) ? '사파리' : '크롬'}에서 열어 주세요.</p>${app === 'kakao' ? `<a class="btn small main" href="kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}">밖에서 열기</a>` : '<button type="button" class="btn small main" data-do="copyLink">주소 복사</button>'}</div>`);
    if (!S.ok) b.push(`<div class="ban warn">${ic('warn')}<p><b>이 창에서는 저장이 안 돼요.</b> 사생활 보호(시크릿) 창이면 보통 창에서 열어 주세요. 여기서 만든 것은 창을 닫으면 사라져요.</p></div>`);
    if (A.full) b.push(`<div class="ban bad" role="alert">${ic('warn')}<p><b>${A.full === 'full' ? '저장 공간이 모자라요.' : '저장하지 못했어요.'}</b> ${A.full === 'full' ? '이 창을 닫기 전에 자리를 만들어 주세요.' : '이 창을 닫지 말고 다시 저장해 주세요.'}</p><button type="button" class="btn small main" data-do="room">${A.full === 'full' ? '자리 만들기' : '다시 저장'}</button></div>`);
    $('#bar').innerHTML = b.join('');
  }

  /* ══ 첫 화면 ══ */
  const when = t => { const d = new Date(t), n = new Date(), hm = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'), day = x => new Date(x).setHours(0, 0, 0, 0), k = Math.round((day(n) - day(d)) / 864e5); return k === 0 ? '오늘 ' + hm : k === 1 ? '어제 ' + hm : (d.getFullYear() !== n.getFullYear() ? d.getFullYear() + '년 ' : '') + (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; };
  let homeRun = 0;
  async function home() {
    const run = ++homeRun; let docs = []; try { docs = await S.docs(); } catch (e) { A.full = 'fail'; } if (run !== homeRun || A.doc) return; A.docs = docs;
    const live = docs.filter(d => !d.deleted), dead = docs.filter(d => d.deleted); document.body.className = 'is-home'; document.title = '상세페이지 만들기'; view.hidden = tabs.hidden = true; bars();
    top.innerHTML = `<div class="top-in"><h1 class="brand">상세페이지 만들기</h1></div>`;
    const card = d => `<li class="card"><button type="button" class="open" data-do="open" data-id="${esc(d.id)}" data-k="open-${esc(d.id)}"><span class="cov ${d.theme}">${ic('page')}<img data-cov="${esc(d.id)}" alt=""></span><span class="nm">${esc(nameOf(d)) || '이름 없는 상품'}</span><span class="dt">${when(d.updated)}에 고침</span></button><button type="button" class="icon more" data-do="more" data-id="${esc(d.id)}" data-k="more-${esc(d.id)}" aria-label="${esc(nameOf(d)) || '이름 없는 상품'} 복사, 내보내기, 지우기">${ic('dots')}</button></li>`;
    main.innerHTML = live.length ? `<div class="wrap home"><div class="h-row"><h2>내 상품 <span class="num">${live.length}</span></h2><button type="button" class="btn main" data-do="new" data-k="new">${ic('plus')}새 상품 만들기</button></div><ul class="cards">${live.map(card).join('')}</ul>${foot(live, dead)}</div>`
      : `<div class="wrap home"><section class="hello"><h2>사진과 글만 넣으면<br>상세페이지가 나와요</h2><ol class="how"><li>${ic('photo')}<b>넣기</b><span>사진을 올리고 상품 이름과 설명을 적어요</span></li><li>${ic('eye')}<b>보기</b><span>적는 대로 완성된 모습이 바로 보여요</span></li><li>${ic('save')}<b>저장</b><span>쇼핑몰에 올리기 좋게 잘린 그림으로 받아요</span></li></ol><button type="button" class="btn main big" data-do="new" data-k="new">${ic('plus')}첫 상품 만들기</button></section>${foot(live, dead)}</div>`;
    hydrate(main); $$('img[data-cov]').forEach(async im => { const b = await S.thumb(im.dataset.cov).catch(() => null); if (b) { im.onload = () => { im.parentNode.classList.add('has'); URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(b); } });
  }
  function foot(live, dead) {
    return `<section class="foot"><p class="lead">${ic('lock')}<span>사진과 글은 이 기기 안에만 저장돼요. 다른 곳으로 보내지 않아요.</span></p><div class="row"><button type="button" class="btn" data-do="bringIn" data-k="bringIn">${ic('save')}보관 파일 불러오기</button>${live.length ? `<button type="button" class="btn" data-do="packAll" data-k="packAll">${ic('out')}모두 보관 파일로 만들기</button>` : ''}</div>
<p class="hint">폰에서 만든 것을 컴퓨터에서 이어 하려면 보관 파일로 옮기면 돼요. 사파리는 오래 안 열면 저장한 것을 지울 수 있으니, 중요한 상품은 보관 파일로도 남겨 두세요.</p>
${dead.length ? `<details class="dead"><summary>지운 상품 ${dead.length}개</summary><p class="hint">지운 지 30일이 지나면 완전히 없어져요.</p><ul>${dead.map(d => `<li><span>${esc(nameOf(d)) || '이름 없는 상품'} <small>${when(d.deleted)}에 지움</small></span><button type="button" class="btn small" data-do="revive" data-id="${esc(d.id)}">되살리기</button></li>`).join('')}</ul><button type="button" class="btn small danger" data-do="empty">모두 완전히 지우기</button></details>` : ''}</section>`;
  }

  /* ══ 쓰기 화면 ══ */
  const STEPS = [, '이름과 소개', '사진과 설명', '디테일', '컬러', '원단·사이즈', '매번 같은 것', '그림 저장', '꾸미기'], ORDER = [1, 2, 3, 4, 5, 6, 8, 7], noOf = n => ORDER.indexOf(n) + 1;   // 7 = 늘 저장 단계 (8 은 나중에 생긴 단계라 그 앞에 놓기만 함)
  function issues() { // 저장 전에 알려 줄 빠진 것 [단계, 초점, 글]
    const d = A.doc, out = [], add = (s, k, t) => out.push({ s, k, t }), P = d.photos, n = d.flow.reduce((c, f) => c + (f.t === 'photos' ? f.ids.length : 0), 0);
    if (!nameOf(d)) add(1, 'f-name', '상품 이름이 비어 있어요'); if (!any(d.intro)) add(1, 'f-intro', '소개 글이 비어 있어요');
    if (!n) add(2, '', '사진이 한 장도 없어요'); d.flow.forEach((f, i) => { if (f.t === 'color' && !txt(f.name)) add(2, `f-flow-${i}-name`, '컬러 제목에 이름이 없어요'); if (f.t === 'color' && txt(f.name) && !f.hex) add(2, `hex-flow.${i}`, `${txt(f.name)} 색을 아직 안 골랐어요`); if (n && f.t === 'photos' && !f.ids.length) add(2, 'flow-' + i, '사진이 없는 묶음이 있어요'); if (f.t === 'text' && !f.paras.some(any)) add(2, `f-flow-${i}-paras`, '설명 글이 비어 있어요'); });
    if (!d.off.detail) d.detail.forEach((x, i) => { if (!x.photo) add(3, `slot-detail.${i}`, any(x.labels) ? `디테일 「${x.labels.map(txt).filter(Boolean)[0]}」에 사진이 없어요` : '디테일 사진이 없어요'); });
    if (!d.off.colors) d.colors.items.forEach((c, i) => { if (!txt(c.name)) add(4, `f-colors-items-${i}-name`, '컬러 이름이 비어 있어요'); else if (!c.hex) add(4, `hex-colors.items.${i}`, `${txt(c.name)} 색을 아직 안 골랐어요`); if (!c.photo) add(4, `slot-colors.items.${i}`, `${txt(c.name) || '컬러'} 사진이 없어요`); });
    if (!d.off.fabric) { const e = d.fabric.filter(r => txt(r[0]) && !txt(r[1])); if (e.length) add(5, '', e.length === d.fabric.length ? '원단 정보를 안 골랐어요' : `원단에서 ${josa(e.map(r => r[0]).join(', '), '이', '가')} 비어 있어요`); }
    if (!d.off.size) { const Z = d.size, cells = Z.rows.flatMap(r => Z.head.map((h, i) => txt(h) ? txt(r[1][i]) : 'x')), e = cells.filter(x => !x).length; if (!cells.length || e === cells.length) add(5, '', '사이즈표가 비어 있어요'); else if (e) add(5, 'size', `사이즈표에 빈칸이 ${e}개 있어요`); }
    if (d.gift.on && !any(d.gift.lines) && !d.gift.photo) add(6, 'f-gift-lines', '선물 칸이 비어 있어요'); if (d.model.on && !d.model.rows.some(r => txt(r[1]))) add(6, 'f-model-rows-0-1', '모델 정보가 비어 있어요'); if (d.notice.on && !d.notice.items.some(x => any(x.lines))) add(6, 'f-notice-items-0-lines', '안내 글이 비어 있어요');
    const dim = d.flow.flatMap((f, i) => f.t === 'photos' ? f.ids.map((id, j) => [id, i, j]) : []).filter(([id]) => P[id] && S.dim(P[id]).w < P[id].width); if (dim.length) add(2, `ph-${dim[0][1]}-${dim[0][2]}`, `작아서 흐려 보일 수 있는 사진이 ${dim.length}장 있어요`);
    return out;
  }
  const stepOff = n => n === 3 && A.doc.off.detail || n === 4 && A.doc.off.colors || n === 5 && A.doc.off.fabric && A.doc.off.size || n === 6 && !A.doc.gift.on && !A.doc.model.on && !A.doc.notice.on;
  function heads() { // 위 단계 줄 · 되돌리기 단추만 고침
    const miss = issues(); $$('#steps button').forEach(b => { const n = +b.dataset.n, c = miss.filter(m => m.s === n).length, st = n >= 7 ? '' : stepOff(n) ? 'off' : c ? '' : 'ok'; b.className = st + (n === A.step ? ' on' : ''); b.setAttribute('aria-label', `${noOf(n)}단계 ${STEPS[n]}${n >= 7 ? '' : st === 'off' ? ', 안 씀' : c ? `, 빈칸 ${c}개` : ', 다 채움'}`); n === A.step ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    const u = $('#undo'), r = $('#redo'); if (u) { u.disabled = !A.past.length || !!A.adding; r.disabled = !A.next.length || !!A.adding; } const t = $('#ttl'); if (t) t.textContent = nameOf(A.doc) || '새 상품';
  }
  function editor() {
    document.body.className = 'is-edit step-' + A.step; view.hidden = tabs.hidden = false; document.body.dataset.tab = A.tab; bars();
    top.innerHTML = `<div class="top-in"><button type="button" class="icon" data-do="toHome" data-k="toHome" aria-label="상품 목록으로">${ic('back')}</button><div class="who"><h1 id="ttl"></h1><span id="state" class="state ${A.state}" role="status">${STATE[A.state]}</span></div><button type="button" class="icon" id="undo" data-do="undo" title="되돌리기" aria-label="되돌리기">${ic('undo')}</button><button type="button" class="icon" id="redo" data-do="redo" title="다시 하기" aria-label="다시 하기">${ic('redo')}</button><button type="button" class="btn main only-wide" data-do="step" data-n="7">${ic('save')}그림 저장</button></div><nav id="steps" aria-label="만드는 순서">${ORDER.map((n, i) => `<button type="button" data-do="step" data-n="${n}" data-k="step-${n}"><i>${i + 1}</i><span>${STEPS[n]}</span></button>`).join('')}</nav>`;
    tabs.innerHTML = `<button type="button" data-do="tab" data-v="write">${ic('pen')}쓰기</button><button type="button" data-do="tab" data-v="view">${ic('eye')}미리보기</button>`;
    PV.mount(); setTab(A.tab); render();
  }
  function render() { // 지금 단계만 다시 그림. 초점은 data-k 로 되찾음
    if (!A.doc) return; const a = document.activeElement, k = a && main.contains(a) && a.dataset.k, sel = k && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null; ensure(); heads();
    main.innerHTML = `<div class="wrap step s${A.step}"><h2 class="st-h">${STEPS[A.step]}</h2>${VIEW[A.step]()}${A.step !== 7 ? `<div class="next">${A.step > 1 ? `<button type="button" class="btn" data-do="step" data-n="${ORDER[noOf(A.step) - 2]}">${ic('left')}이전</button>` : ''}<button type="button" class="btn main" data-do="step" data-n="${ORDER[noOf(A.step)]}" data-k="next">다음: ${STEPS[ORDER[noOf(A.step)]]}${ic('right')}</button></div>` : ''}</div>`;
    hydrate(main); if (A.step === 7) A.busy ? showBusy() : showMade(true); if (k) { const el = focusKey(k); if (el && sel && el.setSelectionRange) el.setSelectionRange(...sel); }
  }
  function focusKey(k) { const el = $(`[data-k="${CSS.escape(k)}"]`, main) || $(`[data-k="${CSS.escape(k)}"]`); if (el) { el.focus({ preventScroll: true }); const r = el.getBoundingClientRect(); if (r.top < $('#stick').offsetHeight + 12 || r.bottom > innerHeight - 90) el.scrollIntoView({ block: 'center' }); } return el; }
  function go(n, key) {
    n = ORDER.includes(+n) ? +n : 1; const moved = n !== A.step; A.step = n; try { sessionStorage.setItem('detail.at', JSON.stringify([A.doc.id, n])); } catch (e) { } document.body.className = 'is-edit step-' + n;
    if (moved) { hush(); if (n === 4) fillColors(); A.cur = null; render(); scrollTo(0, 0); $('#steps .on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); PV.soon(); }
    if (key) { const el = focusKey(key); if (el) { const c = el.closest('.box') || el; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); } } else if (moved) { main.focus({ preventScroll: true }); } if (moved && n < 7) PV.follow({ 1: 'hero', 2: 'color', 3: 'detail', 4: 'colors', 5: 'fabric', 6: 'gift' }[n]);
  }
  function setTab(v) { A.tab = v; document.body.dataset.tab = v; $$('#tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); hushKeyboard(); if (v === 'view') PV.shown(); }
  const hushKeyboard = () => { const a = document.activeElement; if (a && /INPUT|TEXTAREA/.test(a.tagName)) a.blur(); };

  // 조각들
  const fid = p => 'f-' + p.replace(/\./g, '-');
  function field(p, label, o) { // o = { t, hint, ph, rows, cls, bare }
    o = o || {}; const id = fid(p), t = o.t || 'text', v = o.v == null ? SHOW[t](at(A.doc, p.split('.'))) : o.v, a = `id="${id}" data-f="${p}" data-t="${t}" data-k="${id}" placeholder="${esc(o.ph || '')}" ${o.hint ? `aria-describedby="${id}-h"` : ''} autocomplete="off" ${o.a || ''}`;
    return `<div class="f ${o.cls || ''}"><label for="${id}" ${o.bare ? 'class="sr"' : ''}>${esc(label)}</label>${o.rows ? `<textarea ${a} rows="${o.rows}"${/\n/.test(o.ph || '') ? ' class="two"' : ''}>${esc(v)}</textarea>` : `<input type="text" ${a} value="${esc(v)}">`}${o.hint ? `<p class="hint" id="${id}-h">${o.hint}</p>` : ''}</div>`;
  }
  const sw = (on, what, label, part) => `<button type="button" class="sw" role="switch" aria-checked="${on}" ${part ? `aria-label="${part} ${label}"` : ''} data-do="sw" data-v="${what}" data-k="sw-${what}"><i></i>${esc(label)}</button>`;
  const seg = (name, now, list, what) => `<div class="seg" role="group" aria-label="${esc(name)}">${list.map(([v, t]) => `<button type="button" aria-pressed="${String(v) === String(now)}" data-do="${what}" data-v="${esc(v)}" data-k="${what}-${esc(v)}">${t}</button>`).join('')}</div>`;
  const mover = (path, i, n, what) => `<span class="mv"><button type="button" class="icon" data-do="move" data-p="${path}" data-i="${i}" data-by="-1" data-k="mv-${path}-${i}-u" ${i ? '' : 'disabled'} title="위로" aria-label="${what} 위로">${ic('up')}</button><button type="button" class="icon" data-do="move" data-p="${path}" data-i="${i}" data-by="1" data-k="mv-${path}-${i}-d" ${i < n - 1 ? '' : 'disabled'} title="아래로" aria-label="${what} 아래로">${ic('down')}</button><button type="button" class="icon" data-do="cutItem" data-p="${path}" data-i="${i}" data-w="${what}" data-k="mv-${path}-${i}-x" title="지우기" aria-label="${what} 지우기">${ic('trash')}</button></span>`;
  const hexBtn = (path, hex, name) => `<button type="button" class="hex" data-do="hex" data-p="${path}" data-k="hex-${path}" aria-label="${esc(name || '컬러')} 색 고르기${hex ? '' : ', 아직 안 고름'}"><i class="${hex ? '' : 'none'}" style="${hex ? 'background:' + hex : ''}"></i><span>${hex ? '색 바꾸기' : '색 고르기'}</span></button>`;
  const slot = (path, id, what) => id && A.doc.photos[id] ? `<button type="button" class="slot" data-do="slot" data-p="${path}" data-k="slot-${path}" aria-label="${what} 사진 바꾸기나 빼기">${img(id)}<span class="slot-c">바꾸기</span></button>` : `<button type="button" class="slot none" data-do="slot" data-p="${path}" data-k="slot-${path}">${ic('photo')}<span>${what} 사진 넣기</span></button>`;

  const VIEW = [, () => {
    const d = A.doc; return `<section class="box">${field('name', '상품 이름', { t: 'lines', rows: 1, ph: '예) Soft Ribbed Knit Top', hint: '길면 저절로 두 줄이 돼요. 직접 나누려면 줄을 바꿔 주세요.' })}
${field('ko', '한글 이름 (파일 이름에 쓰여요)', { ph: '예) 부드러운 골지 니트', hint: '그림에는 안 들어가요. 저장한 파일이 「부드러운골지니트_1.jpg」처럼 돼요. 비워 두면 위의 상품 이름을 써요.' })}
${field('tag', '짧은 한마디', { ph: '예) Soft lines, easy days.', hint: '상품 이름 위에 작게 들어가요. 없으면 비워 두세요.' })}${sw(d.tagCaps, 'tagCaps', '영어를 넓은 대문자로 바꾸기')}
${field('intro', '소개 글', { t: 'lines', rows: 3, ph: '예) 부드럽게 감기는 골지 소재에\n단정한 라인을 더한 니트', hint: '두 줄 정도가 예뻐요. 줄을 바꾸면 그대로 나와요.' })}</section>
<section class="box"><h3>분위기</h3><div class="themes" role="group" aria-label="분위기">${[['beige', '베이지', '따뜻한 바탕, 책 같은 글씨'], ['gray', '그레이', '깔끔한 바탕, 또렷한 글씨']].map(([v, n, t]) => `<button type="button" class="thm ${v}" data-do="theme" data-v="${v}" data-k="theme-${v}" aria-pressed="${d.theme === v}"><span class="tm" aria-hidden="true"><b>${v === 'beige' ? 'Detail' : 'Detail'}</b><i></i></span><strong>${n}</strong><small>${t}</small></button>`).join('')}</div></section>`;
  }, () => {
    const d = A.doc, n = d.flow.length, all = d.flow.reduce((c, f) => c + (f.t === 'photos' ? f.ids.length : 0), 0); let no = 0, cn = 0; const sets = d.flow.filter(f => f.t === 'color').length;
    return `<p class="lead2">위에서부터 이 순서 그대로 나와요. 컬러가 두 가지면 아래에서 한 벌 더 넣으세요.</p>${d.flow.map((f, i) => {
      const w = f.t === 'color' ? '컬러 제목' + (sets > 1 ? ' ' + ++cn : '') : f.t === 'photos' ? '사진' : '설명 글', h = `<div class="bx-h">${ic(f.t === 'color' ? 'drop' : f.t === 'photos' ? 'photo' : 'text')}<h3>${w}${f.t === 'photos' && f.ids.length ? ` <span class="num">${f.ids.length}</span>` : ''}</h3>${mover('flow', i, n, w)}</div>`;
      if (f.t === 'color') return `<section class="box" data-b="color:${i}" data-k="flow-${i}" tabindex="-1">${h}<div class="duo">${field(`flow.${i}.name`, '컬러 이름', { ph: '예) SOFT IVORY', bare: 1, a: 'autocapitalize="characters" maxlength="30"' })}${hexBtn('flow.' + i, f.hex, f.name)}</div></section>`;
      if (f.t === 'text') return `<section class="box" data-b="text:${i}" data-k="flow-${i}" tabindex="-1">${h}${field(`flow.${i}.paras`, '설명 글', { t: 'paras', rows: 4, bare: 1, ph: '예) 차분한 아이보리 컬러로\n어떤 하의와도 잘 어울려요.', hint: '한 줄을 비우면 문단이 나뉘어요.' })}</section>`;
      return `<section class="box" data-b="photo:${i}" data-k="flow-${i}" tabindex="-1">${h}<div class="grid" data-g="${i}">${f.ids.map((id, j) => { no++; const p = d.photos[id] || {}; return `<button type="button" class="ph" data-do="photo" data-i="${i}" data-j="${j}" data-id="${esc(id)}" data-k="ph-${i}-${j}" aria-label="${no}번째 사진, ${sizeName(p.width)}. 눌러서 크기와 순서 바꾸기">${img(id)}<b>${no}</b>${p.width < 860 ? `<em>${sizeName(p.width)}</em>` : ''}</button>`; }).join('')}<button type="button" class="ph add" data-do="addPhotos" data-i="${i}" data-k="add-${i}">${ic('plus')}<span>${f.ids.length ? '더 넣기' : '사진 넣기'}</span></button></div>${f.ids.length ? `<div class="bx-f"><p class="hint">${touchy() ? '길게 눌러 끌면' : '끌면'} 순서가, 톡 누르면 크기가 바뀌어요.</p>${f.ids.length > 1 ? `<button type="button" class="btn small" data-do="allSize" data-i="${i}" data-k="allSize-${i}">크기 모두 바꾸기</button>` : ''}</div>` : `<p class="hint">여러 장을 한 번에 고를 수 있어요.</p>`}</section>`;
    }).join('')}<section class="adds"><h3>아래에 더 넣기</h3><div class="row"><button type="button" class="btn" data-do="addFlow" data-v="set" data-k="add-set">${ic('plus')}컬러 한 벌 (제목 · 사진 · 설명)</button><button type="button" class="btn" data-do="addFlow" data-v="photos">${ic('photo')}사진</button><button type="button" class="btn" data-do="addFlow" data-v="text">${ic('text')}설명 글</button><button type="button" class="btn" data-do="addFlow" data-v="color">${ic('drop')}컬러 제목</button></div></section>${all > 40 ? `<p class="hint">지금 사진이 ${all}장이에요. 많으면 저장할 때 조금 오래 걸려요.</p>` : ''}`;
  }, () => {
    const d = A.doc, off = d.off.detail; return `<div class="use">${sw(!off, 'off.detail', '디테일 칸 넣기')}</div>${off ? '' : `<p class="lead2">가까이 찍은 사진마다 제목과 설명을 넣는 칸이에요. 둘 다 없어도 돼요.</p>${d.detail.map((x, i) => `<section class="box" data-b="detail:${i}"><div class="bx-h"><h3>디테일 ${i + 1}</h3>${mover('detail', i, d.detail.length, '디테일')}</div><div class="pair">${slot('detail.' + i, x.photo, '디테일')}<div class="pair-r">${field(`detail.${i}.labels`, '영문 제목', { t: 'lines', rows: 2, ph: '예) SOFT RIBBED\nKNIT TEXTURE', a: 'autocapitalize="characters"' })}</div></div>${field(`detail.${i}.desc`, '한글 설명', { t: 'lines', rows: 3, ph: '예) 허리에 맞게 조절할 수 있는 스트링.\n길게 늘어져 자연스러운 포인트가 돼요.' })}<div class="lb">글 자리</div>${seg('글 자리', x.side || x.pos, [['top', '사진 위'], ['bottom', '사진 아래'], ['left', '사진 왼쪽'], ['right', '사진 오른쪽']], 'pos').replace(/data-do="pos"/g, `data-do="pos" data-i="${i}"`).replace(/data-k="pos-/g, `data-k="pos-${i}-`)}</section>`).join('')}<div class="row"><button type="button" class="btn" data-do="addDetail" data-k="addDetail">${ic('plus')}디테일 하나 더</button><button type="button" class="btn" data-do="manyDetail" data-k="manyDetail">${ic('photo')}사진 여러 장으로 한 번에</button></div>`}`;
  }, () => {
    const d = A.doc, off = d.off.colors, C = d.colors, from = d.flow.filter(f => f.t === 'color' && txt(f.name)).filter(f => !C.items.some(c => txt(c.name).toLowerCase() === txt(f.name).toLowerCase()));
    return `<div class="use">${sw(!off, 'off.colors', '컬러 칸 넣기')}</div>${off ? '' : `<section class="box"><h3>보여 주는 모양</h3>${seg('보여 주는 모양', C.mode, [['card', '한 장씩 크게'], ['grid', '세 칸씩 작게']], 'cmode')}<p class="hint">컬러가 네 가지가 넘으면 세 칸씩이 보기 좋아요.</p></section>${from.length ? `<div class="note">${ic('info')}<p>「사진과 설명」에 적은 컬러가 아직 여기 없어요. (${from.map(f => esc(txt(f.name))).join(', ')})</p><button type="button" class="btn small" data-do="takeColors" data-k="takeColors">가져오기</button></div>` : ''}${C.items.map((c, i) => `<section class="box" data-b="colors:"><div class="bx-h"><h3>컬러 ${i + 1}</h3>${mover('colors.items', i, C.items.length, '컬러')}</div><div class="pair">${slot('colors.items.' + i, c.photo, '컬러')}<div class="pair-r">${field(`colors.items.${i}.name`, '컬러 이름', { ph: '예) SOFT IVORY', a: 'autocapitalize="characters" maxlength="30"' })}${hexBtn('colors.items.' + i, c.hex, c.name)}</div></div></section>`).join('')}<div class="row"><button type="button" class="btn" data-do="addColor" data-k="addColor">${ic('plus')}컬러 하나 더</button></div>`}`;
  }, () => {
    const d = A.doc, Z = d.size, offF = d.off.fabric, offS = d.off.size;
    return `<section class="box" data-b="fabric:"><div class="bx-h"><h3>원단</h3>${sw(!offF, 'off.fabric', '넣기', '원단')}</div>${offF ? '' : `${d.fabric.map((r, i) => { const o = FAB[r[0]] || []; return `<div class="fab">${o.length ? `<div class="lb" id="fab-${i}">${esc(r[0])}</div>` : field(`fabric.${i}.0`, '항목 이름', { bare: 1, ph: '항목 이름' })}<div class="chips" ${o.length ? `role="group" aria-labelledby="fab-${i}"` : ''}>${o.map(v => `<button type="button" class="chip" data-do="fab" data-i="${i}" data-v="${esc(v)}" data-k="fab-${i}-${esc(v)}" aria-pressed="${r[1] === v}">${esc(v)}</button>`).join('')}${field(`fabric.${i}.1`, `${r[0] || '항목'} 직접 쓰기`, { bare: 1, ph: '직접 쓰기', v: o.includes(r[1]) ? '' : null, cls: 'self' + (r[1] && !o.includes(r[1]) ? ' has' : '') })}${o.length ? '' : `<button type="button" class="icon" data-do="cutItem" data-p="fabric" data-i="${i}" data-w="원단 항목" aria-label="${esc(r[0]) || '원단 항목'} 지우기">${ic('trash')}</button>`}</div></div>`; }).join('')}<button type="button" class="btn small" data-do="addFab" data-k="addFab">${ic('plus')}항목 더하기</button><p class="hint">안 고른 항목은 저절로 빠져요.</p>`}</section>
<section class="box" data-b="size:" data-k="size" tabindex="-1"><div class="bx-h"><h3>사이즈</h3>${sw(!offS, 'off.size', '넣기', '사이즈')}</div>${offS ? '' : `<div class="lb" id="lk">옷 종류</div><div class="chips" role="group" aria-labelledby="lk">${Object.keys(KINDS).map(k => `<button type="button" class="chip" data-do="kind" data-v="${k}" data-k="kind-${k}" aria-pressed="${Z.kind === k}">${k}</button>`).join('')}</div>
${Z.head.length || Z.rows.length ? `<div class="lb" id="ls">사이즈 나누기</div><div class="chips" role="group" aria-labelledby="ls">${SETS.map(([n, a], i) => `<button type="button" class="chip" data-do="sizes" data-v="${i}" data-k="sizes-${i}" aria-pressed="${Z.rows.map(r => r[0]).join('/') === a.join('/')}">${n}</button>`).join('')}</div>${sizeTable()}` : `<p class="hint">옷 종류를 고르면 칸 이름이 채워져요.</p>`}<div class="row"><button type="button" class="btn small" data-do="paste" data-k="paste">${ic('table')}엑셀 표 붙여넣기</button></div>
${field('size.title', '표 제목', { ph: '예) SIZE - ONE SIZE' })}${field('size.fabric', '혼용률', { ph: '예) 코튼 95% | 스판 5%' })}<div class="chips tight" role="group" aria-label="혼용률에 원단 이름 넣기">${YARN.map(y => `<button type="button" class="chip" data-do="yarn" data-v="${y}">${y}</button>`).join('')}</div><div class="lb">혼용률 자리</div>${seg('혼용률 자리', Z.fabricAfter ? 1 : 0, [[0, '표 위'], [1, '표 아래']], 'after')}`}</section>`;
  }, () => {
    const d = A.doc; return `<p class="lead2">한 번 적어 두면 다음 상품부터 저절로 채워져요.</p>
<section class="box" data-b="gift:"><div class="bx-h"><h3>리뷰 선물</h3>${sw(d.gift.on, 'gift.on', '넣기', '리뷰 선물')}</div>${d.gift.on ? `<div class="pair">${slot('gift', d.gift.photo, '선물')}<div class="pair-r">${field('gift.lines', '문구', { t: 'lines', rows: 3, ph: '예) 리뷰를 남겨 주시면\n작은 선물을 보내 드려요' })}</div></div>${same('gift')}` : `<p class="hint">리뷰를 쓰면 선물을 준다고 알리는 칸이에요.</p>`}</section>
<section class="box" data-b="model:"><div class="bx-h"><h3>모델 정보</h3>${sw(d.model.on, 'model.on', '넣기', '모델 정보')}</div>${d.model.on ? `<div class="kv">${d.model.rows.map((r, i) => `<div>${field(`model.rows.${i}.0`, '항목', { bare: 1, ph: '항목' })}${field(`model.rows.${i}.1`, (r[0] || '항목') + ' 값', { bare: 1, ph: ['예) 170 CM', '예) 50KG', '예) 240MM'][i] || '내용' })}<button type="button" class="icon" data-do="cutItem" data-p="model.rows" data-i="${i}" data-w="모델 정보" aria-label="${esc(r[0]) || '항목'} 지우기">${ic('trash')}</button></div>`).join('')}</div><button type="button" class="btn small" data-do="addModel" data-k="addModel">${ic('plus')}항목 더하기</button>${same('model')}` : `<p class="hint">모델의 키, 몸무게, 발 사이즈를 적는 칸이에요.</p>`}</section>
<section class="box" data-b="notice:"><div class="bx-h"><h3>배송 · 교환 안내</h3>${sw(d.notice.on, 'notice.on', '넣기', '배송 · 교환 안내')}</div>${d.notice.on ? `${d.notice.items.map((n, i) => `<div class="ntc"><div class="ntc-h">${field(`notice.items.${i}.title`, '안내 제목', { bare: 1, ph: '예) [ 배송 안내 ]' })}${mover('notice.items', i, d.notice.items.length, '안내')}</div>${field(`notice.items.${i}.lines`, (n.title || '안내') + ' 내용', { t: 'lines', rows: 3, bare: 1, ph: '한 줄에 하나씩 적어 주세요' })}<button type="button" class="link" data-do="bold" data-i="${i}">고른 글자 굵게</button>${n.lines.some(l => /\*\*.+\*\*/.test(l)) ? '<p class="hint">별 표시(**) 사이가 굵게 나와요. 그림에 별 표시는 안 보여요.</p>' : ''}</div>`).join('')}<div class="row"><button type="button" class="btn small" data-do="addNotice" data-k="addNotice">${ic('plus')}안내 더하기</button></div>${same('notice')}` : `<p class="hint">맨 아래에 들어가는 배송, 교환, 문의 안내예요.</p>`}</section>`;
  }, () => {
    const miss = issues(), o = A.opt; return `${miss.length ? `<section class="box miss"><div class="bx-h">${ic('info')}<h3>빠진 것 ${miss.length}개</h3></div><p class="hint">그대로 저장해도 돼요. 빈칸은 그림에서 저절로 빠져요.</p>${missList(miss.slice(0, 4))}${miss.length > 4 ? `<details><summary>${miss.length - 4}개 더 보기</summary>${missList(miss.slice(4))}</details>` : ''}</section>` : `<div class="note good">${ic('check')}<p>빠진 것 없이 다 채웠어요.</p></div>`}
<section class="box"><h3>무엇을 받을까요?</h3>${[['상세페이지', WAYS.slice(0, 3)], ['사진만', WAYS.slice(3, 7)], ['한꺼번에', WAYS.slice(7)]].map(([h, a]) => `<div class="lb">${h}</div><div class="ways" role="group" aria-label="${h}">${a.map(([v, i, t, s]) => `<button type="button" class="way" data-do="opt" data-n="way" data-v="${v}" data-k="way-${v}" aria-pressed="${o.way === v}">${ic(i)}<b>${t}</b><small>${s}</small></button>`).join('')}</div>`).join('')}
${o.way === 'best' ? bestPick() : o.way === 'color' ? colorPick() : ''}
<div class="lb">그림 크기</div><div class="seg" role="group" aria-label="그림 크기">${[[1720, '선명하게 (가로 1720)'], [860, '가볍게 (가로 860)']].map(([v, t]) => `<button type="button" aria-pressed="${o.width === v}" data-do="opt" data-n="width" data-v="${v}" data-k="width-${v}">${t}</button>`).join('')}</div>
${field('ko', '한글 이름 (파일 이름에 쓰여요)', { ph: nameOf(A.doc) || '예) 부드러운 골지 니트' })}<div id="plan" class="plan" aria-live="polite"></div><button type="button" class="btn main big" data-do="make" data-k="make">${byShare() || droid() ? '그림 만들기' : '그림 만들어서 받기'}</button></section><div id="made" tabindex="-1"></div>
<section class="box"><h3>나중에 이어서 고치려면</h3><p class="hint">이 상품은 이 기기에 저장돼 있어요. 다른 기기에서 고치거나 따로 남겨 두려면 보관 파일로 만드세요.</p><button type="button" class="btn" data-do="packOne" data-k="packOne">${ic('out')}보관 파일로 만들기</button></section>`;
  }, () => typeBox()];

  /* 받는 것: 상세페이지 3 · 사진 4 · 모두 */
  const WAYS = [['cut', 'cut', '잘라서 여러 장', '쇼핑몰에 올릴 때 (추천)'], ['one', 'page', '전체 한 장', '길게 이어진 그림 하나'], ['sect', 'text', '칸마다 한 장', '인트로, 컬러, 디테일 …'], ['best', 'check', '대표 사진', '직접 고른 2~4장'], ['all', 'photo', '상품 사진 모두', '페이지에 놓은 순서대로'], ['color', 'copy', '컬러별 사진', '파일 이름에 컬러가 붙어요'], ['detail', 'eye', '디테일 사진', '디테일 칸에 넣은 사진'], ['every', 'out', '전부 받기', '상세페이지와 사진을 파일 하나로']];
  const flowIds = d => d.flow.flatMap(f => f.t === 'photos' ? f.ids : []), bestIds = d => { const u = S.used(d); return d.best.filter(id => u.has(id)); };
  function colorIds(d) { // [[컬러 이름, [사진…]]…] · 같은 이름이 두 번 나오면 이어서
    const m = new Map(); let now = '공통', n = 0; for (const f of d.flow) if (f.t === 'color') { n++; now = txt(f.name) || '컬러' + n; } else if (f.t === 'photos' && f.ids.length) m.set(now, [...m.get(now) || [], ...f.ids]); return [...m];
  }
  function shots(way, d) { // 받을 사진과 파일 이름
    const b = X.base(fileOf(d)), num = (ids, mid, dir) => ids.map((id, i) => ({ id, dir, name: `${b}${mid ? '_' + mid : ''}_${i + 1}.jpg` })), col = colorIds(d), one = way === 'color' && col.some(c => c[0] === A.tone) ? A.tone : '';
    const S4 = { best: () => num(bestIds(d), '대표', '대표'), all: () => num(flowIds(d), '', '상품사진'), color: () => col.filter(c => !one || c[0] === one).flatMap(([n, ids]) => num(ids, X.tight(n), '컬러별')), detail: () => d.off.detail ? [] : num(d.detail.map(x => x.photo).filter(Boolean), '디테일', '디테일') };
    return way === 'every' ? Object.values(S4).flatMap(f => f()) : S4[way] ? S4[way]() : [];
  }
  function bestPick() {
    const d = A.doc, on = bestIds(d), ids = [...flowIds(d), ...(d.off.detail ? [] : d.detail.map(x => x.photo).filter(Boolean))]; if (!ids.length) return '<p class="hint">「사진과 설명」에 사진을 넣으면 여기서 고를 수 있어요.</p>';
    return `<div class="lb">대표 사진 고르기 <span class="num">${on.length} / 4</span></div><p class="hint">누른 순서대로 1번, 2번이 돼요. 다시 누르면 빠져요.</p><div class="grid bks">${ids.map((id, i) => { const n = on.indexOf(id) + 1; return `<button type="button" class="ph bk" data-do="best" data-id="${esc(id)}" data-k="best-${esc(id)}" aria-pressed="${!!n}" aria-label="${i + 1}번째 사진${n ? `, 대표 ${n}번` : ''}">${img(id)}${n ? `<b>${n}</b>` : ''}</button>`; }).join('')}</div>`;
  }
  function colorPick() {
    const c = colorIds(A.doc); if (c.length < 2) return ''; const now = c.some(x => x[0] === A.tone) ? A.tone : '';
    return `<div class="lb">어느 컬러를 받을까요?</div><div class="chips" role="group" aria-label="받을 컬러">${[['', '모두'], ...c.map(([n, a]) => [n, `${n} ${a.length}장`])].map(([v, t], i) => `<button type="button" class="chip" data-do="tone" data-v="${esc(v)}" data-k="tone-${i}" aria-pressed="${v === now}">${esc(t)}</button>`).join('')}</div>`;
  }
  const missList = a => `<ul>${a.map(m => `<li><span>${esc(m.t)}</span><button type="button" class="btn small" data-do="fix" data-n="${m.s}" data-key="${esc(m.k)}" aria-label="${esc(m.t)}. 채우러 가기">채우러 가기</button></li>`).join('')}</ul>`;
  function sizeTable() {
    const Z = A.doc.size, n = Z.head.length, cell = (p, label, v, c) => `<input type="text" data-f="${p}" data-t="text" data-k="${fid(p)}" aria-label="${esc(label)}" value="${esc(v)}" autocomplete="off" ${c || ''}>`;
    return `<div class="szt">${touchy() ? '<button type="button" class="tilb" data-do="tilde" aria-label="물결표 넣기" hidden>~</button>' : ''}<div class="tbl" tabindex="0" role="region" aria-label="사이즈표, 옆으로 밀 수 있어요"><table><thead><tr><th class="fx"><span>사이즈</span></th>${Z.head.map((h, i) => `<th>${cell('size.head.' + i, i + 1 + '번째 칸 이름', h)}</th>`).join('')}<th class="ed"></th></tr></thead><tbody>${Z.rows.map((r, y) => `<tr><th class="fx">${cell(`size.rows.${y}.0`, y + 1 + '번째 사이즈 이름', r[0], `placeholder="예) S"`)}</th>${Z.head.map((h, x) => `<td>${cell(`size.rows.${y}.1.${x}`, (r[0] ? r[0] + ' ' : '') + (h || x + 1 + '번째 칸'), r[1][x], 'inputmode="decimal" enterkeyhint="next"')}</td>`).join('')}<td class="ed"><button type="button" class="icon" data-do="cutItem" data-p="size.rows" data-i="${y}" data-w="줄" title="이 줄 빼기" aria-label="${esc(r[0]) || y + 1 + '번째'} 줄 지우기">${ic('x')}</button></td></tr>`).join('')}<tr class="edr"><td class="fx">칸 빼기</td>${Z.head.map((h, x) => `<td><button type="button" class="icon" data-do="cutCol" data-i="${x}" title="이 칸 빼기" aria-label="${esc(h) || x + 1 + '번째'} 칸 지우기">${ic('x')}</button></td>`).join('')}<td></td></tr></tbody></table></div></div><div class="row"><button type="button" class="btn small" data-do="addRow" data-k="addRow">${ic('plus')}사이즈 하나 더</button><button type="button" class="btn small" data-do="addCol" data-k="addCol">${ic('plus')}칸 하나 더</button></div><p class="hint">숫자만 적으면 돼요. 단위는 cm 예요.${n > 3 && !wide() ? ' 표는 옆으로 밀 수 있어요.' : ''}${n && touchy() ? ' 47~73 처럼 적으려면 47 을 적으면 뜨는 「~」를 누르세요.' : ''}</p>`;
  }
  function ensure() { const Z = A.doc.size; Z.rows.forEach(r => { while (r[1].length < Z.head.length) r[1].push(''); }); }
  const autoTitle = Z => { const a = Z.rows.map(r => txt(r[0])).filter(Boolean); return !Z.rows.length ? '' : Z.rows.length === 1 && !a.length ? 'SIZE - ONE SIZE' : a.length ? `${Z.rows.length} SIZE - ${a.join('/')}` : `SIZE - ${Z.rows.length} SIZE`; };
  const keepTitle = fn => d => { const a = autoTitle(d.size), own = txt(d.size.title) && d.size.title !== a; fn(d); if (!own) d.size.title = autoTitle(d.size); };
  function fillColors(force) { // ② 에 쓴 컬러를 ④ 로
    const d = A.doc, C = d.colors, empty = C.items.every(c => !txt(c.name) && !c.photo && !c.hex), from = d.flow.filter(f => f.t === 'color' && txt(f.name)); if (!force && (!empty || !from.length || d.off.colors)) return;
    const have = new Set(C.items.map(c => txt(c.name).toLowerCase())), add = from.filter(f => !have.has(txt(f.name).toLowerCase())).map(f => ({ name: f.name, hex: f.hex, photo: null })); mark(); C.items = [...C.items.filter(c => txt(c.name) || c.photo || c.hex), ...add]; touched(); if (!force) toast('「사진과 설명」에 적은 컬러를 가져왔어요');
  }

  /* 매번 같은 것 ↔ 가게 기본값 */
  const PART = { gift: '선물', model: '모델 정보', notice: '안내' };
  const partOf = p => { const v = clone(A.doc[p]); if (p === 'gift') { const id = v.photo, x = id && A.doc.photos[id]; v.photo = x ? { file: S.fileOf(A.doc, id), w: x.w, h: x.h, ...(x.big && { big: x.big }), ...(x.crop && { crop: x.crop }) } : null; } return v; };
  const sameShop = p => { const c = v => JSON.stringify(p === 'gift' ? [v.on, v.lines, v.photo && v.photo.file, v.photo && v.photo.crop || null] : p === 'model' ? [v.on, v.rows] : [v.on, v.items]); return !!A.shop[p] && c(A.shop[p]) === c(partOf(p)); };
  const mine = p => !A.shop[p] || A.shop.by[p] === A.doc.id;
  const fills = p => p === 'gift' && !!A.shop.gift && !A.shop.gift.photo && !!A.doc.gift.photo && JSON.stringify(A.shop.gift.lines) === JSON.stringify(A.doc.gift.lines);   // 가게 링크에는 사진이 없음 → 문구가 그대로면 처음 올린 선물 사진을 늘 쓰는 것으로 배움
  function same(p) { return `<div class="same" data-part="${p}">${sameBody(p)}</div>`; }
  function sameBody(p) { return mine(p) || sameShop(p) ? `<p class="hint">${ic('repeat')}<span>${mine(p) ? '여기 적은 것이 다음 상품에도 채워져요.' : '늘 쓰는 내용 그대로예요.'}</span></p>` : `<p class="hint">${ic('info')}<span>늘 쓰는 내용과 달라요. 이 상품에만 이렇게 나와요.</span></p><div class="row"><button type="button" class="btn small" data-do="setShop" data-v="${p}">앞으로도 이대로 쓰기</button><button type="button" class="btn small" data-do="getShop" data-v="${p}">늘 쓰는 내용으로 되돌리기</button></div>`; }
  let learnT = 0;
  function learn() { // 기본값이 아직 없으면 첫 상품에 적은 것을 배움
    if (A.step !== 6) return; let ch = false; for (const p of Object.keys(PART)) if ((mine(p) || fills(p)) && A.doc[p].on && !sameShop(p)) { if (mine(p)) A.shop.by[p] = A.doc.id; A.shop[p] = partOf(p); ch = true; }
    if (ch) { clearTimeout(learnT); learnT = setTimeout(() => S.setShop(A.shop).catch(() => { }), 400); } $$('.same').forEach(el => { const h = sameBody(el.dataset.part); if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } });
  }

  /* ══ 미리보기 ══ */
  const PV = {
    L: null, pool: null, tiles: new Map(), ver: 0, T: 0, mount() {
      view.innerHTML = `<div class="pv-h"><div class="seg small" role="group" aria-label="분위기">${[['beige', '베이지'], ['gray', '그레이']].map(([v, t]) => `<button type="button" data-do="theme" data-v="${v}" data-pv="1"><i class="dot ${v}"></i>${t}</button>`).join('')}</div><p id="pvnote"></p></div><div class="pv-s" tabindex="0" role="img" aria-label="완성될 상세페이지 미리보기"><div class="pv-p"><div class="pv-hl" hidden></div></div></div>`;
      this.box = $('.pv-s'); this.page = $('.pv-p'); this.hl = $('.pv-hl'); this.tiles.clear(); this.L = null; this.noted = ''; if (this.pool) this.pool.clear(); this.pool = newPool(6); this.cuts = new Map();
      this.box.addEventListener('scroll', () => this.paint(), { passive: true }); this.page.addEventListener('click', e => this.tap(e)); this.soon();
    },
    soon() { if (!this.t) this.t = requestAnimationFrame(() => { this.t = 0; this.lay(); }); },
    lay(fontsDone) {
      if (!A.doc || !this.box) return; for (const [id, p] of Object.entries(A.doc.photos)) { const c = JSON.stringify(p.crop) || ''; if ((this.cuts.get(id) || '') !== c) { this.pool.drop(id); this.cuts.set(id, c); } } const d = forEngine(A.doc), opt = { guide: A.step !== 7 }, old = this.L, L = E.layout(d, opt); $$('.pv-h [data-pv]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === A.doc.theme)));
      this.note();
      const s = this.s, hold = old && s && this.box.clientWidth ? E.hit(old, this.box.scrollTop / s) : null, gap = hold ? this.box.scrollTop / s - hold.y : 0; this.L = L; this.ver++; this.size(); if (hold) { const b = L.blocks.find(b => b.key === hold.key && b.i === hold.i && b.j === hold.j); if (b && Math.abs(b.y - hold.y) > .5) this.box.scrollTop = (b.y + Math.min(gap, b.h)) * this.s; }
      this.mark(); if (this.chase && !fontsDone) { this.chase = false; this.follow(); } this.paint(); if (A.step === 7) showPlan();   // 고치는 칸이 화면 밖이면 데려옴
      if (!fontsDone) { const v = this.ver; E.loadFonts(L).then(f => { const was = this.noFont; this.noFont = !f.ok; if (!A.doc) return; if (f.fresh) this.lay(true); else if (this.noFont !== was) this.note(); }); }
    },
    note() { const h = this.noFont ? '<b>글꼴을 못 받아서 글씨 모양이 달라요.</b> <button type="button" class="link" data-do="fonts">다시 받기</button>' : A.step === 7 ? '이 모습 그대로 저장돼요. 누르면 고치는 곳으로 가요' : '점선 칸은 저장할 때 빠져요. 누르면 고치는 곳으로 가요'; if (this.noted !== h) $('#pvnote').innerHTML = this.noted = h; },
    size() {
      const w = this.box.clientWidth; if (!w || !this.L) return false; this.dpr = Math.min(2, Math.max(1, devicePixelRatio || 1)); const pw = Math.floor(Math.min(w - (wide() ? 48 : 0), 620)); if (pw < 50) return false;
      const s = pw / 860; if (s !== this.s) { this.tiles.forEach(t => t.cv.remove()); this.tiles.clear(); this.s = s; } this.k = s * this.dpr; this.T = Math.round(640 * this.dpr); this.H = Math.ceil(this.L.height * this.k - 1e-6); this.page.style.width = pw + 'px'; this.page.style.height = this.H / this.dpr + 'px'; return true;
    },
    range() { const a = this.box.scrollTop * this.dpr, b = a + this.box.clientHeight * this.dpr, n = Math.ceil(this.H / this.T); return [Math.max(0, Math.floor(a / this.T)), Math.min(n - 1, Math.floor(b / this.T)), n]; },
    paint() { // 보이는 조각 + 위아래 하나씩만 가지고 있음. 한 번에 하나씩 그림
      if (!this.L || !this.box.clientWidth || !this.s) return; const [a, b, n] = this.range(); for (const [i, t] of this.tiles) if (i < a - 2 || i > b + 2 || i >= n) { t.cv.width = t.cv.height = 0; t.cv.remove(); this.tiles.delete(i); } if (!this.run) this.work(); else this.more = true;
    },
    async work() {
      this.run = true; let stuck = 0;
      try {
        for (; stuck < 400; stuck++) {
          if (!A.doc || !this.L || !this.box.clientWidth) break; const [a, b, n] = this.range(), want = []; for (let i = a; i <= b; i++) want.push(i); if (b + 1 < n) want.push(b + 1); if (a > 0) want.push(a - 1);
          const i = want.find(i => { const t = this.tiles.get(i); return !t || t.ver !== this.ver; }); if (i === undefined) break; let t = this.tiles.get(i);
          if (!t) { t = { cv: document.createElement('canvas'), ver: -1 }; t.cv.style.top = i * this.T / this.dpr + 'px'; t.cv.setAttribute('aria-hidden', 'true'); this.page.appendChild(t.cv); this.tiles.set(i, t); }
          const v = this.ver, h = Math.min(this.T, this.H - i * this.T); t.cv.style.height = h / this.dpr + 'px'; await E.render(t.cv, this.L, this.pool, { scale: this.k, top: i * this.T, height: h }); t.ver = v;
        }
      } catch (e) { console.warn('미리보기', e); } finally { this.run = false; }
    },
    block() { const c = A.cur; if (!c || !this.L) return null; const m = this.L.blocks.filter(b => b.key === c.key && (c.i == null || b.i === c.i) && (c.j == null || b.j === c.j)); if (!m.length) return null; const y = Math.min(...m.map(b => b.y)); return { y, h: Math.max(...m.map(b => b.y + b.h)) - y }; },
    mark() { const b = A.step !== 7 && this.block(); this.hl.hidden = !b || !this.s; if (b && this.s) { this.hl.style.top = b.y * this.s + 'px'; this.hl.style.height = b.h * this.s + 'px'; } },
    follow(key, i, j) { if (key) A.cur = { key, i, j }; if (!this.box) return; this.mark(); const b = this.block() || key && this.near(key); if (!b || !this.s || !this.box.clientWidth) return; const y = b.y * this.s, a = this.box.scrollTop, h = this.box.clientHeight; if (y + Math.min(b.h * this.s, h * .5) > a + h || y + Math.min(b.h * this.s, 120) < a) this.box.scrollTop = Math.max(0, y - 40); },
    near(key) { const o = ['hero', 'color', 'photo', 'text', 'detail', 'colors', 'fabric', 'size', 'gift', 'model', 'notice'], n = o.indexOf(key), m = this.L ? this.L.blocks.filter(b => o.indexOf(b.key) < n) : []; if (!m.length) return null; const e = Math.max(...m.map(b => b.y + b.h)); return { y: Math.max(0, e - 200), h: 200 }; },
    shown() { requestAnimationFrame(() => { if (!A.doc) return; this.lay(); const b = this.block(); if (b && this.s) this.box.scrollTop = Math.max(0, b.y * this.s - 24); this.paint(); }); },
    tap(e) {
      if (!this.L) return; const y = (e.clientY - this.page.getBoundingClientRect().top) / this.s, b = E.hit(this.L, y); if (!b) return; const n = { hero: 1, color: 2, photo: 2, text: 2, detail: 3, colors: 4, fabric: 5, size: 5, gift: 6, model: 6, notice: 6 }[b.key]; if (!wide()) setTab('write');
      const key = b.key === 'photo' ? (A.doc.flow[b.i].ids.length ? `ph-${b.i}-${b.j}` : `add-${b.i}`) : b.key === 'color' ? `f-flow-${b.i}-name` : b.key === 'text' ? `f-flow-${b.i}-paras` : b.key === 'detail' ? `slot-detail.${b.i || 0}` : { hero: 'f-name', colors: 'slot-colors.items.0', size: 'size', gift: 'f-gift-lines', model: 'f-model-rows-0-0', notice: 'f-notice-items-0-lines' }[b.key]; go(n, touchy() && /^f-/.test(key || '') ? '' : key); if (touchy() && /^f-/.test(key || '')) { const el = $(`[data-k="${CSS.escape(key)}"]`); if (el) { const c = el.closest('.box'); c.scrollIntoView({ block: 'center' }); c.classList.add('flash'); } } A.cur = { key: b.key, i: b.i, j: b.j }; this.mark();   // 폰에서는 자판이 갑자기 안 올라오게 자리만 보여 줌
    }
  };
  addEventListener('resize', () => PV.soon());
  main.addEventListener('focusin', e => { const b = e.target.closest('[data-b]'); if (!A.doc) return; if (b) { const [k, i] = b.dataset.b.split(':'), p = e.target.closest('.ph[data-j]'); PV.follow(k, i === '' ? undefined : +i, p ? +p.dataset.j : undefined); } else if (A.step === 1) PV.follow('hero'); });

  /* ══ 꾸미기 ══ 글꼴 · 글자 */
  const TYPE = { all: ['전체', 'hero'], name: ['상품 이름', 'hero'], tag: ['짧은 한마디', 'hero'], intro: ['소개 글', 'hero'], chapter: ['컬러 제목', 'color'], note: ['설명 글', 'text'], sec: ['칸 제목', 'detail'], dlabel: ['디테일 제목', 'detail'], dnote: ['디테일 설명', 'detail'], cname: ['컬러 이름', 'colors'], fab: ['원단', 'fabric'], size: ['사이즈', 'size'], gift: ['선물 글', 'gift'], model: ['모델', 'model'], notice: ['안내', 'notice'] };
  const SLIDE = { k: ['크기', .6, 1.8, .05, 1, v => Math.round(v * 100) + '%'], ls: ['자간', -.1, .5, .01, 0, v => v ? (v > 0 ? '+' : '') + Math.round(v * 100) : '그대로'], lh: ['줄 간격', .7, 1.8, .05, 1, v => Math.round(v * 100) + '%'] };
  let kind = 'all'; const typeOf = g => A.doc.type[g] || {}, eff = (g, k) => typeOf(g)[k] !== undefined ? typeOf(g)[k] : g === 'all' || g === 'notice' && k === 'hex' ? undefined : typeOf('all')[k], dressed = g => Object.keys(typeOf(g)).length > 0;
  const setType = (k, v, o) => edit(d => { const t = d.type[kind]; if (v === undefined || v === '') delete t[k]; else t[k] = v; }, o);
  function typeBox() {
    const g = kind, me = typeOf(g), up = g === 'all' ? '기본' : dressed('all') ? '전체와 같게' : '기본', pickOf = (k, what, list) => `<div class="lb" id="ty-${k}">${what}</div><div class="chips tight" role="group" aria-labelledby="ty-${k}">${[['', up], ...list].map(([v, t]) => `<button type="button" class="chip" data-do="type" data-p="${k}" data-v="${v}" data-k="ty-${k}-${v}" aria-pressed="${String(me[k] === undefined ? '' : me[k]) === String(v)}">${t}</button>`).join('')}</div>`;
    const slide = k => { const [t, a, b, s, z, show] = SLIDE[k], v = eff(g, k), n = v === undefined ? z : v; return `<div class="f sl"><label for="ty-${k}">${t}</label><button type="button" class="icon" data-do="typeBy" data-p="${k}" data-by="-1" data-k="ty-${k}-dn" aria-label="${t} 줄이기">${ic('minus')}</button><input type="range" id="ty-${k}" data-ty="${k}" data-k="ty-${k}" min="${a}" max="${b}" step="${s}" value="${n}" aria-valuetext="${show(n)}"><button type="button" class="icon" data-do="typeBy" data-p="${k}" data-by="1" data-k="ty-${k}-up" aria-label="${t} 늘리기">${ic('plus')}</button><output>${show(n)}</output></div>`; };
    const FO = E.FONTS, names = o => Object.entries(o).map(([k, f]) => [k, f.n]), hx = eff(g, 'hex');
    return `<section class="box" data-b="${TYPE[g][1]}:"><h3>글꼴과 글자</h3><p class="hint">「전체」에서 한꺼번에 바꾸고, 다르게 하고 싶은 글만 따로 골라 바꾸세요.</p><div class="chips tight" role="group" aria-label="바꿀 글">${Object.entries(TYPE).map(([k, [t]]) => `<button type="button" class="chip${dressed(k) ? ' did' : ''}" data-do="kind2" data-v="${k}" data-k="kind2-${k}" aria-pressed="${k === g}">${t}${dressed(k) ? '<i class="sr">, 바꿈</i>' : ''}</button>`).join('')}</div>
<hr>${pickOf('ko', '한글 글꼴', names(FO.ko))}${pickOf('en', '영문 · 숫자 글꼴', names(FO.en))}<p class="hint">한 줄에 한글과 영문이 섞여 있어도 글자마다 따로 나와요. 한글 글꼴만 고르면 영문도 그 글꼴로 나오는 곳이 있어요.</p>${pickOf('wt', '굵기', [[300, '얇게'], [400, '보통'], [500, '조금 굵게'], [700, '굵게']])}
${['k', 'ls', 'lh'].map(slide).join('')}<div class="lb">글자 색</div><div class="row"><button type="button" class="hex" data-do="hex" data-p="type.${g}" data-k="hex-type.${g}" aria-label="글자 색 고르기"><i class="${hx ? '' : 'none'}" style="${hx ? 'background:' + hx : ''}"></i><span>${me.hex ? '색 바꾸기' : '색 고르기'}</span></button>${me.hex ? `<button type="button" class="btn small" data-do="type" data-p="hex" data-v="" data-k="ty-hex-x">${up} 색으로</button>` : ''}</div>${g === 'all' ? '<p class="hint">어두운 안내 칸의 글자 색은 「안내」에서 따로 바꿔요.</p>' : ''}
${g === 'all' || E.ALIGN.includes(g) ? pickOf('al', '맞춤', [['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']]) : ''}<div class="row"><button type="button" class="btn small" data-do="typeOff" data-v="${g}" data-k="typeOff" ${dressed(g) ? '' : 'disabled'}>${ic('undo')}${g === 'all' ? '전체 설정 처음대로' : `「${TYPE[g][0]}」 처음대로`}</button><button type="button" class="btn small" data-do="typeOff" data-v="" data-k="typeOff-all" ${Object.keys(TYPE).some(dressed) ? '' : 'disabled'}>글자 모두 처음대로</button></div></section>`;
  }
  main.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.ty; if (!k) return; const [, , , , z, show] = SLIDE[k], v = +e.target.value, same = kind === 'all' && v === z; setType(k, same ? undefined : v, { key: 'ty-' + kind + k, keep: true }); e.target.setAttribute('aria-valuetext', show(v)); $('output', e.target.parentNode).textContent = show(v); });
  main.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.ty) render(); });

  /* ══ 사진 넣기 ══ */
  let picked = null;
  function pick(many, fn, accept) { const f = $('#file'); f.multiple = !!many; f.accept = accept || 'image/*'; f.value = ''; picked = fn; f.click(); }
  $('#file').addEventListener('change', e => { const a = [...e.target.files], fn = picked; picked = null; if (a.length && fn) fn(a); });
  async function addPhotos(files, place, width) { // place(id) 가 자료의 자리에 넣음. 한 장씩 (폰 메모리)
    if (A.adding) return toast('앞에 고른 사진을 넣는 중이에요. 끝나면 다시 해 주세요.'); const doc = A.doc, bad = [], cut = [], n = files.length, job = A.adding = { stop: false }; let done = 0, full = false; mark(); lastKey = ''; heads(); S.persist();
    const show = i => { $('#toast').innerHTML = `<div class="tst prog"><span>사진 넣는 중 ${i} / ${n}</span><progress max="${n}" value="${i}"></progress><button type="button" data-do="stopAdd">멈추기</button></div>`; };
    clearTimeout(toastT); if (n > 1) show(0);
    for (const f of files) {
      if (job.stop || A.doc !== doc) break;
      try { const p = await S.addPhoto(f); if (A.doc !== doc) break; if (p.cut) cut.push(f.name); doc.photos[p.id] = { w: p.w, h: p.h, width: width || 860, ...(p.big && { big: p.big }) }; place(p.id, done); done++; touched(); if ((n < 12 || done % 6 === 0) && !(main.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName))) render(); if (n > 1) show(done + bad.length); } catch (e) { if (S.full(e)) { full = true; break; } bad.push([f.name, e.name]); }
      await zz(0);
    }
    A.adding = null; $('#toast').innerHTML = ''; if (A.doc !== doc) return; render(); heads(); await saveNow();
    if (cut.length && !full) await ask(`사진 ${cut.length}장이 끝까지 안 받아진 것 같아요`, `<p>${cut.slice(0, 5).map(esc).join('<br>')}${cut.length > 5 ? `<br>그 밖에 ${cut.length - 5}장` : ''}</p><p>넣기는 했는데 아래쪽이 비어 보일 수 있어요. 그러면 사진을 다시 받아서 바꿔 주세요.</p>`, [['ok', '알겠어요', 'main']]);
    if (full) { A.full = 'full'; setState('bad'); bars(); room(`사진 ${n}장 가운데 ${done}장까지만 들어갔어요.`); }
    else if (bad.length) { const heic = bad.some(b => b[1] === 'HeicError'), mem = bad.some(b => b[1] === 'MemoryError'); ask(`사진 ${bad.length}장을 못 넣었어요`, `<p>${bad.slice(0, 5).map(b => esc(b[0])).join('<br>')}${bad.length > 5 ? `<br>그 밖에 ${bad.length - 5}장` : ''}</p>${heic ? '<p><b>아이폰 사진(HEIC)</b>은 이 브라우저에서 안 열려요. 아이폰에서 이 도구를 열어 바로 올리면 돼요. 컴퓨터로 옮기려면 아이폰 설정 → 카메라 → 포맷에서 「높은 호환성」을 고른 뒤 찍거나, 사진을 JPG 로 보내 주세요.</p>' : mem ? '<p>기기 메모리가 모자라요. 다른 창을 닫고 다시 해 주세요.</p>' : '<p>사진 파일이 맞는지 확인해 주세요. JPG 나 PNG 면 돼요.</p>'}`, [['ok', '알겠어요', 'main']]); }
    else if (job.stop) toast(`${done}장까지 넣고 멈췄어요`); else if (n > 1) toast(`사진 ${done}장을 넣었어요`); else say('사진을 넣었어요');
  }
  // 이미 올린 사진 고르기 창
  function fromMine(title, fn, one) {
    const d = A.doc, seen = new Set(), list = Object.keys(d.photos).filter(id => { const f = S.fileOf(d, id); if (seen.has(f) || !S.used(d).has(id) || id === d.gift.photo) return false; seen.add(f); return true; });
    if (!list.length) return pick(!one, fn.files); const h = sheet({ title, cls: 'tall', body: `<button type="button" class="btn main wide" data-do="up">${ic('plus')}새 사진 올리기</button><p class="lb">이미 올린 사진에서 고르기</p><div class="grid">${list.map((id, n) => `<button type="button" class="ph" data-do="use" data-id="${esc(id)}" aria-label="${n + 1}번째 올린 사진 고르기">${img(id, 1)}</button>`).join('')}</div>`, on: { up: () => { h.close(); pick(!one, fn.files); }, use: b => { h.close(); fn.id(alias(b.dataset.id)); } } });
  }
  const alias = id => { const nid = S.uid(), p = A.doc.photos[id]; A.alias = [nid, { w: p.w, h: p.h, width: 860, file: S.fileOf(A.doc, id), ...(p.big && { big: p.big }) }]; return nid; };   // 같은 사진을 다른 칸에서 쓰면 크기는 따로
  const useAlias = d => { if (A.alias) { d.photos[A.alias[0]] = A.alias[1]; A.alias = null; } };

  /* ══ 색 고르기 ══ */
  function colorSheet(path) {
    const o = at(A.doc, path.split('.')), f = path.split('.'), d = A.doc; let hex = o.hex || '', id = o.photo || null, cv = null;
    const ids = [...S.used(d)].filter(x => x !== d.gift.photo);   // 선물 사진은 옷이 아님
    if (!id && f[0] === 'flow') { const g = d.flow.slice(+f[1] + 1).find(x => x.t === 'photos' && x.ids.length); id = g ? g.ids[0] : null; } if (!id && f[0] === 'colors') { const i = d.flow.findIndex(x => x.t === 'color' && txt(x.name).toLowerCase() === txt(o.name).toLowerCase()), g = d.flow.slice(i < 0 ? 0 : i + 1).find(x => x.t === 'photos' && x.ids.length); id = g ? g.ids[0] : null; } id = id || ids[0];
    const h = sheet({
      title: '색 고르기', cls: 'tall color', body: `<div class="cnow"><i id="cc"></i><div class="f"><label for="chex">고른 색</label><input type="text" id="chex" value="${esc(hex)}" placeholder="#000000" maxlength="7" autocomplete="off" spellcheck="false"></div><label class="btn small cin">색상표 열기<input type="color" id="cwheel" value="${hex || '#cccccc'}"></label></div>${ids.length ? `<p class="lb">사진에서 옷 색을 톡 찍어 주세요</p><div class="cpic"><canvas id="cpic"></canvas><i id="cdot" hidden></i></div>${ids.length > 1 ? `<div class="strip">${ids.map((x, n) => `<button type="button" class="st" data-do="cphoto" data-id="${esc(x)}" aria-label="${n + 1}번째 사진에서 고르기" aria-pressed="${x === id}">${img(x)}</button>`).join('')}</div>` : ''}` : '<p class="hint">사진을 먼저 올리면 사진에서 색을 찍을 수 있어요.</p>'}<p class="lb">자주 쓰는 색</p><div class="tones">${TONES.map(([n, c]) => `<button type="button" data-do="tone" data-v="${c}" data-n="${n}" aria-label="${n}"><i style="background:${c}"></i><span>${n}</span></button>`).join('')}</div><div class="sh-f"><button type="button" class="btn main wide" data-do="done">이 색으로 하기</button></div>`,
      on: { tone: b => { set(b.dataset.v); nm = b.dataset.n; }, cphoto: b => { id = b.dataset.id; $$('.strip .st', h.el).forEach(x => x.setAttribute('aria-pressed', String(x === b))); load(); }, done: () => { h.close(); if (!hex) return; edit(d => { const t = at(d, path.split('.')); if (!t) return; t.hex = hex; if ('name' in t && !txt(t.name) && nm) t.name = nm; }, { focus: 'hex-' + path, say: '색을 골랐어요' }); } }
    }); let nm = '';
    const set = (v, from) => { hex = v; $('#cc', h.el).style.background = v || ''; if (from !== 'text') $('#chex', h.el).value = v; if (from !== 'wheel' && v) $('#cwheel', h.el).value = v; const go = $('[data-do=done]', h.el); go.disabled = !v; go.textContent = v ? '이 색으로 하기' : '색을 먼저 골라 주세요'; }; set(hex);
    $('#chex', h.el).oninput = e => { const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(e.target.value.trim()); if (m) set('#' + (m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1]).toLowerCase(), 'text'); }; $('#cwheel', h.el).oninput = e => set(e.target.value.toLowerCase(), 'wheel');
    async function load() {
      cv = $('#cpic', h.el); if (!cv || !id) return; const want = id; $('#cdot', h.el).hidden = true; const b = await S.photo(S.fileOf(d, id)).catch(() => null); if (!b || want !== id) return; const o = await E.open(b).catch(() => null); if (!o) return; if (want !== id || !cv.isConnected) return o.close(); const im = o.im; const k = Math.min(1, 900 / im.naturalWidth, 1200 / im.naturalHeight); cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k)); cv.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0, cv.width, cv.height); o.close();
    }
    const spot = e => { const r = cv.getBoundingClientRect(), x = Math.min(cv.width - 1, Math.max(0, (e.clientX - r.left) / r.width * cv.width)), y = Math.min(cv.height - 1, Math.max(0, (e.clientY - r.top) / r.height * cv.height)), q = Math.max(2, Math.round(cv.width / 120)), x0 = Math.max(0, x - q | 0), y0 = Math.max(0, y - q | 0), p = cv.getContext('2d').getImageData(x0, y0, Math.min(cv.width - x0, 2 * q + 1), Math.min(cv.height - y0, 2 * q + 1)).data, s = [0, 0, 0]; for (let i = 0; i < p.length; i += 4) for (let c = 0; c < 3; c++) s[c] += p[i + c]; set('#' + s.map(v => Math.round(v / (p.length / 4)).toString(16).padStart(2, '0')).join('')); nm = ''; const dot = $('#cdot', h.el), box = cv.parentNode.getBoundingClientRect(); dot.hidden = false; dot.style.left = r.left - box.left + x / cv.width * r.width + 'px'; dot.style.top = r.top - box.top + y / cv.height * r.height + 'px'; dot.style.background = hex; };
    if (ids.length) { const c = $('#cpic', h.el); let on = false; c.onpointerdown = e => { if (!c.width) return; on = true; try { c.setPointerCapture(e.pointerId); } catch (x) { } spot(e); }; c.onpointermove = e => { if (on) spot(e); }; c.onpointerup = c.onpointercancel = () => { on = false; }; load(); }
  }

  /* ══ 사진 하나 창 ══ */
  const mini = w => `<svg class="mini" viewBox="0 0 34 40" aria-hidden="true"><rect class="p" x=".5" y=".5" width="33" height="39" rx="2"/><rect class="q" x="${17 - w / 860 * 16.5}" y="8" width="${w / 860 * 33}" height="24"/></svg>`;   // 페이지 안에서 사진이 차지하는 폭
  function photoSheet(i, j) {
    const d = A.doc, no = () => d.flow.slice(0, i).reduce((c, f) => c + (f.t === 'photos' ? f.ids.length : 0), 0) + j + 1;
    const total = () => d.flow.reduce((c, f) => c + (f.t === 'photos' ? f.ids.length : 0), 0), step = by => { let n = no() + by, k = 0; for (const f of d.flow) { if (f.t === 'photos') { if (n <= f.ids.length) { i = k; j = n - 1; return; } n -= f.ids.length; } k++; } };
    const groups = () => d.flow.map((f, k) => [f, k]).filter(([f, k]) => f.t === 'photos' && k !== i), gname = k => { let c = ''; for (let x = k; x >= 0; x--) if (d.flow[x].t === 'color' && txt(d.flow[x].name)) { c = txt(d.flow[x].name); break; } const nth = d.flow.slice(0, k + 1).filter(f => f.t === 'photos').length; return `${nth}번째 사진 묶음${c ? ` (${c})` : ''}`; };
    const body = () => { const id = d.flow[i].ids[j], p = d.photos[id], n = d.flow[i].ids.length, g = groups(); return `<div class="pv1 pg"><button type="button" class="icon" data-do="see" data-go="-1" ${no() > 1 ? '' : 'disabled'} title="앞 사진" aria-label="앞 사진 보기">${ic('left')}</button><div class="sheetpg"><div style="width:${Math.min(100, p.width / 8.6)}%">${img(id)}</div></div><button type="button" class="icon" data-do="see" data-go="1" ${no() < total() ? '' : 'disabled'} title="다음 사진" aria-label="다음 사진 보기">${ic('right')}</button></div><div class="four two"><button type="button" class="btn" data-do="crop" data-v="1">${ic('crop')}<span>${p.crop ? '다시 자르기' : '자르기'}</span></button><button type="button" class="btn" data-do="twin" data-v="1">${ic('copy')}<span>복제하기</span></button></div>${S.dim(p).w < p.width ? `<p class="note">${ic('info')}<span>가로 ${S.dim(p).w}px 사진이라 이 크기에서는 흐려 보일 수 있어요.</span></p>` : ''}<p class="lb">크기</p><div class="seg szs" role="group" aria-label="사진 크기">${SIZES.map(([w, t]) => `<button type="button" data-do="w" data-v="${w}" aria-pressed="${sizeName(p.width) === t}">${mini(w)}<span>${t}</span></button>`).join('')}</div><p class="lb">순서 <span class="num">${j + 1} / ${n}</span></p><div class="four">${[['first', '맨 앞', 'first', -999], ['left', '앞으로', 'left', -1], ['right', '뒤로', 'right', 1], ['last', '맨 뒤', 'last', 999]].map(([k, t, c, by]) => `<button type="button" class="btn" data-do="mv" data-by="${by}" ${by < 0 ? j ? '' : 'disabled' : j < n - 1 ? '' : 'disabled'}>${ic(c)}<span>${t}</span></button>`).join('')}</div>${g.length ? `<p class="lb">다른 묶음으로 옮기기</p><div class="col">${g.map(([f, k]) => `<button type="button" class="btn" data-do="to" data-v="${k}">${esc(gname(k))}</button>`).join('')}</div>` : ''}<div class="row end"><button type="button" class="btn" data-do="swap">${ic('photo')}다른 사진으로 바꾸기</button><button type="button" class="btn danger" data-do="out">${ic('trash')}빼기</button></div>`; };
    const re = () => { const a = document.activeElement, s = a && h.el.contains(a) && a.dataset.do ? `[data-do="${a.dataset.do}"][data-${a.dataset.by ? 'by' : 'v'}="${a.dataset.by || a.dataset.v}"]` : ''; h.set(body()); $('h2', h.el).textContent = no() + '번째 사진'; const b = s && $(s, h.el); if (b) (b.disabled ? $('[data-do=mv]:not(:disabled)', h.el) || b : b).focus(); PV.follow('photo', i, j); };
    const h = sheet({
      title: no() + '번째 사진', cls: 'tall', body: body(), closed: () => focusKey(`ph-${i}-${j}`), on: {
        crop: () => cropSheet(d.flow[i].ids[j], re), twin: () => { edit(d => { const a = d.flow[i].ids, id = a[j], nid = S.uid(); d.photos[nid] = { ...clone(d.photos[id]), file: S.fileOf(d, id) }; a.splice(j + 1, 0, nid); }); j++; re(); toast('바로 뒤에 한 장 더 넣었어요. 이 사진을 다르게 잘라 보세요.', '되돌리기', () => { h.close(); undo(); }); },
        see: b => { step(+b.dataset.go); re(); say(no() + '번째 사진'); },
        w: b => { edit(d => { d.photos[d.flow[i].ids[j]].width = +b.dataset.v; }, { say: b.textContent }); re(); }, mv: b => { const a = d.flow[i].ids, to = Math.max(0, Math.min(a.length - 1, j + +b.dataset.by)); edit(() => { a.splice(to, 0, a.splice(j, 1)[0]); }, { say: to + 1 + '번째로 옮겼어요' }); j = to; re(); },
        to: b => { const k = +b.dataset.v; edit(d => { d.flow[k].ids.push(d.flow[i].ids.splice(j, 1)[0]); }); i = k; j = d.flow[k].ids.length - 1; h.close(); toast(`${d.flow.slice(0, k + 1).filter(f => f.t === 'photos').length}번째 사진 묶음으로 옮겼어요`, '되돌리기', undo); },
        swap: () => { h.close(); const old = d.flow[i].ids[j]; pick(false, fs => { const g = A.doc && A.doc.flow.find(f => f.t === 'photos' && f.ids.includes(old)); if (g) addPhotos(fs, id => { const x = g.ids.indexOf(old); if (x >= 0) g.ids[x] = id; else g.ids.push(id); A.doc.best = A.doc.best.map(b => b === old ? id : b); }, A.doc.photos[old].width); }); }, out: () => { h.close(); edit(d => { d.flow[i].ids.splice(j, 1); }, { undo: '사진을 뺐어요', focus: `ph-${i}-${Math.max(0, j - 1)}` }); }
      }
    });
  }

  /* ══ 자르기 ══ 틀은 가운데 가만히 있고 사진을 끌거나 키움. 값은 숫자(crop)로만 남고 사진은 그대로 */
  const RATIOS = [['free', '자유', 0], ['orig', '원본 비율', 0], ['1:1', '1:1', 1], ['3:4', '3:4', 3 / 4], ['4:5', '4:5', 4 / 5], ['2:3', '2:3', 2 / 3]];
  function cropSheet(id, done) {
    const d = A.doc, p = d.photos[id], H = p.h / p.w, whole = () => ({ cx: .5, cy: H / 2, w: 1, h: H, r: 0 }); let c = clone(p.crop || whole()), im = null, off = { x: 0, y: 0 }, hold = 0, drag = null, saved = false; const pts = new Map();
    const quarter = () => Math.round(c.r / 90) * 90, tilt = () => c.r - quarter(), sideways = () => Math.abs(quarter() / 90) % 2 === 1, orig = () => sideways() ? H : 1 / H, near = (a, b) => Math.abs(a / b - 1) < .004;
    const now = () => c.w / c.h; let way = (RATIOS.find(r => r[2] && near(now(), r[2])) || [near(now(), orig()) ? 'orig' : 'free'])[0]; if (!p.crop) way = 'orig';
    const most = (R, r) => { const w = Math.min(20, 20 * H * R); return S.fitCrop(p, { cx: .5, cy: H / 2, w, h: w / R, r }).w; };   // 그 비율 · 각도로 사진 안에 드는 가장 큰 폭
    const zoom = () => most(now(), c.r) / c.w, setZoom = z => { const R = now(), w = most(R, c.r) / Math.max(1, Math.min(6, z)); c = S.fitCrop(p, { ...c, w, h: w / R }); }, setRatio = R => { const z = Math.max(1, zoom()), w = most(R, c.r) / z; c = S.fitCrop(p, { ...c, w, h: w / R }); };
    const h = sheet({
      title: '사진 자르기', cls: 'tall crop', body: `<canvas id="cropc" tabindex="0" role="img" aria-label="자를 자리. 화살표로 옮기고 더하기 빼기로 키우기"></canvas><p class="hint">${touchy() ? '사진을 끌어 옮기고, 두 손가락으로 벌려서 키워요.' : '사진을 끌어 옮기고, 막대나 마우스 휠로 키워요.'}</p><div class="chips" role="group" aria-label="비율">${RATIOS.map(([k, t]) => `<button type="button" class="chip" data-do="ratio" data-v="${k}">${t}</button>`).join('')}</div>
<div class="f rg"><label for="cz">크게 보기</label><input type="range" id="cz" min="1" max="6" step="0.01"></div><div class="f rg"><label for="ct">기울기</label><input type="range" id="ct" min="-15" max="15" step="0.5"></div><p class="note" id="cblur" hidden>${ic('info')}<span></span></p>
<div class="four two"><button type="button" class="btn" data-do="turn">${ic('turn')}<span>오른쪽으로 돌리기</span></button><button type="button" class="btn" data-do="whole">${ic('undo')}<span>원본으로</span></button></div><div class="sh-f"><button type="button" class="btn main wide" data-do="ok">이대로 쓰기</button></div>`,
      closed: () => { if (im) im.close(); if (done && !saved) done(); }, on: {
        ratio: b => { way = b.dataset.v; if (way !== 'free') setRatio(way === 'orig' ? orig() : RATIOS.find(r => r[0] === way)[2]); draw(); }, turn: () => { const t = tilt(), q = quarter() + 90; const z = Math.max(1, zoom()), R = way === 'free' || way === 'orig' ? 1 / now() : now(); c = S.fitCrop(p, { ...c, r: q + t, w: 1e-3, h: 1e-3 / R }); const w = most(R, c.r) / z; c = S.fitCrop(p, { ...clone(c), w, h: w / R }); draw(); }, whole: () => { c = whole(); way = 'orig'; draw(); },
        ok: () => { saved = true; const same = Math.abs(c.r) < .01 && c.w > .9995 && c.h > H * .9995; h.close(); if (JSON.stringify(same ? null : c) !== JSON.stringify(p.crop || null)) edit(d => { if (same) delete d.photos[id].crop; else d.photos[id].crop = c; }, { undo: same ? '원본으로 되돌렸어요' : '사진을 잘랐어요' }); if (done) done(); }
      }
    });
    const cv = $('#cropc', h.el), x = cv.getContext('2d'), size = () => ({ W: cv.clientWidth, H: cv.clientHeight }), PAD = 26, scale = () => { const s = size(); return hold || Math.min((s.W - PAD * 2) / c.w, (s.H - PAD * 2) / c.h); };
    const rot = (dx, dy, a) => { a = a * Math.PI / 180; return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; };
    function draw() {
      if (!h.el.isConnected) return; const { W, H: V } = size(), dpr = Math.min(3, devicePixelRatio || 1), s = scale(), X = W / 2 + off.x, Y = V / 2 + off.y, fw = c.w * s, fh = c.h * s; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(V * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(V * dpr); }
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#17181b'; x.fillRect(0, 0, W, V); if (im) { x.save(); x.translate(X, Y); x.rotate(c.r * Math.PI / 180); x.scale(s, s); x.imageSmoothingQuality = 'high'; x.drawImage(im.im, -c.cx, -c.cy, 1, H); x.restore(); }
      const l = X - fw / 2, t = Y - fh / 2; x.fillStyle = 'rgba(23,24,27,.62)'; x.fillRect(0, 0, W, t); x.fillRect(0, t + fh, W, V - t - fh); x.fillRect(0, t, l, fh); x.fillRect(l + fw, t, W - l - fw, fh); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; x.beginPath(); for (const k of [1 / 3, 2 / 3]) { x.moveTo(l + fw * k, t); x.lineTo(l + fw * k, t + fh); x.moveTo(l, t + fh * k); x.lineTo(l + fw, t + fh * k); } x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.strokeRect(l, t, fw, fh);
      if (way === 'free') { x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const cx = X + a * fw / 2, cy = Y + b * fh / 2; x.moveTo(cx - a * 20, cy); x.lineTo(cx, cy); x.lineTo(cx, cy - b * 20); } x.stroke(); }
      $$('[data-do=ratio]', h.el).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === way))); const z = $('#cz', h.el), g = $('#ct', h.el); if (document.activeElement !== z || !z.matches(':active')) z.value = Math.max(1, zoom()); g.value = tilt(); z.setAttribute('aria-valuetext', zoom().toFixed(1) + '배');
      const px = S.dim({ ...p, crop: c }).w, n = $('#cblur', h.el), low = px < p.width; n.hidden = !low; if (low) $('span', n).textContent = '많이 키워서 흐려 보일 수 있어요. 조금 줄이거나, 페이지에서 사진 크기를 작게 해 주세요.';
    }
    const pan = (dx, dy) => { const [a, b] = rot(dx, dy, -c.r), s = scale(); c = S.fitCrop(p, { ...c, cx: c.cx - a / s, cy: c.cy - b / s }); };
    function zoomAt(z, X, Y) { const s = size(), at = () => { const [a, b] = rot(X - s.W / 2, Y - s.H / 2, -c.r), k = scale(); return [c.cx + a / k, c.cy + b / k]; }, a = at(); setZoom(z); const b = at(); c = S.fitCrop(p, { ...c, cx: c.cx + a[0] - b[0], cy: c.cy + a[1] - b[1] }); }
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    function corner(q) { // 자유 비율: 잡은 귀만 움직이고 맞은편은 가만히
      const [x0, y0] = drag.at, dx = (q.x - x0) * drag.sx / hold, dy = (q.y - y0) * drag.sy / hold, o = drag.c, tryIt = (a, b) => { const w = Math.max(.08, o.w + a), hh = Math.max(.08, o.h + b), [mx, my] = rot(drag.sx * (w - o.w) / 2, drag.sy * (hh - o.h) / 2, -o.r), n = { cx: o.cx + mx, cy: o.cy + my, w, h: hh, r: o.r }, f = S.fitCrop(p, n); return Math.abs(f.w - w) + Math.abs(f.h - hh) + Math.abs(f.cx - n.cx) + Math.abs(f.cy - n.cy) < 1e-4 ? n : null; };
      const best = (a, b) => { let k = 1; for (let i = 0; i < 12; i++, k *= .8) { const n = tryIt(a * k, b * k); if (n) return n; } return null; }, n = tryIt(dx, dy) || best(dx, 0) && best(0, dy) && tryIt(best(dx, 0).w - o.w, best(0, dy).h - o.h) || best(dx, dy); if (!n) return; c = n; off = { x: drag.sx * (c.w - o.w) / 2 * hold, y: drag.sy * (c.h - o.h) / 2 * hold };
    }
    cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch (x) { } const q = pos(e); pts.set(e.pointerId, q); if (pts.size === 2) { if (drag && drag.sx) { hold = 0; off = { x: 0, y: 0 }; } drag = { pinch: two(), z: zoom() }; } else if (pts.size === 1) { drag = { last: q }; if (way === 'free') { const s = scale(), z = size(), sx = q.x < z.W / 2 ? -1 : 1, sy = q.y < z.H / 2 ? -1 : 1; if (Math.hypot(q.x - z.W / 2 - sx * c.w * s / 2, q.y - z.H / 2 - sy * c.h * s / 2) < 34) { hold = s; drag = { sx, sy, at: [q.x, q.y], c: clone(c) }; } } } });
    cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId) || !drag) return; const q = pos(e); pts.set(e.pointerId, q); if (pts.size >= 2 && drag.pinch) { const t = two(), l = drag.mid || drag.pinch; zoomAt(drag.z * t.d / drag.pinch.d, t.x, t.y); pan(t.x - l.x, t.y - l.y); drag.mid = t; } else if (drag.sx) corner(q); else if (drag.last) { pan(q.x - drag.last.x, q.y - drag.last.y); drag.last = q; } draw(); });
    const up = e => { if (!pts.delete(e.pointerId)) return; hold = 0; off = { x: 0, y: 0 }; const l = [...pts.values()][0]; drag = l ? { last: l } : null; draw(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); const q = pos(e); zoomAt(zoom() * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .002)), q.x, q.y); draw(); }, { passive: false });
    cv.addEventListener('keydown', e => { const m = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]; if (m) pan(...m); else if (/^[+=]$/.test(e.key)) setZoom(zoom() * 1.1); else if (e.key === '-') setZoom(zoom() / 1.1); else return; e.preventDefault(); draw(); });
    $('#cz', h.el).addEventListener('input', e => { setZoom(+e.target.value); draw(); }); $('#ct', h.el).addEventListener('input', e => { const z = Math.max(1, zoom()), R = now(), r = quarter() + +e.target.value, w = most(R, r) / z; c = S.fitCrop(p, { ...c, r, w, h: w / R }); draw(); });
    new ResizeObserver(draw).observe(cv); draw(); const f = S.fileOf(d, id); (async () => { const b = await S.photo(f), o = b && await E.open(b).catch(() => null); if (!o) { h.close(); return toast('사진을 읽지 못했어요.'); } if (!h.el.isConnected) return o.close(); im = o; h.ready = true; cv.dataset.ready = '1'; draw(); })();
  }

  /* ══ 사진 끌기 ══ 마우스 = 바로 끌기 · 손가락 = 0.3초 누른 뒤 (그 전에 움직이면 화면 넘기기) */
  let dr = null, noClick = 0;
  main.addEventListener('pointerdown', e => {
    noClick = 0;   // 끌고 놓을 때 따라오는 누름만 무시
    const t = e.target.closest('.ph[data-j]'); if (!t || e.button || dr || A.adding) return; const x = e.clientX, y = e.clientY; dr = { t, id: e.pointerId, x, y, on: false, mouse: e.pointerType === 'mouse' }; if (!dr.mouse) dr.timer = setTimeout(() => lift(), 300);
  });
  function lift() { const d = dr; if (!d || !d.t.isConnected) return; d.on = true; const r = d.t.getBoundingClientRect(); d.dx = d.x - r.left; d.dy = d.y - r.top; d.g = d.t.cloneNode(true); d.g.className = 'ph ghost'; d.g.removeAttribute('data-k'); d.g.style.cssText = `width:${r.width}px;height:${r.height}px;left:${r.left}px;top:${r.top}px`; document.body.appendChild(d.g); d.t.classList.add('lifted'); document.body.classList.add('dragging'); d.home = [d.t.parentNode, d.t.nextSibling]; if (navigator.vibrate) navigator.vibrate(12); d.roll = setInterval(() => { const m = 90, v = d.y < 150 ? -(150 - d.y) / 7 : d.y > innerHeight - m ? (d.y - innerHeight + m) / 5 : 0; if (v) { scrollBy(0, v); hover(); } }, 16); }
  function hover() { // 손가락 밑의 자리로 옮겨 놓아 봄
    const d = dr, over = document.elementsFromPoint(d.x, d.y), g = over.find(x => x.matches && x.matches('.grid[data-g]')), p = over.find(x => x.matches && x.matches('.ph') && x !== d.t && x !== d.g); if (!g) return; const add = $('.add', g);
    if (p && p.parentNode === g) { if (p === add) { if (add.previousSibling !== d.t) g.insertBefore(d.t, add); return; } const r = p.getBoundingClientRect(), after = d.x > r.left + r.width / 2, ref = after ? p.nextSibling : p; if (ref !== d.t && d.t !== (ref ? ref.previousSibling : null)) g.insertBefore(d.t, ref); } else if (d.t.parentNode !== g) g.insertBefore(d.t, add);
  }
  addEventListener('pointermove', e => { const d = dr; if (!d || e.pointerId !== d.id) return; const far = Math.hypot(e.clientX - d.x, e.clientY - d.y); if (!d.on) { if (d.mouse ? far > 5 : far > 9) { if (d.mouse) lift(); else return drop(false); } else return; } if (!dr) return; d.x = e.clientX; d.y = e.clientY; d.g.style.left = d.x - d.dx + 'px'; d.g.style.top = d.y - d.dy + 'px'; hover(); });
  function drop(ok) {
    const d = dr; if (!d) return; dr = null; clearTimeout(d.timer); clearInterval(d.roll); if (!d.on) return; d.g.remove(); d.t.classList.remove('lifted'); document.body.classList.remove('dragging'); noClick = Date.now(); if (!ok) { d.home[0].insertBefore(d.t, d.home[1]); return; }
    const now = $$('.grid[data-g]', main).map(g => [+g.dataset.g, $$('.ph[data-id]', g).map(x => x.dataset.id)]); if (now.every(([i, ids]) => ids.join() === A.doc.flow[i].ids.join())) return; const id = d.t.dataset.id; edit(D => { now.forEach(([i, ids]) => { D.flow[i].ids = ids; }); }); const el = $(`.ph[data-id="${CSS.escape(id)}"]`, main); if (el) { focusKey(el.dataset.k); say(el.getAttribute('aria-label').split('.')[0] + '으로 옮겼어요'); }
  }
  addEventListener('pointerup', e => { if (dr && e.pointerId === dr.id) drop(true); }); addEventListener('pointercancel', e => { if (dr && e.pointerId === dr.id) drop(false); });
  addEventListener('touchmove', e => { if (dr && dr.on && e.cancelable) e.preventDefault(); }, { passive: false });
  main.addEventListener('contextmenu', e => { if (e.target.closest('.ph') && (dr || touchy())) e.preventDefault(); }); main.addEventListener('dragstart', e => { if (e.target.closest('.ph,.slot')) e.preventDefault(); });
  // 컴퓨터 폴더에서 사진을 끌어다 놓기
  const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  addEventListener('dragover', e => { if (!hasFiles(e)) return; e.preventDefault(); $$('.drop').forEach(x => x.classList.remove('drop')); const g = A.doc && e.target.closest && e.target.closest('.box[data-b^="photo"]'); if (g) g.classList.add('drop'); e.dataTransfer.dropEffect = g ? 'copy' : 'none'; });
  addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); $$('.drop').forEach(x => x.classList.remove('drop')); const g = A.doc && e.target.closest && e.target.closest('.box[data-b^="photo"]'); if (!g) return; const f = A.doc.flow[+g.dataset.b.split(':')[1]], a = [...e.dataTransfer.files]; if (a.length) addPhotos(a, id => f.ids.push(id)); });

  /* ══ 사이즈표 붙여넣기 ══ */
  function grid(text) { const a = text.replace(/\r/g, '').split('\n').filter(l => l.trim()); if (a.some(l => l.includes('\t'))) return a.map(l => l.split('\t').map(x => x.trim())); const by = r => a.map(l => l.trim().split(r).map(x => x.trim())), eq = g => g[0].length > 1 && g.every(r => r.length === g[0].length); return [/\s{2,}/, /\s*[,|]\s*/, /\s+/].map(by).find(eq) || a.map(l => [l.trim()]); }
  const isNum = s => /^[\d.,~\-–/()\s]+(cm|㎝)?$/i.test(s) && /\d/.test(s);
  function readTable(g) { // 첫 줄이 이름이면 칸 이름으로, 첫 칸이 이름이면 사이즈로
    const h = g.length > 1 && g[0].filter(x => x && !isNum(x)).length > g[0].length / 2, body = h ? g.slice(1) : g, named = body.some(r => r.length > 1 && r[0] && !isNum(r[0])) || h && (!g[0][0] || /사이즈|size|치수/i.test(g[0][0])), n = Math.max(...g.map(r => r.length)) - (named ? 1 : 0); return { head: h ? g[0].slice(named ? 1 : 0) : null, rows: body.map(r => { const v = named ? r.slice(1) : r.slice(); while (v.length < n) v.push(''); return [named ? r[0] || '' : '', v.map(x => x.replace(/\s*(cm|㎝)$/i, ''))]; }), n };
  }
  function pasteAll(t) { edit(keepTitle(d => { const Z = d.size; Z.head = t.head ? t.head : Z.head.length === t.n ? Z.head : [...Z.head.slice(0, t.n), ...Array(Math.max(0, t.n - Z.head.length)).fill('')]; while (Z.head.length < t.n) Z.head.push(''); Z.rows = t.rows.slice(0, 30); Z.head = Z.head.slice(0, 20); if (t.head) Z.kind = ''; }), { undo: '표를 붙여넣었어요', focus: 'f-size-rows-0-1-0' }); }
  main.addEventListener('paste', e => {
    const f = e.target.dataset && e.target.dataset.f; if (!f || !/^size\.(head|rows)/.test(f)) return; const text = (e.clipboardData || window.clipboardData).getData('text'); if (!/[\t\n]/.test(text.trim())) return; e.preventDefault(); const g = grid(text), t = readTable(g); if (t.head) return pasteAll(t);
    const p = f.split('.'), y0 = p[1] === 'rows' ? +p[2] : 0, x0 = p[1] === 'rows' ? p[3] === '0' ? -1 : +p[4] : -1; edit(keepTitle(d => { const Z = d.size; g.slice(0, 30).forEach((r, y) => { if (!Z.rows[y0 + y]) Z.rows[y0 + y] = ['', Z.head.map(() => '')]; const off = x0 >= 0 && r.length > 1 && !isNum(r[0]) ? 1 : 0; if (off) Z.rows[y0 + y][0] = r[0]; r.slice(off).forEach((v, x) => { const c = x0 + x; if (c < 0) Z.rows[y0 + y][0] = v; else { while (Z.head.length <= c && c < 20) Z.head.push(''); if (c < 20) Z.rows[y0 + y][1][c] = v; } }); }); ensure(); }), { undo: '표를 붙여넣었어요' });
  });

  /* ══ 저장 단계 ══ */
  A.opt = { way: 'cut', width: 1720 }; try { const o = JSON.parse(localStorage.getItem('detail.opt') || '{}'); if (['one', 'sect', 'best', 'all', 'color', 'detail', 'every'].includes(o.way)) A.opt.way = o.way; if (o.width === 860) A.opt.width = 860; } catch (e) { }
  const mb = n => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + 'KB' : (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + 'MB', num = n => n.toLocaleString('ko-KR');
  function showPlan() {
    const el = $('#plan'); if (!el || !PV.L) return; const way = A.opt.way, set = h => { if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } }, list = shots(way, A.doc), b = esc(X.base(fileOf(A.doc))), span = a => a.length ? `<p class="fn">${esc(a[0].name)}${a.length > 1 ? ` ~ ${esc(a[a.length - 1].name)}` : ''}</p>` : '';
    if (WAYS.findIndex(w => w[0] === way) > 2 && way !== 'every') return set(list.length ? `<p>사진 <b>${list.length}장</b>이 나와요.${A.opt.width === 1720 ? ' 넣은 사진 그대로예요 (가로는 길어도 1720픽셀).' : ' 가로 860픽셀로 줄여요.'}</p>${span(list)}` : { best: '<p>대표 사진을 아직 안 골랐어요.</p>', detail: '<p>디테일 칸에 넣은 사진이 없어요.</p>' }[way] || '<p>아직 넣은 사진이 없어요.</p>');
    const L = E.layout(forEngine(A.doc)); if (!L.height || !L.ops.length) return set('<p>아직 넣은 것이 없어요.</p>'); const p = X.plan(L, { width: A.opt.width }), n = p.pieces.length, forced = p.pieces.some(x => x.forced);
    if (way === 'every') return set(`<p>상세페이지 <b>${n}장</b>과 사진 <b>${list.length}장</b>을 폴더로 나눠서 압축 파일 하나에 담아요.</p><p class="fn">${b}.zip</p>`);
    if (way === 'sect') { const P = X.parts(L, A.doc, { width: A.opt.width }); return set(`<p>칸마다 한 장씩 <b>${P.length}장</b>이 나와요.</p><p class="fn">${P.map((x, i) => `${b}_섹션_${i + 1}_${esc(x.label)}.jpg`).join('<br>')}</p>${P.some(x => x.shrunk) ? '<p class="w">너무 긴 칸은 가로가 줄어들어요.</p>' : ''}`); }
    const h = way === 'cut' ? `<p><b>${n}장</b>으로 나뉘어요. 한 장은 가로 ${num(p.width)}픽셀, 세로는 길어도 ${num(Math.max(...p.pieces.map(x => x.height)))}픽셀이에요.</p>${forced ? '<p class="w">아주 긴 사진이 있어서 그 사진은 중간이 잘려요.</p>' : '<p>사진이나 글 중간은 안 잘려요.</p>'}` : `<p>가로 ${num(p.full.width)}픽셀, 세로 ${num(p.full.height)}픽셀 그림 <b>한 장</b>이 나와요.</p>${p.full.shrunk ? '<p class="w">너무 길어서 가로가 줄어들어요. 선명하게 받으려면 「잘라서 여러 장」이 좋아요.</p>' : ''}`; set(h + `<p class="fn">${b}_상세페이지${way === 'cut' && n > 1 ? `_1.jpg ~ ${b}_상세페이지_${n}` : ''}.jpg</p>`);
  }
  const madeBox = html => { const b = $('#made'); if (b) b.innerHTML = html; return b; }, ready = on => { const b = $('[data-do=make]', main); if (b) b.disabled = !on; };
  function showBusy() { // 만드는 중 (다른 단계에 갔다 와도 다시 보이게)
    ready(false); return madeBox(`<section class="box making"><p id="mk" role="status">준비하는 중이에요…</p><progress id="mkp" max="1" value="0" aria-label="그림 만들기"></progress><button type="button" class="btn small" data-do="stopMake">그만두기</button></section>`);
  }
  const stuck = () => droid() && inApp() === 'kakao' && (ask('카카오톡 안에서는 저장할 수 없어요', '<p>맨 위의 「밖에서 열기」를 눌러 크롬에서 열어 주세요.</p>', [['ok', '알겠어요', 'main']]), true);   // 안드로이드 카톡 안에서는 파일이 하나도 안 받아짐
  async function make() {
    if (A.busy || stuck()) return; if (A.adding) return toast('사진을 다 넣은 뒤에 해 주세요.'); const c = A.busy = new AbortController(), way = A.opt.way, d = A.doc, name = fileOf(d), list = shots(way, d), only = ['best', 'all', 'color', 'detail'].includes(way); if (only && !list.length) { A.busy = null; return toast(way === 'best' ? '대표 사진을 먼저 골라 주세요.' : way === 'detail' ? '디테일 칸에 넣은 사진이 없어요.' : '아직 넣은 사진이 없어요.'); } A.made = null; let pool; showBusy().scrollIntoView({ block: 'nearest' });
    try {
      saveNow(); const L = only ? null : await E.prepare(forEngine(d)); if (L && !L.ops.length) { madeBox(''); toast('아직 넣은 것이 없어요. 사진이나 글을 먼저 넣어 주세요.'); return; }
      if (L && !L.fonts.ok && await ask('글꼴을 못 받았어요', '<p>인터넷이 끊긴 것 같아요. 지금 만들면 글씨 모양이 미리보기와 다를 수 있어요. 인터넷을 확인하고 다시 해 보세요.</p>', [['stop', '나중에 하기', 'main'], ['go', '그래도 만들기']]) !== 'go') { madeBox(''); return; }
      if (PV.pool && !wide()) PV.pool.clear(); pool = newPool(4); const opt = { name, width: A.opt.width, signal: c.signal, onProgress: p => { const m = $('#mk'), b = $('#mkp'); if (!m) return; b.value = p.ratio; const t = p.count > 1 ? `${p.count}장 가운데 ${p.index}장째 만드는 중이에요` : `만드는 중이에요 (${Math.floor(p.ratio * 10) * 10}%)`; if (m.textContent !== t) m.textContent = t; } };
      const pics = o => X.photos(list, { ...opt, ...o, get: async id => { const f = S.fileOf(d, id), p = d.photos[id]; return p.crop ? S.cutBlob(f, p, 1720) : S.photo(f); } }).then(a => a.map((f, i) => ({ ...f, dir: list[i].dir })));
      let files; if (way === 'every') { const n = X.plan(L, opt).pieces.length, all = n + list.length, tell = (at, share) => ({ onProgress: p => opt.onProgress({ count: all, index: at + p.index, ratio: at / all + p.ratio * share / all }) }); files = [...(await X.pieces(L, pool, { ...opt, ...tell(0, n) })).map(f => ({ ...f, dir: '상세페이지' })), ...await pics(tell(n, list.length))]; }
      else files = only ? await pics() : way === 'cut' ? await X.pieces(L, pool, opt) : way === 'sect' ? await X.sections(L, pool, d, opt) : [await X.full(L, pool, opt)];
      const zip = files.length > 1 ? { name: X.base(name) + { cut: '_상세페이지', sect: '_섹션', best: '_대표', all: '_상품사진', color: '_컬러별', detail: '_디테일', every: '' }[way] + '.zip', blob: await X.zip(way === 'every' ? files.map(f => ({ blob: f.blob, name: f.dir + '/' + f.name })) : files) } : null; if (c.signal.aborted) { const e = Error('취소함'); e.name = 'AbortError'; throw e; } A.made = { files, zip, way }; ready(true); if (!canShare(files) && !droid()) { const f = zip || files[0]; give(f.name, f.blob); A.made.got = true; } showMade(); if (A.step === 7) say(A.made.got ? '그림을 받았어요' : '다 만들었어요'); else if (A.made.got) toast('그림을 받았어요. 「다운로드」 폴더를 봐 주세요.', null, null, 6000); else toast('그림을 다 만들었어요', '받으러 가기', () => { go(7); setTab('write'); });
    } catch (e) {
      if (e.name === 'AbortError') { madeBox(''); if (A.doc === d || c.edited) toast(c.edited ? '만드는 동안 바뀐 것이 있어서 멈췄어요. 단추를 다시 눌러 주세요.' : '그만뒀어요', null, null, c.edited ? 6000 : 0); } else { console.warn(e); const at = e.name === 'PhotoError' ? where(e.ids[0]) : null; if (!madeBox(`<section class="box bad-box" role="alert"><div class="bx-h">${ic('warn')}<h3>만들지 못했어요</h3></div><p>${at ? `${at.t} 사진을 읽을 수 없어요. 그 사진을 빼고 다시 올려 주세요.` : '기기 메모리가 모자란 것 같아요. 다른 창과 앱을 닫고 다시 해 보세요. 그래도 안 되면 「가볍게」로 바꿔 보세요.'}</p>${at ? `<button type="button" class="btn small" data-do="fix" data-n="${at.s}" data-key="${esc(at.k)}">그 사진으로 가기</button>` : ''}</section>`)) toast('그림을 만들지 못했어요. 「그림 저장」에서 다시 해 주세요.'); }
    } finally { A.busy = null; if (pool) pool.clear(); ready(true); PV.paint(); }
  }
  function where(id) { let n = 0; for (const [i, f] of A.doc.flow.entries()) if (f.t === 'photos') for (const [j, x] of f.ids.entries()) { n++; if (x === id) return { s: 2, k: `ph-${i}-${j}`, t: n + '번째' }; } const i = A.doc.detail.findIndex(x => x.photo === id); if (i >= 0) return { s: 3, k: 'slot-detail.' + i, t: `디테일 ${i + 1}` }; const c = A.doc.colors.items.findIndex(x => x.photo === id); if (c >= 0) return { s: 4, k: 'slot-colors.items.' + c, t: `컬러 ${c + 1}` }; return { s: 6, k: 'slot-gift', t: '선물' }; }
  const asFile = f => new File([f.blob], f.name, { type: f.blob.type }), droid = () => /Android/i.test(navigator.userAgent) || touchy() && /Linux/.test(navigator.userAgent), byShare = () => touchy() && !droid() && !/Windows/.test(navigator.userAgent) && !!navigator.canShare, canShare = fs => { try { return byShare() && navigator.canShare({ files: fs.map(asFile) }); } catch (e) { return false; } };
  const canSend = fs => { try { return !!navigator.canShare && navigator.canShare({ files: fs.map(asFile) }); } catch (e) { return false; } };
  function lost(fs) { // 안드로이드에서 「차단」을 한 번 누르면 그 뒤로 아무것도 안 받아지는데, 화면은 그걸 알 수 없음
    const ch = /Chrome\//.test(navigator.userAgent) && !/SamsungBrowser|Whale|EdgA|OPR/.test(navigator.userAgent), here = `<b>${esc(location.host)}</b>`;
    return `<details class="noget"><summary>그림이 안 들어왔어요</summary><p>「차단」을 한 번 누르면 그 뒤로 계속 막혀요. 이렇게 풀어 주세요.</p>${ch ? `<ol><li>크롬 오른쪽 위 점 세 개 → 설정 → 사이트 설정 → 자동 다운로드</li><li>「차단됨」에 있는 ${here} 누르고 「허용」 고르기</li><li>여기로 돌아와서 「사진첩에 저장하기」 다시 누르기</li></ol>` : `<p>지금 쓰는 인터넷 앱의 설정에서 ${here} 의 다운로드를 허용하고 다시 눌러 주세요.</p>`}${canSend(fs) ? `<p>카카오톡 같은 다른 앱으로 보내도 돼요.</p><button type="button" class="btn small" data-do="share">${ic('out')}다른 앱으로 보내기</button>` : ''}</details>`;
  }
  function showMade(quiet) {
    const m = A.made, box = $('#made'); if (!m || !box) return; const n = m.files.length, sum = m.files.reduce((s, f) => s + f.blob.size, 0), every = m.way === 'every' && !!m.zip, sh = !every && canShare(m.files), dr = !every && droid();
    box.innerHTML = `<section class="box done"><div class="bx-h">${ic('check')}<h3>${n > 1 ? `그림 ${n}장을 ${m.got ? '받았어요' : '만들었어요'}` : `그림을 ${m.got ? '받았어요' : '만들었어요'}`}</h3><span class="num">${mb(sum)}</span></div>${sh ? `<button type="button" class="btn main big" data-do="share" data-k="share">${ic('photo')}사진첩에 저장하기</button><p class="hint">창이 뜨면 「${n > 1 ? n + '개의 ' : ''}이미지 저장」을 눌러 주세요.</p>` : every && !m.got ? '<p>상세페이지와 사진을 폴더로 나눠 담았어요. 아래 단추로 받아 주세요.</p>' : dr ? `<button type="button" class="btn main big" data-do="saveEach" data-k="saveEach">${ic('photo')}사진첩에 저장하기</button><p class="hint">${n > 1 ? '「여러 파일을 다운로드하려고 합니다」가 뜨면 꼭 「허용」을 눌러 주세요. ' : ''}갤러리의 「다운로드(Download)」 앨범에 들어가요.</p>` : `<p>「다운로드」 폴더에 있어요.${m.zip ? /Windows/.test(navigator.userAgent) ? ' 압축 파일 하나예요. 오른쪽 단추로 눌러 「압축 풀기」를 하면 순서대로 들어 있어요.' : ' 압축 파일 하나예요. 두 번 눌러 풀면 순서대로 들어 있어요.' : ''}</p>`}${m.zip ? `<button type="button" class="btn${every && !m.got ? ' main big' : ''}" data-do="getZip" data-k="getZip">${ic('save')}${m.got ? '다시 받기' : '파일 하나로 묶어 받기'}</button>` : `<button type="button" class="btn" data-do="getOne" data-i="0" data-k="getOne">${ic('save')}${m.got ? '다시 받기' : '파일로 받기'}</button>`}<details ${n > 1 ? '' : 'open'}><summary>${n > 1 ? '한 장씩 받기' : '파일 정보'}</summary><ul class="files">${m.files.map((f, i) => `<li><span><b>${esc(f.name)}</b><small>${num(f.width)} × ${num(f.height)}, ${mb(f.blob.size)}</small></span><button type="button" class="btn small" data-do="look" data-i="${i}">보기</button><button type="button" class="btn small" data-do="${sh ? 'shareOne' : 'getOne'}" data-i="${i}">${sh ? '저장' : '받기'}</button></li>`).join('')}</ul></details>${dr ? lost(m.files) : ''}</section>`; if (!quiet) { box.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }
  const clock = () => { const d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, '0')).join(''); };   // 안드로이드 크롬은 이름이 같으면 그림마다 「다시 다운로드하시겠습니까?」를 물음
  function give(name, blob, at) { if (droid()) name = name.replace(/(_\d{1,3})?(\.\w+)$/, `_${at || clock()}$1$2`); const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
  async function share(fs) { try { await navigator.share({ files: fs.map(asFile) }); } catch (e) { if (e.name === 'InvalidStateError') return; /* 두 번 눌러서 먼저 연 창이 이미 떠 있음 */ if (e.name !== 'AbortError') toast(droid() ? '보내기 창을 열지 못했어요.' : fs.length > 1 ? '한꺼번에 저장하지 못했어요. 아래에서 한 장씩 저장해 주세요.' : '저장 창을 열지 못했어요. 대신 파일로 받는 단추를 눌러 주세요.', null, null, 7000); if (fs.length > 1 && e.name !== 'AbortError' && !droid()) { const d = $('#made details'); if (d) d.open = true; } } }

  /* ══ 보관 파일 ══ */
  async function pack(docs, name) {
    if (stuck()) return;
    const c = new AbortController(), h = sheet({ title: '보관 파일 만들기', cls: 'ask', body: '<p id="pk" role="status">사진을 모으는 중이에요…</p><progress id="pkp" max="1" value="0" aria-label="보관 파일 만들기"></progress>', closed: () => c.abort() });
    try { const r = await S.pack(docs, (n, all) => { const p = $('#pkp'); if (p) p.value = n / all; }, c.signal), f = { name: X.clean('보관_' + name) + '.zip', blob: r.blob }, sh = canShare([f]); if (c.signal.aborted) return; h.set(`<p>${docs.length > 1 ? `상품 ${docs.length}개를` : '이 상품을'} 파일 하나로 묶었어요. (${mb(f.blob.size)})</p>${r.lost ? `<p class="w">사진 ${r.lost}장은 읽지 못해 빠졌어요.</p>` : ''}<p class="hint">다른 기기에서 이 도구를 열고 「보관 파일 불러오기」로 고르면 그대로 이어서 고칠 수 있어요.</p><div class="ask-b"><button type="button" class="btn main" data-do="g">${ic('save')}파일 받기</button>${sh ? `<button type="button" class="btn" data-do="s">${ic('out')}보내기</button>` : ''}</div>`); h.on.g = () => { give(f.name, f.blob); h.close(); toast('「다운로드」 폴더를 봐 주세요.'); }; h.on.s = () => share([f]); $('[data-do=g]', h.el).focus(); }
    catch (e) { if (e.name === 'AbortError') return; h.set('<p>만들지 못했어요. 다른 창을 닫고 다시 해 보세요.</p>'); }
  }
  async function bringIn(file) {
    let p; try { p = await S.peek(file); } catch (e) { return ask('열 수 없는 파일이에요', '<p>이 도구에서 「보관 파일로 만들기」로 받은 파일(이름이 「보관_」으로 시작하는 zip)을 골라 주세요.</p>', [['ok', '알겠어요', 'main']]); }
    const h = sheet({ title: '불러오는 중이에요', cls: 'ask', body: '<p id="bk" role="status"></p><progress id="bkp" max="1" value="0" aria-label="불러오기"></progress>' }); let n = 0, skip = 0, lost = 0, last = '';
    try {
      for (const [i, d] of p.docs.entries()) {
        $('#bk', h.el).textContent = `${i + 1} / ${p.docs.length} ${nameOf(d) || '이름 없는 상품'}`; const old = await S.doc(d.id); let how = 'new'; if (old && !old.deleted) { if (S.same(old, d)) { skip++; continue; } const v = await ask('같은 상품이 이미 있어요', `<p><b>${esc(nameOf(d)) || '이름 없는 상품'}</b></p><p>지금 있는 것: ${when(old.updated)}에 고침<br>불러온 것: ${when(d.updated)}에 고침</p>`, [['new', '둘 다 두기', 'main'], ['over', '불러온 것으로 바꾸기'], ['no', '이건 건너뛰기']]); if (!v || v === 'no') { skip++; continue; } how = v; }
        const r = await S.bring(d, p.zip, how, (a, b) => { const q = $('#bkp', h.el); if (q) q.value = (i + a / b) / p.docs.length; }); n++; lost += r.lost; last = r.id; await Promise.race([cover(await S.doc(r.id)), zz(5000)]);
      }
      h.close(); await home(); toast(n ? `상품 ${n}개를 불러왔어요${lost ? `. 사진 ${lost}장은 못 읽었어요` : ''}` : '이미 있는 상품이라 불러올 것이 없었어요', null, null, 5000); if (n === 1) focusKey('open-' + last);
    } catch (e) { h.close(); await home(); if (S.full(e)) { A.full = 'full'; bars(); room(`상품 ${n}개까지 불러왔어요.`); } else ask('불러오다 멈췄어요', `<p>상품 ${n}개까지 들어갔어요. 파일이 끝까지 받아졌는지 확인하고 다시 해 보세요.</p>`, [['ok', '알겠어요', 'main']]); }
  }
  async function room(first) { // 저장 공간 자리 만들기
    const u = await S.usage(), dead = (await S.docs().catch(() => [])).filter(d => d.deleted).length;
    const h = sheet({ title: '저장 공간이 모자라요', cls: 'ask', body: `${first ? `<p><b>${esc(first)}</b></p>` : ''}<p>이 도구가 쓰는 공간이 ${u ? mb(u.used) + '예요.' : '많아요.'} 아래에서 하나를 해 보세요.</p><ol class="todo"><li>${dead ? `지운 상품 ${dead}개를 완전히 비우기` : '안 쓰는 사진 치우기'}<button type="button" class="btn small" data-do="clean">비우기</button></li>${A.doc ? '<li>이 상품을 보관 파일로 받아 두기<button type="button" class="btn small" data-do="keep">받기</button></li>' : ''}<li>다 쓴 상품을 보관 파일로 받아 둔 뒤 목록에서 지우기</li><li>기기에서 안 쓰는 앱이나 동영상 지우기</li></ol><button type="button" class="btn main wide" data-do="retry">다시 저장하기</button>`, on: { clean: async b => { b.disabled = true; for (const d of await S.docs()) if (d.deleted) await S.purge(d.id).catch(() => { }); const hold = A.doc ? [A.doc, ...[...A.past, ...A.next].map(x => JSON.parse(x))].flatMap(d => [...S.used(d)].map(id => S.fileOf(d, id))) : [], n = await S.sweep(true, hold).catch(() => 0); b.textContent = '비웠어요'; say(`사진 ${n}장을 비웠어요`); }, keep: () => { pack([A.doc], nameOf(A.doc) || '상품'); }, retry: async () => { h.close(); if (A.doc) { await saveNow(); if (A.state === 'saved') toast('저장했어요'); } else { A.full = false; bars(); home(); } } } });
  }

  /* ══ 누르면 하는 일 ══ */
  const list = (d, p) => at(d, p.split('.'));
  // 폰 숫자판에는 ~ 가 없음 → 숫자를 적으면 그 칸 안 오른쪽에 「~」가 뜸 (위에 띄우면 윗칸을 가리고, 두 번 누르면 윗칸이 바뀜) · 넓은 화면은 칸이 좁아서 칸 위
  let lastCell = ''; const numCell = t => t && t.dataset && /^size\.rows\.\d+\.1\./.test(t.dataset.f || '') ? t : null;
  let tilT = 0; const tildeSoon = () => { clearTimeout(tilT); tilT = setTimeout(() => tildeAt(numCell(document.activeElement)), 400); };
  function tildeAt(f) {
    const b = $('.tilb', main); if (!b) return; b.hidden = !(f && /\d\s*$/.test(f.value) && !f.value.includes('~')); if (b.hidden) return;
    const w = b.parentNode.getBoundingClientRect(), r = f.getBoundingClientRect(), x = Math.min(r.right, w.right) - 37; if (x < Math.max(r.left, w.left + 74)) { b.hidden = true; return; }   // 표를 옆으로 밀어서 칸이 안 보임
    b.style.left = (wide() ? Math.max(0, Math.min(w.width - 60, r.left - w.left + r.width / 2 - 30)) : x - w.left) + 'px'; b.style.top = r.top - w.top + (wide() ? -51 : (r.height - 38) / 2) + 'px';
  }
  main.addEventListener('focusin', e => { const f = numCell(e.target); if (f) { lastCell = f.dataset.f; tildeAt(null); tildeSoon(); } });   // 적어 둔 칸을 두 번 눌러 고를 때 「~」가 눌리지 않게 조금 뒤에
  main.addEventListener('input', e => { const f = numCell(e.target); if (f) tildeAt(f); });
  main.addEventListener('focusout', e => { if (numCell(e.target)) setTimeout(() => { if (!numCell(document.activeElement)) tildeAt(null); }, 250); }); main.addEventListener('scroll', e => { if (!e.target.classList || !e.target.classList.contains('tbl')) return; if (ios) e.target.style.setProperty('--sx', Math.max(0, e.target.scrollLeft - 5) + 'px'); tildeAt(numCell(document.activeElement)); }, true);   // 5 = 표의 칸 사이
  main.addEventListener('mousedown', e => { if (e.target.closest('[data-do=tilde]')) e.preventDefault(); });   // 적던 칸에서 안 빠져나가서 자판이 그대로 있음
  const DO = {
    close: (b, h) => h && h.close(), undo, redo, step: b => { hushKeyboard(); go(b.dataset.n); if (!wide() && A.tab === 'view') setTab('write'); }, tab: b => setTab(b.dataset.v), toHome: () => leave(),
    new: async () => {
      if (inApp() === 'kakao' && !A.inside) { const v = await ask('카카오톡 안에서 열렸어요', `<p>여기서 만든 상품은 ${droid() ? '크롬' : '사파리'}에서 안 보여요.${droid() ? ' 그림도 저장할 수 없어요.' : ''} 밖에서 열고 만들어 주세요.</p>`, [['go', '밖에서 열기', 'main'], ['in', '그냥 둘러보기']]); if (v === 'go') $('#bar .ban a').click(); if (v !== 'in') return; A.inside = true; }
      if (Object.keys(A.shop.by).length) { A.shop.by = {}; S.setShop(A.shop).catch(() => { }); } const d = blank(); const last = A.docs.find(x => !x.deleted); if (last) { d.theme = last.theme; d.type = clone(last.type); } Object.keys(PART).forEach(p => dress(d, p)); if (await keep(d)) show(d.id); },
    open: b => show(b.dataset.id),
    more: b => { const d = A.docs.find(x => x.id === b.dataset.id); if (!d) return; const h = sheet({ title: nameOf(d) || '이름 없는 상품', cls: 'ask', body: `<div class="col"><button type="button" class="btn" data-do="dup" data-v="all">${ic('copy')}복사해서 새로 만들기</button><button type="button" class="btn" data-do="dup" data-v="text">${ic('text')}글만 복사하고 사진은 새로</button><button type="button" class="btn" data-do="pk">${ic('out')}보관 파일로 만들기</button><button type="button" class="btn danger" data-do="rm">${ic('trash')}지우기</button></div>`, on: { dup: async x => { h.close(); copyDoc(await latest(d), x.dataset.v); }, pk: async () => { h.close(); pack([await latest(d)], nameOf(d) || '상품'); }, rm: async () => { h.close(); const n = await latest(d); n.deleted = Date.now(); await keep(n); await home(); toast('상품을 지웠어요', '되돌리기', async () => { const n = await latest(d); delete n.deleted; await keep(n); await home(); focusKey('open-' + d.id); }); } } }); },
    revive: async b => { const d = await S.doc(b.dataset.id); if (d) { delete d.deleted; await keep(d); await home(); toast('되살렸어요'); focusKey('open-' + d.id); } },
    empty: async () => { const dead = A.docs.filter(d => d.deleted); if (await ask('완전히 지울까요?', `<p>지운 상품 ${dead.length}개와 그 사진이 이 기기에서 없어져요. 다시 되살릴 수 없어요.</p>`, [['yes', '완전히 지우기', 'bad'], ['no', '그대로 두기']]) !== 'yes') return; for (const d of dead) await S.purge(d.id); await S.sweep(true).catch(() => { }); await home(); toast('완전히 지웠어요'); },
    bringIn: () => pick(false, fs => bringIn(fs[0]), '.zip,application/zip'), packAll: () => pack(A.docs.filter(d => !d.deleted), '상품_' + (n => [n.getFullYear(), n.getMonth() + 1, n.getDate()].map(v => String(v).padStart(2, '0')).join('-'))(new Date())), packOne: async () => { await saveNow(); pack([A.doc], nameOf(A.doc) || '상품'); }, room: () => A.full === 'full' ? room() : saveNow().then(() => A.state === 'saved' && toast('저장했어요')),
    copyLink: async () => { try { await navigator.clipboard.writeText(location.href); toast('주소를 복사했어요. 사파리나 크롬 주소 칸에 붙여 넣어 주세요.', null, null, 6000); } catch (e) { ask('주소', `<p class="sel">${esc(location.href)}</p>`, [['ok', '닫기', 'main']]); } },
    theme: b => edit(d => { d.theme = b.dataset.v; }, { say: b.dataset.v === 'gray' ? '그레이' : '베이지' }),
    sw: b => { const p = b.dataset.v, neg = p.startsWith('off.'); edit(d => { const a = p.split('.'), k = a.pop(), o = at(d, a); o[k] = !o[k]; }, { say: (b.getAttribute('aria-label') || b.textContent) + (b.getAttribute('aria-checked') === 'true' ? ' 끔' : ' 켬') }); if (!neg && p.endsWith('.on') && list(A.doc, p)) PV.follow(p.split('.')[0]); },
    move: b => { const i = +b.dataset.i, to = i + +b.dataset.by, p = b.dataset.p; edit(d => { const a = list(d, p); if (to < 0 || to >= a.length) return; a.splice(to, 0, a.splice(i, 1)[0]); }, { say: `${to + 1}번째로 옮겼어요` }); const s = b.dataset.by < 0 ? 'u' : 'd', el = $(`[data-k="${CSS.escape(`mv-${p}-${to}-${s}`)}"]`); focusKey(el && el.disabled ? `mv-${p}-${to}-${s === 'u' ? 'd' : 'u'}` : `mv-${p}-${to}-${s}`); },
    cutItem: b => { const p = b.dataset.p, i = +b.dataset.i, rm = d => { list(d, p).splice(i, 1); }; edit(p === 'size.rows' ? keepTitle(rm) : rm, { undo: `${josa(b.dataset.w, '을', '를')} 지웠어요` }); },
    // ② 사진과 설명
    addPhotos: b => { const i = +b.dataset.i; pick(true, fs => { const g = A.doc && A.doc.flow[i]; if (g && g.t === 'photos') addPhotos(fs, id => g.ids.push(id)); }); }, photo: b => { if (Date.now() - noClick < 400) return; photoSheet(+b.dataset.i, +b.dataset.j); }, stopAdd: () => { if (A.adding) A.adding.stop = true; },
    addFlow: b => { const n = A.doc.flow.length, v = b.dataset.v, mk = { color: () => ({ t: 'color', name: '', hex: '' }), photos: () => ({ t: 'photos', ids: [] }), text: () => ({ t: 'text', paras: [] }) }; edit(d => d.flow.push(...(v === 'set' ? ['color', 'photos', 'text'] : [v]).map(k => mk[k]())), { focus: 'flow-' + n, say: '아래에 넣었어요' }); $(`[data-k="flow-${n}"]`)?.scrollIntoView({ block: 'center' }); },
    allSize: b => { const i = +b.dataset.i, h = sheet({ title: '사진 크기 모두 바꾸기', cls: 'ask', body: `<p class="hint">이 묶음의 사진 ${A.doc.flow[i].ids.length}장이 모두 바뀌어요.</p><div class="four">${SIZES.map(([w, t]) => `<button type="button" class="btn" data-do="w" data-v="${w}" aria-label="모두 ${t}">${mini(w)}<span>${t}</span></button>`).join('')}</div>`, on: { w: x => { h.close(); edit(d => d.flow[i].ids.forEach(id => { d.photos[id].width = +x.dataset.v; }), { undo: `사진을 모두 「${x.textContent}」 크기로 바꿨어요` }); } } }); },
    hex: b => colorSheet(b.dataset.p),
    // 꾸미기
    kind2: b => { kind = b.dataset.v; render(); PV.follow(TYPE[kind][1]); }, type: b => { const k = b.dataset.p, v = b.dataset.v; setType(k, k === 'wt' && v ? +v : v, { say: b.textContent }); }, typeBy: b => { const k = b.dataset.p, [t, lo, hi, s, z, show] = SLIDE[k], now = eff(kind, k), v = Math.round(Math.max(lo, Math.min(hi, (now === undefined ? z : now) + s * b.dataset.by)) * 1000) / 1000; setType(k, kind === 'all' && v === z ? undefined : v, { key: 'ty-' + kind + k, say: t + ' ' + show(v) }); },
    typeOff: b => { const g = b.dataset.v; edit(d => { for (const k of g ? [g] : Object.keys(d.type)) d.type[k] = {}; }, { undo: '글자를 처음대로 돌렸어요' }); },
    slot: b => {
      const p = b.dataset.p, key = 'slot-' + p, cur = list(A.doc, p).photo, w = p.startsWith('detail') ? 760 : 640, use = { files: fs => { const o = list(A.doc, p); addPhotos(fs.slice(0, 1), id => { o.photo = id; }, w); }, id: id => { edit(d => { useAlias(d); d.photos[id].width = w; list(d, p).photo = id; }, { focus: key, say: '사진을 넣었어요' }); } }; if (!cur) return fromMine('사진 넣기', use, true);
      const px = A.doc.photos[cur], h = sheet({ title: '사진', cls: 'ask', body: `<div class="pv1">${img(cur)}</div>${p.startsWith('detail') ? `<p class="lb">크기</p>${seg('사진 크기', px.width > 700 ? 760 : 640, [[760, '넓게'], [640, '보통']], 'dw')}` : ''}<div class="col"><button type="button" class="btn" data-do="crop">${ic('crop')}${px.crop ? '다시 자르기' : '자르기'}</button>${p.startsWith('detail') ? `<button type="button" class="btn" data-do="twin">${ic('copy')}복제해서 다른 곳 확대하기</button>` : ''}<button type="button" class="btn" data-do="ch">${ic('photo')}다른 사진으로 바꾸기</button><button type="button" class="btn danger" data-do="rm">${ic('trash')}빼기</button></div>`, on: { crop: () => { h.close(); cropSheet(cur, () => focusKey(key)); }, twin: () => { h.close(); const n = +p.split('.')[1]; let nid; edit(d => { nid = S.uid(); d.photos[nid] = { ...clone(d.photos[cur]), file: S.fileOf(d, cur) }; d.detail.splice(n + 1, 0, { ...oneDetail(nid), pos: d.detail[n].pos, side: d.detail[n].side }); }, { undo: '아래에 디테일을 하나 더 넣었어요' }); cropSheet(nid, () => focusKey('slot-detail.' + (n + 1))); }, dw: x => { edit(d => { d.photos[cur].width = +x.dataset.v; }); $$('[data-do=dw]', h.el).forEach(y => y.setAttribute('aria-pressed', String(y === x))); }, ch: () => { h.close(); fromMine('사진 바꾸기', use, true); }, rm: () => { h.close(); edit(d => { list(d, p).photo = null; }, { undo: '사진을 뺐어요', focus: key }); } } });
    },
    // ③ ④
    addDetail: () => { const n = A.doc.detail.length; edit(d => d.detail.push(oneDetail()), { focus: 'slot-detail.' + n }); }, manyDetail: () => pick(true, fs => { const d = A.doc, free = d.detail.filter(x => !x.photo); addPhotos(fs, id => { const o = free.shift(); if (o) o.photo = id; else d.detail.push(oneDetail(id)); }, 760); }), pos: b => edit(d => { const x = d.detail[+b.dataset.i], v = b.dataset.v; if (v === 'top' || v === 'bottom') { x.pos = v; x.side = ''; } else x.side = v; }),
    cmode: b => edit(d => { d.colors.mode = b.dataset.v; }), addColor: () => { const n = A.doc.colors.items.length; edit(d => d.colors.items.push({ name: '', hex: '', photo: null }), { focus: `slot-colors.items.${n}` }); }, takeColors: () => { fillColors(true); render(); toast('컬러를 가져왔어요', '되돌리기', undo); },
    // ⑤
    fab: b => edit(d => { const r = d.fabric[+b.dataset.i]; r[1] = r[1] === b.dataset.v ? '' : b.dataset.v; }), addFab: () => { const n = A.doc.fabric.length; edit(d => d.fabric.push(['', '']), { focus: `f-fabric-${n}-0` }); },
    kind: b => edit(keepTitle(d => { const Z = d.size, was = Z.head, to = KINDS[b.dataset.v], extra = was.filter((h, i) => !to.includes(h) && Z.rows.some(r => txt(r[1][i]))), head = [...to, ...extra]; Z.rows = Z.rows.length ? Z.rows.map(r => [r[0], head.map(h => { const i = was.indexOf(h); return i < 0 ? '' : r[1][i] || ''; })]) : [['', head.map(() => '')]]; Z.head = head; Z.kind = b.dataset.v; }), { say: b.dataset.v }),
    sizes: b => { const names = SETS[+b.dataset.v][1], cutting = A.doc.size.rows.slice(names.length).some(r => any(r[1])); edit(keepTitle(d => { const Z = d.size; Z.rows = names.map((n, i) => [n, Z.rows[i] ? Z.rows[i][1] : Z.head.map(() => '')]); }), cutting ? { undo: '사이즈를 줄여서 뒤쪽 숫자가 빠졌어요' } : { say: b.textContent }); },
    addCol: () => { const n = A.doc.size.head.length; if (n < 20) edit(d => { d.size.head.push(''); ensure(); }, { focus: `f-size-head-${n}` }); }, cutCol: b => { const i = +b.dataset.i; edit(d => { d.size.head.splice(i, 1); d.size.rows.forEach(r => r[1].splice(i, 1)); }, { undo: '칸을 지웠어요' }); }, addRow: () => { const n = A.doc.size.rows.length; if (n < 30) edit(keepTitle(d => d.size.rows.push(['', d.size.head.map(() => '')])), { focus: `f-size-rows-${n}-0` }); },
    tilde: () => { const f = lastCell && $(`[data-f="${CSS.escape(lastCell)}"]`); if (!f) return toast('숫자를 적던 칸을 먼저 눌러 주세요'); f.focus({ preventScroll: true }); const n = f.value.length; f.setSelectionRange(n, n); if (!/~$/.test(f.value)) { f.value += '~'; f.dispatchEvent(new Event('input', { bubbles: true })); $('.tilb', main).hidden = false; tildeSoon(); } },
    paste: () => { const h = sheet({ title: '엑셀 표 붙여넣기', cls: 'tall', body: '<p>엑셀이나 구글 시트에서 표를 끌어 고르고 복사한 다음, 아래 칸에 붙여넣어 주세요. 칸 이름(어깨, 총장 …)과 사이즈(S, M …)가 같이 있어도 돼요.</p><div class="f"><label for="ptx" class="sr">붙여넣을 표</label><textarea id="ptx" rows="6" placeholder="여기에 붙여넣기"></textarea></div><div id="pshow"></div><div class="sh-f"><button type="button" class="btn main wide" data-do="ok" disabled>이대로 넣기</button></div>', on: { ok: () => { h.close(); pasteAll(t); } } }); let t = null; const x = $('#ptx', h.el); x.focus(); x.oninput = () => { t = x.value.trim() ? readTable(grid(x.value)) : null; $('[data-do=ok]', h.el).disabled = !t; const hd = t && (t.head || (A.doc.size.head.length === t.n ? A.doc.size.head : null)); $('#pshow', h.el).innerHTML = t ? `<div class="tbl show"><table><thead><tr><th></th>${Array.from({ length: t.n }, (_, i) => `<th>${esc(hd ? hd[i] : '') || '?'}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr><th>${esc(r[0])}</th>${r[1].map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${hd ? '' : '<p class="hint">칸 이름은 넣은 뒤에 적으면 돼요.</p>'}` : ''; }; },
    yarn: b => { const v = txt(A.doc.size.fabric); edit(d => { d.size.fabric = (v ? v.replace(/\s*\|?\s*$/, '') + ' | ' : '') + b.dataset.v + ' '; }, { focus: 'f-size-fabric' }); const el = $('[data-k=f-size-fabric]'); if (el) { const n = el.value.length; el.setSelectionRange(n, n); } }, after: b => edit(d => { d.size.fabricAfter = b.dataset.v === '1'; }),
    // ⑥
    addModel: () => { const n = A.doc.model.rows.length; edit(d => d.model.rows.push(['', '']), { focus: `f-model-rows-${n}-0` }); }, addNotice: () => { const n = A.doc.notice.items.length; edit(d => d.notice.items.push({ title: '', lines: [] }), { focus: `f-notice-items-${n}-title` }); },
    bold: b => { const p = `notice.items.${b.dataset.i}.lines`, t = $(`[data-f="${p}"]`), a = t.selectionStart, z = t.selectionEnd, s = t.value.slice(a, z); if (!s.trim() || s.includes('\n')) return toast(s.includes('\n') ? '굵게는 한 줄씩만 할 수 있어요' : '굵게 할 글자를 먼저 골라 주세요. 글자를 길게 누르거나 끌면 골라져요.'); const on = /^\*\*.*\*\*$/.test(s) ? s.slice(2, -2) : '**' + s + '**', v = t.value.slice(0, a) + on + t.value.slice(z); edit(d => { list(d, `notice.items.${b.dataset.i}`).lines = v.split('\n'); }, { focus: fid(p) }); const n = $(`[data-f="${p}"]`); n.setSelectionRange(a, a + on.length); },
    setShop: b => { const p = b.dataset.v, was = clone(A.shop); A.shop[p] = partOf(p); S.setShop(A.shop).catch(() => { }); learn(); toast(`다음 상품부터 이 ${josa(PART[p], '으로', '로')} 채워져요`, '되돌리기', () => { A.shop = was; S.setShop(was).catch(() => { }); learn(); }); }, getShop: b => { const p = b.dataset.v; edit(d => dress(d, p), { undo: `늘 쓰는 ${josa(PART[p], '으로', '로')} 되돌렸어요` }); },
    // ⑦
    opt: b => { const n = b.dataset.n; A.opt[n] = n === 'width' ? +b.dataset.v : b.dataset.v; stale(); try { localStorage.setItem('detail.opt', JSON.stringify(A.opt)); } catch (e) { } if (n === 'way') render(); else $$(`[data-do=opt][data-n=${n}]`).forEach(x => x.setAttribute('aria-pressed', String(x === b))); showPlan(); },
    best: b => { const id = b.dataset.id, on = bestIds(A.doc), had = on.includes(id); if (!had && on.length >= 4) return toast('대표 사진은 4장까지 고를 수 있어요. 고른 사진을 다시 누르면 빠져요.'); edit(d => { d.best = had ? on.filter(x => x !== id) : [...on, id]; }, { say: had ? '대표에서 뺐어요' : `대표 ${on.length + 1}번` }); showPlan(); }, tone: b => { A.tone = b.dataset.v; stale(); render(); showPlan(); },
    fix: b => { go(b.dataset.n, b.dataset.key); if (!wide()) setTab('write'); }, make, stopMake: () => A.busy && A.busy.abort(), getZip: () => { give(A.made.zip.name, A.made.zip.blob); toast('「다운로드」 폴더를 봐 주세요.'); }, getOne: b => { const f = A.made.files[+b.dataset.i]; give(f.name, f.blob); toast('「다운로드」 폴더를 봐 주세요.'); }, saveEach: async b => { const a = A.made.files, at = clock(); b.disabled = true; toast(a.length > 1 ? `${a.length}장을 보내는 중이에요. 물어보는 창이 뜨면 「허용」을 눌러 주세요.` : '보내는 중이에요', null, null, 9000); for (const f of a) { give(f.name, f.blob, at); await zz(400); } b.disabled = false; if (a.length === 1) toast('갤러리의 「다운로드」 앨범을 봐 주세요.', null, null, 6000); }, share: () => share(A.made.files), shareOne: b => share([A.made.files[+b.dataset.i]]),
    look: b => { const f = A.made.files[+b.dataset.i], u = URL.createObjectURL(f.blob); sheet({ title: f.name, cls: 'tall look', body: `<img src="${u}" alt="${esc(f.name)}">`, closed: () => URL.revokeObjectURL(u) }); }, fonts: () => { $('#pvnote').textContent = PV.noted = '다시 받는 중이에요…'; const v = PV.noFont; PV.noFont = null; E.loadFonts(PV.L).then(f => { PV.noFont = v && !f.ok; PV.lay(true); }); }
  };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-do]'); if (!b || b.disabled) return; const h = sheets.find(s => s.el.contains(b)), f = h && h.on[b.dataset.do] || DO[b.dataset.do]; if (f) f(b, h); });
  document.addEventListener('input', e => {
    const t = e.target; if (t.tagName === 'TEXTAREA') grow(t); const p = t.dataset && t.dataset.f; if (!p || !A.doc) return; const v = READ[t.dataset.t](t.value), set = () => put(p, v);
    edit(/^size\.rows\.\d+\.0$/.test(p) ? keepTitle(set) : set, { key: p, keep: true }); if (/^size\.rows\.\d+\.0$/.test(p)) { const x = $('[data-f="size.title"]'); if (x) x.value = A.doc.size.title; } if (/^fabric\.\d+\.1$/.test(p)) { const w = t.closest('.chips'); $$('.chip', w).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.v === v))); t.closest('.f').classList.toggle('has', !!v && !$('.chip[aria-pressed=true]', w)); }
    if (/\.name$/.test(p)) { const h = $(`[data-k="hex-${CSS.escape(p.replace(/\.name$/, ''))}"]`); if (h) h.setAttribute('aria-label', (v || '컬러') + ' 색 고르기'); }
  });
  document.addEventListener('keydown', e => {
    if (dr && dr.on && e.key === 'Escape') { e.preventDefault(); return drop(false); } if (!A.doc || sheets.length) return; const typing = /INPUT|TEXTAREA/.test(e.target.tagName);
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    if (e.key === 'Enter' && typing && e.target.closest('.tbl') && !e.isComposing) { const all = $$('.tbl input'), n = all[all.indexOf(e.target) + 1]; e.preventDefault(); if (n) { n.focus(); n.select(); } else e.target.blur(); }   // 다음 칸으로
    if (e.altKey && /^Arrow(Left|Right)$/.test(e.key) && e.target.matches && e.target.matches('.ph[data-j]')) { e.preventDefault(); const i = +e.target.dataset.i, j = +e.target.dataset.j, a = A.doc.flow[i].ids, to = j + (e.key === 'ArrowLeft' ? -1 : 1); if (to >= 0 && to < a.length) edit(() => { a.splice(to, 0, a.splice(j, 1)[0]); }, { focus: `ph-${i}-${to}`, say: `${to + 1}번째로 옮겼어요` }); }
  });

  new ResizeObserver(() => { document.documentElement.style.setProperty('--th', $('#stick').offsetHeight + 'px'); PV.soon(); }).observe($('#stick'));   // 알림 줄이 생기면 미리보기도 그만큼 내려감

  /* ══ 열고 닫기 ══ */
  async function keep(d) { try { const r = await S.save(d); if (r.clash) { const c = await S.doc(d.id); if (c) d.rev = c.rev; await S.save(d); } return true; } catch (e) { A.full = S.full(e) ? 'full' : 'fail'; bars(); if (A.full === 'full') room(); else toast('저장하지 못했어요. 창을 새로 고친 뒤 다시 해 주세요.'); return false; } }
  const latest = async d => await S.doc(d.id).catch(() => null) || d;   // 목록을 띄워 둔 사이 다른 창에서 고쳤을 수 있음
  async function copyDoc(d, how) {
    const c = clone(d); c.id = S.uid(); c.rev = 0; c.updated = Date.now(); if (how === 'text') { const g = c.gift.photo; c.flow.forEach(f => { if (f.t === 'photos') f.ids = []; }); c.detail.forEach(x => { x.photo = null; }); c.colors.items.forEach(x => { x.photo = null; }); c.photos = g && c.photos[g] ? { [g]: c.photos[g] } : {}; c.best = []; }
    if (!await keep(c)) return; if (how === 'all') { const t = await S.thumb(d.id).catch(() => null); if (t) await S.setThumb(c.id, t).catch(() => { }); } show(c.id); toast('복사했어요. 이제 고치는 것은 새 상품이에요.');
  }
  const show = id => { history.pushState({ from: 'home' }, '', '#/' + id); route(); };
  function leave() { if (history.state && history.state.from === 'home') history.back(); else { history.replaceState(null, '', location.pathname + location.search); route(); } }
  const shut = () => { if (PV.pool) PV.pool.clear(); A.doc = null; A.made = null; A.tone = ''; dropUrls(); };
  let routing = 0;
  async function route() {
    if (/^#shop=/.test(location.hash)) return shopLink(); const m = /^#\/([A-Za-z0-9_-]{1,64})$/.exec(location.hash), id = m && m[1], run = ++routing; if (A.doc && A.doc.id === id) return; sheets.slice().forEach(h => h.close()); hush();
    if (A.doc) { const d = A.doc; if (A.adding) { A.adding.stop = true; A.adding = null; $('#toast').innerHTML = ''; } if (A.busy) A.busy.abort(); await saveNow(); if (A.state === 'bad') { history.pushState({ from: 'home' }, '', '#/' + d.id); return; } clearTimeout(thumbT); await cover(d); shut(); }
    if (id) { const d = await S.doc(id).catch(() => null); if (run !== routing) return; if (d && !d.deleted) { A.doc = d; A.past = []; A.next = []; A.cur = null; A.state = 'saved'; A.tab = 'write'; A.step = 1; try { const a = JSON.parse(sessionStorage.getItem('detail.at')); if (a && a[0] === id && ORDER.includes(+a[1])) A.step = +a[1]; } catch (e) { } editor(); scrollTo(0, 0); $('#steps .on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); return; } history.replaceState(null, '', location.pathname + location.search); toast('그 상품을 찾지 못했어요'); }
    if (run === routing) { await home(); scrollTo(0, 0); }
  }
  async function shopLink() {
    const hash = location.hash; if (inApp() === 'kakao') { bars(); if (!A.doc) await home(); return; }   // 카톡 안에서 저장하면 사파리에서 안 보이니 밖에서 열게 함 (주소는 그대로 둠)
    history.replaceState(null, '', A.doc ? '#/' + A.doc.id : location.pathname + location.search); let s; if (!A.doc) await home();
    try { s = await S.readShopLink(hash); } catch (e) { return ask('링크를 읽지 못했어요', e.name === 'OldBrowser' ? '<p>휴대폰이나 브라우저가 오래돼서 이 링크를 못 열어요. 업데이트한 뒤 다시 눌러 주세요.</p>' : '<p>주소가 중간에 잘린 것 같아요. 받은 링크를 처음부터 끝까지 그대로 다시 열어 주세요.</p>', [['ok', '알겠어요', 'main']]); }
    const ro = (t, b) => `<dt>${t}</dt><dd>${b}</dd>`, li = a => a.filter(txt).map(x => esc(x.replace(/\*\*/g, ''))).join('<br>');
    const v = await ask('이 내용을 늘 쓰는 내용으로 넣을까요?', `<p>한 번 넣어 두면 새 상품을 만들 때마다 저절로 채워져요.</p><dl class="ro">${s.gift ? ro('리뷰 선물', li(s.gift.lines)) : ''}${s.model ? ro('모델 정보', li(s.model.rows.map(r => r.join(' ')))) : ''}${s.notice ? s.notice.items.map(n => ro(esc(n.title), li(n.lines))).join('') : ''}</dl>${A.shop.gift || A.shop.model || A.shop.notice ? '<p class="w">지금 저장된 내용은 이것으로 바뀌어요. 이미 만든 상품은 그대로예요.</p>' : ''}`, [['yes', '넣기', 'main'], ['no', '안 넣기']]); if (v !== 'yes') return;
    const was = clone(A.shop); if (s.gift && was.gift) s.gift.photo = was.gift.photo; A.shop = { ...was, ...s, by: {} }; try { await S.setShop(A.shop); S.persist(); toast('넣었어요. 새 상품을 만들면 채워져 있어요.', '되돌리기', () => { A.shop = was; S.setShop(was); toast('되돌렸어요'); }); } catch (e) { A.shop = was; ask('저장하지 못했어요', '<p>저장 공간을 확인한 뒤 링크를 다시 열어 주세요.</p>', [['ok', '알겠어요', 'main']]); }
  }
  addEventListener('popstate', route); addEventListener('hashchange', route);
  // 자판이 뜬 뒤에도 적는 칸이 자판 뒤에 숨어 있으면 보이는 곳으로 (사파리가 글자를 칠 때까지 안 올려 줄 때가 있음)
  // 칸을 누른 뒤 4초 동안, 화면이 0.3초 넘게 가만히 있는데(사파리는 자판이 움직이기 시작할 때와 다 올라온 뒤, 두 번 알려 줌) 칸이 가려져 있으면 올림 · 한 번 누를 때 세 번까지만 · 손으로 넘기거나 적기 시작하면 그만둠
  const VV = window.visualViewport, root = document.documentElement; let seeT = 0, born = 0, left = 0, calm = 0, seen = '', tapF = null, tapY = 0;
  const kbUp = () => !!VV && VV.height < root.clientHeight * .85, land = () => document.body.classList.remove('lift');   // lift = 자판이 올라오는 동안만 표의 왼쪽 이름 칸 고정을 풂(아이폰). 계속 풀어 두면 표가 옆으로 안 밀림
  function seeField() { clearTimeout(seeT); if (!left || Date.now() - born > 4000) land(); else seeT = setTimeout(() => { const now = [VV ? VV.height : 0, VV ? VV.pageTop : 0, scrollY, root.clientHeight].map(Math.round).join(); calm = now === seen ? calm + 1 : 0; seen = now; if (calm > 1) { if (putField()) left--; else if (kbUp()) land(); } seeField(); }, 160); }
  function putField() {
    const f = document.activeElement, H = root.clientHeight, up = kbUp(); if (!f || !main.contains(f) || !/^(INPUT|TEXTAREA)$/.test(f.tagName) || /^(checkbox|radio|color|file)$/.test(f.type) || !up && (ios || wide() || Date.now() - born < 1300)) return false;   // 자판이 뜨기 전에 먼저 올리면 사파리가 올리는 것과 겹쳐 지나쳐 버림
    const r = f.getBoundingClientRect(), v = up ? VV.pageTop + root.getBoundingClientRect().top : 0;   // v = 보이는 자리의 맨 위. 크롬은 칸 자리를 큰 화면 기준으로, 사파리는 지금 보이는 화면 기준으로 알려 줘서 offsetTop 을 쓰면 사파리에서 어긋남
    const a = Math.max(v, $('#stick').getBoundingClientRect().bottom) + 10, b = up ? v + VV.height - (VV.height < 250 ? 10 : 60) : innerWidth < 600 ? H * .5 : H - 60, big = r.height > b - a; if (big && (tapF !== f || b - a < 28)) return false;   // 높이를 안 알려 주는 폰이면 자판이 아래 절반을 가린다고 봄
    const h = big ? 28 : r.height, t = big ? r.top + Math.max(0, Math.min(tapY - 14, r.height - 28)) : r.top; if (t >= a && t + h <= b) return false; scrollBy(0, t + h / 2 - (a + b) / 2); return true;   // 보이는 자리보다 긴 칸은 누른 줄만 맞춤
  }
  if (touchy()) {
    const go4 = e => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.type === 'pointerdown') { tapF = e.target; tapY = e.clientY - tapF.getBoundingClientRect().top; } born = Date.now(); left = 3; calm = 0; seen = ''; if (ios) document.body.classList.add('lift'); seeField(); }; main.addEventListener('focusin', go4); main.addEventListener('pointerdown', go4, true);
    for (const t of ['touchmove', 'wheel', 'input']) addEventListener(t, () => { left = 0; clearTimeout(seeT); land(); }, { passive: true });
  }
  addEventListener('focusin', e => { if (!document.body.classList.contains('is-edit') || wide()) return; document.body.classList.toggle('typing', /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'color'); }); addEventListener('focusout', () => document.body.classList.remove('typing', 'lift'));   // 폰에서 자판이 올라오면 아래 단추 줄을 숨김

  (async () => {
    await S.start(); bars(); let back = []; try { back = await S.recover(); A.shop = await S.shop(); for (const d of await S.docs()) if (d.deleted && Date.now() - d.deleted > 30 * 864e5) await S.purge(d.id); } catch (e) { if (S.full(e)) A.full = 'full'; }
    if (S.why === 'full') A.full = 'full'; await route(); if (back.length) toast('저장하기 전에 닫힌 글을 되살렸어요'); setTimeout(() => S.sweep().catch(() => { }), 4000);
  })();
  window.DetailApp = { A, PV };   // 검사용
})();
