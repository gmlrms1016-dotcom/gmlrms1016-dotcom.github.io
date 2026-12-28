// 언제 무엇을 할지 · 준비물  (d = 떠나는 날에서 며칠 · e = 돌아오는 날에서 며칠 · each = 둘 다 각자)
export const TASKS = [
  { id: 'pass', g: 'do', ko: '여권 유효기간 보기', sub: '일본은 남은 기간을 따로 정해 두지 않았지만, 머무는 날보다 넉넉해야 해요. 모자라면 먼저 새로 만들어요.', d: -60, each: 1, now: 1, info: 'visa' },
  { id: 'fly', g: 'do', ko: '비행기 표 사기', sub: '사면 “예약” 에 시간을 적어 두세요. 첫날과 마지막 날 일정이 거기에 맞춰져요.', d: -50, now: 1, to: 'book' },
  { id: 'stay', g: 'do', ko: '숙소 정하기', sub: '동네만 정해도 일정과 이동 시간이 다시 계산돼요.', d: -45, now: 1, to: 'trip', info: 'hoteltax' },
  { id: 'sim', g: 'do', ko: 'eSIM · 로밍 정하기', sub: '떠나기 전에 설치까지 해 두면 공항에서 바로 돼요.', d: -7, each: 1 },
  { id: 'vjw', g: 'do', ko: 'Visit Japan Web 등록', sub: '입국 심사와 세관 신고를 QR 로 끝내요. QR 은 화면을 찍어 두면 인터넷이 없어도 돼요.', d: -7, each: 1, link: 'https://www.vjw.digital.go.jp/', info: 'vjw' },
  { id: 'card', g: 'do', ko: '해외에서 쓸 카드 확인', sub: '카드 앱에서 해외 결제가 켜져 있는지 보고, 현금은 조금만 바꿔요.', d: -7, each: 1, info: 'atm' },
  { id: 'suica', g: 'do', ko: '아이폰 지갑에 교통카드 넣기', sub: '지갑 앱 → 추가 → 교통카드 → Suica 나 PASMO.', d: -5, each: 1, link: 'https://support.apple.com/en-us/108772', info: 'suica' },
  { id: 'ins', g: 'do', ko: '여행자 보험 들기', sub: '병원 영수증이 있어야 나중에 청구할 수 있어요.', d: -3, each: 1 },
  { id: 'safe', g: 'do', ko: 'Safety tips 앱 깔기', sub: '지진 · 태풍 알림을 한국어로 보내 줘요.', d: -3, each: 1, link: 'https://www.jnto.go.jp/safety-tips/eng/app.html', info: 'safety' },
  { id: 'off', g: 'do', ko: '인터넷 없이 쓸 준비', sub: '이 앱의 지도 저장, 구글 지도의 도쿄 오프라인 지도, 파파고 일본어를 와이파이에서 받아 두세요.', d: -2, each: 1, to: 'map' },
  { id: 'chk', g: 'do', ko: '온라인 체크인', sub: '탑승권을 “예약” 에 사진으로 넣어 두세요.', d: -1, each: 1, to: 'book' },
  { id: 'tax', g: 'do', ko: '면세 산 물건 세관 확인', sub: '짐을 부치기 전에 여권과 물건을 가지고 면세 키오스크로 가요.', e: 0, each: 1, info: 'taxfree_airport' },
  { id: 'b-pass', g: 'bag', ko: '여권', each: 1 }, { id: 'b-card', g: 'bag', ko: '카드 두 장 · 엔화 조금', each: 1 }, { id: 'b-chg', g: 'bag', ko: '충전기 · 케이블', each: 1 },
  { id: 'b-plug', g: 'bag', ko: '납작한 두 핀 어댑터 (A타입)', sub: '일본은 100V 예요. 충전기에 100~240V 라고 적혀 있으면 변압기는 없어도 돼요.', each: 1, info: 'plug' }, { id: 'b-bat', g: 'bag', ko: '보조 배터리', sub: '부치는 짐 말고 들고 타는 가방에 넣어요.', each: 1 },
  { id: 'b-coat', g: 'bag', ko: '따뜻한 겉옷 · 목도리', sub: '2월 도쿄는 낮 11도, 아침 2도쯤이에요.', each: 1, info: 'weather' }, { id: 'b-shoe', g: 'bag', ko: '많이 걸어도 편한 신발', each: 1 }, { id: 'b-umb', g: 'bag', ko: '접는 우산', each: 1 },
  { id: 'b-med', g: 'bag', ko: '먹던 약 · 소화제 · 밴드', each: 1 }, { id: 'b-lens', g: 'bag', ko: '렌즈 · 안경 · 세면도구', each: 1 }, { id: 'b-eco', g: 'bag', ko: '접는 장바구니', sub: '봉투값을 받는 가게가 많아요.', each: 1 }, { id: 'b-coin', g: 'bag', ko: '동전 지갑', each: 1 },
];
export const NOTAKE = '육포 · 햄 · 소시지 같은 고기 제품은 일본에 못 가져가요';
