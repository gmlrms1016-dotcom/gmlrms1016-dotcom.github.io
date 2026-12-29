/* 상세페이지 그리기 엔진 — window.DetailEngine (라이브러리 없음 · 일반 script)
 *
 * 미리보기와 저장이 이 파일의 paint() 하나를 같이 씀 → 보이는 그대로 저장됨.
 * 디자인 값은 본보기 template.html 의 CSS 를 그대로 옮긴 것 (단위 = CSS px · 폭 860).
 *
 * 쓰는 순서
 *   const E = DetailEngine;
 *   const pool = new E.Photos(id => 사진Blob또는null);       // id → Blob | <img> | canvas | ImageBitmap | 주소 | null (Promise 도 됨)
 *   const L = await E.prepare(doc);                          // 글꼴을 받고 칸을 놓음. 글자를 고칠 때마다 다시 부르면 됨(받은 글꼴은 다시 안 받음)
 *   await E.render(canvas, L, pool, { scale, top, height }); // 그 부분만 그림. scale=화면 폭/860*devicePixelRatio · top/height 는 '그림 픽셀'
 *
 * E.prepare(doc, {guide}) → L 에 L.fonts = { ok, missing:[글꼴 이름…] } 이 붙음 (인터넷이 없으면 ok:false · 그래도 비슷한 글꼴로 그려짐)
 * E.layout(doc, {guide})  → 글꼴을 기다리지 않고 바로 놓기만 (쓰는 동안 빠르게 다시 그릴 때)
 *   guide:true = 빈칸 자리에 점선 상자와 안내 글을 넣음 (미리보기용). 저장할 때는 guide 없이 → 빈칸은 통째로 빠짐
 * L = { width:860, height, theme, blocks:[{key, i, j, y, h}], cuts:[{y, level}], ops:[…], photoIds:[…] }
 *   blocks = 칸 자리. key = hero | color | photo | text | detail | colors | fabric | size | gift | model | notice.
 *            flow 안의 것(color · photo · text)은 i = flow 번호, photo 는 j = ids 번호까지. detail 은 i = 몇 번째
 *            → 미리보기를 눌렀을 때 E.hit(L, y) 로 어느 칸인지 찾아 그 칸으로 데려가기에 씀
 *   cuts   = 자를 수 있는 자리. level 0 좋음 · 1 제목과 떨어짐 · 2 글 상자 안 문단 사이
 *   (캔버스는 화면에 붙어 있어야 맥에서 글자 굵기가 저장본과 같음 · 안 붙일 작은 그림은 E.hidden(w,h) 로 만들고 다 쓰면 remove())
 * E.paint(ctx, L, pool, {scale, top, height, width}) = 이미 불러온 사진만으로 바로 그림 (render 가 사진을 기다린 뒤 부름)
 * pool.need([id…]) 사진 불러오기 · pool.drop(id) 사진을 바꿨을 때 버리기 · pool.clear() 모두 버리기
 *
 * 글 규칙: 줄은 배열의 한 칸 = 한 줄. 넘치면 단어에서 줄을 바꿈. 안내(notice) 글에서 **글자** 는 굵게.
 * 디테일 하나 = {labels:[영문 제목 줄…], desc:[한글 설명 줄…], photo, pos:'top'|'bottom', side:''|'left'|'right'}  글이 사진의 어느 쪽인지. side 가 있으면 pos 보다 먼저
 * 사진 크기 photos[id].width: 860 이상 = 꽉 차게(그림자 없음), 그 아래 = 가운데 + 그림자. 비율은 w · h 로 정함.
 *   detail 사진은 최대 760(폭 700 이하로 정한 사진은 640), 컬러 카드 440, 6칸형 200, 선물 420 으로 고정.
 */
