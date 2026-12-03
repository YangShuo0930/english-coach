/* 英语教练 · 精选视频（分享版：不会每天更新） */

const WEEKLY = { label: '精选视频', labelEn: '', updated: '', fixed: true };

const ACCENTS = {
  uk: '英国 · 英式口音',
  us: '美国 · 美式口音',
  au: '澳大利亚 · 澳式口音',
  ca: '加拿大 · 加拿大口音',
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
  { id: 'flYQ6Ip5YvA', cat: 'power', accent: ['au'], title: 'Household bills could skyrocket if data centre power demands outpace energy supply | ABC NEWS', url: 'https://www.youtube.com/watch?v=flYQ6Ip5YvA', meta: 'ABC News (Australia) · 5 分 10 秒 · 12 月 3 日发布', why: '牛津经济研究院的新测算：如果数据中心用电增长快过新电源上线，澳大利亚家庭电费每年可能多出几百澳元。5 分钟左右，正好对上数据中心和电网、电价的话题，推荐今天先听。只有自动字幕。', voices: '澳大利亚广播公司 ABC 的新闻主播和记者，澳式口音（简介没写具体名字，按频道标）。' },
  { id: 'sxxxTJGAot4', cat: 'giants', accent: ['us'], title: 'Future of proposed data center in Southfield in question', url: 'https://www.youtube.com/watch?v=sxxxTJGAot4', meta: 'CBS Detroit · 2 分 21 秒 · 12 月 2 日发布', why: '密歇根州 Southfield 市长说开发商迟迟没交规划方案，这个数据中心项目可能落空。很短，能学到市政府审批、提交方案这类规划用语。有人工英文字幕。', voices: '底特律 CBS 电视台的主播和记者，美式口音（简介没写名字，按频道标）。' },
  { id: '_NMDP_c0ZfQ', cat: 'money', accent: ['au'], title: 'Data centre buildout preventing Australia sliding into recession: Ian Verrender | ABC NEWS', url: 'https://www.youtube.com/watch?v=_NMDP_c0ZfQ', meta: 'ABC News (Australia) · 3 分 21 秒 · 12 月 3 日发布', why: '澳大利亚最新 GDP 增长疲软，首席财经记者认为数据中心建设几乎是唯一撑住经济、避免衰退的力量。能听到投资怎样拉动 GDP 的说法。只有自动字幕。', voices: 'ABC 主播和首席财经记者 Ian Verrender，澳式口音。' },
  { id: 'jEe06Cmro7I', cat: 'chips', accent: ['us', 'uk'], title: 'Huang Says Nvidia Chips Diverted to China, Reversing Denials', url: 'https://www.youtube.com/watch?v=jEe06Cmro7I', meta: 'Bloomberg Podcasts · 6 分 5 秒 · 12 月 3 日发布', why: '黄仁勋在美国众议院闭门作证时承认英伟达芯片流入了中国，但没说是否违反出口管制。适合学 export controls、diverted、testimony 等芯片地缘政治的词。有人工英文字幕。', voices: '彭博电台的美国主持人（美式口音），连线彭博科技记者 Ed Ludlow（英国人，英式口音）。' },
  { id: 'Y8AsgoNhAv8', cat: 'smalltalk', accent: ['uk'], title: "Election victory for Spain's Conservatives | Learning English from the News", url: 'https://www.youtube.com/watch?v=Y8AsgoNhAv8', meta: 'BBC Learning English · 8 分 13 秒 · 12 月 2 日发布', why: '两位主持人用西班牙大选的新闻，讲解新闻标题里的几个常用词，比如联合政府 coalition。语速慢、解释清楚，网站有免费练习单。有人工英文字幕。', voices: 'BBC 学英语的两位主持人 Georgie 和 Becca，英式口音。' }
];

const DAYS = [];
