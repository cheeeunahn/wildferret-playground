export const SENDER = 'wildferret';

export const COPY = {
  name: {
    title: '크리스마스 카드가 도착했어요',
    lead: '받는 분의 이름을 알려 주세요. 별명도 좋아요.',
    placeholder: '이름 또는 별명',
    submit: '카드 열기',
  },
  envelope: {
    to: (name) => `${name}님께`,
    open: '편지 열어 보기',
  },
  letter: {
    date: '2026년 12월',
    greeting: (name) => `${name}님께`,
    body: [
      '올해도 정말 수고 많았어요.',
      '한 해를 마무리하면서 고마운 분들께 편지를 쓰고 있어요. 덕분에 저도 따뜻한 한 해를 보냈어요.',
      '오늘만큼은 걱정은 잠깐 내려놓고, 포근하고 행복하길 바라요.',
      '새해에도 건강하고, 좋은 일이 많았으면 좋겠어요.',
    ],
    closing: '메리 크리스마스!',
    sign: `${SENDER} 드림`,
    next: '트리 꾸미러 가기',
    back: '트리로 돌아가기',
    credit: 'Piano: Salamander Grand Piano by Alexander Holm, CC BY 3.0',
  },
  tree: {
    title: (name) => `${name}님의 트리`,
    litTitle: (name) => `메리 크리스마스, ${name}님!`,
    hint: '장식을 고르고 트리를 톡 눌러 달아 보세요. 달린 장식을 누르면 떼어져요.',
    skyHint: '하늘을 톡 눌러 보세요',
    topper: '꼭대기 별',
    clear: '모두 떼기',
    full: '장식을 더 달 자리가 없어요',
    invite: '전기를 만들면 트리에 불이 켜져요',
    letter: '편지 다시 보기',
    share: '사진 저장',
    soundOn: '소리 끄기',
    soundOff: '소리 켜기',
    saved: '사진을 저장했어요',
    shareFailed: '사진을 만들지 못했어요',
    shareTitle: (name) => `${name}님의 크리스마스 트리`,
  },
  power: {
    title: '햄찌 발전소',
    hint: '버튼을 빠르게 눌러 주세요. 멈추면 전기가 조금씩 빠져요.',
    tap: '달려!',
    close: '그만하기',
    done: '불이 켜졌어요!',
  },
  fallback: '이 기기에서는 3D 트리를 보여드릴 수 없어요. 그래도 메리 크리스마스!',
};
