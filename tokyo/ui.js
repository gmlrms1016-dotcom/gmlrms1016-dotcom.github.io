// 화면 도우미 : 창 · 알림 · 하트 · 일본어 보여 주기 · 주소(#/…) 옮기기
import { ic } from './icons.js'; import * as X from './state.js'; import * as C from './core.js'; import { AREA } from './data/places.js';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const okUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
export const n0 = v => Math.round(v).toLocaleString('ko-KR'), won = v => n0(v) + '원', yen = v => '¥' + n0(v);
export const ACT = {}; export const act = o => Object.assign(ACT, o);
export const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
export const alone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
export const kakao = /KAKAOTALK/i.test(navigator.userAgent), inapp = kakao || /Instagram|FBAN|FBAV|Line\/|NAVER\(inapp/i.test(navigator.userAgent);
/* 주소 옮기기 */
export const route = () => { const m = /^#\/(\w+)(?:\/(.*))?$/.exec(location.hash); return m ? [m[1], m[2] || ''] : ['today', '']; };
let onGo = () => { }; export const setGo = f => { onGo = f; };
export function go(p, rep) { const u = '#/' + p; if (location.hash === u) return onGo(); history[rep ? 'replaceState' : 'pushState']({ k: 1 }, '', u); onGo(); }
export const back = d => { if (history.state?.k) history.back(); else go(d || 'today', 1); };
/* 아래에서 올라오는 창 */
const D = $('#sheet'); let onSave = null, onClose = null, y0 = 0, at = '', shutAt = -1e3;
export function sheet(title, html, o = {}) { const old = onClose; onClose = null; old?.(); D.innerHTML = `<div class="hd"><h2 id="sheett" tabindex="-1" autofocus>${title}</h2><button type="button" class="ib" data-do="shut" aria-label="닫기">${ic('close', 26)}</button></div><form class="bd" novalidate>${html}</form>`; onSave = o.save || null; if (!D.open) { y0 = scrollY; at = location.hash; D.showModal(); } else $('#sheett').focus({ preventScroll: true }); $('.bd', D).scrollTop = 0; onClose = o.close || null; o.ready?.($('.bd', D)); }
const fin = () => { const f = onClose; onClose = null; onSave = null; D.innerHTML = ''; if (location.hash === at && Math.abs(scrollY - y0) > 1) { const y = y0; scrollTo(0, y); setTimeout(() => { if (location.hash === at && !D.open) scrollTo(0, y); }, 350); } // 아이폰 자판이 뒤 화면을 밀어 올린 것을 되돌림
  f?.(); };
/* 알림이 떠 있거나 새로 뜨는 순간에 창이 닫히면 아이폰 사파리가 맨 위 시계 줄을 어두운 색으로 남겨 둠 → 닫는 동안만 감추고, 새 알림은 닫힌 바로 뒤(0.09초)에 */
export const shut = () => { if (D.open) { T.style.display = 'none'; setTimeout(() => { T.style.display = ''; }, 80); shutAt = performance.now(); D.close(); fin(); } };
D.addEventListener('close', () => { if (!D.open && D.innerHTML) fin(); }); // 뒤로 밀기 · Esc 로 닫힌 때
D.addEventListener('click', e => { if (e.target === D) shut(); });
D.addEventListener('submit', e => { e.preventDefault(); document.activeElement?.blur?.(); if (onSave) { const r = onSave(Object.fromEntries(new FormData(e.target)), e.target); if (r !== false) shut(); } });
export const ask = (t, text, yes, fn, bad) => sheet(t, `<p class="sub" style="margin-bottom:16px">${text}</p><div class="btns"><button type="button" class="btn" data-do="shut">그만두기</button><button class="btn ${bad ? 'bad' : 'p'}">${yes}</button></div>`, { save: () => { setTimeout(fn); } });
act({ shut, back: el => back(el.dataset.to), go: el => { shut(); go(el.dataset.to); } });
/* 짧은 알림 */
let tt = 0, t1 = 0; const T = $('#toast');
export function toast(msg, lab, fn, now) { clearTimeout(t1); if (!now && (D.open || performance.now() - shutAt < 80)) { t1 = setTimeout(toast, 90, msg, lab, fn, 1); return; } clearTimeout(tt); T.innerHTML = `<div><span>${msg}</span>${lab ? `<button type="button">${lab}</button>` : ''}</div>`; if (lab) $('button', T).onclick = () => { off(); fn(); }; const off = () => { try { T.hidePopover(); } catch { } T.innerHTML = ''; }; try { T.hidePopover(); } catch { } try { T.showPopover(); } catch { } tt = setTimeout(off, lab ? 6500 : 2800); }
/* 조각들 */
export const HEART = '<path class="l" d="M12 20.4 4.5 13a4.8 4.8 0 0 1 6.8-6.8l.7.7Z"/><path class="rr" d="M12 20.4 19.5 13a4.8 4.8 0 0 0-6.8-6.8l-.7.7Z"/><path class="o" d="M12 20.4 4.5 13a4.8 4.8 0 0 1 6.8-6.8l.7.7.7-.7a4.8 4.8 0 0 1 6.8 6.8Z" stroke-linejoin="round"/>';
export const heart = id => { const x = X.hearts(id), y = X.you(); return `<button type="button" class="ht ${x.a ? 'a' : ''} ${x.b ? 'b' : ''}" data-do="heart" data-id="${h(id)}" aria-pressed="${x[X.me()]}" aria-label="가고 싶어요${x[y] ? ` (${h(X.nm(y))}도 눌렀어요)` : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${HEART}</svg></button>`; };
export const who = w => `<i class="who ${w}"></i>`;
export const line = a => { const A = AREA[a]; return A ? `<span class="ln" style="--c:var(--${a})">${A[0]}</span>` : ''; };
export const top = (t, o = {}) => `<header class="top">${o.back ? `<button type="button" class="ib" data-do="back" data-to="${o.back}" aria-label="뒤로">${ic('back', 26)}</button>` : ''}<h1>${t}</h1>${o.right || ''}</header>`;
export const seg = (name, val, L) => `<div class="seg" role="group" data-seg="${name}"><input type="hidden" name="${name}" value="${h(val)}">${L.map(([v, t]) => `<button type="button" data-do="seg" data-v="${v}" aria-pressed="${v === val}">${t}</button>`).join('')}</div>`;
export const sw = (name, on, t, s) => `<button type="button" class="sw" role="switch" aria-checked="${!!on}" data-do="sw" data-name="${name}"><span>${t}${s ? `<small>${s}</small>` : ''}</span><i></i><input type="hidden" name="${name}" value="${on ? 1 : ''}"></button>`;
export const step = (name, v, st, mi, ma, fm) => `<div class="step" data-st="${st}" data-mi="${mi}" data-ma="${ma}" data-fm="${fm || ''}"><button type="button" data-do="step" data-d="-1" aria-label="줄이기">${ic('minus')}</button><output>${FM[fm || 'n'](v)}</output><button type="button" data-do="step" data-d="1" aria-label="늘리기">${ic('plus')}</button><input type="hidden" name="${name}" value="${v}"></div>`;
const FM = { n: v => v, dur: v => C.dur(+v), day: v => `${v}박 ${+v + 1}일` };
act({
  seg: el => { const g = el.closest('.seg'); g.querySelector('input').value = el.dataset.v; for (const b of $$('button', g)) b.setAttribute('aria-pressed', b === el); g.dispatchEvent(new Event('change', { bubbles: true })); },
  sw: el => { const v = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', v); $('input', el).value = v ? 1 : ''; el.dispatchEvent(new Event('change', { bubbles: true })); },
  step: el => { const s = el.closest('.step'), i = $('input', s), d = s.dataset, v = Math.min(+d.ma, Math.max(+d.mi, +i.value + el.dataset.d * d.st)); i.value = v; $('output', s).textContent = FM[d.fm || 'n'](v); s.dispatchEvent(new Event('change', { bubbles: true })); },
  copy: async el => { try { await navigator.clipboard.writeText(el.dataset.t); toast('복사했어요'); } catch { toast('복사하지 못했어요. 글자를 길게 눌러 복사해 주세요'); } },
});
/* 소리로 들려주기 · 크게 보여 주기 */
let jv = null; const pickV = () => { try { const V = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang)); jv = V.find(v => /O-ren|Kyoko|Hattori|Enhanced|Premium/i.test(v.name)) || V[0] || null; } catch { } }; try { pickV(); speechSynthesis.addEventListener?.('voiceschanged', pickV); } catch { }
export function say(t, slow) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/\n/g, ' ')); u.lang = 'ja-JP'; if (jv) u.voice = jv; u.rate = slow ? .7 : .92; u.onerror = e => { if (!/interrupted|canceled/.test(e.error)) toast('소리를 낼 수 없어요. 화면을 보여 주세요'); }; speechSynthesis.speak(u); return true; } catch { toast('이 폰에서는 소리를 낼 수 없어요'); return false; } }
let lockW = null; const W = $('#show'); W.addEventListener('close', () => { try { lockW?.release(); } catch { } lockW = null; try { speechSynthesis.cancel(); } catch { } });
export function showJa(o) { const L = o.ja.length, fs = L < 9 ? 3.6 : L < 16 ? 3 : L < 28 ? 2.4 : L < 50 ? 1.9 : 1.55; W.innerHTML = `<div style="display:flex;justify-content:space-between"><button type="button" class="btn s" data-do="flip">${ic('swap', 20)} 뒤집기</button><button type="button" class="ib" data-do="unshow" aria-label="닫기">${ic('close', 28)}</button></div><div class="t"><p class="ja" lang="ja" style="font-size:${fs}rem">${h(o.ja)}</p>${o.pr ? `<p class="ko">${h(o.pr)}</p>` : ''}<p class="ko">${h(o.ko)}</p></div><div class="btns"><button type="button" class="btn" data-do="say" data-slow="1" data-t="${h(o.say || o.ja)}">천천히</button><button type="button" class="btn p" data-do="say" data-t="${h(o.say || o.ja)}">${ic('sound')} 들려주기</button></div>`; if (!W.open) W.showModal(); navigator.wakeLock?.request('screen').then(l => { if (W.open) lockW = l; else l.release(); }).catch(() => 0); }
act({ say: el => say(el.dataset.t, el.dataset.slow), unshow: () => W.close(), flip: () => $('.t', W).classList.toggle('flip') });
/* 사진 크게 */
export function bigPic(url) { const p = $('#pic'); p.innerHTML = `<img src="${url}" alt="예약 사진">`; p.showModal(); } $('#pic').addEventListener('click', () => $('#pic').close());
/* 누르기 한 곳에서 받기 */
document.addEventListener('click', e => { const el = e.target.closest?.('[data-do]'); if (!el) return; const f = ACT[el.dataset.do]; if (f) { if (el.tagName !== 'A') e.preventDefault(); f(el, e); } });
export const A2HS = () => `<ol class="how"><li><div>사파리의 <b>공유</b> ${ic('share', 20)} 를 눌러요. 안 보이면 주소 칸 옆 <b>≡</b> 나 <b>…</b> 안에 있어요</div></li><li><div><b>홈 화면에 추가</b> ${ic('addhome', 20)} 를 골라요. 안 보이면 <b>더 보기</b> 를 눌러요</div></li><li><div>오른쪽 위 <b>추가</b> 를 누르고, 이제부터는 홈 화면의 <b>도쿄</b> 아이콘으로 열어요</div></li></ol>`;
