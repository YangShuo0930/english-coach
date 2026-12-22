/* 英语教练 · 读一个 YouTube 视频的「转写文稿」（后台取文稿：Windows 版 fetchtx.ps1、Mac 版 server.py 在没有窗口的浏览器里
   运行这段，不用浏览器插件；那个浏览器一直留着用，不加载视频画面、播放器、图片和广告，只要文字）
   这是一个函数，调用的时候在后面接上 ('视频编号', 'load' 或 'switch')：
   - load：整页打开了这个视频，页面一开始加载就运行，东西一出来就接着做；
   - switch：在已经开着的 YouTube 页面里直接换到这个视频（和你在 YouTube 上点下一个视频一样，不用重新加载整个网站，最快）。
     换的时候要确认「转写文稿」按钮确实是这个视频的；有一点不确定就返回 switch，由外面改成整页打开，绝不拿错文稿。
   - 点开简介里的「转写文稿」，等文稿出齐，读出全部文字；
   - 文稿不是英文（中文，或 YouTube 把语言认错了，比如认成荷兰语）：先试着在语言菜单里换成 English；
   - 返回 JSON：{ ok: true, v, title, dur, text, at, src: 'bg' }（可以直接交给软件的收件箱）或 { ok: false, reason }
     （none 没有文稿 / empty 没加载出来 / zh 只有中文 / lang 不是英文 / switch 换不过去，要整页打开 / error 出错）。 */
