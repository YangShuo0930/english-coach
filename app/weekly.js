/* 英语教练 · 精选视频（分享版：不会每天更新） */

const WEEKLY = { label: '精选视频', labelEn: '', updated: '', fixed: true };

const ACCENTS = {
  uk: '英国 · 英式口音',
  us: '美国 · 美式口音',
  au: '澳大利亚 · 澳式口音',
  sg: '新加坡口音',
  my: '马来西亚口音',
  in: '印度口音',
  nl: '荷兰口音',
  unk: '口音待确认'
};

const CATEGORIES = [
  { key: 'giants', name: '家门口的巨无霸', en: 'Giants Next Door', icon: 'home', hook: '30 多米高的数据中心盖到家对面，居民和市议会会怎么做？' },
  { key: 'power', name: 'AI 电老虎', en: 'Power Hungry', icon: 'zap', hook: 'AI 到底有多费电、费水？数据中心为什么想搬上太空？' },
  { key: 'twocities', name: '新柔双城记', en: 'A Tale of Two Cities', icon: 'map', hook: '一道长堤，两座城：经济特区、数据中心，还有坐巴士过关去吃午饭。' },
  { key: 'chips', name: '芯片大棋局', en: 'The Chip Chessboard', icon: 'cpu', hook: '一家新加坡公司、一张美国黑名单，牵动整个东南亚的数据中心。' },
  { key: 'money', name: '跟着钱走', en: 'Follow the Money', icon: 'dollar', hook: '建一个数据中心要几十亿美元：钱从哪里来，值不值得？' },
  { key: 'smalltalk', name: '轻松一刻', en: 'Small Talk', icon: 'coffee', hook: '尴尬瞬间、Z 世代、聊天气：标准英音，见面开场闲聊用得上。' }
];

const VIDEOS = [
  { id: 'LM-w0KHG45w', cat: 'chips', accent: ['us', 'unk'], title: 'Nvidia Blackwell Chips Turn Up at China Site Tied to Alice Huang', url: 'https://www.youtube.com/watch?v=LM-w0KHG45w', meta: 'Bloomberg Television · 3 分 41 秒 · 11 月 28 日发布', why: '英伟达最先进的 Blackwell 芯片出现在上海一个数据中心里，出口管制到底管不管用？不到 4 分钟，和东南亚数据中心被收紧的新闻直接相关，推荐今天先听。有人工英文字幕。', voices: '彭博《Surveillance》主持人 Tom Keene 和 Paul Sweeney（美式口音），采访彭博新闻市场策略师 Olivia Levieux（口音背景查不到，先不标）。' },
  { id: 'bpeDocK8V9Y', cat: 'twocities', accent: ['my'], title: 'On JS-SEZ special pass, US AI chip curbs: Msia Economy Minister Akmal Nasir', url: 'https://www.youtube.com/watch?v=bpeDocK8V9Y', meta: 'The Business Times · 2 分 32 秒 · 11 月 27 日发布', why: '马来西亚经济部长谈新柔经济特区：投资落地了多少、规划蓝图为什么推迟，以及美国芯片管制对马来西亚的影响。很短，适合反复听。只有自动字幕。', voices: '马来西亚经济部长 Akmal Nasir 接受新加坡《商业时报》采访，主要是他在说话。' },
  { id: 'b2tEOPUhTtQ', cat: 'giants', accent: ['unk', 'us'], title: "America's AI boom — From gold rush to political nightmare | DW News", url: 'https://www.youtube.com/watch?v=b2tEOPUhTtQ', meta: 'DW News · 8 分 31 秒 · 11 月 29 日发布', why: '德州一个小城的居民反对数据中心，从市议会辩论讲到选举和监管。很贴近你的城市规划视角：社区、选址、税收优惠，谁来拍板。只有自动字幕。', voices: '德国之声的旁白记者（简介没写名字，口音先不标），以及德州 Red Oak 的牧场主 Jazmin Villegas 等当地居民和官员（美式口音）。' },
  { id: 'W3SW67r-qgk', cat: 'money', accent: ['us'], title: 'How AI Data Centers Are Causing A Shortage Of Construction Workers And Raising Prices', url: 'https://www.youtube.com/watch?v=W3SW67r-qgk', meta: 'CNBC · 14 分 22 秒 · 11 月 28 日发布', why: '科技公司抢着建数据中心，电工、水管工不够用，工资和建造成本一起涨。以德州 Abilene 为例，讲清楚建一座数据中心的钱花在哪里。比较长，可以分两次听。有人工英文字幕。', voices: 'CNBC 的美国记者旁白，加上建筑行业协会、承包商和当地工人的采访，都是美式口音。' },
  { id: 'Q0Cgk4kKDfQ', cat: 'smalltalk', accent: ['uk'], title: 'Is Gen Z getting less intelligent? ⏲️ 6 Minute English', url: 'https://www.youtube.com/watch?v=Q0Cgk4kKDfQ', meta: 'BBC Learning English · 6 分 27 秒 · 11 月 26 日发布', why: '两位主持人聊 Z 世代考试成绩下滑，是不是和平板电脑取代课本有关，顺便教几个新词。轻松好懂，可以当闲聊话题。BBC 学英语最近两天没有新的常规节目，这是最新一期。网站有免费文字稿和练习。', voices: 'BBC 学英语的两位主持人 Georgie 和 Phil，英式口音。' }
];

const DAYS = [];
