/* 英语教练 · 文稿助手（后台）：把 YouTube 页面读到的文稿交给电脑上的英语教练 */
const SERVER = 'http://127.0.0.1:47615';

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  // 取不到文稿：把原因告诉英语教练（只接受视频编号和简单的原因代码）
  if (msg && msg.type === 'ec-fail' && /^[\w-]{11}$/.test(msg.v || '') && /^[a-z]{1,12}$/.test(msg.reason || '')) {
    fetch(`${SERVER}/__fetch/fail?v=${msg.v}&r=${msg.reason}`, { method: 'POST', headers: { 'X-EC': '1' } })
      .then(r => reply({ ok: r.ok }))
      .catch(e => reply({ ok: false, error: String(e) }));
    return true;
  }
  if (!msg || msg.type !== 'ec-tx' || !msg.data) return false;
  fetch(SERVER + '/__inbox', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-EC': '1' },
    body: JSON.stringify(msg.data)
  })
    .then(r => {
      reply({ ok: r.ok, status: r.status });
      // 软件来取文稿时打开的窗口：送到以后自动关掉
      if (r.ok && msg.close && sender.tab) setTimeout(() => chrome.tabs.remove(sender.tab.id).catch(() => {}), 1200);
    })
    .catch(e => reply({ ok: false, error: String(e) }));
  return true; // 稍后回复
});
