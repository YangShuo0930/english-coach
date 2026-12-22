/* 英语教练 · 读「我的 YouTube 主页」/ 某个分类 / 搜索结果
   homeread.ps1（Mac 版是 server.py）在没有窗口的浏览器里打开 YouTube 首页（搜索时打开搜索结果页）后，在页面里运行这段：
   - 首页：等视频格子加载出来，读出每个视频的编号、标题、频道、时长和「几天前」，跳过广告和 Shorts；
     不够就往下滚让 YouTube 继续加载；主列表到底了，再依次点首页上方的分类接着读。
   - 分类（src.chip）：先点首页上方的这个分类，等列表真的换成这个分类的视频（分类按钮变成选中、前面的视频换成新的、
     不再变化），再往下滚着读。分类里夹着的横排（Shorts、新闻、「探索更多」）不按分类筛选，跳过。
   - 搜索（src.q）：读搜索结果列表，往下滚着读。
   - 频道（src.cu，比如 /@bbclearningenglish）：打开这个频道的「视频」页（最新的在前），读上面的频道名、头像、订阅数，再往下滚着读。
     src.tab 是 'pl' 时读的是这个频道的「合集」页（播放列表 / 课程）：每个合集读出编号 p、名字、几个视频、第一个视频（做封面）。
   - 某个合集（src.pl，播放列表编号）：打开这个合集，按合集里的顺序读里面的视频（ix = 第几个），再读上面的合集名、是谁的、几个视频。
   每个视频还记下它的频道地址（cu），软件里点频道名就能打开这个频道。
   old 是之前已经读到的列表（「加载更多」、或者分两次读时用，来源要一样）：新读到的接在后面，重复的不要。
   keep：页面已经停在这个来源上（上一次读完留着的），不用重新等、不用再点分类，直接接着往下读。
   final：这是这一轮的最后一次读（分两次读时，第一次先读十几个让软件马上显示，第二次再读剩下的）。
   读到的每个（英文标题的）视频再看一眼它有没有英文字幕（cc：'en' 有 / 'none' 一条字幕都没有，比如游戏实况、音乐 /
   'other' 只有别的语言，说的不是英语）：打开它的视频页，只读到页面里写字幕的那一段就停，大约 0.5 秒一个，同时看 6 个。
   ccKnown 是以前查过的结果（同一个视频不重复查），查完的合在一起放在 window.__ecCC，由 homeread.ps1 / server.py 存起来。
   只读视频列表，不读别的。
   __WANT__、__OLD__、__SRC__、__KEEP__、__FINAL__、__CC__ 由 homeread.ps1 / server.py 换成具体的值。 */
