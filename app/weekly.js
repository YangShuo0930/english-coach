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
  it: '意大利口音',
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
  { id: 'TtkK7F-OrAQ', cat: 'giants', accent: ['us'], title: 'West Virginia governor says he was disappointed by AI data center building pause', url: 'https://www.youtube.com/watch?v=TtkK7F-OrAQ', meta: 'CBS News · 4 分 44 秒 · 12 月 12 日发布', why: '', voices: 'CBS News 24/7 节目 The Takeout 的主持人访谈西弗吉尼亚州州长 Patrick Morrisey，美式口音。' },
  { id: '143Iikrk7XU', cat: 'money', accent: ['uk', 'us'], title: 'AI Data Center Boom Faces Growing Roadblocks', url: 'https://www.youtube.com/watch?v=143Iikrk7XU', meta: 'Bloomberg Television · 8 分 17 秒 · 12 月 12 日发布', why: '', voices: 'Bloomberg Tech 主持人 Ed Ludlow（英式口音）和 Lisa Abramowicz（美式口音），访谈 Eastdil Secured 首席执行官 Mike Van Konynenburg（美式口音）。' },
  { id: 'fltPZ3UtpD0', cat: 'chips', accent: ['us'], title: 'Rep. Josh Gottheimer on Jensen Huang testimony: He was focused on cash over country', url: 'https://www.youtube.com/watch?v=fltPZ3UtpD0', meta: 'CNBC Television · 13 分 38 秒 · 12 月 11 日发布', why: '', voices: 'CNBC Squawk Box 主持人访谈新泽西州众议员 Josh Gottheimer，美式口音。' },
  { id: 'NJ0NCENujgI', cat: 'twocities', accent: ['unk', 'my'], title: 'Can Malaysia\u2019s data centre boom survive US curbs?', url: 'https://www.youtube.com/watch?v=NJ0NCENujgI', meta: 'NST Online（新海峡时报）· 9 分 31 秒 · 12 月 7 日发布', why: '', voices: '马来西亚《新海峡时报》的节目，旁白口音待确认；简介标签提到马来西亚投资贸易工业部长 Johari Abdul Ghani，马来西亚口音。' },
  { id: 'AeaSvauKFAQ', cat: 'smalltalk', accent: ['uk'], title: 'Climate change might affect your coffee! \u23f2\ufe0f 6 Minute English', url: 'https://www.youtube.com/watch?v=AeaSvauKFAQ', meta: 'BBC Learning English · 6 分 11 秒 · 12 月 10 日发布', why: '', voices: 'BBC Learning English 主持人 Neil 和 Georgie，英式口音。' }
];

const DAYS = [];
