/* 상세페이지 저장 — window.DetailExport (engine.js 다음에 넣는 일반 script)
 *
 * 그림(JPG)을 직접 써 내려감: 512줄씩 그리고 → 픽셀을 꺼내 → 워커가 JPG 로 바꾸고 → 이어 붙임.
 * 큰 캔버스를 만들지 않으니 아이폰 한계(한 장 1,677만 픽셀)와 상관없이 세로 65,500px 까지 한 장으로 나옴.
 *
 *   const X = DetailExport;
 *   X.plan(L, { width:1720 | 860, maxPiece:6000 })
 *       → { width, scale, height, pieces:[{top, height, forced}], full:{width, height, scale, shrunk} }   그리기 전에 장수 · 크기 보여 주기용
 *         forced:true = 사진 한 장이 6,000px 보다 길어서 어쩔 수 없이 사진 중간을 자른 조각 · shrunk:true = 너무 길어 폭을 줄인 전체본
 *   await X.pieces(L, pool, opt) → [{ name:'상품이름_상세페이지_1.jpg', blob, width, height }…]   한 장뿐이면 번호 없이
 *   await X.full(L, pool, opt)   → { name:'상품이름_상세페이지.jpg', blob, width, height, shrunk }
 *   X.parts(L, doc, {width})     → [{ label:'인트로', top, height, width, scale, shrunk }…]   칸마다 나누기 (컬러는 컬러마다)
 *   await X.sections(L, pool, doc, opt) → [{ name:'상품이름_섹션_1_인트로.jpg', blob, width, height, shrunk }…]
 *   await X.photos([{id, name}…], opt)  → [{ name, blob, width, height }…]   넣은 사진 그대로 (opt.get = id → Blob · width 860 이면 줄임)
 *   X.base('한글 이름') → '한글이름'   파일 이름 앞부분 (띄어쓰기 없이) · 번호 앞에 0 을 안 붙임
 *   await X.zip(files)           → zip Blob (이름은 UTF-8 · 윈도우에서도 한글이 안 깨짐)
 *   opt = { name:'상품이름', width:1720, maxPiece:6000, quality:92, signal:AbortSignal, onProgress:({done, total, ratio, index, count})=>{} }
 *       done · total = 줄(픽셀) 수, index · count = 지금 몇 번째 장 / 모두 몇 장
 *   취소: const c = new AbortController(); … c.abort() → 약속이 AbortError 로 끝남 (e.name === 'AbortError')
 *   사진을 못 읽으면 저장을 멈추고 e.name === 'PhotoError' · e.ids 에 사진 id (빠진 채로 저장되지 않게)
 * L 은 저장 직전에 guide 없이 다시 만들 것: const L = await DetailEngine.prepare(doc)
 */
