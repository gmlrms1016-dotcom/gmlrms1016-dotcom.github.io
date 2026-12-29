/* 상세페이지 기기 저장 — window.DetailStore (engine.js · export.js 다음, app.js 앞에 넣는 일반 script)
 *
 * 상품 글 · 사진을 이 기기(IndexedDB)에만 둠. 바깥으로 보내는 코드가 없음.
 *   docs   상품 하나 = 글 자료(진행표의 「자료 모양」) + rev(몇 번째 저장인지) + deleted(지운 때)
 *   photos 큰 사진(가로 1720 이하) · small 작은 그림(목록 · 순서 바꾸기용) · thumbs 상품 목록 그림 · meta 가게 기본값
 * 사진은 Blob 이 아니라 ArrayBuffer 로 넣음 — 사파리에서 IndexedDB 의 Blob 이 나중에 안 읽히는 일이 있어서.
 *
 * 더해진 자료 규칙 (엔진은 모름 · app.js 의 view() 가 엔진용으로 바꿈)
 *   doc.off = {detail, colors, fabric, size}  true 면 그 칸을 안 씀 (적은 것은 그대로 남음)
 *   doc.photos[id].file = 사진 알맹이 id       같은 사진을 다른 칸에서 또 쓸 때 (없으면 id 가 곧 알맹이 id)
 *   doc.size.kind = 옷 종류
 *   doc.ko = 한글 이름 (파일 이름에만 씀) · doc.best = 대표로 고른 사진 id (고른 순서 · 4장까지)
 *   doc.detail[] 의 desc = 한글 설명 줄들 · side = 'left'|'right' (글이 사진 옆) · 없으면 pos 대로
 *   doc.photos[id].crop = {cx, cy, w, h, r}   자른 자리. 사진 가로를 1 로 본 값(가운데 · 폭 · 높이) + 돌린 각도. 원본은 안 건드리고 그릴 때만 씀 → 비율이 바뀔 수가 없음
 *   doc.photos[id].big = 자를 때 쓰려고 따로 크게 둔 사진의 가로 (meta 의 big:<알맹이 id> · 옛 판이 안 지우는 자리)
 *
 * 자료에 새 칸을 더할 때: S.norm 에 넣고 SHAPE 를 하나 올림. 옛 판이 열린 창은 모르는 칸을 지우고 저장하므로,
 *   저장할 때마다 meta 의 plus:<상품 id> 에 한 벌 더 두고(n = SHAPE), 읽을 때 n 이 낮거나 없으면(옛 판이 적은 것) 빠진 칸만 거기서 되살림.
 *   그래서 새 칸은 늘 「없어도 되는 칸」 이어야 하고, 옛 칸의 뜻을 바꾸면 안 됨.
 *
 * 쓴 것이 안 날아가게: 글자를 칠 때마다 S.draft(doc) 가 localStorage 에 바로 적고(동기), 조금 뒤 S.save(doc) 가 IndexedDB 에 넣으면 지움.
 *   화면이 갑자기 꺼지면 다음에 열 때 S.recover() 가 그 글을 되살림.
 * 두 창에서 같은 상품을 고치면 S.save 가 {clash:true} 를 돌려줌 → app.js 가 덮어쓰지 않고 따로 한 벌 만듦.
 */
