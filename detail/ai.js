/* AI 추천 (복사해서 붙이는 방식) — 물어볼 글 만들기 · 사진 모음 그림 · 답 읽기. 바깥으로는 아무것도 안 보냄.
 *   DetailAI.scope(doc)          지금 상품의 컬러 · 디테일 · 사진 번호 (사진 번호는 상품 전체에서 하나씩)
 *   DetailAI.ask(doc, what, snap, again)  물어볼 글 · what = all | name | color | intro | say | detail
 *   DetailAI.read(text, snap)    붙인 답 → { got:{자리:[…]}, miss:[빠진 것], few:[5개보다 적은 것] }   자리 = name · intro · color.0 · say.0 · detail.0 …
 *   DetailAI.sheets(list, load)  번호 붙인 사진 모음 → [Blob]
 */
(function () {
  'use strict';
  const AI = {}, txt = s => (s || '').trim(), WHAT = { all: '한꺼번에', name: '상품 이름', color: '컬러 이름', intro: '소개 글', say: '컬러별 설명', detail: '디테일', photo: '사진 순서와 대표' };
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

  AI.everyShot = doc => [...AI.scope(doc).num].map(([id, n]) => ({ id, n }));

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
  // 사진 나누기 · 순서 · 디테일 · 대표 · 비슷한 것
  AI.askPhoto = (doc, v, hint) => {
    const s = AI.scope(doc), all = [...s.num.values()], det = s.dets.filter(x => x.photo).map(x => s.num.get(x.photo)), flow = all.filter(n => !det.includes(n));
    return ['여성의류 쇼핑몰 상세페이지에 넣을 사진을 골라서 순서를 정해 주세요.', `함께 올린 그림은 상품 사진 모음이에요. 사진마다 왼쪽 위에 번호가 있고, 1번부터 ${all.length}번까지 모두 ${all.length}장이에요.`, '', '■ 상품 정보', ...(txt(hint) ? [`- 파는 옷: ${txt(hint)}`] : []), ...[doc.name.map(txt).filter(Boolean).join(' '), txt(doc.ko)].filter(Boolean).map(x => `- 상품 이름: ${x}`), ...s.cols.map((c, i) => `- 컬러 ${i + 1}: ${c.name || '이름 없음'} (지금 놓인 사진 ${c.ids.map(id => s.num.get(id)).filter(Boolean).join(', ') || '없음'})`), ...(det.length ? [`- 이미 디테일 칸에 있는 사진: ${det.join(', ')}번 (그대로 둘 거라 나누기에서 빼 주세요)`] : []), '',
      '■ 부탁', '- 파는 옷의 컬러별로 사진을 나눠 주세요. 위에 컬러 이름이 있으면 그 번호를 그대로 써 주세요. 지금 놓인 것이 틀렸으면 옮겨 주세요.', '- 컬러마다 파는 옷이 가장 잘 보이는 사진을 앞에 두고, 전신과 가까이 찍은 사진을 섞고, 비슷한 자세나 구도가 이어지지 않게 해 주세요. 같은 컬러라도 코디가 다르면 코디끼리 모아 주세요. 파는 옷이 안 보이는 사진은 같은 코디의 컬러 뒤쪽에 넣어 주세요.', '- 옷의 한 부분을 가까이 찍은 사진은 디테일로 보내 주세요. 없으면 비워 두세요.', '- 대표 사진은 2~4장을 순위대로, 까닭을 한 줄로 적어 주세요. 파는 옷의 디자인과 핏이 잘 보이고, 가려지지 않고, 밝고 또렷하고, 작게 봐도 알아볼 수 있고, 서로 비슷하지 않은 사진으로요.', '- 비슷하거나 겹치는 사진은 따로 알려 주세요. 빼지는 말고 나누기에도 넣어 주세요.', `- 나누기와 디테일을 합쳐서 ${flow.length ? '남은 사진을' : '사진을'} 한 번씩만, 빠짐없이 써 주세요.`, '',
      '■ 답의 모양', '답은 아래 모양 그대로, 코드 블록 하나에 담아 주세요. 대괄호 제목은 바꾸지 말고, 칸은 | 로 나눠 주세요. 번호는 놓을 순서대로 적어 주세요. 아래 번호는 모양을 보여 주는 보기예요.', '', '[컬러 나누기]', '컬러 1 | 영문 컬러 이름 | 3, 1, 2', '컬러 2 | 영문 컬러 이름 | 5, 4', '', '[디테일 사진]', '6 | 무엇이 보이는지 한 줄', '', '[대표 사진]', '1위 | 3 | 까닭 한 줄', '2위 | 5 | 까닭 한 줄', '', '[비슷한 사진]', '1, 2 | 무엇이 비슷한지 한 줄'].join('\n');
  };
  const nums = s => { const o = []; s = s.replace(/(\d+)\s*번?\s*[~〜–-]\s*(\d+)/g, (m, a, b) => +b > +a && b - a < 200 ? Array.from({ length: b - a + 1 }, (_, i) => +a + i).join(',') : a + ',' + b); for (const m of s.matchAll(/\d+/g)) o.push(+m[0]); return o; }, onlyNums = s => /\d/.test(s) && !/[A-Za-z가-힣]/.test(s.replace(/사진|번|장|과|와|및|그리고/g, ''));
  // → { cols:[{name, ids}], det:[[id, 글]], best:[[id, 글]], dup:[[ids, 글]], odd:[없는 번호] } · 사진 하나는 나누기 · 디테일을 통틀어 처음 나온 자리에만
  AI.readPhoto = (text, snap) => {
    text = String(text || '').slice(0, 60000); const own = /■ 답의 모양[\s\S]*무엇이 비슷한지 한 줄/.exec(text), asked = !!own; if (own) text = text.slice(own.index + own[0].length); let at = null, last = null; const P = { cols: [], det: [], best: [], dup: [], odd: [] }, used = new Set(), idOf = n => snap.num[n - 1] || (P.odd.includes(n) || P.odd.push(n), null), take = a => a.map(idOf).filter(id => id && !used.has(id) && used.add(id));
    for (const l0 of text.split(/\r\n?|\n/)) {
      const l = strip(l0); if (!l || /^(~~~|```)/.test(l0.trim()) || /^[-=_|:\s]+$/.test(l)) continue; const h = l.replace(/^[#>*\-•■▶\s]+/, '').replace(/[[\]【】:：]/g, '').trim();
      if (!/[|｜]/.test(l) && h.length < 24) { const k = /^(컬러|색상?)(별)?\s*(사진\s*)?(나누기|분류|순서)/.test(h) ? 'cols' : /^디테일/.test(h) && !/\d/.test(h) ? 'det' : /^대표/.test(h) ? 'best' : /^(비슷|겹치|중복)/.test(h) ? 'dup' : null; if (k) { at = k; last = null; continue; } if (/^\s*(#|\[|【)/.test(l)) { at = null; continue; } } if (!at) continue;
      const parts = l.replace(/^[-•]\s*/, '').split(/\s*[|｜]\s*/).map(bare).filter(Boolean); if (!parts.length) continue;
      if (at === 'cols') { const m = /^(?:컬러|색상?|color)\s*(\d+)\s*[:：]?\s*(.*)$/i.exec(parts[0]), rest = m ? [m[2], ...parts.slice(1)].filter(Boolean) : parts; let list = rest.filter(onlyNums), name = rest.find(x => !onlyNums(x)) || ''; if (!list.length && name) { const q = /^(.*?)[\s:：(]+((?:사진\s*)?\d[\d\s,번~–-]*)\)?$/.exec(name); if (q) { name = q[1].trim(); list = [q[2]]; } } if (!m && !(last && list.length && !name)) continue; if (m) { const i = +m[1] - 1; if (i < 0 || i > 40) continue; last = P.cols[i] = P.cols[i] || { name: '', ids: [] }; if (name && !/^(영문 컬러 이름|이름 없음)$/.test(name)) last.name = name.slice(0, 40); } last.ids.push(...take(list.flatMap(nums))); }
      else if (at === 'dup') { const a = parts.filter(onlyNums).flatMap(nums).map(idOf).filter(Boolean), w = parts.find(x => !onlyNums(x)) || ''; if (a.length > 1) P.dup.push([[...new Set(a)], w.slice(0, 120)]); }
      else { const p = at === 'best' ? parts.filter((x, i) => i || !/^\d+\s*(위|순위|등|\)|\.)?$/.test(x) || parts.length < 3 && !/위|등/.test(x)) : parts; const k = p.findIndex(onlyNums), a = k >= 0 ? nums(p[k]) : nums((/(\d+)\s*번/.exec(l) || ['', ''])[1]), w = p.filter((x, i) => i !== k && !onlyNums(x)).join(' ').slice(0, 120); if (at === 'det') for (const id of take(a)) P.det.push([id, w]); else { const id = a.length && idOf(a[0]); if (id && P.best.length < 4 && !P.best.some(b => b[0] === id)) P.best.push([id, w]); } }
    }
    P.cols = Array.from(P.cols, c => c || { name: '', ids: [] }); P.names = snap.cols.map(c => c.name); P.asked = asked; P.some = P.cols.some(c => c.ids.length) || P.det.length > 0 || P.best.length > 0; return P;
  };
  // 상품에 놓기: 사진은 하나도 안 없어지고 두 번 안 들어감 (추천에 없던 것은 있던 컬러의 끝에, 이미 디테일에 있던 것은 그대로)
  AI.arrange = (doc, plan, oneDetail) => {
    const d = JSON.parse(JSON.stringify(doc)), inDet = new Set(d.detail.map(x => x.photo).filter(Boolean)), flowIds = d.flow.flatMap(f => f.t === 'photos' ? f.ids : []), can = new Set(flowIds.filter(id => !inDet.has(id))), done = new Set(), take = a => a.filter(id => can.has(id) && !done.has(id) && done.add(id));
    const segs = []; let cur = null; for (const f of d.flow) { if (f.t === 'color' || !cur) segs.push(cur = []); cur.push(f); } const named = segs.filter(s => s[0].t === 'color'), want = plan.cols.map(c => take(c.ids)), det = d.off.detail ? [] : plan.det.filter(([id]) => take([id]).length), left = flowIds.filter(id => !done.has(id));
    const rest = new Map(segs.map(s => [s, s.flatMap(f => f.t === 'photos' ? f.ids.filter(id => !done.has(id)) : [])]));
    // 물어본 때 있던 컬러는 이름(없으면 차례)으로, 새 컬러는 그 뒤에 차례로 → 두 번 적용해도 같음
    const names = plan.names || [], low = x => (x || '').trim().toLowerCase(); let extra = names.length; const seat = want.map((ids, i) => { if (i < names.length) { const k = low(names[i]) ? named.findIndex(s => low(s[0].name) === low(names[i])) : -1; return k >= 0 ? k : i; } return ids.length ? extra++ : -1; });
    want.forEach((ids, n) => { const i = seat[n]; if (i < 0) return; let s = named[i]; if (!s) { if (!ids.length) return; s = [{ t: 'color', name: '', hex: '' }, { t: 'photos', ids: [] }, { t: 'text', paras: [] }]; segs.push(s); named[i] = s; rest.set(s, []); } if (!(s[0].name || '').trim() && plan.cols[n].name) s[0].name = plan.cols[n].name.toUpperCase(); s.ids = [...(s.ids || []), ...ids]; });
    for (const s of segs) { const ids = [...(s.ids || []), ...rest.get(s)]; delete s.ids; let first = s.find(f => f.t === 'photos'); if (!first) { if (!ids.length) continue; first = { t: 'photos', ids: [] }; s.splice(s[0].t === 'color' ? 1 : 0, 0, first); } const many = s.filter(f => f.t === 'photos' && f !== first && f.ids.length); for (const f of many) s.splice(s.indexOf(f), 1); first.ids = ids; }
    d.flow = segs.flat(); for (const [id] of det) { const o = d.detail.find(x => !x.photo); if (o) o.photo = id; else d.detail.push(oneDetail(id)); }
    const live = new Set([...flowIds, ...inDet]), best = plan.best.map(b => b[0]).filter(id => live.has(id)); if (best.length) d.best = best.slice(0, 4); return { flow: d.flow, detail: d.detail, best: d.best, left, stay: [...inDet] };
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
