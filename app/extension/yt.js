/* 英语教练 · 文稿助手：在 YouTube 视频页面读取「转写文稿」，送到英语教练的「精听」。
   - 网址末尾带 #ec（从英语教练打开来看的视频）：自动读取并发送，读完把文稿面板关掉，免得看视频时被字幕干扰。
   - 网址末尾带 #ecfetch（精听里选了视频，软件来取文稿）：静音、不播放，读完发送后自动关掉这个窗口。
   - 其他视频：点页面左上角的「发到英语教练」按钮发送。 */
(() => {
  const AUTO_KEY = 'ec-auto';
  const vidOf = () => new URLSearchParams(location.search).get('v');
  const modeOf = h => (/(^|[&#])ecfetch($|&)/.test(h) ? 'fetch' : /(^|[&#])ec($|&)/.test(h) ? 'watch' : null);
  const startMode = location.pathname === '/watch' && vidOf() ? modeOf(location.hash.slice(1)) : null;
  if (startMode) { try { sessionStorage.setItem(AUTO_KEY, vidOf() + '|' + startMode); } catch (e) { /* 忽略 */ } }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let btn = null, busy = false, sentFor = null, hideTimer = null, scheduled = null, quiet = null;

  // 提示框放在左上角（YouTube 标志下面），窗口比屏幕高时也看得到
  function label(text, hideAfter) {
    if (!btn || !btn.isConnected) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.style.cssText = 'position:fixed;z-index:2147483647;left:16px;top:66px;max-width:320px;padding:9px 14px;border:0;border-radius:4px;' +
        'background:#1e1f22;color:#fff;font:13px/1.45 "Segoe UI","Microsoft YaHei UI",sans-serif;text-align:left;' +
        'box-shadow:0 8px 24px rgba(0,0,0,.35);cursor:pointer;opacity:.94';
      btn.addEventListener('click', () => send('manual'));
      (document.body || document.documentElement).appendChild(btn);
    }
    clearTimeout(hideTimer);
    btn.style.display = '';
    btn.textContent = text;
    if (hideAfter) hideTimer = setTimeout(() => { if (btn) btn.style.display = 'none'; }, hideAfter);
  }
  // 只取文稿时：让视频保持静音、暂停
  function keepQuiet(on) {
    clearInterval(quiet);
    quiet = null;
    if (!on) return;
    const hush = () => document.querySelectorAll('video').forEach(vd => { vd.muted = true; if (!vd.paused) vd.pause(); });
    hush();
    quiet = setInterval(hush, 250);
  }
  function findPanel() {
    const ps = Array.from(document.querySelectorAll('ytd-engagement-panel-section-list-renderer'));
    const ok = x => (x.innerText.match(/\d:\d\d/g) || []).length >= 3;
    return ps.find(x => /transcript/i.test(x.getAttribute('target-id') || '') && ok(x))
      || ps.find(x => x.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED' && ok(x)) || null;
  }
  // 视频打不开（不存在、被删除、不能播放）：YouTube 会显示一块错误提示
  function unavailable() {
    const e = document.querySelector('yt-playability-error-supported-renderers');
    return !!(e && !e.hasAttribute('hidden') && e.getBoundingClientRect().height > 0);
  }
  async function openPanel() {
    // 按时间算（后台没有窗口时计时器会变慢）：15 秒还找不到「转写文稿」按钮，就当这个视频没有文稿
    const end = Date.now() + 15000;
    for (let i = 0; Date.now() < end; i++) {
      if (document.querySelector('ytd-video-description-transcript-section-renderer button')) break;
      if (unavailable()) return false;
      const more = document.querySelector('ytd-watch-metadata #expand');
      if (more && i % 6 === 0) more.click();
      await sleep(500);
    }
    const b = document.querySelector('ytd-video-description-transcript-section-renderer button');
    if (!b) return false;
    b.click();
    return true;
  }
  function closePanel(p) {
    const x = p && p.querySelector('#visibility-button button, #visibility-button yt-button-shape button');
    if (x) x.click();
    const less = document.querySelector('ytd-watch-metadata #collapse');
    if (less) less.click();
  }
  // 文稿是不是英文：YouTube 有时把带口音的英语认成别的语言（比如荷兰语），自动字幕就成了乱码（规则和软件里的一样）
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
  // 读文稿面板里的文字：等它不再变化
  async function readPanel(prev) {
    let t = '', last = -1;
    for (let i = 0; i < 60; i++) {
      await sleep(300);
      const p = findPanel();
      t = p ? p.innerText : '';
      if (prev && t === prev && i < 25) continue;   // 刚换了语言：等新的文稿出来
      if (t && t.length === last) break;
      last = t.length;
    }
    return t;
  }
  // 文稿面板底部的语言菜单里有 English 就换过去；没有就返回 false
  async function switchToEnglish() {
    const p = findPanel();
    if (!p) return false;
    const items = Array.from(p.querySelectorAll('ytd-transcript-footer-renderer tp-yt-paper-item, ytd-transcript-footer-renderer yt-dropdown-menu a'));
    const en = items.find(x => /^\s*English\b/i.test(x.textContent || ''));
    if (!en) return false;
    const opener = p.querySelector('ytd-transcript-footer-renderer yt-dropdown-menu tp-yt-paper-button, ytd-transcript-footer-renderer #label');
    if (opener) { opener.click(); await sleep(400); }
    en.click();
    await sleep(800);
    return true;
  }
  // 软件来取文稿时取不到：马上告诉英语教练原因，它就能显示出来，并接着取下一个视频
  function fail(mode, v, reason) {
    if (mode !== 'fetch') return;
    chrome.runtime.sendMessage({ type: 'ec-fail', v, reason }).catch(() => {});
  }
  async function send(mode) {
    const v = vidOf();
    if (busy || !v) return;
    busy = true;
    try {
      label(mode === 'fetch' ? '正在为英语教练读取文稿，读完会自动关上这个窗口……' : '正在读取文稿……');
      let p = findPanel();
      const wasOpen = !!p;
      if (!p && !(await openPanel())) { label('这个视频没有「转写文稿」，只能在英语教练里手动粘贴'); fail(mode, v, 'none'); return; }
      let t = await readPanel();
      if (!t) { label('文稿没加载出来，点我再试一次'); fail(mode, v, 'empty'); return; }
      const isZh = s => (s.match(/[\u4e00-\u9fff]/g) || []).length > (s.match(/[A-Za-z]/g) || []).length;
      // 不是英文（中文或别的语言）：先试着在语言菜单里换成 English
      if ((isZh(t) || notEnglish(t)) && await switchToEnglish()) t = await readPanel(t);
      if (isZh(t)) { label('现在的文稿是中文的：请在文稿面板里换成 English（英语），再点我'); fail(mode, v, 'zh'); return; }
      if (notEnglish(t)) { label('这个视频没有英文字幕（YouTube 把语音认成了别的语言），没法精听'); fail(mode, v, 'lang'); return; }
      p = findPanel();
      if (mode === 'watch' && !wasOpen) closePanel(p);
      const title = document.title.replace(/^\(\d+\)\s*/, '').replace(/ - YouTube$/, '');
      // src / how：软件靠这个分辨——只有你亲手点了「发到英语教练」（manual），软件才会切换到这个视频；自动带回来的只存好
      const res = await chrome.runtime.sendMessage({ type: 'ec-tx', close: mode === 'fetch', data: { v, title, dur: 0, text: t, at: Date.now(), src: 'ext', how: mode } });
      if (res && res.ok) {
        sentFor = v;
        label(mode === 'fetch' ? '文稿已送到英语教练，窗口马上关上' : '文稿已送到英语教练，回到软件就能精听', 10000);
      } else label('没送到：请先打开英语教练软件，再点我');
    } catch (e) {
      label('出错了，点我再试一次');
      fail(mode, v, 'error');
    } finally {
      busy = false;
    }
  }
  function onPage() {
    const v = vidOf();
    if (location.pathname !== '/watch' || !v) { if (btn) btn.remove(); btn = null; return; }
    let mode = modeOf(location.hash.slice(1));
    try {
      const saved = (sessionStorage.getItem(AUTO_KEY) || '').split('|');
      if (saved[0] === v && saved[1]) mode = saved[1];
      sessionStorage.removeItem(AUTO_KEY);
    } catch (e) { /* 忽略 */ }
    if (mode === 'fetch') keepQuiet(true);
    if (sentFor !== v && !busy) label(mode === 'fetch' ? '正在为英语教练读取文稿……' : '发到英语教练');
    if (mode && sentFor !== v && scheduled !== v) {
      scheduled = v;
      setTimeout(() => send(mode), 1500);
    }
  }
  // YouTube 换视频时不会重新加载页面，要听它自己的「换页完成」事件
  window.addEventListener('yt-navigate-finish', onPage);
  document.addEventListener('yt-navigate-finish', onPage);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onPage);
  else onPage();
})();