(async (wantNew, old, src, keep, final, ccKnown) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  src = src || {};
  const chipWanted = src.chip || '', query = src.q || '';
  // 分类在软件里记的名字和页面上的语言可能不一样（比如一个是中文一个是英文）：名字找不到时，按它在分类栏里的位置找
  const chipIdx = Number.isInteger(src.chipIdx) ? src.chipIdx : -1, chipTotal = Number.isInteger(src.chipTotal) ? src.chipTotal : 0;
  const upd = src.upd || '';   // 搜索的发布时间范围（day / week / month / year）：换了范围就是另一份搜索结果
  const chan = src.cu || '';   // 频道地址（/@名字 或 /channel/UC…）
  const tab = chan && src.tab === 'pl' ? 'pl' : '';   // 'pl'：读频道的「合集」（不是视频）
  const plId = src.pl || '';   // 某个合集（播放列表）的编号
  const sameSrc = o => !!o && (o.src ? (o.src.chip || '') : '') === chipWanted && (o.src ? (o.src.q || '') : '') === query && (o.src ? (o.src.upd || '') : '') === upd
    && (o.src ? (o.src.cu || '') : '') === chan && (o.src ? (o.src.tab || '') : '') === tab && (o.src ? (o.src.pl || '') : '') === plId;
  const prev = (old && old.signedIn !== undefined && sameSrc(old)) ? old : {};
  const oldItems = Array.isArray(prev.items) ? prev.items : [];
  const keyOf = x => x.v || 'list:' + x.p;   // 视频按视频编号、合集按合集编号认（不重复）
  const seen = new Set(oldItems.map(keyOf));
  const limit = Math.min(500, oldItems.length + wantNew + 80);
  const isSearch = () => location.pathname === '/results';
  const isPl = () => location.pathname === '/playlist';
  const isChan = () => !isSearch() && !isPl() && !!document.querySelector('ytd-browse[page-subtype="channels"]');
  // 链接 → 频道地址：/@名字、/channel/UC…（还有老的 /c/…、/user/…），后面的 /videos、?… 都去掉；不是频道就是 ''
  const chanPath = h => { const m = String(h || '').match(/^\/(@[^/?#\s]+|channel\/[\w-]+|c\/[^/?#\s]+|user\/[^/?#\s]+)/); return m ? '/' + m[1] : ''; };
  const chipEls = () => Array.from(document.querySelectorAll('ytd-feed-filter-chip-bar-renderer yt-chip-cloud-chip-renderer, ytd-browse yt-chip-cloud-chip-renderer'));
  const chipName = c => c.textContent.trim().replace(/\s+/g, ' ');
  const isAll = name => /^(全部|All)$/i.test(name);
  const isSel = c => c.hasAttribute('selected') || c.getAttribute('aria-selected') === 'true' || !!c.querySelector('[aria-selected="true"], [aria-pressed="true"]');
  // 现在选着首页上方的某个分类（不是「全部」）：横排里的视频不属于这个分类，不要
  const selChip = () => chipEls().find(isSel);
  let inChip = !isSearch() && !isPl() && !isChan() && !!selChip() && !isAll(chipName(selChip()));

  // 一个视频格子 / 一条搜索结果 → { v, title, ch, dur, info }
  function readBox(item) {
    if (item.closest('ytd-ad-slot-renderer, ytd-reel-shelf-renderer, ytd-promoted-sparkles-web-renderer')) return null;
    if (item.querySelector('ytd-ad-slot-renderer, ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2')) return null;
    if (inChip && item.closest('ytd-rich-section-renderer')) return null;
    const a = item.querySelector('a[href*="/watch?v="]');
    const m = a && a.getAttribute('href').match(/[?&]v=([\w-]{11})/);
    if (!m) return null;
    const tEl = item.querySelector('.ytLockupMetadataViewModelTitle, a#video-title, #video-title, h3 a, h3');
    const title = ((tEl && (tEl.getAttribute('title') || tEl.textContent)) || '').trim().replace(/\s+/g, ' ');
    if (!title) return null;
    const chEl = item.querySelector('ytd-channel-name a, #channel-name a')
      || Array.from(item.querySelectorAll('a[href^="/@"], a[href^="/channel/"]')).find(x => x.textContent.trim());
    const ch = chEl ? chEl.textContent.trim().replace(/\s+/g, ' ') : '';
    // 频道地址：频道名的链接；没有就用格子里别的指向频道的链接（比如头像）
    const cu = chanPath(chEl && chEl.getAttribute('href'))
      || chanPath((item.querySelector('a[href^="/@"], a[href^="/channel/"], a[href^="/c/"], a[href^="/user/"]') || { getAttribute: () => '' }).getAttribute('href'));
    const dur = Array.from(item.querySelectorAll('badge-shape, ytd-thumbnail-overlay-time-status-renderer'))
      .map(b => b.textContent.trim()).find(t => /^\d{1,2}(:\d\d){1,2}$/.test(t)) || '';
    const info = Array.from(item.querySelectorAll('.ytContentMetadataViewModelMetadataText, #metadata-line span'))
      .map(s => s.textContent.trim().replace(/\s+/g, ' ')).filter(t => t && t !== ch && t.length < 40);
    // 在 YouTube 上看过的：缩略图下面有红色进度条，记下看了百分之几（w），软件里就不在首页显示了
    // （只认「看过」的进度条；搜索结果里标「关键词在第几分钟」的白色小条长得像，但不是）
    const wEl = item.querySelector('.ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment, ytd-thumbnail-overlay-resume-playback-renderer #progress, ytw-thumbnail-overlay-resume-playback-renderer [style*="width"]');
    let w = wEl ? Math.round(parseFloat(wEl.style.width)) : NaN;
    if (isNaN(w)) w = item.querySelector('.ytThumbnailOverlayProgressBarHostWatchedProgressBar, ytd-thumbnail-overlay-resume-playback-renderer') ? 1 : 0;
    const box = { v: m[1], title: title.slice(0, 200), ch: ch.slice(0, 80), dur, info: info.slice(0, 3) };
    if (w > 0) box.w = Math.min(100, w);
    if (cu) box.cu = cu;
    // 合集里的视频：记下是合集里的第几个
    const ix = isPl() && a.getAttribute('href').match(/[?&]index=(\d{1,4})/);
    if (ix) box.ix = +ix[1];
    return box;
  }
  // 频道「合集」页上的一个合集 → { p: 合集编号, title, n: '6 个视频', fv: 第一个视频（软件里做封面）, course: 是「课程」 }
  function readTile(item) {
    const pa = item.querySelector('a[href*="/playlist?list="]') || item.querySelector('a[href*="list="]');
    const pm = pa && pa.getAttribute('href').match(/[?&]list=([\w-]{10,64})/);
    if (!pm) return null;
    const tEl = item.querySelector('.ytLockupMetadataViewModelTitle, h3');
    const title = ((tEl && (tEl.getAttribute('title') || tEl.textContent)) || '').trim().replace(/\s+/g, ' ');
    if (!title) return null;
    const wa = item.querySelector('a[href*="/watch?v="]'), wm = wa && wa.getAttribute('href').match(/[?&]v=([\w-]{11})/);
    const n = Array.from(item.querySelectorAll('badge-shape, .ytBadgeShapeText')).map(b => b.textContent.trim().replace(/\s+/g, ' ')).find(t => /\d/.test(t) && t.length < 30) || '';
    const meta = Array.from(item.querySelectorAll('.ytContentMetadataViewModelMetadataText')).map(e => e.textContent.trim());
    const box = { p: pm[1], title: title.slice(0, 200), n };
    if (wm) box.fv = wm[1];
    if (meta.some(t => /^(课程|Course)$/i.test(t))) box.course = true;
    return box;
  }
  function boxes() {
    if (isSearch()) {
      const root = document.querySelector('ytd-search');
      return root ? Array.from(root.querySelectorAll('ytd-video-renderer, yt-lockup-view-model')) : [];
    }
    if (isPl()) {
      const b = document.querySelector('ytd-browse[page-subtype="playlist"]') || document.querySelector('ytd-browse');
      return b ? Array.from(b.querySelectorAll('ytd-playlist-video-renderer, yt-lockup-view-model')) : [];
    }
    if (isChan()) {
      // 「合集」页：一个个合集（有的频道分成「创建的合集」「保存的合集」几排，都读）
      if (tab) { const b = document.querySelector('ytd-browse[page-subtype="channels"]'); return b ? Array.from(b.querySelectorAll('yt-lockup-view-model, ytd-grid-playlist-renderer')) : []; }
      const g = document.querySelector('ytd-browse[page-subtype="channels"] ytd-rich-grid-renderer');
      return g ? Array.from(g.querySelectorAll('ytd-rich-item-renderer')) : [];
    }
    const grid = document.querySelector('ytd-browse[page-subtype="home"] ytd-rich-grid-renderer') || document.querySelector('ytd-rich-grid-renderer');
    return grid ? Array.from(grid.querySelectorAll('ytd-rich-item-renderer')) : [];
  }
  function readAll() {
    const out = [], got = new Set();
    for (const b of boxes()) {
      const x = tab ? readTile(b) : readBox(b);
      if (!x || got.has(keyOf(x))) continue;
      got.add(keyOf(x)); out.push(x);
      if (out.length >= limit) break;
    }
    return out;
  }
  // 新读到的视频（之前没有的）按读到的顺序存起来；换分类后格子会整个换掉，所以边读边存
  const found = new Map();
  const harvest = () => { for (const x of readAll()) { const k = keyOf(x); if (!seen.has(k) && !found.has(k)) found.set(k, x); } };
  const signInBtn = () => !!document.querySelector('ytd-masthead a[href*="ServiceLogin"]');
  const t0 = Date.now(), budget = 60000;

  // 1. 等第一批视频出来（最多 15 秒；没登录的首页是空的，看到「登录」按钮就不用等满）
  while (!keep && Date.now() - t0 < 15000) {
    const n = readAll().length;
    if (n >= 6) { await sleep(200); break; }
    await sleep(200);
    if (Date.now() - t0 > 6000 && !n && signInBtn() && !isSearch()) break;
    if ((chan || plId) && n && Date.now() - t0 > 3000) break;   // 视频很少的频道 / 合集：有几个就行，不用等满 6 个
  }
  const signedIn = !!document.querySelector('#avatar-btn') && !signInBtn();
  // 频道页上面那排是频道自己的（首页 / 视频 / 最新 / 最热门……），不是首页的分类
  const chipList = (isSearch() || isPl() || isChan()) ? [] : chipEls().map(chipName).filter(Boolean);
  // 频道页最上面：频道名、头像、@名字、订阅数和视频数（只在读频道时用）
  function chanHead() {
    const hd = document.querySelector('ytd-browse[page-subtype="channels"] yt-page-header-view-model') || document.querySelector('yt-page-header-view-model');
    const og = p => ((document.querySelector(`meta[property="${p}"]`) || {}).content || '').trim();
    const name = ((hd && (hd.querySelector('h1') || {}).textContent) || og('og:title') || '').trim().replace(/\s+/g, ' ');
    const texts = hd ? Array.from(hd.querySelectorAll('.ytContentMetadataViewModelMetadataText')).map(e => (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ')).filter(Boolean) : [];
    const img = hd && hd.querySelector('yt-avatar-shape img, img');
    const avatar = ((img && img.getAttribute('src')) || og('og:image') || '').trim();
    const canon = chanPath(((document.querySelector('link[rel="canonical"]') || {}).href || '').replace(/^https:\/\/www\.youtube\.com/, ''));
    return { name: name.slice(0, 100), handle: (texts.find(t => t.startsWith('@')) || '').slice(0, 100),
      meta: texts.filter(t => !t.startsWith('@')).join(' · ').slice(0, 160), avatar: /^https:\/\/yt\d\.(ggpht|googleusercontent)\.com\//.test(avatar) ? avatar : '', id: canon };
  }
  // 合集页最上面：合集名、是谁的（频道名和地址）、几个视频、多少次观看、是不是「课程」（只在读合集时用）
  function plHead() {
    const hd = document.querySelector('ytd-browse[page-subtype="playlist"] yt-page-header-view-model') || document.querySelector('yt-page-header-view-model, ytd-playlist-header-renderer');
    const og = p => ((document.querySelector(`meta[property="${p}"]`) || {}).content || '').trim();
    const title = ((hd && (hd.querySelector('h1') || {}).textContent) || og('og:title') || '').trim().replace(/\s+/g, ' ');
    const ownerA = hd && Array.from(hd.querySelectorAll('a[href]')).find(a => chanPath(a.getAttribute('href')));
    const owner = ownerA ? ownerA.textContent.trim().replace(/\s+/g, ' ').replace(/^(创建者|由|by)\s*[:：]?\s*/i, '') : '';
    const texts = hd ? Array.from(hd.querySelectorAll('.ytContentMetadataViewModelMetadataText')).map(e => (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ')).filter(Boolean) : [];
    return { title: title.slice(0, 200), owner: owner.slice(0, 100), cu: ownerA ? chanPath(ownerA.getAttribute('href')) : '',
      n: (texts.find(t => /\d/.test(t) && /(视频|節|节课|課|video|lesson|episode)/i.test(t)) || '').slice(0, 40),
      views: (texts.find(t => /(观看|觀看|view)/i.test(t)) || '').slice(0, 40), course: texts.some(t => /^(课程|課程|Course)$/i.test(t)) || undefined };
  }

  // 合集上面写着一共几个视频：都读到了就是到底了，不用再往下滚着等
  let plTotal = 0;
  // 往下滚，让 YouTube 继续加载，直到新视频够了。一有新格子就继续（最多等 2 秒）；连续 3 次没变多就是到底了，返回 true
  async function scrollFeed() {
    harvest();
    let still = 0;
    while (found.size < wantNew && Date.now() - t0 < budget) {
      if (plTotal && seen.size + found.size >= plTotal) return true;
      const n = boxes().length;
      window.scrollTo(0, document.documentElement.scrollHeight);
      let grew = false;
      for (let w = 0; w < 10 && !grew; w++) { await sleep(200); grew = boxes().length > n; }
      if (grew) await sleep(200);
      harvest();
      still = grew ? 0 : still + 1;
      if (still >= 3) return true;
    }
    return false;
  }
  // 点首页上方的一个分类，等列表真的换成这个分类的视频：
  // 分类按钮变成选中，前面几个视频大多换成了新的，而且不再变化（0.45 秒）。YouTube 慢的时候最多等 12 秒；
  // 一直没换（比如两边的视频碰巧差不多）的话，选中以后稳定 3 秒、总共过了 6 秒也算换好了。
  function findChip(name) {
    const all = chipEls();
    return all.find(c => chipName(c) === name)
      || all.find(c => chipName(c).toLowerCase() === name.toLowerCase())
      || (chipIdx >= 0 && chipTotal && all.length === chipTotal ? all[chipIdx] : null);
  }
  async function openChip(name) {
    const chip = findChip(name);
    if (!chip) return false;
    const label = chipName(chip);
    if (isSel(chip)) { inChip = !isAll(label); return true; }
    const before = new Set(readAll().map(x => x.v));
    window.scrollTo(0, 0);
    // 要点分类里面真正的按钮（外面那层 chip-shape 点了没反应，以前就是因为点错了地方，分类没换成，读到的还是首页）
    (chip.querySelector('button') || chip.querySelector('[role="button"], [role="tab"]') || chip.querySelector('chip-shape, a') || chip).click();
    const t1 = Date.now();
    let sig = '', since = Date.now();
    while (Date.now() - t1 < 12000) {
      await sleep(150);
      const c = chipEls().find(x => chipName(x) === label);
      if (!c || !isSel(c)) continue;
      inChip = !isAll(label);
      const ids = readAll().slice(0, 8).map(x => x.v);
      if (ids.length < 3) { sig = ''; continue; }
      const s = ids.join(',');
      if (s !== sig) { sig = s; since = Date.now(); continue; }
      const fresh = ids.filter(v => !before.has(v)).length, stable = Date.now() - since;
      if (fresh * 2 >= ids.length && stable >= 450) return true;
      if (stable >= 3000 && Date.now() - t1 > 6000) return true;
    }
    return false;
  }

  let mainEnded = !!prev.mainEnded, ended = false, chipCount = 0, chipOk = true;
  const chipsDone = Array.isArray(prev.chipsDone) ? prev.chipsDone.slice() : [];
  if (plId) plTotal = parseInt((plHead().n || '').replace(/[^\d]/g, ''), 10) || 0;
  if (query || chan || plId) {
    // 搜索结果 / 频道的视频或合集 / 合集里的视频
    ended = await scrollFeed();
  } else if (chipWanted) {
    // 某个分类：页面已经停在这个分类上就直接接着读；不然先点它，等列表换好
    if (keep || await openChip(chipWanted)) ended = await scrollFeed();
    else { ended = true; chipOk = false; }
  } else if (signedIn) {
    // 首页：先读主列表；到底了还不够，就依次点分类接着读（音乐、直播、游戏、合辑对练听力没什么用，跳过）
    if (!mainEnded) mainEnded = await scrollFeed(); else harvest();
    const skip = /^(全部|All|音乐|Music|直播|Live|游戏|Gaming|合辑|Mixes|Shorts)$/i;
    const names = chipList.filter(t => !skip.test(t));
    chipCount = names.length;
    for (const name of names) {
      if (found.size >= wantNew || Date.now() - t0 > budget) break;
      if (chipsDone.includes(name)) continue;
      if (await openChip(name) && await scrollFeed()) chipsDone.push(name);
    }
    ended = found.size < wantNew;
  }
  const ok = signedIn || !!query || !!chan || !!plId;   // 搜索、看频道和合集不登录也能用
  // 分两次读的第一次：只交出要的那几个（查字幕快，软件马上能显示）；页面上已经有的其余的，第二次接着读
  const added = ok ? Array.from(found.values()).slice(0, final ? limit : wantNew) : [];
  // 频道页上的视频格子里不写频道名：用页面上面的频道名补上
  const head = chan ? (prev.chInfo && prev.chInfo.name ? prev.chInfo : chanHead()) : null;
  if (head && !tab) for (const x of added) { if (!x.ch) x.ch = head.name; if (!x.cu) x.cu = chan; }
  const plInfo = plId ? (prev.plInfo && prev.plInfo.title ? prev.plInfo : plHead()) : null;
  if (!tab) await checkCC(added);   // 合集本身不用查字幕
  return JSON.stringify({ signedIn, src: { chip: chipWanted, q: query, upd, cu: chan, tab, pl: plId }, chInfo: head || undefined, plInfo: plInfo || undefined,
    items: ok ? oldItems.concat(added) : [], added: added.length, ended,
    mainEnded, chipsDone, chips: chipCount, chipList, chipOk, partial: !final, at: prev.at || Date.now(), moreAt: Date.now() });

  // ---- 有没有英文字幕
  function isEnTitle(t) { const lat = (t.match(/[A-Za-z]/g) || []).length, cjk = (t.match(/[぀-ヿ㐀-鿿가-힯]/g) || []).length; return lat >= 6 && cjk <= lat / 10; }
  // 视频页里写字幕的那一段：从 "captionTracks":[ 开始，找到和它配对的 ]（跳过引号里的内容）
  function trackList(s, at) {
    let depth = 0, inStr = false;
    for (let i = at; i < s.length; i++) {
      const c = s[i];
      if (inStr) { if (c === '\\') i++; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === '[') depth++;
      else if (c === ']' && --depth === 0) return s.slice(at, i);
    }
    return null;   // 还没读完
  }
  async function ccOf(v) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 7000);
    try {
      const res = await fetch('/watch?v=' + v + '&hl=en', { credentials: 'include', signal: ctl.signal });
      if (!res.ok || !res.body) return '';
      const reader = res.body.getReader(), dec = new TextDecoder();
      let buf = '', bytes = 0, found = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return '';
        bytes += value.length;
        buf += dec.decode(value, { stream: true });
        if (!found) {
          const s = buf.indexOf('ytInitialPlayerResponse = ');
          if (s < 0) { if (buf.length > 300000) buf = buf.slice(-40000); continue; }
          buf = buf.slice(s); found = true;
        }
        const cap = buf.indexOf('"captionTracks":[');
        if (cap >= 0) {
          const list = trackList(buf, cap + '"captionTracks":'.length);
          if (list == null) continue;
          const tracks = list.split('"baseUrl":').slice(1).map(p => ({ lang: (p.match(/"languageCode":"([\w-]+)"/) || [])[1] || '', asr: /"kind":"asr"/.test(p) }));
          if (!tracks.length) return 'none';
          const en = l => /^en\b/i.test(l), asr = tracks.filter(t => t.asr);
          if (asr.length && !asr.some(t => en(t.lang))) return 'other';   // 自动识别出的字幕是别的语言：视频里说的不是英语
          return tracks.some(t => en(t.lang)) ? 'en' : 'other';
        }
        if (buf.indexOf('"videoDetails":') >= 0) return 'none';   // 视频信息都读到了，还没有字幕
        if (bytes > 2500000) return '';
      }
    } catch (e) { return ''; }
    finally { clearTimeout(timer); try { ctl.abort(); } catch (e) { /* 已经读完 */ } }
  }
  async function checkCC(list) {
    const known = (ccKnown && typeof ccKnown === 'object') ? ccKnown : {};
    const todo = [];
    for (const x of list) { if (known[x.v]) x.cc = known[x.v]; else if (!x.cc && isEnTitle(x.title)) todo.push(x); }
    let i = 0;
    const worker = async () => { while (i < todo.length && Date.now() - t0 < budget + 15000) { const x = todo[i++]; const c = await ccOf(x.v); if (c) x.cc = c; } };
    await Promise.all([0, 1, 2, 3, 4, 5].map(worker));
    // 查过的结果合在一起（最多留最近的 4000 个），交给外面存起来，下次不用再查
    const merged = Object.assign({}, known);
    for (const x of list) if (x.cc) { delete merged[x.v]; merged[x.v] = x.cc; }
    const keys = Object.keys(merged);
    if (keys.length > 4000) keys.slice(0, keys.length - 4000).forEach(k => delete merged[k]);
    window.__ecCC = merged;
  }
})(__WANT__, __OLD__, __SRC__, __KEEP__, __FINAL__, __CC__)
