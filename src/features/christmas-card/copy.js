export const SENDER = 'Chee Eun';
export const MAX_NAME_LENGTH = 20;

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
    date: '2026년 12월 25일',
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
    clear: '모두 떼기',
    ornaments: '장식',
    colors: '색',
    full: '장식을 더 달 자리가 없어요',
    dragHint: '장식을 트리까지 끌어다 놓아 주세요',
    dropMiss: '트리 위에 놓아 주세요',
    lightsOn: '불 켜기',
    lightsNudge: '눌러서 불을 켜 보세요',
    lightsOff: '불 끄기',
    help: '꾸미는 방법 보기',
    soundOn: '소리 끄기',
    soundOff: '소리 켜기',
  },
  tutorial: {
    label: '트리 꾸미는 방법',
    skip: '건너뛰기',
    next: '다음',
    start: '꾸미기 시작',
    steps: [
      {
        title: '장식을 끌어다 놓아요',
        text: '아래에서 색을 고르고, 마음에 드는 장식을 트리까지 끌어다 놓으면 그 자리에 달려요.',
      },
      {
        title: '트리를 돌려 봐요',
        text: '트리를 옆으로 밀면 빙글 돌아가요. 한 번 돌려 보세요.',
      },
      {
        title: '불을 켜 볼까요?',
        text: '햄스터를 달리게 해서 전기를 만들면 트리에 불이 켜져요. 안 해도 괜찮아요.',
      },
      {
        title: '불을 켜면 폭죽을 쏠 수 있어요',
        text: '폭죽은 트리에 불을 켠 뒤에만 터져요. 불이 켜지면 하늘을 톡 눌러 보세요.',
      },
      {
        title: '편지를 다시 읽어요',
        text: '트리 옆 우체통이나 그 위에 앉은 새를 톡 누르면 편지를 다시 볼 수 있어요.',
      },
    ],
  },
  power: {
    title: '햄찌 발전소',
    hint: '버튼을 쉬지 않고 연타해야 불이 켜져요!',
    tap: '달려라 햄스터!',
    close: '그만하기',
    done: '불이 켜졌어요!',
  },
  fallback: '이 기기에서는 3D 트리를 보여드릴 수 없어요. 그래도 메리 크리스마스!',
};
