/* 英语教练 · 读一个 YouTube 视频的「转写文稿」（后台取文稿：Windows 版 fetchtx.ps1、Mac 版 server.py 在没有窗口的浏览器里
   打开视频页后运行这段，不用浏览器插件；那个浏览器不加载视频画面、图片和广告，页面出来得快）
   - 点开简介里的「转写文稿」，等文稿加载完、不再变化，读出全部文字；
   - 文稿不是英文（中文，或 YouTube 把语言认错了，比如认成荷兰语）：先试着在语言菜单里换成 English；
   - 返回 JSON：{ ok: true, v, title, dur, text, at }（可以直接交给软件的收件箱）或 { ok: false, reason }
     （none 没有文稿 / empty 没加载出来 / zh 只有中文 / lang 不是英文 / error 出错）。
   不用固定的等待时间：每 0.1 秒看一次，东西一出来就接着做。读的时候视频一直静音、暂停。 */
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const hush = () => document.querySelectorAll('video').forEach(vd => { vd.muted = true; if (!vd.paused) vd.pause(); });
  hush();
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
  const isZh = s => (s.match(/[\u4e00-\u9fff]/g) || []).length > (s.match(/[A-Za-z]/g) || []).length;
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
  // 找简介里的「转写文稿」按钮并点开：0.8 秒还没出来就展开简介（之后每 2.5 秒再试一次）；15 秒还没有就当这个视频没有文稿
  async function openPanel() {
    const sel = 'ytd-video-description-transcript-section-renderer button';
    const t0 = Date.now();
    let expandedAt = 0;
    while (Date.now() - t0 < 15000) {
      const b = document.querySelector(sel);
      if (b) { b.click(); return true; }
      if (unavailable()) return false;
      const more = document.querySelector('ytd-watch-metadata #expand');
      if (more && Date.now() - t0 > 800 && Date.now() - expandedAt > 2500) { more.click(); expandedAt = Date.now(); }
      await sleep(100);
    }
    return false;
  }
  // 等文稿出来、不再变多（0.35 秒没变），读出面板里的文字。prev：刚换了语言，等新的文稿替换旧的
  async function readPanel(prev) {
    const t0 = Date.now();
    let n = -1, since = Date.now(), lastLen = -1;
    while (Date.now() - t0 < 25000) {
      await sleep(100);
      const k = segs().length;
      if (k > 0) {
        if (k !== n) { n = k; since = Date.now(); continue; }
        if (Date.now() - since < 350) continue;
        const p = findPanel();
        const t = p ? p.innerText : '';
        if (prev && t === prev && Date.now() - t0 < 8000) continue;
        if (t) return t;
      } else {
        // 认不出句子的旧页面：按面板文字长度不再变化来判断
        const p = findPanel();
        const t = p ? p.innerText : '';
        if (!t || (prev && t === prev && Date.now() - t0 < 8000)) continue;
        if (t.length === lastLen && Date.now() - since >= 300) return t;
        if (t.length !== lastLen) { lastLen = t.length; since = Date.now(); }
      }
    }
    const p = findPanel();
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
  const done = o => { clearInterval(quiet); hush(); return JSON.stringify(o); };
  try {
    const v = new URLSearchParams(location.search).get('v') || '';
    // 视频页本身就写着有没有字幕（页面里的播放信息）：一条字幕都没有（比如音乐、游戏实况），不用再等 15 秒找「转写文稿」按钮
    const pr = window.ytInitialPlayerResponse;
    if (pr && pr.videoDetails && pr.videoDetails.videoId === v && pr.playabilityStatus && pr.playabilityStatus.status === 'OK' && !pr.captions) {
      return done({ ok: false, reason: 'none' });
    }
    if (!findPanel() && !(await openPanel())) return done({ ok: false, reason: 'none' });
    let t = await readPanel();
    if (!t) return done({ ok: false, reason: 'empty' });
    if ((isZh(t) || notEnglish(t)) && await switchToEnglish()) t = await readPanel(t);
    if (isZh(t)) return done({ ok: false, reason: 'zh' });
    if (notEnglish(t)) return done({ ok: false, reason: 'lang' });
    const title = document.title.replace(/^\(\d+\)\s*/, '').replace(/ - YouTube$/, '');
    return done({ ok: true, v, title, dur: 0, text: t, at: Date.now() });
  } catch (e) {
    return done({ ok: false, reason: 'error', detail: String(e && e.message || e) });
  }
})()