(function () {
  'use strict';
  const NAME = 'detail-maker', STORES = ['docs', 'photos', 'small', 'thumbs', 'meta'], WIDE = 1720, DRAFT = 'detail.draft.', SHAPE = 7, PLUS = 'plus:', BIG = 'big:', BIGW = 3440;
  const S = { ok: true, why: '' };
  const uid = () => { const a = crypto.getRandomValues(new Uint8Array(10)); return Array.from(a, x => (x % 36).toString(36)).join('') + Date.now().toString(36); };
  const TAB = (() => { try { let t = sessionStorage.getItem('detail.tab'); if (!t) sessionStorage.setItem('detail.tab', t = uid()); return t; } catch (e) { return uid(); } })();
  S.uid = uid;

  /* ══ IndexedDB ══ 못 쓰는 창(옛 사생활 보호 모드)에서는 메모리로 대신하고 S.ok=false */
  let db = null, opening = null; const mem = Object.fromEntries(STORES.map(k => [k, new Map()]));
  function open() {
    if (db) return Promise.resolve(db); if (opening) return opening;
    return opening = new Promise((ok, no) => {
      let r; try { r = indexedDB.open(NAME, 1); } catch (e) { return no(e); }
      r.onupgradeneeded = () => STORES.forEach(k => r.result.objectStoreNames.contains(k) || r.result.createObjectStore(k));
      r.onsuccess = () => { db = r.result; db.onclose = () => { db = null; }; db.onversionchange = () => { db.close(); db = null; }; ok(db); };
      r.onerror = () => no(r.error); r.onblocked = () => no(Error('다른 창이 막고 있음'));
    }).finally(() => { opening = null; });
  }
  const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  // work(칸들) 을 한 묶음으로. 중간에 하나라도 안 되면 모두 없던 일이 됨
  async function tx(names, mode, work, again) {
    if (!S.ok) return work(Object.fromEntries(names.map(k => [k, memStore(mem[k])])));
    try {
      const d = await open(), t = d.transaction(names, mode, mode === 'readwrite' ? { durability: 'strict' } : undefined);
      const end = new Promise((ok, no) => { t.oncomplete = ok; t.onabort = () => no(t.error || Error('저장이 멈춤')); }); end.catch(() => { });
      let v; try { v = await work(Object.fromEntries(names.map(k => [k, wrap(t.objectStore(k))]))); } catch (e) { try { t.abort(); } catch (x) { } throw t.error || e; }
      await end; return v;
    } catch (e) { // 아이폰은 화면을 오래 꺼 두면 연결이 끊김 → 한 번 다시 이어서
      if (!again && /InvalidState|Unknown|TransactionInactive/.test(e && e.name)) { try { db && db.close(); } catch (x) { } db = null; return tx(names, mode, work, true); }
      throw e;
    }
  }
  const wrap = o => ({ get: k => req(o.get(k)), put: (k, v) => req(o.put(v, k)), del: k => req(o.delete(k)), all: () => req(o.getAll()), keys: () => req(o.getAllKeys()) });
  const memStore = m => ({ get: async k => m.get(k), put: async (k, v) => { m.set(k, v); }, del: async k => { m.delete(k); }, all: async () => [...m.values()], keys: async () => [...m.keys()] });
  S.full = e => !!e && (/Quota/i.test(e.name || '') || /quota|full|space/i.test(e.message || ''));   // 저장 공간이 모자란 오류인지
  S.start = async () => {
    try { await open(); await tx(['meta'], 'readwrite', o => o.meta.put('alive', Date.now())); }
    catch (e) { if (S.full(e)) S.why = 'full'; else { S.ok = false; S.why = 'blocked'; } }
    return S.ok;
  };

  /* ══ 자료 다듬기 ══ 불러온 파일 · 링크 · 옛 자료가 무엇이든 여기서 글자와 숫자로만 바꿔 받음 */
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n || 500) : typeof v === 'number' && isFinite(v) ? String(v) : '';
  const arr = (v, n) => Array.isArray(v) ? v.slice(0, n || 100) : [], obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const okId = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) && !/^(__proto__|constructor|prototype)$/.test(v), hex = v => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : '';
  const lines = (v, n) => arr(v, n || 60).map(x => str(x, 1000)), pairs = v => arr(v, 40).map(r => [str(arr(r)[0], 100), str(arr(r)[1], 200)]);
  S.parts = {
    gift: (g, pid) => { g = obj(g); return { on: g.on === true, lines: lines(g.lines), photo: pid ? pid(g.photo) : null }; },
    model: m => { m = obj(m); return { on: m.on === true, rows: pairs(m.rows) }; },
    notice: n => { n = obj(n); return { on: n.on === true, items: arr(n.items, 40).map(i => ({ title: str(obj(i).title, 200), lines: lines(obj(i).lines) })) }; }
  };
  // 자른 자리를 사진 안으로 맞춤 (돌려도 네 귀가 밖으로 안 나감 · 크면 줄이고, 벗어나면 옮김)
  S.fitCrop = (p, c) => {
    c = obj(c); const H = p.h / p.w, n = (v, d) => Number.isFinite(+v) && v !== null && v !== '' ? +v : d; let w = Math.max(.01, Math.min(20, n(c.w, 1))), h = Math.max(.01, Math.min(20 * H, n(c.h, H))), r = n(c.r, 0) % 360; if (r > 180) r -= 360; if (r <= -180) r += 360;
    const a = r * Math.PI / 180, C = Math.abs(Math.cos(a)), N = Math.abs(Math.sin(a)), k0 = Math.min(1 / (w * C + h * N), H / (w * N + h * C)), k = k0 > 1 - 3e-6 ? 1 : k0; w *= k; h *= k; const x = (w * C + h * N) / 2, y = (w * N + h * C) / 2, f = v => Math.round(v * 1e6) / 1e6;
    const o = { cx: f(Math.max(x, Math.min(1 - x, n(c.cx, .5)))), cy: f(Math.max(y, Math.min(H - y, n(c.cy, H / 2)))), w: f(w), h: f(h), r: f(r) }; for (const q in o) if (Math.abs(o[q] - c[q]) < 4e-6) o[q] = f(+c[q]); return o;   // 이미 맞는 값은 다시 맞춰도 그대로
  };
  S.dim = p => p.crop ? { w: Math.max(1, Math.round(p.crop.w * (p.big || p.w))), h: Math.max(1, Math.round(p.crop.h * (p.big || p.w))) } : { w: p.w, h: p.h };   // 자른 뒤의 크기 (픽셀)
  function photoMap(v) {
    const P = {}; for (const [id, p] of Object.entries(obj(v)).slice(0, 1000)) { const w = +obj(p).w, h = +obj(p).h, width = +obj(p).width; if (!okId(id) || !(w > 0 && h > 0 && w < 1e5 && h < 1e5)) continue; P[id] = { w, h, width: width >= 80 && width <= 860 ? width : 860 }; if (okId(p.file) && p.file !== id) P[id].file = p.file; if (+p.big > w && +p.big < 1e5) P[id].big = +p.big; if (p.crop && typeof p.crop === 'object') P[id].crop = S.fitCrop(P[id], p.crop); } return P;
  }
  // 글꼴 · 글자 모양 (engine.js 의 GROUP 과 같은 이름). 안 고친 것은 칸 자체가 없음
  S.TYPES = ['all', 'name', 'tag', 'intro', 'chapter', 'note', 'sec', 'dlabel', 'dnote', 'cname', 'fab', 'size', 'gift', 'comment', 'info', 'model', 'notice'];
  S.normType = v => {
    v = obj(v); const num = (x, a, b) => typeof x === 'number' && Number.isFinite(x) ? Math.round(Math.max(a, Math.min(b, x)) * 1000) / 1000 : undefined;
    return Object.fromEntries(S.TYPES.map(g => { const o = obj(v[g]), r = {}; for (const k of ['ko', 'en']) if (typeof o[k] === 'string' && /^[a-z]{2,20}$/.test(o[k])) r[k] = o[k]; if (hex(o.hex)) r.hex = hex(o.hex); if (/^(left|center|right)$/.test(o.al)) r.al = o.al; for (const [k, a, b] of [['k', .5, 2.2], ['wt', 100, 900], ['ls', -.2, 1], ['lh', .5, 3]]) { const n = num(o[k], a, b); if (n !== undefined) r[k] = n; } return [g, r]; }));
  };
  S.normLook = v => { v = obj(v); const o = { bg: { hex: hex(obj(v.bg).hex) }, soft: { hex: hex(obj(v.soft).hex) } }; for (const [k, a, b] of [['photo', 0, 120], ['sec', .3, 2], ['side', 0, 160]]) if (typeof v[k] === 'number' && Number.isFinite(v[k])) o[k] = Math.max(a, Math.min(b, v[k])); return o; };
  const word = v => typeof v === 'string' && /^[a-z]{2,20}$/.test(v) ? v : '', words = v => Object.fromEntries(Object.entries(obj(v)).filter(([k, x]) => word(k) && word(x)).slice(0, 40));
  S.normStyle = v => ({ all: word(obj(v).all), by: words(obj(v).by) }); S.normLay = words;   // 모르는 이름은 엔진이 안 씀
  S.normVoice = v => v && typeof v === 'object' && !Array.isArray(v) ? { brand: str(v.brand, 60), feel: str(v.feel, 600) } : null;   // AI 말투 (null = 이 상품에 따로 안 정함 → 늘 쓰는 것)
  const cells = v => [...new Set(arr(v, 40).filter(k => typeof k === 'string' && /^[a-z]{2,12}$/.test(k)))];
  S.norm = d => {
    d = obj(d); const P = photoMap(d.photos), has = id => okId(id) && Object.prototype.hasOwnProperty.call(P, id), pid = id => has(id) ? id : null, Z = obj(d.size), C = obj(d.colors), off = obj(d.off);
    const doc = {
      v: 1, id: okId(d.id) ? d.id : uid(), rev: Number.isInteger(d.rev) && d.rev > 0 ? d.rev : 0, updated: +d.updated > 0 ? +d.updated : Date.now(), theme: d.theme === 'gray' ? 'gray' : 'beige',
      name: lines(d.name, 6), ko: str(d.ko, 60), best: [...new Set(arr(d.best, 20).filter(has))].slice(0, 4), tag: str(d.tag, 300), tagCaps: d.tagCaps === true, type: S.normType(d.type), intro: lines(d.intro, 30),
      flow: arr(d.flow, 200).map(f => { f = obj(f); return f.t === 'color' ? { t: 'color', name: str(f.name, 30), hex: hex(f.hex) } : f.t === 'photos' ? { t: 'photos', ids: arr(f.ids, 500).filter(has) } : f.t === 'text' ? { t: 'text', paras: arr(f.paras, 40).map(p => lines(p)) } : null; }).filter(Boolean),
      detail: arr(d.detail, 60).map(x => ({ labels: lines(obj(x).labels, 8), desc: lines(obj(x).desc, 20), side: /^(left|right)$/.test(obj(x).side) ? obj(x).side : '', photo: pid(obj(x).photo), pos: obj(x).pos === 'bottom' ? 'bottom' : 'top' })),
      colors: { mode: C.mode === 'grid' ? 'grid' : 'card', items: arr(C.items, 60).map(c => ({ name: str(obj(c).name, 30), hex: hex(obj(c).hex), photo: pid(obj(c).photo) })) },
      fabric: pairs(d.fabric),
      size: { kind: str(Z.kind, 20), title: str(Z.title, 200), fabric: str(Z.fabric, 300), fabricAfter: Z.fabricAfter === true, head: arr(Z.head, 20).map(x => str(x, 60)), rows: arr(Z.rows, 30).map(r => [str(arr(r)[0], 40), arr(arr(r)[1], 20).map(x => str(x, 40))]) },
      gift: S.parts.gift(d.gift, pid), model: S.parts.model(d.model), notice: S.parts.notice(d.notice), photos: P,
      comment: { on: obj(d.comment).on === true, lines: lines(obj(d.comment).lines) }, view: { on: obj(d.view).on === true, ids: arr(obj(d.view).ids, 200).filter(has) }, info: { on: obj(d.info).on === true, rows: pairs(obj(d.info).rows) },
      order: cells(d.order), voice: S.normVoice(d.voice), look: S.normLook(d.look), style: S.normStyle(d.style), lay: S.normLay(d.lay),
      off: { hero: off.hero === true, intro: off.intro === true, flow: off.flow === true, detail: off.detail === true, colors: off.colors === true, fabric: off.fabric === true, size: off.size === true }
    };
    if (+d.deleted > 0) doc.deleted = +d.deleted; return doc;
  };
  const fileOf = (doc, id) => { const p = doc.photos[id]; return p ? p.file || id : null; }; S.fileOf = fileOf;
  S.used = doc => new Set([...doc.flow.flatMap(f => f.t === 'photos' ? f.ids : []), ...doc.detail.map(d => d.photo), ...doc.colors.items.map(c => c.photo), doc.gift.photo, ...(doc.view ? doc.view.ids : [])].filter(Boolean));   // 어느 칸에든 놓인 사진

  /* ══ 상품 ══ */
  const chan = typeof BroadcastChannel === 'function' ? new BroadcastChannel('detail-maker') : null;
  S.onOther = f => { if (chan) chan.onmessage = e => { const m = obj(e.data); f({ kind: str(m.kind, 20), id: okId(m.id) ? m.id : '', rev: +m.rev || 0 }); }; };
  const tell = m => { try { chan && chan.postMessage(m); } catch (e) { } };
  // 옛 판이 적은 a 에, 새 판이 마지막으로 적은 b 에서 빠진 칸만 되살림 (a 에 있는 값은 안 건드림)
  function graft(a, b) {
    if (Array.isArray(a)) return Array.isArray(b) ? a.map((x, i) => x && typeof x === 'object' ? graft(x, twin(x, b, i, a.length)) : x) : a; if (!a || typeof a !== 'object' || !b || typeof b !== 'object' || Array.isArray(b)) return a;
    const o = { ...a }; for (const k of Object.keys(b)) if (Object.prototype.hasOwnProperty.call(a, k)) o[k] = graft(a[k], b[k]); else if (k !== 'deleted') o[k] = b[k]; return o;
  }
  const twin = (x, b, i, n) => { const eq = y => y && typeof y === 'object' && Object.keys(x).every(k => JSON.stringify(x[k]) === JSON.stringify(y[k])); return eq(b[i]) ? b[i] : b.find(eq) || (b.length === n ? b[i] : null); };   // 같은 내용의 짝 → 없으면 같은 자리
  const old = d => !(+obj(d).n >= SHAPE), heal = async (d, o) => { if (!d || !old(d)) return d; const p = await o.meta.get(PLUS + d.id); return p ? graft(d, p) : d; };
  S.docs = async () => (await tx(['docs', 'meta'], 'readonly', async o => { const out = []; for (const d of await o.docs.all()) out.push(await heal(d, o)); return out; })).map(S.norm).sort((a, b) => b.updated - a.updated);
  S.doc = async id => { const d = await tx(['docs', 'meta'], 'readonly', async o => heal(await o.docs.get(id), o)); return d ? S.norm(d) : null; };
  S.save = async doc => { // doc.rev = 내가 마지막으로 본 번호. 그 사이 다른 창이 저장했으면 {clash:true}
    const snap = JSON.parse(JSON.stringify(doc)), r = await tx(['docs', 'meta'], 'readwrite', async o => {
      const cur = await o.docs.get(doc.id); if (cur && (cur.rev || 0) !== doc.rev) return { clash: true };
      snap.rev = doc.rev + 1; snap.n = SHAPE; await o.docs.put(doc.id, snap); const p = await o.meta.get(PLUS + doc.id); if (!(obj(p).n > SHAPE)) await o.meta.put(PLUS + doc.id, snap);   // 더 새 판이 적어 둔 것은 안 덮음
      return { rev: snap.rev };
    });
    if (r.rev) { doc.rev = r.rev; undraft(doc.id, snap); tell({ kind: 'doc', id: doc.id, rev: r.rev }); } return r;
  };
  S.purge = async id => { await tx(['docs', 'thumbs', 'meta'], 'readwrite', async o => { await o.docs.del(id); await o.meta.del(PLUS + id); await o.meta.del('ai:' + id); await o.thumbs.del(id); }); undraft(id); tell({ kind: 'doc', id }); };

  /* ══ 치는 대로 적어 두기 ══ */
  const same = (a, b) => { const k = d => JSON.stringify({ ...d, rev: 0, updated: 0, n: 0 }); return k(a) === k(b); };
  S.same = same;
  S.draft = doc => { try { localStorage.setItem(DRAFT + doc.id, JSON.stringify({ tab: TAB, at: Date.now(), n: SHAPE, doc })); } catch (e) { } };
  function undraft(id, saved) { try { const raw = localStorage.getItem(DRAFT + id); if (!raw) return; if (saved) { const x = JSON.parse(raw); if (!same(x.doc, saved)) { if (x.tab === TAB) { x.doc.rev = saved.rev; localStorage.setItem(DRAFT + id, JSON.stringify(x)); } return; } } localStorage.removeItem(DRAFT + id); } catch (e) { } }
  S.undraft = id => { try { const x = JSON.parse(localStorage.getItem(DRAFT + id)); if (x && x.tab === TAB) localStorage.removeItem(DRAFT + id); } catch (e) { } };   // 이 창이 적어 둔 것만 지움
  S.recover = async () => { // 저장이 끝나기 전에 꺼진 글 되살리기 → 되살린 상품 id 들
    const back = []; let keys = []; try { keys = Object.keys(localStorage).filter(k => k.startsWith(DRAFT)); } catch (e) { }
    for (const k of keys) {
      try {
        const x = JSON.parse(localStorage.getItem(k)); if (x.tab !== TAB && Date.now() - x.at < 5000) continue;   // 지금 다른 창에서 쓰는 중
        const d = S.norm(await tx(['meta'], 'readonly', o => heal({ ...obj(x.doc), n: x.n }, o))), cur = await S.doc(d.id); if (cur && same(cur, d)) { localStorage.removeItem(k); continue; }
        if (cur && cur.rev !== d.rev) { if (cur.updated >= d.updated) { localStorage.removeItem(k); continue; } d.id = uid(); d.rev = 0; }   // 다른 창이 먼저 저장했으면 덮지 않고 따로
        await S.save(d); localStorage.removeItem(k); back.push(d.id);
      } catch (e) { if (S.full(e)) break; }
    }
    return back;
  };

  /* ══ 사진 ══ */
  const fail = (name, msg) => { const e = new Error(msg); e.name = name; return e; };
  async function openImage(blob) {
    const o = await DetailEngine.open(blob).catch(() => null); if (o && !(o.im.naturalWidth && o.im.naturalHeight)) { o.close(); return null; } return o;
  }
  async function half(file) { // 받다가 끊긴 파일인지 = 끝 표시가 없음 (이런 사진도 열리기는 해서 아래쪽이 빈 채로 들어감)
    const b = new Uint8Array(await file.arrayBuffer()), n = b.length, v = new DataView(b.buffer), tag = i => String.fromCharCode(...b.subarray(i, i + 4));
    if (b[0] === 0xff && b[1] === 0xd8) { for (let i = 2; i + 4 <= n;) { if (b[i] !== 0xff) return false; const m = b[i + 1]; if (m === 0xff) { i++; continue; } if (m === 0xd9) return false; if (m === 0xda) { for (let j = n - 2; j > i; j--) if (b[j] === 0xff && b[j + 1] === 0xd9) return false; return true; } i += 2 + v.getUint16(i + 2); } return true; }
    if (tag(0) === '\x89PNG') { for (let i = 8; i + 8 <= n; i += 12 + v.getUint32(i)) if (tag(i + 4) === 'IEND') return false; return true; }
    return tag(0) === 'RIFF' && tag(8) === 'WEBP' && v.getUint32(4, true) + 8 > n + 1;
  }
  const toJpeg = (cv, q) => new Promise((ok, no) => cv.toBlob(b => { cv.width = cv.height = 0; b ? ok(b) : no(fail('MemoryError', '그림을 만들 메모리가 모자람')); }, 'image/jpeg', q));
  function draw(im, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { alpha: false }); if (!x) throw fail('MemoryError', '그림판을 못 만듦'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); return c; }   // 투명한 곳은 흰색
  // 파일 하나 → 가로 1720 이하로 줄여 저장 → {id, w, h}. 이미 작은 JPG 는 화질이 안 떨어지게 그대로 둠
  S.addPhoto = async (file, wantId) => {
    const head = new Uint8Array(await file.slice(0, 32).arrayBuffer()), tag = String.fromCharCode(...head.slice(4, 12)), jpg = head[0] === 0xff && head[1] === 0xd8, o = await openImage(file);
    if (!o) throw /^ftyp(hei|hev|mif|msf)/.test(tag) || /\.hei[cf]$/i.test(file.name || '') ? fail('HeicError', '아이폰 전용 사진(HEIC)') : fail('NotImage', '열 수 없는 사진');
    try {
      const W = o.im.naturalWidth, H = o.im.naturalHeight, k = Math.min(1, WIDE / W, Math.sqrt(16e6 / (W * H)), 16000 / H), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
      const big = jpg && k === 1 && file.size < 4e6 ? file : await toJpeg(draw(o.im, w, h), .93), t = Math.min(1, 320 / w, 640 / h), small = await toJpeg(draw(o.im, Math.max(1, Math.round(w * t)), Math.max(1, Math.round(h * t))), .82);
      const kb = Math.min(1, BIGW / W, Math.sqrt(16e6 / (W * H)), 16000 / H), id = wantId || uid(), at = Date.now(), a = await big.arrayBuffer(), b = await small.arrayBuffer(); let wide = 0;
      await tx(['photos', 'small'], 'readwrite', async x => { await x.photos.put(id, { at, type: 'image/jpeg', buf: a }); await x.small.put(id, { at, type: 'image/jpeg', buf: b }); });
      if (kb > k * 1.15) try { // 잘라서 확대할 때 쓸 큰 사진. 못 넣어도(자리 부족) 보통 사진은 이미 들어가 있음
        const x = jpg && kb === 1 && file.size < 9e6 ? file : await toJpeg(draw(o.im, Math.round(W * kb), Math.round(H * kb)), .9), buf = await x.arrayBuffer(); await tx(['meta'], 'readwrite', m => m.meta.put(BIG + id, { at, buf })); wide = Math.round(W * kb);
      } catch (e) { }
      return { id, w, h, big: wide, cut: await half(file).catch(() => false) };
    } finally { o.close(); }
  };
  const blobOf = r => r && r.buf ? new Blob([r.buf], { type: 'image/jpeg' }) : null;
  S.photo = async id => blobOf(await tx(['photos'], 'readonly', o => o.photos.get(id)));
  S.big = async id => blobOf(await tx(['meta'], 'readonly', o => o.meta.get(BIG + id)));
  S.cutPhoto = async (file, p, max) => { // 자른 그림을 새 그림판에 (가로 max 이하). 가로세로를 같은 배율로만 그림
    const b = await S.big(file).catch(() => null) || await S.photo(file); if (!b) return null; const o = await openImage(b); if (!o) return null;
    try {
      const c = p.crop, W = o.im.naturalWidth, k = Math.min(1, max / (c.w * W), Math.sqrt(16e6 / (c.w * W * c.h * W)), 16000 / (c.h * W)) * W, cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(c.w * k)); cv.height = Math.max(1, Math.round(c.h * k)); cv.own = true;
      const x = cv.getContext('2d', { alpha: false }); if (!x) throw fail('MemoryError', '그림판을 못 만듦'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = 'high'; const s = Math.max(cv.width / c.w, cv.height / c.h); x.translate(cv.width / 2, cv.height / 2); x.rotate(c.r * Math.PI / 180); x.scale(s, s); x.drawImage(o.im, -c.cx, -c.cy, 1, o.im.naturalHeight / W); return cv;
    } finally { o.close(); }
  };
  S.cutBlob = async (file, p, max, q) => { const c = await S.cutPhoto(file, p, max); return c ? toJpeg(c, q || .93) : null; };
  S.small = async id => blobOf(await tx(['small'], 'readonly', o => o.small.get(id)));
  S.thumb = async id => blobOf(await tx(['thumbs'], 'readonly', o => o.thumbs.get(id)));
  S.setThumb = async (id, blob) => { const buf = await blob.arrayBuffer(); await tx(['thumbs'], 'readwrite', o => o.thumbs.put(id, { at: Date.now(), buf })); };
  // 어느 칸에도 안 놓인 사진 치우기. 방금 넣은 것 · 하루 안에 고친 상품에서 뺀 것(되돌리기로 살아날 수 있음)은 둠. now=true 면 바로 (hold = 그래도 둘 알맹이 id 들)
  S.sweep = async (now, hold) => {
    const keep = new Set(hold || []), shop = await S.shop(); for (const d of await S.docs()) for (const id of now || Date.now() - d.updated > 864e5 ? S.used(d) : Object.keys(d.photos)) keep.add(fileOf(d, id)); if (shop.gift && shop.gift.photo) keep.add(shop.gift.photo.file);
    try { for (const k of Object.keys(localStorage)) if (k.startsWith(DRAFT)) { const d = S.norm(JSON.parse(localStorage.getItem(k)).doc); for (const id of Object.keys(d.photos)) keep.add(fileOf(d, id)); } } catch (e) { }
    let n = 0; const ids = (await tx(['photos'], 'readonly', o => o.photos.keys())).filter(id => !keep.has(id));
    for (const id of ids) await tx(['photos', 'small', 'meta'], 'readwrite', async o => { const s = await o.small.get(id); if (now || !s || Date.now() - s.at > 864e5) { await o.photos.del(id); await o.small.del(id); await o.meta.del(BIG + id); n++; } });
    const left = new Set(await tx(['photos'], 'readonly', o => o.photos.keys())); for (const k of await tx(['meta'], 'readonly', o => o.meta.keys())) if (typeof k === 'string' && k.startsWith(BIG) && !left.has(k.slice(BIG.length))) await tx(['meta'], 'readwrite', o => o.meta.del(k));   // 옛 판이 보통 사진만 치운 것
    return n;
  };
  S.usage = async () => { try { const e = await navigator.storage.estimate(); return { used: e.usage || 0, max: e.quota || 0 }; } catch (e) { return null; } };
  S.persist = async () => { try { return navigator.storage.persisted && (await navigator.storage.persisted()) || navigator.storage.persist && await navigator.storage.persist(); } catch (e) { return false; } };

  /* ══ 가게 기본값 ══ {gift:{on, lines, photo:{file, w, h}}, model, notice, by:{칸 이름:상품 id}(그 칸을 처음 배운 상품 · 다음 상품을 만들면 비움)} */
  S.normShop = v => { v = obj(v); const o = { by: {} }; for (const k of ['gift', 'model', 'notice']) { if (v[k] && typeof v[k] === 'object') o[k] = S.parts[k](v[k]); if (okId(obj(v.by)[k])) o.by[k] = v.by[k]; } const p = obj(obj(v.gift).photo); if (o.gift && okId(p.file) && p.w > 0 && p.h > 0) { o.gift.photo = { file: p.file, w: +p.w, h: +p.h }; if (+p.big > p.w) o.gift.photo.big = +p.big; if (p.crop) o.gift.photo.crop = S.fitCrop(o.gift.photo, p.crop); } return o; };
  S.shop = async () => S.normShop(await tx(['meta'], 'readonly', o => o.meta.get('shop')));
  S.setShop = async v => { await tx(['meta'], 'readwrite', o => o.meta.put('shop', JSON.parse(JSON.stringify(v)))); tell({ kind: 'shop' }); };
  /* ══ 내 스타일(프리셋) ══ meta 의 'presets' = {first:새 상품에 늘 입힐 것, list:[{id, name, at, p:모양}]}. 상품과 따로 둬서 옛 판 창이 못 건드림. 사진 · 글은 안 들어감 */
  const OFFS = ['hero', 'intro', 'flow', 'detail', 'colors', 'fabric', 'size'], ONS = ['comment', 'view', 'info', 'gift', 'model', 'notice'];
  S.normForm = v => { v = obj(v); const o = obj(v.off), n = obj(v.on); return { theme: v.theme === 'gray' ? 'gray' : 'beige', style: S.normStyle(v.style), lay: S.normLay(v.lay), grid: v.grid === true, type: S.normType(v.type), caps: v.caps === true, look: S.normLook(v.look), order: cells(v.order), off: Object.fromEntries(OFFS.map(k => [k, o[k] === true])), on: Object.fromEntries(ONS.map(k => [k, n[k] === true])), voice: S.normVoice(v.voice) }; };
  S.voice = async () => S.normVoice(await tx(['meta'], 'readonly', o => o.meta.get('voice')));
  S.setVoice = async v => { v = S.normVoice(v); await tx(['meta'], 'readwrite', o => v ? o.meta.put('voice', v) : o.meta.del('voice')); tell({ kind: 'shop' }); };
  // AI 에게 물어본 때의 번호와 붙인 답 (상품마다 · 되돌리기와 상관없음 · 보관 파일에는 안 들어감)
  const ids = v => arr(v, 400).map(x => typeof x === 'string' ? x.slice(0, 80) : '');
  const two = (v, f) => arr(v, 200).filter(Array.isArray).map(x => [f(x[0]), str(x[1], 120)]), normPlan = p => p && typeof p === 'object' ? { names: arr(p.names, 60).map(x => str(x, 80)), cols: arr(p.cols, 41).map(c => ({ name: str(obj(c).name, 40), ids: ids(obj(c).ids).filter(Boolean) })), det: two(p.det, x => str(x, 80)), best: two(p.best, x => str(x, 80)).slice(0, 4), dup: two(p.dup, ids), odd: arr(p.odd, 50).filter(Number.isInteger) } : null;
  S.normAi = v => { v = obj(v); const n = obj(v.snap), got = {}; for (const [k, a] of Object.entries(obj(v.got)).slice(0, 200)) if (/^(name|intro|(color|say|detail)\.\d{1,3})$/.test(k)) got[k] = arr(a, 10).map(p => arr(p, 8).map(x => str(x, 200))).filter(p => p.length); return v.snap ? { snap: { cols: arr(n.cols, 60).map(c => ({ id: str(obj(c).id, 80), name: str(obj(c).name, 80) })), dets: ids(n.dets), num: ids(n.num) }, got, hint: str(v.hint, 80), plan: normPlan(v.plan) } : null; };
  S.ai = async id => S.normAi(await tx(['meta'], 'readonly', o => o.meta.get('ai:' + id)));
  S.setAi = (id, v) => tx(['meta'], 'readwrite', o => o.meta.put('ai:' + id, S.normAi(JSON.parse(JSON.stringify(v)))));
  S.MAXPRE = 40;
  S.normPresets = v => { const seen = new Set(), list = arr(obj(v).list, S.MAXPRE).filter(x => okId(obj(x).id) && !seen.has(x.id) && seen.add(x.id)).map(x => ({ id: x.id, name: str(x.name, 40).trim() || '내 스타일', at: +x.at > 0 ? +x.at : 1, p: S.normForm(x.p) })); return { first: seen.has(obj(v).first) ? v.first : '', list }; };
  S.presets = async () => S.normPresets(await tx(['meta'], 'readonly', o => o.meta.get('presets')));
  S.editPresets = async fn => { const r = await tx(['meta'], 'readwrite', async o => { const v = S.normPresets(await o.meta.get('presets')), n = S.normPresets(fn(v) || v); await o.meta.put('presets', n); return n; }); tell({ kind: 'shop' }); return r; };   // 읽고 고치고 쓰기를 한 번에 (두 창이 같이 저장해도 안 덮음)
  // 보관 파일에서 온 것 합치기: 없던 것은 더하고, 같은 것은 나중에 고친 쪽
  S.mergePresets = async got => { let n = 0; got = S.normPresets(got); if (!got.list.length) return { n, r: null }; const r = await S.editPresets(v => { n = 0; for (const x of got.list) { const i = v.list.findIndex(y => y.id === x.id); if (i < 0) { if (v.list.length < S.MAXPRE) { v.list.push(x); n++; } } else if (x.at > v.list[i].at) { v.list[i] = x; n++; } } if (!v.first) v.first = got.first; return v; }); return { n, r }; };
  // 가게 전용 링크 #shop=… : z=눌러 담은 글(deflate) · j=그냥 글. base64url
  S.readShopLink = async hash => {
    const m = /^#shop=([zj])([A-Za-z0-9_-]{4,60000})$/.exec(hash); if (!m) throw fail('BadLink', '주소가 잘림');
    let b; try { b = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); } catch (e) { throw fail('BadLink', '주소가 잘림'); }
    if (m[1] === 'z') { if (typeof DecompressionStream !== 'function') throw fail('OldBrowser', '옛 브라우저'); b = await inflate(new Blob([b]), 2e5); }
    let v; try { v = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(b)); } catch (e) { throw fail('BadLink', '주소가 잘림'); }
    const s = S.normShop(v); if (s.gift) s.gift.photo = null; s.voice = S.normVoice(v.voice); if (!s.voice && !['gift', 'model', 'notice'].some(k => s[k] && s[k].on)) throw fail('BadLink', '내용이 없음'); return s;
  };
  async function inflate(blob, max) { // 너무 크게 불어나는 자료는 중간에 멈춤
    const r = blob.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = []; let n = 0;
    try { for (; ;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) throw 0; out.push(value); } } catch (e) { r.cancel().catch(() => { }); throw fail('BadLink', '풀 수 없음'); }
    return new Uint8Array(await new Blob(out).arrayBuffer());
  }

  /* ══ 파일로 내보내기 · 불러오기 ══ zip 안에 detail.json + photos/<id>.jpg */
  S.pack = async (docs, onStep, signal, presets) => {
    const files = [], ids = new Set(), lost = []; docs = docs.map(d => { d = JSON.parse(JSON.stringify(d)); const u = S.used(d); for (const id of Object.keys(d.photos)) if (!u.has(id)) delete d.photos[id]; delete d.deleted; for (const id of Object.keys(d.photos)) ids.add(fileOf(d, id)); return d; });
    files.push({ name: 'detail.json', blob: new Blob([JSON.stringify({ app: 'detail-maker', v: 1, at: Date.now(), docs, ...(presets && presets.list.length && { presets }) })], { type: 'application/json' }) }); let n = 0;
    for (const id of ids) { if (signal && signal.aborted) throw fail('AbortError', '취소'); const b = await S.photo(id); if (b) files.push({ name: 'photos/' + id + '.jpg', blob: b }); else lost.push(id); if (docs.some(d => Object.keys(d.photos).some(k => d.photos[k].crop && fileOf(d, k) === id))) { const g = await S.big(id); if (g) files.push({ name: 'big/' + id + '.jpg', blob: g }); } if (onStep) onStep(++n, ids.size); }
    return { blob: await window.DetailExport.zip(files), lost: lost.length };
  };
  async function unzip(file) {
    const tail = Math.min(file.size, 66000), t = new DataView(await file.slice(file.size - tail).arrayBuffer()); let e = tail - 22; while (e >= 0 && t.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw fail('NotBackup', 'zip 이 아님');
    const count = t.getUint16(e + 10, true), size = t.getUint32(e + 12, true), at = t.getUint32(e + 16, true), c = new DataView(await file.slice(at, at + size).arrayBuffer()), out = new Map(); let p = 0;
    for (let i = 0; i < count && p + 46 <= c.byteLength && c.getUint32(p, true) === 0x02014b50; i++) {
      const how = c.getUint16(p + 10, true), len = c.getUint32(p + 20, true), nl = c.getUint16(p + 28, true), skip = nl + c.getUint16(p + 30, true) + c.getUint16(p + 32, true), off = c.getUint32(p + 42, true), name = new TextDecoder().decode(new Uint8Array(c.buffer, p + 46, nl)); p += 46 + skip;
      out.set(name.replace(/^.*?(detail\.json|(?:photos|big)\/[^/]+)$/, '$1'), async max => { const h = new DataView(await file.slice(off, off + 30).arrayBuffer()), s = off + 30 + h.getUint16(26, true) + h.getUint16(28, true), b = file.slice(s, s + len); if (how === 0) return b; if (how === 8 && typeof DecompressionStream === 'function') return new Blob([await inflate(b, max)]); throw fail('NotBackup', '풀 수 없는 zip'); });
    }
    return out;
  }
  S.peek = async file => { // 안에 무엇이 들었는지만 (아직 저장 안 함)
    const z = await unzip(file), j = z.get('detail.json'); if (!j) throw fail('NotBackup', '보관 파일이 아님');
    let v; try { v = JSON.parse(await (await j(2e7)).text()); } catch (e) { throw fail('NotBackup', '글을 못 읽음'); } if (obj(v).app !== 'detail-maker') throw fail('NotBackup', '보관 파일이 아님');
    const docs = arr(v.docs, 500).map(S.norm); docs.forEach(d => { d.rev = 0; delete d.deleted; }); if (!docs.length) throw fail('NotBackup', '상품이 없음'); return { docs, zip: z, presets: S.normPresets(v.presets) };
  };
  // 상품 하나 넣기. how: 'new' = 새 상품으로 · 'over' = 있던 것은 지운 상품으로 옮기고 그 자리에
  S.bring = async (doc, zip, how, onStep) => {
    const map = new Map(), files = [...new Set([...S.used(doc)].map(id => fileOf(doc, id)))], bad = []; let n = 0;
    for (const f of files) {
      const get = zip.get('photos/' + f + '.jpg'); if (get) try {
        const b = await get(6e7), cur = await S.photo(f);
        if (cur && cur.size === b.size) map.set(f, f); else { const r = await S.addPhoto(new Blob([b], { type: 'image/jpeg' }), cur ? undefined : f); map.set(f, r.id); }   // 있던 사진은 절대 덮지 않음
        const g = zip.get('big/' + f + '.jpg'), to = map.get(f); if (g && !(await S.big(to))) try { const v = await g(6e7), o = await openImage(v); if (o) { o.close(); const buf = await v.arrayBuffer(); await tx(['meta'], 'readwrite', x => x.meta.put(BIG + to, { at: Date.now(), buf })); } } catch (e) { }
      } catch (e) { if (S.full(e)) throw e; bad.push(f); } else bad.push(f); if (onStep) onStep(++n, files.length);
    }
    const d = S.norm(doc), gone = id => { const f = fileOf(d, id); return !map.has(f); };
    for (const f of d.flow) if (f.t === 'photos') f.ids = f.ids.filter(id => !gone(id)); d.best = d.best.filter(id => !gone(id)); for (const x of [...d.detail, ...d.colors.items, d.gift]) if (x.photo && gone(x.photo)) x.photo = null;
    for (const id of Object.keys(d.photos)) { if (gone(id)) delete d.photos[id]; else { const f = map.get(fileOf(d, id)); if (f === id) delete d.photos[id].file; else d.photos[id].file = f; if (d.photos[id].big && !(await S.big(f))) delete d.photos[id].big; } }
    const old = await S.doc(d.id); d.rev = 0;
    if (old && how === 'over') { const o = { ...old, id: uid(), rev: 0, deleted: Date.now() }; await S.save(o); const t = await S.thumb(old.id); if (t) await S.setThumb(o.id, t); d.rev = old.rev; } else if (old) d.id = uid();
    d.updated = Date.now(); await S.save(d); return { id: d.id, lost: bad.length };
  };

  window.DetailStore = S;
})();
