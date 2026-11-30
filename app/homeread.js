/* 英语教练 · 读「我的 YouTube 主页」/ 某个分类 / 搜索结果
   homeread.ps1 在没有窗口的浏览器里打开 YouTube 首页（搜索时打开搜索结果页）后，在页面里运行这段：
   - 首页：等视频格子加载出来，读出每个视频的编号、标题、频道、时长和「几天前」，跳过广告和 Shorts；
     不够就往下滚让 YouTube 继续加载；主列表到底了，再依次点首页上方的分类接着读。
   - 分类（src.chip）：先点首页上方的这个分类，再往下滚着读。
   - 搜索（src.q）：读搜索结果列表，往下滚着读。
   old 是之前已经读到的列表（「加载更多」时用，来源要一样）：新读到的接在后面，重复的不要。
   只读视频列表，不读别的。
   __WANT__、__OLD__、__SRC__ 由 homeread.ps1 换成数字、上次的列表和来源。 */
(async (wantNew, old, src, keep) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  src = src || {};
  const chipWanted = src.chip || '', query = src.q || '';
  const sameSrc = o => !!o && (o.src ? (o.src.chip || '') : '') === chipWanted && (o.src ? (o.src.q || '') : '') === query;
  const prev = (old && old.signedIn !== undefined && sameSrc(old)) ? old : {};
  const oldItems = Array.isArray(prev.items) ? prev.items : [];
  const seen = new Set(oldItems.map(x => x.v));
  const limit = Math.min(500, oldItems.length + wantNew + 80);
  const isSearch = () => location.pathname === '/results';

  // 一个视频格子 / 一条搜索结果 → { v, title, ch, dur, info }
  function readBox(item) {
    if (item.closest('ytd-ad-slot-renderer, ytd-reel-shelf-renderer, ytd-promoted-sparkles-web-renderer')) return null;
    if (item.querySelector('ytd-ad-slot-renderer, ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2')) return null;
    const a = item.querySelector('a[href*="/watch?v="]');
    const m = a && a.getAttribute('href').match(/[?&]v=([\w-]{11})/);
    if (!m) return null;
    const tEl = item.querySelector('.ytLockupMetadataViewModelTitle, a#video-title, #video-title, h3 a, h3');
    const title = ((tEl && (tEl.getAttribute('title') || tEl.textContent)) || '').trim().replace(/\s+/g, ' ');
    if (!title) return null;
    const chEl = item.querySelector('ytd-channel-name a, #channel-name a')
      || Array.from(item.querySelectorAll('a[href^="/@"], a[href^="/channel/"]')).find(x => x.textContent.trim());
    const ch = chEl ? chEl.textContent.trim().replace(/\s+/g, ' ') : '';
    const dur = Array.from(item.querySelectorAll('badge-shape, ytd-thumbnail-overlay-time-status-renderer'))
      .map(b => b.textContent.trim()).find(t => /^\d{1,2}(:\d\d){1,2}$/.test(t)) || '';
    const info = Array.from(item.querySelectorAll('.ytContentMetadataViewModelMetadataText, #metadata-line span'))
      .map(s => s.textContent.trim().replace(/\s+/g, ' ')).filter(t => t && t !== ch && t.length < 40);
    return { v: m[1], title: title.slice(0, 200), ch: ch.slice(0, 80), dur, info: info.slice(0, 3) };
  }
  function boxes() {
    if (isSearch()) {
      const root = document.querySelector('ytd-search');
      return root ? Array.from(root.querySelectorAll('ytd-video-renderer, yt-lockup-view-model')) : [];
    }
    const grid = document.querySelector('ytd-browse[page-subtype="home"] ytd-rich-grid-renderer') || document.querySelector('ytd-rich-grid-renderer');
    return grid ? Array.from(grid.querySelectorAll('ytd-rich-item-renderer')) : [];
  }
  function readAll() {
    const out = [], got = new Set();
    for (const b of boxes()) {
      const x = readBox(b);
      if (!x || got.has(x.v)) continue;
      got.add(x.v); out.push(x);
      if (out.length >= limit) break;
    }
    return out;
  }
  // 新读到的视频（之前没有的）按读到的顺序存起来；换分类后格子会整个换掉，所以边读边存
  const found = new Map();
  const harvest = () => { for (const x of readAll()) if (!seen.has(x.v) && !found.has(x.v)) found.set(x.v, x); };
  const firstId = () => { const b = boxes()[0], a = b && b.querySelector('a[href*="/watch?v="]'); const m = a && a.getAttribute('href').match(/[?&]v=([\w-]{11})/); return m ? m[1] : ''; };
  const signInBtn = () => !!document.querySelector('ytd-masthead a[href*="ServiceLogin"]');
  const chipEls = () => Array.from(document.querySelectorAll('ytd-feed-filter-chip-bar-renderer yt-chip-cloud-chip-renderer, ytd-browse yt-chip-cloud-chip-renderer'));
  const chipName = c => c.textContent.trim().replace(/\s+/g, ' ');
  const t0 = Date.now(), budget = 60000;

  // 1. 等第一批视频出来（最多 15 秒；没登录的首页是空的，看到「登录」按钮就不用等满）
  while (!keep && Date.now() - t0 < 15000) {
    const n = readAll().length;
    if (n >= 6) { await sleep(250); break; }
    await sleep(300);
    if (Date.now() - t0 > 6000 && !n && signInBtn() && !isSearch()) break;
  }
  const signedIn = !!document.querySelector('#avatar-btn') && !signInBtn();
  const chipList = isSearch() ? [] : chipEls().map(chipName).filter(Boolean);

  // 往下滚，让 YouTube 继续加载，直到新视频够了。一有新格子就继续（最多等 2 秒）；连续 3 次没变多就是到底了，返回 true
  async function scrollFeed() {
    harvest();
    let still = 0;
    while (found.size < wantNew && Date.now() - t0 < budget) {
      const n = boxes().length;
      window.scrollTo(0, document.documentElement.scrollHeight);
      let grew = false;
      for (let w = 0; w < 8 && !grew; w++) { await sleep(250); grew = boxes().length > n; }
      if (grew) await sleep(250);
      harvest();
      still = grew ? 0 : still + 1;
      if (still >= 3) return true;
    }
    return false;
  }
  // 点首页上方的一个分类，等列表换成这个分类的视频
  async function openChip(name) {
    const chip = chipEls().find(c => chipName(c) === name);
    if (!chip) return false;
    const before = firstId();
    window.scrollTo(0, 0);
    (chip.querySelector('button, chip-shape, a') || chip).click();
    for (let i = 0; i < 16; i++) { await sleep(400); if (firstId() && firstId() !== before) break; }
    await sleep(400);
    return true;
  }

  let mainEnded = !!prev.mainEnded, ended = false, chipCount = 0;
  const chipsDone = Array.isArray(prev.chipsDone) ? prev.chipsDone.slice() : [];
  if (query) {
    // 搜索结果
    ended = await scrollFeed();
  } else if (chipWanted) {
    // 某个分类
    if (keep || await openChip(chipWanted)) ended = await scrollFeed();
    else ended = true;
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
  const ok = signedIn || !!query;   // 搜索不登录也能用
  const added = ok ? Array.from(found.values()).slice(0, limit) : [];
  return JSON.stringify({ signedIn, src: { chip: chipWanted, q: query }, items: ok ? oldItems.concat(added) : [], added: added.length, ended,
    mainEnded, chipsDone, chips: chipCount, chipList, at: prev.at || Date.now(), moreAt: Date.now() });
})(__WANT__, __OLD__, __SRC__, __KEEP__)