(function () {
  'use strict';
  const W = 860, BASE = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*([?#].*)?$/, '');

  /* ── 글꼴 ── a · d = 글꼴 파일에 적힌 위 · 아래 높이 (브라우저마다 같게 하려고 숫자로 적어 둠) */
  const SANS = 'Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  const FAM = {
    serif: { css: '"Detail Serif","Noto Serif KR","Apple SD Gothic Neo",AppleMyungjo,Batang,serif', a: .924, d: .287 },
    kserif: { css: '"Noto Serif KR",AppleMyungjo,Batang,serif', a: 1.151, d: .286 },
    sans: { css: SANS, a: 1950 / 2048, d: 494 / 2048 },
    tab: { css: '"Detail Tab",' + SANS, a: 1950 / 2048, d: 494 / 2048 }
  };
  const OWN = [['Detail Serif', 'serif-400i', '400', 'italic'], ['Detail Serif', 'serif-500', '500', 'normal'], ['Detail Serif', 'serif-600', '600', 'normal'], ['Detail Tab', 'tab-400', '400', 'normal'], ['Detail Tab', 'tab-700', '700', 'normal']];
  const LINKS = ['https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400&display=block', 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.min.css'];

  // 골라 쓰는 글꼴: 고른 것만 받음. 영문 글꼴을 앞에 두면 영문 · 숫자는 그 글꼴로, 한글은 저절로 한글 글꼴로 나옴 (한 줄에 섞여 있어도 글자마다)
  const G = q => 'https://fonts.googleapis.com/css2?family=' + q + '&display=block', JD = 'https://cdn.jsdelivr.net/gh/';
  const FONTS = {
    ko: {
      pretendard: { n: 'Pretendard', css: 'Pretendard', href: LINKS[1] }, noto: { n: 'Noto Sans KR', css: '"Noto Sans KR"', href: G('Noto+Sans+KR:wght@300..700') }, suit: { n: 'SUIT', css: '"SUIT Variable"', href: JD + 'sun-typeface/SUIT@2.0.5/fonts/variable/woff2/SUIT-Variable.css' },
      nanum: { n: '나눔명조', css: '"Nanum Myeongjo"', href: G('Nanum+Myeongjo:wght@400;700') }, maru: { n: '마루부리', css: '"Maru Buri"', href: JD + 'fonts-archive/MaruBuri@977eeff68d1d40bcef341f09c1f56cce1903bb8a/subsets/MaruBuri-dynamic-subset.css' }
    },
    en: {
      inter: { n: 'Inter', css: 'Inter', href: G('Inter:wght@300..700') }, montserrat: { n: 'Montserrat', css: 'Montserrat', href: G('Montserrat:wght@300..700') }, bodoni: { n: 'Bodoni Moda', css: '"Bodoni Moda"', href: G('Bodoni+Moda:wght@400..700') },
      cormorant: { n: 'Cormorant Garamond', css: '"Cormorant Garamond"', href: G('Cormorant+Garamond:wght@300..700') }, playfair: { n: 'Playfair Display', css: '"Playfair Display"', href: G('Playfair+Display:wght@400..700') }, dmsans: { n: 'DM Sans', css: '"DM Sans"', href: G('DM+Sans:wght@300..700') }
    }
  };
  const PICK = [...Object.values(FONTS.ko), ...Object.values(FONTS.en)], own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null;
  function famOf(base, ko, en) { // 자리 높이(a · d)는 원래 글꼴 것을 그대로 써서, 글꼴을 바꿔도 줄 자리가 안 흔들림
    if (base.includes('|')) { const o = base.split('|'); base = o[0]; ko = own(FONTS.ko, ko) ? ko : o[1]; en = own(FONTS.en, en) ? en : o[2]; }   // 디자인이 이미 고른 글꼴 위에 덧씀
    const K = own(FONTS.ko, ko), N = own(FONTS.en, en); if (!K && !N) return base; const key = base + '|' + (K ? ko : '') + '|' + (N ? en : ''); if (FAM[key]) return key;
    const B = FAM[base], list = []; if (N) list.push(N.css); else if (base === 'serif') list.push('"Detail Serif"'); else if (base === 'tab' && ko === 'pretendard') list.push('"Detail Tab"'); list.push(K ? K.css : /serif$/.test(base) ? '"Noto Serif KR"' : 'Pretendard'); const need = [...list]; list.push(...B.css.split(',').filter(x => !/Detail/.test(x) && !list.includes(x)));
    FAM[key] = { css: list.join(','), a: B.a, d: B.d, first: !!N || base === 'serif', need }; return key;   // need = 받을 글꼴 (나머지는 못 받았을 때 대신 쓰는 것)
  }
  /* ── 두 테마 ── 글자 모양: [글꼴, 굵기, 크기, 줄 높이 배수(0=보통), 자간 em, 색, 기울임, 뒤 자간도 폭에 넣기] */
  const S = (f, wt, px, lh, ls, c, it, trail) => ({ f, wt, px, lh, ls: ls * px, c, it: !!it, trail: !!trail });
  const THEME = {
    beige: {
      bg2: '#f5f1ea', ink: '#1f1b18', line: '#e2d9cc', gold: '#a8916f', bar: '#a8916f',
      heroFrame: 'rgba(168,145,111,.38)', cardFrame: 'rgba(168,145,111,.34)', diamond: true, ornW: 58,
      shPhoto: [26, 48, -30, 'rgba(40,30,20,.45)'], shDetail: [34, 64, -34, 'rgba(40,30,20,.42)'], shCard: [34, 64, -40, 'rgba(60,45,30,.4)'], shSw: [26, 48, -34, 'rgba(60,45,30,.4)'],
      dark: '#25211e', darkLine: 'rgba(232,225,215,.16)',
      tag: S('serif', 400, 27, 1.4, 0, '#7a6f64', 1), tagCaps: S('serif', 500, 17, 1.4, .3, '#7a6f64'),
      name: S('serif', 500, 60, 1.1, 0, '#1f1b18'), intro: S('kserif', 400, 18.5, 2.15, 0, '#3a332d'),
      chapter: S('serif', 500, 31, 0, .3, '#1f1b18'), note: S('sans', 400, 17, 2.05, 0, '#463e37'), dnote: S('sans', 400, 16.5, 1.95, 0, '#463e37'),
      sec: S('serif', 500, 46, 1.1, .34, '#1f1b18'), dlabel: S('serif', 600, 21, 1.6, .24, '#2b2622'),
      cname: S('serif', 500, 24, 0, .24, '#1f1b18'), sw: S('serif', 400, 20, 0, 0, '#1f1b18', 1),
      fabK: S('sans', 400, 14, 0, .14, '#7a6f64', 0, 1), fabV: S('sans', 600, 19.5, 0, 0, '#1f1b18'),
      sizeT: S('serif', 500, 34, 0, .2, '#1f1b18'), sizeFab: S('sans', 400, 16.5, 0, 0, '#3a332d'), em: S('serif', 600, 15, 0, .2, '#3a332d'), emPad: [13, 9],
      th: S('sans', 500, 15, 0, 0, '#4a423b'), td: S('serif', 500, 26, 0, 0, '#1f1b18'), sz: S('serif', 600, 26, 0, 0, '#a8916f'),
      star: S('sans', 400, 22, 0, 0, '#a8916f'), gift: S('kserif', 400, 20.5, 2.1, 0, '#2e2823'),
      modelT: S('serif', 500, 27, 0, .32, '#1f1b18'), modelK: S('sans', 400, 14.5, 0, .1, '#7a6f64', 0, 1), modelV: S('serif', 500, 31, 0, 0, '#1f1b18'),
      cmT: S('serif', 500, 27, 0, .32, '#1f1b18'), cmP: S('sans', 400, 18, 2.1, 0, '#463e37'), inK: S('sans', 500, 15.5, 1.8, 0, '#7a6f64'), inV: S('sans', 400, 16.5, 1.7, 0, '#3a332d'),
      nT: S('sans', 600, 15.5, 1.95, .02, '#ffffff'), nP: S('sans', 400, 15, 1.95, 0, '#cfc6ba'), nB: S('sans', 600, 15, 1.95, 0, '#ffffff')
    },
    gray: {
      bg2: '#f1f2f3', ink: '#15171a', line: '#dcdfe2', gold: '#9ea3a9', bar: '#15171a',
      heroFrame: 'rgba(21,23,26,.12)', cardFrame: 'rgba(21,23,26,.1)', diamond: false, ornW: 40,
      shPhoto: [26, 48, -30, 'rgba(15,20,25,.45)'], shDetail: [34, 64, -34, 'rgba(15,20,25,.42)'], shCard: [34, 64, -40, 'rgba(15,20,25,.38)'], shSw: [34, 64, -40, 'rgba(15,20,25,.38)'],
      dark: '#1c1e21', darkLine: 'rgba(230,232,234,.14)',
      tag: S('sans', 300, 19, 1.4, .04, '#80858b', 0, 1), tagCaps: S('sans', 400, 14, 1.4, .32, '#80858b'),
      name: S('sans', 600, 50, 1.18, -.025, '#15171a', 0, 1), intro: S('sans', 400, 17.5, 2, 0, '#3b3f44'),
      chapter: S('sans', 500, 22, 0, .34, '#15171a'), note: S('sans', 400, 16.5, 2.05, 0, '#43474c'), dnote: S('sans', 400, 16.5, 1.95, 0, '#43474c'),
      sec: S('sans', 300, 38, 1.1, .42, '#15171a'), dlabel: S('sans', 600, 15, 1.6, .26, '#15171a'),
      cname: S('sans', 500, 17, 0, .26, '#15171a'), sw: S('sans', 500, 15, 0, .04, '#15171a', 0, 1),
      fabK: S('sans', 400, 14, 0, .14, '#80858b', 0, 1), fabV: S('sans', 600, 19.5, 0, 0, '#15171a'),
      sizeT: S('sans', 300, 28, 0, .24, '#15171a'), sizeFab: S('sans', 400, 16.5, 0, 0, '#3b3f44'), em: S('sans', 600, 12, 0, .22, '#3b3f44'), emPad: [11, 8],
      th: S('sans', 500, 15, 0, 0, '#4b5056'), td: S('tab', 400, 21, 0, 0, '#15171a'), sz: S('tab', 700, 21, 0, 0, '#15171a'),
      star: S('sans', 400, 18, 0, 0, '#15171a'), gift: S('sans', 400, 19, 2.1, 0, '#2a2d31'),
      modelT: S('sans', 300, 22, 0, .36, '#15171a'), modelK: S('sans', 400, 14.5, 0, .1, '#80858b', 0, 1), modelV: S('sans', 400, 27, 0, -.01, '#15171a', 0, 1),
      cmT: S('sans', 300, 22, 0, .36, '#15171a'), cmP: S('sans', 400, 17.5, 2.1, 0, '#3b3f44'), inK: S('sans', 500, 15.5, 1.8, 0, '#80858b'), inV: S('sans', 400, 16.5, 1.7, 0, '#3b3f44'),
      nT: S('sans', 600, 15.5, 1.95, .02, '#ffffff'), nP: S('sans', 400, 15, 1.95, 0, '#b9bec3'), nB: S('sans', 600, 15, 1.95, 0, '#ffffff')
    }
  };

  /* ── 디자인 다섯 ── 위 두 테마에서 달라지는 것만 적음. 사진 그림자가 없고 모두 흰 바탕
   * bare = 연한 칸도 흰 바탕 · hero: 'plain' 이름만 | 'rule' 위에 굵은 선 · chap: 'plain' | 'left' | 'box' 컬러 제목 · card: 'plain' | 'line' | 'left' 설명 글 · secTop = 칸 제목 위 가는 선 */
  {
    const F = (b, ko, en) => famOf(b, ko, en), al = (st, a) => ({ ...st, al: a || 'left' }), kin = (base, o) => ({ ...THEME[base], shPhoto: 0, shDetail: 0, shCard: 0, shSw: 0, ...o }), pf = F('serif', 'pretendard', 'playfair'), mo = F('sans', 'pretendard', 'montserrat'), bo = F('serif', 'nanum', 'bodoni'), na = F('kserif', 'nanum'), ga = F('serif', 'nanum', 'cormorant');
    THEME.minimal = kin('gray', { bg2: '#f7f7f8', line: '#e6e8ea', bar: '', bare: true, hero: 'plain', chap: 'plain', card: 'plain', dark: '#f5f6f7', darkLine: '#e0e3e6',
      tag: S('sans', 400, 16, 1.5, 0, '#80858b'), tagCaps: S('sans', 500, 13, 1.5, .16, '#80858b'), name: S('sans', 600, 44, 1.25, -.02, '#15171a'), intro: S('sans', 400, 17, 2, 0, '#43474c'), chapter: S('sans', 600, 22, 0, .04, '#15171a'), sec: S('sans', 600, 28, 1.2, .04, '#15171a'), dlabel: S('sans', 600, 18, 1.6, .02, '#15171a'), cname: S('sans', 600, 17, 0, .04, '#15171a'),
      sizeT: S('sans', 600, 20, 0, .02, '#15171a'), modelT: S('sans', 600, 20, 0, .04, '#15171a'), modelV: S('sans', 500, 23, 0, 0, '#15171a'), cmT: S('sans', 600, 20, 0, .04, '#15171a'), nT: S('sans', 600, 15.5, 1.95, 0, '#15171a'), nP: S('sans', 400, 15, 1.95, 0, '#4b5056'), nB: S('sans', 600, 15, 1.95, 0, '#15171a') });
    THEME.magazine = kin('gray', { bg2: '#f4f2ef', gold: '#111111', bar: '#111111', bare: true, hero: 'rule', chap: 'left', card: 'plain', dark: '#111111',
      tag: al(S(pf, 400, 21, 1.4, 0, '#6b6b6b')), tagCaps: al(S('sans', 600, 13, 1.4, .24, '#111111')), name: al(S(pf, 700, 76, 1.06, -.01, '#111111')), intro: al(S('sans', 400, 17.5, 1.95, 0, '#333333')), chapter: S(pf, 600, 38, 0, 0, '#111111'), note: al(S('sans', 400, 17, 2, 0, '#333333')), dnote: S('sans', 400, 16.5, 1.9, 0, '#444444'), sec: al(S(pf, 700, 56, 1.1, -.01, '#111111')), dlabel: S(pf, 600, 24, 1.4, 0, '#111111'), cname: S(pf, 600, 24, 0, 0, '#111111'),
      sizeT: S(pf, 600, 28, 0, 0, '#111111'), modelT: S(pf, 600, 30, 0, 0, '#111111'), modelV: S(pf, 500, 27, 0, 0, '#111111'), cmT: S(pf, 600, 30, 0, 0, '#111111') });
    THEME.editorial = kin('beige', { bg2: '#f3f2ee', ink: '#22241f', line: '#d9d8d1', gold: '#7c7f72', bar: '', cardFrame: '', heroFrame: '', diamond: false, hero: 'plain', chap: 'left', card: 'left', secTop: true, dark: '#2b2d28', darkLine: 'rgba(243,242,238,.18)',
      tag: al(S(ga, 400, 24, 1.4, 0, '#7c7f72')), tagCaps: al(S('sans', 500, 13, 1.4, .3, '#7c7f72')), name: al(S(ga, 400, 74, 1.05, -.01, '#22241f')), intro: al(S(na, 400, 18, 2.1, 0, '#3d4038')), chapter: S(ga, 400, 40, 0, .02, '#22241f'), note: al(S(na, 400, 17, 2.1, 0, '#3d4038')), dnote: S(na, 400, 16, 2, 0, '#3d4038'), sec: al(S('sans', 500, 15, 1.4, .3, '#22241f')), dlabel: S(ga, 500, 26, 1.4, 0, '#22241f'), cname: S(ga, 500, 27, 0, .02, '#22241f'), gift: S(na, 400, 19, 2.1, 0, '#22241f'),
      sizeT: S(ga, 500, 30, 0, .02, '#22241f'), modelT: S('sans', 500, 15, 0, .3, '#22241f'), cmT: S('sans', 500, 15, 0, .3, '#22241f'), cmP: S(na, 400, 18, 2.1, 0, '#3d4038') });
    THEME.chic = kin('gray', { bg2: '#ededee', ink: '#0c0c0d', gold: '#0c0c0d', bar: '#0c0c0d', cardFrame: '', hero: 'rule', chap: 'box', card: 'line', dark: '#0c0c0d',
      tag: S(mo, 400, 16, 1.4, .04, '#5c5f63'), tagCaps: S(mo, 600, 13, 1.4, .3, '#0c0c0d'), name: S(mo, 700, 54, 1.12, -.01, '#0c0c0d'), intro: S('sans', 500, 17, 2, 0, '#2e3033'), chapter: S(mo, 600, 21, 0, .16, '#ffffff'), note: S('sans', 400, 16.5, 2, 0, '#2e3033'), sec: S(mo, 700, 34, 1.1, .1, '#0c0c0d'), dlabel: S(mo, 600, 17, 1.6, .08, '#0c0c0d'), cname: S(mo, 600, 17, 0, .12, '#0c0c0d'),
      sizeT: S(mo, 600, 22, 0, .08, '#0c0c0d'), modelT: S(mo, 700, 22, 0, .1, '#0c0c0d'), modelV: S(mo, 500, 24, 0, 0, '#0c0c0d'), cmT: S(mo, 700, 22, 0, .1, '#0c0c0d') });
    THEME.premium = kin('beige', { bg2: '#f8f4ec', gold: '#b08d57', bar: '#b08d57', line: '#e6dcc9', heroFrame: 'rgba(176,141,87,.6)', heroFrame2: 'rgba(176,141,87,.35)', cardFrame: 'rgba(176,141,87,.5)', dark: '#1d1a16', darkLine: 'rgba(230,207,159,.24)',
      tag: S(na, 400, 18, 1.6, .02, '#8a7758'), tagCaps: S(bo, 500, 15, 1.4, .34, '#8a7758'), name: S(bo, 500, 60, 1.14, .01, '#1d1a16'), intro: S(na, 400, 18, 2.15, 0, '#3f382d'), chapter: S(bo, 500, 28, 0, .2, '#1d1a16'), note: S(na, 400, 16.5, 2.15, 0, '#3f382d'), dnote: S(na, 400, 16, 2.05, 0, '#3f382d'), sec: S(bo, 500, 40, 1.1, .16, '#1d1a16'), dlabel: S(bo, 500, 21, 1.6, .1, '#1d1a16'), cname: S(bo, 500, 22, 0, .14, '#1d1a16'), gift: S(na, 400, 19.5, 2.1, 0, '#2e2823'),
      sizeT: S(bo, 500, 28, 0, .1, '#1d1a16'), modelT: S(bo, 500, 24, 0, .16, '#1d1a16'), modelV: S(bo, 500, 26, 0, 0, '#1d1a16'), cmT: S(bo, 500, 24, 0, .16, '#1d1a16'), cmP: S(na, 400, 17.5, 2.1, 0, '#3f382d'), nT: S('sans', 600, 15.5, 1.95, .02, '#e6cf9f') });
  }
  // 어느 칸이 어느 디자인인지: doc.style = { all, by:{칸:디자인} } (없으면 doc.theme)
  const styleOf = (doc, k) => { const s = obj(obj(doc).style), a = obj(s.by)[k]; return own(THEME, a) ? a : own(THEME, s.all) ? s.all : obj(doc).theme === 'gray' ? 'gray' : 'beige'; };
  /* 배치: doc.lay = { flow, detail, colors, view } · 없으면 원래대로. top 사진 위 · bottom 아래 · left · right · two · three 나란히 · asym 크고 작게 · full 꽉 차게 */
  const LAYS = ['top', 'bottom', 'left', 'right', 'two', 'three', 'asym', 'full'], LAY = { flow: LAYS, detail: LAYS, colors: LAYS, view: ['two', 'three', 'asym', 'full'] };

  /* ── 글자 고치기 ── doc.type = { all:{…}, name:{…}, … } 안 고친 것은 원래 모양 그대로 (새로 만들지도 않음)
   * 하나 = { ko, en: 글꼴 이름표 · k: 크기 배수 · wt: 굵기 · hex: 색 · ls: 자간에 더할 em · lh: 줄 간격 배수 · al: 'left'|'center'|'right' } */
  const GROUP = { name: ['name'], tag: ['tag', 'tagCaps'], intro: ['intro'], chapter: ['chapter'], note: ['note'], sec: ['sec'], dlabel: ['dlabel'], dnote: ['dnote'], cname: ['cname', 'sw'], fab: ['fabK', 'fabV'], size: ['sizeT', 'sizeFab', 'em', 'th', 'td', 'sz'], gift: ['gift'], comment: ['cmT', 'cmP'], info: ['inK', 'inV'], model: ['modelT', 'modelK', 'modelV'], notice: ['nT', 'nP', 'nB'] };
  const ALIGN = ['name', 'tag', 'intro', 'note', 'sec', 'dlabel', 'dnote', 'gift', 'comment'];
  function typed(t, type) {
    type = obj(type); const all = obj(type.all), out = { ...t }; let any = false;
    for (const [g, keys] of Object.entries(GROUP)) {
      const me = obj(type[g]), v = k => me[k] !== undefined && me[k] !== '' ? me[k] : g === 'notice' && k === 'hex' ? undefined : all[k], num = (k, a, b) => Number.isFinite(v(k)) ? Math.max(a, Math.min(b, v(k))) : 0;   // 전체 색은 어두운 안내 칸에는 안 씀 (안 보이게 됨)
      const k = num('k', .5, 2.2), wt = num('wt', 100, 900), ls = num('ls', -.2, 1), lh = num('lh', .5, 3), c = hexOf(v('hex')), al = ALIGN.includes(g) && /^(left|center|right)$/.test(v('al')) ? v('al') : '', ko = v('ko'), en = v('en'); if (!own(FONTS.ko, ko) && !own(FONTS.en, en) && !k && !wt && !ls && !lh && !c && !al) continue; any = true;
      for (const n of keys) {
        const { m, ...st } = t[n], F = FAM[st.f], em = st.px ? st.ls / st.px : 0; st.f = famOf(st.f, ko, en); if (own(FONTS.en, en)) st.it = false; if (k) st.px = Math.round(st.px * k * 4) / 4; st.ls = (em + ls) * st.px; if (Math.abs(st.ls) < 1e-9) st.ls = 0;
        if (lh) st.lh = (st.lh || F.a + F.d) * lh; if (wt) st.wt = n === 'nB' ? Math.max(600, wt) : wt; if (c) st.c = c; if (al) st.al = al; out[n] = st;
      }
    }
    return any ? out : t;
  }

  /* ── 글자 재기 ── 늘 2배 크기로 재서 반으로 나눔 (화면 크기가 달라도 줄바꿈이 같게) */
  const mctx = document.createElement('canvas').getContext('2d'); mctx.textRendering = 'optimizeLegibility';   // 이게 없으면 크롬이 명조 한글의 띄어쓰기를 좁게 잼 (본보기와 6px 차이)
  let mcache = new Map(), scache = new Map();
  const forget = () => { mcache = new Map(); scache = new Map(); };
  const fontOf = (st, k) => (st.it ? 'italic ' : '') + st.wt + ' ' + st.px * (k || 1) + 'px ' + FAM[st.f].css;
  function mw(st, s) {
    const f = fontOf(st, 2), k = f + '\n' + s; let v = mcache.get(k);
    if (v === undefined) { if (mctx.font !== f) mctx.font = f; v = mctx.measureText(s).width / 2; if (mcache.size > 20000) mcache.clear(); mcache.set(k, v); }
    return v;
  }
  const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;
  const LIGA = /^(TT|Th|f[bfhijklt]|g[gy])$/;   // 붙은 글자(TT · ff …)는 자간이 있으면 따로 써야 함
  const chars = s => SEG ? Array.from(SEG.segment(s), x => x.segment) : Array.from(s);
  // 자간이 있는 글: 한 글자씩의 자리 (글자쌍 간격 kerning 은 살림)
  function spread(st, s) {
    const key = fontOf(st) + '\n' + st.ls + '\n' + s; let r = scache.get(key); if (r) return r;
    const g = chars(s), xs = []; let x = 0;
    g.forEach((c, i) => {
      if (i) { const k = c === ' ' || g[i - 1] === ' ' ? 0 : mw(st, g[i - 1] + c) - mw(st, g[i - 1]) - mw(st, c); x += (Math.abs(k) < st.px * .2 && !LIGA.test(g[i - 1] + c) ? k : 0) + st.ls; }
      xs.push(x); x += mw(st, c);
    });
    r = { g, xs, w: x }; if (scache.size > 5000) scache.clear(); scache.set(key, r); return r;
  }
  const width = (st, s) => !s ? 0 : st.ls ? spread(st, s).w : mw(st, s);      // 눈에 보이는 폭 (맨 뒤 자간 빼고)
  const full = (st, s) => width(st, s) + (s && st.trail ? st.ls : 0);
  function met(st) { // 줄 높이 · 글자 밑줄 자리 (크롬이 2배 화면에서 반올림하는 방식 그대로)
    if (st.m) return st.m; const F = FAM[st.f], a = Math.round(F.a * st.px * 2), d = Math.round(F.d * st.px * 2);
    const lh = st.lh ? Math.floor(st.px * 2 * st.lh * 64 + 1e-6) / 64 : a + d;
    return st.m = { lh: lh / 2, base: (Math.floor((lh - a - d) / 2) + a) / 2 };
  }
  const smaller = (st, k) => ({ ...st, px: st.px * k, ls: st.ls * k, m: { lh: met(st).lh, base: met(st).base - st.px * (1 - k) * .33 } });   // 줄 높이는 그대로 두고 글자만 작게
  function fit(st, s, max) { const w = full(st, s); return w <= max ? st : smaller(st, Math.max(.25, max / w)); }

  /* ── 글 다듬기 ── 무엇이 들어와도 글자로만 다룸 */
  const str = v => v == null || typeof v === 'object' ? '' : String(v).replace(/[\s\u200b]+/g, ' ').trim();
  function lines(v) { // 줄 배열 (앞뒤 빈 줄은 버리고 가운데 빈 줄은 살림)
    const a = (Array.isArray(v) ? v : [v]).flatMap(x => x == null || typeof x === 'object' ? [''] : String(x).split(/\r?\n/)).map(str);
    while (a.length && !a[0]) a.shift(); while (a.length && !a[a.length - 1]) a.pop(); return a;
  }
  const arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const hexOf = v => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : '';   // 안 고른 색은 빈 글 → 동그라미를 안 그림
  function wrap(st, s, max) { // 단어에서 줄 바꿈 · 한 단어가 너무 길면 - / 뒤, 그것도 없으면 글자에서
    if (width(st, s) <= max) return [s]; const out = []; let cur = '';
    for (let w of s.split(' ')) {
      const t = cur ? cur + ' ' + w : w; if (width(st, t) <= max) { cur = t; continue; }
      if (cur) out.push(cur); cur = '';
      while (width(st, w) > max) {
        const g = chars(w); let n = 1, x = 0; while (n < g.length && width(st, g.slice(0, n + 1).join('')) <= max) n++;
        for (let i = n; i > n / 2; i--) if (/[-/,·_]/.test(g[i - 1])) { x = i; break; }
        out.push(g.slice(0, x || n).join('')); w = g.slice(x || n).join(''); if (!w) break;
      }
      cur = w;
    }
    if (cur) out.push(cur); return out;
  }
  const wrapAll = (st, a, max) => a.flatMap(s => s ? wrap(st, s, max) : ['']);
  function balance(st, a, max) { // text-wrap: balance — 줄 수가 늘지 않는 가장 좁은 폭
    const n = wrapAll(st, a, max).length; if (n === a.length) return a; let lo = max / 4, hi = max;
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2, r = wrapAll(st, a, m); r.length <= n && r.every(s => width(st, s) <= m) ? hi = m : lo = m; }
    return wrapAll(st, a, hi);
  }

  /* ── 칸 순서 ── doc.order = 칸 이름표들 (비었으면 아래 순서). 빠진 칸은 원래 자기 앞 칸 뒤에 끼움
   * doc.look = { photo: 사진 사이 px · sec: 칸 사이 배수 · side: 좌우 여백 px · bg:{hex} 바탕 · soft:{hex} 연한 칸 }  없으면 원래대로 */
  const CELL = ['hero', 'intro', 'comment', 'flow', 'detail', 'colors', 'fabric', 'view', 'size', 'info', 'gift', 'model', 'notice'];
  function orderOf(list) { const a = [...new Set(arr(list).filter(k => CELL.includes(k)))]; CELL.forEach((k, i) => { if (a.includes(k)) return; const p = a.indexOf(CELL[i - 1]); a.splice(p + 1, 0, k); }); return a; }

  /* ── 칸 놓기 ── 결과는 그릴 것 목록(ops) */
  function layout(doc, opt) {
    doc = obj(doc); const guide = !!(opt && opt.guide), theme = styleOf(doc), K = obj(doc.look), P = obj(doc.photos), soft = hexOf(obj(K.soft).hex), made = {}, dress = k => { const n = styleOf(doc, k); if (!made[n]) { const x = typed(THEME[n], doc.type); made[n] = soft ? { ...x, bg2: soft, bare: false } : x; } return made[n]; }; let t = dress('');
    const layOf = k => { const v = obj(doc.lay)[k]; return LAY[k].includes(v) ? v : ''; };
    const lim = (v, a, b, z) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : z, kSec = lim(K.sec, .3, 2, 1), sp = v => kSec === 1 ? v : Math.round(v * kSec), gPhoto = lim(K.photo, 0, 120, 16), wide = W - 2 * lim(K.side, 0, 160, 0), off = obj(doc.off), DO = {};
    const ops = [], blocks = [], cuts = []; let y = 0, prev = '';
    const rect = (x, y, w, h, c) => c && ops.push({ k: 'rect', x, y, w, h, c }), under = (top, own) => { if (!t.bare) rect(0, top, W, y - top, t.bg2); ops.push(...own); };
    const frame = (x, y, w, h, c) => c && ops.push({ k: 'frame', x, y, w, h, c });
    const shade = (x, y, w, h, sh) => sh && ops.push({ k: 'shadow', x, y, w, h, sh });
    const text = (st, s, x, top) => { if (s) ops.push({ k: 'text', st, s, x, y: top + met(st).base }); };
    const side = (st, w, cx, box) => !box || !st.al || st.al === 'center' ? cx - w / 2 : st.al === 'left' ? cx - box / 2 : cx + box / 2 - w;   // box = 왼쪽 · 오른쪽으로 붙일 때의 폭
    const center = (st, s, cx, top, box) => text(st, s, side(st, full(st, s), cx, box), top);
    const para = (st, a, cx, top, box) => { a.forEach((s, i) => center(st, s, cx, top + i * met(st).lh, box)); return a.length * met(st).lh; };
    const chip = (x, y, d, c) => ops.push({ k: 'chip', x, y, d, c: hexOf(c), ring: hexOf(c) ? t.line : t.gold }), dot = c => !!hexOf(c) || guide;   // 색을 안 골랐으면 guide 일 때만 점선 동그라미
    const cut = (y, level) => cuts.push({ y, level: level || 0 });
    const block = (key, y, h, i, j, x, w) => blocks.push(w ? { key, i, j, y, h, x, w } : { key, i, j, y, h });   // x · w 는 나란히 놓은 사진만
    const has = id => { const p = id != null && Object.prototype.hasOwnProperty.call(P, id) && P[id]; return !!p && p.w > 0 && p.h > 0; };
    const high = (id, w) => Math.floor(P[id].h * w / P[id].w * 128 + 1e-6) / 128;   // 크롬과 같은 단위로 내림 (쌓이면 1픽셀씩 밀림)
    // 사진 (없으면 guide 일 때만 빈 상자) → 높이
    const pic = (id, x, y, w, o) => {
      o = o || {}; const ok = has(id); if (!ok && !guide) return 0; const h = ok ? high(id, w) : w * (o.ratio || 1.25);
      if (ok) { if (o.sh) shade(x, y, w, h, o.sh); ops.push({ k: 'img', id, x, y, w, h, blend: o.blend }); }
      else { ops.push({ k: 'hole', x, y, w, h, c: t.gold }); center(t.modelK, '사진 자리', x + w / 2, y + h / 2 - 9); }
      return h;
    };
    const secTitle = s => { if (t.secTop) { rect(70, y, 720, 1, t.ink); y += 24; } center(t.sec, s, W / 2, y, 720); y += met(t.sec).lh + 24; rect(side(t.sec, 40, W / 2, 720), y, 40, 1, t.bar); y += 1 + 84; };
    const ghost = (a, s) => a.length || !guide ? a : [s];
    const faint = (on, fn) => { const n = ops.length, r = fn(); if (on) for (let i = n; i < ops.length; i++) ops[i].dim = 1; return r; };   // 아직 안 적은 자리의 안내 글은 연하게 (미리보기에서만)

    // 첫 화면
    DO.hero = withIntro => {
      const top = y, st = doc.tagCaps ? t.tagCaps : t.tag, at = ops.length; if (y) cut(y); y += sp(118); if (t.hero === 'rule') { rect(70, y, 720, 5, t.ink); y += 5 + 54; } else if (!t.hero) { rect(W / 2 - .5, y, 1, 66, t.gold); y += 66 + 42; }
      const tag = wrapAll(st, lines(doc.tag), 720), name = balance(t.name, ghost(lines(doc.name), '상품 이름'), 720), intro = withIntro ? wrapAll(t.intro, ghost(lines(doc.intro), '소개 글'), 720) : [];
      if (tag.length) { y += para(st, tag, W / 2, y, 720); if (name.length) y += 22; }
      y += faint(!lines(doc.name).length, () => para(t.name, name, W / 2, y, 720));
      if (intro.length) {
        y += t.hero ? 30 : 46;
        if (t.hero) y -= 42; else if (t.diamond) { const x = side(t.intro, 151, W / 2, 720); rect(x, y + 3, 58, 1, t.gold); ops.push({ k: 'diamond', x: x + 72, y, d: 7, c: t.gold }); rect(x + 93, y + 3, 58, 1, t.gold); y += 7; } else { rect(side(t.intro, 40, W / 2, 720), y, 40, 1, t.ink); y += 1; }
        y += 42; y += faint(!lines(doc.intro).length, () => para(t.intro, intro, W / 2, y, 720));
      }
      y += sp(124); const back = ops.splice(at); under(top, []); if (!t.hero) { frame(26, top + 26, W - 52, y - top - 52, t.heroFrame); frame(34, top + 34, W - 68, y - top - 68, t.heroFrame2); } ops.push(...back);
      block('hero', top, y - top); prev = 'hero';
    };
    // 소개 글을 상품 이름과 떼어 놓았을 때
    DO.intro = () => {
      const own = lines(doc.intro), a = wrapAll(t.intro, ghost(own, '소개 글'), 720); if (!a.length) return; const top = y, at = ops.length; cut(y); y += sp(110); rect(side(t.intro, 40, W / 2, 720), y, 40, 1, t.bar); y += 1 + 42; y += faint(!own.length, () => para(t.intro, a, W / 2, y, 720)); y += sp(110);
      under(top, ops.splice(at)); block('intro', top, y - top);
    };
    DO.comment = () => {
      const C = obj(doc.comment), own = lines(C.lines), a = wrapAll(t.cmP, ghost(own, '코멘트'), 640); if (!C.on || !a.length) return; const top = y; cut(y); y += sp(140); center(t.cmT, 'COMMENT', W / 2, y, 640); y += met(t.cmT).lh + 40; y += faint(!own.length, () => para(t.cmP, a, W / 2, y, 640)); y += sp(140); block('comment', top, y - top);
    };
    // PRODUCT VIEW: 사진 두 장씩 나란히 (마지막 한 장이 남으면 크게)
    DO.view = () => {
      const V = obj(doc.view), ids = arr(V.ids).filter(has); if (!V.on || !ids.length && !guide) return; const top = y, g = gPhoto, w = Math.min(760, wide); cut(y); y += sp(160); secTitle('PRODUCT VIEW'); if (!ids.length) ids.push(null, null); const x0 = (W - w) / 2, cw = (w - g) / 2, lay = layOf('view');
      if (lay === 'full') ids.forEach((id, i) => { if (i) y += Number.isFinite(K.photo) ? g : 0; cut(y, i ? 0 : 1); y += pic(id, 0, y, W); }); else if (lay) gridOf(ids.map(id => ({ id })), lay, w, g); else for (let i = 0; i < ids.length; i += 2) { if (i) y += g; cut(y, i ? 0 : 1); y += i + 1 < ids.length ? Math.max(pic(ids[i], x0, y, cw), pic(ids[i + 1], x0 + cw + g, y, cw)) : pic(ids[i], x0, y, w); } y += sp(140); block('view', top, y - top);
    };
    DO.info = () => {
      const I = obj(doc.info), rows = arr(I.rows).map(r => [str(arr(r)[0]), str(arr(r)[1])]).filter(r => r[1]); if (!I.on || !rows.length) return; const top = y; cut(y); y += sp(160); secTitle('PRODUCT INFO'); rect(70, y, 720, 1, t.ink); y += 1;
      rows.forEach(([k, v], i) => { if (i) cut(y, 2); const a = k ? wrap(t.inK, k, 170) : [], b = wrap(t.inV, v, 490), ka = met(t.inK).lh, va = met(t.inV).lh, h = Math.max(a.length * ka, b.length * va); a.forEach((s, n) => text(t.inK, s, 90, y + 20 + n * ka)); b.forEach((s, n) => text(t.inV, s, 280, y + 20 + n * va)); y += h + 40; rect(70, y, 720, 1, t.line); y += 1; }); y += sp(140); block('info', top, y - top);
    };

    /* ── 나란히 놓기 ── 사진을 안 자르고, 한 줄의 폭을 나눠서 높이를 맞춤. o = { id, key, i, j, cap(가운데 x, y, 폭) → 글 높이 } */
    const tall = o => has(o.id) ? P[o.id].h / P[o.id].w : 1.25, share = (a, w) => { const sum = a.reduce((n, o) => n + 1 / tall(o), 0), ws = a.map(o => w / tall(o) / sum); return Math.min(...ws) < .6 * w / a.length ? a.map(() => w / a.length) : ws; };
    const tile = (o, x, y, w) => { const h = pic(o.id, x, y, w); if (o.key) block(o.key, y, h, o.i, o.j, x, w); return h; };
    const lineUp = (a, x0, w, g) => { let x = x0, most = 0; const ws = share(a, w - g * (a.length - 1)), hs = a.map((o, n) => { const h = tile(o, x, y, ws[n]), r = [x + ws[n] / 2, ws[n], h]; x += ws[n] + g; return r; }), top = Math.max(...hs.map(r => r[2])); a.forEach((o, n) => { if (o.cap) most = Math.max(most, o.cap(hs[n][0], y + top + 24, hs[n][1]) + 24); }); y += top + most; };
    const gridOf = (list, mode, w, g, words) => { // 두 장씩 · 세 장씩 · 크고 작게
      const x0 = (W - w) / 2, a = list.slice(), gy = words ? 64 : g; let n = 0; if (!a.length) return;
      while (a.length) {
        if (n) y += gy; cut(y, n ? 0 : 1);
        if (mode === 'asym' && a.length > 2 && !words) { // 큰 것 하나 + 작은 것 둘 (줄마다 좌우를 바꿈)
          const [A, B, C] = a.splice(0, 3), r = tall(B) + tall(C), wl = ((w - g) * r + g) / (tall(A) + r), wr = w - g - wl; if (wl < w * .42 || wl > w * .8) lineUp([A, B, C], x0, w, g); else { const xl = n % 2 ? x0 + wr + g : x0, xr = n % 2 ? x0 : x0 + wl + g, h = tile(A, xl, y, wl), hb = tile(B, xr, y, wr); tile(C, xr, y + hb + g, wr); y += h; }
        } else { let k = mode === 'three' ? 3 : 2; if (k === 3 && a.length === 4) k = 2; const row = a.splice(0, k); if (row.length === 1 && (words || n)) { const one = words ? Math.min(w, 440) : w; lineUp(row, (W - one) / 2, one, g); } else lineUp(row, x0, w, g); }
        n++;
      }
    };
    const zig = (lay, n) => lay === 'asym' ? n % 2 ? 'right' : 'left' : lay;   // 비대칭 = 줄마다 사진 자리를 바꿈

    // 컬러 제목 · 사진 묶음 · 설명 글 (자유 순서)
    DO.flow = () => { const lay = layOf('flow'); lay ? flowBy(lay) : arr(doc.flow).forEach((f, i) => one(f, i)); };
    // 배치를 골랐을 때: 컬러 하나마다 사진과 글을 모아서 놓음
    const flowBy = lay => {
      const G = []; arr(doc.flow).forEach((f, i) => { f = obj(f); if (f.t === 'color' || !G.length) G.push({ c: null, ph: [], tx: [], n: 0 }); const g = G[G.length - 1]; if (f.t === 'color') g.c = [f, i]; else if (f.t === 'text') g.tx.push([f, i]); else if (f.t === 'photos') { g.n++; g.at = g.at === undefined ? i : g.at; arr(f.ids).forEach((id, j) => { if (has(id)) g.ph.push({ id, key: 'photo', i, j }); }); } });
      const w = Math.min(760, wide);
      for (const g of G) {
        if (g.c) one(...g.c); if (!g.ph.length && guide && g.n) g.ph.push({ id: null, key: 'photo', i: g.at, j: 0 });
        const words = () => g.tx.forEach(x => one(...x, true)), stack = full => g.ph.forEach((o, n) => { if (n) y += full && !Number.isFinite(K.photo) ? 0 : gPhoto; cut(y, n || prev !== 'color' ? 0 : 1); const p = has(o.id) ? P[o.id] : {}, iw = full ? W : Math.min(wide, Math.max(80, Math.min(W, +p.width || W))); y += tile(o, (W - iw) / 2, y, iw); prev = 'photos'; });
        if (lay === 'bottom') { words(); if (g.tx.length && g.ph.length) y += 30; stack(); }
        else if (lay === 'top' || lay === 'full') { stack(lay === 'full'); words(); }
        else if (lay === 'left' || lay === 'right') { // 첫 사진 옆에 글, 나머지는 아래에 두 장씩
          const [first, ...rest] = g.ph, ps = g.tx.flatMap(([f, i]) => arr(f.paras).map(lines).filter(a => a.length).map(a => [a, i])); if (!first || !ps.length) { gridOf(g.ph, 'two', w, gPhoto); if (g.ph.length) prev = 'photos'; words(); continue; }
          cut(y, 1); const pw = Math.round(w * .6), tw = w - pw - 40, x0 = (W - w) / 2, px = lay === 'left' ? x0 : x0 + tw + 40, tx = lay === 'left' ? x0 + pw + 40 : x0, st = { ...t.note, al: t.note.al || 'left' }, lh = met(st).lh, as = ps.map(([a]) => wrapAll(st, a, tw)), th = as.reduce((n, a) => n + a.length * lh, 0) + 28 * (as.length - 1), ph = (has(first.id) ? high(first.id, pw) : pw * 1.25), h = Math.max(ph, th); tile(first, px, y + (h - ph) / 2, pw);
          let yy = y + (h - th) / 2; block('text', yy, th, ps[0][1], undefined, tx, tw); as.forEach((a, n) => { if (n) yy += 28; yy += para(st, a, tx + tw / 2, yy, tw); }); y += h; if (rest.length) { y += gPhoto; gridOf(rest, 'two', w, gPhoto); } prev = 'photos';
        } else { gridOf(g.ph, lay, w, gPhoto); if (g.ph.length) prev = 'photos'; words(); }
      }
    };
    const one = (f, i, laid) => {
      f = obj(f); const top = y;
      if (f.t === 'color') {
        const s = str(f.name) || (guide ? 'COLOR' : ''); if (!s) return; const st = fit(t.chapter, s, 600), w = width(st, s), m = met(st); cut(y); y += sp(prev === 'text' ? 120 : 124);
        if (t.chap) { // 선 없이: 가운데 · 왼쪽 · 검은 상자
          const c = dot(f.hex), d = c ? 18 + 18 : 0, box = t.chap === 'box', lf = t.chap === 'left', x = lf ? 70 : W / 2 - (w + (box ? 0 : d)) / 2; if (lf) { rect(70, y, 720, 1, t.line); y += 28; } if (box) { if (c) { chip(421, y, 18, f.hex); y += 48; } rect(x - 30, y - 14, w + 60, m.lh + 28, t.ink); } else if (c) chip(x + 4, y + (m.lh - 18) / 2, 18, f.hex);
          faint(!str(f.name), () => text(st, s, x + (box ? 0 : d), y)); y += m.lh + (box ? 60 : 40); block('color', top, y - top, i); prev = 'color'; return;
        }
        if (dot(f.hex)) { chip(421, y, 18, f.hex); y += 48; } const x = W / 2 - w / 2 - 96, by = y + (m.lh - 1) / 2; rect(x, by, 72, 1, t.line); faint(!str(f.name), () => text(st, s, x + 96, y)); rect(x + 96 + w + 24, by, 72, 1, t.line); y += m.lh + 62;
        block('color', top, y - top, i); prev = 'color';
      } else if (f.t === 'photos') {
        const ids = arr(f.ids).map((id, j) => [id, j]).filter(x => has(x[0])); if (!ids.length && guide) ids.push([null, 0]);
        ids.forEach(([id, j], n) => {
          if (n || prev === 'photos') y += gPhoto; cut(y, prev === 'color' && !n ? 1 : 0); const p = has(id) ? P[id] : {}, w = Math.max(80, Math.min(W, +p.width || W));
          const iw = Math.min(w, wide), h = pic(id, (W - iw) / 2, y, iw, { sh: w < W ? t.shPhoto : 0 }); block('photo', y, h, i, j); y += h;
        });
        if (ids.length) prev = 'photos';
      } else if (f.t === 'text') {
        const own = arr(f.paras).map(lines).filter(a => a.length), ps = ghost(own, ['설명 글']).map(a => wrapAll(t.note, a, t.note.al && t.note.al !== 'center' ? 600 : 640)); if (!ps.length) return; cut(y); y += sp(laid && prev === 'color' ? 40 : t.card ? 84 : 118);
        const lh = met(t.note).lh, h = 74 + 70 + ps.reduce((n, a) => n + a.length * lh, 0) + 32 * (ps.length - 1);
        if (t.card) y -= 40; if (!t.card) { rect(70, y, 720, h, t.bg2); frame(82, y + 12, 696, h - 24, t.cardFrame); rect(W / 2, y - 34, 1, 68, t.gold); } else if (t.card === 'line') { rect(130, y + 26, 600, 2, t.ink); rect(130, y + h - 28, 600, 2, t.ink); } else if (t.card === 'left') rect(96, y + 74, 1, h - 144, t.gold);
        let yy = y + 74; ps.forEach((a, n) => { if (n) { cut(yy + 16, 2); yy += 32; } yy += faint(!own.length, () => para(t.note, a, W / 2, yy, 600)); }); y += h + 30;
        block('text', top, y - top, i); prev = 'text';
      }
    };

    // DETAIL
    DO.detail = () => {
      const its = arr(doc.detail).map((d, i) => ({ i, ls: lines(obj(d).labels), ds: lines(obj(d).desc), id: obj(d).photo, pos: obj(d).pos, side: obj(d).side })).filter(d => d.ls.length || d.ds.length || has(d.id) || guide);
      if (its.length) {
        const top = y; cut(y); y += sp(160); secTitle('DETAIL'); const st = t.dlabel, lay = layOf('detail');
        if (lay === 'two' || lay === 'three') gridOf(its.map(d => ({ id: d.id, key: 'detail', i: d.i, cap: d.ls.length + d.ds.length ? (cx, y, w) => { const a = wrapAll(st, d.ls, w), b = wrapAll(t.dnote, d.ds, w), h = para(st, a, cx, y, w); return h + (h && b.length ? 10 : 0) + para(t.dnote, b, cx, y + h + (h ? 10 : 0), w); } : null })), lay, Math.min(760, wide), 20, its.some(d => d.ls.length + d.ds.length));
        else its.forEach((d, n) => {
          if (lay) { d.side = /left|right|asym/.test(lay) ? zig(lay, n) : ''; d.side = d.side === 'left' ? 'right' : d.side === 'right' ? 'left' : ''; d.pos = lay === 'bottom' ? 'top' : 'bottom'; }   // side 는 글 자리라서 사진 자리와 반대
          if (n) y += sp(116); cut(y, n ? 0 : 1); const y0 = y, pw = has(d.id) ? +P[d.id].width || W : W, w = lay === 'full' ? W : Math.min(pw, pw > 700 ? 760 : 640), edge = Math.max(Math.min(w, 760), 640), ls = wrapAll(st, d.ls, st.al && st.al !== 'center' ? edge : 760), pics = has(d.id) || guide;
          if (/^(left|right)$/.test(d.side) && pics && d.ls.length + d.ds.length) { // 사진과 글을 나란히 (글은 왼쪽 맞춤 · 세로 가운데)
            const pw2 = pw > 700 ? 440 : 380, tw = 760 - pw2 - 40, ph = has(d.id) ? high(d.id, pw2) : pw2, a = wrapAll(st, d.ls, tw), b = wrapAll(t.dnote, d.ds, tw), th = (a.length ? a.length * met(st).lh + 17 : 0) + (a.length && b.length ? 22 : 0) + b.length * met(t.dnote).lh, h = Math.max(ph, th), px = d.side === 'left' ? 50 + tw + 40 : 50, tx = d.side === 'left' ? 50 : 50 + pw2 + 40;
            pic(d.id, px, y + (h - ph) / 2, pw2, { sh: t.shDetail, ratio: 1 }); let yy = y + (h - th) / 2;
            if (a.length) { const at = (st, w) => side({ al: st.al || 'left' }, w, tx + tw / 2, tw); a.forEach((s, k) => text(st, s, at(st, full(st, s)), yy + k * met(st).lh)); yy += a.length * met(st).lh; rect(at(st, 24), yy + 16, 24, 1, t.bar); yy += 17 + (b.length ? 22 : 0); } b.forEach((s, k) => text(t.dnote, s, side({ al: t.dnote.al || 'left' }, full(t.dnote, s), tx + tw / 2, tw), yy + k * met(t.dnote).lh));
            y += h; block('detail', y0, y - y0, d.i); return;
          }
          const ds = wrapAll(t.dnote, d.ds, 640), words = ls.length || ds.length;
          const label = () => { if (ls.length) { y += para(st, ls, W / 2, y, edge); rect(side(st, 24, W / 2, edge), y + 16, 24, 1, t.bar); y += 17; } if (ds.length) { if (ls.length) y += 22; y += para(t.dnote, ds, W / 2, y, edge); } };
          if (words && d.pos !== 'bottom') { label(); if (pics) y += 34; }
          y += pic(d.id, (W - w) / 2, y, w, { sh: t.shDetail, ratio: 1 });
          if (words && d.pos === 'bottom') { if (pics) y += 38; label(); }
          block('detail', y0, y - y0, d.i);
        });
        y += sp(140); blocks.push({ key: 'detail', y: top, h: y - top }); prev = 'detail';
      }
    };

    // COLOR (카드형 / 6칸형)
    DO.colors = () => {
      const C = obj(doc.colors), its = arr(C.items).map(c => ({ s: str(obj(c).name), hex: obj(c).hex, id: obj(c).photo })).filter(c => c.s || has(c.id) || guide);
      if (its.length) {
        const top = y, at = ops.length; cut(y); y += sp(160); secTitle('COLOR');
        const tagline = (st, s, hex, gap, cx, y, max) => { st = fit(st, s, max - 13 - gap); const d = dot(hex) ? 13 + (s ? gap : 0) : 0, w = d + (s ? full(st, s) : 0), m = met(st), x = cx - w / 2; if (d) chip(x, y + (m.lh - 13) / 2, 13, hex); text(st, s, x + d, y); return m.lh; };
        const lay = layOf('colors');
        if (lay === 'two' || lay === 'three') gridOf(its.map(c => ({ id: c.id, cap: c.s || dot(c.hex) ? (cx, y, w) => tagline(t.sw, c.s, c.hex, 11, cx, y, w) : null })), lay, Math.min(760, wide), 20, true);
        else if (lay && lay !== 'bottom') its.forEach((c, n) => {
          if (n) y += 72; cut(y, n ? 0 : 1); const at = zig(lay, n), side2 = /left|right/.test(at), w = lay === 'full' ? W : 440, ok = has(c.id) || guide, h = has(c.id) ? high(c.id, w) : w * 1.25;
          if (side2 && ok) { const px = at === 'left' ? 50 : W - 50 - w, cx = at === 'left' ? (50 + w + W - 50) / 2 + 10 : (50 + W - 50 - w) / 2 - 10; pic(c.id, px, y, w); if (c.s || dot(c.hex)) tagline(t.cname, c.s, c.hex, 14, cx, y + (h - met(t.cname).lh) / 2, 280); y += h; }
          else { if (ok) { pic(c.id, (W - w) / 2, y, w); y += h + 28; } y += tagline(t.cname, c.s, c.hex, 16, W / 2, y, 720); }
        });
        else if (C.mode === 'grid' && !lay) {
          for (let r = 0; r < its.length; r += 3) {
            if (r) { cut(y + 13, 1); y += 26; } const row = its.slice(r, r + 3), m = met(t.sw), hs = row.map(c => 26 + (has(c.id) ? high(c.id, 200) + 20 : guide ? 236 : 0) + m.lh + 24), h = Math.max(...hs), x0 = W / 2 - (row.length * 258 - 26) / 2;
            row.forEach((c, n) => { const x = x0 + n * 258; shade(x, y, 232, h, t.shSw); rect(x, y, 232, h, '#ffffff'); const ph = pic(c.id, x + 16, y + 26, 200, { ratio: 1.08 }); tagline(t.sw, c.s, c.hex, 11, x + 116, y + 26 + (ph ? ph + 20 : 0), 208); });
            y += h;
          }
        } else its.forEach((c, n) => {
          if (n) y += 96; cut(y, n ? 0 : 1); y += tagline(t.cname, c.s, c.hex, 16, W / 2, y, 720);
          if (has(c.id) || guide) { y += 30; const h = (has(c.id) ? high(c.id, 440) : 550) + 92; shade(146, y, 568, h, t.shCard); rect(146, y, 568, h, '#ffffff'); pic(c.id, 210, y + 46, 440); y += h; }
        });
        y += sp(150); under(top, ops.splice(at)); block('colors', top, y - top); prev = 'colors';
      }
    };

    // FABRIC INFO · SIZE (붙어 있으면 한 칸처럼)
    DO.info2 = (withFab, withSize) => {
      const fab = (withFab ? arr(doc.fabric) : []).map(r => [str(arr(r)[0]), str(arr(r)[1])]).filter(r => r[1]), Z = withSize ? obj(doc.size) : {};
      let rows = arr(Z.rows).map(r => [str(arr(r)[0]), arr(arr(r)[1]).map(str)]).filter(r => r[1].some(Boolean)), head = arr(Z.head).map(str);
      const n = Math.max(head.length, 0, ...rows.map(r => r[1].length)), keep = [...Array(n).keys()].filter(i => rows.some(r => r[1][i]));
      head = keep.map(i => head[i] || ''); rows = rows.map(r => [r[0], keep.map(i => r[1][i] || '')]); const zt = str(Z.title), zf = str(Z.fabric), size = rows.length || zf;
      if (fab.length || size) {
        const top = y; cut(y); y += sp(160); secTitle(fab.length ? 'FABRIC INFO' : 'SIZE'); const fy = y;
        if (fab.length) {
          rect(70, y, 720, 1, t.ink); y += 1; const cols = fab.length === 1 ? 1 : fab.length === 2 || fab.length === 4 ? 2 : 3, cw = 720 / cols;   // 한 칸만 덜렁 남지 않게 (넷이면 둘씩)
          for (let r = 0; r < fab.length; r += cols) {
            const row = fab.slice(r, r + cols).map(([k, v]) => [wrapAll(t.fabK, k ? [k] : [], cw - 24), wrapAll(t.fabV, [v], cw - 24)]), h = Math.max(...row.map(([k, v]) => 32 + k.length * met(t.fabK).lh + 11 + v.length * met(t.fabV).lh + 30)) + 1;
            for (let c = 0; c < cols; c++) {
              const x = 70 + c * cw, cx = x + cw / 2 - (c < cols - 1 ? .5 : 0); if (row[c]) { const kh = para(t.fabK, row[c][0], cx, y + 32); para(t.fabV, row[c][1], cx, y + 32 + kh + 11); }
              rect(x, y + h - 1, cw, 1, t.line); if (row[c] && c < cols - 1) rect(x + cw - 1, y, 1, h - 1, t.line);   // 빈칸도 아래 선은 끝까지
            }
            y += h;
          }
          block('fabric', top, y - top + (size ? 0 : sp(140)));
        }
        if (size) {
          if (fab.length) y += sp(124); const sy = fab.length ? y : top; if (fab.length) cut(y);
          if (zt) { const st = fit(t.sizeT, zt, 720); center(st, zt, W / 2, y); y += met(st).lh; }
          const fabLine = () => {
            const e = t.em, m = met(e), ew = width(e, 'FABRIC') + e.ls + t.emPad[0] + t.emPad[1] + 2, eh = m.lh + 12, a = wrap(t.sizeFab, zf, 720 - ew - 14), tw = Math.max(...a.map(s => width(t.sizeFab, s))), sl = met(t.sizeFab).lh, h = Math.max(eh, a.length * sl), x = W / 2 - (ew + 14 + tw) / 2, ey = y + (h - eh) / 2;
            frame(x, ey, ew, eh, t.ink); text(e, 'FABRIC', x + 1 + t.emPad[0], ey + 6); a.forEach((s, i) => text(t.sizeFab, s, x + ew + 14, y + (h - a.length * sl) / 2 + i * sl)); y += h;
          };
          if (zf && !Z.fabricAfter) { if (zt) y += 30; fabLine(); }
          if (rows.length) {
            if (zf && !Z.fabricAfter || zt) y += 38; const multi = rows.some(r => r[0]), cols = keep.length + (multi ? 1 : 0), cw = 720 / cols, cx = i => 70 + cw * (i + .5), max = cw - 8;
            if (head.some(Boolean)) {
              const cells = head.map(s => { const a = s ? wrap(t.th, width(t.th, s) > max ? s.replace(/(\S)\(/g, '$1 (') : s, max) : [], w = Math.max(0, ...a.map(s => width(t.th, s))); return [w > max ? smaller(t.th, Math.max(.35, max / w)) : t.th, a]; }), nl = Math.max(...cells.map(c => c[1].length)), lh = met(t.th).lh, h = 34.5 + nl * lh;
              rect(70, y + .5, 720, h, t.bg2); rect(70, y, 720, 1, t.ink); cells.forEach(([st, a], i) => para(st, a, cx(i + (multi ? 1 : 0)), y + 17.5 + .5 + (nl - a.length) * lh / 2)); y += .5 + h;
            } else { rect(70, y, 720, 1, t.ink); y += .5; }
            rows.forEach((r, n) => {
              const o = n ? .5 : 0, m = met(t.td), h = 15 + m.lh + 14 + .5 + o; if (multi && r[0]) center(fit(t.sz, r[0], max), r[0], cx(0), y + 15 + o);
              r[1].forEach((v, i) => { if (v) center(fit(t.td, v, max), v, cx(i + (multi ? 1 : 0)), y + 15 + o); }); y += h; rect(70, y - .5, 720, 1, t.line);
            }); y += .5;
          }
          if (zf && Z.fabricAfter) { if (zt || rows.length) y += 38; fabLine(); }
          block('size', sy, y - sy + sp(140));
        }
        y += sp(140); prev = 'info';
      }
    };

    // 리뷰 선물
    DO.gift = () => {
      const G = obj(doc.gift), ls = wrapAll(t.gift, lines(G.lines), 720);
      if (G.on && (ls.length || has(G.photo))) {
        const top = y, at = ops.length; cut(y); y += sp(124); center(t.star, '★', W / 2, y); y += met(t.star).lh; if (ls.length) { y += 24; y += para(t.gift, ls, W / 2, y, 720); }
        if (has(G.photo) || guide) { y += 58; y += pic(G.photo, 220, y, 420, { blend: 'multiply' }); }
        y += sp(136); under(top, ops.splice(at)); block('gift', top, y - top);
      }
    };

    // MODEL INFORMATION
    DO.model = () => {
      const M = obj(doc.model), rows = arr(M.rows).map(r => [str(arr(r)[0]), str(arr(r)[1])]).filter(r => r[1]);
      if (M.on && rows.length) {
        const top = y; cut(y); y += sp(124); center(t.modelT, 'MODEL INFORMATION', W / 2, y); y += met(t.modelT).lh + 46; const per = rows.length <= 3 ? 3 : 4, cw = per === 3 ? 220 : 180, max = cw - 12;
        const cell = (st, s) => { const w = full(st, s); if (w <= max / .6) return [fit(st, s, max), s ? [s] : []]; st = smaller(st, .6); return [st, wrap(st, s, max)]; };   // 조금 길면 글자를 줄이고, 많이 길면 줄을 바꿈
        for (let r = 0; r < rows.length; r += per) {
          if (r) y += 34; const row = rows.slice(r, r + per).map(([k, v]) => [cell(t.modelK, k), cell(t.modelV, v)]), x0 = W / 2 - row.length * cw / 2, kh = Math.max(1, ...row.map(c => c[0][1].length)) * met(t.modelK).lh, h = 16 + kh + Math.max(...row.map(c => c[1][1].length)) * met(t.modelV).lh;
          row.forEach(([k, v], i) => { const x = x0 + i * cw, cx = x + cw / 2 + (i ? .5 : 0); if (i) rect(x, y, 1, h, t.line); para(...k, cx, y + 4); para(...v, cx, y + 12 + kh); }); y += h;
        }
        y += sp(128); block('model', top, y - top);
      }
    };

    // 안내 (어두운 칸)
    DO.notice = () => {
      const N = obj(doc.notice), its = arr(N.items).map(n => ({ s: str(obj(n).title), ls: lines(obj(n).lines) })).filter(n => n.s || n.ls.length);
      if (N.on && its.length) {
        const top = y, at = ops.length; cut(y); y += sp(96);
        its.forEach((n, i) => {
          cut(y, i ? 0 : 1); rect(70, y, 720, 1, t.darkLine); y += 35; const hl = met(t.nT).lh, pl = met(t.nP).lh, a = n.s ? wrap(t.nT, n.s, 186) : [], b = n.ls.flatMap(s => rich(t.nP, t.nB, s, 510));
          a.forEach((s, k) => text(t.nT, s, 70, y + k * hl)); b.forEach((row, k) => { let x = 280; row.forEach(([st, s]) => { text(st, s, x, y + k * pl); x += width(st, s); }); }); y += Math.max(a.length * hl, b.length * pl) + 33;
        }); rect(70, y, 720, 1, t.darkLine); y += 1 + sp(104);
        const own = ops.splice(at); rect(0, top, W, y - top, t.dark); ops.push(...own); block('notice', top, y - top);
      }
    };

    // 순서대로 놓기. 소개 글이 상품 이름 바로 뒤면 한 칸으로, 원단과 사이즈도 붙어 있으면 한 칸으로
    const list = orderOf(doc.order).filter(k => off[k] !== true && (!['comment', 'view', 'info', 'gift', 'model', 'notice'].includes(k) || obj(doc[k]).on) && (k !== 'view' || guide || arr(obj(doc.view).ids).some(has)));
    const only = opt && opt.only, same = (a, b) => styleOf(doc, a) === styleOf(doc, b);   // only = 고르는 작은 그림: 그 칸만
    if (only) { list.length = 0; list.push(...[].concat(only)); }
    for (let i = 0; i < list.length; i++) {
      const k = list[i], next = list[i + 1] && same(k, list[i + 1]) ? list[i + 1] : ''; t = dress(k); if (k === 'hero') { DO.hero(next === 'intro'); if (next === 'intro') i++; } else if (k === 'fabric') { DO.info2(true, next === 'size'); if (next === 'size') i++; } else if (k === 'size') DO.info2(false, true); else DO[k](); if (k !== 'flow') prev = k;
    }

    ops.forEach(reach); const photoIds = [...new Set(ops.filter(o => o.k === 'img').map(o => o.id))];
    return { width: W, height: Math.max(1, y), theme, bg: hexOf(obj(K.bg).hex), blocks, cuts: cuts.filter(c => c.y > 0 && c.y < y).sort((a, b) => a.y - b.y || a.level - b.level), ops, photoIds };
  }
  // **굵게** 가 섞인 한 줄 → 줄마다 [[모양, 글]…]
  function rich(st, bold, s, max) {
    const parts = s.split('**'), odd = parts.length % 2 === 0; if (odd || parts.length === 1) return s ? wrap(st, s, max).map(x => [[st, x]]) : [[]];
    const out = [[]]; let x = 0;
    parts.forEach((p, i) => { const f = i % 2 ? bold : st; for (const w of p.match(/ +|[^ ]+/g) || []) { const n = width(f, w); if (x && x + n > max && w.trim()) { out.push([]); x = 0; } if (!x && !w.trim()) continue; const row = out[out.length - 1], last = row[row.length - 1]; last && last[0] === f ? last[1] += w : row.push([f, w]); x += n; } });
    return out;
  }
  // 이 그림 조각이 닿는 세로 범위 (필요한 부분만 그리려고)
  function reach(o) {
    if (o.k === 'text') { o.y0 = o.y - o.st.px * 1.3; o.y1 = o.y + o.st.px * .7; }
    else if (o.k === 'shadow') { const [dy, b, sp] = o.sh; o.y0 = o.y + dy - sp - b * 1.6; o.y1 = o.y + o.h + dy + sp + b * 1.6; }
    else if (o.k === 'chip' || o.k === 'diamond') { o.y0 = o.y - 6; o.y1 = o.y + o.d + 6; }
    else { o.y0 = o.y - 1; o.y1 = o.y + o.h + 1; }
  }

  /* ── 그리기 ── top · height 는 그림 픽셀(정수). 조각으로 나눠 그려도 이음매가 안 보이게 모서리를 픽셀에 맞춤 */
  function paint(ctx, L, pool, o) {
    const s = o.scale, top = Math.round(o.top || 0), pw = o.width || Math.round(W * s), ph = o.height, R = Math.round, a = top / s, b = (top + ph) / s;
    const box = q => { const x = R(q.x * s), y = R(q.y * s); return [x, y - top, Math.max(1, R((q.x + q.w) * s) - x), Math.max(1, R((q.y + q.h) * s) - y)]; };
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.beginPath(); ctx.rect(0, 0, pw, ph); ctx.clip();
    ctx.fillStyle = L.bg || '#ffffff'; ctx.fillRect(0, 0, pw, ph); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.textRendering = 'optimizeLegibility';
    for (const q of L.ops) {
      if (q.y1 < a || q.y0 > b) continue;
      if (q.k === 'rect') { ctx.fillStyle = q.c; ctx.fillRect(...box(q)); }
      else if (q.k === 'frame') { const [x, y, w, h] = box(q), l = Math.max(1, R(s)); ctx.fillStyle = q.c; ctx.fillRect(x, y, w, l); ctx.fillRect(x, y + h - l, w, l); ctx.fillRect(x, y + l, l, h - 2 * l); ctx.fillRect(x + w - l, y + l, l, h - 2 * l); }
      else if (q.k === 'text') {
        ctx.setTransform(s, 0, 0, s, 0, -top); ctx.font = fontOf(q.st); ctx.fillStyle = q.st.c; if (q.dim) ctx.globalAlpha = .34;
        if (q.st.ls) { const r = spread(q.st, q.s); r.g.forEach((c, i) => { if (c !== ' ') ctx.fillText(c, q.x + r.xs[i], q.y); }); } else ctx.fillText(q.s, q.x, q.y);
        ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0);
      } else if (q.k === 'img') {
        const [x, y, w, h] = box(q), im = pool && pool.now(q.id); if (q.blend) ctx.globalCompositeOperation = q.blend;
        if (im) ctx.drawImage(im, x, y, w, h); else { ctx.fillStyle = 'rgba(0,0,0,.05)'; ctx.fillRect(x, y, w, h); } ctx.globalCompositeOperation = 'source-over';
      } else if (q.k === 'shadow') { // 그림자만 남게 상자는 화면 밖에 그림
        const [dy, blur, sp, c] = q.sh, [x, y, w, h] = box(q), k = sp * s, far = 20000; if (w + 2 * k <= 0 || h + 2 * k <= 0) continue;
        ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = blur * s; ctx.shadowOffsetX = far; ctx.shadowOffsetY = dy * s; ctx.fillStyle = '#000'; ctx.fillRect(x - k - far, y - k, w + 2 * k, h + 2 * k); ctx.restore();
      } else if (q.k === 'chip') {
        const r = q.d / 2, disc = (rr, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(q.x + r, q.y + r, rr, 0, 7); ctx.fill(); }; ctx.setTransform(s, 0, 0, s, 0, R(q.y * s) - q.y * s - top);
        if (q.c) { disc(r + 4, q.ring); disc(r + 3, '#ffffff'); disc(r, q.c); ctx.strokeStyle = 'rgba(0,0,0,.14)'; } else { ctx.strokeStyle = q.ring; ctx.setLineDash([3, 2.5]); } ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.x + r, q.y + r, r - .5, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.setTransform(1, 0, 0, 1, 0, 0);
      } else if (q.k === 'diamond') {
        const h = q.d / 2; ctx.setTransform(s, 0, 0, s, (q.x + h) * s, (q.y + h) * s - top); ctx.rotate(Math.PI / 4); ctx.strokeStyle = q.c; ctx.lineWidth = 1; ctx.strokeRect(-h + .5, -h + .5, q.d - 1, q.d - 1); ctx.setTransform(1, 0, 0, 1, 0, 0);
      } else if (q.k === 'hole') { const [x, y, w, h] = box(q); ctx.fillStyle = 'rgba(0,0,0,.03)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = q.c; ctx.lineWidth = Math.max(1, s); ctx.setLineDash([7 * s, 6 * s]); ctx.strokeRect(x + s, y + s, w - 2 * s, h - 2 * s); ctx.setLineDash([]); }
    }
    ctx.restore();
  }
  const photosIn = (L, y0, y1) => [...new Set(L.ops.filter(o => o.k === 'img' && o.y1 >= y0 && o.y0 <= y1).map(o => o.id))];
  // 맥 크롬은 캔버스 글자를 조금 굵게 그림 → 화면에 붙은 캔버스에 이 스타일을 주면 본보기처럼 가늘어짐 (안 붙은 캔버스에는 안 먹음)
  const thin = cv => { if (!cv.style) return cv; cv.style.webkitFontSmoothing = 'antialiased'; cv.style.MozOsxFontSmoothing = 'grayscale'; return cv; };
  function hidden(w, h) { const cv = thin(document.createElement('canvas')); cv.width = w; cv.height = h; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText += ';position:fixed;left:-99999px;top:0;width:1px;height:1px;pointer-events:none'; document.body.appendChild(cv); return cv; }
  async function render(canvas, L, pool, o) {
    o = o || {}; thin(canvas); const scale = o.scale || 1, H = Math.ceil(L.height * scale - 1e-6), top = Math.max(0, Math.round(o.top || 0)), height = Math.max(1, Math.min(o.height == null ? H - top : Math.round(o.height), H - top)), width = Math.round(W * scale);
    await pool.need(photosIn(L, top / scale, (top + height) / scale)); if (o.signal && o.signal.aborted) return false;
    if (canvas.width !== width) canvas.width = width; if (canvas.height !== height) canvas.height = height; paint(canvas.getContext('2d'), L, pool, { scale, top, height, width }); return true;
  }
  const hit = (L, y, x) => L.blocks.filter(b => y >= b.y && y < b.y + b.h && (x == null || b.x == null || x >= b.x && x < b.x + b.w)).sort((a, b) => a.h - b.h)[0] || null;

  /* ── 사진 창고 ── 푼 사진은 max 장까지만 들고 있고 오래된 것부터 버림 (폰 메모리) */
  class Photos {
    constructor(get, o) { this.get = get; this.max = o && o.max || 6; this.map = new Map(); this.bad = new Set(); }
    now(id) { const e = this.map.get(id); return e && e.im || null; }
    async need(ids) {
      const list = await Promise.all(ids.map(id => { let e = this.map.get(id); if (e) { this.map.delete(id); this.map.set(id, e); } else { e = { p: null, im: null }; this.map.set(id, e); e.p = this.open(id, e); } return e.p; }));
      for (const [id, e] of this.map) { if (this.map.size <= Math.max(this.max, ids.length)) break; if (!ids.includes(id) && (e.im || e.done)) this.drop(id); } return list;
    }
    async open(id, e) {
      try { const v = await this.get(id), r = await decode(v); if (this.map.get(id) !== e) { r && r.close && r.close(); return null; } e.im = r && r.im; e.close = r && r.close; if (!e.im) this.bad.add(id); else this.bad.delete(id); }
      catch (x) { this.bad.add(id); } e.done = true; return e.im;   // 못 연 사진 id 는 pool.bad 에 남음
    }
    drop(id) { const e = this.map.get(id); this.map.delete(id); this.bad.delete(id); if (e && e.close) e.close(); }
    clear() { for (const id of [...this.map.keys()]) this.drop(id); }
  }
  // 사진이 열릴 때까지 기다림. 크롬은 창이 가려지면 decode() 가 끝나지 않을 때가 있어서, 다 읽힌 뒤 잠깐만 기다리고 넘어감 (그릴 때 알아서 풀림)
  let calm = 2500;   // 한 번 안 끝났으면 그다음 사진부터는 짧게 (여러 장이면 기다림이 쌓임)
  const opened = im => new Promise((ok, no) => {
    let end = false; im.decode().then(() => { end = true; ok(); }, e => { end = true; no(e); });
    const go = () => setTimeout(() => { if (end) return; calm = 400; im.naturalWidth ? ok() : no(Error('못 여는 사진')); }, document.hidden ? 400 : calm);
    if (im.complete && im.naturalWidth) go(); else im.addEventListener('load', go, { once: true });
  });
  // 사진 하나를 엶 → { im, close }. 아주 드물게 읽기 자체가 안 끝남(맥 크롬에서 봄) → 오래 소식이 없으면 새로 다시 열고, 세 번째도 안 되면 못 여는 사진으로
  async function open(v) {
    for (let n = 1; ; n++) {
      const im = new Image(), own = typeof v !== 'string', u = own ? URL.createObjectURL(v) : v, close = () => { im.removeAttribute('src'); if (own) URL.revokeObjectURL(u); }; let t; im.decoding = 'async'; im.src = u;
      try { await Promise.race([opened(im), new Promise((_, no) => { t = setTimeout(() => no(Error('slow')), window.DetailEngine.wait * n); })]); return { im, close }; } catch (e) { close(); if (e.message !== 'slow' || n > 2) throw e; } finally { clearTimeout(t); }
    }
  }
  const decode = async v => !v ? null : typeof v !== 'string' && !(v instanceof Blob) ? { im: v, close: v.own && (() => { v.width = v.height = 0; }) } : open(v);   // own = 이 그림판은 여기서만 쓰니 다 쓰면 비움

  /* ── 글꼴 받기 ── 쓰는 글자에 필요한 조각만 */
  let linked = null; const have = new Map();
  const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('시간 초과')), ms))]);
  function link() {
    if (linked) return linked;
    if (typeof FontFace !== 'undefined') for (const [n, f, weight, style] of OWN) if (![...document.fonts].some(x => x.family.replace(/["']/g, '') === n && x.weight === weight && x.style === style)) document.fonts.add(new FontFace(n, 'url(' + BASE + 'fonts/' + f + '.woff)', { weight, style }));
    return linked = Promise.all(LINKS.map(href => new Promise(ok => {
      const old = [...document.querySelectorAll('link[rel=stylesheet]')].find(l => l.href === href); if (old && old.sheet) return ok(true);
      const l = old || document.createElement('link'), end = v => { if (!v) { linked = null; l.remove(); } ok(v); }; l.addEventListener('load', () => end(true)); l.addEventListener('error', () => end(false)); if (!old) { l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); } setTimeout(() => ok(false), 12000);
    })));
  }
  const more = new Map();   // 골라 쓰는 글꼴의 CSS: 주소 → 받았는지
  function extra(href) {
    if (LINKS.includes(href)) return link().then(a => a[LINKS.indexOf(href)]); if (more.has(href)) return more.get(href);
    const p = new Promise(ok => { const l = document.createElement('link'); let end = v => { end = () => { }; if (!v) { more.delete(href); l.remove(); } ok(v); }; l.rel = 'stylesheet'; l.addEventListener('load', () => end(true)); l.addEventListener('error', () => end(false)); l.href = href; document.head.appendChild(l); setTimeout(() => end(false), 12000); }); more.set(href, p); return p;
  }
  async function loadFonts(L) {
    const want = new Map(); for (const o of L.ops) if (o.k === 'text') { const st = o.st, k = (st.it ? 'italic ' : '') + st.wt + ' 20px |' + st.f; let e = want.get(k); if (!e) want.set(k, e = new Set()); for (const c of o.s) e.add(c); }
    const css = await link(), missing = new Set(), jobs = []; let fresh = false;
    const picked = new Map(); await Promise.all(PICK.filter(p => [...want.keys()].some(k => (FAM[k.slice(k.indexOf('|') + 1)].need || []).includes(p.css))).map(async p => picked.set(p.css, await extra(p.href))));
    for (const [k, set] of want) {
      const cutAt = k.indexOf('|'), font = k.slice(0, cutAt), f = k.slice(cutAt + 1), names = FAM[f].need || FAM[f].css.split(',').filter(n => /Detail|Noto Serif|Pretendard/.test(n)), latin = f === 'serif' || FAM[f].first;
      for (const n of names) {
        const key = font + n; let got = have.get(key); if (!got) have.set(key, got = new Set());
        const need = [...set].filter(c => !got.has(c) && (n === '"Detail Tab"' ? /[\d.,]/.test(c) : n === '"Detail Serif"' || n === names[0] && latin ? c < '\u3000' : !latin || c >= '\u1100')); if (!need.length) continue;
        const label = n.replace(/"/g, ''), cssOk = /Detail/.test(n) || (picked.has(n) ? picked.get(n) : css[/Noto/.test(n) ? 0 : 1]);
        jobs.push(within(document.fonts.load(font + n, need.join('')), 15000).then(r => { if (cssOk) need.forEach(c => got.add(c)); else missing.add(label); if (r.length) fresh = true; }, () => missing.add(label)));
      }
    }
    await Promise.all(jobs); if (fresh) forget(); return { ok: !missing.size, missing: [...missing], fresh };
  }
  async function prepare(doc, o) { let L = layout(doc, o); const f = await loadFonts(L); if (f.fresh) L = layout(doc, o); L.fonts = { ok: f.ok, missing: f.missing }; return L; }

  window.DetailEngine = { W, THEME, FONTS, GROUP, ALIGN, CELL, orderOf, styleOf, LAY, widthOf: width, layout, prepare, loadFonts, paint, render, photosIn, hit, Photos, open, wait: 10000, hidden, lines, str };
})();
