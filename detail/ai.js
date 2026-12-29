/* AI 추천 (복사해서 붙이는 방식) — 물어볼 글 만들기 · 사진 모음 그림 · 답 읽기. 바깥으로는 아무것도 안 보냄.
 *   DetailAI.scope(doc)          지금 상품의 컬러 · 디테일 · 사진 번호 (사진 번호는 상품 전체에서 하나씩)
 *   DetailAI.ask(doc, what, snap, again)  물어볼 글 · what = all | name | color | intro | say | detail
 *   DetailAI.read(text, snap)    붙인 답 → { got:{자리:[…]}, miss:[빠진 것], few:[5개보다 적은 것] }   자리 = name · intro · color.0 · say.0 · detail.0 …
 *   DetailAI.sheets(list, load)  번호 붙인 사진 모음 → [Blob]
 */
(function () {
  'use strict';
  const AI = {}, txt = s => (s || '').trim(), WHAT = { all: '한꺼번에', name: '상품 이름', color: '컬러 이름', intro: '소개 글', say: '컬러별 설명', detail: '디테일' };
  AI.WHAT = WHAT; AI.N = 5;
  // 처음 말투: 누구나 쓸 수 있는 말만
  AI.FEEL = '담백하고 자연스럽게, 과장 없이';

  AI.scope = doc => {
    const cols = [], num = new Map(), add = id => { if (id && doc.photos[id] && !num.has(id)) num.set(id, num.size + 1); }; let c = null;
    for (const [i, f] of doc.flow.entries()) { if (f.t === 'color') { c = { at: i, name: txt(f.name), ids: [] }; cols.push(c); } else if (f.t === 'photos') { if (!c) { c = { at: -1, name: '', ids: [] }; cols.push(c); } for (const id of f.ids) { add(id); c.ids.push(id); } } }
    const dets = doc.off.detail ? [] : doc.detail.map((x, i) => ({ at: i, labels: x.labels.map(txt).filter(Boolean), desc: x.desc.map(txt).filter(Boolean), photo: x.photo })); for (const x of dets) add(x.photo);
    return { cols: cols.filter(x => x.at >= 0), dets, num };
  };
  // 물어볼 때의 번호를 적어 둠 → 그 뒤에 순서를 바꿔도 답이 맞는 자리로 감
  AI.snap = doc => { const s = AI.scope(doc); return { cols: s.cols.map(c => ({ id: c.ids[0] || '', name: c.name })), dets: s.dets.map(x => x.photo || ''), num: [...s.num.keys()] }; };
  AI.place = (doc, snap) => { // 물어본 때의 n 번째 → 지금 몇 번째 (-1 = 없어짐)
    const s = AI.scope(doc), one = (list, idOf, was) => { const used = new Set(), out = was.map((w, i) => { if (!w) return null; const k = list.findIndex((x, j) => !used.has(j) && idOf(x).includes(w)); if (k >= 0) used.add(k); return k; }); return out.map((k, i) => { if (k !== null) return k; if (i < list.length && !used.has(i)) { used.add(i); return i; } return -1; }); };
    return { cols: one(s.cols, c => c.ids, snap.cols.map(c => c.id)).map(k => k < 0 ? -1 : s.cols[k].at), dets: one(s.dets, x => [x.photo], snap.dets).map(k => k < 0 ? -1 : s.dets[k].at) };
  };
  // 문구를 물을 때 보일 사진: 컬러마다 골고루 4장 + 디테일
  AI.shots = doc => { const s = AI.scope(doc), out = []; for (const c of s.cols.length ? s.cols : [{ ids: [...s.num.keys()] }]) { const n = c.ids.length, m = Math.min(4, n); for (let i = 0; i < m; i++) out.push(c.ids[Math.round(i * (n - 1) / Math.max(1, m - 1))]); } for (const x of s.dets) if (x.photo) out.push(x.photo); return [...new Set(out)].map(id => ({ id, n: s.num.get(id) })).sort((a, b) => a.n - b.n); };

  const HOW = {
    name: () => ['[상품 이름]', '1) 영문 상품 이름 | 영문 이름을 한글로 읽은 것 | 한글 판매용 이름', '(보기) 1) Drawing Floral Maxi Skirt | 드로잉 플로럴 맥시 스커트 | 잔꽃 드로잉 롱 스커트'],
    color: i => [`[컬러 ${i + 1} 이름]`, '1) 영문 컬러 이름 | 한글 컬러 이름', '(보기) 1) Muted Beige | 뮤트 베이지'],
    intro: () => ['[소개 글]', '1) 영문 꾸밈말 한 줄 | 한글 첫째 줄 | 한글 둘째 줄 | 한글 셋째 줄 (한글은 3~4줄)'],
    say: i => [`[컬러 ${i + 1} 설명]`, '1) 한글 첫째 줄 | 한글 둘째 줄 | 한글 셋째 줄 (3~4줄)'],
    detail: i => [`[디테일 ${i + 1}]`, '1) 영문 제목 한 줄 | 한글 첫째 줄 | 한글 둘째 줄 (한글은 2~3줄)']
  };
  const RULE = {
    name: '상품 이름: 실제로 보이는 옷의 종류와 특징으로. 한글 판매용 이름은 손님이 찾을 만한 쉬운 말로.',
    color: '컬러 이름: 사진 속 실제 색감에 맞게. 다섯 개가 서로 다르게.',
    intro: '소개 글: 디자인 · 실루엣 · 디테일 · 전체 분위기를 자연스럽게. 한글은 한 줄에 25자 안팎.',
    say: '컬러별 설명: 그 컬러의 색감과 분위기, 옷의 특징, 그 컬러 사진 속 실제 코디를 담아서. 한 줄에 25자 안팎. 다른 컬러와 같은 문장을 되풀이하지 않기.',
    detail: '디테일: 그 번호 사진에 실제로 보이는 것만. 한글은 한 줄에 25자 안팎.'
  };
  const seats = (what, snap) => { const c = snap.cols.map((x, i) => i), d = snap.dets.map((x, i) => i), all = what === 'all'; return [...(all || what === 'name' ? [['name', 0]] : []), ...(all || what === 'color' ? c.map(i => ['color', i]) : []), ...(all || what === 'intro' ? [['intro', 0]] : []), ...(all || what === 'say' ? c.map(i => ['say', i]) : []), ...(all || what === 'detail' ? d.map(i => ['detail', i]) : []), ...(/\./.test(what) ? [[what.split('.')[0], +what.split('.')[1]]] : [])]; };
  const key = (k, i) => k === 'name' || k === 'intro' ? k : k + '.' + i;
  AI.seats = (what, snap) => seats(what, snap).map(([k, i]) => key(k, i));
  AI.label = k => { const [a, i] = k.split('.'); return a === 'name' ? '상품 이름' : a === 'intro' ? '소개 글' : a === 'color' ? `컬러 ${+i + 1} 이름` : a === 'say' ? `컬러 ${+i + 1} 설명` : `디테일 ${+i + 1}`; };

  const facts = (doc, s, seen) => {   // seen = 그림에 넣은 사진 번호만 적음
    const out = [], put = (k, v) => { v = Array.isArray(v) ? v.map(txt).filter(Boolean).join(' / ') : txt(v); if (v) out.push(`- ${k}: ${v}`); }, paras = c => { const t = []; for (let i = c.at + 1; i < doc.flow.length && doc.flow[i].t !== 'color'; i++) if (doc.flow[i].t === 'text') t.push(...doc.flow[i].paras.flat()); return t; };
    put('상품 이름', doc.name); put('한글 이름', doc.ko); put('짧은 한마디', doc.tag); put('소개 글', doc.intro);
    s.cols.forEach((c, i) => { const n = c.ids.map(id => s.num.get(id)).filter(x => seen.has(x)); out.push(`- 컬러 ${i + 1}: ${c.name || '이름 없음'}${n.length ? ` (사진 ${n.join(', ')}번)` : ' (사진 없음)'}`); put(`컬러 ${i + 1} 설명`, paras(c)); });
    s.dets.forEach((x, i) => { out.push(`- 디테일 ${i + 1}: ${x.photo ? `사진 ${s.num.get(x.photo)}번` : '사진 없음'}${x.labels.length ? ' · ' + x.labels.join(' ') : ''}${x.desc.length ? ' · ' + x.desc.join(' ') : ''}`); });
    if (!doc.off.fabric) put('원단', doc.fabric.filter(r => txt(r[1])).map(r => `${txt(r[0])} ${txt(r[1])}`)); if (!doc.off.size) { put('소재', doc.size.fabric); put('사이즈', doc.size.rows.map(r => txt(r[0])).filter(Boolean)); } if (doc.info.on) put('상품 정보', doc.info.rows.filter(r => txt(r[1])).map(r => `${txt(r[0])} ${txt(r[1])}`));
    return out;
  };
  const voice = v => { v = v || {}; return [txt(v.brand) && `- 브랜드: ${txt(v.brand)}`, `- 원하는 느낌: ${txt(v.feel).split(/\s*\n\s*/).filter(Boolean).join(' / ') || AI.FEEL}`].filter(Boolean); };
  const shape = list => ['답은 아래 모양 그대로, 코드 블록 하나에 담아 주세요. 대괄호 제목은 바꾸지 말고, 추천 하나를 한 줄에 쓰고, 줄이 나뉘는 곳은 | 로 나눠 주세요. 항목마다 1) 부터 5) 까지 다섯 개씩이에요.', '', ...list.flatMap(([k, i], n) => { const h = HOW[k](i); return [...(list.findIndex(x => x[0] === k) === n ? h : h.slice(0, 2)), '']; })];
  AI.ask = (doc, what, snap, v, hint) => {
    const s = AI.scope(doc), list = seats(what, snap), kinds = [...new Set(list.map(x => x[0]))], shots = AI.shots(doc);
    return ['여성의류 쇼핑몰 상세페이지에 넣을 문구를 추천해 주세요.', shots.length ? '함께 올린 그림은 상품 사진 모음이에요. 사진마다 왼쪽 위에 번호가 있어요.' : '', '', '■ 상품 정보', ...(txt(hint) ? [`- 파는 옷: ${txt(hint)}`] : []), ...facts(doc, s, new Set(shots.map(x => x.n))), '', '■ 말투', ...voice(v), '', '■ 꼭 지킬 것', '- 사진에 여러 옷이 같이 보여도 파는 옷 한 가지를 중심으로 쓰고, 나머지는 같이 입은 옷으로만 다루기', '- 사진에 보이는 것과 위에 적은 정보만 쓰기', '- 사진만으로 알 수 없는 혼용률 · 신축성 · 기능 · 실제 치수는 쓰지 않기 (위에 적혀 있으면 그대로만)', '- 과장된 말, 억지로 감성적인 말, 같은 표현 되풀이 줄이기', '- 다른 브랜드나 쇼핑몰의 문구를 베끼지 않기', ...kinds.map(k => '- ' + RULE[k]), '', '■ 답의 모양', ...shape(list)].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n').trim();
  };
  AI.again = (k, had) => { const [a, i] = k.split('.'); return [`방금 추천해 준 것 가운데 「${AI.label(k)}」만 새로 다섯 개 추천해 주세요. 앞에서 지킨 것은 그대로 지키고, 앞에 나온 것과 겹치지 않게요.`, ...(had && had.length ? ['', '이미 나온 것:', ...had.map(x => '- ' + x[0])] : []), '', ...shape([[a, +i || 0]])].join('\n').trim(); };

  /* 답 읽기: 앞뒤 딴말 · 코드 칸 · 굵은 글씨 · 둥근 따옴표 · 끝 쉼표 · 번호 모양이 달라도 읽음 */
  const strip = s => s.replace(/[\u200b\ufeff\u2060]/g, '').replace(/[\u00a0\u3000]/g, ' ').replace(/\*\*|`+/g, '').replace(/(^|\s)__(?=\S)|__(?=\s|$)/g, '$1').trim();
  const bare = s => { s = s.trim().replace(/[,，]\s*$/, '').trim(); for (let i = 0; i < 2; i++) { const m = /^(["'“”‘’「『])([\s\S]*)(["'“”‘’」』])$/.exec(s); if (!m) break; s = m[2].trim(); } return s.replace(/^\(?보기\)\s*/, '').trim(); };
  function head(s) { // 제목 줄이면 자리 이름
    const t = s.replace(/^[#>*\-•■▶\s]+/, '').replace(/[[\]【】〔〕<>「」『』:：()]/g, ' ').replace(/\s+/g, ' ').trim(); if (t.length > 40 || /[|｜]/.test(s)) return null; let m;
    if ((m = /^(?:컬러|색상?|color)\s*(\d+)\s*(?:번)?\s*(?:의\s*)?(이름|컬러명|명|설명|소개|문구|name)/i.exec(t))) return (/이름|명$|name/i.test(m[2]) && m[2] !== '설명' ? 'color.' : 'say.') + (m[1] - 1);
    if ((m = /^(?:디테일|detail)\s*(\d+)/i.exec(t))) return 'detail.' + (m[1] - 1); if (/^(상품\s*(이름|명)|제품\s*(이름|명))(\s*추천)?$/.test(t)) return 'name'; if (/^(소개\s*글?|인트로(\s*문구)?)(\s*추천)?$/.test(t)) return 'intro';
    return /^\s*(#|\[|【)/.test(s) ? '?' : null;
  }
  const NUM = /^\s*(?:[-*•]\s*)?(?:(\d{1,2})\s*[).:．]\s*|([①-⑳])\s*|\((\d{1,2})\)\s*)/;
  AI.read = (text, snap) => {
    const raw = {}, got = {}; text = String(text || ''); const own = /여성의류 쇼핑몰 상세페이지에 넣을 문구를 추천해 주세요[\s\S]*■ 답의 모양[^\n]*\n[^\n]*/.exec(text); if (own) text = text.slice(own.index + own[0].length); let at = null, cur = null; const lines = text.slice(0, 60000).split(/\r\n?|\n/);
    for (const l0 of lines) {
      const l = strip(l0); if (/^\s*(~~~|```)/.test(l0)) { cur = null; if (at && raw[at] && raw[at].length) at = null; continue; } if (!l || /^[-=_|:\s]+$/.test(l)) { continue; } const h = head(l); if (h) { at = h === '?' ? null : h; cur = null; if (at && !raw[at]) raw[at] = []; continue; } if (!at || /^\(?\s*보기\s*\)/.test(l)) continue;
      const m = NUM.exec(l), body = bare(m ? l.slice(m[0].length) : l.replace(/^[-•]\s+/, '')); if (!body) { if (m) { cur = []; raw[at].push(cur); } continue; } const parts = body.split(/\s*[|｜]\s*/).map(bare).filter(Boolean);
      if (m || /^[-•]\s/.test(l) && parts.length > 1 || !cur && parts.length > 1) { cur = parts; raw[at].push(cur); } else if (cur) cur.push(...parts);
    }
    const max = { name: 60, color: 40, intro: 120, say: 120, detail: 120 }, fix = (k, p) => {
      p = p.map(x => x.replace(/<[^>]*>/g, m => /^<br\s*\/?>$/i.test(m) ? ' ' : m).slice(0, max[k])); if ((k === 'name' || k === 'color') && p.length === 1) p = p[0].split(/\s+[/／·]\s+|\s*[/／]\s*/).map(bare).filter(Boolean);
      const sample = /^(영문 상품 이름|영문 컬러 이름|영문 꾸밈말|영문 제목|한글 첫째 줄)/; if (!p.length || sample.test(p[0])) return null; const en = /[A-Za-z]/, ko = /[가-힣]/;
      if (k === 'name') { const e = p.find(x => en.test(x) && !ko.test(x)) || '', q = p.filter(x => x !== e); return e || q.length ? [e, q[0] || '', q[1] || q[0] || ''] : null; }
      if (k === 'color') { const e = p.find(x => en.test(x) && !ko.test(x)) || '', q = p.find(x => ko.test(x)) || ''; return e || q ? [e, q] : null; }
      if (k === 'say') return p.slice(0, 6); const e = en.test(p[0]) && !ko.test(p[0]); const r = e ? [p[0], ...p.slice(1, 7)] : ['', ...p.slice(0, 6)]; return r.length > 1 ? r : null;
    };
    const known = new Set(AI.seats('all', snap)); for (const [k, v] of Object.entries(raw)) { if (!known.has(k)) continue; const seen = new Set(), a = v.map(p => fix(k.split('.')[0], p)).filter(p => p && !seen.has(p.join('|')) && seen.add(p.join('|'))).slice(0, 10); if (a.length) got[k] = a; }
    return { got, asked: !!own, extra: Object.keys(raw).filter(k => !known.has(k) && raw[k].length) };
  };

  /* 번호 붙인 사진 모음: 한 장에 9칸(3×3) · 가로 1500 — 챗봇이 그림을 줄여도 한 칸이 250점쯤은 남게 */
  AI.PER = 9;
  AI.sheets = async (list, load, stop) => {
    const out = [], bad = []; for (let p = 0; p < list.length; p += AI.PER) {
      const part = list.slice(p, p + AI.PER), cols = part.length <= 4 && part.length !== 3 ? Math.min(2, part.length) : 3, rows = Math.ceil(part.length / cols), g = 12, w = (1500 - g * (cols + 1)) / cols, h = Math.min(w * 4 / 3, 1000), c = document.createElement('canvas'); c.width = 1500; c.height = Math.round(rows * (h + g) + g); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
      for (const [i, s] of part.entries()) {
        if (stop && stop()) { c.width = 0; return null; } const X = g + i % cols * (w + g), Y = g + Math.floor(i / cols) * (h + g); x.fillStyle = '#eceef0'; x.fillRect(X, Y, w, h); let b = null; try { b = await createImageBitmap(await load(s.id)); const k = Math.min(w / b.width, h / b.height), bw = b.width * k, bh = b.height * k; x.drawImage(b, X + (w - bw) / 2, Y + (h - bh) / 2, bw, bh); } catch (e) { bad.push(s.n); } finally { if (b && b.close) b.close(); }
        x.font = '700 60px -apple-system, "Segoe UI", sans-serif'; const t = String(s.n), tw = Math.max(88, x.measureText(t).width + 40); x.fillStyle = '#111'; x.fillRect(X, Y, tw, 84); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, X + tw / 2, Y + 45);
      }
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)); c.width = c.height = 0; if (!blob) { const e = Error('그림판'); e.name = 'MemoryError'; throw e; } out.push(blob);
    }
    return { blobs: out, bad };
  };
  window.DetailAI = AI;
})();