(async (want, how) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const hush = () => document.querySelectorAll('video').forEach(vd => { vd.muted = true; if (!vd.paused) vd.pause(); });
  const quiet = setInterval(hush, 250);
  const FOREIGN = new Set(('de het een en van ik je zo dat niet hij uw wanneer voor met zijn ook maar wat naar wordt heeft ' +
    'der und ist nicht ich sie wir das mit auf ein eine auch sehr le les et est vous nous une des pas qui avec mais sur ' +
    'el los las que es una por para con pero muy como del está il che non sono della não uma você são').split(' '));
  const ENW = new Set('the and to of a in is that it you we this for was are have i be with on not they so but what'.split(' '));
  function notEnglish(text) {
    const w = String(text || '').toLowerCase().replace(/\d+:\d+/g, ' ').match(/[a-zà-ÿ']+/g) || [];
    if (w.length < 40) return false;
    let f = 0, e = 0;
    for (const x of w) { if (FOREIGN.has(x)) f++; else if (ENW.has(x)) e++; }
    return f / w.length > 0.04 || e / w.length < 0.08;
  }
  // 时间后面的「8秒钟」「1分钟6秒钟」是 YouTube 给读屏软件用的时间，不算文稿里的中文
  const isZh = s => {
    s = s.replace(/\d+\s*(小时|分钟|秒钟|分|秒)/g, '');
    return (s.match(/[\u4e00-\u9fff]/g) || []).length > (s.match(/[A-Za-z]/g) || []).length;
  };
  // 文稿里的一句一句（新旧两种页面都认）
  const SEG = 'ytd-transcript-segment-renderer, transcript-segment-view-model';
  const segs = () => document.querySelectorAll(SEG);
  // 文稿面板：先按文稿里的句子找（便宜）；找不到再按旧办法（面板里有 3 个以上时间）
  function findPanel() {
    const s = document.querySelector(SEG);
    const p = s && s.closest('ytd-engagement-panel-section-list-renderer');
    if (p) return p;
    const ps = Array.from(document.querySelectorAll('ytd-engagement-panel-section-list-renderer'));
    const ok = x => (x.textContent.match(/\d:\d\d/g) || []).length >= 3;
    return ps.find(x => /transcript/i.test(x.getAttribute('target-id') || '') && ok(x))
      || ps.find(x => x.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED' && ok(x)) || null;
  }
  function unavailable() {
    const e = document.querySelector('yt-playability-error-supported-renderers');
    return !!(e && !e.hasAttribute('hidden') && e.getBoundingClientRect().height > 0);
  }
  // 这个视频的播放信息（有没有字幕、标题、时长）。整页打开的写在页面里，换视频的由页面的「换好了」消息带来
  let info = null;
  const mine = p => (p && p.videoDetails && p.videoDetails.videoId === want ? p : null);
  const getInfo = () => info || (how === 'load' ? (info = mine(window.ytInitialPlayerResponse)) : null);
  const noCaptions = () => { const p = getInfo(); return !!(p && p.playabilityStatus && p.playabilityStatus.status === 'OK' && !p.captions); };
  // 简介里的「转写文稿」按钮。换视频的时候，按钮自己带的参数里要有这个视频的编号才算（不然还是上一个视频的）
  function txButton() {
    const r = document.querySelector('ytd-video-description-transcript-section-renderer');
    const b = r && r.querySelector('button');
    if (!b || how === 'load') return b;
    try {
      const m = JSON.stringify(r.data || {}).match(/"params":"([^"]+)"/);
      return m && atob(decodeURIComponent(m[1]).replace(/-/g, '+').replace(/_/g, '/')).includes(want) ? b : null;
    } catch (e) { return null; }
  }
  // 找按钮并点开：简介出来 0.8 秒还没有按钮就展开简介（之后每 2.5 秒再试一次）。
  // 整页打开的等 15 秒还没有就当这个视频没有文稿；换视频的只等 4 秒，不行就整页打开再看
  async function openPanel() {
    const t0 = Date.now(), limit = how === 'load' ? 15000 : 4000;
    let moreAt = 0, expandedAt = 0;
    while (Date.now() - t0 < limit) {
      const b = txButton();
      if (b) { b.click(); return 'ok'; }
      if (noCaptions() || (how === 'load' && unavailable())) return 'none';
      const more = document.querySelector('ytd-watch-metadata #expand');
      if (more && !moreAt) moreAt = Date.now();
      if (more && Date.now() - moreAt > 800 && Date.now() - expandedAt > 2500) { more.click(); expandedAt = Date.now(); }
      await sleep(20);
    }
    return how === 'load' ? 'none' : 'switch';
  }
  // 等文稿出来、不再变多（0.15 秒没变），读出面板里的文字。prev：刚换了语言，等新的文稿替换旧的。
  // 换视频的：等太久还没有就算了（越长的视频给的时间越多），整页打开再读
  async function readPanel(prev) {
    const p0 = getInfo(), len = +(p0 && p0.videoDetails.lengthSeconds) || 0;
    const t0 = Date.now(), limit = how === 'load' ? 25000 : Math.min(15000, 2500 + len / 3);
    let n = -1, since = Date.now(), lastLen = -1;
    while (Date.now() - t0 < limit) {
      await sleep(20);
      const k = segs().length;
      if (k > 0) {
        if (k !== n) { n = k; since = Date.now(); continue; }
        if (Date.now() - since < (prev ? 350 : 150)) continue;
        const p = findPanel();
        const t = p ? p.innerText : '';
        if (prev && t === prev && Date.now() - t0 < 8000) continue;
        if (t) return t;
      } else if (how === 'load') {
        // 认不出句子的旧页面：按面板文字长度不再变化来判断（这样找比较慢，0.1 秒看一次）
        await sleep(80);
        const p = findPanel();
        const t = p ? p.innerText : '';
        if (!t || (prev && t === prev && Date.now() - t0 < 8000)) continue;
        if (t.length === lastLen && Date.now() - since >= 300) return t;
        if (t.length !== lastLen) { lastLen = t.length; since = Date.now(); }
      }
    }
    const p = how === 'load' ? findPanel() : null;
    return p ? p.innerText : '';
  }
  async function switchToEnglish() {
    const p = findPanel();
    if (!p) return false;
    const items = Array.from(p.querySelectorAll('ytd-transcript-footer-renderer tp-yt-paper-item, ytd-transcript-footer-renderer yt-dropdown-menu a'));
    const en = items.find(x => /^\s*English\b/i.test(x.textContent || ''));
    if (!en) return false;
    const opener = p.querySelector('ytd-transcript-footer-renderer yt-dropdown-menu tp-yt-paper-button, ytd-transcript-footer-renderer #label');
    if (opener) { opener.click(); await sleep(300); }
    en.click();
    await sleep(300);
    return true;
  }
  // 面板上的时间只到秒（0:11），面板自己的数据里有每一段准确的开始时间（11.34 秒）。
  // 能读到就换成带小数的时间（软件按它算每句话从哪里开始、到哪里停）；读不全、对不上就还用面板上的文字
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();
  function preciseText(shown) {
    try {
      const out = [];
      const walk = (o, depth) => {
        if (!o || typeof o !== 'object' || depth > 60) return;
        if (Array.isArray(o)) { for (const x of o) walk(x, depth + 1); return; }
        const mm = o.macroMarkersPanelItemViewModel;
        if (mm) {
          const we = mm.onTap && mm.onTap.innertubeCommand && mm.onTap.innertubeCommand.watchEndpoint;
          const items = (mm.item && mm.item.timelineItemViewModel && mm.item.timelineItemViewModel.contentItems) || [];
          const seg = items.map(c => c && c.transcriptSegmentViewModel).find(Boolean);
          if (seg && seg.simpleText && we && typeof we.startTimeSeconds === 'number') out.push([we.startTimeSeconds, seg.simpleText]);
          return;
        }
        for (const k in o) walk(o[k], depth + 1);
      };
      const p = findPanel();
      if (p && p.data) walk(p.data, 0);
      if (!out.length) {
        // 旧样式的文稿面板：每一段自己带着 startMs
        segs().forEach(el => {
          const d = el.data, ms = d && (d.startMs != null ? d.startMs : d.transcriptSegmentRenderer && d.transcriptSegmentRenderer.startMs);
          const tx = el.querySelector('.segment-text, yt-formatted-string');
          if (ms != null && tx) out.push([+ms / 1000, tx.textContent]);
        });
      }
      const n = segs().length, all = norm(shown);
      if (out.length < 3 || (n && out.length < n * 0.9)) return null;
      for (let i = 1; i < out.length; i++) if (!(out[i][0] >= out[i - 1][0] - 0.01)) return null;
      // 核对：确实是面板上这份文稿（开头、中间、结尾三段都在面板文字里）
      for (const k of [0, out.length >> 1, out.length - 1]) { const x = norm(out[k][1]).slice(0, 40); if (x && !all.includes(x)) return null; }
      const ts = x => { const h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), s = (x % 60).toFixed(2).padStart(5, '0'); return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + s; };
      return out.map(([t, x]) => ts(t) + '\n' + norm(x)).join('\n');
    } catch (e) { return null; }
  }
  const onFinish = e => { try { info = mine(e.detail.response.playerResponse) || info; } catch (x) { /* 忽略 */ } };
  const done = o => {
    clearInterval(quiet);
    document.removeEventListener('yt-navigate-finish', onFinish);
    hush();
    return JSON.stringify(o);
  };
  const fail = reason => done({ ok: false, reason });
  try {
    if (how === 'switch') {
      const app = document.querySelector('ytd-app');
      if (!app || new URLSearchParams(location.search).get('v') === want) return fail('switch');
      document.addEventListener('yt-navigate-finish', onFinish);
      segs().forEach(x => x.remove());   // 上一个视频的文稿先拿掉，之后出现的句子就一定是新的
      app.dispatchEvent(new CustomEvent('yt-navigate', { bubbles: true, composed: true, detail: { endpoint: {
        commandMetadata: { webCommandMetadata: { url: '/watch?v=' + want, webPageType: 'WEB_PAGE_TYPE_WATCH', rootVe: 3832 } },
        watchEndpoint: { videoId: want } } } }));
    } else {
      while (!document.body) await sleep(15);
    }
    if (how === 'switch' || !findPanel()) {
      const r = await openPanel();
      if (r !== 'ok') return fail(r);
    }
    let t = await readPanel();
    if (!t) return fail(how === 'load' ? 'empty' : 'switch');
    if (how === 'switch') {
      // 最后再核对一次：页面确实在这个视频上，文稿也不是上一个视频的；不是英文的交给整页打开去处理
      if (new URLSearchParams(location.search).get('v') !== want || t === window.__ecLast || isZh(t) || notEnglish(t)) return fail('switch');
    } else if ((isZh(t) || notEnglish(t)) && await switchToEnglish()) t = await readPanel(t);
    if (isZh(t)) return fail('zh');
    if (notEnglish(t)) return fail('lang');
    window.__ecLast = t;
    const p = getInfo();
    const title = (p && p.videoDetails.title) || document.title.replace(/^\(\d+\)\s*/, '').replace(/ - YouTube$/, '');
    // src: 'bg' = 后台取的：软件收到后只是存好，不会自己跳到这个视频
    return done({ ok: true, v: want, title, dur: 0, text: preciseText(t) || t, at: Date.now(), src: 'bg' });
  } catch (e) {
    return done({ ok: false, reason: how === 'switch' ? 'switch' : 'error', detail: String(e && e.message || e) });
  }
})
