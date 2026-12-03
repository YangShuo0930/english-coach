/* 英语教练 · 读「我的 YouTube 主页」/ 某个分类 / 搜索结果
   homeread.ps1（Mac 版是 server.py）在没有窗口的浏览器里打开 YouTube 首页（搜索时打开搜索结果页）后，在页面里运行这段：
   - 首页：等视频格子加载出来，读出每个视频的编号、标题、频道、时长和「几天前」，跳过广告和 Shorts；
     不够就往下滚让 YouTube 继续加载；主列表到底了，再依次点首页上方的分类接着读。
   - 分类（src.chip）：先点首页上方的这个分类，等列表真的换成这个分类的视频（分类按钮变成选中、前面的视频换成新的、
     不再变化），再往下滚着读。分类里夹着的横排（Shorts、新闻、「探索更多」）不按分类筛选，跳过。
   - 搜索（src.q）：读搜索结果列表，往下滚着读。
   old 是之前已经读到的列表（「加载更多」、或者分两次读时用，来源要一样）：新读到的接在后面，重复的不要。
   keep：页面已经停在这个来源上（上一次读完留着的），不用重新等、不用再点分类，直接接着往下读。
   final：这是这一轮的最后一次读（分两次读时，第一次先读十几个让软件马上显示，第二次再读剩下的）。
   只读视频列表，不读别的。
   __WANT__、__OLD__、__SRC__、__KEEP__、__FINAL__ 由 homeread.ps1 / server.py 换成具体的值。 */
(async (wantNew, old, src, keep, final) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  src = src || {};
  const chipWanted = src.chip || '', query = src.q || '';
  // 分类在软件里记的名字和页面上的语言可能不一样（比如一个是中文一个是英文）：名字找不到时，按它在分类栏里的位置找
  const chipIdx = Number.isInteger(src.chipIdx) ? src.chipIdx : -1, chipTotal = Number.isInteger(src.chipTotal) ? src.chipTotal : 0;
  const sameSrc = o => !!o && (o.src ? (o.src.chip || '') : '') === chipWanted && (o.src ? (o.src.q || '') : '') === query;
  const prev = (old && old.signedIn !== undefined && sameSrc(old)) ? old : {};
  const oldItems = Array.isArray(prev.items) ? prev.items : [];
  const seen = new Set(oldItems.map(x => x.v));
  const limit = Math.min(500, oldItems.length + wantNew + 80);
  const isSearch = () => location.pathname === '/results';
  const chipEls = () => Array.from(document.querySelectorAll('ytd-feed-filter-chip-bar-renderer yt-chip-cloud-chip-renderer, ytd-browse yt-chip-cloud-chip-renderer'));
  const chipName = c => c.textContent.trim().replace(/\s+/g, ' ');
  const isAll = name => /^(全部|All)$/i.test(name);
  const isSel = c => c.hasAttribute('selected') || c.getAttribute('aria-selected') === 'true' || !!c.querySelector('[aria-selected="true"], [aria-pressed="true"]');
  // 现在选着首页上方的某个分类（不是「全部」）：横排里的视频不属于这个分类，不要
  const selChip = () => chipEls().find(isSel);
  let inChip = !isSearch() && !!selChip() && !isAll(chipName(selChip()));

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
  const signInBtn = () => !!document.querySelector('ytd-masthead a[href*="ServiceLogin"]');
  const t0 = Date.now(), budget = 60000;

  // 1. 等第一批视频出来（最多 15 秒；没登录的首页是空的，看到「登录」按钮就不用等满）
  while (!keep && Date.now() - t0 < 15000) {
    const n = readAll().length;
    if (n >= 6) { await sleep(200); break; }
    await sleep(200);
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
  if (query) {
    // 搜索结果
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
  const ok = signedIn || !!query;   // 搜索不登录也能用
  const added = ok ? Array.from(found.values()).slice(0, limit) : [];
  return JSON.stringify({ signedIn, src: { chip: chipWanted, q: query }, items: ok ? oldItems.concat(added) : [], added: added.length, ended,
    mainEnded, chipsDone, chips: chipCount, chipList, chipOk, partial: !final, at: prev.at || Date.now(), moreAt: Date.now() });
})(__WANT__, __OLD__, __SRC__, __KEEP__, __FINAL__)
