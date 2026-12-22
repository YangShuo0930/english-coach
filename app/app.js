'use strict';
/* 英语教练 English Coach · v2 简洁版 */

/* ---------- 小工具 ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六'];
const fmtDay = k => { const d = parseDay(k); return `${d.getMonth() + 1}月${d.getDate()}日 周${WEEKDAY[d.getDay()]}`; };
const shortDay = k => { const d = parseDay(k); return `${d.getMonth() + 1}/${d.getDate()}`; };
const fmtDur = s => `${Math.floor(s / 60)}:${pad(s % 60)}`;

/* ---------- 界面语言和外观（「设置」里可以换） ----------
   S.settings.lang：'en' 全英文（默认）/ 'zh' 中文。L('中文', 'English') 按现在的语言取一个。
   S.settings.theme：'light' 白天（默认）/ 'dark' 夜间。查词结果里的中文意思不管哪种语言都保留。 */
const EN = () => { try { return S.settings.lang !== 'zh'; } catch (e) { return true; } };
const L = (zh, en) => (EN() ? en : zh);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const mdText = d => (EN() ? `${MON[d.getMonth()]} ${d.getDate()}` : `${d.getMonth() + 1} 月 ${d.getDate()} 日`);
const wdText = d => (EN() ? WD_EN[d.getDay()] : `周${WEEKDAY[d.getDay()]}`);
const mdwText = d => (EN() ? `${WD_EN[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}` : `${mdText(d)} ${wdText(d)}`);
// 视频列表里的中文日期（「11 月 27 日」「10天前」）在英文界面里换成英文
const AGO_EN = { '秒': 'second', '分钟': 'minute', '小时': 'hour', '天': 'day', '周': 'week', '个月': 'month', '年': 'year' };
function dateText(s) {
  if (!EN() || !s) return s || '';
  let m = String(s).trim().match(/^(\d{1,2})\s*月\s*(\d{1,2})\s*日$/);
  if (m) return `${MON[m[1] - 1]} ${+m[2]}`;
  m = String(s).trim().match(/^(直播时间[:：]?\s*)?(\d+)\s*(秒|分钟|小时|天|周|个月|年)前(直播过)?$/);
  if (m) return `${m[1] || m[4] ? 'Streamed ' : ''}${m[2]} ${AGO_EN[m[3]]}${+m[2] === 1 ? '' : 's'} ago`;
  return INFO_EN[String(s).trim()] || s;
}
// 你的 YouTube 账号是中文界面：首页上方的分类名读回来是中文（加了 hl=en 也一样）。英文界面里显示成英文，点的时候还是用原来的名字
const CHIP_EN = {
  '全部': 'All', '游戏': 'Gaming', '电子游戏': 'Video games', '播客': 'Podcasts', '音乐': 'Music', '合辑': 'Mixes', '直播': 'Live', '新闻': 'News', '体育': 'Sports',
  '动画': 'Animation', '动漫': 'Anime', '喜剧': 'Comedy', '情景喜剧': 'Sitcoms', '脱口秀': 'Stand-up comedy', '访谈节目': 'Talk shows', '真人秀': 'Reality TV',
  '烹饪': 'Cooking', '美食': 'Food', '自然': 'Nature', '旅游': 'Travel', '旅行': 'Travel', '最近上传': 'Recently uploaded', '已观看': 'Watched', '发现新视频': 'New to you',
  '动作冒险游戏': 'Action-adventure games', '动作游戏': 'Action games', '角色扮演游戏': 'Role-playing games', '策略游戏': 'Strategy games', '模拟游戏': 'Simulation games',
  '赛车游戏': 'Racing games', '射击游戏': 'Shooter games', '恐怖游戏': 'Horror games', '独立游戏': 'Indie games', '沙盒游戏': 'Sandbox games', '手机游戏': 'Mobile games',
  '游戏实况': "Let's plays", '侠盗猎车手': 'Grand Theft Auto', '我的世界': 'Minecraft', '英雄联盟': 'League of Legends', '原神': 'Genshin Impact',
  '足球': 'Football', '篮球': 'Basketball', '健身': 'Fitness', '科技': 'Technology', '科学': 'Science', '汽车': 'Cars', '时尚': 'Fashion', '美妆': 'Beauty',
  '电影': 'Movies', '电视剧': 'TV dramas', '纪录片': 'Documentaries', '教育': 'Education', '历史': 'History', '数学': 'Mathematics', '物理学': 'Physics',
  '人工智能': 'Artificial intelligence', '编程': 'Programming', '计算机编程': 'Computer programming', '商业': 'Business', '金融': 'Finance', '投资': 'Investing',
  '经济学': 'Economics', '政治': 'Politics', '哲学': 'Philosophy', '心理学': 'Psychology', '说唱': 'Rap', '嘻哈音乐': 'Hip hop', '流行音乐': 'Pop music',
  '古典音乐': 'Classical music', '摇滚乐': 'Rock music', '爵士乐': 'Jazz', '华语流行乐': 'Mandopop', '放松音乐': 'Relaxing music', '原声音乐': 'Soundtracks',
  '钢琴': 'Piano', '吉他': 'Guitar', '宠物': 'Pets', '猫': 'Cats', '狗': 'Dogs', '建筑': 'Architecture', '城市规划': 'Urban planning', '室内设计': 'Interior design',
  '设计': 'Design', '艺术': 'Art', '绘画': 'Painting', '摄影': 'Photography', '手工': 'Crafts', '园艺': 'Gardening', '户外休闲': 'Outdoor recreation', '露营': 'Camping',
  '徒步旅行': 'Hiking', '有声读物': 'Audiobooks', '冥想': 'Meditation', '学英语': 'Learning English', '英语': 'English', '语言学习': 'Language learning', '热门': 'Trending', '最新': 'Latest'
};
const chipText = n => (EN() ? CHIP_EN[n] || n : n);
// 视频卡片上的几个中文小词
const INFO_EN = { '播放列表': 'Playlist', '直播': 'Live', '正在直播': 'Live now', '首映': 'Premiere', '即将首映': 'Premiering soon', '合辑': 'Mix' };
// 字体（「设置」里可以换）：从 Google Fonts 在线加载，第一次用会下载一点字体文件；没联网就用电脑自带的字体
const FONTS = {
  inter: { label: 'Inter', css: 'family=Inter:wght@400;500;600;700' },
  manrope: { label: 'Manrope', css: 'family=Manrope:wght@400;500;600;700' },
  serif: { label: 'Newsreader', css: 'family=Inter:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600' },
  system: { label: 'Segoe UI', css: '' }
};
const fontKey = () => (FONTS[S.settings.font] ? S.settings.font : 'inter');
// 把语言、白天 / 夜间、字体用到整个页面上
function applyLook() {
  const r = document.documentElement;
  r.dataset.theme = S.settings.theme === 'dark' ? 'dark' : 'light';
  const fk = fontKey(), css = FONTS[fk].css;
  r.dataset.font = fk;
  const href = css ? `https://fonts.googleapis.com/css2?${css}&display=swap` : '';
  let link = document.getElementById('fontCss');
  if (!link) { link = document.createElement('link'); link.id = 'fontCss'; link.rel = 'stylesheet'; document.head.appendChild(link); }
  if (href && link.getAttribute('href') !== href) link.href = href;
  link.disabled = !href;
  r.lang = EN() ? 'en' : 'zh-CN';
  document.title = L('英语教练', 'English Coach');
}

/* ---------- 线条图标 ---------- */
const ICONS = {
  home: '<path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  play: '<circle cx="12" cy="12" r="9.5"/><path d="M10 8.6v6.8l5.4-3.4z"/>',
  book: '<path d="M2.5 4.5h6A3.5 3.5 0 0 1 12 8v12a2.5 2.5 0 0 0-2.5-2.5h-7z"/><path d="M21.5 4.5h-6A3.5 3.5 0 0 0 12 8v12a2.5 2.5 0 0 1 2.5-2.5h7z"/>',
  layers: '<path d="M12 3 2.5 8 12 13l9.5-5z"/><path d="m2.5 16 9.5 5 9.5-5"/><path d="m2.5 12 9.5 5 9.5-5"/>',
  plist: '<path d="M3 6h13M3 11h13M3 16h8"/><path d="m15.5 14.2 5.5 3.3-5.5 3.3z"/>',
  mic: '<rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M19 11a7 7 0 0 1-14 0"/><path d="M12 18v3.5M8.5 21.5h7"/>',
  clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2.5" width="8" height="4" rx="1"/><path d="M8.5 12h7M8.5 16h5"/>',
  message: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  chevDown: '<path d="m6 9 6 6 6-6"/>',
  checkCircle: '<circle cx="12" cy="12" r="9.5"/><path d="m8 12.4 2.8 2.8 5.4-5.6"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3.5 2"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  volume: '<path d="M11 5 6 9H2.5v6H6l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9.5 9.5 0 0 1 0 13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M3 6h18M8 6V4.5A1.5 1.5 0 0 1 9.5 3h5A1.5 1.5 0 0 1 16 4.5V6M18.5 6l-.8 13.1a2 2 0 0 1-2 1.9H8.3a2 2 0 0 1-2-1.9L5.5 6"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  star: '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z"/>',
  edit: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
  search: '<circle cx="11" cy="11" r="7.5"/><path d="m21 21-4.5-4.5"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  rotate: '<path d="M1 4v6h6"/><path d="M3.5 15a9 9 0 1 0 2.1-9.4L1 10"/>',
  buoy: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="4"/><path d="m5.3 5.3 3.9 3.9M14.8 14.8l3.9 3.9M14.8 9.2l3.9-3.9M5.3 18.7l3.9-3.9"/>',
  target: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  repeat: '<path d="m17 1 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 23-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  video: '<path d="m22 8-6 4 6 4z"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  folder: '<path d="M21 18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4.5l2 3H19a2 2 0 0 1 2 2z"/>',
  tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
  feather: '<path d="M20.2 12.2a6 6 0 0 0-8.5-8.5L5 10.5V19h8.5z"/><path d="M16 8 2 22M17.5 15H9"/>',
  timer: '<circle cx="12" cy="13" r="8.5"/><path d="M12 9v4l2.5 2M9.5 2h5"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  map: '<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4z"/><path d="M8 2v16M16 6v16"/>',
  cpu: '<rect x="4.5" y="4.5" width="15" height="15" rx="2"/><rect x="9" y="9" width="6" height="6" rx=".5"/><path d="M9 1.5v3M15 1.5v3M9 19.5v3M15 19.5v3M19.5 9h3M19.5 15h3M1.5 9h3M1.5 15h3"/>',
  dollar: '<path d="M12 1.5v21M17 5.5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  coffee: '<path d="M17.5 8h1a3.5 3.5 0 0 1 0 7h-1"/><path d="M2.5 8h15v8a4.5 4.5 0 0 1-4.5 4.5H7A4.5 4.5 0 0 1 2.5 16z"/><path d="M6.5 1.5v3M10 1.5v3M13.5 1.5v3"/>',
  headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
  subs: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M6.5 12.5h4M13 12.5h4.5M6.5 15.5h7M15.5 15.5h2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.6 3.9 5.8 3.9 9.5s-1.3 6.9-3.9 9.5c-2.6-2.6-3.9-5.8-3.9-9.5s1.3-6.9 3.9-9.5z"/>'
};
const ic = (n, s = 20, sw = 1.5) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* ---------- 学习记录（保存在本机） ---------- */
const KEY = 'english-coach-v1';
const blank = () => ({
  checks: {}, notes: [], cardStatus: {}, reviews: {}, videos: [], watched: {}, hiddenVideos: [],
  script: null, settings: { voice: '', rate: 0.95, listenRate: 1, claudeChat: '', lang: 'en', theme: 'light', font: 'inter' }, lastView: 'today',
  listen: { cur: null, v: {} },
  // 学习时间（自动记录）：每天学了多少秒、每个视频听了多久；goal 每天目标（分钟）
  study: { days: {}, goal: 60 },
  // 历史记录：看过的视频 { 视频编号: { 标题、频道、时长等（视频换掉了也能显示）, first 第一次看, last 最近一次看, opens 打开过几次 } }
  history: {},
  // 已经知道没有英文字幕的视频 { YouTube 编号: 'none' 没有字幕 / 'zh' 只有中文 }：卡片上标出来，不再一遍遍去取
  noTx: {},
  // 收藏的表达 { 小写的词或短语: { word, us, uk, trs 中文意思, def 英文解释, ex 例句, occ 出处（视频、第几句、原文）, at 第一次收藏, last 最近一次 } }
  saved: {},
  // 收藏的视频 { 视频编号: { 标题、频道、时长等（视频换掉了也能显示）, at 收藏的时间 } }
  savedVideos: {},
  // BBC 6 分钟英语：每一集对上的 YouTube 视频 { 集号 YYMMDD: { v YouTube 编号, dur 时长 } }，对上过一次就不用再找
  bbc: {},
  // 背单词（按艾宾浩斯遗忘曲线复习）：srs 每个词的记忆状态，words 精听时查过的词，daily 每天学几个新词，
  // auto 查过的词也拿来背，dc 也背内置的数据中心词汇，say 出现单词时自动读一遍，days 每天新学 / 复习了几个
  vocab: { srs: {}, words: {}, daily: 20, auto: true, dc: false, say: true, days: {} }
});
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = Object.assign(blank(), JSON.parse(raw));
      d.settings = Object.assign(blank().settings, d.settings);
      d.listen = Object.assign(blank().listen, d.listen);
      d.study = Object.assign(blank().study, d.study);
      ['pomo', 'focus', 'brk'].forEach(k => delete d.study[k]);   // 番茄钟已经去掉了
      if (!d.history || typeof d.history !== 'object') d.history = {};
      if (!d.noTx || typeof d.noTx !== 'object') d.noTx = {};
      if (!d.saved || typeof d.saved !== 'object' || Array.isArray(d.saved)) d.saved = {};
      if (!d.savedVideos || typeof d.savedVideos !== 'object' || Array.isArray(d.savedVideos)) d.savedVideos = {};
      if (!d.bbc || typeof d.bbc !== 'object' || Array.isArray(d.bbc)) d.bbc = {};
      d.vocab = Object.assign(blank().vocab, d.vocab && typeof d.vocab === 'object' ? d.vocab : {});
      ['srs', 'words', 'days'].forEach(k => { if (!d.vocab[k] || typeof d.vocab[k] !== 'object' || Array.isArray(d.vocab[k])) d.vocab[k] = {}; });
      return d;
    }
  } catch (e) { /* 读取失败就用空记录 */ }
  return blank();
}
let S = load();
/* 存储分两处：视频字幕（每句的文字和时间）很大，放在 IndexedDB（容量很大）；
   其余学习记录（进度、收藏、学习时间……）放在 localStorage（每个网站只有约 5 MB）。
   启动时先把字幕从 IndexedDB 读回来（txInit），读好以前不写 localStorage，免得把还没读回来的字幕当成没有。 */
const txSaved = new Map();   // 视频编号 → 已经写进 IndexedDB 的那份句子（同一个数组就不用再写）
let txReady = false, txFailed = false, txQueue = Promise.resolve();
function slimState() {
  const v = {};
  for (const [id, x] of Object.entries(S.listen.v || {})) { const { sents, ...rest } = x || {}; v[id] = rest; }
  return Object.assign({}, S, { listen: Object.assign({}, S.listen, { v }) });
}
function save() {
  if (!txReady && !txFailed) return;   // 还在启动：txInit 结束时会存一次
  try { localStorage.setItem(KEY, JSON.stringify(txReady ? slimState() : S)); }
  catch (e) { toast(L('保存失败：', 'Could not save: ') + e.message); }
  syncTx();
}
// 把新的 / 变了的字幕写进 IndexedDB，删掉不再需要的
function syncTx() {
  if (!txReady) return;
  const puts = [], dels = [];
  for (const [id, x] of Object.entries(S.listen.v || {})) {
    if (x && Array.isArray(x.sents) && txSaved.get(id) !== x.sents) { puts.push({ id, sents: x.sents }); txSaved.set(id, x.sents); }
  }
  for (const id of [...txSaved.keys()]) if (!S.listen.v[id]) { dels.push(id); txSaved.delete(id); }
  if (!puts.length && !dels.length) return;
  txQueue = txQueue
    .then(() => DB.tx('tx', 'readwrite', st => { puts.forEach(p => st.put(p)); dels.forEach(d => st.delete(d)); }))
    .catch(e => { puts.forEach(p => txSaved.delete(p.id)); toast(L('字幕保存失败：', 'Could not save subtitles: ') + ((e && e.message) || e)); });
}
// 启动时：读回字幕；旧版存在 localStorage 里的字幕搬到 IndexedDB（搬好以后才把 localStorage 瘦身）
async function txInit() {
  try {
    const recs = await DB.all('tx');
    const byId = new Map(recs.map(r => [r.id, r.sents]));
    const moving = Object.entries(S.listen.v || {}).filter(([, x]) => x && Array.isArray(x.sents));
    if (moving.length) await DB.tx('tx', 'readwrite', st => { moving.forEach(([id, x]) => st.put({ id, sents: x.sents })); });
    moving.forEach(([id, x]) => txSaved.set(id, x.sents));
    for (const [id, x] of Object.entries(S.listen.v || {})) {
      if (x && Array.isArray(x.sents)) continue;
      const s = byId.get(id);
      if (Array.isArray(s)) { x.sents = s; txSaved.set(id, s); }
      else delete S.listen.v[id];   // 字幕找不到了：打开这个视频时会重新去取
    }
    const orphans = [...byId.keys()].filter(id => !S.listen.v[id]);
    if (orphans.length) await DB.tx('tx', 'readwrite', st => { orphans.forEach(id => st.delete(id)); });
    txReady = true;
  } catch (e) {
    txFailed = true;   // IndexedDB 用不了：照旧全部存在 localStorage
  }
  dropForeignTranscripts();
  dropStalePrefetch();
  save();
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ---------- 本地数据库：录音和自己的照片 ---------- */
const DB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('english-coach', 3);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('recs')) db.createObjectStore('recs', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('tx')) db.createObjectStore('tx', { keyPath: 'id' });   // 视频字幕
      };
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(store, mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode);
      const req = fn(t.objectStore(store));
      t.oncomplete = () => res(req ? req.result : undefined);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  },
  all(store) { return this.tx(store, 'readonly', st => st.getAll()); },
  put(store, item) { return this.tx(store, 'readwrite', st => st.put(item)); },
  del(store, id) { return this.tx(store, 'readwrite', st => st.delete(id)); },
  clear(store) { return this.tx(store, 'readwrite', st => st.clear()); }
};

/* ---------- 风景照片 ---------- */
let userPhotos = [];
async function loadUserPhotos() {
  try {
    const items = await DB.all('photos');
    userPhotos.forEach(p => URL.revokeObjectURL(p.url));
    userPhotos = items.sort((a, b) => a.ts - b.ts).map(p => ({ id: p.id, url: URL.createObjectURL(p.blob) }));
  } catch (e) { userPhotos = []; }
}
const photoList = () => (userPhotos.length ? userPhotos.map(p => p.url) : PHOTOS);
const photo = i => { const l = photoList(); return l[((i % l.length) + l.length) % l.length]; };
function shrinkImage(file, max) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * r);
      c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => (b ? res(b) : rej(new Error('转换失败'))), 'image/jpeg', 0.86);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('无法读取图片')); };
    img.src = url;
  });
}

/* ---------- 朗读（电脑自带的英文声音） ---------- */
let voices = [];
function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  voices = speechSynthesis.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang));
}
if ('speechSynthesis' in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = () => { loadVoices(); if (current === 'settings') render(); };
}
function pickVoice() {
  if (S.settings.voice) {
    const v = voices.find(x => x.name === S.settings.voice);
    if (v) return v;
  }
  return voices.find(v => /natural/i.test(v.name) && /en-US/i.test(v.lang))
    || voices.find(v => /en-US/i.test(v.lang))
    || voices[0] || null;
}
function speak(text, rate) {
  if (!('speechSynthesis' in window)) { toast(L('这台电脑暂时不支持朗读', 'Read-aloud is not available on this computer')); return; }
  speechSynthesis.cancel();
  const make = voice => {
    const u = new SpeechSynthesisUtterance(text);
    if (voice) { u.voice = voice; u.lang = voice.lang; } else { u.lang = 'en-US'; }
    u.rate = rate || S.settings.rate || 0.95;
    return u;
  };
  const v = pickVoice();
  const u = make(v);
  u.onerror = e => {
    // 联网声音不可用时，换成电脑自带的声音
    if (v && !v.localService && e.error !== 'interrupted' && e.error !== 'canceled') {
      const local = voices.find(x => x.localService);
      if (local) speechSynthesis.speak(make(local));
    }
  };
  speechSynthesis.speak(u);
}
const spk = (text, size = 18) => `<button class="icon-btn sm" title="听发音" data-say="${esc(text)}">${ic('volume', size)}</button>`;

/* ---------- 计划与打卡 ---------- */
const WORDS = [];
VOCAB.forEach(g => g.items.forEach(([en, cn, ex]) => WORDS.push({ id: WORDS.length + 1, g: g.key, en, cn, ex })));

function weekOf(k) {
  for (const w of WEEKS) if (k >= w.start && k <= w.end) return w;
  return k < WEEKS[0].start ? WEEKS[0] : null;
}
const dayNo = (k = dayKey()) => Math.max(1, Math.round((parseDay(k) - parseDay(WEEKS[0].start)) / 864e5) + 1);
const practiced = k => Array.isArray(S.checks[k]) && S.checks[k].some(Boolean);
function streak() {
  const d = new Date();
  if (!practiced(dayKey(d))) {
    d.setDate(d.getDate() - 1);
    if (!practiced(dayKey(d))) return 0;
  }
  let n = 0;
  while (practiced(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const allVideos = () => VIDEOS.filter(v => !S.hiddenVideos.includes(v.id)).concat(S.videos);
const catOf = key => CATEGORIES.find(c => c.key === key) || null;
function catProgress(key) {
  const l = allVideos().filter(v => v.cat === key);
  return { n: l.length, w: l.filter(v => S.watched[v.id]).length };
}
const catDone = key => { const p = catProgress(key); return p.n > 0 && p.w === p.n; };
// 只显示今天有视频的主题（视频每天换成 5 个，不一定每个主题都有）
const liveCats = () => CATEGORIES.filter(k => allVideos().some(v => v.cat === k.key));

/* ---------- 各页面的状态 ---------- */
const noteUI = { filter: 'all', q: '', editing: null };
const videoUI = { cat: 'all' };
const browseUI = { cat: 'all' };
const cardUI = { group: 'all', deck: null, pos: 0, flipped: false, shuffle: false };
const reviewUI = { date: null };
const PRESETS = ['视频复述', '1 分钟口语稿', '3 分钟项目介绍', '论文 5 句话总结', '自由练习'];
const recorderUI = { label: PRESETS[0] };
const targetSec = l => ({ '视频复述': 90, '1 分钟口语稿': 60, '3 分钟项目介绍': 180 })[l] || 0;
let rec = null;
let recUrls = [];
let countdown = null;

/* ---------- 公共组件 ---------- */
function banner(idx, eyebrow, title, sub, num) {
  return `<header class="banner" style="background-image:url('${photo(idx)}')">
    <div class="banner-in"><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>
    <div class="num">${num}</div></header>`;
}
const ACC = typeof ACCENTS === 'object' ? ACCENTS : { unk: '口音待确认' };
// 英文界面的口音名字（weekly.js 里有 ACCENTS_EN 就优先用那个）
const ACC_EN = Object.assign({ uk: 'British accent', us: 'American accent', au: 'Australian accent', nz: 'New Zealand accent', ie: 'Irish accent', sco: 'Scottish accent',
  ca: 'Canadian accent', za: 'South African accent', sg: 'Singaporean accent', my: 'Malaysian accent', in: 'Indian accent', ph: 'Filipino accent', hk: 'Hong Kong accent',
  cn: 'Chinese accent', jp: 'Japanese accent', kr: 'Korean accent', ng: 'Nigerian accent', ke: 'Kenyan accent', nl: 'Dutch accent', de: 'German accent', fr: 'French accent',
  es: 'Spanish accent', it: 'Italian accent', unk: 'Accent unconfirmed' }, typeof ACCENTS_EN === 'object' ? ACCENTS_EN : {});
const accName = a => (EN() ? ACC_EN[a] || ACC[a] || ACC_EN.unk : ACC[a] || ACC.unk);
// 视频卡片和精听页顶上只显示查证过的口音；查不到的（口音待确认）就不显示
function knownAccents(v) {
  return (v.accent || []).filter(a => a !== 'unk' && ACC[a]).map(a => `<span class="tag ac">${esc(accName(a))}</span> `).join('');
}
function accentTags(v) {
  const list = v.accent && v.accent.length ? v.accent : ['unk'];
  return list.map(a => `<span class="tag ac${a === 'unk' ? ' unk' : ''}">${esc(accName(a))}</span> `).join('');
}
// 视频列表用的小工具：从 meta（比如「CNA · 3 分 42 秒 · 11 月 27 日发布」）里取频道、时长、发布日期
const metaParts = v => String(v.meta || '').split(' · ').map(s => s.trim());
const chanOf = v => v.ch || metaParts(v)[0] || (v.custom ? L('我添加的', 'Added by me') : '');
function durOf(v) {
  if (v.dur) return v.dur;
  const m = String(v.meta || '');
  const h = +(m.match(/(\d+)\s*小时/) || [0, 0])[1], mi = +(m.match(/(\d+)\s*分/) || [0, 0])[1], s = +(m.match(/(\d+)\s*秒/) || [0, 0])[1];
  if (!h && !mi && !s) return '';
  return h ? `${h}:${pad(mi)}:${pad(s)}` : `${mi}:${pad(s)}`;
}
const dateOf = v => (v.when != null ? v.when : (metaParts(v).find(p => /发布$/.test(p)) || '').replace(/发布$/, '').trim());

/* ---------- 学习时间：自动记录 ----------
   怎么记：在精听页面上听视频就自动计时——视频在播放，或者 3 分钟内动过键盘 / 鼠标，就算在学习；
   离开精听页、窗口最小化，或者 3 分钟没动静、视频也没在播放，就自动停下。
   S.study.days['2026-11-29'] = { sec 学了多少秒, vids { 视频编号: 秒 } }；S.study.goal 每天目标（分钟） */
const studyUI = { lastTick: Date.now(), lastActive: Date.now(), dirty: false, lastSave: Date.now() };
const studyDay = (k = dayKey()) => S.study.days[k] || (S.study.days[k] = { sec: 0, vids: {} });
const fmtMin = sec => { const m = Math.floor((sec || 0) / 60); return m >= 60 ? L(`${Math.floor(m / 60)} 小时 ${m % 60} 分`, `${Math.floor(m / 60)} h ${m % 60} min`) : L(`${m} 分钟`, `${m} min`); };
// 真的在放（「停住」时视频其实在静音慢放循环，不算在放）
function ytPlaying() { try { return !!(yt.player && yt.ready && yt.player.getPlayerState() === 1); } catch (e) { return false; } }
// 在学：精听页上（视频在放，或者 3 分钟内动过键盘 / 鼠标），或者正在背一组单词（3 分钟内动过）
const isStudying = now => document.visibilityState === 'visible' && (
  (current === 'listen' && (now - studyUI.lastActive < 180000 || ytPlaying())) ||
  (current === 'browse' && browseTab() === 'words' && !!vocabUI.sess && vocabUI.sess.stage !== 'done' && now - studyUI.lastActive < 180000));
// 每秒走一次：在学就把这一秒记上（窗口在后台时计时器会变慢，所以按实际过去的时间算，最多算 90 秒）；每 30 秒存一次
function studyTick() {
  const now = Date.now(), dt = Math.min(90, (now - studyUI.lastTick) / 1000);
  studyUI.lastTick = now;
  if (dt > 0 && isStudying(now)) {
    const d = studyDay();
    d.sec += dt;
    const v = current === 'listen' ? listenVideo() : null;   // 背单词的时间只算总时间，不算到某个视频上
    if (!v) d.wsec = (d.wsec || 0) + dt;
    if (v) {
      d.vids[v.id] = (d.vids[v.id] || 0) + dt;
      if (S.history[v.id]) S.history[v.id].last = now;   // 历史记录里的「最近一次看」跟着更新
    }
    studyUI.dirty = true;
  }
  if (studyUI.dirty && now - studyUI.lastSave > 30000) { studyUI.dirty = false; studyUI.lastSave = now; save(); }
  paintStudy();
}
/* 句子统计
   练过：一句放到结尾（自动停下的那一刻）算练过一句；没放完就跳到别的句子时，听了 80% 以上也算（creditPartial）。同一天同一句只算一次。S.study.days[日期].sents 记数，从加上这个功能那天开始算。
   「听会了」功能已经去掉（用户觉得没用）；每个视频改成记「听到了第几句」：it.far = 练过的最靠后的那一句。 */
// 一个视频听到了第几句（0 开始；-1 = 还没开始）。以前没记 far 的，按现在的位置算
const farOf = it => (it ? (it.far != null ? it.far : (it.pos || 0) - 1) : -1);
function notePractised(v, idx) {
  if (!v || idx == null) return;
  const lv = S.listen.v[v.id];
  if (lv && idx > farOf(lv)) lv.far = idx;
  const k = dayKey();
  if (!S.study.seen || S.study.seen.day !== k) S.study.seen = { day: k, keys: {} };
  const key = v.id + '|' + idx;
  if (S.study.seen.keys[key]) return;
  S.study.seen.keys[key] = 1;
  const d = studyDay(k);
  d.sents = (d.sents || 0) + 1;
  if (!S.study.sentsFrom) S.study.sentsFrom = k;
  studyUI.dirty = true;
}

function studyStreak() {
  // 连续学习：每天学满 5 分钟算一天；今天还没满就从昨天往前数
  const ok = d => ((S.study.days[dayKey(d)] || {}).sec || 0) >= 300;
  const d = new Date();
  if (!ok(d)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (ok(d) && n < 3650) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const goalText = sec => { const pct = Math.floor(sec / 60 / S.study.goal * 100); return L(`每天目标 ${S.study.goal} 分钟 · ${pct >= 100 ? '今天的目标完成了' : `已完成 ${pct}%`}`, `Daily goal ${S.study.goal} min · ${pct >= 100 ? 'goal reached today' : `${pct}% done`}`); };
// 「学习时间」那一栏开着时，每秒更新今天的数字（不重画页面）
function paintStudy() {
  if (current !== 'browse' || browseTab() !== 'study') return;
  const d = studyDay(), td = $('#stToday'), gb = $('#stGoalBar'), gt = $('#stGoalTxt');
  if (td) td.textContent = fmtMin(d.sec);
  if (gb) gb.style.width = Math.min(100, d.sec / 60 / S.study.goal * 100).toFixed(1) + '%';
  if (gt) gt.textContent = goalText(d.sec);
}
// 每天目标的档位（分钟）。「最近一个月」日历的颜色也按这几档分深浅
const GOAL_LEVELS = [30, 45, 60, 90, 120, 150, 180, 210, 240];
function studyHtml() {
  const st = S.study, d = studyDay();
  const chips = (vals, cur) => vals.map(v => `<button class="chip ${v === cur ? 'on' : ''}" data-sg="${v}">${v}</button>`).join('');
  // 今天：学了多久、目标进度、听了哪些视频
  const vids = Object.entries(d.vids || {}).filter(([, s]) => s >= 30).sort((a, b) => b[1] - a[1]).slice(0, 8)
    .map(([id, s]) => { const v = findVid(id); return v ? `<li><span>${esc(v.title)}</span><b>${s >= 60 ? fmtMin(s) : L('不到 1 分钟', 'under 1 min')}</b></li>` : ''; }).join('');
  const todayPanel = `<section class="panel st-today">
      <div class="sec-h"><h2>${L('今天', 'Today')}</h2></div>
      <div class="st-today-in">
        <div>
          <div class="st-k">${L('学习时间', 'Study time')}</div>
          <div class="st-big" id="stToday">${fmtMin(d.sec)}</div>
          <div class="st-gbar"><i id="stGoalBar" style="width:${Math.min(100, d.sec / 60 / st.goal * 100).toFixed(1)}%"></i></div>
          <div class="st-goal"><span id="stGoalTxt">${goalText(d.sec)}</span><span class="st-gset">${L('改目标', 'Goal')} ${chips(GOAL_LEVELS, st.goal)}</span></div>
          <p class="st-how">${L('怎么记录：在精听页面上听视频、或者在「背单词」里背一组词，就自动计时，不用手动开始。视频在播放，或者 3 分钟内动过键盘、鼠标，就算在学习；离开这两个地方、窗口最小化，或者 3 分钟没动静、视频也没在播放，就自动停下。', 'How it works: time is recorded automatically while you listen on the listening page or study a set in Words, with nothing to start. It counts while a video is playing, or if you used the keyboard or mouse in the last 3 minutes. It stops when you leave those pages, minimise the window, or nothing happens for 3 minutes and no video is playing.')}</p>
        </div>
        <div>
          <div class="st-k">${L('今天听的视频', 'Videos today')}</div>
          ${vids ? `<ul class="st-vids">${vids}</ul>` : `<p class="hint" style="margin:8px 0 0">${L('还没有。点一个视频进去精听，时间会自动记在这里。', 'None yet. Open a video to start listening and the time will show up here.')}</p>`}
        </div>
      </div>
    </section>`;
  // 句子：今天、最近 7 天、一共练过多少句，最多的一天；下面是最近 7 天每天一根柱子
  const today = dayKey();
  const sentsOf = k => (S.study.days[k] || {}).sents || 0;
  const pracAll = Object.values(S.study.days).reduce((a, r) => a + (r.sents || 0), 0);
  const from = S.study.sentsFrom ? parseDay(S.study.sentsFrom) : new Date();
  const bestK = Object.keys(S.study.days).reduce((b, k) => (sentsOf(k) > sentsOf(b || k) || !b ? k : b), ''), bestN = bestK ? sentsOf(bestK) : 0;
  const stat = (k, n, sub) => `<div class="ss-s"><div class="st-k">${k}</div><div class="ss-n">${n.toLocaleString('en-US')}</div>${sub ? `<div class="ss-sub">${sub}</div>` : ''}</div>`;
  const sDays = Array.from({ length: 7 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() - 6 + i); return x; });
  const sv = sDays.map(x => sentsOf(dayKey(x)));
  const week = sv.reduce((a, n) => a + n, 0);
  const sTop = Math.max(10, ...sv) * 1.15;
  const sCols = sDays.map((x, i) => {
    const p = sv[i], isToday = i === 6, h = p / sTop * 100;
    return `<div class="st-col ss-col ${isToday ? 'today' : ''}" tabindex="0" aria-label="${mdText(x)} ${L(`练过 ${p} 句`, `${p} sentences`)}">
        ${isToday && p ? `<span class="st-val" style="bottom:calc(${h.toFixed(1)}% + 6px)">${p}</span>` : ''}
        <i class="st-bar ${p ? '' : 'zero'}" style="height:${p ? Math.max(1.5, h).toFixed(1) + '%' : '2px'}"></i>
        <span class="st-tip" style="bottom:calc(${h.toFixed(1)}% + 10px)"><b>${mdwText(x)}</b>${L(`练过 ${p} 句`, ` ${p} sentence${p === 1 ? '' : 's'}`)}</span>
        <span class="st-day">${isToday ? L('今天', 'Today') : wdText(x)}<em>${x.getMonth() + 1}/${x.getDate()}</em></span>
      </div>`;
  }).join('');
  const sentsPanel = `<section class="panel st-sents">
      <div class="sec-h"><h2>${L('句子', 'Sentences')}</h2><span class="muted">${L('一句至少听了 80% 算练过一句（同一句一天只算一次）', 'A sentence counts once you have heard at least 80% of it (each counts once a day)')}</span></div>
      <div class="ss-wrap">
        <div class="ss-stats">
          ${stat(L('今天', 'Today'), sentsOf(today))}
          ${stat(L('最近 7 天', 'Last 7 days'), week)}
          ${stat(L('一共', 'In total'), pracAll, L(`从 ${from.getMonth() + 1} 月 ${from.getDate()} 日开始记`, `since ${mdText(from)}`))}
          ${stat(L('最多的一天', 'Best day'), bestN, bestN ? mdText(parseDay(bestK)) : '')}
        </div>
        <div class="ss-week">
          <div class="ss-legend"><span>${L('最近 7 天每天练过的句子', 'Sentences per day, last 7 days')}</span></div>
          <div class="st-plot ss-plot">${sCols}</div>
        </div>
      </div>
    </section>`;
  // 最近 7 天：每天学习分钟数的柱状图，虚线是每天的目标
  const days = Array.from({ length: 7 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() - 6 + i); return x; });
  const mins = days.map(x => Math.floor(((S.study.days[dayKey(x)] || {}).sec || 0) / 60));
  const top = Math.max(st.goal, ...mins) * 1.15;
  const cols = days.map((x, i) => {
    const m = mins[i], h = m / top * 100, isToday = i === 6;
    return `<div class="st-col ${isToday ? 'today' : ''}" tabindex="0" aria-label="${mdText(x)} ${L(`学习 ${m} 分钟`, `studied ${m} min`)}">
        ${isToday && m ? `<span class="st-val" style="bottom:calc(${h.toFixed(1)}% + 6px)">${m} ${L('分', 'min')}</span>` : ''}
        <i class="st-bar ${m ? '' : 'zero'}" style="height:${m ? Math.max(1.5, h).toFixed(1) + '%' : '2px'}"></i>
        <span class="st-tip" style="bottom:calc(${h.toFixed(1)}% + 10px)"><b>${mdwText(x)}</b>${L(`学习 ${m} 分钟`, ` ${m} min`)}</span>
        <span class="st-day">${isToday ? L('今天', 'Today') : wdText(x)}<em>${x.getMonth() + 1}/${x.getDate()}</em></span>
      </div>`;
  }).join('');
  const totalSec = Object.values(S.study.days).reduce((a, r) => a + (r.sec || 0), 0);
  const weekPanel = `<section class="panel st-week">
      <div class="sec-h"><h2>${L('最近 7 天', 'Last 7 days')}</h2><span class="muted">${L(`累计 ${fmtMin(totalSec)} · 连续学习 ${studyStreak()} 天 · 虚线是每天目标（${st.goal} 分钟）`, `Total ${fmtMin(totalSec)} · ${studyStreak()}-day streak · dashed line = daily goal (${st.goal} min)`)}</span></div>
      <div class="st-plot">
        <div class="st-goalline" style="bottom:${(st.goal / top * 100).toFixed(1)}%"></div>
        ${cols}
      </div>
    </section>`;
  // 最近一个月（30 天）：日历，一格一天，颜色越深学得越久。深浅和「改目标」的档位一一对应：
  // 0 没学，1 不到 30 分钟，2 满 30，3 满 45，4 满 60，5 满 90，6 满 120，7 满 150，8 满 180，9 满 210，10 满 240
  const month = Array.from({ length: 30 }, (_, i) => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - 29 + i); return x; });
  const mm = month.map(x => Math.floor(((S.study.days[dayKey(x)] || {}).sec || 0) / 60));
  const lvl = m => (m <= 0 ? 0 : 1 + GOAL_LEVELS.filter(v => m >= v).length);
  const rangeText = l => (l === 0 ? L('没学', 'none') : l === 1 ? L(`不到 ${GOAL_LEVELS[0]} 分钟`, `under ${GOAL_LEVELS[0]} min`)
    : l > GOAL_LEVELS.length ? L(`${GOAL_LEVELS[l - 2]} 分钟以上`, `${GOAL_LEVELS[l - 2]}+ min`)
    : L(`${GOAL_LEVELS[l - 2]}–${GOAL_LEVELS[l - 1] - 1} 分钟`, `${GOAL_LEVELS[l - 2]}–${GOAL_LEVELS[l - 1] - 1} min`));
  const goalLvl = lvl(st.goal);   // 你现在的目标在第几格
  const lead = (month[0].getDay() + 6) % 7;   // 第一天前面空几格（周一在最左边）
  const cells = Array.from({ length: lead }, () => '<div class="mc-empty"></div>').join('') + month.map((x, i) => {
    const m = mm[i], isToday = i === 29, newMonth = i === 0 || x.getDate() === 1;
    return `<div class="mc l${lvl(m)} ${isToday ? 'today' : ''}" tabindex="0" aria-label="${mdText(x)} ${L(`学习 ${m} 分钟`, `studied ${m} min`)}">
        <span class="mc-d">${newMonth ? (EN() ? `${MON[x.getMonth()]} ${x.getDate()}` : `${x.getMonth() + 1}/${x.getDate()}`) : x.getDate()}${isToday ? L(' 今天', ' Today') : ''}</span>
        ${m ? `<span class="mc-m">${m} ${L('分', 'min')}</span>` : ''}
        <span class="st-tip"><b>${mdwText(x)}</b>${L(`学习 ${m} 分钟${m >= st.goal ? ' · 达到目标' : ''}`, ` ${m} min${m >= st.goal ? ' · goal reached' : ''}`)}${(() => { const p = ((S.study.days[dayKey(x)] || {}).sents || 0); return p ? `<span>${L(`练过 ${p} 句`, `${p} sentence${p === 1 ? '' : 's'}`)}</span>` : ''; })()}</span>
      </div>`;
  }).join('');
  const studied = mm.filter(m => m >= 1).length, monthMin = mm.reduce((a, m) => a + m, 0);
  const best = Math.max(...mm), bestDay = month[mm.lastIndexOf(best)];
  const monthSummary = studied
    ? L(`30 天里学了 ${studied} 天 · 一共 ${fmtMin(monthMin * 60)} · 学习的日子平均每天 ${Math.round(monthMin / studied)} 分钟 · 最多一天 ${best} 分钟（${bestDay.getMonth() + 1}/${bestDay.getDate()}）`,
      `Studied ${studied} of 30 days · ${fmtMin(monthMin * 60)} in total · ${Math.round(monthMin / studied)} min a day on study days · best day ${best} min (${mdText(bestDay)})`)
    : L('最近 30 天还没有记录', 'Nothing recorded in the last 30 days');
  const monthPanel = `<section class="panel st-month">
      <div class="sec-h"><h2>${L('最近一个月', 'Last 30 days')}</h2><span class="muted">${monthSummary}</span></div>
      <div class="mo-cal">${(EN() ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['周一', '周二', '周三', '周四', '周五', '周六', '周日']).map(w => `<div class="mo-wd">${w}</div>`).join('')}${cells}</div>
      <div class="mo-legend"><span>${L('少', 'Less')}</span>${Array.from({ length: GOAL_LEVELS.length + 2 }, (_, l) => `<i class="l${l}${l === goalLvl ? ' goal' : ''}" title="${rangeText(l)}"></i>`).join('')}<span>${L('多', 'More')}</span>
        <span class="mo-note">${L(`颜色越深学得越久，每一格对应一个目标档位（${GOAL_LEVELS.join('、')} 分钟）· 带框的是你现在的目标 ${st.goal} 分钟`, `Darker means longer; each shade is one goal level (${GOAL_LEVELS.join(', ')} min) · the outlined one is your goal, ${st.goal} min`)}</span></div>
    </section>`;
  return todayPanel + sentsPanel + weekPanel + monthPanel;
}
function mountStudy() {
  $$('[data-sg]').forEach(b => b.onclick = () => { S.study.goal = +b.dataset.sg; save(); render(); });
}

/* ---------- 历史记录：看过哪些视频 ----------
   打开一个视频的精听页就记下来（同时存一份标题、频道、时长：每天的推荐视频换掉以后也还能显示、还能点开接着听）。 */
const histSnap = v => ({ id: v.id, title: v.title, url: v.url || '', ch: chanOf(v), dur: durOf(v), when: dateOf(v), meta: v.meta || '', cat: v.cat || null, accent: v.accent || ['unk'] });
function recordHistory(v) {
  if (!v) return;
  const now = Date.now(), old = S.history[v.id];
  // 隔了 30 分钟以上再打开，算又看了一次
  const opens = old ? (old.opens || 1) + (now - (old.last || 0) > 30 * 60000 ? 1 : 0) : 1;
  S.history[v.id] = Object.assign(histSnap(v), { first: old ? old.first : now, last: now, opens });
  save();
}
// 这个功能加上之前听过的视频：从学习时间记录和精听进度里补进历史记录（只补一次能找到标题的）
function backfillHistory() {
  if (S.historyFilled) return;
  const noon = k => { const d = parseDay(k); d.setHours(12, 0, 0, 0); return d.getTime(); };
  const add = (id, ts) => {
    const v = findVid(id);
    if (!v) return;
    const h = S.history[id];
    if (!h) S.history[id] = Object.assign(histSnap(v), { first: ts, last: ts, opens: 1 });
    else { h.first = Math.min(h.first || ts, ts); h.last = Math.max(h.last || 0, ts); }
  };
  for (const [k, day] of Object.entries(S.study.days || {})) for (const id of Object.keys(day.vids || {})) add(id, noon(k));
  for (const [id, it] of Object.entries(S.listen.v || {})) {
    if (it && (Object.keys(it.known || {}).length || Object.keys(it.hard || {}).length || it.pos > 0)) add(id, it.added ? noon(it.added) : Date.now());
  }
  S.historyFilled = true;
  save();
}
// 历史记录里的一条 → 软件里的视频（找不到了就用存着的那份）
const histVid = h => allVideos().find(x => x.id === h.id)
  || { id: h.id, title: h.title, url: h.url || `https://www.youtube.com/watch?v=${h.id}`, ch: h.ch || '', dur: h.dur || '', when: h.when || '', meta: h.meta || '', cat: h.cat || null, accent: h.accent || ['unk'], why: '', custom: true, home: true };
const histSec = id => Object.values(S.study.days || {}).reduce((a, d) => a + ((d.vids || {})[id] || 0), 0);
function historyHtml() {
  const list = Object.values(S.history || {}).filter(h => h && h.id && h.last).sort((a, b) => b.last - a.last);
  if (!list.length) return `<section class="panel"><div class="empty">${L('还没有历史记录。点一个视频进去精听，就会出现在这里。', 'No history yet. Open a video to start listening and it will show up here.')}</div></section>`;
  const today = dayKey(), yest = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); })();
  const dayName = k => (k === today ? L('今天', 'Today') : k === yest ? L('昨天', 'Yesterday') : mdwText(parseDay(k)));
  const groups = [];
  for (const h of list) {
    const k = dayKey(new Date(h.last));
    if (!groups.length || groups[groups.length - 1].k !== k) groups.push({ k, items: [] });
    groups[groups.length - 1].items.push(h);
  }
  const total = list.reduce((a, h) => a + histSec(h.id), 0);
  const row = h => {
    const v = histVid(h), yid = ytIdOf(v), it = S.listen.v[h.id];
    const hard = it ? Object.keys(it.hard || {}).length : 0, n = it ? it.sents.length : 0, far = Math.min(n, farOf(it) + 1);
    const sec = histSec(h.id), t = new Date(h.last), dur = h.dur || durOf(v);
    const bits = [sec >= 60 ? L(`听了 ${fmtMin(sec)}`, `Listened ${fmtMin(sec)}`) : sec > 0 ? L('听了不到 1 分钟', 'Listened under 1 min') : '', far > 0 ? L(`听到第 ${far} / ${n} 句`, `up to sentence ${far} of ${n}`) : '', hard ? L(`难句 ${hard} 个`, `${hard} hard`) : ''].filter(Boolean);
    return `<div class="hi" data-hv="${esc(h.id)}" role="button" tabindex="0" title="${L('接着精听', 'Continue listening')}">
        <span class="hi-th">${yid ? `<img src="https://i.ytimg.com/vi/${yid}/mqdefault.jpg" alt="" loading="lazy" decoding="async">` : isLocal(v) ? localImg(v.id) : ''}
          ${dur ? `<span class="yv-dur">${esc(dur)}</span>` : ''}${far > 0 && n ? `<span class="yv-pg"><i style="width:${Math.round(far / n * 100)}%"></i></span>` : ''}</span>
        <span class="hi-tx"><span class="hi-t">${esc(h.title || v.title)}</span>
          <span class="hi-m">${esc([h.ch || chanOf(v), dur && L(`时长 ${dur}`, dur)].filter(Boolean).join(' · '))}</span>
          ${bits.length ? `<span class="hi-s">${esc(bits.join(' · '))}</span>` : ''}</span>
        <span class="hi-time">${pad(t.getHours())}:${pad(t.getMinutes())}</span>
        <button class="hi-x" data-hx="${esc(h.id)}" title="${L('从历史记录里删掉', 'Remove from history')}">${ic('x', 16, 1.6)}</button>
      </div>`;
  };
  return `<div class="hs">
      <div class="hs-head"><span class="muted">${L(`看过 ${list.length} 个视频 · 一共听了 ${fmtMin(total)} · 点一个接着精听`, `${list.length} video${list.length === 1 ? '' : 's'} · ${fmtMin(total)} listened in total · click one to continue`)}</span>
        <button class="btn sm plain" id="hsClear">${ic('trash', 14)}${L('清空历史记录', 'Clear history')}</button></div>
      ${groups.map(g => `<h3 class="hs-day">${dayName(g.k)}</h3><div class="hs-list">${g.items.map(row).join('')}</div>`).join('')}
    </div>`;
}
function mountHistory() {
  const open = id => {
    const h = S.history[id];
    if (!h) return;
    const v = histVid(h);
    if (!allVideos().some(x => x.id === v.id)) S.videos.push(v);
    S.listen.cur = v.id; listenUI.show = false; go('listen');
  };
  $$('[data-hv]').forEach(el => {
    el.onclick = e => { if (!e.target.closest('[data-hx]')) open(el.dataset.hv); };
    el.onkeydown = e => { if (e.key === 'Enter') open(el.dataset.hv); };
  });
  $$('[data-hx]').forEach(b => b.onclick = e => { e.stopPropagation(); delete S.history[b.dataset.hx]; save(); render(); });
  const c = $('#hsClear');
  if (c) c.onclick = () => {
    if (!confirm(L('清空全部历史记录吗？（只删历史记录这个列表；精听进度和学习时间都还在）', 'Clear all history? (Only this list is cleared; your listening progress and study time stay.)'))) return;
    S.history = {}; save(); render();
  };
}

/* ---------- 收藏：左边是收藏的表达，右边是选中那个的出处、原文、解释和例句 ---------- */
function savedList() {
  const q = savedUI.q.trim().toLowerCase();
  return Object.entries(S.saved).map(([k, x]) => Object.assign({ k }, x))
    .filter(x => !q || x.k.includes(q) || (x.trs || []).some(t => t.tran.includes(q)))
    .sort((a, b) => (b.last || b.at || 0) - (a.last || a.at || 0));
}
function savedDetail(x) {
  if (!x) return `<div class="sv-empty">${L('选一个表达，看它的出处、原文、解释和例句', 'Pick an expression to see where it appeared, the original text, its meaning and examples')}</div>`;
  const ph = [x.us && `${L('美', 'US')} /${x.us}/`, x.uk && x.uk !== x.us && `${L('英', 'UK')} /${x.uk}/`].filter(Boolean).join(' · ');
  const trs = (x.trs || []).length
    ? `<ul class="sv-trs">${x.trs.map(t => `<li>${posEm(t.pos)}${esc(t.tran)}</li>`).join('')}</ul>`
    : x.alt ? `<p class="sv-p">${esc(x.alt)}</p>` : '';
  const def = (x.def || []).length ? `<ul class="sv-def">${x.def.map(t => `<li>${posEm(t.pos)}${esc(t.tran)}</li>`).join('')}</ul>` : '';
  const occ = (x.occ || []).length ? x.occ.map((o, i) => `
      <div class="sv-occ">
        <div class="sv-src">
          ${o.yid ? `<img src="https://i.ytimg.com/vi/${esc(o.yid)}/mqdefault.jpg" alt="" loading="lazy" decoding="async">` : isLocal({ id: o.vid }) ? localImg(o.vid) : ''}
          <div class="sv-src-tx"><b>${esc(o.title)}</b><span>${esc([o.ch, o.t != null ? fmtT(o.t) : '', L(`第 ${o.idx + 1} 句`, `sentence ${o.idx + 1}`), L(`${mdText(new Date(o.at))}收藏`, `saved ${mdText(new Date(o.at))}`)].filter(Boolean).join(' · '))}</span></div>
          <button class="btn sm" data-svplay="${i}">${ic('headphones', 15)}${L('去精听这一句', 'Listen to this sentence')}</button>
        </div>
        <div class="sv-orig">${o.prev ? `<p class="dim">${esc(o.prev)}</p>` : ''}<p>${markExpr(o.sent, o.q || x.word)}</p>${o.next ? `<p class="dim">${esc(o.next)}</p>` : ''}</div>
      </div>`).join('')
    : `<p class="sv-p muted">${L('这个表达是在精听页以外收藏的，没有记下出处。', 'This expression was saved outside the listening page, so no source was recorded.')}</p>`;
  const ex = (x.ex || []).length
    ? `<ol class="sv-ex">${x.ex.map((e, i) => `<li><p>${markExpr(e.en, x.word)}<button class="wp-say" data-svsay="${i}" title="${L('读一遍', 'Read aloud')}">${ic('volume', 15)}</button></p>${e.zh ? `<p class="zh">${esc(e.zh)}</p>` : ''}</li>`).join('')}</ol>`
    : `<p class="sv-p muted">${L('词典里没有这个表达的例句。', 'The dictionary has no example sentences for this one.')}</p>`;
  return `<div class="sv-h"><div><b>${esc(x.word)}</b>${ph ? `<span class="wp-ph">${esc(ph)}</span>` : ''}</div>
      <button class="wp-say" id="svSay" title="${L('读一遍', 'Read aloud')}">${ic('volume', 17)}</button>
      <button class="btn sm plain" id="svDel">${ic('trash', 14)}${L('取消收藏', 'Remove')}</button></div>
    <section class="sv-sec"><h3>${L('出处和原文', 'Where it appeared')}</h3>${occ}</section>
    <section class="sv-sec"><h3>${L('解释', 'Meaning')}</h3>${trs}${def}</section>
    <section class="sv-sec"><h3>${L('例句', 'Examples')}</h3>${ex}</section>`;
}
function savedHtml() {
  const kind = S.settings.savedKind === 'videos' ? 'videos' : 'words';
  const nw = Object.keys(S.saved).length, nv = Object.keys(S.savedVideos).length;
  const top = `<div class="sv-top"><div class="seg" role="group">
      <button class="seg-b ${kind === 'words' ? 'on' : ''}" data-svkind="words">${ic('star', 15)}${L('表达', 'Expressions')}<span class="sv-c">${nw}</span></button>
      <button class="seg-b ${kind === 'videos' ? 'on' : ''}" data-svkind="videos">${ic('bookmark', 15)}${L('视频', 'Videos')}<span class="sv-c">${nv}</span></button>
    </div></div>`;
  return top + (kind === 'videos' ? savedVideosHtml() : savedWordsHtml());
}
// 收藏的视频：和视频列表一样的卡片，最近收藏的在前面
function savedVideosHtml() {
  const list = Object.values(S.savedVideos).sort((a, b) => (b.at || 0) - (a.at || 0));
  if (!list.length) return `<section class="panel"><div class="empty">${L('还没有收藏视频。鼠标移到视频封面上，点右上角的书签；或者在精听页顶上点「收藏视频」。', 'No saved videos yet. Hover over a video cover and click the bookmark in its top-right corner, or click "Save video" at the top of the listening page.')}</div></section>`;
  return `<div class="yh-head"><span class="muted">${L(`收藏了 ${list.length} 个视频 · 点一个开始精听`, `${list.length} saved video${list.length === 1 ? '' : 's'} · click one to start listening`)}</span></div>
    <div class="yb-grid">${list.map((x, i) => ytCard(findVid(x.id) || savedVid(x.id), i, true)).join('')}</div>`;
}
function savedWordsHtml() {
  const all = Object.keys(S.saved).length;
  if (!all) return `<section class="panel"><div class="empty">${L('还没有收藏。精听时显示字幕，点一个单词（或者用鼠标划选几个词），在弹出的小框里点「收藏这个表达」。', 'Nothing saved yet. While listening, show the subtitles, click a word (or select a few words), then click "Save this expression" in the popup.')}</div></section>`;
  const list = savedList();
  if (!savedUI.sel || !S.saved[savedUI.sel]) savedUI.sel = list.length ? list[0].k : null;
  const sel = savedUI.sel && S.saved[savedUI.sel] ? Object.assign({ k: savedUI.sel }, S.saved[savedUI.sel]) : null;
  const rows = list.map(x => {
    const o = (x.occ || [])[0], first = (x.trs || [])[0];
    return `<button class="sv-row ${x.k === savedUI.sel ? 'on' : ''}" data-svk="${esc(x.k)}">
        <b>${esc(x.word)}</b><span class="sv-m">${esc(first ? `${first.pos} ${first.tran}`.trim() : x.alt || '')}</span>
        ${o ? `<span class="sv-s">${esc(o.title)}</span>` : ''}</button>`;
  }).join('') || `<div class="sv-none">${L('没有找到', 'No matches')}</div>`;
  return `<div class="sv">
      <div class="sv-side">
        <div class="sv-filter">${ic('search', 15)}<input id="svQ" type="text" placeholder="${L('在收藏里找', 'Filter saved')}" value="${esc(savedUI.q)}"></div>
        <div class="sv-count muted">${L(`收藏了 ${all} 个表达`, `${all} saved expression${all === 1 ? '' : 's'}`)}</div>
        <div class="sv-list" id="svList">${rows}</div>
      </div>
      <section class="panel sv-main" id="svMain">${savedDetail(sel)}</section>
    </div>`;
}
function mountSaved() {
  if (browseTab() !== 'saved') return;
  $$('[data-svkind]').forEach(b => b.onclick = () => { S.settings.savedKind = b.dataset.svkind; save(); render(); });
  if (!$('.sv')) return;
  $$('[data-svk]').forEach(b => b.onclick = () => { savedUI.sel = b.dataset.svk; render(); });
  const q = $('#svQ');
  if (q) q.oninput = () => {
    savedUI.q = q.value;
    const pos = q.selectionStart;
    render();
    const q2 = $('#svQ'); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); }
  };
  const x = savedUI.sel && S.saved[savedUI.sel];
  if (!x) return;
  const say = $('#svSay'); if (say) say.onclick = () => speak(x.word);
  $$('[data-svsay]').forEach(b => b.onclick = () => speak(x.ex[+b.dataset.svsay].en));
  const del = $('#svDel');
  if (del) del.onclick = () => {
    if (!confirm(L(`取消收藏「${x.word}」吗？`, `Remove "${x.word}" from Saved?`))) return;
    delete S.saved[savedUI.sel]; savedUI.sel = null; save(); render();
  };
  // 去精听这一句：打开那个视频的精听页，跳到这一句并播放
  $$('[data-svplay]').forEach(b => b.onclick = () => openOcc(x.occ[+b.dataset.svplay]));
}
// 打开一个表达出现的那个视频的精听页，跳到那一句并播放（字幕开着）
function openOcc(o) {
  if (!o) return;
  let v = allVideos().find(z => z.id === o.vid) || (o.yid && allVideos().find(z => ytIdOf(z) === o.yid));
  if (!v) {
    v = { id: o.vid, title: o.title, url: o.url || (o.yid ? `https://www.youtube.com/watch?v=${o.yid}` : ''), ch: o.ch, meta: o.ch || '', why: '', custom: true, home: true, cat: null, accent: ['unk'] };
    S.videos.push(v);
  }
  const it = S.listen.v[v.id];
  if (it && it.sents[o.idx]) it.pos = o.idx;
  S.listen.cur = v.id; listenUI.show = true; listenUI.autoplayPos = it && it.sents[o.idx] ? o.idx : null;
  go('listen');
}

/* ---------- 背单词：按艾宾浩斯遗忘曲线安排复习 ----------
   词从哪来：精听时收藏的表达（S.saved）、精听时查过的词（S.vocab.words：点单词查意思时自动记下，可以关）、
   内置的数据中心词汇（data.js 的 VOCAB，可以关）。同一个词只算一个，收藏的优先。
   每个词的记忆状态：S.vocab.srs[小写的词] = { s 走到复习间隔的第几格（0–9）, due 下次复习的时间, last 上次复习,
     n 一共答了几次, miss 忘了几次, first 第一次学的时间, known 太熟了、以后不用再背 }
   复习间隔照艾宾浩斯遗忘曲线排：5 分钟 → 30 分钟 → 12 小时 → 1 天 → 2 天 → 4 天 → 7 天 → 15 天 → 30 天 → 90 天。
   - 认识：往后走一格（新词第一眼就认识：直接从「1 天后」开始）；
   - 模糊：退一格，这一组里隔几个词再考一次；
   - 不认识：回到第一格（5 分钟后），这一组里隔几个词再考一次；
   - 看了答案发现记错了：按「不认识」算。
   走到第 8 格（下次是 30 天以后）就算记住了；点了「太熟了」的词以后不再出现。 */
const SRS_MIN = [5, 30, 720, 1440, 2880, 5760, 10080, 21600, 43200, 129600];
const SRS_MASTER = 8;
const srsLabel = i => (EN() ? ['5 min', '30 min', '12 h', '1 day', '2 days', '4 days', '7 days', '15 days', '30 days', '90 days'] : ['5 分钟', '30 分钟', '12 小时', '1 天', '2 天', '4 天', '7 天', '15 天', '30 天', '90 天'])[i];
const vocabUI = { sess: null, extra: {} };
const vocabDay = (k = dayKey()) => S.vocab.days[k] || (S.vocab.days[k] = { n: 0, r: 0 });
const cleanTerm = w => String(w).replace(/\s*\([^)]*\)/g, '').split(/\s*\/\s*/)[0].trim();   // 'data centre (DC)' → 'data centre'
// 要背的所有词：小写的词 → 词的内容（意思、例句、出处）
function vocabPool() {
  const m = new Map();
  if (S.vocab.dc) WORDS.forEach(w => { const k = savedKey(w.en); m.set(k, { k, word: w.en, us: '', uk: '', trs: [{ pos: '', tran: w.cn }], def: [], ex: w.ex ? [{ en: w.ex, zh: '' }] : [], occ: [], src: 'dc', at: 0, ord: w.id }); });
  if (S.vocab.auto) for (const [k, x] of Object.entries(S.vocab.words)) m.set(k, Object.assign({ trs: [], def: [], ex: [], occ: [] }, x, { k, src: 'looked' }));
  for (const [k, x] of Object.entries(S.saved)) m.set(k, Object.assign({ trs: [], def: [], ex: [], occ: [] }, x, { k, src: 'saved' }));
  return m;
}
// 一个词的内容：内置词汇没有音标和英文解释的，用查到的补上
function vocabItem(k) {
  const x = vocabPool().get(k), e = vocabUI.extra[k];
  if (x && e) {
    if (!x.us && !x.uk) { x.us = e.us || ''; x.uk = e.uk || ''; }
    if (!(x.def || []).length) x.def = e.def || [];
    if ((x.ex || []).length < 2) x.ex = (x.ex || []).concat(e.ex || []).slice(0, 2);
  }
  return x || null;
}
function vocabCounts(now = Date.now()) {
  const c = { total: 0, due: 0, learning: 0, mastered: 0, fresh: 0 };
  for (const x of vocabPool().values()) {
    c.total++;
    const r = S.vocab.srs[x.k];
    if (!r) { c.fresh++; continue; }
    if (r.known || r.s >= SRS_MASTER) c.mastered++; else c.learning++;
    if (!r.known && r.due <= now) c.due++;
  }
  const d = vocabDay();
  c.newToday = d.n; c.revToday = d.r;
  c.newLeft = Math.min(c.fresh, Math.max(0, S.vocab.daily - d.n));
  return c;
}
// 某个时间点说成人话：12 分钟后 / 今天 18:30 / 明天 09:00 / 12 月 9 日
function whenText(ts) {
  const now = Date.now(), d = new Date(ts), mins = Math.round((ts - now) / 60000);
  if (mins <= 0) return L('现在', 'now');
  if (mins < 60) return L(`${mins} 分钟后`, `in ${mins} min`);
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (dayKey(d) === dayKey()) return L(`今天 ${hm}`, `today ${hm}`);
  const t = new Date(); t.setDate(t.getDate() + 1);
  if (dayKey(d) === dayKey(t)) return L(`明天 ${hm}`, `tomorrow ${hm}`);
  return mdText(d);
}
function nextDueText() {
  let next = Infinity;
  for (const x of vocabPool().values()) { const r = S.vocab.srs[x.k]; if (r && !r.known && r.due > Date.now() && r.due < next) next = r.due; }
  return next < Infinity ? L(`下一次复习：${whenText(next)}`, `Next review: ${whenText(next)}`) : '';
}
// 开始一组：先复习到时间的词（最早该复习的在前），再学今天还没学的新词（收藏的 → 查过的 → 内置词汇）
function startVocab(extraNew = 0) {
  const now = Date.now(), pool = [...vocabPool().values()];
  const rank = x => (x.src === 'saved' ? 0 : x.src === 'looked' ? 1 : 2);
  const reviews = pool.filter(x => { const r = S.vocab.srs[x.k]; return r && !r.known && r.due <= now; })
    .sort((a, b) => S.vocab.srs[a.k].due - S.vocab.srs[b.k].due).slice(0, 200);
  const room = Math.max(0, S.vocab.daily - vocabDay().n) + extraNew;
  const fresh = pool.filter(x => !S.vocab.srs[x.k])
    .sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? a.ord - b.ord : (b.at || 0) - (a.at || 0))).slice(0, room);
  const queue = reviews.map(x => ({ k: x.k, isNew: false })).concat(fresh.map(x => ({ k: x.k, isNew: true })));
  if (!queue.length) { toast(L('现在没有要背的词', 'Nothing to study right now')); return; }
  vocabUI.sess = { queue, i: 0, stage: 'q', grade: null, t0: now, nNew: 0, nRev: 0, seen: {} };
  studyUI.lastActive = now;
  paintVocab();
  sayCur();
}
const vocabCur = () => { const s = vocabUI.sess; return s && s.stage !== 'done' ? s.queue[s.i] || null : null; };
function sayCur() { const c = vocabCur(), x = c && vocabItem(c.k); if (x && S.vocab.say) speak(cleanTerm(x.word)); }
// 答一个词：认识 know / 模糊 vague / 不认识 forgot / 记错了 wrong / 太熟了 easy
function vocabGrade(g) {
  const s = vocabUI.sess, c = vocabCur();
  if (!s || !c) return;
  const now = Date.now();
  studyUI.lastActive = now;
  const count = () => { if (s.seen[c.k]) return; s.seen[c.k] = 1; if (c.isNew) { vocabDay().n++; s.nNew++; } else { vocabDay().r++; s.nRev++; } };
  if (g === 'easy') {
    const r = S.vocab.srs[c.k] || (S.vocab.srs[c.k] = { s: SRS_MIN.length - 1, n: 0, miss: 0, first: now });
    Object.assign(r, { known: true, last: now, due: now + SRS_MIN[SRS_MIN.length - 1] * 60000 });
    count();
    s.queue = s.queue.filter((q, j) => j <= s.i || q.k !== c.k);   // 后面排着的同一个词也拿掉
    save(); vocabNext(); return;
  }
  let r = S.vocab.srs[c.k];
  if (g === 'wrong') {
    if (s.stage !== 'a' || s.grade !== 'know' || !r) return;
    Object.assign(r, { s: 0, miss: (r.miss || 0) + 1, due: now + SRS_MIN[0] * 60000 });
    s.grade = 'forgot'; requeueCur(s, c); save(); paintVocab(); return;
  }
  if (s.stage !== 'q') return;
  const first = !r;
  if (!r) r = S.vocab.srs[c.k] = { s: 0, n: 0, miss: 0, first: now };
  if (first) r.s = g === 'know' ? 3 : g === 'vague' ? 1 : 0;
  else if (g === 'know') r.s = Math.min(r.s + 1, SRS_MIN.length - 1);
  else if (g === 'vague') r.s = Math.max(1, r.s - 1);
  else { r.s = 0; r.miss = (r.miss || 0) + 1; }
  Object.assign(r, { due: now + SRS_MIN[r.s] * 60000, last: now, n: (r.n || 0) + 1 });
  count();
  if (g !== 'know') requeueCur(s, c);
  s.stage = 'a'; s.grade = g;
  save(); paintVocab();
}
// 没记住的：这一组里隔 4 个词再考一次（后面不够 4 个就放最后）
function requeueCur(s, c) {
  if (s.queue.some((q, j) => j > s.i && q.k === c.k)) return;
  s.queue.splice(Math.min(s.queue.length, s.i + 5), 0, { k: c.k, isNew: false, again: true });
}
function vocabNext() {
  const s = vocabUI.sess;
  if (!s) return;
  s.i++; s.stage = s.i >= s.queue.length ? 'done' : 'q'; s.grade = null;
  paintVocab();
  if (s.stage === 'q') sayCur();
}
// 先到这里：学过的给个小结，一个都没答就直接回首页
function endVocab(quiet) {
  const s = vocabUI.sess;
  if (!s) return;
  if (!quiet && s.stage !== 'done' && (s.nNew || s.nRev)) s.stage = 'done'; else vocabUI.sess = null;
  paintVocab();
}
// 内置词汇没有音标和英文解释：出现的时候顺便查一下（每个词只查一次）
async function enrichCur(k) {
  const x = vocabPool().get(k);
  if (!x || vocabUI.extra[k] || ((x.us || x.uk) && (x.def || []).length)) return;
  vocabUI.extra[k] = {};
  try {
    const res = await dictLookup(cleanTerm(x.word));
    vocabUI.extra[k] = { us: res.us, uk: res.uk, def: res.def || [], ex: res.ex || [] };
    const c = vocabCur();
    if (c && c.k === k) paintVocab();
  } catch (e) { /* 查不到就算了 */ }
}
// 精听时查过的词：自动记下来（意思、例句、出现在哪一句），拿来背。最多留 1500 个，先删最早查的、还没开始背的
function noteLookup(res, ctx) {
  if (!S.vocab.auto) return;
  const k = savedKey(res.word);
  if (!k || k.length > 60 || S.saved[k]) return;
  const now = Date.now(), item = S.vocab.words[k] || { word: res.word, at: now, occ: [] };
  Object.assign(item, { word: res.word, us: res.us || '', uk: res.uk || '', trs: (res.trs || []).slice(0, 3), alt: res.alt || '', def: (res.def || []).slice(0, 1), ex: (res.ex || []).slice(0, 2), last: now });
  if (ctx && !item.occ.some(o => o.vid === ctx.vid && o.idx === ctx.idx)) item.occ.unshift(ctx);
  item.occ = item.occ.slice(0, 2);
  S.vocab.words[k] = item;
  const keys = Object.keys(S.vocab.words);
  if (keys.length > 1500) {
    keys.sort((a, b) => (!!S.vocab.srs[a] - !!S.vocab.srs[b]) || (S.vocab.words[a].at || 0) - (S.vocab.words[b].at || 0))
      .slice(0, keys.length - 1500).forEach(x => delete S.vocab.words[x]);
  }
  save();
}

function wordsHtml() { return `<div id="vcRoot">${wordsInner()}</div>`; }
function wordsInner() {
  const s = vocabUI.sess;
  if (s && s.stage === 'done') return vocabDoneHtml();
  if (s) return vocabSessHtml();
  return vocabHomeHtml();
}
function vocabHomeHtml() {
  const c = vocabCounts(), now = Date.now(), pool = [...vocabPool().values()];
  const stat = (k, n, sub) => `<div class="ss-s"><div class="st-k">${k}</div><div class="ss-n">${n}</div>${sub ? `<div class="ss-sub">${sub}</div>` : ''}</div>`;
  let go;
  if (!c.total) go = `<p class="vc-empty">${L('还没有要背的词。精听时显示字幕、点单词查意思，查过的词会自动加进来；收藏的表达也会加进来。也可以在下面打开内置的数据中心词汇。', 'No words yet. While listening, show the subtitles and click words to look them up: looked-up words are added here automatically, and so are saved expressions. You can also turn on the built-in data-centre words below.')}</p>`;
  else if (c.due + c.newLeft) go = `<button class="btn dark vc-start" id="vcStart">${ic('play', 16)}${L('开始背单词', 'Start')}<span>${[c.due ? L(`复习 ${c.due} 个`, `${c.due} to review`) : '', c.newLeft ? L(`新词 ${c.newLeft} 个`, `${c.newLeft} new`) : ''].filter(Boolean).join(' · ')}</span></button>`;
  else go = `<div class="vc-doneline">${ic('check', 16, 1.8)}<span>${L('今天的任务完成了。', 'All done for today.')} ${nextDueText()}</span>${c.fresh ? `<button class="btn" id="vcMore">${L('再学 10 个新词', 'Learn 10 more')}</button>` : ''}</div>`;
  const today = `<section class="panel vc-today">
      <div class="sec-h"><h2>${L('今天', 'Today')}</h2><span class="muted">${L('按艾宾浩斯遗忘曲线安排复习：快忘的时候正好再见一次', 'Reviews follow the Ebbinghaus forgetting curve: you see each word again just before you would forget it')}</span></div>
      <div class="ss-stats vc-stats">
        ${stat(L('现在该复习', 'Due now'), c.due)}
        ${stat(L('今天的新词', 'New today'), `${c.newToday}<small> / ${S.vocab.daily}</small>`)}
        ${stat(L('学习中', 'Learning'), c.learning)}
        ${stat(L('已记住', 'Remembered'), c.mastered, L(`一共 ${c.total} 个词`, `${c.total} words in all`))}
      </div>
      <div class="vc-go">${go}</div>
    </section>`;
  // 记忆曲线：每个词走到了哪一格（答对往后走，答错回到开头）
  const by = Array(SRS_MIN.length).fill(0);
  let known = 0;
  for (const x of pool) { const r = S.vocab.srs[x.k]; if (!r) continue; if (r.known) known++; else by[r.s]++; }
  const curve = `<section class="panel vc-curve">
      <div class="sec-h"><h2>${L('记忆曲线', 'Memory curve')}</h2><span class="muted">${L('每一格是下一次复习隔多久；数字是现在停在这一格的词', 'Each step is how long until the next review; the number is how many words are on that step')}</span></div>
      <div class="vc-steps">${SRS_MIN.map((m, i) => `<div class="vc-st ${i >= SRS_MASTER ? 'm' : ''}"><b>${by[i]}</b><span>${srsLabel(i)}</span></div>`).join('')}</div>
      <p class="vc-note">${L(`答「认识」往后走一格，间隔越来越长；「模糊」退一格；「不认识」回到 5 分钟。走到 30 天就算记住了${known ? `（另外有 ${known} 个标了「太熟了」，不再出现）` : ''}。`, `"Know it" moves a word one step right, so the gaps keep growing; "Not sure" moves it one step back; "Don't know" sends it back to 5 minutes. Reaching 30 days counts as remembered${known ? ` (plus ${known} marked "too easy", no longer shown)` : ''}.`)}</p>
    </section>`;
  // 接下来 7 天每天要复习多少个（今天包括已经到时间的）
  const days = Array.from({ length: 7 }, (_, i) => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + i); return x; });
  const live = pool.map(x => S.vocab.srs[x.k]).filter(r => r && !r.known);
  const cnt = days.map((x, i) => { const a = i === 0 ? -Infinity : x.getTime(), b = x.getTime() + 864e5; return live.filter(r => r.due >= a && r.due < b).length; });
  const top = Math.max(5, ...cnt) * 1.15;
  const cols = days.map((x, i) => {
    const n = cnt[i], h = n / top * 100, isToday = i === 0;
    return `<div class="st-col ${isToday ? 'today' : ''}" tabindex="0" aria-label="${mdText(x)} ${L(`要复习 ${n} 个`, `${n} to review`)}">
        ${n ? `<span class="st-val" style="bottom:calc(${h.toFixed(1)}% + 6px)">${n}</span>` : ''}
        <i class="st-bar ${n ? '' : 'zero'}" style="height:${n ? Math.max(1.5, h).toFixed(1) + '%' : '2px'}"></i>
        <span class="st-tip" style="bottom:calc(${h.toFixed(1)}% + 10px)"><b>${mdwText(x)}</b>${L(`要复习 ${n} 个`, ` ${n} to review`)}</span>
        <span class="st-day">${isToday ? L('今天', 'Today') : wdText(x)}<em>${x.getMonth() + 1}/${x.getDate()}</em></span>
      </div>`;
  }).join('');
  const week = `<section class="panel vc-week">
      <div class="sec-h"><h2>${L('接下来 7 天要复习', 'Reviews in the next 7 days')}</h2><span class="muted">${L('今天这一根包括已经到时间、还没复习的', "Today's bar includes reviews that are already due")}</span></div>
      <div class="st-plot vc-plot">${cols}</div>
    </section>`;
  // 设置：每天几个新词、词从哪来、要不要自动读
  const nSaved = Object.keys(S.saved).length, nLooked = Object.keys(S.vocab.words).length;
  const chip = (on, attr, label) => `<button class="chip ${on ? 'on' : ''}" ${attr}>${label}</button>`;
  const set = `<section class="panel vc-set">
      <div class="sec-h"><h2>${L('设置', 'Settings')}</h2></div>
      <div class="vc-row"><span class="vc-k">${L('每天学几个新词', 'New words a day')}</span><div class="chips">${[10, 20, 30, 50].map(n => chip(S.vocab.daily === n, `data-vd="${n}"`, n)).join('')}</div></div>
      <div class="vc-row"><span class="vc-k">${L('词从哪来', 'Words from')}</span><div class="chips">
        <span class="chip on vc-fixed" title="${L('一直都在', 'Always included')}">${L(`收藏的表达 ${nSaved}`, `Saved expressions ${nSaved}`)}</span>
        ${chip(S.vocab.auto, 'data-vsrc="auto"', L(`精听时查过的词 ${nLooked}`, `Words looked up while listening ${nLooked}`))}
        ${chip(S.vocab.dc, 'data-vsrc="dc"', L(`数据中心词汇 ${WORDS.length}`, `Data-centre words ${WORDS.length}`))}
      </div></div>
      <div class="vc-row"><span class="vc-k">${L('出现时自动读一遍', 'Read each word aloud')}</span><div class="chips">${chip(S.vocab.say, 'data-vsay="1"', L('读', 'On'))}${chip(!S.vocab.say, 'data-vsay="0"', L('不读', 'Off'))}</div></div>
      <p class="vc-note">${L('快捷键：1 认识 · 2 模糊 · 3 不认识 · 空格 下一个 · R 再读一遍 · Esc 先到这里', 'Shortcuts: 1 know · 2 not sure · 3 don\'t know · Space next · R read again · Esc stop')}</p>
    </section>`;
  return today + curve + week + set;
}
function vocabSessHtml() {
  const s = vocabUI.sess, c = vocabCur(), x = c && vocabItem(c.k);
  if (!x) { vocabUI.sess = null; return vocabHomeHtml(); }
  const r = S.vocab.srs[c.k], done = s.i + (s.stage === 'a' ? 1 : 0), left = s.queue.length - done;   // 答完的这个不算在「还剩」里
  const ph = [x.us && `${L('美', 'US')} /${x.us}/`, x.uk && x.uk !== x.us && `${L('英', 'UK')} /${x.uk}/`].filter(Boolean).join(' · ');
  const tag = c.again ? L('再考一次', 'Once more') : c.isNew ? L('新词', 'New word') : L(`复习 · 第 ${((r && r.n) || 0) + 1} 次`, `Review #${((r && r.n) || 0) + 1}`);
  const head = `<div class="vc-top"><span>${L(`还剩 ${left} 个 · 新学 ${s.nNew} · 复习 ${s.nRev}`, `${left} left · ${s.nNew} new · ${s.nRev} reviewed`)}</span><button class="link" id="vcQuit">${L('先到这里（Esc）', 'Stop here (Esc)')}</button></div>
      <div class="vc-pbar"><i style="width:${(done / s.queue.length * 100).toFixed(1)}%"></i></div>`;
  const word = `<div class="vc-tag">${tag}</div><div class="vc-word">${esc(x.word)}</div>
      <div class="vc-ph">${ph ? `<span>${esc(ph)}</span>` : ''}<button class="wp-say" id="vcSay" title="${L('读一遍（R）', 'Read aloud (R)')}">${ic('volume', 18)}</button></div>`;
  if (s.stage === 'q') {
    return `<section class="panel vc-sess">${head}<div class="vc-card">${word}
        <div class="vc-acts">
          <button class="vc-b" data-vg="know"><b>${L('认识', 'Know it')}</b><kbd>1</kbd></button>
          <button class="vc-b" data-vg="vague"><b>${L('模糊', 'Not sure')}</b><kbd>2</kbd></button>
          <button class="vc-b" data-vg="forgot"><b>${L('不认识', "Don't know")}</b><kbd>3</kbd></button>
        </div>
        <button class="link vc-easy" data-vg="easy">${L('太熟了，以后不用再背', 'Too easy, never show again')}</button></div></section>`;
  }
  const verdict = s.grade === 'know' ? L('认识', 'You knew it') : s.grade === 'vague' ? L('模糊 · 等一下再考你一次', 'Not sure · it will come back in this set') : L('不认识 · 等一下再考你一次', "Didn't know · it will come back in this set");
  const next = r && !r.known ? L(`下次复习：${whenText(r.due)}`, `Next review: ${whenText(r.due)}`) : '';
  const trs = (x.trs || []).length ? `<ul class="sv-trs">${x.trs.map(t => `<li>${posEm(t.pos)}${esc(t.tran)}</li>`).join('')}</ul>` : x.alt ? `<ul class="sv-trs"><li>${esc(x.alt)}</li></ul>` : '';
  const def = (x.def || []).length ? `<ul class="sv-def">${x.def.slice(0, 2).map(t => `<li>${posEm(t.pos)}${esc(t.tran)}</li>`).join('')}</ul>` : '';
  const o = (x.occ || [])[0];
  const occ = o && o.sent ? `<div class="vc-occ"><div class="vc-occ-s">${markExpr(o.sent, o.q || x.word)}</div>
      <div class="vc-occ-m"><span>${esc([o.title, o.t != null ? fmtT(o.t) : ''].filter(Boolean).join(' · '))}</span><button class="link" id="vcOcc">${L('去精听这一句 ›', 'Listen to this sentence ›')}</button></div></div>` : '';
  const ex = (x.ex || []).length ? `<ul class="vc-ex">${x.ex.slice(0, 2).map(e => `<li><p>${markExpr(e.en, cleanTerm(x.word))}</p>${e.zh ? `<p class="zh">${esc(e.zh)}</p>` : ''}</li>`).join('')}</ul>` : '';
  return `<section class="panel vc-sess">${head}<div class="vc-card vc-a">${word}
      <div class="vc-verdict ${s.grade}">${verdict}${next ? `<span>${next}</span>` : ''}</div>
      <div class="vc-ans">${trs}${def}${occ}${ex}</div>
      <div class="vc-acts2">${s.grade === 'know' ? `<button class="btn" data-vg="wrong">${L('记错了', 'I was wrong')}</button>` : ''}<button class="btn dark" id="vcNext">${L('下一个', 'Next')}<kbd>${L('空格', 'Space')}</kbd></button></div>
    </div></section>`;
}
function vocabDoneHtml() {
  const s = vocabUI.sess, mins = Math.max(1, Math.round((Date.now() - s.t0) / 60000)), c = vocabCounts();
  const more = c.due + c.newLeft
    ? `<button class="btn dark" id="vcStart">${L('接着背', 'Keep going')}</button>`
    : c.fresh ? `<button class="btn dark" id="vcMore">${L('再学 10 个新词', 'Learn 10 more')}</button>` : '';
  return `<section class="panel vc-fin">
      <h2>${L('这一组完成了', 'Set complete')}</h2>
      <p class="vc-fin-n">${L(`新学 ${s.nNew} 个 · 复习 ${s.nRev} 个 · 用了 ${mins} 分钟`, `${s.nNew} new · ${s.nRev} reviewed · ${mins} min`)}</p>
      <p class="muted">${nextDueText()}</p>
      <div class="actions">${more}<button class="btn" id="vcHome">${L('回到背单词首页', 'Back to Words')}</button></div>
    </section>`;
}
// 只重画「背单词」这一栏（不重画整页），顺便更新标签上的数字
function paintVocab() {
  const root = $('#vcRoot');
  if (root) { root.innerHTML = wordsInner(); bindWords(); }
  const t = $('.yb-tabs [data-bt="words"]');
  if (t) {
    const n = vocabCounts().due;
    let b = t.querySelector('.yb-n');
    if (!b) { b = document.createElement('span'); b.className = 'yb-n'; t.appendChild(b); }
    b.hidden = !n; b.textContent = n;
  }
}
function mountWords() { if (browseTab() === 'words') bindWords(); }
function bindWords() {
  const on = (id, f) => { const el = $(id); if (el) el.onclick = f; };
  on('#vcStart', () => startVocab(0));
  on('#vcMore', () => startVocab(10));
  on('#vcHome', () => { vocabUI.sess = null; paintVocab(); });
  on('#vcQuit', () => endVocab());
  on('#vcNext', () => vocabNext());
  on('#vcSay', () => { const c = vocabCur(), x = c && vocabItem(c.k); if (x) speak(cleanTerm(x.word)); });
  on('#vcOcc', () => { const c = vocabCur(), x = c && vocabItem(c.k); if (x && x.occ && x.occ[0]) { endVocab(true); openOcc(x.occ[0]); } });
  $$('[data-vg]').forEach(b => b.onclick = () => { b.blur(); vocabGrade(b.dataset.vg); });
  $$('[data-vd]').forEach(b => b.onclick = () => { S.vocab.daily = +b.dataset.vd; save(); paintVocab(); });
  $$('[data-vsrc]').forEach(b => b.onclick = () => { const k = b.dataset.vsrc; S.vocab[k] = !S.vocab[k]; save(); paintVocab(); });
  $$('[data-vsay]').forEach(b => b.onclick = () => { S.vocab.say = b.dataset.vsay === '1'; save(); paintVocab(); });
  const c = vocabCur();
  if (c) enrichCur(c.k);
}

/* ---------- 设置：白天 / 夜间、中文 / 英文 ---------- */
function settingsHtml() {
  const th = S.settings.theme === 'dark' ? 'dark' : 'light', lg = EN() ? 'en' : 'zh';
  const seg = (attr, cur, opts) => `<div class="seg" role="group">${opts.map(([k, icon, label]) =>
    `<button class="seg-b ${k === cur ? 'on' : ''}" data-${attr}="${k}" aria-pressed="${k === cur}">${icon ? ic(icon, 16) : ''}${label}</button>`).join('')}</div>`;
  return `<section class="panel set">
      <div class="set-row">
        <div class="set-tx"><b>${L('外观', 'Appearance')}</b><span>${L('白天模式是浅色；夜间模式是深色，晚上看更舒服。', 'Day mode is light. Night mode is dark and easier on the eyes in the evening.')}</span></div>
        ${seg('theme-set', th, [['light', 'sun', L('白天', 'Day')], ['dark', 'moon', L('夜间', 'Night')]])}
      </div>
      <div class="set-row">
        <div class="set-tx"><b>${L('语言', 'Language')}</b><span>${L('软件里所有按钮和提示的语言。查词的中文意思两种语言都会显示。', 'The language of every button and message in the app. Dictionary lookups still show the Chinese meaning.')}</span></div>
        ${seg('lang-set', lg, [['en', 'globe', 'English'], ['zh', '', '中文']])}
      </div>
      <div class="set-row">
        <div class="set-tx"><b>${L('字体', 'Font')}</b><span>${L('Inter 干净现代；Manrope 圆润一点；Newsreader 标题和字幕用衬线体，像读杂志；Segoe UI 是电脑自带的字体。', 'Inter is clean and modern. Manrope is a little rounder. Newsreader puts headings and subtitles in an elegant serif. Segoe UI is the Windows system font.')}</span></div>
        <div class="seg" role="group">${Object.entries(FONTS).map(([k, f]) => `<button class="seg-b ff-${k} ${k === fontKey() ? 'on' : ''}" data-font-set="${k}" aria-pressed="${k === fontKey()}">${f.label}</button>`).join('')}</div>
      </div>
      <div class="set-row set-about">
        <div class="set-tx"><b>${L('关于', 'About')}</b><span>${L('英语教练是一个独立、非商业的个人英语学习工具，与 YouTube、Google、BBC、网易有道、Anthropic 均无关联。视频、字幕和词典内容的版权归各自所有者，软件不保存或传播这些内容；你的学习记录只保存在这台电脑上。请自行遵守 YouTube 服务条款，勿用于商业用途。软件按现状提供，不作任何保证。', 'English Coach is an independent, non-commercial tool for personal language learning. It is not affiliated with YouTube, Google, the BBC, NetEase Youdao or Anthropic. Video, caption and dictionary content belong to their owners and are not redistributed; your study records stay on this computer. Please follow YouTube\'s Terms of Service and do not use it commercially. Provided "as is", without warranty.')}</span></div>
      </div>
    </section>`;
}
function mountSettings() {
  $$('[data-theme-set]').forEach(b => b.onclick = () => { S.settings.theme = b.dataset.themeSet; save(); applyLook(); render(); });
  $$('[data-font-set]').forEach(b => b.onclick = () => { S.settings.font = b.dataset.fontSet; save(); applyLook(); render(); });
  $$('[data-lang-set]').forEach(b => b.onclick = () => {
    if ((b.dataset.langSet === 'zh') === !EN()) return;
    S.settings.lang = b.dataset.langSet; save(); applyLook(); render();
    // 主页上已经读到的分类名、日期是上次的语言：换了语言就在后台重新读一次
    if (homeUI.data && homeUI.data.signedIn && !homeUI.refreshing) homeRefresh(false);
  });
}

/* 「我的 YouTube 主页」：小服务器在后台（没有窗口）打开你登录过的 YouTube，读出视频列表。
   有四种来源（homeUI.view）：首页 { kind: 'home' }、首页上方的某个分类 { kind: 'chip', chip }、搜索 { kind: 'search', q }、
   某个频道 { kind: 'channel', cu: '/@名字', ch: 频道名, tab: '' 视频 / 'pl' 合集 }（点视频下面的频道名或头像打开）、
   某个合集 { kind: 'playlist', pl: 合集编号, title, fv: 封面视频, cu, ch }（频道「合集」里点开）。
   频道、合集是往里点的一层层：homeUI.stack 记着点进来之前的每一层（和滑到的位置），「返回」/ Esc 一层层回去。
   homeUI.data = 首页 { signedIn, items: [{ v, title, ch, dur, info }], chipList, at }；
   homeUI.feed = 小服务器最近一次读的分类 / 搜索 / 频道 / 合集（src 记着是哪个来源）。refreshing 表示正在后台读。
   homeUI.cache = 之前读过的各个来源（按来源存，最多 16 份）：返回上一层时直接显示，不用重新读。
   mode：'refresh' 重新读一遍（换一批），'more' 往下滑到底时接着加载（新视频接在后面）。
   小服务器分两次读：先读十几个马上显示，再接着读剩下的。shown：这一轮已经显示到第几个（-1 = 新列表还没到）；
   reqAt：这一轮是什么时候开始读的（用来分辨读到的是不是新列表）。 */
const homeUI = { data: null, feed: null, loaded: false, refreshing: false, timer: null, waitLogin: false, mode: 'refresh', prevLen: 0,
  moreEnd: false, moreMsg: '', view: { kind: 'home' }, queued: false, shown: -1, reqAt: 0, stack: [], cache: {} };
// 默认打开左边的「我的 YouTube 主页」；上次停在「推荐视频」就还打开那一栏
const browseTab = () => (['today', 'study', 'history', 'saved', 'words', 'settings'].includes(S.settings.browseTab) || (S.settings.browseTab === 'local' && localUI.on) || (S.settings.browseTab === 'bbc' && bbcOn()) ? S.settings.browseTab : 'mine');
const todayVids = () => allVideos().filter(v => !v.home);
// 标题里英文字母多、中日韩文字很少，就当作英文视频
const isEnTitle = t => { const lat = (t.match(/[A-Za-z]/g) || []).length, cjk = (t.match(/[぀-ヿ㐀-鿿가-힯]/g) || []).length; return lat >= 6 && cjk <= lat / 10; };
// 主页上的一个视频 → 软件里的视频（已经精听过的就用存着的那个，进度都在）
function homeVid(it) {
  const have = allVideos().find(x => ytIdOf(x) === it.v);
  if (have) { if (it.cu && !have.cu) have.cu = it.cu; return have; }   // 记下频道地址：卡片上点频道名能打开这个频道
  const info = it.info || [];
  return { id: it.v, title: it.title, url: `https://www.youtube.com/watch?v=${it.v}`, ch: it.ch || '', cu: it.cu || '', dur: it.dur || '', when: info[info.length - 1] || '',
    meta: [it.ch, it.dur].filter(Boolean).join(' · '), why: '', custom: true, home: true, cat: null, accent: ['unk'] };
}
// 读到的列表里的一个视频：先找现在看的列表，再找首页、最近读的、之前读过的
function feedItem(id) {
  const lists = [viewItems() || [], (homeUI.data && homeUI.data.items) || [], (homeUI.feed && homeUI.feed.items) || []].concat(Object.values(homeUI.cache).map(f => f.items || []));
  for (const l of lists) { const it = l.find(x => x.v === id); if (it) return it; }
  return null;
}
const findVid = id => allVideos().find(x => x.id === id) || localVid(id) || (feedItem(id) && homeVid(feedItem(id))) || savedVid(id);
// 收藏的视频 → 软件里的视频（用存着的那份）
function savedVid(id) {
  const x = S.savedVideos && S.savedVideos[id];
  return x ? Object.assign({ why: '', custom: true, home: true, meta: [x.ch, x.dur].filter(Boolean).join(' · ') }, x, { url: x.url || `https://www.youtube.com/watch?v=${id}` }) : null;
}
// 收藏 / 取消收藏一个视频；返回现在是不是收藏着
function toggleSavedVideo(v) {
  if (!v) return false;
  if (S.savedVideos[v.id]) { delete S.savedVideos[v.id]; save(); toast(L('已取消收藏这个视频', 'Video removed from Saved')); return false; }
  S.savedVideos[v.id] = Object.assign(histSnap(v), { at: Date.now() });
  save(); toast(L('已收藏这个视频，在「收藏 › 视频」里能找到', 'Video saved. Find it under Saved › Videos'));
  return true;
}
// 只更新「收藏」标签上的数字（不重画整个页面，列表不会跳）
function paintSavedBadge() {
  const t = $('.yb-tabs [data-bt="saved"]');
  if (!t) return;
  const n = Object.keys(S.saved).length + Object.keys(S.savedVideos).length;
  let b = t.querySelector('.yb-n');
  if (!b) { b = document.createElement('span'); b.className = 'yb-n'; t.appendChild(b); }
  b.hidden = !n;
  b.textContent = n;
}
// 现在这个来源：分类名 / 搜索词 / 频道地址（tab 'pl' = 频道的「合集」页）/ 合集编号
function viewSrc() {
  const v = homeUI.view;
  return { chip: v.kind === 'chip' ? v.chip : '', q: v.kind === 'search' ? v.q : '', cu: v.kind === 'channel' ? v.cu : '',
    tab: v.kind === 'channel' && v.tab === 'pl' ? 'pl' : '', pl: v.kind === 'playlist' ? v.pl : '' };
}
// 来源的名字（读到的列表按它记在 homeUI.cache 里）。搜索还要看发布时间：换了发布时间就是另一份搜索结果
const srcKey = s => [s.chip, s.q, s.q ? s.upd : '', s.cu, s.tab, s.pl].map(x => x || '').join('|');
// 现在这个来源读到的那一份：小服务器最近读的就是它，就用那份；不然用之前读过的（返回上一层时马上显示）
function viewFeed() {
  if (homeUI.view.kind === 'home') return homeUI.data;
  const s = viewSrc(), k = srcKey(Object.assign(s, { upd: s.q ? updKey() : '' })), f = homeUI.feed;
  return (f && f.src && srcKey(f.src) === k) ? f : (homeUI.cache[k] || null);
}
// 现在这个来源读到的视频（频道的「合集」页是一个个合集）；还没读过就是 null
function viewItems() {
  if (homeUI.view.kind === 'home') return (homeUI.data && homeUI.data.signedIn && homeUI.data.items) || null;
  const f = viewFeed();
  // 旧版读的分类列表（没有 chipOk）：那时分类其实没切换成功，读到的是首页的视频，不算，重新读
  if (f && homeUI.view.kind === 'chip' && f.chipOk === undefined) return null;
  return (f && f.items) || null;
}
const viewData = () => viewFeed();
// 读到的列表按来源记下来（最多 16 份，最近用的排在后面）
function rememberFeed(f) {
  if (!f || !f.src || !Array.isArray(f.items)) return;
  const c = homeUI.cache, k = srcKey(f.src);
  delete c[k]; c[k] = f;
  const ks = Object.keys(c);
  if (ks.length > 16) ks.slice(0, ks.length - 16).forEach(x => delete c[x]);
}
// 分类名、搜索词转成 base64 发给小服务器（中文和符号不会出问题）
const b64 = s => btoa(Array.from(new TextEncoder().encode(s), b => String.fromCharCode(b)).join(''));
async function homeLoad() {
  if (location.protocol === 'file:') return;
  try {
    const r = await fetch('/__home', { cache: 'no-store' });
    if (r.ok) { const j = await r.json(); homeUI.data = j.data || null; homeUI.feed = j.feed || null; homeUI.refreshing = !!j.refreshing; rememberFeed(homeUI.feed); }
  } catch (e) { /* 小服务器没开 */ }
  homeUI.loaded = true;
}
const onMineTab = () => current === 'browse' && browseTab() === 'mine';
// 换来源：首页 / 分类 / 搜索 / 频道 / 合集。之前读过的直接显示，没读过的去读
function setView(view) {
  // 首页、分类、搜索是最上面一层：从这里点进去的频道、合集才有「返回」
  if (view.kind !== 'channel' && view.kind !== 'playlist') homeUI.stack = [];
  homeUI.view = view;
  homeUI.moreEnd = false; homeUI.moreMsg = '';
  cancelPrefetch();
  S.settings.browseTab = 'mine'; save();
  render();
  // 已经读过的列表刚才整个画出来了：记下画到第几个。不然上一个来源还没读完的那一轮读完时，会把视频重复接在后面
  homeUI.shown = viewItems() ? viewItems().length : -1;
  $('#main').scrollTop = 0;
  // 频道、合集：上次读的（10 分钟以内）先直接显示；更早的重新读，看看有没有新发布的
  const f = viewFeed();
  const stale = (view.kind === 'channel' || view.kind === 'playlist') && viewItems() && Date.now() - ((f && f.at) || 0) > 10 * 60000;
  if (view.kind !== 'home' || !(homeUI.data && homeUI.data.signedIn)) { if (view.kind === 'search' || stale || !viewItems()) homeRefresh(true); }
  else prefetchTop();
}
// 点进下一层（频道、合集）：记下现在这一层和滑到的位置，「返回」一层层回去
function pushView(view) {
  const st = homeUI.stack;
  st.push({ view: homeUI.view, top: onMineTab() ? ($('#main') || {}).scrollTop || 0 : 0 });
  if (st.length > 12) st.splice(0, st.length - 12);
  if (current !== 'browse') go('browse');
  setView(view);
}
// 点视频下面的频道名 / 头像：打开这个频道（它最新发布的视频）
function openChannel(cu, name) {
  if (!cu) return;
  if (homeUI.view.kind === 'channel' && homeUI.view.cu === cu && onMineTab()) return;
  pushView({ kind: 'channel', cu, ch: name || '' });
}
// 频道页上的「视频 / 合集」：换着看，不算一层（「返回」还是回到点进频道之前的地方）
function setChanTab(tab) {
  const v = homeUI.view;
  if (v.kind !== 'channel' || (v.tab || '') === (tab || '')) return;
  setView(Object.assign({}, v, { tab: tab || '' }));
}
// 点频道「合集」里的一个合集：打开它，按合集里的顺序显示里面的视频
function openPlaylist(p, title, fv) {
  if (!p) return;
  const v = homeUI.view;
  pushView({ kind: 'playlist', pl: p, title: title || '', fv: fv || '', cu: v.kind === 'channel' ? v.cu : '', ch: v.kind === 'channel' ? chanName(v) : '' });
}
// 返回上一层（「‹ 返回」或 Esc）：之前读过的列表不用重新读，还回到原来滑到的位置
function goBack() {
  const b = homeUI.stack.pop() || { view: { kind: 'home' }, top: 0 };
  setView(b.view);
  if (b.top && viewItems()) { const m = $('#main'); if (m) m.scrollTop = b.top; }
}
// 某个频道读到过的信息（名字、头像、订阅数）：「视频」「合集」哪边读到的都行
function chanInfo(cu) {
  const f = [homeUI.feed].concat(Object.values(homeUI.cache)).find(x => x && x.src && x.src.cu === cu && x.chInfo && x.chInfo.name);
  return (f && f.chInfo) || {};
}
const safeDecode = t => { try { return decodeURIComponent(t); } catch (e) { return t; } };
const chanName = v => chanInfo(v.cu).name || v.ch || safeDecode(String(v.cu || '').replace(/^\/(@|channel\/|c\/|user\/)/, ''));
// 「返回」按钮上写着回到哪里
function backName() {
  const st = homeUI.stack, b = st.length ? st[st.length - 1].view : { kind: 'home' };
  return b.kind === 'search' ? L('搜索结果', 'Results') : b.kind === 'chip' ? chipText(b.chip)
    : b.kind === 'channel' ? chanName(b) : b.kind === 'playlist' ? (b.title || L('合集', 'Playlist')) : L('我的首页', 'Home');
}
// 「1130」「万」→ 11.3M（英文界面显示订阅数用）
function cnCount(n, u) {
  const x = parseFloat(String(n).replace(/,/g, '')) * (u === '万' ? 1e4 : u === '亿' ? 1e8 : 1);
  if (!isFinite(x)) return n + (u || '');
  const f = (v, s) => `${(Math.round(v * 10) / 10).toString()}${s}`;
  return x >= 1e9 ? f(x / 1e9, 'B') : x >= 1e6 ? f(x / 1e6, 'M') : x >= 1e3 ? f(x / 1e3, 'K') : String(Math.round(x));
}
// 频道页最上面：返回、头像、频道名、@名字和订阅数（读到频道页以后才有，之前先用卡片上的频道名），下面是「视频 / 合集」
function chanHeadHtml() {
  const v = homeUI.view, info = chanInfo(v.cu), name = chanName(v);
  const av = ((name.match(/[A-Za-z]/) || [name.charAt(0) || '·'])[0]).toUpperCase();
  // 「1130万位订阅者、4562 个视频」：中文界面用 · 分开；英文界面换成英文
  let meta = (info.meta || '').replace(/、/g, ' · ');
  if (EN()) meta = meta.replace(/([\d.,]+)\s*([万亿]?)\s*位订阅者/, (m, n, u) => `${cnCount(n, u)} subscribers`).replace(/([\d,]+)\s*个视频/, '$1 videos');
  const tabs = [['', '视频', 'Videos'], ['pl', '合集', 'Playlists']], cur = v.tab || '';
  return `<div class="ych">
      <button class="lp-back" id="chBack" title="${L('返回（Esc）', 'Back (Esc)')}">${ic('left', 18, 1.8)}<span>${esc(backName())}</span></button>
      <span class="ych-av" aria-hidden="true"><i>${esc(av)}</i>${info.avatar ? `<img src="${esc(info.avatar.replace(/=s\d+(-|$)/, '=s176$1'))}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>
      <span class="ych-tx"><b>${esc(name)}</b><span>${esc([info.handle, meta].filter(Boolean).join(' · ') || L('最新发布的视频', 'Latest videos'))}</span></span>
      <a class="link ych-yt" href="https://www.youtube.com${esc(v.cu)}${cur ? '/playlists' : ''}" target="_blank" rel="noopener">${L('在 YouTube 打开 ›', 'Open on YouTube ›')}</a>
    </div>
    <div class="yc-bar ych-tabs" role="tablist">${tabs.map(([t, zh, en]) => `<button class="yc ${cur === t ? 'on' : ''}" role="tab" aria-selected="${cur === t}" data-ct="${t}">${L(zh, en)}</button>`).join('')}</div>`;
}
// 「6 个视频」「9,951次观看」：英文界面换成英文
const plCountText = t => (EN() ? String(t || '').replace(/([\d,]+)\s*个视频/, '$1 videos').replace(/([\d,]+)\s*节课/, '$1 lessons').replace(/([\d.,]+)\s*([万亿]?)\s*次观看/, (m, x, u) => `${cnCount(x, u)} views`) : String(t || ''));
// 合集页最上面：返回、封面、合集名、是谁的、几个视频
function plHeadHtml() {
  const v = homeUI.view, f = viewFeed(), info = (f && f.plInfo) || {};
  const title = info.title || v.title || L('合集', 'Playlist');
  const its = (f && f.items) || [], fv = v.fv || (its[0] && its[0].v) || '';
  const line = [info.owner || v.ch, info.course ? L('课程', 'Course') : '', plCountText(info.n), plCountText(info.views)].filter(Boolean).join(' · ');
  return `<div class="ych ypl">
      <button class="lp-back" id="chBack" title="${L('返回（Esc）', 'Back (Esc)')}">${ic('left', 18, 1.8)}<span>${esc(backName())}</span></button>
      <span class="ypl-th" aria-hidden="true">${ic('plist', 24)}${fv ? `<img src="https://i.ytimg.com/vi/${esc(fv)}/mqdefault.jpg" alt="" onerror="this.remove()">` : ''}</span>
      <span class="ych-tx"><b>${esc(title)}</b><span>${esc(line || L('合集里的视频', 'Videos in this playlist'))}</span></span>
      <a class="link ych-yt" href="https://www.youtube.com/playlist?list=${esc(v.pl)}" target="_blank" rel="noopener">${L('在 YouTube 打开 ›', 'Open on YouTube ›')}</a>
    </div>`;
}
// 后台读一次（more = 往下滑到底，接着加载更多）。YouTube 窗口开着的时候读不了（同一个资料夹不能同时开两个浏览器）
async function homeRefresh(manual, more = false) {
  if (homeUI.refreshing) {
    // 正在读别的：换了来源就等这次读完马上接着读新的
    if (!more) { homeUI.queued = true; if (onMineTab()) paintHomeBusy(); }
    return;
  }
  if (!more) cancelPrefetch();
  const s = viewSrc();
  // 分类在分类栏里的位置也一起发过去：YouTube 的界面语言变了、名字对不上时按位置找
  const chips = (homeUI.data && homeUI.data.chipList) || [], ci = s.chip ? chips.indexOf(s.chip) : -1;
  const qs = [more ? 'more=1' : '', EN() ? 'lang=en' : '', s.chip ? 'chip64=' + encodeURIComponent(b64(s.chip)) : '', ci >= 0 ? `ci=${ci}&ct=${chips.length}` : '',
    s.q ? 'q64=' + encodeURIComponent(b64(s.q)) : '', s.q && updKey() ? 'upd=' + updKey() : '', s.cu ? 'cu64=' + encodeURIComponent(b64(s.cu)) : '', s.tab ? 'tab=pl' : '', s.pl ? 'pl=' + encodeURIComponent(s.pl) : ''].filter(Boolean).join('&');
  let res = 'error';
  try { res = (await (await fetch('/__home/refresh' + (qs ? '?' + qs : ''), { method: 'POST', headers: { 'X-EC': '1' } })).json()).result; } catch (e) { res = 'error'; }
  if (res === 'started' || res === 'running') {
    homeUI.refreshing = true;
    // 'running'：小服务器正在读别的（比如刚打开软件时自动刷新的首页）：等它读完，再读一次现在要看的
    if (res === 'running' && !more) homeUI.queued = true;
    homeUI.mode = more ? 'more' : 'refresh';
    homeUI.prevLen = (viewItems() || []).length;
    homeUI.shown = more ? homeUI.prevLen : -1;
    homeUI.reqAt = Date.now();
    homeUI.moreMsg = '';
    if (!more) homeUI.moreEnd = false;
    homePoll();
  } else {
    const msg = res === 'window'
      ? L('软件的 YouTube 窗口还开着：先把那个窗口关掉，再' + (more ? '往下滑加载更多' : '试一次'), "The app's YouTube window is still open: close it first, then " + (more ? 'scroll down to load more' : 'try again'))
      : L('现在没法读取：请从桌面的「英语教练」图标重新打开软件', "Can't load right now: please reopen the app from its desktop icon");
    if (more) homeUI.moreMsg = msg; else if (manual) toast(msg);
  }
  if (onMineTab()) { if (more) paintMore(); else paintHomeBusy(); }
}
// 读的时候每 0.5 秒看一下：读到一批就马上显示（不用等全部读完）
function homePoll() {
  clearInterval(homeUI.timer);
  const t0 = Date.now();
  let busy = false;
  homeUI.timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      await homeLoad();
      const running = homeUI.refreshing && Date.now() - t0 < 110000;
      if (!running) {
        clearInterval(homeUI.timer); homeUI.timer = null; homeUI.refreshing = false;
        if (homeUI.data && homeUI.data.signedIn) homeUI.waitLogin = false;
        if (homeUI.queued) { homeUI.queued = false; homeRefresh(false); return; }
      }
      if (onMineTab()) paintHomeItems(!running);
    } finally { busy = false; }
  }, 500);
}
// 读到的视频一批一批显示：新列表的第一批到了，就把列表换掉（只换列表，页面其他地方不动，不会闪）；后面读到的接在后面。
// final：这一轮读完了
function paintHomeItems(final) {
  const items = viewItems(), d = viewData(), grid = $('.yb-grid');
  if (homeUI.shown < 0) {
    const isNew = !!(items && d && (d.at || 0) >= homeUI.reqAt - 1500);
    if (!isNew) { if (final) { homeUI.shown = (items || []).length; render(); prefetchTop(); } return; }
    if (!grid || !$('#hCount') || !items.length) {
      // 页面上还没有列表（比如之前是空的）：整页画一次
      homeUI.shown = items.length;
      render();
      if (final) prefetchTop();
      return;
    }
    homeUI.shown = 0;
    grid.innerHTML = '';
    const m = $('#main'), top = grid.getBoundingClientRect().top;
    if (top < 0 && m) m.scrollTop += top - 120;   // 换了一批：回到列表开头
  }
  if (items && items.length > homeUI.shown && $('.yb-grid')) { appendHome(homeUI.shown); homeUI.shown = items.length; }
  if (final) {
    if (homeUI.mode === 'more') homeUI.moreEnd = !items || items.length <= homeUI.prevLen || items.length >= 480;
    const g = $('.yb-grid');
    if (g && !g.querySelector('.yv')) { render(); return; }   // 一个也没有：整页画一次，显示「没有视频」的说明
  }
  const h = $('#hCount');
  if (h) h.textContent = homeCountText();
  paintHomeBusy();
  paintMore();
  if (final) { prefetchTop(); setTimeout(checkMore, 400); }
}
// 顶上那条「正在读取……」和「刷新」按钮：只改这两处，不重画页面
function busyHtml() {
  const v = homeUI.view;
  const doing = v.kind === 'search' ? L(`正在搜索「${esc(v.q)}」`, `Searching "${esc(v.q)}"`)
    : v.kind === 'channel' ? (v.tab === 'pl' ? L(`正在读取「${esc(chanName(v))}」的合集`, `Loading playlists from ${esc(chanName(v))}`) : L(`正在读取「${esc(chanName(v) || '这个频道')}」的最新视频`, `Loading the latest videos from ${esc(chanName(v) || 'this channel')}`))
    : v.kind === 'playlist' ? L(`正在读取合集「${esc(v.title || '')}」里的视频`, `Loading the videos in "${esc(v.title || 'this playlist')}"`) : v.kind === 'chip' ? L(`正在读取「${esc(v.chip)}」分类`, `Loading "${esc(chipText(v.chip))}"`) : L('正在后台读取你的 YouTube 主页', 'Loading your YouTube home feed in the background');
  return `<div class="yh-busy"><span>${ic('clock', 14)}${doing}${L('（不会打开窗口），先出来的几个马上就显示……', ' (no window opens); the first ones show up in a few seconds…')}</span><i></i></div>`;
}
const showBusy = () => homeUI.refreshing && ((homeUI.mode !== 'more' && homeUI.shown < 0) || homeUI.queued);
function paintHomeBusy() {
  const grid = $('.yb-grid');
  if (!grid) { render(); return; }
  const b = $('.yh-busy');
  if (showBusy()) {
    if (b) b.outerHTML = busyHtml();
    else ($('.yh-head') || grid).insertAdjacentHTML('beforebegin', busyHtml());
  } else if (b) b.remove();
  const hr = $('#hRefresh');
  if (hr) hr.disabled = homeUI.refreshing;
}
function hhmm(ts) { const d = new Date(ts); return `${mdText(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; }
// 列表里不显示没法精听的视频：读列表时就查过、没有英文字幕的（it.cc：'none' 没有字幕，比如游戏实况、音乐 / 'other' 说的不是英语），
// 以及点开或后台准备时才发现没有字幕的（S.noTx）。「只看英文」和「全部」都一样
const hasTx = it => !S.noTx[it.v] && it.cc !== 'none' && it.cc !== 'other';
// 看过的视频不在首页和分类里出现：在软件里打开过精听页的（历史记录里有；在历史记录里删掉那一条，它就又能出现），
// 以及在 YouTube 上看过的（缩略图下面有红色进度条，读列表时记在 it.w 里）。搜索结果照常显示，方便找回看过的视频；
// 合集按合集里的顺序全部显示（看过的也在，方便接着往下看）
function watchedYt() {
  const s = new Set();
  for (const h of Object.values(S.history || {})) { const y = h && ytIdOf(h); if (y) s.add(y); }
  return s;
}
const isWatched = (it, seen) => (it.w || 0) > 0 || seen.has(it.v);
const hideWatched = () => homeUI.view.kind !== 'search' && homeUI.view.kind !== 'playlist';
// 发布时间筛选（参考 YouTube 搜索的「上传日期」、B 站的「发布时间」）：不限 / 一天内 / 一周内 / 一个月内 / 一年内。
// 搜索：直接让 YouTube 按发布时间搜（结果又多又准）；首页和分类：看每个视频下面写的「3 天前」「2 weeks ago」来筛
const UPD = [['', '不限', 'Any time'], ['day', '一天内', 'Past 24 hours'], ['week', '一周内', 'Past week'], ['month', '一个月内', 'Past month'], ['year', '一年内', 'Past year']];
const UPD_DAYS = { day: 1, week: 7, month: 30, year: 365 };
const updKey = () => (UPD_DAYS[S.settings.upd] ? S.settings.upd : '');
const updName = k => { const o = UPD.find(x => x[0] === k) || UPD[0]; return L(o[1], o[2]); };
// 「3 天前」「2 weeks ago」→ 过了几天；看不出来就是 null。按字面算：「7 天前」算一周内、「1 个月前」算一个月内（和 YouTube 自己的筛选一样）
const AGE_UNIT = { 秒: 1 / 86400, 分钟: 1 / 1440, 分鐘: 1 / 1440, 小时: 1 / 24, 小時: 1 / 24, 天: 1, 周: 7, 週: 7, 星期: 7, 个月: 30, 個月: 30, 月: 30, 年: 365,
  second: 1 / 86400, minute: 1 / 1440, hour: 1 / 24, day: 1, week: 7, month: 30, year: 365 };
function ageDays(it) {
  for (const t of it.info || []) {
    const m = String(t).match(/(\d+)\s*(秒|分钟|分鐘|小时|小時|天|周|週|星期|个月|個月|月|年)前/) || String(t).match(/(\d+)\s*(second|minute|hour|day|week|month|year)s?\s+ago/i);
    if (m) return +m[1] * AGE_UNIT[m[2].toLowerCase()];
  }
  return null;
}
const inUpd = (it, k) => { if (!k) return true; const a = ageDays(it); return a != null && a <= UPD_DAYS[k]; };
// 首页和分类按发布时间筛；搜索结果 YouTube 已经按发布时间搜好了；频道页本来就是最新的在前、合集按合集的顺序，不筛（菜单也不显示）
const listUpd = () => (['search', 'channel', 'playlist'].includes(homeUI.view.kind) ? '' : updKey());
// 现在看的是频道的「合集」页（列表里是一个个合集，不是视频）
const isTiles = () => homeUI.view.kind === 'channel' && homeUI.view.tab === 'pl';
function homeList(items) {
  if (isTiles()) return items;   // 合集：都显示（不按字幕、看没看过筛）
  const seen = hideWatched() ? watchedYt() : null, k = listUpd();
  return (S.settings.homeAll ? items : items.filter(it => isEnTitle(it.title))).filter(it => hasTx(it) && inUpd(it, k) && !(seen && isWatched(it, seen)));
}
function homeCountText() {
  const all = viewItems() || [], d = viewData(), v = homeUI.view, k = listUpd();
  if (isTiles()) return `${L(`「${chanName(v)}」的合集`, `Playlists from ${chanName(v)}`)} · ${L(`共 ${all.length} 个`, `${all.length} in total`)}${d && d.at ? ` · ${L('更新于', 'updated')} ${hhmm(d.at)}` : ''}`;
  const tx = all.filter(hasTx), noTx = all.length - tx.length, inR = k ? tx.filter(it => inUpd(it, k)) : tx;
  const seen = hideWatched() ? watchedYt() : null;
  const items = seen ? inR.filter(it => !isWatched(it, seen)) : inR, nSeen = inR.length - items.length;
  const chName = v.kind === 'channel' ? chanName(v) : '', plName = v.kind === 'playlist' ? ((d && d.plInfo && d.plInfo.title) || v.title || '') : '';
  const what = v.kind === 'search' ? L(`「${v.q}」的搜索结果`, `Results for "${v.q}"`) : v.kind === 'channel' ? L(`「${chName}」最新发布的`, `Latest from ${chName}`)
    : v.kind === 'playlist' ? L(`合集「${plName}」`, `Playlist "${plName}"`)
    : v.kind === 'chip' ? L(`「${v.chip}」`, `"${chipText(v.chip)}"`) : L('我的首页', 'My home feed');
  const range = v.kind !== 'channel' && updKey() ? L(` · ${updName(updKey())}发布的`, ` · ${updName(updKey()).toLowerCase()}`) : '';
  const en = items.filter(it => isEnTitle(it.title)).length;
  const hid = [nSeen && L(`${nSeen} 个看过的`, `${nSeen} watched`), noTx && L(`${noTx} 个没有英文字幕的`, `${noTx} without English subtitles`)].filter(Boolean);
  return `${what}${range} · ${L(`英文视频 ${en} 个 / 共 ${items.length} 个`, `${en} in English of ${items.length}`)}${hid.length ? L(` · 已隐藏 ${hid.join('、')}`, ` · hidden: ${hid.join(', ')}`) : ''}${d && d.at ? ` · ${L('更新于', 'updated')} ${hhmm(d.at)}` : ''}`;
}
// 「发布时间」下拉菜单：按钮上写着现在选的范围，点开选
function updMenuHtml() {
  const k = updKey();
  return `<span class="dd" id="hUpd"><button class="chip dd-b ${k ? 'act' : ''}" aria-haspopup="menu" aria-expanded="false">${ic('calendar', 14)}${L('发布时间', 'Upload date')}${k ? `<b>${updName(k)}</b>` : ''}${ic('chevDown', 14)}</button>
      <span class="dd-m" role="menu" hidden>${UPD.map(([key]) => `<button role="menuitemradio" aria-checked="${key === k}" data-upd="${key}" class="${key === k ? 'on' : ''}">${ic('check', 14, 1.8)}${updName(key)}</button>`).join('')}</span></span>`;
}
function bindUpdMenu() {
  const dd = $('#hUpd');
  if (!dd) return;
  const b = dd.querySelector('.dd-b'), m = dd.querySelector('.dd-m');
  const outside = e => { if (!dd.contains(e.target)) close(); };
  const close = () => { m.hidden = true; b.setAttribute('aria-expanded', 'false'); document.removeEventListener('mousedown', outside, true); };
  b.onclick = () => {
    if (!m.hidden) return close();
    m.hidden = false; b.setAttribute('aria-expanded', 'true');
    document.addEventListener('mousedown', outside, true);
    (m.querySelector('.on') || m.querySelector('button')).focus();
  };
  dd.onkeydown = e => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); b.focus(); }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !m.hidden) {
      e.preventDefault();
      const xs = $$('button', m), i = xs.indexOf(document.activeElement);
      xs[(i + (e.key === 'ArrowDown' ? 1 : xs.length - 1)) % xs.length].focus();
    }
  };
  $$('[data-upd]', m).forEach(x => x.onclick = () => { close(); setUpd(x.dataset.upd); });
}
// 换了发布时间：搜索就按新的范围重新搜；首页和分类直接筛，不够的话接着往下加载
function setUpd(k) {
  if ((k || '') === updKey()) return;
  S.settings.upd = k || ''; save();
  homeUI.moreEnd = false; homeUI.moreMsg = '';
  render();
  if (homeUI.view.kind === 'search') homeRefresh(true);
  else setTimeout(checkMore, 300);
}
// 刚发现某个视频没法精听（后台准备时、或者点开以后才知道）：把它从列表里拿掉（收藏夹和历史记录里的不动）
function dropNoTxCards() {
  if (current !== 'browse' || !['mine', 'today'].includes(browseTab())) return;
  let n = 0;
  $$('.yb-grid .yv[data-yv]').forEach(b => {
    const v = findVid(b.dataset.yv), y = v && ytIdOf(v);
    if (y && S.noTx[y]) { b.remove(); n++; }
  });
  if (!n) return;
  const h = $('#hCount');
  if (h) h.textContent = homeCountText();
  setTimeout(checkMore, 200);   // 列表变短了：不够的话接着往下加载
}
// 列表最下面那一行：正在加载更多 / 没有更多了 / 往下滑加载更多
function paintMore() {
  const m = $('#hMore');
  if (!m) return;
  const loading = homeUI.refreshing && (homeUI.mode === 'more' || homeUI.shown >= 0);
  m.classList.toggle('busy', loading);
  m.innerHTML = loading ? `<i></i><span>${isTiles() ? L('正在加载更多合集（不会打开窗口），读到就接在下面……', 'Loading more playlists in the background (no window opens); they appear below as they come…') : L('正在加载更多视频（不会打开窗口），读到就接在下面……', 'Loading more videos in the background (no window opens); they appear below as they come…')}</span>`
    : `<span>${homeUI.moreMsg ? esc(homeUI.moreMsg) : homeUI.moreEnd ? (listEnded() ? L('全部都在这里了', "That's all of them") : L('暂时没有更多了。可以点上面的「刷新」换一批。', 'No more for now. Click Refresh above for a new batch.')) : L('往下滑会自动加载更多', 'Scroll down to load more')}</span>`;
}
// 点封面进入精听。主页上的视频第一次点开时存进「我添加的」，精听进度才能保存
// 鼠标在封面上停一下：多半要点它了，先在后台取它的字幕。排着队还没开始的预先准备让开，它排到下一个
function hoverPrefetch(id) {
  const v = findVid(id), y = v && ytIdOf(v);
  if (!v || !y || !needsFetch(v) || S.noTx[y] || listenUI.fx[y]) return;
  if (Object.values(listenUI.fx).some(f => FX_LIVE.includes(f.state) && !f.bg)) return;   // 你正在等的那个优先，不抢
  cancelPrefetch();
  requestFetch(v, 'bg');
}
// 列表出来以后：先在后台准备最前面两个英文视频的字幕（点进去就不用等）。正在取别的就不加
function prefetchTop() {
  if (location.protocol === 'file:' || !onMineTab() || document.visibilityState !== 'visible' || isTiles()) return;
  if (Object.values(listenUI.fx).some(f => FX_LIVE.includes(f.state))) return;
  let n = 0;
  for (const it of homeList(viewItems() || []).slice(0, 4)) {
    if (n >= 2) break;
    if (!isEnTitle(it.title) || S.noTx[it.v] || listenUI.fx[it.v]) continue;
    const v = findVid(it.v);
    if (!v || !needsFetch(v)) continue;
    requestFetch(v, 'bg');
    n++;
  }
}
// 换了列表 / 换了一批：还在排队、预先准备的不用取了（正在取的那个让它取完）
function cancelPrefetch() {
  for (const [y, f] of Object.entries(listenUI.fx)) {
    if (!f.bg || f.state !== 'queued') continue;
    delete listenUI.fx[y];
    fetch(`/__fetch/cancel?v=${y}`, { method: 'POST', headers: { 'X-EC': '1' } }).catch(() => {});
  }
}
function bindYv(root) {
  root.querySelectorAll('[data-yv]').forEach(b => {
    let t = null;
    b.onmouseenter = () => { clearTimeout(t); t = setTimeout(() => hoverPrefetch(b.dataset.yv), 350); };
    b.onmouseleave = () => clearTimeout(t);
  });
  root.querySelectorAll('[data-yv]').forEach(b => b.onclick = e => {
    const chl = e.target.closest('[data-ch]');
    if (chl) {
      // 点的是头像或频道名：打开这个频道，不打开视频
      e.stopPropagation();
      b.blur();
      openChannel(chl.dataset.ch, chl.dataset.chn || '');
      return;
    }
    const v = findVid(b.dataset.yv);
    if (!v) return;
    const lx = e.target.closest('[data-lvx]');
    if (lx) { e.stopPropagation(); b.blur(); localRemove(lx.dataset.lvx, ''); return; }
    const fav = e.target.closest('[data-vfav]');
    if (fav) {
      // 点的是封面上的收藏按钮：只收藏，不打开
      e.stopPropagation();
      b.blur();   // 收藏完不留在这张卡片上：不然之后按空格 / 回车，会把这个视频打开
      const on = toggleSavedVideo(v);
      fav.classList.toggle('on', on);
      fav.title = on ? L('取消收藏', 'Remove from Saved') : L('收藏视频', 'Save video');
      if (current === 'browse' && browseTab() === 'saved') render(); else paintSavedBadge();
      return;
    }
    if (!allVideos().some(x => x.id === v.id)) S.videos.push(v);
    S.listen.cur = v.id; listenUI.show = false; go('listen');
  });
  // 频道「合集」页上的合集：点开看里面的视频
  root.querySelectorAll('[data-yp]').forEach(b => b.onclick = () => { b.blur(); openPlaylist(b.dataset.yp, b.dataset.ypt || '', b.dataset.fv || ''); });
}
// 新加载的视频接在列表后面（不重画整个页面，已经看到的位置不会跳）
function appendHome(prev) {
  const grid = $('.yb-grid'), items = viewItems() || [];
  const add = homeList(items.slice(prev));
  if (add.length) {
    const em = grid.querySelector('.empty');
    if (em) em.remove();
    const start = grid.querySelectorAll('.yv').length;
    grid.insertAdjacentHTML('beforeend', add.map((it, i) => listCard(it, start + i)).join(''));
    bindYv(grid);
  }
  const h = $('#hCount');
  if (h) h.textContent = homeCountText();
  paintMore();
  paintFetch();
  setTimeout(checkMore, 400);
}
// 滑到离底部还有一段距离时就开始加载，等滑到底差不多就好了
// 合集、频道已经读到底了（小服务器说没有更多了）：不用再往下加载
function listEnded() {
  const d = viewData();
  return !!(d && d.ended && !d.partial && (homeUI.view.kind === 'playlist' || homeUI.view.kind === 'channel'));
}
function checkMore() {
  const m = $('#hMore');
  if (!m || !onMineTab() || homeUI.refreshing || homeUI.moreEnd || homeUI.moreMsg || !viewItems()) return;
  if (listEnded()) { homeUI.moreEnd = true; paintMore(); return; }
  if (m.getBoundingClientRect().top < window.innerHeight + 1400) homeRefresh(false, true);
}
// 顶上的搜索栏（两栏都有）：搜的是 YouTube，结果显示在「我的 YouTube 主页」那一栏
function searchBarHtml() {
  const q = homeUI.view.kind === 'search' ? homeUI.view.q : '';
  return `<form class="ys" id="ySearch" role="search" autocomplete="off">
      <div class="ys-box"><input id="ySq" type="text" placeholder="${L('搜索', 'Search')}" value="${esc(q)}" maxlength="120" aria-label="${L('搜索 YouTube 视频', 'Search YouTube videos')}">
        <button type="button" class="ys-x" id="ySx" title="${L('清除', 'Clear')}" ${q ? '' : 'hidden'}>${ic('x', 18, 1.6)}</button></div>
      <button type="submit" class="ys-go" title="${L('搜索', 'Search')}">${ic('search', 20, 1.6)}</button>
    </form>`;
}
// 分类栏：用你 YouTube 首页上方的那些分类（全部、播客、自然、旅游……）
function chipBarHtml() {
  const names = ((homeUI.data && homeUI.data.chipList) || (homeUI.feed && homeUI.feed.chipList) || []).filter(t => !/^(全部|All)$/i.test(t));
  const v = homeUI.view;
  const chip = (name, on) => `<button class="yc ${on ? 'on' : ''}" data-hc="${esc(name)}">${esc(chipText(name))}</button>`;
  return `<div class="yc-bar">${chip('全部', v.kind === 'home')}${names.map(n => chip(n, v.kind === 'chip' && v.chip === n)).join('')}</div>`;
}
function mineHtml() {
  if (!homeUI.loaded) return `<div class="empty">${L('正在读取……', 'Loading…')}</div>`;
  const d = homeUI.data, busy = homeUI.refreshing, v = homeUI.view;
  const wait = showBusy() ? busyHtml() : '';
  if (!['search', 'channel', 'playlist'].includes(v.kind) && (!d || !d.signedIn)) {
    return wait + `<section class="panel yh-connect">
      <h2>${L('连接你的 YouTube', 'Connect your YouTube')}</h2>
      <p>${L('连接以后，这里会显示你 YouTube 首页上的视频，点进去一样可以一句一句精听。（不连接也可以直接用上面的搜索。）', 'Once connected, the videos from your YouTube home page show up here, and you can listen to any of them sentence by sentence. (You can also use the search above without connecting.)')}</p>
      <ol class="lp-steps">
        <li>${L('点「打开 YouTube 登录」，会打开软件自己的 YouTube 窗口。', 'Click "Open YouTube to sign in". The app opens its own YouTube window.')}</li>
        <li>${L('在窗口右上角点「登录」，用你自己的 Google 账号登录。密码只在 Google 自己的登录页里输入，英语教练接触不到。', "Click \"Sign in\" at the top right and use your own Google account. Your password goes only into Google's own sign-in page; this app never sees it.")}</li>
        <li>${L('看到你自己的首页以后，把那个 YouTube 窗口关掉，回到这里，软件会自动读取（也可以点「刷新」）。', 'When you see your own home page, close that YouTube window and come back here. The app loads it automatically (or click Refresh).')}</li>
      </ol>
      <div class="actions"><button class="btn dark" id="hConnect">${ic('play', 16)}${L('打开 YouTube 登录', 'Open YouTube to sign in')}</button><button class="btn" id="hRefresh" ${busy ? 'disabled' : ''}>${ic('rotate', 15)}${L('刷新', 'Refresh')}</button></div>
      ${d && d.at ? `<p class="hint" style="margin:14px 0 0">${L(`上次检查（${hhmm(d.at)}）：还没有登录 YouTube。`, `Last checked ${hhmm(d.at)}: not signed in to YouTube yet.`)}</p>` : ''}
    </section>`;
  }
  // 频道页、合集页：上面是频道 / 合集的名字和「返回」，不放分类栏
  const chips = v.kind === 'channel' ? chanHeadHtml() : v.kind === 'playlist' ? plHeadHtml() : d && d.signedIn ? chipBarHtml() : '';
  const items = viewItems();
  if (!items) return chips + wait + (busy ? '' : `<div class="empty">${L('还没有读取，点「刷新」试试', 'Nothing loaded yet. Try Refresh.')}</div>`) + `<div class="yh-acts" style="justify-content:center"><button class="btn sm" id="hRefresh" ${busy ? 'disabled' : ''}>${ic('rotate', 14)}${L('刷新', 'Refresh')}</button></div>`;
  const list = homeList(items);
  const head = `<div class="yh-head">
      <span class="muted" id="hCount">${homeCountText()}</span>
      <span class="yh-acts">${v.kind === 'channel' || v.kind === 'playlist' ? '' : updMenuHtml()}${isTiles() ? '' : `<button class="chip ${S.settings.homeAll ? '' : 'on'}" data-ha="en">${L('只看英文', 'English only')}</button><button class="chip ${S.settings.homeAll ? 'on' : ''}" data-ha="all">${L('全部', 'All')}</button>`}
      <button class="btn sm" id="hRefresh" ${busy ? 'disabled' : ''}>${ic('rotate', 14)}${L('刷新', 'Refresh')}</button></span></div>`;
  const k = listUpd(), langOk = it => hasTx(it) && (S.settings.homeAll || isEnTitle(it.title));
  const empty = !items.length
    ? (v.kind === 'search' ? (updKey() ? L(`没有搜到${updName(updKey())}发布的视频。可以换个关键词，或者把「发布时间」放宽一点。`, `No videos from the ${updName(updKey()).toLowerCase()} found. Try other keywords, or widen the upload date.`) : L('没有搜到视频，换个关键词试试（英文关键词效果更好）。', 'No videos found. Try other keywords (English keywords work best).'))
      : v.kind === 'chip' ? L('这个分类暂时没有视频，过一会儿再刷新试试。', 'No videos in this category right now. Try refreshing in a while.')
      : isTiles() ? L('这个频道还没有公开的合集。', 'This channel has no public playlists yet.')
      : v.kind === 'channel' ? L('这个频道的「视频」里暂时没有读到视频（可能只发了 Shorts 或直播）。可以点上面的「在 YouTube 打开」看看。', 'No videos found on this channel\'s Videos tab (it may only post Shorts or live streams). Try "Open on YouTube" above.')
      : v.kind === 'playlist' ? L('这个合集里没有读到视频。可以点上面的「在 YouTube 打开」看看。', 'No videos found in this playlist. Try "Open on YouTube" above.')
      : L('你的 YouTube 首页现在没有推荐视频。如果 YouTube 关掉了「观看记录」，首页会是空的；多看几个视频以后再刷新试试。', 'Your YouTube home page has no recommendations right now. If watch history is turned off on YouTube, the home page stays empty; watch a few videos and refresh again.'))
    : k && !items.some(it => langOk(it) && inUpd(it, k))
      ? L(`这一批里没有${updName(k)}发布的视频。往下滑会接着加载更多，也可以换个时间范围。`, `Nothing from the ${updName(k).toLowerCase()} in this batch. Scroll down to load more, or pick another time range.`)
    : v.kind === 'playlist' && !items.some(langOk)
      ? L('这个合集里读到的视频暂时都没法精听（没有英文字幕，或者不是英文标题，可以点「全部」看看）。往下滑会接着加载。', 'None of the videos loaded from this playlist can be used for listening yet (no English subtitles, or not English titles; try All). Scroll down to load more.')
    : items.some(langOk)
      ? L('这一批视频你都看过了。往下滑加载更多，或者点「刷新」换一批。', "You've watched all of these. Scroll down to load more, or click Refresh for a new batch.")
      : L('暂时没有英文标题的视频，可以点「全部」看看，或者往下滑加载更多。', 'No videos with English titles yet. Click All to see everything, or scroll down to load more.');
  return chips + wait + head + `<div class="yb-grid">${list.map((it, i) => listCard(it, i)).join('') || `<div class="empty">${empty}</div>`}</div>
    <div class="yh-more" id="hMore"></div>`;
}
// 封面先用高清图；这个视频没有高清图（YouTube 会给一张 120 宽的灰图）就换成普通清晰度，并记住，下次直接用普通的
const noHdThumb = new Set();
window.thumbFix = (img, err) => {
  if (!img.dataset.fb && (err || img.naturalWidth < 200)) {
    img.dataset.fb = '1';
    const m = img.src.match(/\/vi\/([\w-]{11})\//);
    if (m) noHdThumb.add(m[1]);
    img.src = img.src.replace(/(maxres|sd)default/, 'hqdefault');
  } else if (err) img.style.visibility = 'hidden';
};
// 列表里的一张卡片：一个视频（合集里的视频左上角写着第几个），或者（频道的「合集」页）一个合集
const listCard = (it, i) => (it.p && !it.v ? plCard(it) : ytCard(homeVid(it), i, true, homeUI.view.kind === 'playlist' ? it.ix : 0));
// 一个合集：封面用它的第一个视频，叠着两层表示是一组视频，右下角写几个视频；点开看里面的视频
function plCard(it) {
  const fv = it.fv || '', hd = fv && !noHdThumb.has(fv);
  const img = fv ? `<img src="https://i.ytimg.com/vi/${esc(fv)}/${hd ? 'sddefault' : 'hqdefault'}.jpg" alt="" loading="lazy" decoding="async" ${hd ? 'onload="thumbFix(this)"' : 'data-fb="1"'} onerror="thumbFix(this, 1)">` : '';
  const n = plCountText(it.n);
  return `<button class="yv yp" data-yp="${esc(it.p)}" data-ypt="${esc(it.title)}" data-fv="${esc(fv)}">
    <span class="yv-th">${img}
      ${n ? `<span class="yp-n">${ic('plist', 14, 1.8)}${esc(n)}</span>` : ''}
      <span class="yv-play">${ic('plist', 26, 1.6)}<b>${L('查看合集', 'Open playlist')}</b></span>
    </span>
    <span class="yv-info"><span class="yv-tx">
      <span class="yv-t">${esc(it.title)}</span>
      <span class="yv-ch">${it.course ? L('课程', 'Course') : L('合集', 'Playlist')}${n ? ` · ${esc(n)}` : ''}</span>
    </span></span></button>`;
}
function ytCard(v, i, fromHome, ix) {
  const li = S.listen.v[v.id], yid = ytIdOf(v), c = catOf(v.cat), cs = cardStatus(v);
  const dur = durOf(v), date = dateOf(v), ch = chanOf(v);
  const far = li ? Math.min(li.sents.length, farOf(li) + 1) : 0, pct = li && li.sents.length ? Math.round(far / li.sents.length * 100) : 0;
  const av = ((ch.match(/[A-Za-z]/) || [ch.charAt(0) || '·'])[0]).toUpperCase();
  // 知道频道地址的（YouTube 主页、分类、搜索里的视频）：头像和频道名可以点，打开这个频道。已经在这个频道里就不用了
  const cu = v.cu && ch && !(onMineTab() && homeUI.view.kind === 'channel' && homeUI.view.cu === v.cu) ? v.cu : '';
  const chA = cu ? ` data-ch="${esc(cu)}" data-chn="${esc(ch)}" title="${esc(L(`看看「${ch}」的其他视频`, `More from ${ch}`))}"` : '';
  const img = yid
    ? (noHdThumb.has(yid)
      ? `<img src="https://i.ytimg.com/vi/${yid}/hqdefault.jpg" alt="" data-fb="1" loading="lazy" decoding="async" onerror="thumbFix(this, 1)">`
      : `<img src="https://i.ytimg.com/vi/${yid}/sddefault.jpg" alt="" loading="lazy" decoding="async" onload="thumbFix(this)" onerror="thumbFix(this, 1)">`)
    : isLocal(v) ? localImg(v.id) : `<img src="${esc(photo(i))}" alt="" onerror="this.style.visibility='hidden'">`;
  return `<button class="yv" data-yv="${esc(v.id)}" title="${esc(EN() ? v.whyEn || '' : v.why || '')}">
    <span class="yv-th">${img}
      ${i === 0 && !v.custom && !fromHome ? `<span class="yv-rec">${L('推荐先听', 'Start here')}</span>` : ''}
      ${ix ? `<span class="yv-ix">${ix}</span>` : ''}
      ${dur ? `<span class="yv-dur">${dur}</span>` : ''}
      ${far > 0 ? `<span class="yv-pg"><i style="width:${pct}%"></i></span>` : ''}
      ${isLocal(v) && (localItem(v.id) || {}).group === '' && browseTab() === 'local' && current === 'browse' ? `<span class="yv-fav lv-x" data-lvx="${esc(v.id)}" role="button" tabindex="-1" title="${L('从软件里移除（不删原视频）', 'Remove from the app (the file itself stays)')}">${ic('x', 16)}</span>` : ''}
      <span class="yv-play">${ic('headphones', 26, 1.6)}<b>${L('开始精听', 'Start listening')}</b></span>
      <span class="yv-fav ${S.savedVideos[v.id] ? 'on' : ''}" data-vfav role="button" tabindex="-1" title="${S.savedVideos[v.id] ? L('取消收藏', 'Remove from Saved') : L('收藏视频', 'Save video')}">${ic('bookmark', 17)}</span>
    </span>
    <span class="yv-info">
      <span class="yv-av"${chA}>${esc(av)}</span>
      <span class="yv-tx">
        <span class="yv-t">${esc(v.title)}</span>
        <span class="yv-ch">${cu ? `<span class="yv-cl"${chA}>${esc(ch)}</span>` : esc(ch)}${date ? ` · ${esc(dateText(date))}` : ''}</span>
        ${c || knownAccents(v) ? `<span class="yv-a">${c ? `<span class="tag">${esc(L(c.name, c.en || c.name))}</span> ` : ''}${knownAccents(v)}</span>` : ''}
        <span class="lv-s yv-s">${esc(cs.text)}</span>
      </span>
    </span></button>`;
}
function mediaRow(v, i, removable, showCat = true) {
  const watched = S.watched[v.id];
  const c = showCat ? catOf(v.cat) : null;
  return `<div class="media">
    <img src="${photo(i)}" alt="">
    <div class="mtx"><div class="mt">${esc(v.title)}</div>
      <div class="ms">${c ? `<span class="tag">${esc(c.name)}</span> ` : ''}${accentTags(v)}${esc(v.meta || '')}${watched ? ` · ${shortDay(watched)} 已看` : ''}</div>
      ${v.why ? `<div class="ms">${esc(v.why)}</div>` : ''}
      ${v.voices ? `<div class="ms vo" title="谁在说话">${ic('mic', 13, 1.8)}<span>${esc(v.voices)}</span></div>` : ''}</div>
    <div class="acts">
      <a class="icon-btn" href="${esc(watchUrl(v))}" target="_blank" rel="noopener" title="打开视频">${ic('play', 21)}</a>
      <button class="icon-btn" data-listen="${esc(v.id)}" title="精听：一句一句听">${ic('headphones', 19)}</button>
      <button class="icon-btn ${watched ? 'done' : ''}" data-watch="${v.id}" title="${watched ? '取消已看' : '标记为已看'}">${ic('check', 18, 1.8)}</button>
      ${removable ? `<button class="icon-btn" data-delv="${v.id}" title="删除">${ic('trash', 18)}</button>` : `<button class="icon-btn" data-go="notes" title="记生词">${ic('bookmark', 19)}</button>`}
    </div></div>`;
}
const cat = (icon, label, val, go, hl) => go
  ? `<button class="cat ${hl ? 'hl' : ''}" data-go="${go}">${ic(icon, 22)}<span class="cl">${label}</span><span class="cv">${val}</span></button>`
  : `<div class="cat ${hl ? 'hl' : ''}">${ic(icon, 22)}<span class="cl">${label}</span><span class="cv">${val}</span></div>`;

/* ---------- 页面 ---------- */
const Views = {
  /* 今日 */
  today: {
    html() {
      const k = dayKey(), w = weekOf(k), checks = S.checks[k] || [];
      const done = checks.filter(Boolean).length;
      const plan = DAYS.find(d => d.date === k);
      const dn = dayNo(k);
      const theme = (plan && plan.theme) || (w && w.theme) || 'Keep\nSpeaking';
      const vids = allVideos();
      // 视频每天自动换成最新的：计划里写的视频还在库里就用它，否则用今天的新视频里推荐的第一个（还没看过的）
      const planned = plan && plan.video && vids.find(v => v.id === plan.video);
      const tv = planned || vids.find(v => !S.watched[v.id]) || vids[0] || null;
      const tvIdx = tv ? vids.indexOf(tv) + 1 : 0;
      const group = plan ? plan.group : null;
      const known = WORDS.filter(x => S.cardStatus[x.id] === 'known').length;
      const phrase = RESCUE[(dn - 1) % RESCUE.length];
      const tvLead = tv ? `${(tv.meta || '').split(' · ').slice(0, 2).join(' · ')}${tv.accent && tv.accent[0] ? `（${ACC[tv.accent[0]] || ''}）` : ''}` : '';
      const lead = plan
        ? (planned ? `今天 · ${plan.input}` : `今天 · 新视频：${tvLead}${group ? `；词汇 ${group} 组` : ''}`)
        : (w ? `本周 · ${w.output}` : '寒假计划已经完成，继续保持练习');
      return `
      <div class="home">
        <section class="home-main">
          <header class="hero" style="background-image:url('${photo(dn - 1)}')">
            <div class="hero-in">
              <div class="eyebrow">${w ? `Week ${w.n}` : 'Beyond the plan'} &nbsp;·&nbsp; ${fmtDay(k)}</div>
              <h1>${esc(theme).replace(/\n/g, '<br>')}</h1>
              <div class="rule"></div>
              <div class="lead">${esc(lead)}</div>
              <div class="meta"><span>${ic('zap', 15)}连续 ${streak()} 天</span><span>${ic('checkCircle', 15)}今日 ${done} / 6</span><span>${ic('clock', 15)}约 1–1.5 小时</span></div>
            </div>
            <div class="glass">
              ${tv ? `<a href="${esc(watchUrl(tv))}" target="_blank" rel="noopener">${ic('play', 20)}<span>开始今天的视频</span></a>`
                : `<button data-go="videos">${ic('play', 20)}<span>挑一个视频</span></button>`}
              <button data-go="cards" ${group ? `data-group="${group}"` : ''}>${ic('layers', 20)}<span>${group ? `背今天的词 · ${group} 组` : '复习核心词'}</span></button>
            </div>
            <div class="num">${pad(dn)}</div>
          </header>
          <div class="home-body">
            <section class="sec">
              <div class="sec-h"><h2>今天的 6 步</h2><span class="muted">${done === 6 ? '全部完成，太棒了' : `已完成 ${done} / 6`}</span></div>
              <div class="bar"><i style="width:${done / 6 * 100}%"></i></div>
              <div class="steps">${STEPS.map((s, i) => `
                <div class="tile ${checks[i] ? 'done' : ''}" data-step="${i}" title="${esc(s.d)}">
                  <span class="ic">${ic(s.icon, 20)}</span>
                  <span class="tx"><span class="tt">${s.t}</span>${s.go
                    ? `<span class="ts go" data-go="${s.go}" title="${s.btn}">${s.btn} ›</span>`
                    : `<span class="ts">${s.btn}</span>`}</span>
                  <span class="ok">${ic('check', 13, 2.4)}</span>
                </div>`).join('')}
              </div>
            </section>
            <section class="sec">
              <div class="sec-h"><h2>今天的视频</h2><button class="link" data-go="videos">全部视频</button></div>
              ${tv ? mediaRow(tv, tvIdx, false) : '<div class="empty">视频库里还没有视频</div>'}
            </section>
          </div>
        </section>
        <aside class="home-right">
          <h3>学习概览</h3>
          <div class="cats">
            ${cat('zap', '连续练习', `${streak()} 天`, null)}
            ${cat('checkCircle', '今日步骤', `${done} / 6`, null)}
            ${cat('book', '生词本', `${S.notes.length} 条`, 'notes')}
            ${cat('layers', '核心词', `${known} / ${WORDS.length}`, 'cards')}
            ${cat('mic', '录音', '<span id="recCount">–</span>', 'recorder')}
            ${cat('clipboard', '复盘卡', `${Object.keys(S.reviews).length} 张`, 'review', true)}
          </div>
          <h3 class="mt">今天的主题</h3>
          <div class="people">${liveCats().map((c, i) => {
            const p = catProgress(c.key);
            return `<button class="person" data-go="videos" data-cat="${c.key}" title="${esc(c.hook)}">
              <img src="${photo(i + 1)}" alt=""><span class="pt"><span class="pn">${esc(c.name)}${catDone(c.key) ? ' · 已集齐' : ''}</span><span class="pm">${esc(c.en)} · 已看 ${p.w} / ${p.n}</span></span></button>`;
          }).join('')}
          </div>
          <h3 class="mt">今日救命句</h3>
          <div class="quote"><div class="q-en">${esc(phrase[0])}</div><div class="q-cn">${esc(phrase[1])}</div>${spk(phrase[0])}</div>
        </aside>
      </div>`;
    },
    async mount() {
      const k = dayKey();
      $$('[data-step]').forEach(el => el.onclick = e => {
        if (e.target.closest('.go')) return;
        const arr = (S.checks[k] || [false, false, false, false, false, false]).slice();
        const i = +el.dataset.step;
        arr[i] = !arr[i];
        S.checks[k] = arr;
        save();
        render();
        if (arr.every(Boolean)) toast('今天的 6 步全部完成，给自己点个赞！');
      });
      try {
        const n = (await DB.all('recs')).length;
        const el = $('#recCount');
        if (el) el.textContent = `${n} 条`;
      } catch (e) { /* 忽略 */ }
    }
  },

  /* 视频 */
  videos: {
    html() {
      const all = allVideos();
      const c = videoUI.cat !== 'all' ? catOf(videoUI.cat) : null;
      const cats = liveCats();
      const full = cats.filter(k => catDone(k.key)).length;
      let listHtml;
      if (c) {
        const p = catProgress(c.key);
        const list = all.filter(v => v.cat === c.key);
        listHtml = `
          <div class="cat-banner" style="background-image:url('${photo(CATEGORIES.indexOf(c) + 1)}')">
            <div class="cb-in"><div class="eyebrow">${esc(c.en)}</div><h3>${esc(c.name)}</h3><p>${esc(c.hook)}</p></div>
            <button class="btn sm glassy" data-vc="all">查看全部视频</button>
          </div>
          <div class="cat-prog"><div class="bar"><i style="width:${p.n ? p.w / p.n * 100 : 0}%"></i></div>
            <span>${p.n && p.w === p.n ? '这个主题已经集齐啦' : `已看 ${p.w} / ${p.n}`}</span></div>
          ${list.length ? list.map(v => mediaRow(v, all.indexOf(v) + 1, true, false)).join('') : '<div class="empty">这个主题还没有视频</div>'}`;
      } else {
        const groups = CATEGORIES.map(k => ({ k, list: all.filter(v => v.cat === k.key) })).filter(g => g.list.length);
        const others = all.filter(v => !catOf(v.cat));
        listHtml = `<div class="sec-h"><h2>全部视频</h2><span class="muted">${all.length} 个</span></div>
          ${groups.map(g => `<div class="group-h">${ic(g.k.icon, 17)}<span>${esc(g.k.name)}</span><span class="ge">${esc(g.k.en)}</span></div>
            ${g.list.map(v => mediaRow(v, all.indexOf(v) + 1, true, false)).join('')}`).join('')}
          ${others.length ? `<div class="group-h">${ic('plus', 17)}<span>我添加的</span></div>${others.map(v => mediaRow(v, all.indexOf(v) + 1, true, false)).join('')}` : ''}
          ${all.length ? '' : '<div class="empty">还没有视频，在下面添加一个吧</div>'}`;
      }
      return banner(1, 'Videos', '视频', '每天早上自动换成 5 个最新发布的视频。按「今日」的推荐看就好；想换换口味，也可以挑别的。', '02') + `
      <div class="page">
        <section class="panel">
          <div class="sec-h"><h2>今天的主题</h2><span class="muted">${esc(WEEKLY.label)} · 已集齐 ${full} / ${cats.length} 个主题</span></div>
          <div class="cats big">${cats.map(k => {
            const p = catProgress(k.key);
            return `<button class="cat ${videoUI.cat === k.key ? 'on' : ''}" data-vc="${k.key}" title="${esc(k.hook)}">
              ${catDone(k.key) ? `<span class="badge">${ic('check', 11, 2.6)}</span>` : ''}
              ${ic(k.icon, 24)}<span class="cl">${esc(k.name)}</span><span class="ce">${esc(k.en)}</span><span class="cv">已看 ${p.w} / ${p.n}</span></button>`;
          }).join('')}</div>
          <p class="hint" style="margin:14px 0 0">看完一个视频，点视频右边的 ✓ 标记已看。一个主题里的视频都看完，就算「集齐」这个主题。</p>
          <p class="hint" style="margin:6px 0 0">每个视频都标了口音。跟读模仿时，英式、美式选一种坚持下去；新加坡、马来西亚、印度口音主要练听懂，在新加坡最常听到。</p>
        </section>
        <section class="panel">${listHtml}</section>
        <section class="panel"><h2>添加新视频</h2>
          <div class="grid g2">
            <div><label class="f">视频标题</label><input type="text" id="vTitle" placeholder="例如：CNA – Johor data centres and water"></div>
            <div><label class="f">视频链接</label><input type="url" id="vUrl" placeholder="https://www.youtube.com/watch?v=..."></div>
          </div>
          <div class="grid g3">
            <div><label class="f">主题</label><select id="vCat">${CATEGORIES.map(k => `<option value="${k.key}" ${videoUI.cat === k.key ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}<option value="">其他</option></select></div>
            <div><label class="f">口音</label><select id="vAcc">${Object.keys(ACC).filter(k => k !== 'unk').map(k => `<option value="${k}">${esc(ACC[k])}</option>`).join('')}<option value="unk" selected>还不确定</option></select></div>
            <div><label class="f">备注（可选）</label><input type="text" id="vNote" placeholder="例如：CNA · 4 分钟 · 讲用水问题"></div>
          </div>
          <div class="actions"><button class="btn dark" id="vAdd">${ic('plus', 16)}添加</button></div>
        </section>
      </div>`;
    },
    mount() {
      $$('[data-delv]').forEach(b => b.onclick = () => {
        const id = b.dataset.delv;
        const v = allVideos().find(x => x.id === id);
        if (!v || !confirm(`确定删除「${v.title}」吗？`)) return;
        if (v.custom) S.videos = S.videos.filter(x => x.id !== id); else S.hiddenVideos.push(id);
        save(); render();
      });
      $('#vAdd').onclick = () => {
        const title = $('#vTitle').value.trim(), url = $('#vUrl').value.trim(), note = $('#vNote').value.trim();
        if (!title || !/^https?:\/\//i.test(url)) { toast('请填写标题，以及以 http 开头的链接'); return; }
        S.videos.push({ id: uid(), title, url, meta: note || '自己添加', why: '', custom: true, cat: $('#vCat').value || null, accent: [$('#vAcc').value || 'unk'] });
        save(); render(); toast('已添加');
      };
      $$('[data-vc]').forEach(b => b.onclick = () => { videoUI.cat = b.dataset.vc; render(); });
    }
  },

  /* 视频列表：像 YouTube 首页那样一格一格的封面，点进去就是精听 */
  browse: {
    html() {
      // 顶上不放风景横幅：一打开就是搜索栏（像 YouTube 首页）
      const head = '';
      const all = todayVids().filter(v => !S.noTx[ytIdOf(v)]), cats = liveCats(), tab = browseTab();   // 没法精听的视频不显示
      // 上面两栏：今天的 5 个视频 / 我的 YouTube 主页
      // 四栏：「我的 YouTube 主页」「推荐视频」（每天换的那 5 个）「学习时间」（自动记录的学习时间）「历史记录」（看过的视频）
      const tabs = `<div class="yb-tabs" role="tablist">
          <button role="tab" class="${tab === 'mine' ? 'on' : ''}" data-bt="mine">${L('我的 YouTube 主页', 'My YouTube')}</button>
          ${localUI.on ? `<button role="tab" class="${tab === 'local' ? 'on' : ''}" data-bt="local">${L('我的视频', 'My videos')}</button>` : ''}
          ${bbcOn() ? `<button role="tab" class="${tab === 'bbc' ? 'on' : ''}" data-bt="bbc">${L('BBC 6 分钟英语', 'BBC 6 Minute English')}</button>` : ''}
          <button role="tab" class="${tab === 'today' ? 'on' : ''}" data-bt="today">${WEEKLY.fixed ? L('精选视频', 'Picks') : L('推荐视频', 'Daily picks')}</button>
          <button role="tab" class="${tab === 'study' ? 'on' : ''}" data-bt="study">${L('学习时间', 'Study time')}</button>
          <button role="tab" class="${tab === 'history' ? 'on' : ''}" data-bt="history">${L('历史记录', 'History')}</button>
          <button role="tab" class="${tab === 'saved' ? 'on' : ''}" data-bt="saved">${L('收藏', 'Saved')}${(() => { const n = Object.keys(S.saved).length + Object.keys(S.savedVideos).length; return n ? `<span class="yb-n">${n}</span>` : ''; })()}</button>
          <button role="tab" class="${tab === 'words' ? 'on' : ''}" data-bt="words">${L('背单词', 'Words')}${(() => { const n = vocabCounts().due; return n ? `<span class="yb-n" title="${L('现在该复习的词', 'Words due for review now')}">${n}</span>` : ''; })()}</button>
          <button role="tab" class="yb-set ${tab === 'settings' ? 'on' : ''}" data-bt="settings">${ic('sliders', 16)}${L('设置', 'Settings')}</button></div>`;
      if (tab === 'settings') return head + `<div class="page wide yb">${searchBarHtml()}${tabs}${settingsHtml()}</div>`;
      if (tab === 'words') return head + `<div class="page wide yb">${searchBarHtml()}${tabs}${wordsHtml()}</div>`;
      if (tab === 'saved') return head + `<div class="page wide yb">${searchBarHtml()}${tabs}${savedHtml()}</div>`;
      if (tab === 'local') return head + `<div class="page wide yb">${searchBarHtml()}${tabs}${localHtml()}</div>`;
      if (tab === 'bbc') return head + `<div class="page wide yb">${searchBarHtml()}${tabs}${bbcHtml()}</div>`;
      if (tab === 'mine') return head + `<div class="page wide yb">${searchBarHtml()}${tabs}${mineHtml()}</div>`;
      if (tab === 'study') return head + `<div class="page wide yb">${searchBarHtml()}${tabs}${studyHtml()}</div>`;
      if (tab === 'history') return head + `<div class="page wide yb">${searchBarHtml()}${tabs}${historyHtml()}</div>`;
      if (browseUI.cat !== 'all' && !cats.some(c => c.key === browseUI.cat)) browseUI.cat = 'all';
      const vids = browseUI.cat === 'all' ? all : all.filter(v => v.cat === browseUI.cat);
      const chips = [['all', L('全部', 'All')], ...cats.map(c => [c.key, L(c.name, c.en || c.name)])]
        .map(([k, n]) => `<button class="chip ${browseUI.cat === k ? 'on' : ''}" data-bc="${esc(k)}">${esc(n)}</button>`).join('');
      return head + `<div class="page wide yb">${searchBarHtml()}${tabs}
        <div class="yb-head"><span class="muted">${WEEKLY.fixed ? L(`精选 ${all.length} 个视频`, `${all.length} picked videos`) : EN() ? `${all.length} new videos every day${WEEKLY.labelEn ? ` · ${esc(WEEKLY.labelEn)}` : ''}` : `每天换的 ${all.length} 个视频 · ${esc(WEEKLY.label)}`}</span><div class="yb-chips">${chips}</div></div>
        <div class="yb-grid">${vids.map(v => ytCard(v, all.indexOf(v))).join('') || `<div class="empty">${L('这个主题今天没有视频', 'No videos in this topic today')}</div>`}</div>
      </div>`;
    },
    mount() {
      $$('[data-bt]').forEach(b => b.onclick = () => {
        if (b.dataset.bt !== 'words' && vocabUI.sess && vocabUI.sess.stage === 'done') vocabUI.sess = null;   // 背完一组的小结看过了
        S.settings.browseTab = b.dataset.bt; save(); render();
        if (b.dataset.bt === 'mine' && !homeUI.loaded) homeLoad().then(() => { if (onMineTab()) render(); });
      });
      $$('[data-bc]').forEach(b => b.onclick = () => { browseUI.cat = b.dataset.bc; render(); });
      $$('[data-ha]').forEach(b => b.onclick = () => { S.settings.homeAll = b.dataset.ha === 'all'; save(); render(); });
      bindUpdMenu();
      // 搜索：回车或点放大镜；× 清除（回到我的首页）
      const sf = $('#ySearch'), sq = $('#ySq'), sx = $('#ySx');
      if (sf) {
        sf.onsubmit = e => {
          e.preventDefault();
          const q = sq.value.trim().replace(/\s+/g, ' ');
          if (!q) { sq.focus(); return; }
          setView({ kind: 'search', q });
        };
        sq.oninput = () => { sx.hidden = !sq.value; };
        sx.onclick = () => { sq.value = ''; sx.hidden = true; if (homeUI.view.kind === 'search') setView({ kind: 'home' }); else sq.focus(); };
      }
      // 分类栏：全部 = 我的首页；其他 = 这个分类的视频
      $$('[data-hc]').forEach(b => b.onclick = () => {
        const name = b.dataset.hc;
        if (name === '全部' || name === 'All') { if (homeUI.view.kind !== 'home') setView({ kind: 'home' }); }
        else if (!(homeUI.view.kind === 'chip' && homeUI.view.chip === name)) setView({ kind: 'chip', chip: name });
      });
      // 选中的分类在分类栏里看得到（只横向滚分类栏，不动页面）
      const cb = $('.yc-bar .yc.on'), bar = $('.yc-bar');
      if (cb && bar && (cb.offsetLeft + cb.offsetWidth > bar.scrollLeft + bar.clientWidth || cb.offsetLeft < bar.scrollLeft)) bar.scrollLeft = Math.max(0, cb.offsetLeft - 40);
      bindYv($('#main'));
      const cb2 = $('#chBack');
      if (cb2) cb2.onclick = goBack;
      $$('[data-ct]').forEach(b => b.onclick = () => setChanTab(b.dataset.ct));   // 频道页上的「视频 / 合集」
      const hc = $('#hConnect');
      if (hc) hc.onclick = () => { homeUI.waitLogin = true; openYouTube('https://www.youtube.com/'); toast(L('YouTube 窗口打开后，在右上角点「登录」；登录好把窗口关掉就行', 'When the YouTube window opens, click "Sign in" at the top right, then close the window once you are signed in')); };
      const hr = $('#hRefresh');
      if (hr) hr.onclick = () => homeRefresh(true);
      mountStudy();
      mountHistory();
      mountSettings();
      mountSaved();
      mountWords();
      mountLocal();
      mountBbc();
      paintFetch();
      paintMore();
      paintStudy();
      setTimeout(checkMore, 400);
      if (browseTab() === 'mine' && !homeUI.refreshing) setTimeout(prefetchTop, 800);
    }
  },

  /* 精听 */
  listen: {
    html() {
      // 只做精听时不放风景横幅：一进来就是「全部视频」那一条和播放器
      const head = LISTEN_ONLY ? '' : banner(4, 'Intensive Listening', '精听', '一句一句听原声：先只听不看；听不懂就再放一遍、放慢一点，实在不行再看字幕。', '03').replace('class="banner"', 'class="banner slim wide"');
      const v = listenVideo();
      if (!v) return head + `<div class="page wide"><section class="panel"><div class="empty">${L('视频库里还没有视频', 'No videos yet')}</div></section></div>`;
      const it = S.listen.v[v.id];
      const cur = it && it.sents[it.pos];
      // 顶上一条：返回视频列表 + 现在这个视频的标题、频道、时长、口音
      const dur = durOf(v), date = dateOf(v);
      const picker = LISTEN_ONLY ? `<div class="lp-bar">
          <button class="lp-back" id="lBack" title="${L('返回视频列表（Esc）', 'Back to videos (Esc)')}">${ic('left', 18, 1.8)}${L('全部视频', 'All videos')}</button>
          <div class="lp-bt"><b title="${esc(v.title)}">${esc(v.title)}</b>
            <span>${esc([chanOf(v), dur && L(`时长 ${dur}`, dur), date && (v.home ? dateText(date) : L(`${date}发布`, `Published ${dateText(date)}`))].filter(Boolean).join(' · '))}<span class="lp-ba">${knownAccents(v)}</span></span></div>
          <button class="lp-fav ${S.savedVideos[v.id] ? 'on' : ''}" id="lFav">${ic('bookmark', 15)}${S.savedVideos[v.id] ? L('已收藏', 'Saved') : L('收藏视频', 'Save video')}</button>
          ${isLocal(v) ? '' : `<a class="link" id="lOpen" href="${esc(watchUrl(v, cur ? cur.s : null))}" target="_blank" rel="noopener">${L('在 YouTube 打开 ›', 'Open on YouTube ›')}</a>`}
        </div>` : `<div class="lp-bar"><div class="lp-bt"><b>${esc(v.title)}</b></div><a class="link" id="lOpen" href="${esc(watchUrl(v, cur ? cur.s : null))}" target="_blank" rel="noopener">${L('在 YouTube 打开 ›', 'Open on YouTube ›')}</a></div>`;
      if (isLocal(v) && (!it || localNotReady(v.id))) return head + `<div class="page wide">${picker}${localPrepHtml()}</div>`;   // 我的视频，还没准备好
      // 字幕还在准备（YouTube 视频、没说过没有字幕）：先把播放器放出来，可以先看；字幕到了直接接上（不重新加载播放器）
      const wait = !it && canAutoFetch(v) && !S.noTx[ytIdOf(v)];
      listenUI.waitingFor = wait ? v.id : null;
      if (!it && !wait) return head + `<div class="page wide">${picker}
        <section class="panel">
          ${canAutoFetch(v)
            ? `<div class="sec-h"><h2>${L('自动取文稿', 'Getting the transcript')}</h2><span class="lf-pct" id="lfPct"></span></div>
              <div class="lf-bar"><i id="lfBar"></i></div>
              <div class="lf-steps" id="lfSteps"><span data-st="1">${L('打开视频', 'Open video')}</span><span data-st="2">${L('读取文稿', 'Read transcript')}</span><span data-st="3">${L('整理句子', 'Split sentences')}</span></div>
              <p class="lf-text" id="lfText"></p>
              <div class="actions" id="lfAct" style="margin-top:14px" hidden><button class="btn dark" id="lFetch"></button></div>`
            : `<div class="sec-h"><h2>${L('需要手动粘贴文稿', 'Paste the transcript')}</h2></div><p class="hint">${L('这个视频不是 YouTube 视频，请用下面的手动粘贴。', 'This is not a YouTube video. Please paste the transcript below.')}</p>`}
        </section>
        ${S.noTx[ytIdOf(v)] ? `<section class="panel lp-plain">
          <div class="sec-h"><h2>${L('直接看视频', 'Just watch')}</h2><span class="muted">${L('没有英文字幕的视频没法一句一句精听，可以直接看；想练精听，回到列表换一个有字幕的视频', "Without English subtitles this video can't be practised sentence by sentence, but you can watch it here. To practise, go back and pick a video with subtitles")}</span></div>
          <div class="lp-plain-frame"><iframe src="https://www.youtube.com/embed/${ytIdOf(v)}?rel=0&iv_load_policy=3&playsinline=1&hl=en" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>
        </section>` : ''}
        <section class="panel">${manualHtml()}</section></div>`;
      return head + `<div class="page wide">${picker}
        <section class="panel">
          <div class="lp-top" style="${lpSizeStyle()}">
            <div class="lp-frame"><div id="ytHost"></div>${isLocal(v) ? `<div class="lp-cover" id="lCover" hidden></div><div class="lp-poster" id="lPoster">${localImg(v.id)}</div>` : ''}${ytIdOf(v) ? `<img class="lp-poster" id="lPoster" src="https://i.ytimg.com/vi/${ytIdOf(v)}/maxresdefault.jpg" alt="" onload="thumbFix(this)" onerror="thumbFix(this, 1)">` : ''}<div class="lp-shield" id="lShield" title="${L('点画面：暂停 / 继续', 'Click the video: pause / continue')}"></div><div class="lp-msg" id="lMsg" hidden></div></div>
            <div class="lp-split" id="lSplit" role="separator" aria-orientation="vertical" title="${L('左右拖动：调节视频大小（双击恢复默认）', 'Drag left or right to resize the video (double-click to reset)')}"><i></i></div>
            <div class="lp-card" id="lCard">${wait ? waitCardHtml() : ''}</div>
          </div>
          <p class="hint" style="margin:18px 0 0">${isLocal(v) ? L('每读完一句会自动停下，点「继续」再往下听（直接点视频画面也一样）。快捷键：空格 继续 · ↑ 再播放一遍 · ↓ 显示 / 隐藏字幕 · ← → 上一句 / 下一句。', 'The video stops after each sentence; click Continue to go on (clicking the video works too). Shortcuts: Space continue · ↑ replay · ↓ show / hide subtitles · ← → previous / next sentence.') + (it && it.band ? L('画面里原来印着的字幕已经自动遮住，想对照着看就点「显示画面字幕」。', ' The subtitles printed in the picture are covered; click "Show picture subtitles" if you want to see them.') : '') : L('每读完一句会自动停下，点「继续」再往下读（直接点视频画面也一样）。快捷键：空格 继续 · ↑ 再播放一遍 · ↓ 显示 / 隐藏字幕 · ← → 上一句 / 下一句。如果视频开头先放广告，等广告放完再点「继续」。', 'The video stops after each sentence; click Continue to go on (clicking the video works too). Shortcuts: Space continue · ↑ replay · ↓ show / hide subtitles · ← → previous / next sentence. If the video starts with an ad, wait until it ends, then click Continue.')}</p>
          <div class="lp-claude" data-need-tx ${wait ? 'hidden' : ''}>
            <div><b>${L('精听完了？', 'Finished listening?')}</b><span>${L('点按钮会打开 Claude 的 Chat，视频和文稿都已经填好，按回车就能聊这个视频：聊内容、回答 Claude 的提问、学里面值得学的表达，也可以用语音聊。', "The button opens a Claude chat with the video and transcript already filled in. Press Enter to talk about the video: its content, Claude's questions, and the expressions worth learning. Voice chat works too.")}</span>
              <span class="lp-chat">${claudeChatId()
                ? `${ic('star', 13)}${L('发到你置顶的学习对话', 'Goes to your pinned study chat')} · <button class="link" id="lChatSet">${L('更换', 'Change')}</button> · <button class="link" id="lChatClear">${L('改回每次新建', 'Use a new chat each time')}</button>`
                : `<button class="link" id="lChatSet">${L('设为固定的学习对话 ›', 'Set a fixed study chat ›')}</button>${L('（先在 Chat 里把那个对话加星标置顶，再把它的链接粘贴进来）', ' (star that chat in Claude first, then paste its link here)')}`}</span></div>
            <button class="btn dark" id="lClaude">${ic('message', 16)}${L('发给 Claude，开始对话', 'Send to Claude and chat')}</button>
          </div>
        </section>
        <section class="panel">
          <div class="sec-h"><h2>${L('全部句子', 'All sentences')}</h2><span class="muted">${L('还没听到的句子先模糊显示，点一下就跳到那一句', "Sentences you haven't reached yet are blurred; click one to jump to it")}</span></div>
          <div class="lp-list" id="lList">${wait ? `<p class="hint lp-list-wait">${L('字幕准备好以后，所有句子会出现在这里。', 'All sentences appear here once the subtitles are ready.')}</p>` : ''}</div>
          <div class="actions" data-need-tx ${wait ? 'hidden' : ''}>${isLocal(v) ? '' : `<button class="btn sm" id="lRedo">${ic('edit', 15)}${L('重新粘贴转录稿', 'Paste the transcript again')}</button>`}<button class="btn sm plain" id="lReset">${L('清空这个视频的精听进度', 'Reset progress for this video')}</button></div>
        </section>
        ${wait ? `<section class="panel" id="lManual">${manualHtml()}</section>` : ''}
      </div>`;
    },
    mount() {
      const back = $('#lBack');
      if (back) back.onclick = () => go('browse');
      const lf = $('#lFav');
      if (lf) lf.onclick = () => {
        const on = toggleSavedVideo(listenVideo());
        lf.classList.toggle('on', on);
        lf.innerHTML = ic('bookmark', 15) + (on ? L('已收藏', 'Saved') : L('收藏视频', 'Save video'));
      };
      recordHistory(listenVideo());   // 记进历史记录
      if ($('#lvPrep')) { localOpen(listenVideo()); return; }   // 我的视频，还没准备好：显示准备进度
      const itOpen = S.listen.v[listenVideo().id];
      if (itOpen && itOpen.pre) { delete itOpen.pre; delete itOpen.preAt; save(); }   // 打开过了：不再算「预先准备、没打开过」
      const sel = $('#lVid');
      if (sel) sel.onchange = () => { S.listen.cur = sel.value; listenUI.show = false; save(); render(); };
      const mk = $('#lMake');
      if (mk) mk.onclick = () => {
        const v = listenVideo();
        const raw = $('#lText').value;
        if (!raw.trim()) { toast(L('先把转录稿粘贴到框里哦', 'Paste the transcript into the box first')); return; }
        const r = parseTranscript(raw);
        if (r.sents.length < 2) { toast(L('没认出句子，检查一下复制的内容是不是完整', 'No sentences found. Check that you copied the whole transcript')); return; }
        S.listen.v[v.id] = { sents: r.sents, timed: r.timed, auto: r.auto, prec: r.prec, pos: 0, known: {}, hard: {}, added: dayKey(), ver: SPLIT_VER };
        S.listen.cur = v.id;
        listenUI.show = false;
        save(); render();
        toast(r.timed ? L(`分好了 ${r.sents.length} 句。点「再播放一遍」开始听第一句`, `Split into ${r.sents.length} sentences. Click Replay to hear the first one`) : L(`分好了 ${r.sents.length} 句（文稿没有时间，会用电脑朗读）`, `Split into ${r.sents.length} sentences (no timestamps, so the computer reads them aloud)`));
      };
      const ta = $('#lText');
      if (ta) ta.addEventListener('paste', () => setTimeout(() => { if (ta.value.trim().length > 40) mk.click(); }, 60));
      const fb = $('#lFetch');
      if (fb) fb.onclick = () => requestFetch(listenVideo(), 'retry');
      const v0 = listenVideo();
      const y0 = v0 && ytIdOf(v0);
      if (y0 && !S.listen.v[v0.id] && S.noTx[y0] && !listenUI.fx[y0]) {
        // 已经知道这个视频没有英文字幕：不再白等 20 秒去取，直接说明（想再试可以点「重新获取」）
        listenUI.fx[y0] = { state: 'failed', reason: S.noTx[y0], at: Date.now() };
      } else if (needsFetch(v0)) {
        // 选中的视频还没有文稿：排到最前面先取（已经在取的不会重来；没取到的不自动重试，可以点「重新获取」）
        const f0 = listenUI.fx[ytIdOf(v0)];
        const old0 = S.listen.v[v0.id];
        if (old0 && !f0) toast((old0.ver || 1) >= 3
          ? L('正在后台更新这个视频每句话的时间，停顿会更准，几秒就好', 'Updating the sentence timings in the background so each pause lands in the right place; a few seconds')
          : L('正在后台重新取一次文稿，看看有没有更准确的人工字幕，几秒就好', 'Fetching the transcript again in the background to look for more accurate human subtitles; a few seconds'));
        if (!S.listen.v[v0.id]) checkInbox();
        requestFetch(v0, 'front');
      }
      paintFetch();
      if (!$('#lCard')) return;
      // 字幕里划选几个词（2–8 个）：查这个短语
      $('#lCard').onmouseup = e => {
        if (!e.target.closest('.lp-sent:not(.hide)')) return;
        const sel = window.getSelection(), txt = sel ? sel.toString().replace(/\s+/g, ' ').trim() : '';
        const n = txt ? txt.split(' ').length : 0;
        if (n >= 2 && n <= 8 && sel.rangeCount) { e.stopPropagation(); showWord(txt.replace(/[^A-Za-z' -]/g, '').replace(/\s+/g, ' ').trim(), sel.getRangeAt(0).getBoundingClientRect()); }
      };
      $('#lCard').onclick = e => {
        // 点字幕里的单词：查这个词
        const wd = e.target.closest('.lp-sent:not(.hide) .w');
        if (wd) {
          const sel = window.getSelection();
          if (sel && sel.toString().trim().split(/\s+/).length >= 2) return;   // 正在划选短语，不当成点单词
          $$('.lp-sent .w.on').forEach(x => x.classList.remove('on'));
          wd.classList.add('on');
          showWord(wd.textContent, wd.getBoundingClientRect());
          return;
        }
        const r = e.target.closest('[data-lr]');
        if (r) { listenUI.rate = +r.dataset.lr; S.settings.listenRate = listenUI.rate; save(); ytRate(); updListen(); return; }
        const b = e.target.closest('[data-la]');
        if (b) { b.blur(); listenAct(b.dataset.la); }
      };
      $('#lList').onclick = e => { const b = e.target.closest('[data-li]'); if (b) { b.blur(); listenGo(+b.dataset.li, true); } };
      // 视频进度条：按住拖动 / 点一下；每 0.25 秒跟着视频走一次（离开精听页就停）
      $('#lCard').onpointerdown = e => { if (e.target.closest('#lTrack')) seekStart(e); };
      clearInterval(listenUI.seekTimer);
      listenUI.seekTimer = setInterval(() => {
        if (current !== 'listen' || !$('#lCard')) { clearInterval(listenUI.seekTimer); listenUI.seekTimer = null; return; }
        paintSeek();
      }, 250);
      // 视频画面上盖了一层透明的板：鼠标移上去 YouTube 不会弹出自己的按钮。点画面：在放就暂停；
      // 一句读完停下的就「继续」到下一句；句子中间暂停的就从停下的地方接着放
      mountSplit();
      const shield = $('#lShield');
      if (shield) shield.onclick = () => {
        const it2 = S.listen.v[listenVideo().id];
        if (!it2) { togglePlay(); return; }   // 字幕还在准备：点画面就是普通的播放 / 暂停
        if (ytPlaying()) { ytPause(); return; }
        // 句子中间暂停的：从停下的地方接着放（读完这一句自动停）；一句读完停下的：「继续」到下一句
        let st = -1;
        try { st = yt.player && yt.ready ? yt.player.getPlayerState() : -1; } catch (e) { st = -1; }
        if (st === 2 && listenUI.heard !== it2.pos) { yt.player.playVideo(); return; }
        listenAct('cont');
      };
      $('#lClaude').onclick = async () => {
        const v = listenVideo(), it = S.listen.v[v.id];
        const fixed = !!claudeChatId();
        await copyText(claudePacket(v, it, true));
        toast(fixed ? L('正在打开你的学习对话：按回车发送（输入框没自动填上的话，先按 Ctrl + V）', 'Opening your study chat: press Enter to send (if the box is empty, press Ctrl + V first)') : L('正在打开 Claude 的 Chat：内容已经填好，按回车发送', 'Opening a Claude chat: everything is filled in, press Enter to send'));
        openClaudeChat(v, it);
      };
      const cs = $('#lChatSet');
      if (cs) cs.onclick = () => {
        const s = prompt(L('把 Claude 学习对话的链接粘贴到这里（像 https://claude.ai/chat/xxxx 这样）：', 'Paste the link of your Claude study chat here (like https://claude.ai/chat/xxxx):'), S.settings.claudeChat || '');
        if (s == null) return;
        if (!/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(s)) { toast(L('这好像不是 Claude 对话的链接，再检查一下', "That doesn't look like a Claude chat link. Please check it")); return; }
        S.settings.claudeChat = s.trim(); save(); render(); toast(L('好了：以后都发到这个学习对话', 'Done: from now on everything goes to this study chat'));
      };
      const cc = $('#lChatClear');
      if (cc) cc.onclick = () => { S.settings.claudeChat = ''; save(); render(); toast(L('已改回：每次新建一个对话', 'Switched back: a new chat each time')); };
      if ($('#lRedo')) $('#lRedo').onclick = () => {
        if (!confirm(L('重新粘贴转录稿，会清空这个视频的精听进度。确定吗？', 'Pasting the transcript again clears your progress for this video. Continue?'))) return;
        delete S.listen.v[listenVideo().id]; save(); render();
      };
      $('#lReset').onclick = () => {
        const it = S.listen.v[listenVideo().id];
        if (!it || !confirm(L('把这个视频的「难句」标记和精听进度都清空吗？', 'Clear the "hard" marks and listening progress for this video?'))) return;
        it.known = {}; it.hard = {}; it.pos = 0; it.far = -1; listenUI.show = false; save(); updListen();
      };
      updListen();
      setupPlayer(listenVideo());
    }
  },

  /* 生词本 */
  notes: {
    html() {
      const n = noteUI.editing ? S.notes.find(x => x.id === noteUI.editing) : null;
      const vids = allVideos();
      return banner(2, 'Notebook', '生词本', '看视频时不会的内容，记整句、写时间点。Claude 教完后，再补上中文意思和你自己的造句。', '04') + `
      <div class="page">
        <section class="panel"><h2>${n ? '编辑这一条' : '记一条'}</h2>
          <label class="f">英文（单词或整句）</label>
          <textarea id="nEn" rows="2" placeholder="例如：The grid is already stretched.">${esc(n ? n.en : '')}</textarea>
          <div class="grid g2">
            <div><label class="f">时间点</label><input type="text" id="nTime" placeholder="例如 1:05" value="${esc(n ? n.time : '')}"></div>
            <div><label class="f">来自哪个视频</label><select id="nVid"><option value="">（不选）</option>
              ${vids.map(v => `<option ${n && n.video === v.title ? 'selected' : ''}>${esc(v.title)}</option>`).join('')}
              <option ${n && n.video === '其他' ? 'selected' : ''}>其他</option></select></div>
          </div>
          <div class="grid g2">
            <div><label class="f">中文意思 / 用法（可以等 Claude 教完再填）</label><input type="text" id="nCn" value="${esc(n ? n.cn : '')}"></div>
            <div><label class="f">我的造句</label><input type="text" id="nMine" value="${esc(n ? n.mine : '')}"></div>
          </div>
          <div class="actions"><button class="btn dark" id="nSave">${ic('check', 16, 1.8)}${n ? '保存修改' : '保存'}</button>${n ? '<button class="btn" id="nCancel">取消编辑</button>' : ''}</div>
        </section>
        <section class="panel">
          <div class="sec-h" style="align-items:center">
            <div class="chips">${[['all', '全部'], ['learning', '学习中'], ['done', '已掌握']].map(([k, l]) => `<button class="chip ${noteUI.filter === k ? 'on' : ''}" data-nf="${k}">${l}</button>`).join('')}</div>
            <div class="search">${ic('search', 16)}<input type="text" id="nQ" placeholder="搜索" value="${esc(noteUI.q)}"></div>
          </div>
          <div id="noteList"></div>
        </section>
      </div>`;
    },
    mount() {
      const list = () => {
        const q = noteUI.q.toLowerCase();
        const items = S.notes.filter(x =>
          (noteUI.filter === 'all' || (noteUI.filter === 'done') === !!x.done) &&
          (!q || `${x.en} ${x.cn} ${x.mine}`.toLowerCase().includes(q))
        ).slice().reverse();
        $('#noteList').innerHTML = items.length ? items.map(x => `<div class="item">
          <div class="itx">
            <div class="say"><span class="en">${esc(x.en)}</span>${spk(x.en)}</div>
            <div class="cn">${x.cn ? esc(x.cn) : '<span class="muted">（还没填中文意思）</span>'}</div>
            ${x.mine ? `<div class="say sm-muted">我的造句：${esc(x.mine)} ${spk(x.mine, 16)}</div>` : ''}
            <div class="sm-muted">${x.time ? `<span class="tag">${esc(x.time)}</span> ` : ''}${x.video ? esc(x.video) + ' · ' : ''}${fmtDay(x.date)}${x.done ? ' <span class="tag dark">已掌握</span>' : ''}</div>
          </div>
          <div class="acts">
            <button class="icon-btn ${x.done ? 'done' : ''}" data-nd="${x.id}" title="${x.done ? '改回学习中' : '标记为已掌握'}">${ic('check', 18, 1.8)}</button>
            <button class="icon-btn" data-ne="${x.id}" title="编辑">${ic('edit', 17)}</button>
            <button class="icon-btn" data-nx="${x.id}" title="删除">${ic('trash', 18)}</button>
          </div></div>`).join('')
          : `<div class="empty">${S.notes.length ? '没有符合条件的条目' : '还没有记录。看完视频后，把不会的句子记在这里吧'}</div>`;
        $$('[data-nd]').forEach(b => b.onclick = () => { const x = S.notes.find(y => y.id === b.dataset.nd); if (x) { x.done = !x.done; save(); list(); } });
        $$('[data-ne]').forEach(b => b.onclick = () => { noteUI.editing = b.dataset.ne; render(); $('#main').scrollTop = 0; });
        $$('[data-nx]').forEach(b => b.onclick = () => { if (!confirm('确定删除这一条吗？')) return; S.notes = S.notes.filter(y => y.id !== b.dataset.nx); save(); list(); });
      };
      list();
      $$('[data-nf]').forEach(b => b.onclick = () => { noteUI.filter = b.dataset.nf; $$('[data-nf]').forEach(c => c.classList.toggle('on', c === b)); list(); });
      $('#nQ').oninput = e => { noteUI.q = e.target.value; list(); };
      $('#nSave').onclick = () => {
        const en = $('#nEn').value.trim();
        if (!en) { toast('先写下英文内容哦'); return; }
        const data = { en, time: $('#nTime').value.trim(), video: $('#nVid').value, cn: $('#nCn').value.trim(), mine: $('#nMine').value.trim() };
        const cur = noteUI.editing && S.notes.find(x => x.id === noteUI.editing);
        if (cur) { Object.assign(cur, data); toast('已保存修改'); }
        else { S.notes.push(Object.assign({ id: uid(), date: dayKey(), done: false }, data)); toast('已记下'); }
        noteUI.editing = null;
        save(); render();
      };
      const c = $('#nCancel');
      if (c) c.onclick = () => { noteUI.editing = null; render(); };
    }
  },

  /* 词汇闪卡 */
  cards: {
    html() {
      if (!cardUI.deck) buildDeck();
      const deck = cardUI.deck;
      const w = deck.length ? WORDS[deck[cardUI.pos] - 1] : null;
      const groupWords = WORDS.filter(x => cardUI.group === 'all' || cardUI.group === 'weak' || x.g === cardUI.group);
      const knownN = groupWords.filter(x => S.cardStatus[x.id] === 'known').length;
      const g = w ? VOCAB.find(v => v.key === w.g) : null;
      const st = w ? S.cardStatus[w.id] : null;
      return banner(3, 'Flashcards', '词汇闪卡', '先看英文，试着说出中文意思，再点卡片翻面。', '05') + `
      <div class="page">
        <div class="chips">
          <button class="chip ${cardUI.group === 'all' ? 'on' : ''}" data-cg="all">全部 ${WORDS.length}</button>
          ${VOCAB.map(v => `<button class="chip ${cardUI.group === v.key ? 'on' : ''}" data-cg="${v.key}">${v.key} · ${esc(v.name)}</button>`).join('')}
          <button class="chip ${cardUI.group === 'weak' ? 'on' : ''}" data-cg="weak">只看还不熟的</button>
        </div>
        ${w ? `
          <div class="card-meta"><span>${pad(cardUI.pos + 1)} / ${pad(deck.length)}</span><span>${esc(g.key + ' · ' + g.name)}</span><span style="flex:1"></span>
            <span>${cardUI.group === 'weak' ? `还剩 ${deck.length} 个不熟的词` : `已掌握 ${knownN} / ${groupWords.length}`}</span>
            ${st ? `<span class="tag ${st === 'known' ? 'dark' : ''}">${st === 'known' ? '认识' : '还不熟'}</span>` : ''}</div>
          <div class="flash ${cardUI.flipped ? 'flipped' : ''}" id="flash"><div class="inner">
            <div class="face front"><div class="big">${esc(w.en)}</div><div style="margin-top:14px">${spk(w.en, 20)}</div><div class="hint">点击卡片翻面</div></div>
            <div class="face back" style="background-image:linear-gradient(rgba(18,19,22,.7),rgba(18,19,22,.7)),url('${photo(w.id)}')">
              <div class="cnb">${esc(w.cn)}</div><div class="ex">${esc(w.ex)}</div><div style="margin-top:12px">${spk(w.ex, 20)}</div></div>
          </div></div>
          <div class="card-ctrl">
            <button class="icon-btn lg" id="cPrev" title="上一张（←）">${ic('left', 22)}</button>
            <button class="btn" id="cNo">还不熟 <kbd>1</kbd></button>
            <button class="btn dark" id="cYes">认识了 <kbd>2</kbd></button>
            <button class="icon-btn lg" id="cNext" title="下一张（→）">${ic('right', 22)}</button>
            <button class="icon-btn lg ${cardUI.shuffle ? 'on' : ''}" id="cShuf" title="${cardUI.shuffle ? '已打乱顺序' : '打乱顺序'}">${ic('shuffle', 19)}</button>
          </div>
          <p class="hint" style="text-align:center;margin-top:16px">空格 翻面 · 1 还不熟 · 2 认识了 · ← → 切换</p>`
        : `<div class="panel empty" style="margin-top:24px">这一组的词你都认识了！换一组，或者点「全部」再复习一遍。</div>`}
      </div>`;
    },
    mount() {
      $$('[data-cg]').forEach(b => b.onclick = () => { setCardGroup(b.dataset.cg); render(); });
      const f = $('#flash');
      if (!f) return;
      f.onclick = e => { if (!e.target.closest('[data-say]')) cardFlip(); };
      $('#cPrev').onclick = () => cardMove(-1);
      $('#cNext').onclick = () => cardMove(1);
      $('#cNo').onclick = () => cardMark('learning');
      $('#cYes').onclick = () => cardMark('known');
      $('#cShuf').onclick = () => { cardUI.shuffle = !cardUI.shuffle; cardUI.pos = 0; cardUI.flipped = false; buildDeck(); render(); };
    }
  },

  /* 录音 */
  recorder: {
    html() {
      const on = !!rec;
      const label = on ? rec.label : recorderUI.label;
      const tg = targetSec(label);
      return banner(4, 'Recorder', '录音', '每次复述、说口语稿都录下来。听回放时记下 3 个想改进的地方，再录一遍。', '06') + `
      <div class="page">
        <section class="panel">
          <div class="rec-stage">
            <div class="chips" style="justify-content:center">${PRESETS.map(p => `<button class="chip ${label === p ? 'on' : ''}" data-rl="${esc(p)}" ${on ? 'disabled' : ''}>${esc(p)}</button>`).join('')}</div>
            <button class="rec-btn ${on ? 'on' : ''}" id="recBtn" title="${on ? '停止录音' : '开始录音'}"><i></i></button>
            <div class="timer" id="recTime">0:00</div>
            <div class="hint">${on ? '正在录音……说完点中间的按钮停止' : '点中间的按钮开始录音。第一次会询问能不能使用麦克风，请点「允许」'}</div>
            ${tg ? `<div class="rec-bar"><div class="bar" style="margin:0"><i id="recBar"></i></div><div class="hint" style="text-align:center;margin-top:8px">建议时长 ${fmtDur(tg)}</div></div>` : ''}
          </div>
        </section>
        <section class="panel"><h2>我的录音</h2><div id="recList"><div class="empty">加载中…</div></div></section>
      </div>`;
    },
    async mount() {
      $$('[data-rl]').forEach(b => b.onclick = () => { recorderUI.label = b.dataset.rl; render(); });
      $('#recBtn').onclick = () => (rec ? stopRec() : startRec());
      updTimer();
      recUrls.forEach(u => URL.revokeObjectURL(u));
      recUrls = [];
      let items;
      try { items = await DB.all('recs'); }
      catch (e) { if ($('#recList')) $('#recList').innerHTML = '<div class="empty">读取录音失败</div>'; return; }
      const box = $('#recList');
      if (current !== 'recorder' || !box) return;
      items.sort((a, b) => b.ts - a.ts);
      if (!items.length) { box.innerHTML = '<div class="empty">还没有录音，点上面的按钮开始吧</div>'; return; }
      let html = '', last = '';
      items.forEach(it => {
        if (it.date !== last) { html += `<div class="sm-muted" style="margin:18px 0 0;font-weight:600;letter-spacing:.04em">${fmtDay(it.date)}</div>`; last = it.date; }
        const url = URL.createObjectURL(it.blob);
        recUrls.push(url);
        const t = new Date(it.ts);
        html += `<div class="item"><div class="itx"><div style="display:flex;align-items:center;gap:12px"><b>${esc(it.label)}</b><span class="muted">${pad(t.getHours())}:${pad(t.getMinutes())} · ${fmtDur(it.dur)}</span></div>
          <audio controls preload="metadata" src="${url}"></audio></div>
          <div class="acts"><button class="icon-btn" data-rx="${it.id}" title="删除">${ic('trash', 18)}</button></div></div>`;
      });
      box.innerHTML = html;
      $$('[data-rx]').forEach(b => b.onclick = async () => {
        if (!confirm('确定删除这条录音吗？删除后不能恢复。')) return;
        await DB.del('recs', b.dataset.rx);
        render();
      });
    }
  },

  /* 复盘卡 */
  review: {
    html() {
      const k = reviewUI.date || dayKey();
      const r = S.reviews[k] || {};
      const v = f => esc(r[f] || '');
      const meets = Object.keys(S.reviews).sort().filter(d => S.reviews[d].meet);
      const past = Object.keys(S.reviews).sort().reverse();
      return banner(0, 'Review', '复盘卡', '每天练完写一张。Claude 给你的复盘内容，可以直接粘贴进来。', '07') + `
      <div class="page">
        <section class="panel">
          <div class="sec-h" style="align-items:center"><h2>${fmtDay(k)}</h2><input type="date" id="rDate" value="${k}" style="width:180px"></div>
          <label class="f">3 个我说得好的表达</label>
          <div class="grid g3"><input type="text" id="r_good1" value="${v('good1')}"><input type="text" id="r_good2" value="${v('good2')}"><input type="text" id="r_good3" value="${v('good3')}"></div>
          <label class="f">2 句改好的句子（我原来说的 → 更好的说法）</label>
          <div class="grid g2" style="gap:10px 16px">
            <input type="text" id="r_orig1" placeholder="我原来说的" value="${v('orig1')}"><input type="text" id="r_better1" placeholder="更好的说法" value="${v('better1')}">
            <input type="text" id="r_orig2" placeholder="我原来说的" value="${v('orig2')}"><input type="text" id="r_better2" placeholder="更好的说法" value="${v('better2')}">
          </div>
          <label class="f">1 句见面时可以用的句子</label><input type="text" id="r_meet" value="${v('meet')}">
          <label class="f">今天的感受（可选）</label><textarea id="r_feel" rows="2">${v('feel')}</textarea>
          <div class="actions"><button class="btn dark" id="rSave">${ic('check', 16, 1.8)}保存复盘卡</button></div>
        </section>
        <section class="panel">
          <div class="sec-h"><h2>见面句子库</h2><span class="muted">${meets.length} 句</span></div>
          ${meets.length ? meets.map(d => `<div class="item"><div class="itx say"><span>${esc(S.reviews[d].meet)}</span>${spk(S.reviews[d].meet)}</div><span class="sm-muted" style="margin:0">${shortDay(d)}</span></div>`).join('')
            : '<div class="empty">每天复盘卡里的「见面句子」会汇总在这里，见面前读几遍</div>'}
        </section>
        <section class="panel"><h2>往期复盘卡</h2>
          ${past.length ? past.map(d => {
            const x = S.reviews[d];
            return `<details class="item"><summary>${ic('right', 16)}<span>${fmtDay(d)}</span></summary><div style="margin:12px 0 0 24px;display:grid;gap:6px">
              ${[x.good1, x.good2, x.good3].filter(Boolean).map(g => `<div class="say">${ic('star', 15)}<span>${esc(g)}</span></div>`).join('')}
              ${[[x.orig1, x.better1], [x.orig2, x.better2]].filter(p => p[0] || p[1]).map(p => `<div class="say">${ic('tool', 15)}<span class="muted"><s>${esc(p[0])}</s></span><span>→ <b>${esc(p[1])}</b></span>${p[1] ? spk(p[1], 16) : ''}</div>`).join('')}
              ${x.meet ? `<div class="say">${ic('users', 15)}<span>${esc(x.meet)}</span></div>` : ''}
              ${x.feel ? `<div class="say muted">${ic('feather', 15)}<span>${esc(x.feel)}</span></div>` : ''}
            </div></details>`;
          }).join('') : '<div class="empty">还没有复盘卡</div>'}
        </section>
      </div>`;
    },
    mount() {
      $$('details summary .i').forEach(s => s.classList.add('chev'));
      $('#rDate').onchange = e => { if (e.target.value) { reviewUI.date = e.target.value; render(); } };
      $('#rSave').onclick = () => {
        const k = reviewUI.date || dayKey();
        const r = {};
        ['good1', 'good2', 'good3', 'orig1', 'better1', 'orig2', 'better2', 'meet', 'feel'].forEach(f => {
          const val = $('#r_' + f).value.trim();
          if (val) r[f] = val;
        });
        if (Object.keys(r).length) S.reviews[k] = r; else delete S.reviews[k];
        save(); render(); toast('复盘卡已保存');
      };
    }
  },

  /* 口语稿与救命句 */
  scripts: {
    html() {
      const text = S.script == null ? SCRIPT_TEMPLATE : S.script;
      return banner(1, 'Script & Rescue', '口语稿 · 救命句', '救命句每天读 5 遍，直到脱口而出。口语稿可以直接在这里修改，会自动保存。', '08') + `
      <div class="page">
        <section class="panel"><h2>救命句</h2>
          ${RESCUE.map(r => `<div class="item"><span class="ic" style="color:var(--muted);margin-top:2px">${ic('buoy', 18)}</span><div class="itx"><div class="en" style="font-size:15px">${esc(r[0])}</div><div class="sm-muted" style="margin-top:2px">${esc(r[1])} · ${esc(r[2])}</div></div>${spk(r[0])}</div>`).join('')}
        </section>
        <section class="panel">
          <div class="sec-h"><h2>1 分钟口语稿</h2><span class="muted" id="wc"></span></div>
          <p class="hint" style="margin:-6px 0 14px">[ ] 里是要换成你项目信息的地方，/ 表示可以停顿换气。</p>
          <textarea id="script" rows="15" style="font-size:15px;line-height:1.8">${esc(text)}</textarea>
          <div class="actions">
            <button class="btn dark" id="sRead">${ic('volume', 16)}朗读全文</button>
            <button class="btn" id="sStop">${ic('stop', 15)}停止</button>
            <label class="hint" style="display:inline-flex;align-items:center;gap:8px;margin-left:6px">语速 <input type="range" id="sRate" min="0.6" max="1.2" step="0.05" value="${S.settings.rate}" style="width:120px"><span id="sRateV">${S.settings.rate}</span></label>
            <span style="flex:1"></span>
            <button class="btn" id="sTimer">${ic('timer', 16)}<span>${countdown ? '计时中（点击停止）' : '开始 1 分钟计时'}</span></button>
            <button class="btn plain" id="sReset">${ic('rotate', 15)}恢复模板</button>
          </div>
        </section>
      </div>`;
    },
    mount() {
      const ta = $('#script');
      const wc = () => {
        const n = (ta.value.replace(/\[[^\]]*\]/g, ' ').match(/[A-Za-z][A-Za-z'’-]*/g) || []).length;
        $('#wc').textContent = `约 ${n} 个英文词 · 正常语速约 ${Math.round(n / 130 * 60)} 秒`;
      };
      wc();
      ta.oninput = () => { S.script = ta.value; save(); wc(); };
      $('#sRead').onclick = () => speak(ta.value.replace(/\s*\/\s*/g, ', ').replace(/\[[^\]]*\]/g, ', '), +$('#sRate').value);
      $('#sStop').onclick = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };
      $('#sRate').oninput = e => { S.settings.rate = +e.target.value; $('#sRateV').textContent = e.target.value; save(); };
      $('#sReset').onclick = () => { if (!confirm('恢复成原始模板吗？你改过的内容会被替换。')) return; S.script = null; save(); render(); };
      $('#sTimer').onclick = toggleCountdown;
    }
  },

  /* 五周计划 */
  plan: {
    html() {
      const k = dayKey(), w = weekOf(k);
      const weekDays = w ? DAYS.filter(d => d.date >= w.start && d.date <= w.end) : [];
      const days = weekDays.length ? weekDays : DAYS;
      return banner(2, 'Five-Week Plan', '五周计划', '目标：能用英语自信地介绍自己和自己感兴趣的话题。', '09') + `
      <div class="page">
        <section class="panel"><h2>五周总览</h2><table><tr><th>周</th><th>时间</th><th>输入</th><th>主动输出</th></tr>
          ${WEEKS.map(x => `<tr class="${w && w.n === x.n ? 'now' : ''}"><td style="white-space:nowrap"><b>第 ${x.n} 周</b></td><td style="white-space:nowrap">${shortDay(x.start)} – ${shortDay(x.end)}</td><td>${esc(x.input)}</td><td>${esc(x.output)}</td></tr>`).join('')}
        </table></section>
        <section class="panel"><h2>本周每天做什么</h2><table><tr><th>日期</th><th>输入</th><th>主动输出</th></tr>
          ${days.map(d => `<tr class="${d.date === k ? 'now' : ''}"><td style="white-space:nowrap">${fmtDay(d.date)}</td><td>${esc(d.input)}</td><td>${esc(d.output)}</td></tr>`).join('')}
        </table></section>
        <section class="panel"><h2>每天的 6 步流程</h2>
          ${STEPS.map((s, i) => `<div class="item"><span style="color:var(--text-2);margin-top:2px">${ic(s.icon, 19)}</span><div class="itx"><b>${pad(i + 1)} &nbsp;${s.t}</b><div class="sm-muted" style="margin-top:2px">${s.d}</div></div></div>`).join('')}
          <p class="hint" style="margin:14px 0 0">另外每天抽 10–15 分钟背词汇（15–20 个），再对着地图说一遍口语稿。全程约 1–1.5 小时。</p>
        </section>
      </div>`;
    }
  },

  /* 设置 */
  settings: {
    html() {
      const sup = 'speechSynthesis' in window;
      const list = photoList();
      return banner(3, 'Settings', '设置', '所有学习记录都只保存在这台电脑上。', '10') + `
      <div class="page">
        <section class="panel">
          <div class="sec-h"><h2>风景照片</h2><span class="muted">${userPhotos.length ? `你自己的照片 · ${userPhotos.length} 张` : '默认照片 · Windows 自带风景壁纸'}</span></div>
          <div class="photos">${list.map((u, i) => `<div class="ph" style="background-image:url('${u}')">${userPhotos.length ? `<button class="icon-btn" data-px="${userPhotos[i].id}" title="删除这张">${ic('x', 14, 2)}</button>` : ''}</div>`).join('')}</div>
          <p class="hint" style="margin:14px 0 0">可以换成你喜欢的风景照（比如自己拍的，或从 Unsplash 下载的免费照片）。首页和每个页面顶部会轮流使用这些照片。</p>
          <div class="actions">
            <button class="btn dark" id="phAdd">${ic('image', 16)}添加我的照片</button>
            ${userPhotos.length ? `<button class="btn" id="phReset">${ic('rotate', 15)}恢复默认照片</button>` : ''}
            <input type="file" id="phFile" accept="image/*" multiple hidden>
          </div>
        </section>
        <section class="panel"><h2>朗读声音</h2>
          ${sup ? `<div class="grid g2"><div><label class="f">英文声音</label>
            <select id="voice"><option value="">自动选择（推荐）</option>
              ${voices.map(v => `<option value="${esc(v.name)}" ${S.settings.voice === v.name ? 'selected' : ''}>${esc(v.name)}（${esc(v.lang)}）${v.localService ? '' : ' · 需联网'}</option>`).join('')}</select></div>
            <div><label class="f">语速 <span id="rateV">${S.settings.rate}</span></label>
            <input type="range" id="rate" min="0.6" max="1.2" step="0.05" value="${S.settings.rate}" style="width:100%;margin-top:10px"></div></div>
            <div class="actions"><button class="btn" id="testVoice">${ic('volume', 16)}试听</button></div>
            <p class="hint" style="margin:14px 0 0">名字里带 Natural 的声音最自然，但需要联网；没网时会自动换成电脑自带的声音。</p>`
          : '<p class="muted">这台电脑暂时不支持朗读。</p>'}
        </section>
        <section class="panel"><h2>备份与恢复</h2>
          <p class="hint" style="margin:0">建议每周导出一次备份。备份文件会保存到「下载」文件夹（不包含录音和照片）。</p>
          <div class="actions"><button class="btn dark" id="exp">${ic('download', 16)}导出备份</button><button class="btn" id="imp">${ic('upload', 16)}从备份恢复</button><input type="file" id="impFile" accept=".json,application/json" hidden></div>
        </section>
        <section class="panel"><h2>其他</h2>
          <div class="actions" style="margin-top:0"><button class="btn" id="restoreV">${ic('rotate', 15)}恢复默认视频</button><button class="btn danger" id="wipe">清空学习记录</button><button class="btn danger" id="wipeRec">删除全部录音</button></div>
        </section>
        <p class="hint" style="text-align:center">英语教练 English Coach · v2</p>
      </div>`;
    },
    mount() {
      $('#phAdd').onclick = () => $('#phFile').click();
      $('#phFile').onchange = async e => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        toast('正在添加照片…');
        let n = 0;
        for (const f of files) {
          if (!/^image\//.test(f.type)) continue;
          try { await DB.put('photos', { id: uid(), ts: Date.now() + n, blob: await shrinkImage(f, 2200) }); n++; }
          catch (err) { /* 跳过读不了的图片 */ }
        }
        await loadUserPhotos();
        render();
        toast(n ? `已添加 ${n} 张照片` : '没有可以使用的照片');
      };
      const pr = $('#phReset');
      if (pr) pr.onclick = async () => {
        if (!confirm('删除你添加的照片，恢复默认风景照吗？')) return;
        await DB.clear('photos'); await loadUserPhotos(); render(); toast('已恢复默认照片');
      };
      $$('[data-px]').forEach(b => b.onclick = async () => { await DB.del('photos', b.dataset.px); await loadUserPhotos(); render(); });
      const vs = $('#voice');
      if (vs) vs.onchange = () => { S.settings.voice = vs.value; save(); };
      const rt = $('#rate');
      if (rt) rt.oninput = () => { S.settings.rate = +rt.value; $('#rateV').textContent = rt.value; save(); };
      const tv = $('#testVoice');
      if (tv) tv.onclick = () => speak('Hi, thank you so much for meeting me today.');
      $('#exp').onclick = () => {
        const blob = new Blob([JSON.stringify({ app: 'english-coach', version: 1, exported: new Date().toISOString(), data: S }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `英语教练备份-${dayKey()}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        toast('备份已导出到「下载」文件夹');
      };
      $('#imp').onclick = () => $('#impFile').click();
      $('#impFile').onchange = e => {
        const f = e.target.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          try {
            const o = JSON.parse(rd.result);
            if (o.app !== 'english-coach' || !o.data) throw new Error('这不是英语教练的备份文件');
            if (!confirm('用这个备份替换现在的学习记录吗？')) return;
            S = Object.assign(blank(), o.data);
            S.settings = Object.assign(blank().settings, S.settings);
            save(); renderNav(); render(); toast('已从备份恢复');
          } catch (err) { toast('恢复失败：' + err.message); }
        };
        rd.readAsText(f);
      };
      $('#restoreV').onclick = () => { S.hiddenVideos = []; save(); toast('默认视频已恢复'); };
      $('#wipe').onclick = () => {
        if (!confirm('确定清空所有学习记录吗？（打卡、生词本、闪卡、复盘卡、口语稿）')) return;
        if (!confirm('再确认一次：清空后不能恢复，建议先导出备份。确定清空吗？')) return;
        const st = S.settings;
        S = blank();
        S.settings = st;
        save(); renderNav(); render(); toast('已清空');
      };
      $('#wipeRec').onclick = async () => {
        if (!confirm('确定删除全部录音吗？删除后不能恢复。')) return;
        try { await DB.clear('recs'); toast('录音已全部删除'); } catch (e) { toast('删除失败：' + e.message); }
      };
    }
  }
};

/* ---------- 闪卡操作 ---------- */
function buildDeck() {
  let ws = WORDS.filter(w => cardUI.group === 'all' || cardUI.group === 'weak' || w.g === cardUI.group);
  if (cardUI.group === 'weak') ws = ws.filter(w => S.cardStatus[w.id] !== 'known');
  const ids = ws.map(w => w.id);
  if (cardUI.shuffle) {
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  }
  cardUI.deck = ids;
  if (cardUI.pos >= ids.length) cardUI.pos = 0;
}
function setCardGroup(g) { cardUI.group = g; cardUI.pos = 0; cardUI.flipped = false; buildDeck(); }
function cardFlip() {
  cardUI.flipped = !cardUI.flipped;
  const f = $('#flash');
  if (f) f.classList.toggle('flipped', cardUI.flipped);
}
function cardMove(d) {
  const n = cardUI.deck ? cardUI.deck.length : 0;
  if (!n) return;
  cardUI.pos = (cardUI.pos + d + n) % n;
  cardUI.flipped = false;
  render();
}
function cardMark(s) {
  if (!cardUI.deck || !cardUI.deck.length) return;
  const id = cardUI.deck[cardUI.pos];
  S.cardStatus[id] = s;
  save();
  if (cardUI.group === 'weak' && s === 'known') {
    cardUI.deck.splice(cardUI.pos, 1);
    if (cardUI.pos >= cardUI.deck.length) cardUI.pos = 0;
    cardUI.flipped = false;
    render();
  } else {
    cardMove(1);
  }
}

/* ---------- 录音操作 ---------- */
function updTimer() {
  if (!rec || current !== 'recorder') return;
  const s = Math.floor((Date.now() - rec.start) / 1000);
  const el = $('#recTime');
  if (el) el.textContent = fmtDur(s);
  const bar = $('#recBar'), tg = targetSec(rec.label);
  if (bar && tg) { bar.style.width = Math.min(100, s / tg * 100) + '%'; bar.style.background = s > tg ? 'var(--warm)' : ''; }
}
async function startRec() {
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast('这台电脑暂时不支持录音'); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { toast('没有拿到麦克风权限：请点「允许」，或检查麦克风是否连接好'); return; }
  const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const r = { mr, stream, chunks: [], start: Date.now(), label: recorderUI.label, timer: null };
  mr.ondataavailable = e => { if (e.data && e.data.size) r.chunks.push(e.data); };
  mr.onstop = async () => {
    clearInterval(r.timer);
    stream.getTracks().forEach(t => t.stop());
    const dur = Math.max(1, Math.round((Date.now() - r.start) / 1000));
    const blob = new Blob(r.chunks, { type: mr.mimeType || 'audio/webm' });
    rec = null;
    try {
      await DB.put('recs', { id: uid(), date: dayKey(new Date(r.start)), ts: r.start, label: r.label, dur, blob });
      toast(`录音已保存（${fmtDur(dur)}）`);
    } catch (e) { toast('录音保存失败：' + e.message); }
    if (current === 'recorder') render();
  };
  mr.start(1000);
  r.timer = setInterval(updTimer, 250);
  rec = r;
  render();
}
function stopRec() { if (rec && rec.mr.state !== 'inactive') rec.mr.stop(); }

/* ---------- 1 分钟计时 ---------- */
function toggleCountdown() {
  const label = left => { const b = $('#sTimer span'); if (b) b.textContent = left > 0 ? `还剩 ${left} 秒（点击停止）` : '开始 1 分钟计时'; };
  if (countdown) { clearInterval(countdown); countdown = null; label(0); return; }
  let left = 60;
  label(left);
  countdown = setInterval(() => {
    left--;
    if (left <= 0) { clearInterval(countdown); countdown = null; label(0); toast('1 分钟到啦！'); return; }
    label(left);
  }, 1000);
}

/* ---------- 我的视频：放在你自己电脑里的视频 ----------
   小服务 localvid.py（由 launch.ps1 在第一次用到时启动）负责：列出你添加的文件夹里的视频、把视频放给这里听、
   在后台把新视频准备好（听写、认画面里的字幕、转成能播放的格式）。全部在本机，不上传。
   视频编号是 lv- 加 12 位（按文件名和大小算的，视频挪了地方进度还在）。
   localUI.list = { items: [{ id, show, ep, file, group 文件夹, dur, state: new / queued / running / ready / failed, pct, step, n 句数, band 画面字幕的位置 }], folders, busy } */
const isLocal = v => !!v && /^lv-[0-9a-f]{12}$/.test(v.id || '');
const localUI = { on: S.settings.localOn === true, api: null, starting: null, list: null, down: false, timer: null, tok: 0, adding: false, sig: '' };
const localItem = id => (localUI.list && localUI.list.items.find(x => x.id === id)) || null;
const localNotReady = id => { const x = localItem(id); return !!x && x.state !== 'ready'; };
const coverOn = () => S.settings.localCover !== false;
const baseName = p => String(p || '').split(/[\\/]/).filter(Boolean).pop() || '';
// 列表里的一个视频 → 软件里的视频（听过的就用存着的那个）
function localVid(id) {
  const x = localItem(id);
  if (!x) return null;
  return { id, title: [x.show, x.ep].filter(Boolean).join(' '), url: '', ch: x.ep ? x.show : baseName(x.group) || L('我的视频', 'My videos'), dur: x.dur ? fmtT(x.dur) : '', when: '', meta: '', why: '', custom: true, home: true, cat: null, accent: ['unk'] };
}
function localUrl(path, q) {
  const a = localUI.api;
  return a ? `http://127.0.0.1:${a.port}/${path}?${new URLSearchParams(Object.assign({ k: a.token }, q))}` : '';
}
// 封面：小服务还没开的时候先空着，开了再补上（paintLocalImgs）
const localImg = id => { const x = localItem(id), u = localUI.api && (!x || x.thumb) ? localUrl('thumb', { id, t: x ? x.thumb : 0 }) : ''; return `<img data-lvi="${esc(id)}" ${u ? `src="${esc(u)}"` : 'style="visibility:hidden"'} alt="" decoding="async" onload="this.style.visibility=''" onerror="this.style.visibility='hidden'">`; };
function paintLocalImgs() {
  $$('img[data-lvi]').forEach(m => {
    const x = localItem(m.dataset.lvi);
    const u = localUI.api && (!x || x.thumb) ? localUrl('thumb', { id: m.dataset.lvi, t: x ? x.thumb : 0 }) : '';
    if (u && m.src !== u) m.src = u;
  });
}
// 打开软件时：看看这台电脑有没有准备视频用的工具；没有（比如 Mac 版）就不显示这一栏
async function localProbe() {
  if (location.protocol === 'file:') return;
  let ok = false;
  try { const r = await fetch('/__local', { headers: { 'X-EC': '1' }, cache: 'no-store' }); ok = r.ok && !!(await r.json()).ok; } catch (e) { ok = false; }
  if (ok !== localUI.on) { localUI.on = ok; S.settings.localOn = ok; save(); if (current === 'browse') render(); }
  // 听过自己的视频：历史记录、收藏里要显示封面，先把小服务开好
  if (ok && (S.videos || []).some(isLocal)) localList().then(paintLocalImgs);
}
async function localApi(fresh) {
  if (localUI.api && !fresh) return localUI.api;
  if (!localUI.starting) {
    localUI.starting = (async () => {
      try { const r = await fetch('/__local', { method: 'POST', headers: { 'X-EC': '1' } }); const d = r.ok ? await r.json() : null; localUI.api = d && d.ok ? d : null; }
      catch (e) { localUI.api = null; }
      localUI.starting = null;
      return localUI.api;
    })();
  }
  return localUI.starting;
}
async function localCall(path, q, post) {
  for (let i = 0; i < 2; i++) {
    const a = await localApi(i > 0);
    if (!a) return null;
    try {
      const r = await fetch(localUrl(path, q), { method: post ? 'POST' : 'GET', cache: 'no-store' });
      if (r.status === 403) continue;   // 小服务重新开过、口令换了：再要一次
      return r.ok ? await r.json() : null;
    } catch (e) { if (path === 'add') return null; }
  }
  return null;
}
async function localList() {
  const d = await localCall('list');
  localUI.down = !d;
  if (d) localUI.list = d;
  return d;
}
function localWhy(x) {
  if (x.why === 'novideo') return L('这个文件打不开，可能不是视频或者没下载完整。', 'This file could not be opened. It may not be a video, or the download is incomplete.');
  if (x.why === 'memory' || x.why === 'crash') return L('电脑的内存不够用了。关掉一些占内存的软件，再试一次。', 'The computer ran out of memory. Close some other programs and try again.');
  if (x.why === 'gone') return L('找不到原来的视频文件了，可能被挪走或删掉了。', 'The original file is missing. It may have been moved or deleted.');
  return L('这次没准备好。可以再试一次。', 'That did not work this time. Please try again.');
}
function localStatus(v) {
  const x = localItem(v.id);
  if (!x) return { text: localUI.list ? L('找不到原来的视频文件了', 'The original file is missing') : '', pct: null };
  if (x.state === 'ready') return { text: x.n ? L(`${x.n} 句 · 还没开始`, `${x.n} sentences · not started`) : L('没有听到英文', 'No English speech found'), pct: null };
  if (x.state === 'running') return { text: L(`正在准备 ${x.pct}%`, `Preparing ${x.pct}%`) + (x.eta ? L(` · 大约还要 ${etaText(x.eta)}`, ` · about ${etaText(x.eta)} left`) : ''), pct: x.pct };
  if (x.state === 'queued') return { text: L('排队准备中', 'Queued'), pct: 0 };
  if (x.state === 'failed') return { text: L('没准备好，点开看看', 'Not ready · open to check'), pct: null };
  return { text: L('还没准备 · 点开就开始准备', 'Not prepared yet · open to start'), pct: null };
}
const etaText = s => (s < 60 ? L('不到 1 分钟', 'under a minute') : L(`${Math.ceil(s / 60)} 分钟`, `${Math.ceil(s / 60)} min`));

/* 「我的视频」那一栏 */
function localHtml() {
  const d = localUI.list;
  if (!d) return localUI.down
    ? `<section class="panel"><div class="empty">${L('「我的视频」没有启动成功。关掉软件，再从桌面图标打开试试。', '"My videos" did not start. Close the app and open it again from its desktop icon.')}</div></section>`
    : `<div class="empty">${L('正在读取……', 'Loading…')}</div>`;
  const add = `<div class="lv-acts"><button class="btn sm" data-lva="folder">${ic('folder', 15)}${L('添加文件夹', 'Add a folder')}</button><button class="btn sm" data-lva="files">${ic('video', 15)}${L('添加视频', 'Add videos')}</button></div>`;
  if (!d.items.length && !d.folders.length) return `<section class="panel lv-none"><h2>${L('用自己电脑里的视频练精听', 'Practise with your own videos')}</h2>
      <p>${L('选一个放视频的文件夹，里面的视频会出现在这里。第一次打开一个视频要先准备一会儿（20 多分钟的视频大约 5 分钟）：听写英文、认出画面里的字幕、分成一句一句。全部在你的电脑上完成，不会上传，也不会改动原视频。', 'Choose a folder and its videos appear here. The first time you open a video it needs some time to prepare (about 5 minutes for a 20-minute video): transcribing the English, reading any subtitles in the picture and splitting it into sentences. Everything happens on your computer; nothing is uploaded and your files are not changed.')}</p>${add}</section>`;
  const gs = d.folders.map(f => ({ g: f, items: d.items.filter(x => x.group === f) }));
  const own = d.items.filter(x => x.group === '');
  if (own.length) gs.push({ g: '', items: own });
  const ready = d.items.filter(x => x.state === 'ready').length;
  return `<div class="yh-head"><span class="muted">${L(`${d.items.length} 个视频，${ready} 个已经准备好 · 往文件夹里放新视频，会自动出现在这里`, `${d.items.length} video${d.items.length === 1 ? '' : 's'}, ${ready} ready · new files in these folders show up here by themselves`)}</span>${add}</div>
    ${gs.map(({ g, items }) => {
    const todo = items.filter(x => x.state === 'new' || x.state === 'failed').length;
    return `<section class="lv-g"><div class="lv-gh"><h3 title="${esc(g)}">${g ? esc(baseName(g)) : L('单独添加的视频', 'Added one by one')}</h3>
        ${todo ? `<button class="btn sm" data-lvp="${esc(g)}">${L(`全部准备好（${todo} 个）`, `Prepare all (${todo})`)}</button>` : ''}
        ${g ? `<button class="btn sm plain" data-lvr="${esc(g)}">${L('移除这个文件夹', 'Remove this folder')}</button>` : ''}</div>
      <div class="yb-grid">${items.map((x, i) => ytCard(findVid(x.id), i, true)).join('') || `<div class="empty">${L('这个文件夹里没有找到视频', 'No videos found in this folder')}</div>`}</div></section>`;
  }).join('')}`;
}
const localSig = () => JSON.stringify(localUI.list && [localUI.list.folders, localUI.list.items.map(x => [x.id, x.state, x.dur, x.thumb, x.n, x.group])]);
function mountLocal() {
  if (browseTab() !== 'local') return;
  localUI.sig = localSig();
  const gone = () => current !== 'browse' || browseTab() !== 'local';
  const tick = async () => {
    const was = localUI.down;
    const d = await localList();
    if (gone()) return;
    if (localSig() !== localUI.sig || localUI.down !== was) {
      // 有视频准备好了 / 多了新视频：重画这一栏，停在原来的位置
      const m = $('#main'), y = m ? m.scrollTop : 0;
      render();
      if (m) m.scrollTop = y;
      return;
    }
    paintFetch();
    if (d) localUI.timer = setTimeout(tick, d.busy || d.peeking ? 1200 : 8000);
  };
  clearTimeout(localUI.timer);
  localUI.timer = setTimeout(tick, localUI.list ? 600 : 0);
  $$('[data-lva]').forEach(b => b.onclick = async () => {
    if (localUI.adding) return;
    localUI.adding = true;
    toast(L('选择窗口正在打开……', 'Opening the picker…'));
    const r = await localCall('add', { kind: b.dataset.lva }, true);
    localUI.adding = false;
    if (r && r.n && !r.new) toast(L('这个已经添加过了', 'That is already here'));
    if (r && r.new) { await localList(); if (!gone()) render(); }
  });
  $$('[data-lvp]').forEach(b => b.onclick = async () => { b.disabled = true; await localCall('prep', { group: b.dataset.lvp }, true); await localList(); if (!gone()) render(); });
  $$('[data-lvr]').forEach(b => b.onclick = () => localRemove('', b.dataset.lvr));
}
async function localRemove(id, group) {
  const x = id && localItem(id), name = x ? [x.show, x.ep].filter(Boolean).join(' ') : baseName(group);
  if (!confirm(L(`从软件里移除「${name}」吗？\n你的原视频不会动，听过的进度也还在；软件准备好的副本会删掉，以后加回来要重新准备。`, `Remove "${name}" from the app?\nYour original files and your progress stay. The prepared copy is deleted, so adding it back means preparing it again.`))) return;
  await localCall('remove', id ? { id } : { group }, true);
  await localList();
  if (current === 'browse') render();
}

/* 「BBC 6 分钟英语」那一栏
   节目列表：BBC 学习英语网站上「6 Minute English」的公开页面（小服务器 /__web 代读，3 小时内不重复读；软件里也记一份，打开就有）。
   点开一集：在 YouTube 公开搜索页里找 BBC Learning English 频道上传的同一集（按标题、简介和上传时间来对），
   找到了就和别的 YouTube 视频一样一句一句精听；对上的结果记在 S.bbc 里，下次直接打开。
   2026 年 9 月 17 日那一集开始是真人出镜的视频版，更早的是配画面的音频节目。 */
const BBC_KEY = 'ec-bbc-list', BBC_CH = 'BBC Learning English', BBC_VIDEO_FROM = '260917', BBC_PAGE = 48;
const bbcUI = { list: null, at: 0, loading: false, err: false, chip: 'all', shown: BBC_PAGE, opening: null };
try { const d = JSON.parse(localStorage.getItem(BBC_KEY) || 'null'); if (d && Array.isArray(d.items) && d.items.length) { bbcUI.list = d.items; bbcUI.at = d.at || 0; } } catch (e) { /* 没记过 */ }
const bbcOn = () => location.protocol !== 'file:';
const bbcImg = pid => (/^\w{6,12}$/.test(pid || '') ? `https://ichef.bbci.co.uk/images/ic/624xn/${pid}.jpg` : '');
const bbcVideo = x => x.ep >= BBC_VIDEO_FROM;
const bbcDate = x => { const d = new Date(x.day); return isNaN(d) ? '' : EN() ? `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}` : `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`; };
// 小服务器代读网页：第一次问它开始读（202），隔一会儿再问，读好了给内容
async function webGet(what, q, fresh, until) {
  const p = new URLSearchParams(Object.assign({ what }, q ? { q } : {}, fresh ? { fresh: '1' } : {}));
  for (let i = 0; i < 120; i++) {
    if (until && Date.now() > until) return null;   // 等得太久了：不等了
    let r;
    try { r = await fetch('/__web?' + p, { headers: { 'X-EC': '1' }, cache: 'no-store' }); } catch (e) { return null; }
    if (r.status === 200) { try { return await r.text(); } catch (e) { return null; } }   // 读到一半断了：当没读到
    if (r.status !== 202) return null;
    p.delete('fresh');
    await new Promise(ok => setTimeout(ok, i < 8 ? 250 : 500));
  }
  return null;
}
// BBC 的节目列表页 → [{ ep 集号 YYMMDD, t 标题, s 一句话简介, img 图片编号, day 播出日期 }]，新的在前
function bbcParse(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html'), seen = new Set(), out = [];
  const one = s => String(s || '').replace(/\s+/g, ' ').trim();
  doc.querySelectorAll('h2 a[href*="/6-minute-english_"]').forEach(a => {
    const m = (a.getAttribute('href') || '').match(/\/6-minute-english_\d{4}\/ep-(\d{6})\/?$/);
    if (!m || seen.has(m[1])) return;
    seen.add(m[1]);
    const ep = m[1], box = a.closest('li, .widget') || a.parentElement;
    const im = box.querySelector('img[data-pid]'), h3 = box.querySelector('.details h3, h3'), p = box.querySelector('.details p');
    const dm = one(h3 && h3.textContent).match(/(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})/);
    const day = (dm && Date.parse(`${dm[2]} ${dm[1]}, ${dm[3]} 12:00:00 GMT`)) || Date.UTC(2000 + +ep.slice(0, 2), +ep.slice(2, 4) - 1, +ep.slice(4, 6), 12);
    out.push({ ep, t: one(a.textContent), s: one(p && p.textContent), img: im ? im.getAttribute('data-pid') || '' : '', day });
  });
  return out.filter(x => x.t).sort((x, y) => y.ep.localeCompare(x.ep));
}
async function bbcLoad(fresh, manual) {
  if (bbcUI.loading) return;
  bbcUI.loading = true;
  const html = await webGet('bbc', '', fresh);
  let items = [];
  try { items = html ? bbcParse(html) : []; } catch (e) { items = []; }
  bbcUI.loading = false;
  if (items.length) {
    bbcUI.list = items; bbcUI.at = Date.now(); bbcUI.err = false;
    try { localStorage.setItem(BBC_KEY, JSON.stringify({ at: bbcUI.at, items })); } catch (e) { /* 存不下就下次再读 */ }
    if (manual) toast(L(`列表已更新，共 ${items.length} 集`, `List updated: ${items.length} episodes`));
  } else {
    bbcUI.err = !bbcUI.list;
    if (manual || bbcUI.list) toast(L('没有读到 BBC 的节目列表，检查一下网络再试', 'Could not load the BBC list. Check the network and try again'));
  }
  if (current === 'browse' && browseTab() === 'bbc') { const mm = $('#main'), y = mm ? mm.scrollTop : 0; render(); if (mm) mm.scrollTop = y; }
}
// YouTube 搜索页 → [{ v 编号, t 标题, ch 频道, when 多久以前, dur 时长, sn 简介片段 }]
function ytSearchItems(html) {
  const m = String(html || '').match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (!m) return [];
  let d;
  try { d = JSON.parse(m[1]); } catch (e) { return []; }
  const out = [], txt = o => (o ? o.simpleText || (o.runs || []).map(r => r.text || '').join('') : '');
  const walk = o => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { o.forEach(walk); return; }
    const v = o.videoRenderer;
    if (v && v.videoId) out.push({ v: v.videoId, t: txt(v.title), ch: txt(v.ownerText), when: txt(v.publishedTimeText), dur: txt(v.lengthText), sn: (v.detailedMetadataSnippets || []).map(x => txt(x.snippetText)).join(' ') });
    // YouTube 有时用新的排版（lockupViewModel）列出视频：标题、频道、「3 weeks ago」、时长换了地方
    const lk = o.lockupViewModel;
    if (lk && lk.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && /^[\w-]{11}$/.test(lk.contentId || '')) {
      const md = (lk.metadata || {}).lockupMetadataViewModel || {};
      const rows = (((md.metadata || {}).contentMetadataViewModel || {}).metadataRows || []).map(r => (r.metadataParts || []).map(x => (x.text && x.text.content) || ''));
      const dur = JSON.stringify(lk.contentImage || {}).match(/"text":"(\d{1,2}:\d\d(?::\d\d)?)"/);
      if (!out.some(x => x.v === lk.contentId)) out.push({ v: lk.contentId, t: (md.title && md.title.content) || '', ch: (rows[0] || [])[0] || '', when: [].concat(...rows).find(x => /\bago\b/i.test(x)) || '', dur: dur ? dur[1] : '', sn: '' });
    }
    for (const k in o) if (k !== 'videoRenderer' && k !== 'lockupViewModel') walk(o[k]);
  };
  walk(d);
  return out;
}
// 「3 weeks ago」「2mo ago」→ 大约是多少天以前（一个范围）
function agoDays(s) {
  const m = String(s || '').match(/(\d+)\s*(years?|y|months?|mo|weeks?|w|days?|d|hours?|h|minutes?|min|m|seconds?|s)\b/i);
  if (!m) return null;
  const n = +m[1], u = m[2].toLowerCase();
  if (u[0] === 'y') return [n * 365 - 15, (n + 1) * 366 + 15];
  if (u.startsWith('mo')) return [n * 30 - 6, (n + 1) * 31 + 6];
  if (u[0] === 'w') return [n * 7 - 2, n * 7 + 9];
  if (u[0] === 'd') return [n - 1, n + 2];
  return [-1, 2];
}
const BBC_STOP = new Set('a an the is are was were be been being do does did you your we our us i to of in on at for and or but how what why when who which can could would should will have has had ever it its this that with from about there their they them my me more most so not no just than then also into some any much many very really get got 6 minute english'.split(' '));
const bbcWords = s => new Set(String(s || '').toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/)
  .filter(w => w && !BBC_STOP.has(w)).map(w => (w.length > 4 ? w.replace(/(?:ing|ed)$/, '').replace(/s$/, '') : w)));
// 这一集的播出日期：页面上写的、集号里的（两个有时差几天，YouTube 上的发布日期常常和集号一样）
const bbcDays = x => [x.day, Date.UTC(2000 + +x.ep.slice(0, 2), +x.ep.slice(2, 4) - 1, +x.ep.slice(4, 6), 12)];
// 搜索结果里可能是这一集的：频道、节目名要对，上传时间要差不多；按标题和简介里对得上的词排先后。
// sure：标题里的词基本都对上了（YouTube 上的标题和 BBC 的一样），不用再核对
function bbcRank(x, items) {
  const ages = bbcDays(x).map(d => (Date.now() - d) / 864e5), lo = Math.min(...ages), hi = Math.max(...ages);
  const A = bbcWords(`${x.t} ${x.s}`), T = bbcWords(x.t);
  return items.filter(c => c.ch === BBC_CH && /6 minute english/i.test(c.t)).map(c => {
    const r = agoDays(c.when), ct = bbcWords(c.t), all = bbcWords(`${c.t} ${c.sn}`);
    const same = [...T].filter(w => ct.has(w)).length, ts = T.size ? same / T.size : 0, ws = A.size ? [...A].filter(w => all.has(w)).length / A.size : 0;
    return Object.assign({}, c, { ok: r ? r[0] <= hi + 3 && r[1] >= lo - 21 : null, sure: same >= 2 && ts >= 0.6, sc: ts + ws });
  }).filter(c => c.ok !== false).sort((a, b) => b.sc - a.sc);
}
// YouTube 视频页上的发布日期（UTC 毫秒），读不到是 0
function ytPublished(html) {
  const s = String(html || ''), m = s.match(/"(?:publishDate|uploadDate)":"(\d{4}-\d{2}-\d{2})/) || s.match(/itemprop="datePublished" content="(\d{4}-\d{2}-\d{2})/);
  return m ? Date.parse(`${m[1]}T12:00:00Z`) : 0;
}
// 找一集最多花 40 秒（网络慢的时候不会一直卡在「正在找」）；job.dead：你已经改点了别的一集，这一集不用找了
const BBC_FIND_MS = 40000;
async function bbcFind(x, job = {}) {
  const until = Date.now() + BBC_FIND_MS, slow = () => Date.now() >= until;
  // 1) 先用标题搜，不行再用简介搜
  const maybe = [];
  for (const q of [`${x.t} 6 Minute English`, x.s && `${x.s} 6 Minute English BBC`].filter(Boolean)) {
    if (job.dead) return null;
    const html = await webGet('yt', q, false, until);
    if (job.dead) return null;
    if (html == null) { if (maybe.length) break; return { err: slow() ? 'slow' : 'net' }; }
    const cs = bbcRank(x, ytSearchItems(html)), sure = cs.find(c => c.sure);
    if (sure) return { v: sure.v, dur: sure.dur };
    cs.forEach(c => { if (!maybe.some(y => y.v === c.v)) maybe.push(c); });
  }
  // 2) YouTube 上换了个标题：打开最可能的几个视频页，看哪个是 BBC 播出那天（前后 3 天内）发的
  maybe.sort((a, b) => b.sc - a.sc);
  let best = null;
  for (const c of maybe.slice(0, 5)) {
    if (job.dead || slow()) break;
    const d = ytPublished(await webGet('watch', c.v, false, until));
    if (!d) continue;
    const gap = Math.min(...bbcDays(x).map(t => Math.abs(d - t))) / 864e5;
    if (gap <= 3 && (!best || gap < best.gap)) best = { v: c.v, dur: c.dur, gap };
    if (best && best.gap <= 1) break;
  }
  if (job.dead) return null;
  if (!best && slow()) return { err: 'slow' };
  if (!best) fetch(`/__event?bbcmiss=${x.ep}&cands=${maybe.length}`).catch(() => {});
  return best && { v: best.v, dur: best.dur };
}
// 卡片上显示 / 去掉「正在找这一集的视频……」（页面重画过也能找到现在的卡片）
function bbcBusy(ep, on) {
  $$(`[data-bbc="${ep}"]`).forEach(b => {
    b.classList.toggle('busy', on);
    const l = b.querySelector('.yv-play b');
    if (l) l.textContent = on ? L('正在找这一集的视频……', 'Finding the video…') : L('开始精听', 'Start listening');
  });
}
const bbcVid = (x, m) => allVideos().find(y => y.id === m.v) || { id: m.v, title: x.t, url: `https://www.youtube.com/watch?v=${m.v}`, ch: BBC_CH, cu: '', dur: m.dur || '',
  when: '', meta: [BBC_CH, m.dur].filter(Boolean).join(' · '), why: '', custom: true, home: true, cat: null, accent: ['uk'] };
async function bbcOpen(ep, btn) {
  const x = (bbcUI.list || []).find(i => i.ep === ep);
  if (!x) return;
  let m = S.bbc[ep];
  if (!m) {
    const prev = bbcUI.opening;
    if (prev && prev.ep === ep) { toast(L('正在找这一集，稍等几秒', 'Finding this episode, a few seconds')); return; }
    if (prev) { prev.dead = true; bbcBusy(prev.ep, false); }   // 改点了另一集：不再等上一集，马上找这一集
    const job = { ep, dead: false };
    bbcUI.opening = job;
    bbcBusy(ep, true);
    let r = null;
    try { r = await bbcFind(x, job); } catch (e) { r = { err: 'net' }; }   // 出了意外也不会一直卡在「正在找」
    if (job.dead) return;
    bbcUI.opening = null;
    bbcBusy(ep, false);
    if (!r || r.err) {
      toast(r && r.err === 'slow' ? L('YouTube 这会儿有点慢，还没找到这一集，过一会儿再点一次', 'YouTube is slow right now and the episode was not found yet. Try again in a moment')
        : r && r.err ? L('连不上 YouTube，检查一下网络再试', 'Could not reach YouTube. Check the network and try again')
        : L('这一集在 YouTube 上没有找到，换一集试试', 'Could not find this episode on YouTube. Try another one'));
      return;
    }
    m = S.bbc[ep] = r;
    save();
    if (current !== 'browse' || browseTab() !== 'bbc') return;   // 找的时候已经去了别的页面：不突然跳走
  }
  const v = bbcVid(x, m);
  if (!allVideos().some(y => y.id === v.id)) S.videos.push(v);
  S.listen.cur = v.id; listenUI.show = false; go('listen');
}
function bbcCard(x) {
  const m = S.bbc[x.ep], v = m ? bbcVid(x, m) : null, li = v && S.listen.v[v.id];
  const far = li && li.sents && li.sents.length ? Math.min(li.sents.length, farOf(li) + 1) : 0, pct = far ? Math.round(far / li.sents.length * 100) : 0;
  const st = v ? cardStatus(v).text : '';
  const img = bbcImg(x.img);
  const busy = !!(bbcUI.opening && bbcUI.opening.ep === x.ep);
  return `<button class="yv${busy ? ' busy' : ''}" data-bbc="${esc(x.ep)}">
    <span class="yv-th">${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">` : ''}
      ${bbcVideo(x) ? `<span class="yv-rec">${L('视频版', 'Video')}</span>` : ''}
      ${m && m.dur ? `<span class="yv-dur">${esc(m.dur)}</span>` : ''}
      ${far > 0 ? `<span class="yv-pg"><i style="width:${pct}%"></i></span>` : ''}
      <span class="yv-play">${ic('headphones', 26, 1.6)}<b>${busy ? L('正在找这一集的视频……', 'Finding the video…') : L('开始精听', 'Start listening')}</b></span>
    </span>
    <span class="yv-info">
      <span class="yv-av">B</span>
      <span class="yv-tx">
        <span class="yv-t">${esc(x.t)}</span>
        <span class="yv-ch">${esc(bbcDate(x))}</span>
        ${x.s ? `<span class="bbc-s">${esc(x.s)}</span>` : ''}
        ${st ? `<span class="lv-s yv-s">${esc(st)}</span>` : ''}
      </span>
    </span></button>`;
}
function bbcHtml() {
  const list = bbcUI.list;
  if (!list) return bbcUI.err
    ? `<section class="panel"><div class="empty">${L('没有读到 BBC 的节目列表。检查一下网络，再试一次。', 'Could not load the BBC episode list. Check the network and try again.')}<div class="bbc-more"><button class="btn sm" data-bbcr>${L('再试一次', 'Try again')}</button></div></div></section>`
    : `<div class="empty">${L('正在读取 BBC 的节目列表……', 'Loading the BBC episode list…')}</div>`;
  const yr = x => '20' + x.ep.slice(0, 2), years = [...new Set(list.map(yr))], nv = list.filter(bbcVideo).length;
  const chips = [['all', L('全部', 'All')], ...(nv ? [['video', L(`视频版 ${nv}`, `Video ${nv}`)]] : []), ...years.map(y => [y, y])];
  if (!chips.some(c => c[0] === bbcUI.chip)) bbcUI.chip = 'all';
  const sel = bbcUI.chip === 'all' ? list : bbcUI.chip === 'video' ? list.filter(bbcVideo) : list.filter(x => yr(x) === bbcUI.chip);
  const show = bbcUI.chip === 'all' ? sel.slice(0, bbcUI.shown) : sel;
  return `<div class="yb-head"><span class="muted">${L(`BBC 学习英语的「6 分钟英语」，共 ${list.length} 集 · 点开一集，和别的视频一样一句一句精听`, `BBC Learning English · 6 Minute English, ${list.length} episodes · open one to practise it sentence by sentence`)}</span>
      <div class="yb-chips">${chips.map(([k, n]) => `<button class="chip ${bbcUI.chip === k ? 'on' : ''}" data-bbcc="${esc(k)}">${esc(n)}</button>`).join('')}
        <button class="chip" data-bbcr title="${L('看看有没有新的一集', 'Check for new episodes')}">${ic('rotate', 14)}${L('刷新', 'Refresh')}</button></div></div>
    <div class="yb-grid">${show.map(bbcCard).join('')}</div>
    ${show.length < sel.length ? `<div class="bbc-more"><button class="btn sm" data-bbcm>${L(`再显示 ${Math.min(BBC_PAGE, sel.length - show.length)} 集（还有 ${sel.length - show.length} 集）`, `Show ${Math.min(BBC_PAGE, sel.length - show.length)} more (${sel.length - show.length} left)`)}</button></div>` : ''}`;
}
function mountBbc() {
  if (browseTab() !== 'bbc') return;
  // 第一次打开、或者上次读是 6 个小时以前（可能出了新的一集）：在后台读一遍
  if (!bbcUI.loading && (!bbcUI.list ? !bbcUI.err : Date.now() - bbcUI.at > 6 * 3600e3)) bbcLoad(false, false);
  const keep = f => () => { const mm = $('#main'), y = mm ? mm.scrollTop : 0; f(); render(); if (mm) mm.scrollTop = y; };
  $$('[data-bbcc]').forEach(b => b.onclick = () => { bbcUI.chip = b.dataset.bbcc; bbcUI.shown = BBC_PAGE; render(); });
  $$('[data-bbcm]').forEach(b => b.onclick = keep(() => { bbcUI.shown += BBC_PAGE; }));
  $$('[data-bbcr]').forEach(b => b.onclick = () => {
    if (bbcUI.loading) return;
    b.disabled = true;
    if (!bbcUI.list) { bbcUI.err = false; render(); } else toast(L('正在刷新……', 'Refreshing…'));
    bbcLoad(true, true);
  });
  $$('[data-bbc]').forEach(b => b.onclick = () => { b.blur(); bbcOpen(b.dataset.bbc, b); });
}

/* 打开一个还没准备好的视频：马上开始准备，显示进度；好了就直接进入精听 */
const localPrepHtml = () => `<section class="panel" id="lvPrep">
    <div class="sec-h"><h2 id="lvTitle">${L('正在准备这个视频', 'Preparing this video')}</h2><span class="lf-pct" id="lvPct"></span></div>
    <div class="lf-bar"><i id="lvBar"></i></div>
    <div class="lf-steps" id="lvSteps"><span data-st="1">${L('听写英文', 'Transcribe')}</span><span data-st="2">${L('看画面、转换格式', 'Read the picture and convert')}</span><span data-st="3">${L('整理句子', 'Split sentences')}</span></div>
    <p class="lf-text" id="lvText"></p>
    <p class="hint" id="lvTip" style="margin:10px 0 0">${L('只有第一次要准备，以后打开马上就能听。全部在你的电脑上完成，不会上传。等的时候可以先去听别的视频，这里会在后台继续。', 'This is only needed once. It all happens on your computer and nothing is uploaded. You can go and listen to something else; it carries on in the background.')}</p>
    <div class="actions" id="lvAct" hidden><button class="btn dark" id="lvRetry">${ic('rotate', 15)}${L('再试一次', 'Try again')}</button></div>
  </section>`;
function localOpen(v) {
  const tok = ++localUI.tok;
  let asked = false;
  const gone = () => tok !== localUI.tok || current !== 'listen' || !$('#lvPrep') || listenVideo().id !== v.id;
  const paint = (pct, step, text, fail) => {
    $('#lvBar').style.width = pct + '%';
    $('#lvBar').parentNode.classList.toggle('fail', !!fail);
    $('#lvPct').textContent = fail ? '' : pct + '%';
    $('#lvTitle').textContent = fail ? L('这个视频还不能听', 'This video is not ready') : L('正在准备这个视频', 'Preparing this video');
    $('#lvText').textContent = text;
    $('#lvTip').hidden = !!fail;
    $$('#lvSteps [data-st]').forEach(sp => { const n = +sp.dataset.st; sp.className = n < step && step === 3 ? 'done' : n === step || (step && n < 3) ? 'on' : ''; });   // 听写和看画面是同时做的
    $('#lvAct').hidden = !fail;
  };
  const step = async () => {
    const d = await localList();
    if (gone()) return;
    const x = localItem(v.id);
    if (!d) { paint(0, 0, L('「我的视频」没有启动成功。关掉软件，再从桌面图标打开试试。', '"My videos" did not start. Close the app and open it again from its desktop icon.'), true); return; }
    if (!x) { paint(0, 0, L('找不到原来的视频文件了，可能被挪走或删掉了。', 'The original file is missing. It may have been moved or deleted.'), true); return; }
    if (x.state === 'ready') {
      if (!x.n) { paint(0, 0, L('这个视频里没有听到英文，没法一句一句精听。', "No English speech was found in this video, so it can't be practised sentence by sentence."), true); $('#lvAct').hidden = true; return; }
      if (await localLoad(v)) { if (!gone()) render(); } else if (!gone()) paint(0, 0, localWhy({}), true);
      return;
    }
    if (x.state === 'failed' && !asked) { paint(0, 0, localWhy(x), true); return; }
    if ((x.state === 'new' || x.state === 'queued') && !asked) { asked = true; await localCall('prep', { id: v.id }, true); if (gone()) return; }   // 你在等的排到最前面
    else if (x.state === 'failed') { paint(0, 0, localWhy(x), true); return; }
    if (x.state === 'running') paint(Math.max(1, x.pct), x.step === 'text' ? 3 : 1,
      (x.step === 'text' ? L('正在整理成一句一句……', 'Splitting it into sentences…') : L('正在听写英文，同时看画面里的字幕、转成能播放的格式……', 'Transcribing the English while reading the subtitles and converting the video…'))
      + (x.eta ? L(`大约还要 ${etaText(x.eta)}。`, ` About ${etaText(x.eta)} left.`) : ''));
    else paint(0, 0, x.ahead > 0 ? L('排队中：正在准备另一个视频，准备完就轮到它。', 'Queued: another video is being prepared; this one is next.') : L('马上开始……', 'Starting…'));
    setTimeout(() => { if (!gone()) step(); }, 1000);
  };
  $('#lvRetry').onclick = async () => { paint(0, 0, L('马上开始……', 'Starting…')); asked = true; await localCall('prep', { id: v.id }, true); if (!gone()) step(); };
  paint(0, 0, L('正在读取……', 'Loading…'));
  step();
}
// 把准备好的句子拿过来（以前听过的：进度和难句按时间对到新的句子上）
async function localLoad(v) {
  const d = await localCall('sub', { id: v.id });
  if (!d || !Array.isArray(d.sents) || !d.sents.length) return false;
  const old = S.listen.v[v.id], sents = d.sents;
  const at = i => (old && old.sents[i] && old.sents[i].s != null ? sentAt(sents, old.sents[i].s) : 0);
  const remap = m => { const o = {}; for (const i of Object.keys(m || {})) o[at(+i)] = m[i]; return o; };
  S.listen.v[v.id] = { sents, timed: true, auto: d.from === 'listen', pos: old ? at(old.pos) : 0, known: remap(old && old.known), hard: remap(old && old.hard), added: old ? old.added : dayKey(), ver: SPLIT_VER, band: d.band || null };
  if (old && old.far != null) S.listen.v[v.id].far = old.far < 0 ? -1 : at(old.far);
  const have = S.videos.find(x => x.id === v.id);
  if (have && d.dur) have.dur = fmtT(d.dur);
  save();
  return true;
}

/* 我的视频的播放器：普通的 <video>，包成和 YouTube 播放器一样的几个方法，精听的逻辑就能照用 */
async function setupLocalPlayer(v, tok) {
  lMsg(L('正在打开视频……', 'Opening the video…'));
  const d = await localList();
  if (tok !== yt.tok || current !== 'listen' || !$('#ytHost')) return;
  if (!d) { lMsg(L('「我的视频」没有启动成功。关掉软件，再从桌面图标打开试试。', '"My videos" did not start. Close the app and open it again from its desktop icon.'), true); return; }
  const x = localItem(v.id);
  if (!x) { lMsg(L('找不到原来的视频文件了，可能被挪走或删掉了。可以先用「慢速朗读」。', 'The original file is missing. It may have been moved or deleted. You can use "Read slowly" for now.')); yt.err = 100; return; }
  if (x.state !== 'ready') { render(); return; }   // 准备好的副本没有了：重新准备
  paintLocalImgs();
  const el = document.createElement('video');
  let started = false;
  el.id = 'lVideo';
  el.playsInline = true;
  el.preload = 'auto';
  el.disablePictureInPicture = true;
  el.tabIndex = -1;
  el.src = localUrl('video', { id: v.id });
  $('#ytHost').replaceWith(el);
  yt.player = {
    playVideo() { const q = el.play(); if (q) q.catch(() => {}); },
    pauseVideo() { el.pause(); },
    seekTo(t) { el.currentTime = t; },
    getCurrentTime: () => el.currentTime,
    getDuration: () => (isFinite(el.duration) ? el.duration : 0),
    getPlayerState: () => (el.ended ? 0 : !el.paused ? 1 : started ? 2 : -1),
    setPlaybackRate(r) { el.defaultPlaybackRate = r; el.playbackRate = r; },
    destroy() { el.pause(); el.removeAttribute('src'); el.load(); }
  };
  el.onloadedmetadata = () => {
    if (tok !== yt.tok) return;
    yt.ready = true;
    lMsg('');
    ytRate();
    placeCover();
    paintSeek();
    if (listenUI.autoplayPos != null) { const p = listenUI.autoplayPos; listenUI.autoplayPos = null; playSent(p); }
  };
  el.onplaying = () => {
    if (tok !== yt.tok) return;
    started = true;
    const pp = $('#lPoster');
    if (pp) pp.remove();
    followPlayer();
  };
  el.onerror = () => {
    if (tok !== yt.tok) return;
    yt.err = 5;
    clearInterval(yt.timer);
    yt.timer = null;
    lMsg(L('视频没打开。点「重新加载」再试一次。', 'The video did not open. Click "Reload" to try again.'), true);
  };
}
/* 精听页的视频大小：视频和右边字幕卡中间有一条分隔线，左右拖动调节。
   记的是右边字幕卡占整行宽度的百分比（S.settings.lpCard），没拖过就用原来的默认比例 */
const LP_CARD_MIN = 300;   // 字幕卡最窄 300 像素，再窄按钮就挤不下了
const lpSizeStyle = () => {
  const p = +S.settings.lpCard;
  return p > 0 ? `--lpc: ${p.toFixed(2)}%; --lpmin: ${LP_CARD_MIN}px` : '';
};
function mountSplit() {
  const bar = $('#lSplit'), top = bar && bar.parentElement;
  if (!bar) return;
  const set = p => {
    if (p == null) { delete S.settings.lpCard; top.style.removeProperty('--lpc'); top.style.removeProperty('--lpmin'); return; }
    S.settings.lpCard = p;
    top.style.setProperty('--lpc', p.toFixed(2) + '%');
    top.style.setProperty('--lpmin', LP_CARD_MIN + 'px');
  };
  bar.onpointerdown = e => {
    if (e.button !== 0) return;
    e.preventDefault();
    bar.setPointerCapture(e.pointerId);
    document.body.classList.add('lp-resizing');
    const move = ev => {
      const r = top.getBoundingClientRect(), w = bar.offsetWidth;
      // 鼠标在哪，分隔线就在哪：右边剩下的就是字幕卡的宽度
      let card = r.right - ev.clientX - w / 2;
      card = Math.max(LP_CARD_MIN, Math.min(r.width * 0.6, card));
      set(card / r.width * 100);
    };
    const up = () => {
      bar.onpointermove = bar.onpointerup = bar.onpointercancel = null;
      document.body.classList.remove('lp-resizing');
      save();
    };
    bar.onpointermove = move;
    bar.onpointerup = bar.onpointercancel = up;
  };
  bar.ondblclick = () => { set(null); save(); toast(L('视频大小已恢复默认', 'Video size reset')); };
}

// 画面里原来印着的字幕：在它的位置盖一条磨砂，整部视频都盖着（不一句一句地闪）。上边往外多盖一点，做成渐渐变淡的边
function placeCover() {
  const c = $('#lCover'), v = listenVideo(), it = v && S.listen.v[v.id], el = $('#lVideo');
  if (!c) return;
  const b = it && it.band;
  c.hidden = !b || !coverOn();
  if (c.hidden) return;
  const ar = el && el.videoWidth ? el.videoWidth / el.videoHeight : 16 / 9, h = Math.min(1, 16 / 9 / ar), off = (1 - h) / 2;
  const fade = 0.035, y0 = Math.max(0, b.y0 - fade), y1 = b.y1 > 0.96 ? 1 : b.y1 + 0.01;
  c.style.top = ((off + y0 * h) * 100).toFixed(2) + '%';
  c.style.height = ((y1 - y0) * h * 100).toFixed(2) + '%';
  c.style.setProperty('--fade', ((b.y0 - y0) / (y1 - y0) * 100).toFixed(1) + '%');
}

/* ---------- 精听：一句一句听原声 ---------- */
const listenUI = { show: false, rate: S.settings.listenRate || 1, fx: {}, fxTimer: null, fxTick: 0, fxBusy: false, retried: new Set() };
const canAutoFetch = v => location.protocol !== 'file:' && !!ytIdOf(v);
// 文稿版本：2 = 新的分句规则；3 = 后台改用英文界面取稿（有人工英文字幕的会拿到人工字幕）。
// 旧版本的分句要重新整理；版本 2 的自动字幕也重新取一次，看看能不能换成更准确的人工字幕
// 4 = 每一段的时间准到百分之一秒（以前只到秒）：以前取的视频点开时在后台重新取一次，句子停得更准
const SPLIT_VER = 4;
const looksAuto = it => (it.auto != null ? it.auto : (() => {
  const txt = (it.sents || []).map(s => s.t).join(' ');
  return !!it.timed && (txt.match(/[.!?]/g) || []).length * 40 < txt.split(/\s+/).length;
})());
const staleTranscript = it => !(it.retryAt && Date.now() - it.retryAt < 3 * 864e5)
  && ((it.ver || 1) < 2 || ((it.ver || 1) < 3 && looksAuto(it)) || ((it.ver || 1) < 4 && !!it.timed && !it.prec));
const needsFetch = v => !!v && canAutoFetch(v) && (!S.listen.v[v.id] || staleTranscript(S.listen.v[v.id]));

/* 自动取文稿：小服务器在后台开一个没有窗口的浏览器（带文稿助手）读取文稿，排队一个一个取。
   listenUI.fx 记着每个视频（按 YouTube 编号）现在的进度：
   wait 刚发出请求 / queued 排队中 / running 正在取 / failed 没取到。取到并分好句以后就从这里删掉。 */
const FX_LIVE = ['wait', 'queued', 'running'];
const FX_WHY_EN = {
  none: "This video has no subtitles on YouTube (gameplay and music videos often only have background sound), so it can't be practised sentence by sentence. You can watch it below, or go back and pick a video with subtitles.",
  zh: 'This video only has a Chinese transcript. Please paste an English one below.',
  lang: "This video has no English subtitles on YouTube. Its only auto-captions were made in another language (YouTube misheard the speech, for example as Dutch), so they are wrong and can't be used. You can watch it below, or go back and pick another video.",
  empty: 'The transcript did not load. Click "Try again".',
  timeout: 'Still nothing after a minute. Click "Try again".',
  parse: 'No sentences found in the transcript. You can paste it below instead.',
  server: "Transcripts can't be fetched right now: please reopen the app from its desktop icon, or paste the transcript below.",
  error: 'That did not work this time. Click "Try again".'
};
const fxWhy = r => (EN() ? FX_WHY_EN[r] || FX_WHY_EN.error : FX_WHY[r] || FX_WHY.error);
const FX_WHY = {
  none: '这个视频在 YouTube 上没有字幕（比如游戏实况、音乐，常常只有背景声音），没法一句一句精听。可以在下面直接看，或者回到列表换一个有字幕的视频。',
  zh: '这个视频的文稿只有中文版，请用下面的手动粘贴。',
  lang: '这个视频在 YouTube 上没有英文字幕：只有自动识别出的其他语言字幕（YouTube 把英语听成了别的语言，比如荷兰语），内容是错的，没法精听。可以在下面直接看，或者回到列表换一个视频。',
  empty: '文稿没加载出来，点「重新获取」再试一次。',
  timeout: '等了 1 分钟还没取到，点「重新获取」再试一次。',
  parse: '取到的文稿认不出句子，可以用下面的手动粘贴。',
  server: '现在没法自动取文稿：请从桌面的「英语教练」图标重新打开软件，或者用下面的手动粘贴。',
  error: '这次没取到，点「重新获取」再试一次。'
};
/* 字幕是不是英文：YouTube 有时把带口音的英语认成别的语言（比如荷兰语），自动字幕就成了乱码。
   数一数其他语言里常见、英语里几乎不用的小词，和英语最常见的小词：前者超过 4%、或者后者不到 8%，就不是英文。
   （用 77 个真实英文文稿试过：前者最多 0.2%，后者最少 22.6%） */
const FOREIGN_WORDS = new Set(('de het een en van ik je zo dat niet hij uw wanneer voor met zijn ook maar wat naar wordt heeft ' +
  'der und ist nicht ich sie wir das mit auf ein eine auch sehr le les et est vous nous une des pas qui avec mais sur ' +
  'el los las que es una por para con pero muy como del está il che non sono della não uma você são').split(' '));
const EN_WORDS = new Set('the and to of a in is that it you we this for was are have i be with on not they so but what'.split(' '));
function notEnglish(text) {
  const w = String(text || '').toLowerCase().replace(/\d+:\d+/g, ' ').match(/[a-zà-ÿ']+/g) || [];
  if (w.length < 40) return false;
  let f = 0, e = 0;
  for (const x of w) { if (FOREIGN_WORDS.has(x)) f++; else if (EN_WORDS.has(x)) e++; }
  return f / w.length > 0.04 || e / w.length < 0.08;
}
// 以前存下的「其他语言自动字幕」（那时还没有这个检查）：去掉，标成「字幕不是英文」（启动读回字幕以后调用）
function dropForeignTranscripts() {
  try {
    let n = 0;
    for (const id of Object.keys(S.listen.v)) {
      const it = S.listen.v[id];
      if (!it || !Array.isArray(it.sents) || !notEnglish(it.sents.map(x => x.t).join(' '))) continue;
      const v = (S.videos || []).find(x => x && x.id === id);
      const m = v && /[?&]v=([\w-]{11})/.exec(v.url || '');
      const y = m ? m[1] : (/^[\w-]{11}$/.test(id) ? id : null);
      delete S.listen.v[id];
      if (y) S.noTx[y] = 'lang';
      n++;
    }
    return n;
  } catch (e) { return 0; /* 检查失败就保持原样 */ }
}
// 预先准备好、但一直没打开过的视频字幕：放了 3 天以上就删掉（真打开时会重新去取），免得越存越多。
// 打开过的（历史记录里有）、收藏的、正在看的都不动
function dropStalePrefetch() {
  try {
    const cut = Date.now() - 3 * 864e5;
    let n = 0;
    for (const [id, x] of Object.entries(S.listen.v)) {
      if (!x || !x.pre || (x.preAt || 0) > cut || id === S.listen.cur || S.history[id] || S.savedVideos[id]) continue;
      delete S.listen.v[id];
      const k = (S.videos || []).findIndex(y => y && y.id === id && y.home);
      if (k >= 0) S.videos.splice(k, 1);
      n++;
    }
    return n;
  } catch (e) { return 0; }
}
// how：'bg' 后台预先准备；'front' 正在看的视频，排到最前面（正在预先准备别的，就先让给它）；'retry' 点了「重新获取」
async function requestFetch(v, how = 'bg') {
  if (!v || !canAutoFetch(v)) return;
  const y = ytIdOf(v), f = listenUI.fx[y];
  const live = f && FX_LIVE.includes(f.state);
  const promote = how === 'front' && live && f.bg;   // 预先准备着的视频，现在你点开了：告诉小服务器它是你正在等的
  if (how !== 'retry' && !promote && f && (f.state === 'running' || f.state === 'failed' || (live && how === 'bg'))) return;
  listenUI.fx[y] = live && how !== 'retry' ? Object.assign(f, { miss: 0, bg: how === 'bg' && f.bg }) : { state: 'wait', at: Date.now(), miss: 0, bg: how === 'bg' };
  paintFetch();
  const q = how === 'front' ? '&front=1' : how === 'retry' ? '&front=1&force=1' : '';
  let ok = false;
  try { ok = (await fetch(`/__fetch?v=${y}${q}`, { method: 'POST', headers: { 'X-EC': '1' } })).ok; } catch (e) { ok = false; }
  if (!ok) { listenUI.fx[y] = { state: 'failed', reason: 'server', at: Date.now() }; paintFetch(); return; }
  fetchLoop();
}
// 打开软件时：把还没有文稿的视频都排上队，在后台准备好（不打断正在听的视频）
async function prefetchAll() {
  if (location.protocol === 'file:') return;
  // 只预先准备今天的视频；主页上的视频点开时再取
  for (const v of todayVids().filter(needsFetch)) await requestFetch(v, 'bg');
}
// 有视频在取的时候：每 0.15 秒刷新一下进度条；你正在等的视频每 0.15 秒问一次小服务器（取到了马上显示），只是预先准备的约 0.8 秒问一次
function fetchLoop() {
  if (listenUI.fxTimer) return;
  listenUI.fxTick = 0;
  listenUI.fxTimer = setInterval(async () => {
    const live = Object.keys(listenUI.fx).filter(k => FX_LIVE.includes(listenUI.fx[k].state));
    if (!live.length) { clearInterval(listenUI.fxTimer); listenUI.fxTimer = null; paintFetch(); return; }
    paintFetch();
    const urgent = live.some(k => !listenUI.fx[k].bg);
    if ((listenUI.fxTick++ % 5 && !urgent) || listenUI.fxBusy) return;
    listenUI.fxBusy = true;
    try { await pollFetch(live); } finally { listenUI.fxBusy = false; }
  }, 150);
}
async function pollFetch(live) {
  let st = null;
  try { const r = await fetch('/__fetch/status', { cache: 'no-store' }); if (r.ok) st = await r.json(); } catch (e) { st = null; }
  await checkInbox();
  if (!st) return;
  const queue = Array.isArray(st.queue) ? st.queue : [];
  for (const k of live) {
    const f = listenUI.fx[k];
    if (!f || !FX_LIVE.includes(f.state)) continue;
    const wasBg = !!f.bg;
    if (st.running === k) Object.assign(f, { state: 'running', t0: f.state === 'running' && f.t0 ? f.t0 : Date.now() - (st.elapsed || 0) * 1000, got: !!st.done, miss: 0 });
    else if (queue.includes(k)) Object.assign(f, { state: 'queued', ahead: queue.indexOf(k) + (st.running ? 1 : 0), miss: 0 });
    else if (st.failed && st.failed[k]) {
      // 这个视频本来就有文稿（只是想更新每句话的时间）：这次没取到就接着用原来的，不当成「没有字幕」，过几天再试
      const hv = allVideos().find(x => ytIdOf(x) === k) || findVid(k), had = hv && S.listen.v[hv.id];
      if (had) { had.retryAt = Date.now(); save(); delete listenUI.fx[k]; paintFetch(); continue; }
      listenUI.fx[k] = { state: 'failed', reason: st.failed[k], at: Date.now() };
      if (['none', 'zh', 'lang'].includes(st.failed[k])) {
        // 记住这个视频没有英文字幕：卡片上标出来；正开着它的精听页，就换成「直接看视频」
        S.noTx[k] = st.failed[k]; save();
        dropNoTxCards();
        const cv = listenVideo();
        if (current === 'listen' && cv && ytIdOf(cv) === k && !S.listen.v[cv.id]) render();
      }
    }
    else if (++f.miss >= 10 && Date.now() - f.at > 5000) listenUI.fx[k] = { state: 'failed', reason: 'error', at: Date.now() };
    // 没加载出来 / 超时 / 出错：自动再试一次（「没有文稿」「只有中文」这种再试也一样，就不试了）。
    // 只是预先准备的视频不重试，忘掉就好：真点开它时会重新去取
    const g = listenUI.fx[k];
    if (wasBg && g && g.state === 'failed' && ['empty', 'timeout', 'error'].includes(g.reason)) { delete listenUI.fx[k]; continue; }
    if (g && g.state === 'failed' && ['empty', 'timeout', 'error'].includes(g.reason) && !listenUI.retried.has(k)) {
      listenUI.retried.add(k);
      const v = allVideos().find(x => ytIdOf(x) === k) || findVid(k);
      if (v) requestFetch(v, 'retry');
    }
  }
}
// 一个视频的进度：百分比、现在在第几步（1 打开视频 / 2 读取文稿 / 3 整理句子）、说明文字
function fetchView(v) {
  const f = v && listenUI.fx[ytIdOf(v)];
  if (!f) return null;
  if (f.state === 'failed') return { state: 'failed', pct: 0, step: 0, text: fxWhy(f.reason) };
  if (f.state === 'queued') return { state: 'queued', pct: 2, step: 0, text: L(`排队中：前面还有 ${f.ahead || 1} 个视频，轮到它会自动开始。`, `Queued: ${f.ahead || 1} video${(f.ahead || 1) === 1 ? '' : 's'} ahead. It starts automatically.`) };
  if (f.state === 'wait') return { state: 'wait', pct: 2, step: 0, text: L('正在准备……', 'Getting ready…') };
  const e = Math.max(0, (Date.now() - (f.t0 || Date.now())) / 1000);
  if (f.got) return { state: 'running', pct: 97, step: 3, e, text: L('文稿取到了，正在整理成一句一句……', 'Got the transcript, splitting it into sentences…') };
  const pct = Math.min(95, Math.round(6 + 89 * (1 - Math.exp(-e / 1.6))));
  return e < 1
    ? { state: 'running', pct, step: 1, e, text: L('正在后台打开视频（不会弹出窗口）……', 'Opening the video in the background (no window pops up)…') }
    : { state: 'running', pct, step: 2, e, text: e > 20 ? L('还在读取文稿，这个视频比较慢，再等一下……', 'Still reading the transcript; this video is slow, just a moment…') : L('正在读取 YouTube 上的文稿……', 'Reading the transcript from YouTube…') };
}
function cardStatus(x) {
  const li = S.listen.v[x.id];
  // 后台预先准备好、你还没打开过的：卡片上什么都不写，看起来和没碰过的视频一样
  if (li && !li.pre) { const f = Math.min(li.sents.length, farOf(li) + 1); return { text: f > 0 ? L(`听到第 ${f} / ${li.sents.length} 句`, `Up to sentence ${f} of ${li.sents.length}`) : L(`${li.sents.length} 句 · 还没开始`, `${li.sents.length} sentences · not started`), pct: null }; }
  if (isLocal(x)) return localStatus(x);
  const nt = S.noTx[ytIdOf(x)];
  if (nt) return { text: nt === 'zh' ? L('只有中文字幕 · 不能精听', "Chinese subtitles only · can't practise") : nt === 'lang' ? L('没有英文字幕 · 不能精听', "No English subtitles · can't practise") : L('没有字幕 · 不能精听', "No subtitles · can't practise"), pct: null };
  if (li) return { text: '', pct: null };
  const fv = fetchView(x), f0 = listenUI.fx[ytIdOf(x)];
  if (!fv || (f0 && f0.bg)) return { text: '', pct: null };   // 还没开始取文稿、或者只是在后台预先准备：卡片上不写字
  if (fv.state === 'failed') return { text: L('没取到文稿，点开看看', 'No transcript yet · open to check'), pct: null };
  if (fv.state === 'running') return { text: L(`正在准备文稿 ${fv.pct}%`, `Preparing transcript ${fv.pct}%`), pct: fv.pct };
  return { text: L('排队准备中', 'Queued'), pct: 0 };
}
// 只更新进度条和卡片上的小字，不重画整个页面（不会打断正在播放的视频）
function paintFetch() {
  if (current !== 'listen' && current !== 'browse') return;
  $$('.lp-vid[data-lv], .yv[data-yv]').forEach(b => {
    const id = b.dataset.lv || b.dataset.yv;
    const x = findVid(id);
    if (!x) return;
    const cs = cardStatus(x), s = b.querySelector('.lv-s'), p = b.querySelector('.lv-p');
    if (s && s.textContent !== cs.text) s.textContent = cs.text;
    if (p) { p.hidden = cs.pct == null; p.firstChild.style.width = (cs.pct || 0) + '%'; }
  });
  const bar = $('#lfBar');
  if (!bar) return;
  const v = listenVideo();
  const fv = fetchView(v) || { state: 'idle', pct: 0, step: 0, text: L('点「获取文稿」，软件会在后台读取这个视频的文稿（不会打开窗口），大约 2 秒。', 'Click "Get transcript" and the app reads this video\'s transcript in the background (no window opens), about 2 s.') };
  bar.style.width = fv.pct + '%';
  bar.parentNode.classList.toggle('fail', fv.state === 'failed');
  $('#lfPct').textContent = fv.state === 'failed' ? L('没取到', 'Failed') : fv.state === 'idle' ? '' : fv.pct + '%';
  $('#lfText').textContent = fv.text;
  $$('#lfSteps [data-st]').forEach(sp => { const n = +sp.dataset.st; sp.className = n < fv.step ? 'done' : n === fv.step ? 'on' : ''; });
  const act = $('#lfAct');
  act.hidden = !(fv.state === 'failed' || fv.state === 'idle' || (fv.state === 'running' && fv.e > 25));
  const label = fv.state === 'idle' ? L('获取文稿', 'Get transcript') : L('重新获取', 'Try again');
  if (act.dataset.l !== label) { act.dataset.l = label; $('#lFetch').innerHTML = ic('download', 15) + label; }
}
// 手动复制粘贴文稿的说明和输入框（取不到文稿时用）
function manualHtml() {
  return `<details class="lp-manual"><summary>${L('或者手动复制粘贴', 'Or paste it yourself')}</summary>
      <ol class="lp-steps" style="margin-top:14px">
        <li>${L('在 YouTube 视频下方的简介里点「...更多」，往下找到「转写文稿」，点「显示转写文稿」。', 'On YouTube, click "...more" in the description under the video, scroll down and click "Show transcript".')}</li>
        <li>${L('右边会出现带时间的文稿。点第一句的开头，滚到最后，按住 Shift 点最后一句的末尾，再按 Ctrl + C 复制。', 'The transcript with timestamps appears on the right. Click at the start of the first line, scroll to the end, Shift-click the end of the last line, then press Ctrl + C.')}</li>
        <li>${L('回到这里，在下面的框里按 Ctrl + V 粘贴，会自动分好句子。', 'Come back here and press Ctrl + V in the box below. It is split into sentences automatically.')}</li>
      </ol>
      <textarea id="lText" rows="7" placeholder="${L('把转录稿粘贴到这里。带时间（比如 0:08）的文稿，每一句都能播放原声。', 'Paste the transcript here. With timestamps (like 0:08), every sentence can play the original audio.')}"></textarea>
      <div class="actions"><button class="btn dark" id="lMake">${ic('check', 16, 1.8)}${L('生成句子', 'Make sentences')}</button><span class="hint">${L('没有时间的文稿也能用，只是改成电脑朗读。', 'Transcripts without timestamps work too; the computer reads them aloud instead.')}</span></div>
    </details>`;
}
// 字幕还在准备时，播放器旁边那一块：进度条 + 「可以先播放」
function waitCardHtml() {
  return `<div class="lp-wait">
      <div class="sec-h"><h2>${L('正在准备字幕', 'Getting the subtitles')}</h2><span class="lf-pct" id="lfPct"></span></div>
      <div class="lf-bar"><i id="lfBar"></i></div>
      <div class="lf-steps" id="lfSteps"><span data-st="1">${L('打开视频', 'Open video')}</span><span data-st="2">${L('读取文稿', 'Read transcript')}</span><span data-st="3">${L('整理句子', 'Split sentences')}</span></div>
      <p class="lf-text" id="lfText"></p>
      <p class="hint lp-wait-tip">${L('不用等：可以先点画面开始播放。字幕一到就自动接上，从正在放的那一句开始一句一句听。', "No need to wait: click the video to start playing. When the subtitles arrive, they pick up from the sentence that's playing.")}</p>
      <div class="actions" id="lfAct" hidden><button class="btn dark" id="lFetch"></button></div>
    </div>`;
}
// 等字幕时开着的精听页（播放器可能正在放）：字幕到了直接接上，不重画页面、不重新加载播放器
function upgradeListen() {
  const v = listenVideo(), it = v && S.listen.v[v.id], card = $('#lCard');
  if (!it || !card || listenUI.waitingFor !== v.id) { render(); return; }
  listenUI.waitingFor = null;
  listenUI.show = false;
  delete it.pre; delete it.preAt;
  let t = null;
  try { if (yt.player && yt.ready) t = yt.player.getCurrentTime(); } catch (e) { t = null; }
  if (it.timed && t != null && t > 1.5) it.pos = sentAt(it.sents, t);   // 已经放了一会儿：从正在放的那一句接上
  const m = $('#lManual');
  if (m) m.remove();
  $$('[data-need-tx]').forEach(x => { x.hidden = false; });
  save();
  updListen();
  if (ytPlaying()) followPlayer();   // 正在放：放完这一句自动停，和平常一样
}
const yt = { loading: null, player: null, ready: false, err: null, timer: null, tok: 0 };
const YT_ERR = {
  2: '视频地址有误', 5: '播放器出错了', 100: '这个视频不存在或已经被删除',
  101: '视频作者不允许在别的地方播放', 150: '视频作者不允许在别的地方播放',
  153: '需要从桌面的「英语教练」图标打开软件，才能播放原声'
};
const YT_ERR_EN = { 2: 'The video address is wrong', 5: 'The player hit an error', 100: 'This video does not exist or was removed',
  101: 'The owner does not allow playing this video elsewhere', 150: 'The owner does not allow playing this video elsewhere',
  153: 'Open the app from its desktop icon to play the original audio' };
const ytErr = c => (EN() ? YT_ERR_EN[c] : YT_ERR[c]);
const fmtT = sec => {
  sec = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};
function ytIdOf(v) {
  if (!v || isLocal(v)) return null;
  if (!v.custom && /^[\w-]{11}$/.test(v.id)) return v.id;
  const m = String(v.url || '').match(/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : null;
}
function ytUrl(v, sec) {
  const id = ytIdOf(v);
  return id ? `https://www.youtube.com/watch?v=${id}${sec != null ? `&t=${Math.floor(sec)}s` : ''}` : (v.url || '#');
}
// 从软件打开的 YouTube 网址末尾加 #ec：文稿助手小插件看到它，就会自动把文稿送回来
const watchUrl = (v, sec) => (ytIdOf(v) ? ytUrl(v, sec) + '#ec' : (v.url || '#'));
function listenVideo() {
  const vids = allVideos();
  let v = vids.find(x => x.id === S.listen.cur);
  if (!v) {
    const plan = DAYS.find(d => d.date === dayKey());
    v = (plan && vids.find(x => x.id === plan.video)) || vids[0] || null;
  }
  return v;
}

/* 把从 YouTube 复制来的转录稿分成一句一句，并算出每句的开始和结束时间 */
const KEEP_UP = new Set(['AI', 'U.S', 'UK', 'U.K', 'EU', 'UN', 'CEO', 'CFO', 'CTO', 'GDP', 'IPO', 'CNBC', 'BBC', 'CNA', 'NASA', 'SEC', 'FCC', 'ETF', 'IMF', 'OK', 'TV', 'NYSE', 'AMD', 'IBM', 'HSBC', 'MUFG', 'ASEAN', 'SEZ', 'MRT', 'ESG', 'IEA', 'OPEC', 'LNG', 'EV', 'GPU', 'CPU', 'JB']);
function sentenceCase(t) {
  return t.toLowerCase()
    .replace(/[a-z][a-z'.&-]*/g, w => (KEEP_UP.has(w.toUpperCase().replace(/\.$/, '')) ? w.toUpperCase() : w))
    .replace(/(^|(?<!\b(?:U\.S|U\.K|U\.N|mr|mrs|ms|dr|prof|st|vs|e\.g|i\.e|a\.m|p\.m))[.!?]\s+)([a-z])/gi, (m, a, b) => a + b.toUpperCase())
    .replace(/\bi\b/g, 'I');
}
const cleanCap = t => t
  .replace(/\[[^\]]{0,40}\]/g, ' ')
  .replace(/\((?:music|applause|laughter|inaudible|crosstalk)\)/gi, ' ')
  .replace(/[♪♫]/g, ' ')
  .replace(/>>+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();
const ABBR = /(?:^|[\s(])(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|Inc|Ltd|Co|Corp|No|Gov|Sen|Rep|Gen|Lt|Col|Mt|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|e\.g|i\.e|U\.S|U\.K|U\.N|a\.m|p\.m|[A-Z])\.$/;
function splitSentences(full) {
  const out = [];
  const re = /[.!?。！？]+["'”’)\]]*(?=\s|$)/g;
  let st = 0, m;
  while ((m = re.exec(full))) {
    const end = m.index + m[0].length;
    if (m[0][0] === '.' && ABBR.test(full.slice(Math.max(st, m.index - 6), m.index + 1))) continue;
    const after = full.slice(end).trimStart();
    if (after && /^[a-z]/.test(after)) continue;
    out.push([st, end]);
    st = end;
  }
  if (st < full.length) out.push([st, full.length]);
  return out;
}
const wordCount = s => s.trim().split(/\s+/).filter(Boolean).length;
// 按完整的句子分句：一句话说完（句号、问号、感叹号）才断开。
// 只有特别长的句子（超过 50 个词，多半是口语里一口气说下来的）才分开，而且只在真正的停顿处分：
// 逗号、分号、冒号、破折号后面，最好是 and / but / so 这类开头的分句前；找不到自然的停顿就保留整句。
function splitLong(full, a, b, max = 50) {
  const text = full.slice(a, b);
  const n = wordCount(text);
  if (n <= max) return [[a, b]];
  const mid = text.length / 2;
  const cands = [];
  let m;
  const rx = /[,;:]\s+|\s[—–]\s/g;
  while ((m = rx.exec(text))) {
    const p = /^[,;:]/.test(m[0]) ? m.index + 1 : m.index + m[0].length - 1;
    const left = wordCount(text.slice(0, p));
    if (left < 8 || n - left < 8) continue;
    const strong = /^[;:—–]/.test(m[0].trim()) || /^\s*(and|but|so|because|while|although|though|then|now|well|meanwhile|however)\b/i.test(text.slice(m.index + m[0].length));
    // 普通逗号（比如 "secure, transparent and ..." 这种并列）多半不是停顿：只有超过 70 个词的超长句才考虑
    if (!strong && n <= 70) continue;
    cands.push({ p, d: Math.abs(p - mid) - (strong ? text.length * 0.15 : 0) });
  }
  if (!cands.length && n > 80) {
    // 实在太长又没有标点：在 and / but / so 前面分开
    const rx2 = /\s(?=(?:and|but|so)\s)/g;
    while ((m = rx2.exec(text))) {
      const left = wordCount(text.slice(0, m.index));
      if (left >= 10 && n - left >= 10) cands.push({ p: m.index, d: Math.abs(m.index - mid) });
    }
  }
  if (!cands.length) return [[a, b]];
  cands.sort((x, y) => x.d - y.d);
  const best = cands[0].p;
  return splitLong(full, a, a + best, max).concat(splitLong(full, a + best, b, max));
}
function mergeShort(full, ranges) {
  const wc = r => wordCount(full.slice(r[0], r[1]));
  const out = [];
  for (let i = 0; i < ranges.length; i++) {
    const r = ranges[i];
    if (wc(r) < 3) {
      // 很短的句子（比如 "Yeah."）并到前一句；前面没有就并到后一句
      if (out.length && wc(out[out.length - 1]) + wc(r) <= 30) { out[out.length - 1] = [out[out.length - 1][0], r[1]]; continue; }
      if (i + 1 < ranges.length && wc(r) + wc(ranges[i + 1]) <= 30) { ranges[i + 1] = [r[0], ranges[i + 1][1]]; continue; }
    }
    out.push(r);
  }
  return out;
}
// 算句子时间时，句号 / 问号后面的停顿算作多说了几个字母，逗号后面的停顿短一些
const PAUSE_STOP = 9, PAUSE_COMMA = 3;
function parseTranscript(raw) {
  // 时间可能带小数（后台取的文稿：0:11.34，准到百分之一秒）；手动粘贴的只到秒（0:11）
  const TS = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2}(?:\.\d{1,3})?)$/;
  const TS_LEAD = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\s+(.+)$/;
  const DUR = /^(?:\d+\s*(?:小时|分钟|秒钟|秒|hours?|minutes?|seconds?)[,，\s]*)+$/i;
  const CHAP = /^(?:第\s*\d+\s*章|chapter\s+\d+)\s*[:：]/i;
  const UI = /^(?:转写文稿|搜索转写内容|在此视频中|时间轴|章节|显示转写文稿|同步到视频时间|transcript|search transcript|search in video|in this video|chapters|timeline|show transcript|sync to video time)$/i;
  const toSec = m => (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + parseFloat(m[3]);
  const segs = [];
  let t = null, timed = false;
  raw.replace(/\r/g, '').split('\n').forEach(line => {
    const ln = line.replace(/ /g, ' ').trim();
    if (!ln) return;
    let m = ln.match(TS);
    if (m) { t = toSec(m); timed = true; return; }
    if (DUR.test(ln) || CHAP.test(ln) || UI.test(ln)) return;
    let text = ln;
    m = ln.match(TS_LEAD);
    if (m) { t = toSec(m); timed = true; text = m[4]; }
    text = cleanCap(text);
    if (!text) return;
    const last = segs[segs.length - 1];
    if (last && t !== null && last.t === t) last.text += ' ' + text;
    else segs.push({ t, text });
  });
  if (!segs.length) return { sents: [], timed: false };
  // 全大写的字幕（有些电视台是这样）改成正常大小写，读起来轻松一些
  const letters = segs.map(g => g.text).join(' ').replace(/[^A-Za-z]/g, '');
  if (letters.length > 40 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.85) segs.forEach(g => { g.text = sentenceCase(g.text); });
  if (timed) { let last = 0; segs.forEach(g => { if (g.t == null || g.t < last) g.t = last; last = g.t; }); }
  // 准确的时间：大部分段落的时间带小数
  const prec = timed && segs.filter(g => Math.abs(g.t - Math.round(g.t)) > 0.004).length >= segs.length * 0.3;
  // 拼成一整段，记下每一段文字的位置和时间
  let full = '';
  const marks = [];
  segs.forEach((g, i) => {
    let e = null;
    if (timed) {
      for (let j = i + 1; j < segs.length; j++) if (segs[j].t > g.t) { e = segs[j].t; break; }
      // 下一段要隔很久才出现（中间是音乐或别的语言）时，按字数估计这一段说完的时间
      const cap = wordCount(g.text) * 0.55 + 1;
      if (e == null || e - g.t > cap) e = g.t + cap;
    }
    if (full) full += ' ';
    const a = full.length, ps = [];
    let pm, w = 0;
    const rxp = /[.!?。！？]+["'”’)\]]*(?=\s|$)|[,;:](?=\s|$)/g;
    while ((pm = rxp.exec(g.text))) { const k = /[,;:]/.test(pm[0][0]) ? PAUSE_COMMA : PAUSE_STOP; ps.push([a + pm.index + pm[0].length, k]); w += k; }
    marks.push({ a, b: a + g.text.length, s: g.t, e, ps, V: g.text.length + w });
    full += g.text;
  });
  // 查某个位置的时间：句子是从前往后算的，位置只会越来越大，所以接着上次的地方往后找（很长的文稿也很快）
  let mk = 0;
  const timeAt = pos => {
    while (mk > 0 && pos <= marks[mk - 1].b) mk--;
    while (mk < marks.length - 1 && pos > marks[mk].b) mk++;
    const k = marks[mk];
    // 位置换算成「说到这里用了多少」：字数，加上前面已经停顿过的地方（句号后停得久一点，逗号后短一点）
    let x = pos - k.a;
    for (const [pp, w] of k.ps) if (pp < pos) x += w;
    const f = Math.min(1, Math.max(0, x / Math.max(1, k.V)));
    return k.s + (k.e - k.s) * f;
  };
  let ranges;
  const punct = (full.match(/[.!?。！？]/g) || []).length;
  // 几乎没有标点 = YouTube 自动生成的字幕（机器听写，可能有听错的词）
  const auto = timed && punct * 40 < wordCount(full);
  if (auto) {
    // 没有标点的自动字幕：按时间段凑成 9 个词左右的短句
    ranges = [];
    let a = null, n = 0;
    marks.forEach((x, i) => {
      if (a == null) a = x.a;
      n += wordCount(full.slice(x.a, x.b));
      if (n >= 14 || i === marks.length - 1) { ranges.push([a, x.b]); a = null; n = 0; }
    });
  } else {
    ranges = splitSentences(full);
  }
  ranges = mergeShort(full, ranges.flatMap(([a, b]) => splitLong(full, a, b)));
  const r2 = x => Math.round(x * 100) / 100;
  const sents = [];
  ranges.forEach(([a, b]) => {
    while (a < b && /\s/.test(full[a])) a++;
    while (b > a && /\s/.test(full[b - 1])) b--;
    const text = full.slice(a, b);
    if (b - a < 2 || !/[A-Za-z0-9]/.test(text)) return;
    if (!timed) { sents.push({ s: null, e: null, t: text }); return; }
    const s = r2(timeAt(a));
    let e = r2(timeAt(b));
    if (e - s < 0.8) e = r2(s + 0.8);
    sents.push({ s, e, t: text });
  });
  return { sents, timed, auto, prec };
}

/* YouTube 播放器（只在精听页面用） */
function loadYTApi() {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (yt.loading) return yt.loading;
  yt.loading = new Promise((res, rej) => {
    window.onYouTubeIframeAPIReady = () => res();
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { s.remove(); rej(new Error('load')); };
    document.head.appendChild(s);
    setTimeout(() => rej(new Error('timeout')), 20000);
  }).catch(e => { yt.loading = null; throw e; });
  return yt.loading;
}
// reload：在提示下面加一个「重新加载」按钮（播放器临时出错、网络断了的时候用）
function lMsg(text, reload) {
  const m = $('#lMsg');
  if (!m) return;
  m.hidden = !text;
  m.innerHTML = text ? `<div>${esc(text)}${reload ? `<button class="btn sm" id="lReload">${ic('rotate', 15)}${L('重新加载', 'Reload')}</button>` : ''}</div>` : '';
  const b = $('#lReload');
  if (b) b.onclick = e => { e.stopPropagation(); reloadPlayer(); };
}
// 重新打开播放器，从出错的那一句接着放
function reloadPlayer() {
  const v = listenVideo(), it = v && S.listen.v[v.id];
  if (!v) return;
  listenUI.heard = null;
  listenUI.autoplayPos = it && it.timed ? it.pos : null;
  setupPlayer(v);
}
function destroyPlayer() {
  creditPartial();   // 离开精听页：正在听的那一句听了 80% 以上也算
  yt.tok++;
  clearInterval(yt.timer);
  yt.timer = null;
  if (yt.player) { try { yt.player.destroy(); } catch (e) { /* 忽略 */ } }
  yt.player = null;
  yt.ready = false;
  yt.err = null;
}
async function setupPlayer(v) {
  destroyPlayer();
  const tok = yt.tok;
  const it = v && S.listen.v[v.id];
  // 还没有字幕：只有「先放出播放器、字幕到了再接上」的那种页面才开播放器
  if (!it && !(v && listenUI.waitingFor === v.id && $('#ytHost'))) return;
  if (isLocal(v)) { setupLocalPlayer(v, tok); return; }
  const id = ytIdOf(v);
  if (it && !it.timed) { lMsg(L('这份文稿没有时间，没法播放原声。可以用「电脑慢速朗读」，或者打开 YouTube 对照着听。', 'This transcript has no timestamps, so the original audio cannot play. Use "Read slowly", or open YouTube and listen along.')); return; }
  if (!id) { lMsg(L('这个链接不是 YouTube 视频，没法在这里播放原声。可以用「电脑慢速朗读」。', 'This link is not a YouTube video, so the original audio cannot play here. Use "Read slowly" instead.')); return; }
  if (location.protocol === 'file:') { lMsg(ytErr(153) + L('。现在可以先用「电脑慢速朗读」。', '. For now you can use "Read slowly".')); return; }
  lMsg(L('播放器加载中……', 'Loading the player…'));
  try { await loadYTApi(); }
  catch (e) { if (tok === yt.tok) lMsg(L('播放器没加载出来，请检查网络，再点「重新加载」。也可以先用「电脑慢速朗读」。', 'The player did not load. Check your connection, then reload, or use "Read slowly" for now.'), true); return; }
  const host = $('#ytHost');
  if (tok !== yt.tok || !host || current !== 'listen') return;
  yt.player = new YT.Player(host, {
    videoId: id, width: '100%', height: '100%',
    // controls: 0 不要 YouTube 自己的控制条（用软件的按钮）；画面上下多出来的部分被裁掉，标题栏和「更多视频」就看不到了
    playerVars: { playsinline: 1, controls: 0, rel: 0, cc_load_policy: 0, iv_load_policy: 3, fs: 0, disablekb: 1 },
    events: {
      onReady: () => {
        if (tok !== yt.tok) return; yt.ready = true; lMsg(''); ytRate(); paintSeek();
        // 从收藏夹点「去精听这一句」过来的：直接放这一句（字幕开着）
        if (listenUI.autoplayPos != null) { const p = listenUI.autoplayPos; listenUI.autoplayPos = null; playSent(p); }
      },
      onError: e => {
        if (tok !== yt.tok) return;
        yt.err = e.data;
        clearInterval(yt.timer);
        yt.timer = null;
        // 视频删掉了、作者不让嵌入、地址不对：重新加载也没用；其它的是临时的，给一个「重新加载」
        const gone = [2, 100, 101, 150].includes(e.data);
        lMsg((ytErr(e.data) || L(`播放器出错了（代码 ${e.data}）`, `Player error (code ${e.data})`)) + L('。可以先用「电脑慢速朗读」。', '. You can use "Read slowly" for now.'), !gone);
      },
      onStateChange: e => { if (e.data === 1) { hideCaptions(); const pp = $('#lPoster'); if (pp) pp.remove(); followPlayer(); } }
    }
  });
}
function hideCaptions() {
  // 字幕由我们自己控制，YouTube 自带的字幕先关掉
  try { yt.player.unloadModule('captions'); } catch (e) { /* 忽略 */ }
  try { yt.player.unloadModule('cc'); } catch (e) { /* 忽略 */ }
}
function ytRate() { if (yt.player && yt.ready) { try { yt.player.setPlaybackRate(listenUI.rate); } catch (e) { /* 忽略 */ } } }
// 暂停
function ytPause() {
  clearInterval(yt.timer);
  yt.timer = null;
  if (!yt.player || !yt.ready || yt.err) return;
  try { yt.player.pauseVideo(); } catch (e) { /* 忽略 */ }
}
// 以前取的 YouTube 文稿上的时间只精确到秒，所以句子的结尾要多留一点：
// 单独放一句（再播放一遍、点某一句、上一句）多留 0.9 秒，免得切掉最后一个词；
// 连续往下听（继续、视频自带的播放键）只多留 0.3 秒，下一句从停下的地方接着放，不重复也不漏。
// 停顿点宁晚勿早：确保说话人把这句话说完才停（继续时从停下的地方接着放，不会重复）
const PAD_FULL = 1.0, PAD_FLOW = 0.6;
// 我的视频：每句的时间是听写时按单词算出来的，准到零点几秒，不用多留那么久；下一句马上就来的，停在它开口之前
// 准确时间的 YouTube 文稿（prec）：停在这一句和下一句之间的停顿里（停顿的六成处），至少多留 0.12 秒、最多 0.45 秒，
// 这样不会把下一句的开头也放出来
function stopTime(v, sents, i, pad) {
  const e = sents[i].e, nx = sents[i + 1];
  if (isLocal(v)) return Math.max(e + 0.1, Math.min(e + 0.4, nx ? nx.s - 0.05 : e + 0.4));
  const it = S.listen.v[v.id];
  if (!(it && it.prec)) return e + pad;
  if (!nx || nx.s == null) return e + 0.6;
  return e + Math.max(0.12, Math.min(0.45, Math.max(0, nx.s - e) * 0.6 + 0.08));
}
// 从哪里开始放一句：提前一点点，但不早于上一句停下的地方（免得听到上一句的结尾）
function leadIn(v, sents, i) {
  const s = sents[i].s, it = S.listen.v[v.id];
  if (isLocal(v)) return Math.max(0, Math.min(s, Math.max(s - 0.25, i ? sents[i - 1].e : 0)));
  if (!(it && it.prec)) return Math.max(0, s - 0.3);
  return Math.max(0, Math.min(s, Math.max(s - 0.25, i ? stopTime(v, sents, i - 1, PAD_FLOW) : 0)));
}
// 一句正在放：记下放到了哪里。换到别的句子时，先结算上一句
function trackHeard(v, idx, t) {
  const it = v && S.listen.v[v.id], s = it && it.sents[idx];
  if (!s || s.s == null) return;
  const tr = listenUI.track;
  if (tr && (tr.vid !== v.id || tr.idx !== idx)) creditPartial();
  if (!listenUI.track) listenUI.track = { vid: v.id, idx, s: s.s, e: s.e != null ? s.e : s.s + 3, maxT: t };
  else listenUI.track.maxT = Math.max(listenUI.track.maxT, t);
}
// 没放完就跳走（下一句、上一句、拖进度条、点别的句子、离开精听页）：这一句听到了 80% 以上，也算练过一句
function creditPartial() {
  const tr = listenUI.track;
  listenUI.track = null;
  if (!tr) return;
  if ((tr.maxT - tr.s) / Math.max(0.5, tr.e - tr.s) >= 0.8) {
    const v = allVideos().find(x => x.id === tr.vid);
    if (v) notePractised(v, tr.idx);
  }
}
function playSent(i, seamless) {
  creditPartial();   // 先结算正在听的那一句
  const v = listenVideo(), it = v && S.listen.v[v.id], s = it && it.sents[i];
  if (!s) return;
  if (s.s == null || !yt.player || yt.err) { ytPause(); speak(s.t, Math.min(0.95, listenUI.rate)); listenUI.heard = i; notePractised(v, i); return; }
  if (!yt.ready) { toast(L('播放器还在加载，稍等一下再点', 'The player is still loading; try again in a moment')); return; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  ytRate();
  if (seamless) {
    let t = null;
    try { t = yt.player.getCurrentTime(); } catch (e) { t = null; }
    // 刚在上一句结尾停下：不往回退，直接从停下的地方接着放
    if (t != null && t >= s.s - 1.2 && t <= s.s + 1.5 && t < s.e - 0.3) {
      watchSentence(i, null, PAD_FLOW);
      yt.player.playVideo();
      return;
    }
  }
  const start = leadIn(v, it.sents, i);
  yt.player.seekTo(start, true);
  watchSentence(i, start, seamless ? PAD_FLOW : PAD_FULL);
  yt.player.playVideo();
}
// 时间 t 落在第几句
function sentAt(sents, t) {
  let i = 0;
  for (let k = 0; k < sents.length; k++) {
    if (sents[k].s == null) continue;
    if (sents[k].s <= t + 0.2) i = k; else break;
  }
  return i;
}
// 放到第 i 句结束（多留一点点，免得最后一个词被切掉）就自动暂停，等你点「继续」。
// start 不为空表示刚跳过去，要等播放器真的到了那里才开始算。
function watchSentence(i, start, pad = PAD_FULL) {
  const v = listenVideo(), it = v && S.listen.v[v.id];
  if (!it || !it.sents[i]) return;
  clearInterval(yt.timer);
  let idx = i, stopAt = stopTime(v, it.sents, i, pad), armed = start == null;
  const t0 = Date.now();
  yt.timer = setInterval(() => {
    let t;
    try { t = yt.player.getCurrentTime(); } catch (e) { clearInterval(yt.timer); yt.timer = null; return; }
    if (!armed) {
      if (t >= start - 0.6 && t < stopAt) armed = true;
      else if (Date.now() - t0 > 5000) { clearInterval(yt.timer); yt.timer = null; }
      return;
    }
    if (t < it.sents[idx].s - 1.5 || t > stopAt + 1.5) {
      // 在视频里拖了进度条：跟着换到那一句
      idx = sentAt(it.sents, t);
      stopAt = stopTime(v, it.sents, idx, pad);
      if (it.pos !== idx) { it.pos = idx; listenUI.show = false; save(); updListen(); }
      return;
    }
    trackHeard(v, idx, t);   // 记下这一句听到了哪里（没放完就跳走时，听了 80% 以上也算练过）
    if (t >= stopAt) {
      clearInterval(yt.timer);
      yt.timer = null;
      listenUI.heard = idx;
      listenUI.track = null;
      notePractised(listenVideo(), idx);   // 句子统计：这一句练过了
      try { yt.player.pauseVideo(); } catch (e) { /* 忽略 */ }
    }
  }, 50);
}
// 直接点了视频里的播放键：找到正在读的那一句，读完同样自动暂停
function followPlayer() {
  const v = listenVideo(), it = v && S.listen.v[v.id];
  if (!it || !it.timed || !yt.player || yt.timer) return;
  let t;
  try { t = yt.player.getCurrentTime(); } catch (e) { return; }
  const idx = sentAt(it.sents, t);
  if (it.pos !== idx) { it.pos = idx; listenUI.show = false; save(); updListen(); }
  // 从现在的位置接着放（不往回退，免得重复上一句的结尾），读完这一句自动停
  watchSentence(idx, null, PAD_FLOW);
}
/* 视频进度条：显示放到哪里了；拖动或点一下，跳到那个时间所在的那一句，从这一句开头放（读完自动停） */
function seekInfo() {
  const v = listenVideo(), it = v && S.listen.v[v.id];
  if (!it || !it.timed || !it.sents.length) return null;
  const last = it.sents[it.sents.length - 1];
  let dur = 0, t = null, st = -1;
  if (yt.player && yt.ready && !yt.err) {
    try { dur = yt.player.getDuration() || 0; st = yt.player.getPlayerState(); t = yt.player.getCurrentTime(); } catch (e) { /* 忽略 */ }
  }
  if (!dur) dur = Math.max(last.e || 0, last.s || 0) + 1;
  // 还没开始放：停在现在这一句的开头
  if (t == null || st === -1 || st === 5) t = (it.sents[it.pos] && it.sents[it.pos].s) || 0;
  // 刚跳过去、播放器还没跟上：先显示要去的地方，免得进度条往回闪一下
  const h = listenUI.seekHint;
  if (h && Date.now() < h.until && Math.abs(t - h.t) > 1.5) t = h.t;
  return { it, t, dur };
}
function paintSeek(tDrag) {
  const tr = $('#lTrack');
  if (!tr || (listenUI.seekDrag && tDrag == null)) return;
  const si = seekInfo();
  if (!si) return;
  const t = tDrag != null ? tDrag : si.t;
  tr.style.setProperty('--p', (Math.max(0, Math.min(1, t / si.dur)) * 100).toFixed(2) + '%');
  const cur = $('#lSeekCur'), du = $('#lSeekDur'), tip = $('#lSeekTip');
  if (cur) cur.textContent = fmtT(t);
  if (du) du.textContent = fmtT(si.dur);
  // 拖动时圆点上方浮一个小标签：松手会跳到第几句
  if (tip && tDrag != null) tip.textContent = L(`第 ${sentAt(si.it.sents, t) + 1} 句 · ${fmtT(t)}`, `Sentence ${sentAt(si.it.sents, t) + 1} · ${fmtT(t)}`);
}
function seekStart(e) {
  const si = seekInfo();
  if (!si || e.button !== 0) return;
  e.preventDefault();
  const at = ev => {
    const tr = $('#lTrack');
    if (!tr) return null;
    const r = tr.getBoundingClientRect();
    return Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * si.dur;
  };
  let t = at(e);
  listenUI.seekDrag = true;
  $('#lTrack').classList.add('drag');
  paintSeek(t);
  const move = ev => { const x = at(ev); if (x != null) { t = x; paintSeek(t); } };
  const up = ev => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', up);
    listenUI.seekDrag = false;
    const tr = $('#lTrack');
    if (tr) tr.classList.remove('drag');
    if (ev.type === 'pointercancel' || t == null) { paintSeek(); return; }
    const idx = sentAt(si.it.sents, t), s0 = si.it.sents[idx];
    listenUI.seekHint = { t: s0 && s0.s != null ? s0.s : t, until: Date.now() + 1500 };
    listenUI.heard = null;
    listenGo(idx, true);
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
}
function updListen() {
  const v = listenVideo(), it = v && S.listen.v[v.id], card = $('#lCard');
  if (!it || !card) return;
  const n = it.sents.length;
  if (!(it.pos >= 0 && it.pos < n)) it.pos = 0;
  const s = it.sents[it.pos], hard = !!it.hard[it.pos], show = listenUI.show, far = farOf(it);
  if (!show || listenUI.cardPos !== it.pos) closeWordPop();   // 换了句子、或者字幕藏起来了：查词的小框也关上
  listenUI.cardPos = it.pos;
  card.innerHTML = `
    <div class="lp-meta"><b>${it.pos + 1}</b><span>/ ${n} ${L('句', 'sentences')}</span><span>${s.s != null ? fmtT(s.s) : L('电脑朗读', 'Read aloud')}</span>${hard ? `<span class="tag">${L('难句', 'Hard')}</span>` : ''}${looksAuto(it) ? `<span class="tag auto" title="${isLocal(v) ? L('这个视频没有英文字幕，文字是电脑听写出来的：可能有听错的词。拿不准的地方，按 ↑ 再听一遍原声', 'This video has no English subtitles; the text was transcribed by your computer, so some words may be wrong. When unsure, press ↑ to hear it again') : L('这个视频只有 YouTube 自动生成的英文字幕（机器听写）：可能有听错的词、没有标点。拿不准的地方，按 ↑ 再听一遍原声', 'This video only has auto-generated English subtitles (machine transcription): some words may be wrong and punctuation is missing. When unsure, press ↑ to hear it again')}">${isLocal(v) ? L('电脑听写 · 可能有听错的词', 'Transcribed · may have errors') : L('自动字幕 · 可能有听错的词', 'Auto subtitles · may have errors')}</span>` : ''}</div>
    <div class="lp-sent ${show ? '' : 'hide'}"><div class="tx" ${show ? `title="${L('点单词看中文意思；用鼠标划选几个词可以查短语', 'Click a word for its Chinese meaning; select a few words to look up a phrase')}"` : ''}>${show ? wordSpans(s.t) : esc(s.t)}</div>${show ? '' : `<div class="lp-ph">${L('字幕已隐藏 · 先认真听两三遍', 'Subtitles hidden · listen two or three times first')}</div>`}</div>
    <div class="lp-main">
      <button class="btn" data-la="replay" title="${L('快捷键 ↑', 'Shortcut ↑')}">${ic('rotate', 16)}${L('再播放一遍', 'Replay')}</button>
      <button class="btn" data-la="subs" title="${L('快捷键 ↓', 'Shortcut ↓')}">${ic('subs', 16)}${show ? L('隐藏字幕', 'Hide subtitles') : L('显示字幕', 'Show subtitles')}</button>
      <button class="btn dark" data-la="cont">${L('继续', 'Continue')}${ic('play', 16)}</button>
    </div>
    <div class="lp-sub">
      <span class="lbl">${L('速度', 'Speed')}</span>
      <div class="chips">${[0.5, 0.75, 1].map(r => `<button class="chip ${listenUI.rate === r ? 'on' : ''}" data-lr="${r}">${r}×</button>`).join('')}</div>
      <button class="btn sm plain" data-la="tts" title="${L('用电脑的声音慢慢读这一句', 'Have the computer read this sentence slowly')}">${ic('volume', 15)}${L('慢速朗读', 'Read slowly')}</button>
      <button class="btn sm plain" data-la="hard">${ic('bookmark', 15)}${hard ? L('取消难句', 'Unmark hard') : L('存为难句', 'Mark as hard')}</button>
      ${isLocal(v) && it.band ? `<button class="btn sm plain" data-la="cover" title="${L('视频画面里原来印着的字幕', 'The subtitles printed in the picture')}">${ic('subs', 15)}${coverOn() ? L('显示画面字幕', 'Show picture subtitles') : L('遮住画面字幕', 'Cover picture subtitles')}</button>` : ''}
    </div>
    <div class="lp-nav">
      <button class="btn sm" data-la="prev">${ic('left', 15)}${L('上一句', 'Previous')}</button>
      <span class="lp-kn"></span>
      <button class="btn sm" data-la="next">${L('下一句', 'Next')}${ic('right', 15)}</button>
    </div>
    ${it.timed && (ytIdOf(v) || isLocal(v)) ? `<div class="lp-seek">
      <span class="t" id="lSeekCur">${fmtT(s.s)}</span>
      <div class="lp-track" id="lTrack" title="${L('拖动或点一下：跳到那里的那一句，从这句开头放', 'Drag or click to jump to that sentence and play it from the start')}"><i class="fill"></i><i class="knob"></i><i class="tip" id="lSeekTip"></i></div>
      <span class="t" id="lSeekDur"></span>
    </div>` : ''}`;
  paintSeek();
  paintList();
  const op = $('#lOpen');
  if (op) op.href = watchUrl(v, s.s);
}
/* 「全部句子」列表：很长的视频有上千句（最长的一万多句），一次全画出来，每换一句都要卡一下。
   所以先只画现在这一句前后的一段（前 40 句、后 80 句），往下 / 往上滑到头时再接着画；
   换句子时只改有变化的几行（原来那一句、现在这一句、刚听过的、难句标记变了的），其他行不动。 */
const LW_BEFORE = 40, LW_AFTER = 80, LW_STEP = 120;
function lrowHtml(it, i, far, show) {
  const x = it.sents[i], h = !!it.hard[i], vis = (i <= far && i !== it.pos) || (i === it.pos && show);   // 听过的句子显示出来，还没听到的先模糊
  return `<button class="lrow ${i === it.pos ? 'on' : ''}" data-li="${i}"><span class="ln">${i + 1}</span><span class="lt">${x.s != null ? fmtT(x.s) : ''}</span><span class="lx ${vis ? '' : 'blur'}">${esc(x.t)}</span><span class="lm">${h ? ic('bookmark', 13) : ''}</span></button>`;
}
function paintList() {
  const list = $('#lList'), v = listenVideo(), it = v && S.listen.v[v.id];
  if (!list || !it || !it.sents.length) return;
  const n = it.sents.length, far = farOf(it), show = listenUI.show, pos = it.pos;
  let w = listenUI.lw;
  if (!w || w.el !== list || w.sents !== it.sents || pos < w.a || pos >= w.b || far < w.far) {
    const a = Math.max(0, pos - LW_BEFORE), b = Math.min(n, pos + LW_AFTER);
    let h = '';
    for (let i = a; i < b; i++) h += lrowHtml(it, i, far, show);
    list.innerHTML = h;
    w = listenUI.lw = { el: list, sents: it.sents, a, b, pos, far, show, hard: Object.assign({}, it.hard) };
    list.onscroll = moreRows;
  } else {
    const redo = new Set([w.pos, pos]);
    for (let i = Math.max(w.a, w.far + 1); i <= Math.min(w.b - 1, far); i++) redo.add(i);
    for (const k of new Set(Object.keys(w.hard).concat(Object.keys(it.hard)))) if (!!w.hard[k] !== !!it.hard[k]) redo.add(+k);
    for (const i of redo) {
      if (i < w.a || i >= w.b) continue;
      const el = list.querySelector(`[data-li="${i}"]`);
      if (el) el.outerHTML = lrowHtml(it, i, far, show);
    }
    Object.assign(w, { pos, far, show, hard: Object.assign({}, it.hard) });
  }
  const on = list.querySelector('.lrow.on');
  if (on && (on.offsetTop < list.scrollTop || on.offsetTop > list.scrollTop + list.clientHeight - 50)) list.scrollTop = Math.max(0, on.offsetTop - 120);
}
// 「全部句子」滑到快到底 / 快到顶：接着多画 120 句
function moreRows() {
  const w = listenUI.lw, list = w && w.el, v = listenVideo(), it = v && S.listen.v[v.id];
  if (!list || !list.isConnected || !it || w.sents !== it.sents) return;
  const n = it.sents.length, far = farOf(it), show = listenUI.show;
  if (w.b < n && list.scrollTop + list.clientHeight > list.scrollHeight - 300) {
    const b = Math.min(n, w.b + LW_STEP);
    let h = '';
    for (let i = w.b; i < b; i++) h += lrowHtml(it, i, far, show);
    list.insertAdjacentHTML('beforeend', h);
    w.b = b;
  }
  if (w.a > 0 && list.scrollTop < 300) {
    const a = Math.max(0, w.a - LW_STEP), before = list.scrollHeight;
    let h = '';
    for (let i = a; i < w.a; i++) h += lrowHtml(it, i, far, show);
    list.insertAdjacentHTML('afterbegin', h);
    list.scrollTop += list.scrollHeight - before;   // 上面多了几行：正在看的那几行留在原地
    w.a = a;
  }
}
/* ---------- 点词查中文（有道词典，经过本机小服务器去查） ----------
   字幕显示出来的时候，每个单词都可以点：弹出音标、中文意思、原形；用鼠标划选几个词可以查短语。 */
const dictCache = new Map();
// 一句话 → 每个英文单词包一层 <span class="w">，其他字符原样保留
const wordSpans = t => String(t).split(/([A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z])/).map((p, i) => (i % 2 ? `<span class="w">${esc(p)}</span>` : esc(p))).join('');
async function dictLookup(q) {
  const key = q.toLowerCase();
  if (dictCache.has(key)) return dictCache.get(key);
  const r = await fetch('/__dict?q=' + encodeURIComponent(q), { headers: { 'X-EC': '1' } });
  if (!r.ok) throw new Error('http ' + r.status);
  const d = await r.json();
  const w = (d && d.ec && d.ec.word) || {};
  // 每种词性只留最常用的 3 个意思；「【名】」（人名、地名）这类没用的条目去掉，除非只有它
  let trs = (w.trs || []).map(t => ({ pos: t.pos || '', tran: String(t.tran || '').split(/[；;]/).map(x => x.trim()).filter(Boolean).slice(0, 3).join('；') })).filter(t => t.tran);
  const real = trs.filter(t => !/^【/.test(t.tran));
  if (real.length) trs = real;
  trs = trs.slice(0, 4);
  // 短语、专有名词常常没有词典解释：用网络释义或翻译补上
  let alt = '';
  if (!trs.length) {
    const wt = d && d.web_trans && d.web_trans['web-translation'];
    if (wt && wt[0] && wt[0].trans) alt = wt[0].trans.slice(0, 3).map(x => x.value).filter(Boolean).join('；');
    if (!alt && d && d.fanyi && d.fanyi.tran) alt = d.fanyi.tran;
  }
  // 英文解释：先用柯林斯（给学英语的人写的整句解释），没有就用英英词典；去掉 HTML 和后面附带的中文
  const plain = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const def = [];
  try {
    for (const ce of (d.collins && d.collins.collins_entries) || []) {
      for (const e of (ce.entries && ce.entries.entry) || []) {
        for (const t of e.tran_entry || []) {
          const en = plain(t.tran).split(/[\u4e00-\u9fff]/)[0].trim();
          if (en && def.length < 3) def.push({ pos: ((t.pos_entry && t.pos_entry.pos) || '').toLowerCase(), tran: en });
        }
      }
    }
    if (!def.length) {
      for (const t of (d.ee && d.ee.word && d.ee.word.trs) || []) {
        for (const x of t.tr || []) if (x.tran && def.length < 3) def.push({ pos: t.pos || '', tran: plain(x.tran) });
      }
    }
  } catch (e) { /* 没有就算了 */ }
  // 例句（英文 + 中文翻译），最多 3 句
  const ex = [];
  try {
    for (const p of (d.blng_sents_part && d.blng_sents_part['sentence-pair']) || []) {
      const en = plain(p.sentence || p['sentence-eng']), zh = plain(p['sentence-translation']);
      if (en && ex.length < 3) ex.push({ en, zh });
    }
  } catch (e) { /* 没有就算了 */ }
  const res = { word: w['return-phrase'] || q, us: w.usphone || '', uk: w.ukphone || '', trs, alt, def, ex, proto: w.prototype && w.prototype.toLowerCase() !== key ? w.prototype : '' };
  dictCache.set(key, res);
  return res;
}
function closeWordPop() { const p = $('#wordPop'); if (p) p.remove(); $$('.lp-sent .w.on').forEach(x => x.classList.remove('on')); }
function placeWordPop(pop, rect) {
  const pw = pop.offsetWidth, ph = pop.offsetHeight, m = 10;
  let left = Math.min(Math.max(m, rect.left + rect.width / 2 - pw / 2), window.innerWidth - pw - m);
  let top = rect.bottom + 8;
  if (top + ph > window.innerHeight - m) top = Math.max(m, rect.top - ph - 8);
  pop.style.left = left + 'px'; pop.style.top = top + 'px';
}
async function showWord(q, rect) {
  q = q.replace(/[’]/g, "'").replace(/'s$/i, '').replace(/^[-']+|[-']+$/g, '').trim();
  if (!/^[A-Za-z][A-Za-z' -]{0,60}$/.test(q)) return;
  closeWordPop();
  const pop = document.createElement('div');
  pop.id = 'wordPop'; pop.className = 'wp'; pop.setAttribute('role', 'dialog');
  const head = `<div class="wp-h"><b>${esc(q)}</b><button class="wp-say" title="${L('读一遍', 'Read aloud')}">${ic('volume', 16)}</button><button class="wp-x" title="${L('关上（Esc）', 'Close (Esc)')}">${ic('x', 15, 1.8)}</button></div>`;
  pop.innerHTML = head + `<div class="wp-body muted">${L('正在查……', 'Looking up…')}</div>`;
  document.body.appendChild(pop);
  placeWordPop(pop, rect);
  pop.querySelector('.wp-say').onclick = () => speak(q);
  pop.querySelector('.wp-x').onclick = closeWordPop;
  let res;
  // 句首大写的普通词（As、The…）先按小写查，免得被当成缩写；查不到（人名、地名）再按原样查
  const lc = /^[A-Z][a-z']+$/.test(q) ? q.toLowerCase() : q;
  try { res = await dictLookup(lc); if (lc !== q && !res.trs.length && !res.alt) res = await dictLookup(q); }
  catch (e) { if (pop.isConnected) { pop.querySelector('.wp-body').textContent = L('现在查不了（可能没联网），过一会儿再试', "Can't look it up right now (maybe offline). Try again in a moment."); placeWordPop(pop, rect); } return; }
  if (!pop.isConnected) return;
  const ph = [res.us && `${L('美', 'US')} /${res.us}/`, res.uk && res.uk !== res.us && `${L('英', 'UK')} /${res.uk}/`].filter(Boolean).join(' · ');
  const body = res.trs.length
    ? `<ul class="wp-trs">${res.trs.map(t => `<li>${posEm(t.pos)}${esc(t.tran)}</li>`).join('')}</ul>`
    : res.alt ? `<p class="wp-alt">${esc(res.alt)}</p>` : `<p class="wp-alt muted">${L(`没查到「${esc(q)}」。人名、地名常常查不到；也可能是自动字幕听错了词。`, `No entry for "${esc(q)}". Names and places are often missing, or the auto subtitles may have misheard the word.`)}</p>`;
  pop.innerHTML = `<div class="wp-h"><b>${esc(res.word)}</b>${ph ? `<span class="wp-ph">${esc(ph)}</span>` : ''}<button class="wp-say" title="${L('读一遍', 'Read aloud')}">${ic('volume', 16)}</button><button class="wp-x" title="${L('关上（Esc）', 'Close (Esc)')}">${ic('x', 15, 1.8)}</button></div>
    ${res.proto ? `<div class="wp-proto">${L('原形是', 'Base form:')} <button class="link" data-wl="${esc(res.proto)}">${esc(res.proto)} ›</button></div>` : ''}${body}`;
  pop.querySelector('.wp-say').onclick = () => speak(res.word);
  pop.querySelector('.wp-x').onclick = closeWordPop;
  const pl = pop.querySelector('[data-wl]');
  if (pl) pl.onclick = () => showWord(pl.dataset.wl, rect);
  // 收藏：记下这个表达、它的意思和例句，还有它出现在哪个视频的哪一句（原文）
  const ctx = sentenceCtx(q);
  if (res.trs.length || res.alt) noteLookup(res, ctx);   // 查过的词记下来，拿来背（「背单词」里可以关）
  const foot = document.createElement('div');
  foot.className = 'wp-foot';
  const paintFav = () => {
    const on = !!S.saved[savedKey(res.word)], inWords = !on && S.vocab.auto && !!S.vocab.words[savedKey(res.word)];
    foot.innerHTML = `<button class="wp-fav ${on ? 'on' : ''}">${ic('star', 15)}${on ? L('已收藏', 'Saved') : L('收藏这个表达', 'Save this expression')}</button>${on ? `<button class="link wp-go">${L('去收藏夹看看 ›', 'View in Saved ›')}</button>` : inWords ? `<span class="wp-note">${L('已加入背单词', 'Added to Words')}</span>` : ''}`;
    foot.querySelector('.wp-fav').onclick = () => {
      if (S.saved[savedKey(res.word)]) { delete S.saved[savedKey(res.word)]; save(); toast(L('已取消收藏', 'Removed from Saved')); }
      else { saveExpr(res, q, ctx); toast(L(`已收藏「${res.word}」`, `Saved "${res.word}"`)); }
      paintFav();
    };
    const g = foot.querySelector('.wp-go');
    if (g) g.onclick = () => { closeWordPop(); savedUI.sel = savedKey(res.word); S.settings.browseTab = 'saved'; save(); go('browse'); };
  };
  if (res.trs.length || res.alt) { pop.appendChild(foot); paintFav(); }
  placeWordPop(pop, rect);
}
/* ---------- 收藏的表达 ---------- */
const savedUI = { sel: null, q: '' };
const savedKey = w => String(w || '').trim().toLowerCase();
// 现在精听页上这一句：视频、第几句、时间、原文和前后句（收藏时存下来，视频换掉了也还能看）
function sentenceCtx(q) {
  if (current !== 'listen') return null;
  const v = listenVideo(), it = v && S.listen.v[v.id];
  const s = it && it.sents[it.pos];
  if (!s) return null;
  return { vid: v.id, yid: ytIdOf(v) || '', title: v.title || '', ch: chanOf(v), url: v.url || '', idx: it.pos, t: s.s, q, sent: s.t,
    prev: (it.sents[it.pos - 1] || {}).t || '', next: (it.sents[it.pos + 1] || {}).t || '', at: Date.now() };
}
function saveExpr(res, q, ctx) {
  const k = savedKey(res.word), now = Date.now(), old = S.saved[k];
  const item = old || { word: res.word, at: now, occ: [] };
  Object.assign(item, { word: res.word, us: res.us, uk: res.uk, trs: res.trs || [], alt: res.alt || '', def: res.def || [], ex: res.ex || [], last: now });
  if (ctx && !item.occ.some(o => o.vid === ctx.vid && o.idx === ctx.idx)) item.occ.unshift(ctx);
  item.occ = item.occ.slice(0, 8);
  S.saved[k] = item;
  savedUI.sel = k;
  save();
}
// 把句子里的这个表达标出来（先转义，再包一层 <mark>）
function markExpr(text, q) {
  const t = String(text), rx = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const raw = String(q || '').trim().split(/\s+/).filter(Boolean);
  if (!raw.length) return esc(t);
  const whole = `\\b(${raw.map(rx).join('[\\s,]+')})`;
  if (raw.length === 1 || new RegExp(whole, 'i').test(t))
    return t.split(new RegExp(whole, 'gi')).map((p, i) => (i % 2 ? `<mark>${esc(p)}</mark>` : esc(p))).join('');
  // 短语中间被别的词隔开了（take your health for granted）：按顺序找这几个词，两个词之间最多隔 3 个词，只标这几个词
  const words = raw.filter(w => !/^(sth|sb|sth's|sb's|something|someone|somebody|one's|oneself|\.\.\.|…)$/i.test(w)).map(rx);
  if (!words.length) return esc(t);
  const m = new RegExp(`\\b${words.map(w => `(${w})`).join(`((?:[\\s,]+[\\w'’-]+){0,3}?[\\s,]+)`)}`, 'i').exec(t);
  if (!m) return esc(t);
  let out = esc(t.slice(0, m.index)), cur = '';
  for (let g = 1; g < m.length; g++) {
    const p = m[g] || '';
    if (g % 2 || !/[\w'’]/.test(p)) cur += p;               // 词本身，或者两个词紧挨着：放进同一个标记
    else { out += `<mark>${esc(cur)}</mark>${esc(p)}`; cur = ''; }
  }
  return out + `<mark>${esc(cur)}</mark>` + esc(t.slice(m.index + m[0].length));
}
// 词性统一写成缩写加点（不同词典给的写法不一样）：n / noun → n.，adj → adj.；别的照原样
function posEm(p) {
  p = String(p || '').trim();
  if (!p) return '';
  const full = { noun: 'n', verb: 'v', adjective: 'adj', adverb: 'adv', preposition: 'prep', conjunction: 'conj', pronoun: 'pron', interjection: 'int', numeral: 'num', article: 'art', abbreviation: 'abbr', determiner: 'det', auxiliary: 'aux' };
  const k = p.toLowerCase().replace(/\.$/, ''), s = full[k] || k;
  return `<em>${esc(/^[a-z]{1,5}$/.test(s) ? s + '.' : p)}</em>`;
}
// 点空白处、滚动页面就关上
document.addEventListener('mousedown', e => { if ($('#wordPop') && !e.target.closest('#wordPop') && !e.target.closest('.lp-sent .w')) closeWordPop(); });
// 复制到剪贴板：先用新的方法，不行再用老办法
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* 换老办法 */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}
// 精听完：写成一段普通的聊天开场——我刚看了哪个视频，想聊聊内容、请 Claude 问我问题、讲值得学的表达；后面附上文稿
function claudePacket(v, it, withText = true) {
  const out = [];
  const id = ytIdOf(v), dur = durOf(v), date = dateOf(v);
  out.push(L('我刚刚精听完一个视频，想和你聊聊。', 'I just finished intensive listening to a video and would like to talk about it with you.'));
  out.push('');
  out.push(L(`视频：${v.title}`, `Video: ${v.title}`));
  const info = [chanOf(v), dur && L(`时长 ${dur}`, `length ${dur}`), date && (v.home ? dateText(date) : L(`${date}发布`, `published ${dateText(date)}`))].filter(Boolean).join(' · ');
  if (info) out.push(info);
  if (id) out.push(`https://www.youtube.com/watch?v=${id}`);
  out.push('');
  out.push(L('我们先聊聊这个视频主要讲了什么吧。聊的时候问我几个关于视频内容的问题，我试着用英语回答。另外，帮我讲讲视频里比较重要、值得学的表达：是什么意思，什么时候用。',
    "Let's start with what the video is mainly about. As we talk, ask me a few questions about its content and I'll try to answer in English. Also, explain the important expressions in the video that are worth learning: what they mean and when to use them."));
  const hard = Object.keys(it.hard).map(Number).sort((a, b) => a - b).filter(i => it.sents[i]);
  if (hard.length) {
    out.push('');
    out.push(L('还有这几句我听的时候觉得比较难，也顺便帮我讲讲：', 'These sentences were hard for me while listening, so please go over them too:'));
    hard.forEach((i, k) => { const s = it.sents[i]; out.push(`${k + 1}. ${s.s != null ? `[${fmtT(s.s)}] ` : ''}${s.t}`); });
  }
  out.push('');
  if (withText) {
    out.push(L('下面是视频的文稿，给你参考：', 'Here is the transcript for reference:'));
    it.sents.forEach(s => out.push(`${s.s != null ? fmtT(s.s) + ' ' : ''}${s.t}`));
  } else {
    out.push(L('（视频的文稿比较长，我接着粘贴给你。）', "(The transcript is long, so I'll paste it in my next message.)"));
  }
  return out.join('\n');
}
// 打开 Claude 桌面 App，新建一个 Chat 对话并填好内容（内容太长时不带全文，全文在剪贴板里）
// 设好的固定学习对话（Claude 对话链接里的那串编号）
function claudeChatId() {
  const m = String(S.settings.claudeChat || '').match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  return m ? m[0] : null;
}
function openClaudeChat(v, it) {
  const id = claudeChatId();
  let q = claudePacket(v, it, true);
  if (encodeURIComponent(q).length > 20000) q = claudePacket(v, it, false);
  location.href = (id ? `claude://claude.ai/chat/${id}` : 'claude://claude.ai/new') + '?q=' + encodeURIComponent(q);
}
function listenGo(i, play, seamless) {
  const v = listenVideo(), it = v && S.listen.v[v.id];
  if (!it || !it.sents[i]) return;
  it.pos = i;
  listenUI.show = false;
  save();
  updListen();
  if (play) playSent(i, seamless);
}
// 普通的播放 / 暂停（字幕还没到的时候用）
function togglePlay() {
  if (!yt.player || !yt.ready || yt.err) return;
  if (ytPlaying()) ytPause();
  else { try { yt.player.playVideo(); } catch (e) { /* 忽略 */ } }
}
function listenAct(a) {
  const v = listenVideo(), it = v && S.listen.v[v.id];
  if (!it) { if (a === 'cont' || a === 'replay') togglePlay(); return; }
  if (a === 'replay') playSent(it.pos);
  else if (a === 'cont') {
    // 这一句还没放过就先放这一句；放过了就接着放下一句
    if (listenUI.heard !== it.pos) { listenUI.heard = null; playSent(it.pos); return; }
    if (it.pos >= it.sents.length - 1) { toast(L('已经是最后一句了', 'This is the last sentence')); return; }
    listenUI.heard = null;
    listenGo(it.pos + 1, true, true);
  }
  else if (a === 'cover') { S.settings.localCover = !coverOn(); save(); placeCover(); updListen(); }
  else if (a === 'subs') { listenUI.show = !listenUI.show; updListen(); }
  else if (a === 'prev') listenGo(Math.max(0, it.pos - 1), true);
  else if (a === 'next') listenGo(Math.min(it.sents.length - 1, it.pos + 1), true, true);
  else if (a === 'tts') { ytPause(); speak(it.sents[it.pos].t, 0.72); }
  else if (a === 'hard') {
    const s = it.sents[it.pos];
    if (it.hard[it.pos]) {
      delete it.hard[it.pos];
      const k = S.notes.findIndex(x => x.en === s.t && x.video === v.title && !x.cn && !x.mine);
      if (k >= 0) S.notes.splice(k, 1);
      toast(L('已取消难句', 'No longer marked as hard'));
    } else {
      it.hard[it.pos] = dayKey();
      if (!S.notes.some(x => x.en === s.t && x.video === v.title)) {
        S.notes.push({ id: uid(), date: dayKey(), done: false, en: s.t, time: s.s != null ? fmtT(s.s) : '', video: v.title, cn: '', mine: '' });
      }
      toast(L('已存进生词本，记得发给 Claude 一起拆', 'Marked as hard. Remember to go over it with Claude'));
    }
    save();
    updListen();
  }
}

/* ---------- 升级：把学习记录从旧版（直接打开的本地文件）搬到新地址 ---------- */
const SERVER = 'http://127.0.0.1:47615/';
const blobToData = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
async function migrateOut() {
  $('#main').innerHTML = '<div class="empty" style="padding:140px 20px">正在把学习记录搬到新版软件……</div>';
  const data = { app: 'english-coach', at: new Date().toISOString(), local: localStorage.getItem(KEY), recs: [], photos: [] };
  for (const st of ['recs', 'photos']) {
    let items = [];
    try { items = await DB.all(st); } catch (e) { /* 没有就算了 */ }
    for (const o of items) {
      const c = Object.assign({}, o);
      if (c.blob instanceof Blob) c.blob = await blobToData(c.blob);
      data[st].push(c);
    }
  }
  location.replace(SERVER + '#import=' + encodeURIComponent(JSON.stringify(data)));
}
async function migrateIn() {
  if (!location.hash.startsWith('#import=')) return false;
  const h = location.hash.slice(8);
  history.replaceState(null, '', location.pathname);
  let data;
  try { data = JSON.parse(decodeURIComponent(h)); } catch (e) { return false; }
  if (!data || data.app !== 'english-coach' || localStorage.getItem(KEY) !== null) return false;
  if (data.local) localStorage.setItem(KEY, data.local);
  let n = 0;
  for (const st of ['recs', 'photos']) {
    for (const o of data[st] || []) {
      try {
        if (typeof o.blob === 'string') o.blob = await (await fetch(o.blob)).blob();
        await DB.put(st, o);
        n++;
      } catch (e) { /* 跳过坏掉的一条 */ }
    }
  }
  fetch(`/__event?migrated=1&bytes=${(data.local || '').length}&items=${n}`).catch(() => {});
  return true;
}

/* ---------- 文稿收件箱：小插件从 YouTube 送来的文稿 ---------- */
/* 软件每隔几秒看一下有没有新送来的文稿，有就自动分句。
   只有你在 YouTube 窗口里亲手点了「发到英语教练」、而且是刚刚发的，才会切换到那个视频。
   其他的都只是悄悄存好，不切换页面、不记进历史记录、卡片上也不显示：后台预先准备的（src: 'bg'）、
   打开 YouTube 窗口时自动带回来的（how: 'watch'）、上次关软件前没来得及收的、以前版本留下的（没有标记）。 */
let inboxBusy = false;
const bootAt = Date.now();   // 这次打开软件的时间：在这之前送来的文稿都不算「刚刚手动发的」
async function checkInbox() {
  if (inboxBusy || location.protocol === 'file:') return;
  inboxBusy = true;
  try {
    const r = await fetch('/__inbox', { cache: 'no-store' });
    if (!r.ok) return;
    const items = await r.json();
    let got = null, redraw = false, here = false, changed = false;
    for (const d of items) {
      if (!d || !/^[\w-]{11}$/.test(d.v)) continue;
      const res = parseTranscript(d.text || '');
      const manual = d.src === 'ext' && d.how === 'manual' && (d.at || 0) > Math.max(bootAt, Date.now() - 120000) - 5000;
      const asked = !!listenUI.fx[d.v];   // 这次是软件自己去取的（你正在等的，或者预先准备的）
      const words = res.sents.reduce((n, x) => n + wordCount(x.t), 0);
      if (res.sents.length < 2 || words < 15) {
        // 字幕里几乎没有人说话（比如只有 [Music]）：当作没有字幕，列表里不再显示
        if (asked) listenUI.fx[d.v] = { state: 'failed', reason: 'none', at: Date.now() };
        S.noTx[d.v] = 'none'; changed = true;
        dropNoTxCards();
        const cv = listenVideo();
        if (current === 'listen' && cv && ytIdOf(cv) === d.v && !S.listen.v[cv.id]) render();
      } else if (notEnglish(res.sents.map(x => x.t).join(' '))) {
        // 送来的字幕不是英文（YouTube 认错了语言）：不存，记成「没有英文字幕」
        if (asked) listenUI.fx[d.v] = { state: 'failed', reason: 'lang', at: Date.now() };
        S.noTx[d.v] = 'lang'; changed = true;
        dropNoTxCards();
        if (manual) toast(L('这个视频没有英文字幕（YouTube 把语言认错了），换一个视频吧', 'This video has no English subtitles (YouTube got the language wrong). Try another video'));
        const cv = listenVideo();
        if (current === 'listen' && cv && ytIdOf(cv) === d.v && !S.listen.v[cv.id]) render();
      } else if (res.sents.length >= 2) {
        // 同一个视频可能存了两份（先用链接添加过，又从主页点开）：先给正开着的那一份，不然它会一直等字幕
        let v = [listenVideo()].concat(allVideos()).find(x => x && ytIdOf(x) === d.v);
        if (!v && findVid(d.v)) { v = findVid(d.v); S.videos.push(v); }   // 主页 / 搜索里的视频（鼠标停在上面时预先取的）
        if (!v) {
          // 软件里找不到的视频：手动发来的放进「我添加的」；其他的只存着（标成主页视频，不会混进推荐视频的列表）
          v = { id: uid(), title: d.title || `YouTube ${L('视频', 'video')} ${d.v}`, url: `https://www.youtube.com/watch?v=${d.v}`, meta: L('从 YouTube 发来的', 'Sent from YouTube'), why: '', custom: true, cat: null, accent: ['unk'] };
          if (!manual) v.home = true;
          S.videos.push(v);
        }
        const old = S.listen.v[v.id];
        // 重新整理过的句子：按文字把「听会了」「难句」和当前位置对回去
        const remap = m => {
          const out = {};
          if (!old || !m) return out;
          for (const k of Object.keys(m)) {
            const txt = old.sents[k] && old.sents[k].t;
            const j = txt ? res.sents.findIndex(x => x.t === txt || x.t.includes(txt)) : -1;
            if (j >= 0) out[j] = m[k];
          }
          return out;
        };
        const oldPos = old && old.sents[old.pos] ? old.sents[old.pos].t : null;
        const pos = oldPos ? Math.max(0, res.sents.findIndex(x => x.t === oldPos || x.t.includes(oldPos))) : 0;
        const isCur = listenVideo() && listenVideo().id === v.id;
        const onIt = isCur && current === 'listen';   // 你现在正开着这个视频的精听页
        // 还没打开过的：记一下（卡片上不显示；一直不打开的话，过几天会清掉，免得越存越多）
        const pre = old ? (old.pre ? { pre: 1, preAt: old.preAt } : {}) : (!manual && !onIt ? { pre: 1, preAt: Date.now() } : {});
        S.listen.v[v.id] = Object.assign({ sents: res.sents, timed: res.timed, auto: res.auto, prec: res.prec, pos, known: remap(old && old.known), hard: remap(old && old.hard), added: dayKey(), ver: SPLIT_VER }, pre);
        delete listenUI.fx[d.v];
        delete S.noTx[d.v];   // 取到了，就不再算「没有字幕」
        changed = true;
        // 亲手发来的：切换到它的精听页。正开着的这个视频：就地接上 / 更新。其他的：不动页面
        if (manual) { S.listen.cur = v.id; redraw = true; got = { v, n: res.sents.length }; if (LISTEN_ONLY) current = 'listen'; }
        else if (onIt) { here = true; got = { v, n: res.sents.length }; }
      }
      await fetch(`/__inbox/done?v=${encodeURIComponent(d.v)}`, { method: 'POST', headers: { 'X-EC': '1' } }).catch(() => {});
    }
    if (changed) save();
    if (redraw) {
      listenUI.show = false;
      if (current === 'listen') render();
      toast(L(`收到文稿：${got.v.title.slice(0, 40)}（${got.n} 句），可以开始精听了`, `Transcript received: ${got.v.title.slice(0, 40)} (${got.n} sentences). Ready to listen`));
    } else if (here) {
      const cv = listenVideo();
      // 播放器已经放出来在等字幕：直接接上；已经在听的视频换了一份新字幕：只更新句子，不重新加载播放器
      if (cv && listenUI.waitingFor === cv.id && $('#lCard')) upgradeListen();
      else if ($('#lCard .lp-meta')) { listenUI.show = false; updListen(); }
      else render();
      toast(L(`字幕准备好了（${got.n} 句）`, `Subtitles ready (${got.n} sentences)`));
    } else if (changed) paintFetch();
  } catch (e) { /* 小服务器没开就算了 */ }
  finally { inboxBusy = false; }
}

/* ---------- 导航与渲染 ---------- */
const NAV = [
  ['today', 'home', '今日'], ['videos', 'play', '视频'], ['listen', 'headphones', '精听'], ['notes', 'book', '生词本'], ['cards', 'layers', '词汇闪卡'],
  ['recorder', 'mic', '录音'], ['review', 'clipboard', '复盘卡'], ['scripts', 'message', '口语稿 · 救命句'],
  ['plan', 'calendar', '五周计划'], ['settings', 'sliders', '设置']
];
// 现在软件只保留「精听」：打开是视频列表（browse），点封面进入精听页（listen），左边的导航栏隐藏
// （其他页面的代码和数据都还在，改成 false 就恢复）
const LISTEN_ONLY = true;
let current = LISTEN_ONLY ? 'browse' : (Views[S.lastView] ? S.lastView : 'today');
let renderedDay = dayKey();

function renderNav() {
  $('#logo').innerHTML = ic('target', 26, 1.4);
  $('#nav').innerHTML = NAV.map(([id, icon, lb]) => `<a data-go="${id}" class="${id === current ? 'on' : ''}" aria-label="${lb}">${ic(icon, 21)}<span class="tip">${lb}</span></a>`).join('');
}
function renderRail() {
  $('#railFoot').innerHTML = `${ic('zap', 16)}<b>${streak()}</b><span>连续天数</span>`;
}
function render() {
  applyLook();
  if (LISTEN_ONLY && current !== 'listen') current = 'browse';
  if (!Views[current]) current = 'today';
  document.body.classList.toggle('solo', LISTEN_ONLY);
  if (current !== 'listen') destroyPlayer();
  renderedDay = dayKey();
  $('#main').innerHTML = Views[current].html();
  if (Views[current].mount) Views[current].mount();
  renderRail();
}
function go(v) {
  if (rec && v !== 'recorder') { stopRec(); toast('已自动停止并保存录音'); }
  current = v;
  S.lastView = v;
  save();
  renderNav();
  render();
  $('#main').scrollTop = 0;
}

// YouTube 视频用「看 YouTube 专用窗口」打开（由本机小服务器去开，窗口里带文稿助手）；不行再用普通新窗口
async function openYouTube(url) {
  try {
    const r = await fetch('/__open?url=' + encodeURIComponent(url), { method: 'POST', headers: { 'X-EC': '1' } });
    if (r.ok) return;
  } catch (e) { /* 用下面的办法 */ }
  window.open(url, '_blank');
}
document.addEventListener('click', e => {
  const yl = e.target.closest('a[href^="https://www.youtube.com/watch"]');
  if (yl && location.protocol !== 'file:') { e.preventDefault(); openYouTube(yl.href); return; }
  const say = e.target.closest('[data-say]');
  if (say) { speak(say.dataset.say); return; }
  const w = e.target.closest('[data-watch]');
  if (w) {
    const id = w.dataset.watch;
    if (S.watched[id]) delete S.watched[id]; else S.watched[id] = dayKey();
    save(); render();
    return;
  }
  const l = e.target.closest('[data-listen]');
  if (l) { S.listen.cur = l.dataset.listen; listenUI.show = false; go('listen'); return; }
  const a = e.target.closest('[data-go]');
  if (a) {
    if (a.dataset.group) setCardGroup(a.dataset.group);
    if (a.dataset.cat) videoUI.cat = a.dataset.cat;
    go(a.dataset.go);
  }
});
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  // 不在精听页时按空格（比如以为还在听、想暂停）：不要把刚好选中的那张视频卡片打开
  if (e.key === ' ' && current !== 'listen') {
    const a = document.activeElement;
    if (a && a.closest && a.closest('.yv, .hi, [data-listen]')) { e.preventDefault(); a.blur(); return; }
  }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
  if (e.key === 'Escape' && $('#wordPop')) { e.preventDefault(); closeWordPop(); return; }   // 先关上查词的小框
  // 背单词：1 认识 · 2 模糊 · 3 不认识 · 空格 / 回车 下一个 · R 再读一遍 · Esc 先到这里
  if (current === 'browse' && browseTab() === 'words' && vocabUI.sess && vocabUI.sess.stage !== 'done') {
    const s = vocabUI.sess, k = e.key;
    if (s.stage === 'q' && (k === '1' || k === '2' || k === '3')) { e.preventDefault(); vocabGrade(k === '1' ? 'know' : k === '2' ? 'vague' : 'forgot'); return; }
    if (s.stage === 'a' && (k === ' ' || k === 'Enter')) { e.preventDefault(); if (!e.repeat) vocabNext(); return; }
    if (k === 'r' || k === 'R') { e.preventDefault(); const c = vocabCur(), x = c && vocabItem(c.k); if (x) speak(cleanTerm(x.word)); return; }
    if (k === 'Escape') { e.preventDefault(); endVocab(); return; }
    if (k === ' ') { e.preventDefault(); return; }
  }
  if (LISTEN_ONLY && current === 'listen' && e.key === 'Escape') { e.preventDefault(); go('browse'); return; }
  if (e.key === 'Escape' && onMineTab() && (homeUI.view.kind === 'channel' || homeUI.view.kind === 'playlist')) { e.preventDefault(); goBack(); return; }   // 频道页、合集页：Esc 返回上一层
  if (current === 'listen' && $('#lCard')) return;   // 精听页的按键在下面（listenKey）先处理了
  if (current !== 'cards') return;
  if (e.key === ' ') { e.preventDefault(); cardFlip(); }
  else if (e.key === 'ArrowLeft') cardMove(-1);
  else if (e.key === 'ArrowRight') cardMove(1);
  else if (e.key === '1') cardMark('learning');
  else if (e.key === '2') cardMark('known');
});
// 精听页的按键：空格 继续 · ← 上一句 · → 下一句 · ↑ / R 再播放一遍 · ↓ / S 显示 / 隐藏字幕。
// 在最前面（捕获阶段）处理，页面上别的东西（比如浏览器扩展）拦不住。
// 有些键盘按方向键送来的是别的键：小键盘在数字锁定开着时是 4 6 8 2；笔记本上和 Home / End / PgUp / PgDn 共用一个键的，Fn 锁住时是这几个
const LISTEN_KEY_ALIAS = { Numpad4: 'ArrowLeft', Numpad6: 'ArrowRight', Numpad8: 'ArrowUp', Numpad2: 'ArrowDown', Home: 'ArrowLeft', End: 'ArrowRight', PageUp: 'ArrowUp', PageDown: 'ArrowDown' };
// 记到软件自己的日志里（这台电脑上，不发到别处）：按了没反应的时候，看得出键盘送来的是什么
let keyLogN = 0;
const keyLog = what => { if (keyLogN < 30 && location.protocol !== 'file:') { keyLogN++; fetch('/__event?key=' + encodeURIComponent(what)).catch(() => {}); } };
function listenKey(e) {
  if (current !== 'listen' || !$('#lCard') || e.ctrlKey || e.altKey || e.metaKey) return;
  const a = document.activeElement, tag = a && a.tagName;
  const k = LISTEN_KEY_ALIAS[e.code] || LISTEN_KEY_ALIAS[e.key] || e.key;
  const ours = [' ', 's', 'S', 'r', 'R', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k);
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (a && a.isContentEditable)) { if (ours && e.key.length > 1) keyLog(`skip-in-${tag}-${e.key}`); return; }
  if (!ours) { if (e.key.length > 1 && !/^(Shift|Control|Alt|Meta|Escape|Tab|CapsLock|Enter|Backspace)$/.test(e.key)) keyLog(`other-${e.key}-${e.code}`); return; }
  if (k !== e.key) keyLog(`alias-${e.key}-${e.code}`);
  e.preventDefault();
  e.stopPropagation();
  if (e.repeat) return;
  if (tag === 'BUTTON' || tag === 'VIDEO') a.blur();
  if (k === ' ') listenAct('cont');
  // ↑ 再播放一遍（R 也可以）；↓ 显示 / 隐藏字幕（S 也可以）
  else if (k === 'ArrowUp' || k === 'r' || k === 'R') listenAct('replay');
  else if (k === 'ArrowLeft') listenAct('prev');
  else if (k === 'ArrowRight') listenAct('next');
  else listenAct('subs');
}
window.addEventListener('keydown', listenKey, true);
// 精听页：键盘焦点跑进了视频框（YouTube 的播放器是一个单独的小网页）里，按键就传不到软件了：马上拿回来
window.addEventListener('blur', () => setTimeout(() => {
  const a = document.activeElement;
  if (current === 'listen' && a && a.tagName === 'IFRAME') { a.blur(); keyLog('focus-back-from-video'); }
}, 0));
// 过了午夜再切回软件时，自动刷新到新的一天
window.addEventListener('focus', () => { if (dayKey() !== renderedDay && !rec) render(); });

// 启动：第一次升级时先搬学习记录；再用默认照片显示界面，然后读取自己添加的照片（读取失败也不影响使用）
(async () => {
  if (location.protocol === 'file:' && location.hash === '#migrate') { migrateOut(); return; }
  if (location.protocol === 'file:' && !sessionStorage.getItem('ec-old-ok')) {
    // 旧的打开方式：学习记录已经搬到新版，提醒从桌面图标打开，免得记录分成两份
    $('#main').innerHTML = `<div class="page" style="padding-top:120px"><section class="panel" style="max-width:620px">
      <h2>英语教练已经升级</h2>
      <p style="margin:0 0 18px;color:var(--text-2)">学习记录都在新版里。请关掉这个窗口，从桌面上的「英语教练」图标重新打开。新版可以在「精听」里一句一句播放原声。</p>
      <div class="actions"><a class="btn dark" href="${SERVER}">打开新版</a><button class="btn plain" id="oldOk">继续用旧版（不能播放原声）</button></div>
    </section></div>`;
    $('#oldOk').onclick = () => { sessionStorage.setItem('ec-old-ok', '1'); location.reload(); };
    return;
  }
  if (await migrateIn()) {
    S = load();
    current = Views[S.lastView] ? S.lastView : 'today';
    listenUI.rate = S.settings.listenRate || 1;
    setTimeout(() => toast('学习记录已经搬到新版，精听可以播放原声了'), 400);
  }
  await txInit();   // 先读回字幕（放在 IndexedDB 里），再显示界面
  renderNav();
  render();
  loadUserPhotos().then(() => { if (userPhotos.length) render(); });
  localProbe();   // 「我的视频」：这台电脑能不能用
  // 看看有没有从 YouTube 送来的文稿（窗口在前台时每 4 秒看一次），再把还没有文稿的视频排队在后台准备好
  checkInbox().then(prefetchAll);
  // 历史记录：这个功能加上之前听过的视频补进去（只做一次）
  try { backfillHistory(); if (current === 'browse' && browseTab() === 'history') render(); } catch (e) { /* 补不上就算了 */ }
  // 学习时间：动键盘 / 鼠标就算「在学」（3 分钟内）；每秒走一次记时和番茄钟；关窗口或切走时把记录存好
  const markActive = () => { studyUI.lastActive = Date.now(); };
  ['keydown', 'mousedown', 'mousemove', 'wheel', 'touchstart'].forEach(ev => document.addEventListener(ev, markActive, { passive: true }));
  setInterval(studyTick, 1000);
  // Mac 版的小服务器靠这条一直连着的线知道窗口还开着（Windows 版直接看进程，会马上回答「不用」）
  if (location.protocol !== 'file:' && window.EventSource) window.__alive = new EventSource('/__alive');
  const flushStudy = () => { if (studyUI.dirty) { studyUI.dirty = false; studyUI.lastSave = Date.now(); save(); } };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushStudy(); else studyTick(); });
  window.addEventListener('pagehide', flushStudy);
  // 「我的 YouTube 主页」：先拿上次读到的列表；已经连接过的话，再在后台更新一次（YouTube 窗口开着时会跳过）
  homeLoad().then(() => {
    if (onMineTab()) render();
    if (homeUI.data && homeUI.data.signedIn && Date.now() - (homeUI.data.at || 0) > 15 * 60000) homeRefresh(false);
    else setTimeout(prefetchTop, 1500);
  });
  setTimeout(() => { if (location.protocol !== 'file:') loadYTApi().catch(() => {}); }, 1500);
  // 「我的 YouTube 主页」往下滑快到底时，自动加载更多（页面在 #main 里滚动）
  // （用普通计时器，不用 requestAnimationFrame：窗口在后台时那个会暂停，可能卡住）
  let moreTimer = null;
  const onScroll = () => { if (onMineTab() && !moreTimer) moreTimer = setTimeout(() => { moreTimer = null; checkMore(); }, 150); };
  $('#main').addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  // 点过「打开 YouTube 登录」以后，回到软件就自动读一次，看看登录好了没有
  window.addEventListener('focus', () => { if (homeUI.waitLogin && !homeUI.refreshing) homeRefresh(false); });
  setInterval(() => { if (document.visibilityState === 'visible') checkInbox(); }, 4000);
  window.addEventListener('focus', checkInbox);
})();