(function (root) {
  'use strict';
  const inWorker = typeof document === 'undefined';

  /* ══ JPG 만들기 (baseline · 4:4:4 · 줄마다 다시 시작 표시(RST) → 조각을 따로 만들어 이어도 맞음) ══ */
  const ZZ = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
  const QY = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
  const QC = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99].concat(Array(32).fill(99));
  const hx = s => s.match(/../g).map(x => parseInt(x, 16));
  const HT = [ // [이름표, 길이마다 개수, 값] — JPG 표준 표
    [0x00, [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
    [0x10, [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d], hx('01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa')],
    [0x01, [0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
    [0x11, [0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 0x77], hx('0001020311040521310612415107617113223281081442 91a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa'.replace(' ', ''))]
  ];
  const qtab = (t, q) => { const s = q < 50 ? 5000 / q : 200 - 2 * q; return t.map(v => Math.max(1, Math.min(255, Math.floor((v * s + 50) / 100)))); };
  let huff = null;
  function codes() { // 값 → 부호<<5 | 길이
    return huff || (huff = HT.map(([, n, v]) => { const t = new Uint32Array(256); let c = 0, k = 0; for (let l = 1; l <= 16; l++) { for (let i = 0; i < n[l - 1]; i++) t[v[k++]] = c++ << 5 | l; c <<= 1; } return t; }));
  }
  function head(w, h, q) {
    const o = [0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1, 0, 72, 0, 72, 0, 0], u = v => o.push(v >> 8, v & 255);
    [QY, QC].forEach((t, i) => { const z = qtab(t, q); o.push(0xff, 0xdb, 0, 67, i, ...ZZ.map(k => z[k])); });
    o.push(0xff, 0xc0, 0, 17, 8); u(h); u(w); o.push(3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1);
    for (const [id, n, v] of HT) { o.push(0xff, 0xc4); u(19 + v.length); o.push(id, ...n, ...v); }
    o.push(0xff, 0xdd, 0, 4); u(w + 7 >> 3); o.push(0xff, 0xda, 0, 12, 3, 1, 0x00, 2, 0x11, 3, 0x11, 0, 63, 0); return new Uint8Array(o);
  }
  // px = RGBA · 세로 h 줄 · row0 = 이 조각의 첫 8줄 묶음 번호 · last = 그림의 마지막 조각인지
  function strip(px, w, h, q, row0, last) {
    const [dcY, acY, dcC, acC] = codes(), AAN = [1, 1.387039845, 1.306562965, 1.175875602, 1, .785694958, .541196100, .275899379];
    const div = [QY, QC].map(t => { const z = qtab(t, q), f = new Float32Array(64); for (let i = 0; i < 64; i++) f[i] = 1 / (z[i] * AAN[i >> 3] * AAN[i & 7] * 8); return f; });
    const cols = w + 7 >> 3, rows = h + 7 >> 3, B = [new Float32Array(64), new Float32Array(64), new Float32Array(64)], Z = new Int32Array(64), iz = new Uint8Array(ZZ);
    let out = new Uint8Array(Math.max(65536, w * h >> 1)), n = 0, acc = 0, bits = 0;
    const put = v => { const l = v & 31; acc = acc << l | v >>> 5; bits += l; while (bits >= 8) { const b = acc >>> bits - 8 & 255; out[n++] = b; if (b === 255) out[n++] = 0; bits -= 8; } acc &= (1 << bits) - 1; };
    const raw = (v, l) => { acc = acc << l | v; bits += l; while (bits >= 8) { const b = acc >>> bits - 8 & 255; out[n++] = b; if (b === 255) out[n++] = 0; bits -= 8; } acc &= (1 << bits) - 1; };
    function dct(d) {
      for (let p = 0; p < 2; p++) {
        const a = p ? 8 : 1, st = p ? 1 : 8;
        for (let i = 0, o = 0; i < 8; i++, o += st) {
          const t0 = d[o] + d[o + 7 * a], t7 = d[o] - d[o + 7 * a], t1 = d[o + a] + d[o + 6 * a], t6 = d[o + a] - d[o + 6 * a], t2 = d[o + 2 * a] + d[o + 5 * a], t5 = d[o + 2 * a] - d[o + 5 * a], t3 = d[o + 3 * a] + d[o + 4 * a], t4 = d[o + 3 * a] - d[o + 4 * a];
          const e0 = t0 + t3, e3 = t0 - t3, e1 = t1 + t2, e2 = t1 - t2; d[o] = e0 + e1; d[o + 4 * a] = e0 - e1; const z1 = (e2 + e3) * .707106781; d[o + 2 * a] = e3 + z1; d[o + 6 * a] = e3 - z1;
          const f0 = t4 + t5, f1 = t5 + t6, f2 = t6 + t7, z5 = (f0 - f2) * .382683433, z2 = .541196100 * f0 + z5, z4 = 1.306562965 * f2 + z5, z3 = f1 * .707106781, g1 = t7 + z3, g3 = t7 - z3; d[o + 5 * a] = g3 + z2; d[o + 3 * a] = g3 - z2; d[o + a] = g1 + z4; d[o + 7 * a] = g1 - z4;
        }
      }
    }
    function code(d, f, pdc, D, A) {
      dct(d); let end = 0; for (let i = 0; i < 64; i++) { const k = iz[i], v = d[k] * f[k], r = v < 0 ? v - .5 | 0 : v + .5 | 0; Z[i] = r; if (r) end = i; }
      let v = Z[0] - pdc, a = v < 0 ? -v : v, l = 32 - Math.clz32(a); put(D[l]); if (l) raw(v < 0 ? v + (1 << l) - 1 : v, l);
      let run = 0; for (let i = 1; i <= end; i++) { v = Z[i]; if (!v) { run++; continue; } while (run > 15) { put(A[0xf0]); run -= 16; } a = v < 0 ? -v : v; l = 32 - Math.clz32(a); put(A[run << 4 | l]); raw(v < 0 ? v + (1 << l) - 1 : v, l); run = 0; }
      if (end < 63) put(A[0]); return Z[0];
    }
    for (let r = 0; r < rows; r++) {
      if (out.length - n < cols * 1300) { const g = new Uint8Array(out.length * 2 + cols * 1300); g.set(out.subarray(0, n)); out = g; }
      let p0 = 0, p1 = 0, p2 = 0; const [b0, b1, b2] = B;
      for (let c = 0; c < cols; c++) {
        for (let y = 0, k = 0; y < 8; y++) {
          const yy = r * 8 + y, line = (yy < h ? yy : h - 1) * w;
          for (let x = 0; x < 8; x++, k++) { const xx = c * 8 + x, i = (line + (xx < w ? xx : w - 1)) * 4, R = px[i], G = px[i + 1], L = px[i + 2]; b0[k] = .299 * R + .587 * G + .114 * L - 128; b1[k] = -.168735892 * R - .331264108 * G + .5 * L; b2[k] = .5 * R - .418687589 * G - .081312411 * L; }
        }
        p0 = code(b0, div[0], p0, dcY, acY); p1 = code(b1, div[1], p1, dcC, acC); p2 = code(b2, div[1], p2, dcC, acC);
      }
      if (bits) raw((1 << 8 - bits) - 1, 8 - bits); acc = bits = 0;
      if (!(last && r === rows - 1)) { out[n++] = 0xff; out[n++] = 0xd0 + (row0 + r & 7); }
    }
    return out.slice(0, n);
  }
  if (inWorker) { root.onmessage = e => { const m = e.data; try { const b = strip(new Uint8ClampedArray(m.px), m.w, m.h, m.q, m.row0, m.last); root.postMessage({ id: m.id, b: b.buffer }, [b.buffer]); } catch (x) { root.postMessage({ id: m.id, err: String(x) }); } }; return; }

  /* ══ 워커 ══ (못 켜면 화면 쪽에서 그대로 만듦) */
  const SRC = document.currentScript && document.currentScript.src; let team = null, seq = 0; const waiting = new Map();
  function workers() {
    if (team) return team; team = []; const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
    try { for (let i = 0; i < n; i++) { const w = new Worker(SRC); w.load = 0; w.onmessage = e => { const j = waiting.get(e.data.id); waiting.delete(e.data.id); w.load--; if (j) e.data.err ? j.no(Error(e.data.err)) : j.ok(new Uint8Array(e.data.b)); }; w.onerror = e => { e.preventDefault && e.preventDefault(); w.dead = true; for (const [id, j] of [...waiting]) if (j.w === w) { waiting.delete(id); j.retry(); } }; team.push(w); } } catch (e) { }
    return team;
  }
  function encode(px, w, h, q, row0, last) {
    const live = workers().filter(x => !x.dead), here = () => new Promise(ok => setTimeout(ok, 0)).then(() => strip(px, w, h, q, row0, last)); if (!live.length) return here();
    const wk = live.reduce((a, b) => b.load < a.load ? b : a), id = ++seq; wk.load++;
    return new Promise((ok, no) => { waiting.set(id, { ok, no, w: wk, retry: () => here().then(ok, no) }); wk.postMessage({ id, px: px.buffer, w, h, q, row0, last }); });   // 워커가 죽으면 다시 만들 수 있게 복사해서 보냄
  }
  const stop = s => { if (s && s.aborted) { const e = new Error('취소함'); e.name = 'AbortError'; throw e; } };

  // 그림 한 장 (top ~ top+height · 그림 픽셀) → Blob
  async function jpeg(L, pool, o) {
    const E = root.DetailEngine, { scale, top = 0, height, width, quality = 92, signal, onRows } = o, STEP = 512; if (height > 65500 || width > 65500) throw Error('JPG 한 장은 65,500px 까지');
    const cv = E.hidden(width, Math.min(STEP, height)), ctx = cv.getContext('2d', { willReadFrequently: true }), parts = [head(width, height, quality)], busy = [];
    if (!ctx) throw Error('그림판을 못 만듦 (메모리 부족)');
    try {
      for (let y = 0; y < height; y += STEP) {
        stop(signal); const h = Math.min(STEP, height - y), ids = E.photosIn(L, (top + y) / scale, (top + y + h) / scale); await pool.need(ids);
        const bad = ids.filter(id => !pool.now(id)); if (bad.length) { const e = new Error('사진을 읽지 못함'); e.name = 'PhotoError'; e.ids = bad; throw e; }
        stop(signal); E.paint(ctx, L, pool, { scale, top: top + y, height: h, width }); const px = ctx.getImageData(0, 0, width, h).data;
        busy.push(encode(px, width, h, quality, y >> 3, y + h >= height)); if (busy.length > team.length + 1 || !team.length) parts.push(await busy.shift()); if (onRows) onRows(h);
      }
      while (busy.length) parts.push(await busy.shift()); stop(signal); parts.push(new Uint8Array([0xff, 0xd9])); return new Blob(parts, { type: 'image/jpeg' });
    } finally { busy.forEach(p => p.catch(() => { })); cv.width = cv.height = 0; cv.remove(); }
  }

  /* ══ 자를 자리 ══ 장수가 가장 적고 · 제목과 사진이 안 떨어지고 · 너무 짧은 조각이 없게 */
  function plan(L, o) {
    o = o || {}; const want = o.width || 1720, max = o.maxPiece || 6000, scale = want / L.width, H = Math.ceil(L.height * scale - 1e-6), min = Math.min(1600, max / 3), seen = new Map();
    for (const c of L.cuts) { const y = Math.round(c.y * scale); if (y > 0 && y < H && (!seen.has(y) || seen.get(y) > c.level)) seen.set(y, c.level); }
    const P = [[0, 0], ...[...seen].sort((a, b) => a[0] - b[0]), [H, 0]], pts = [P[0]];
    for (let i = 1; i < P.length; i++) { const a = P[i - 1][0], b = P[i][0]; if (b - a > max) { const n = Math.ceil((b - a) / max); for (let k = 1; k < n; k++) pts.push([Math.round(a + (b - a) * k / n), 3]); } pts.push(P[i]); }
    const COST = [0, 60, 90, 1000], best = pts.map(() => [Infinity, -1]); best[0] = [0, -1];
    for (let i = 1; i < pts.length; i++) for (let j = i - 1; j >= 0 && pts[i][0] - pts[j][0] <= max; j--) { const h = pts[i][0] - pts[j][0], v = best[j][0] + 100 + COST[pts[i][1]] + (h < min ? 80 * (1 - h / min) : 0) - h / max; if (v < best[i][0]) best[i] = [v, j]; }
    const pieces = []; for (let i = pts.length - 1; i > 0; i = best[i][1]) { const j = best[i][1]; pieces.unshift({ top: pts[j][0], height: pts[i][0] - pts[j][0], forced: pts[i][1] === 3 || pts[j][1] === 3 }); }
    let fs = scale, fw = want; const LIM = 65500; if (H > LIM) { fw = Math.floor(LIM / L.height * L.width); fs = fw / L.width; }
    return { width: want, scale, height: H, pieces, full: { width: fw, height: Math.min(LIM, Math.ceil(L.height * fs - 1e-6)), scale: fs, shrunk: fw < want } };
  }

  const clean = s => (String(s || '').normalize('NFC').replace(/[\u0000-\u001f<>:"/\\|?*\u007f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+/, '').match(/^[^]{0,60}/u)[0].replace(/[. ]+$/, '').replace(/^(con|prn|aux|nul|com\d|lpt\d)$/i, '$1_')) || '상세페이지';   // 이모지가 반으로 안 잘리게 글자 단위로 60자
  const tight = s => clean(String(s || '').replace(/\s+/g, '')).replace(/\s+/g, ''), base = s => String(s || '').trim() ? tight(s) : '상품';   // 파일 이름에는 띄어쓰기 없음
  const meter = (o, total, count) => { let done = 0; return index => h => { done += h; if (o.onProgress) o.onProgress({ done, total, ratio: done / total, index, count }); }; };
  async function pieces(L, pool, o) {
    o = o || {}; const p = plan(L, o), tick = meter(o, p.height, p.pieces.length), out = [], many = p.pieces.length > 1;
    for (const [i, c] of p.pieces.entries()) out.push({ name: base(o.name) + '_상세페이지' + (many ? '_' + (i + 1) : '') + '.jpg', width: p.width, height: c.height, forced: c.forced, blob: await jpeg(L, pool, { ...o, scale: p.scale, width: p.width, top: c.top, height: c.height, onRows: tick(i + 1) }) });
    return out;
  }
  async function full(L, pool, o) { o = o || {}; const f = plan(L, o).full; return { name: base(o.name) + '_상세페이지.jpg', ...f, blob: await jpeg(L, pool, { ...o, ...f, top: 0, onRows: meter(o, f.height, 1)(1) }) }; }

  /* ══ 칸마다 나누기 ══ 칸 하나가 그림 하나. 이어 붙이면 전체와 같음 */
  const PART = { hero: '인트로', intro: '소개', comment: '코멘트', view: '모아보기', info: '상품정보', photo: '사진', text: '설명', detail: '디테일', colors: '컬러', fabric: '원단사이즈', size: '원단사이즈', gift: '선물', model: '모델', notice: '안내' };
  function parts(L, doc, o) {
    const want = o && o.width || 1720, k = want / L.width, H = Math.ceil(L.height * k - 1e-6), P = []; let last = '';
    for (const b of L.blocks.slice().sort((a, b) => a.y - b.y || b.h - a.h)) {
      const flow = b.key === 'photo' || b.key === 'text', now = b.key === 'color' ? 'c' + b.i : flow && /^[cf]/.test(last) ? last : flow ? 'f' : 's' + PART[b.key]; if (now === last) continue; last = now;
      P.push({ label: b.key === 'color' ? tight((doc.flow[b.i] || {}).name || '컬러') : PART[b.key], top: P.length ? Math.round(b.y * k) : 0 });
    }
    return P.map((p, i) => { const height = (i + 1 < P.length ? P[i + 1].top : H) - p.top; if (height <= 65500) return { ...p, height, width: want, scale: k, shrunk: false }; const width = Math.floor(65500 / height * want), s = width / L.width; return { ...p, top: Math.round(p.top / k * s), height: Math.min(65500, Math.round(height / k * s)), width, scale: s, shrunk: true }; });
  }
  async function sections(L, pool, doc, o) {
    const P = parts(L, doc, o), tick = meter(o, P.reduce((n, p) => n + p.height, 0), P.length), out = [];
    for (const [i, p] of P.entries()) out.push({ name: `${base(o.name)}_섹션_${i + 1}_${p.label}.jpg`, width: p.width, height: p.height, shrunk: p.shrunk, blob: await jpeg(L, pool, { ...o, scale: p.scale, width: p.width, top: p.top, height: p.height, onRows: tick(i + 1) }) });
    return out;
  }

  /* ══ 사진만 ══ 보관한 사진을 그대로 내줌 (다시 만들지 않으니 색 · 화질이 그대로). 가로 860 을 고르면 줄임 */
  async function photos(list, o) {
    const out = [], done = new Map();
    for (const [i, f] of list.entries()) {
      stop(o.signal); let r = done.get(f.id);
      if (!r) {
        const b = await o.get(f.id), im = b && await root.DetailEngine.open(b).catch(() => null); if (!im) { const e = new Error('사진을 읽지 못함'); e.name = 'PhotoError'; e.ids = [f.id]; throw e; }
        try {
          const w = im.im.naturalWidth, h = im.im.naturalHeight; r = { blob: b, width: w, height: h };
          if (o.width && w > o.width) {
            const c = document.createElement('canvas'), x = c.getContext('2d', { alpha: false }); c.width = o.width; c.height = Math.max(1, Math.round(h * o.width / w)); x.imageSmoothingQuality = 'high'; x.drawImage(im.im, 0, 0, c.width, c.height);
            r = { width: c.width, height: c.height, blob: await new Promise((ok, no) => c.toBlob(v => v ? ok(v) : no(Error('메모리 부족')), 'image/jpeg', .92)) }; c.width = c.height = 0;
          }
        } finally { im.close(); }
        done.set(f.id, r);
      }
      out.push({ ...r, name: f.name }); if (o.onProgress) o.onProgress({ ratio: (i + 1) / list.length, index: i + 1, count: list.length });
    }
    stop(o.signal); return out;
  }

  /* ══ zip ══ (압축 없이 묶기 — JPG 는 더 안 줄어듦) */
  let crcT = null;
  function crc(c, b) { if (!crcT) { crcT = new Uint32Array(256); for (let i = 0; i < 256; i++) { let v = i; for (let k = 0; k < 8; k++) v = v & 1 ? v >>> 1 ^ 0xedb88320 : v >>> 1; crcT[i] = v >>> 0; } } for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ c >>> 8; return c; }
  async function zip(files, o) {
    const parts = [], cen = [], now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, date = Math.max(0, now.getFullYear() - 1980) << 9 | now.getMonth() + 1 << 5 | now.getDate(); let at = 0; const used = new Set();
    for (const f of files) {
      let name = f.name.normalize('NFC'); for (let i = 2; used.has(name.toLowerCase()); i++) name = f.name.normalize('NFC').replace(/(\.[^.]*)?$/, ' (' + i + ')$1'); used.add(name.toLowerCase());
      const nm = new TextEncoder().encode(name); let c = 0xffffffff; for (let i = 0; i < f.blob.size; i += 4e6) { stop(o && o.signal); c = crc(c, new Uint8Array(await f.blob.slice(i, i + 4e6).arrayBuffer())); } c = (c ^ 0xffffffff) >>> 0;
      const core = v => { v.setUint16(0, 20, true); v.setUint16(2, 0x800, true); v.setUint16(4, 0, true); v.setUint16(6, time, true); v.setUint16(8, date, true); v.setUint32(10, c, true); v.setUint32(14, f.blob.size, true); v.setUint32(18, f.blob.size, true); v.setUint16(22, nm.length, true); };
      const h = new Uint8Array(30 + nm.length), hv = new DataView(h.buffer); hv.setUint32(0, 0x04034b50, true); core(new DataView(h.buffer, 4)); h.set(nm, 30); parts.push(h, f.blob);
      const g = new Uint8Array(46 + nm.length), gv = new DataView(g.buffer); gv.setUint32(0, 0x02014b50, true); gv.setUint16(4, 20, true); core(new DataView(g.buffer, 6)); gv.setUint32(42, at, true); g.set(nm, 46); cen.push(g); at += h.length + f.blob.size;
    }
    const size = cen.reduce((n, g) => n + g.length, 0), e = new Uint8Array(22), v = new DataView(e.buffer); v.setUint32(0, 0x06054b50, true); v.setUint16(8, cen.length, true); v.setUint16(10, cen.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true);
    return new Blob([...parts, ...cen, e], { type: 'application/zip' });
  }

  root.DetailExport = { plan, jpeg, pieces, full, parts, sections, photos, zip, clean, base, tight };
})(typeof window !== 'undefined' ? window : self);
