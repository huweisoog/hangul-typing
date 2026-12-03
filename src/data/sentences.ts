export interface SentenceGloss {
  ko: string;
  zh: string;
}

export interface SentenceItem {
  id: string;
  ko: string;
  zh: string;
  romaja?: string;
  gloss?: SentenceGloss[];
}

export interface SentencePack {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  sentences: SentenceItem[];
}

export const SENTENCE_PACKS: SentencePack[] = [
  {
    id: 'daily-chat',
    title: '日常高频对话',
    subtitle: '每天都会用到的自然寒暄与生活表达',
    badge: '日常',
    sentences: [
      {
        id: 'd1',
        ko: '안녕하세요, 오늘 기분이 어때요?',
        zh: '你好，今天心情怎么样？',
        romaja: 'an-nyeong-ha-se-yo, o-neul gi-bu-ni eo-ttae-yo?',
        gloss: [
          { ko: '오늘', zh: '今天' },
          { ko: '기분', zh: '心情' },
          { ko: '어때요', zh: '怎么样' },
        ],
      },
      {
        id: 'd2',
        ko: '오늘 날씨가 정말 따뜻하고 좋네요.',
        zh: '今天天气真暖和、真不错呀。',
        romaja: 'o-neul nal-ssi-ga jeong-mal tta-tteu-ta-go jon-ne-yo.',
        gloss: [
          { ko: '날씨', zh: '天气' },
          { ko: '정말', zh: '真的' },
          { ko: '따뜻하고', zh: '温暖而且' },
        ],
      },
      {
        id: 'd3',
        ko: '저는 요즘 한국어 타자를 연습하고 있어요.',
        zh: '我最近正在练习韩语打字。',
        romaja: 'jeo-neun yo-jeum han-gu-geo ta-ja-reul yeon-seu-pa-go i-sseo-yo.',
        gloss: [
          { ko: '요즘', zh: '最近' },
          { ko: '타자', zh: '打字' },
          { ko: '연습하고 있어요', zh: '正在练习' },
        ],
      },
      {
        id: 'd4',
        ko: '주말에 시간 있으면 같이 영화 볼래요?',
        zh: '周末有时间的话，一起看电影吗？',
        romaja: 'ju-ma-re si-gan i-sseu-myeon ga-chi yeong-hwa bol-lae-yo?',
        gloss: [
          { ko: '주말에', zh: '在周末' },
          { ko: '같이', zh: '一起' },
          { ko: '볼래요', zh: '要看吗' },
        ],
      },
      {
        id: 'd5',
        ko: '조금 피곤하지만 마음은 정말 편해요.',
        zh: '虽然有点累，但心里非常舒坦。',
        romaja: 'jo-geum pi-gon-ha-ji-man ma-eu-meun jeong-mal pyeon-hae-yo.',
        gloss: [
          { ko: '피곤하지만', zh: '虽然累但' },
          { ko: '마음', zh: '心里' },
          { ko: '편해요', zh: '舒坦/安心' },
        ],
      },
      {
        id: 'd6',
        ko: '천천히 말씀해 주시면 다 이해할 수 있어요.',
        zh: '如果您慢慢说的话，我都能听懂。',
        romaja: 'cheon-cheon-hi mal-sseum-hae ju-si-myeon da i-hae-hal su i-sseo-yo.',
        gloss: [
          { ko: '천천히', zh: '慢慢地' },
          { ko: '말씀해 주시면', zh: '如果您说' },
          { ko: '이해할 수 있어요', zh: '能够理解' },
        ],
      },
      {
        id: 'd7',
        ko: '오늘 하루도 정말 수고 많으셨어요.',
        zh: '今天一整天也真的非常辛苦了。',
        romaja: 'o-neul ha-ru-do jeong-mal su-go ma-neu-syeo-sseo-yo.',
        gloss: [
          { ko: '하루', zh: '一天' },
          { ko: '수고 많으셨어요', zh: '辛苦了（敬语）' },
        ],
      },
      {
        id: 'd8',
        ko: '내일 아침에 일어나서 산책할 거예요.',
        zh: '明天早上起床后我打算去散步。',
        romaja: 'nae-il a-chi-me i-reo-na-seo san-chae-kal geo-ye-yo.',
        gloss: [
          { ko: '일어나서', zh: '起床后' },
          { ko: '산책할 거예요', zh: '打算去散步' },
        ],
      },
      {
        id: 'd9',
        ko: '오랜만에 친구를 만나서 이야기가 길어졌어요.',
        zh: '好久不见遇到朋友，聊了很久。',
        romaja: 'o-raen-ma-ne chin-gu-reul man-na-seo i-ya-gi-ga gi-reo-jyeo-sseo-yo.',
        gloss: [
          { ko: '오랜만에', zh: '时隔许久' },
          { ko: '만나서', zh: '见面后' },
          { ko: '길어졌어요', zh: '变长了' },
        ],
      },
      {
        id: 'd10',
        ko: '걱정하지 마세요, 다 잘 될 거예요.',
        zh: '别担心，一切都会顺利的。',
        romaja: 'geok-jeong-ha-ji ma-se-yo, da jal doel geo-ye-yo.',
        gloss: [
          { ko: '걱정하지 마세요', zh: '请别担心' },
          { ko: '잘 될 거예요', zh: '会顺利的' },
        ],
      },
    ],
  },
  {
    id: 'cafe-dining',
    title: '咖啡馆与餐厅点餐',
    subtitle: '点咖啡、问推荐、结账打包地道韩语',
    badge: '美食',
    sentences: [
      {
        id: 'c1',
        ko: '아이스 아메리카노 한 잔 주세요.',
        zh: '请给我一杯冰美式咖啡。',
        romaja: 'a-i-seu a-me-ri-ka-no han jan ju-se-yo.',
        gloss: [
          { ko: '한 잔', zh: '一杯' },
          { ko: '주세요', zh: '请给我' },
        ],
      },
      {
        id: 'c2',
        ko: '따뜻한 카페라떼하고 치즈케이크 하나 부탁해요.',
        zh: '麻烦要一杯热拿铁和一块芝士蛋糕。',
        romaja: 'tta-tteu-tan ka-pe-ra-tte-ha-go chi-jeu-ke-i-keu ha-na bu-ta-kae-yo.',
        gloss: [
          { ko: '따뜻한', zh: '热的/温暖的' },
          { ko: '하나', zh: '一个' },
          { ko: '부탁해요', zh: '拜托/麻烦要' },
        ],
      },
      {
        id: 'c3',
        ko: '여기서 마시고 갈게요, 와이파이 비밀번호가 뭐예요?',
        zh: '我在这里喝，请问 Wi-Fi 密码是多少？',
        romaja: 'yeo-gi-seo ma-si-go gal-ge-yo, wa-i-pa-i bi-mil-beon-ho-ga mwo-ye-yo?',
        gloss: [
          { ko: '여기서', zh: '在这里' },
          { ko: '비밀번호', zh: '密码' },
          { ko: '뭐예요', zh: '是什么' },
        ],
      },
      {
        id: 'c4',
        ko: '이 식당에서 제일 맛있는 메뉴가 뭐예요?',
        zh: '这家餐厅最好吃的菜是什么？',
        romaja: 'i sik-dang-e-seo je-il ma-sin-neun me-nyu-ga mwo-ye-yo?',
        gloss: [
          { ko: '식당', zh: '餐厅' },
          { ko: '제일', zh: '最' },
          { ko: '맛있는', zh: '好吃的' },
        ],
      },
      {
        id: 'c5',
        ko: '덜 맵게 해 주실 수 있나요?',
        zh: '可以做得稍微不辣一点吗？',
        romaja: 'deol maep-ge hae ju-sil su in-na-yo?',
        gloss: [
          { ko: '덜', zh: '少一点' },
          { ko: '맵게', zh: '辣地' },
          { ko: '해 주실 수 있나요', zh: '能帮我做吗' },
        ],
      },
      {
        id: 'c6',
        ko: '김치찌개 정말 맛있어요, 밥 하나 더 주세요.',
        zh: '泡菜汤真的太好吃了，请再加一碗米饭。',
        romaja: 'gim-chi-jji-gae jeong-mal ma-si-sseo-yo, bap ha-na deo ju-se-yo.',
        gloss: [
          { ko: '맛있어요', zh: '很好吃' },
          { ko: '더', zh: '再/更多' },
        ],
      },
      {
        id: 'c7',
        ko: '남은 음식은 포장해 갈 수 있을까요?',
        zh: '剩下的食物可以打包带走吗？',
        romaja: 'na-meun eum-si-geun po-jang-hae gal su i-sseul-kka-yo?',
        gloss: [
          { ko: '남은', zh: '剩下的' },
          { ko: '음식', zh: '食物' },
          { ko: '포장해 갈 수', zh: '可以打包带走' },
        ],
      },
      {
        id: 'c8',
        ko: '카드로 계산할게요, 영수증은 괜찮아요.',
        zh: '我刷卡结账，小票不用了。',
        romaja: 'ka-deu-ro gye-san-hal-ge-yo, yeong-su-jeung-eun gwaen-cha-na-yo.',
        gloss: [
          { ko: '카드로', zh: '用卡' },
          { ko: '계산할게요', zh: '结账' },
          { ko: '영수증', zh: '收据/小票' },
        ],
      },
    ],
  },
  {
    id: 'travel-korea',
    title: '韩国旅行与问路',
    subtitle: '坐地铁、问方向、住酒店的实用长短句',
    badge: '旅行',
    sentences: [
      {
        id: 't1',
        ko: '실례지만 지하철역으로 가는 길 좀 알려 주세요.',
        zh: '打扰一下，请告诉我怎么去地铁站。',
        romaja: 'sil-lye-ji-man ji-ha-cheol-lyeo-geu-ro ga-neun gil jom al-lyeo ju-se-yo.',
        gloss: [
          { ko: '실례지만', zh: '打扰一下' },
          { ko: '가는 길', zh: '去的路' },
          { ko: '알려 주세요', zh: '请告诉我' },
        ],
      },
      {
        id: 't2',
        ko: '이 길로 쭉 직진하다가 오른쪽으로 도세요.',
        zh: '顺着这条路一直直走，然后向右转。',
        romaja: 'i gil-lo jjuk jik-jin-ha-da-ga o-reun-jjo-geu-ro do-se-yo.',
        gloss: [
          { ko: '쭉 직진하다가', zh: '一直直走然后' },
          { ko: '오른쪽으로', zh: '往右边' },
          { ko: '도세요', zh: '请转弯' },
        ],
      },
      {
        id: 't3',
        ko: '공항에서 호텔까지 지하철로 얼마나 걸려요?',
        zh: '从机场到酒店坐地铁需要多久？',
        romaja: 'gong-hang-e-seo ho-tel-kka-ji ji-ha-cheol-lo eol-ma-na geol-lyeo-yo?',
        gloss: [
          { ko: '에서...까지', zh: '从……到……' },
          { ko: '얼마나 걸려요', zh: '需要多久' },
        ],
      },
      {
        id: 't4',
        ko: '체크인 시간 전에 짐을 맡길 수 있나요?',
        zh: '入住时间之前可以先寄存行李吗？',
        romaja: 'che-keu-in si-gan jeo-ne ji-meul mat-gil su in-na-yo?',
        gloss: [
          { ko: '짐', zh: '行李' },
          { ko: '맡길 수 있나요', zh: '可以寄存吗' },
        ],
      },
      {
        id: 't5',
        ko: '이 근처에 분위기 좋은 카페가 있을까요?',
        zh: '这附近有氛围不错的咖啡馆吗？',
        romaja: 'i geun-cheo-e bu-nwi-gi jo-eun ka-pe-ga i-sseul-kka-yo?',
        gloss: [
          { ko: '근처에', zh: '在附近' },
          { ko: '분위기 좋은', zh: '氛围好的' },
        ],
      },
      {
        id: 't6',
        ko: '사진 한 장만 찍어 주실 수 있어요?',
        zh: '能麻烦帮我拍一张照片吗？',
        romaja: 'sa-jin han jang-man jji-geo ju-sil su i-sseo-yo?',
        gloss: [
          { ko: '한 장만', zh: '就一张' },
          { ko: '찍어 주실 수', zh: '能帮我拍' },
        ],
      },
      {
        id: 't7',
        ko: '부산 바다는 밤에도 정말 아름다워요.',
        zh: '釜山的大海在夜晚也美极了。',
        romaja: 'bu-san ba-da-neun ba-me-do jeong-mal a-reum-da-wo-yo.',
        gloss: [
          { ko: '바다', zh: '大海' },
          { ko: '밤에도', zh: '在夜晚也' },
          { ko: '아름다워요', zh: '很美丽' },
        ],
      },
      {
        id: 't8',
        ko: '교통카드에 만 원만 충전해 주세요.',
        zh: '请帮我给交通卡充一万韩元。',
        romaja: 'gyo-tong-ka-deu-e man won-man chung-jeon-hae ju-se-yo.',
        gloss: [
          { ko: '교통카드', zh: '交通卡' },
          { ko: '충전해 주세요', zh: '请帮忙充值' },
        ],
      },
    ],
  },
  {
    id: 'study-work',
    title: '韩语学习与工作日常',
    subtitle: '记录学习进步、沟通协作与日常效率表达',
    badge: '成长',
    sentences: [
      {
        id: 's1',
        ko: '매일 십 분씩 연습하면 금방 익숙해져요.',
        zh: '每天练习十分钟，很快就会熟练起来。',
        romaja: 'mae-il sip bun-ssik yeon-seu-pa-myeon geum-bang ik-su-kae-jyeo-yo.',
        gloss: [
          { ko: '매일', zh: '每天' },
          { ko: '금방', zh: '很快' },
          { ko: '익숙해져요', zh: '会变得熟练' },
        ],
      },
      {
        id: 's2',
        ko: '키보드를 보지 않고 치는 게 목표예요.',
        zh: '我的目标是不看键盘盲打。',
        romaja: 'ki-bo-deu-reul bo-ji an-ko chi-neun ge mok-pyo-ye-yo.',
        gloss: [
          { ko: '보지 않고', zh: '不看而' },
          { ko: '치는 게', zh: '敲打这件事' },
          { ko: '목표', zh: '目标' },
        ],
      },
      {
        id: 's3',
        ko: '왼손은 자음이고 오른손은 모음이라서 정말 논리적이에요.',
        zh: '左手是辅音、右手是元音，设计得非常有逻辑。',
        romaja: 'oen-so-neun ja-eu-mi-go o-reun-so-neun mo-eu-mi-ra-seo jeong-mal nol-li-jeo-gi-e-yo.',
        gloss: [
          { ko: '자음', zh: '辅音' },
          { ko: '모음', zh: '元音' },
          { ko: '논리적이에요', zh: '很有逻辑' },
        ],
      },
      {
        id: 's4',
        ko: '모르는 단어가 나오면 바로 메모해 두어요.',
        zh: '遇到不认识的单词就立刻记下来。',
        romaja: 'mo-reu-neun da-neo-ga na-o-myeon ba-ro me-mo-hae du-eo-yo.',
        gloss: [
          { ko: '모르는 단어', zh: '不认识的单词' },
          { ko: '바로', zh: '立刻' },
          { ko: '메모해 두어요', zh: '记下来留着' },
        ],
      },
      {
        id: 's5',
        ko: '회의 자료는 오후 세 시까지 보내 드릴게요.',
        zh: '会议资料我会在下午三点前发给您。',
        romaja: 'hoe-ui ja-ryo-neun o-hu se si-kka-ji bo-nae deu-ril-ge-yo.',
        gloss: [
          { ko: '회의 자료', zh: '会议资料' },
          { ko: '보내 드릴게요', zh: '发给您' },
        ],
      },
      {
        id: 's6',
        ko: '처음에는 어렵지만 포기하지 않으면 꼭 할 수 있어요.',
        zh: '一开始虽然难，但只要不放弃就一定能做到。',
        romaja: 'cheo-eu-me-neun eo-ryeop-ji-man po-gi-ha-ji a-neu-myeon kkok hal su i-sseo-yo.',
        gloss: [
          { ko: '처음에는', zh: '起初' },
          { ko: '포기하지 않으면', zh: '如果不放弃' },
          { ko: '꼭', zh: '一定' },
        ],
      },
      {
        id: 's7',
        ko: '잠깐 쉬면서 커피 한 잔 마시고 다시 시작해요.',
        zh: '稍微休息一下，喝杯咖啡再重新开始吧。',
        romaja: 'jam-kkan swi-myeon-seo keo-pi han jan ma-si-go da-si si-ja-kae-yo.',
        gloss: [
          { ko: '잠깐 쉬면서', zh: '稍微休息着' },
          { ko: '다시 시작해요', zh: '重新开始吧' },
        ],
      },
    ],
  },
  {
    id: 'warm-quotes',
    title: '温暖治愈与韩剧常用语',
    subtitle: '节奏优美、读起来让人心情变好的韩语句子',
    badge: '治愈金句',
    sentences: [
      {
        id: 'q1',
        ko: '오늘도 네가 있어서 참 다행이야.',
        zh: '今天也有你在，真是太好了。',
        romaja: 'o-neul-do ne-ga i-sseo-seo cham da-haeng-i-ya.',
        gloss: [
          { ko: '있어서', zh: '因为有' },
          { ko: '참 다행이야', zh: '真是万幸/太好了' },
        ],
      },
      {
        id: 'q2',
        ko: '천천히 가도 괜찮아, 멈추지만 않으면 돼.',
        zh: '走得慢一点也没关系，只要不停下来就好。',
        romaja: 'cheon-cheon-hi ga-do gwaen-cha-na, meom-chu-ji-man a-neu-myeon dwae.',
        gloss: [
          { ko: '가도 괜찮아', zh: '走也没关系' },
          { ko: '멈추지만 않으면', zh: '只要不停下来' },
        ],
      },
      {
        id: 'q3',
        ko: '작은 습관이 모여 큰 변화를 만들어요.',
        zh: '小小的习惯汇聚起来，就能带来巨大的改变。',
        romaja: 'ja-geun seup-gwa-ni mo-yeo keun byeon-hwa-reul man-deu-reo-yo.',
        gloss: [
          { ko: '습관', zh: '习惯' },
          { ko: '모여', zh: '汇聚' },
          { ko: '변화', zh: '变化' },
        ],
      },
      {
        id: 'q4',
        ko: '바람이 시원하게 불어오는 저녁이에요.',
        zh: '这是一个清风徐徐吹来的傍晚。',
        romaja: 'ba-ra-mi si-won-ha-ge bu-reo-o-neun jeo-nyeo-gi-e-yo.',
        gloss: [
          { ko: '시원하게', zh: '凉爽地' },
          { ko: '불어오는', zh: '吹拂而来的' },
        ],
      },
      {
        id: 'q5',
        ko: '지금 이 순간을 소중하게 기억하고 싶어요.',
        zh: '我想好好珍藏此刻的这一瞬间。',
        romaja: 'ji-geum i sun-ga-neul so-jung-ha-ge gi-eo-ka-go si-peo-yo.',
        gloss: [
          { ko: '순간', zh: '瞬间' },
          { ko: '소중하게', zh: '珍重地' },
          { ko: '기억하고 싶어요', zh: '想要记住' },
        ],
      },
      {
        id: 'q6',
        ko: '별빛이 가득한 밤하늘을 바라보고 있어요.',
        zh: '我正仰望着星光满天的夜空。',
        romaja: 'byeol-bi-chi ga-deu-kan bam-ha-neu-reul ba-ra-bo-go i-sseo-yo.',
        gloss: [
          { ko: '별빛', zh: '星光' },
          { ko: '가득한', zh: '满满的' },
          { ko: '바라보고 있어요', zh: '正在凝望' },
        ],
      },
      {
        id: 'q7',
        ko: '너와 함께하는 모든 계절이 예뻐요.',
        zh: '与你共度的每一个季节都很美好。',
        romaja: 'neo-wa ham-kke-ha-neun mo-deun gye-jeo-ri ye-ppeo-yo.',
        gloss: [
          { ko: '함께하는', zh: '一起度过的' },
          { ko: '모든 계절', zh: '所有季节' },
        ],
      },
    ],
  },
];
