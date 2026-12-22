# English Coach · 英语教练

Practise English listening **sentence by sentence** with YouTube videos — a free, open-source desktop app for Windows.

Each sentence plays and then stops, subtitles stay hidden until you want them, and every word is one click away from its meaning.

**Website: [yangshuo0930.github.io/english-coach](https://yangshuo0930.github.io/english-coach/)**, with a 48-second video tour (AI Chinese voice-over made with the open-source [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS), bilingual captions).

**[Try the browser listening demo](https://yangshuo0930.github.io/english-coach/practice/)**. Practise two short job interview and workplace lessons with replay, slower playback and word-by-word checks. [浏览器听写练习](https://yangshuo0930.github.io/english-coach/practice/)

![A silent preview: pick a video, listen sentence by sentence, look up a word, save it, and see it in Saved and Study time](docs/demo.webp)

*Silent preview. Watch the tour with sound on the [website](https://yangshuo0930.github.io/english-coach/), or [download the MP4](docs/demo.mp4?raw=true) (about 3.6 MB).*

[中文说明见下方](#中文说明)

---

## Features

- **Sentence-by-sentence listening** — the video stops after every sentence. Replay (↑), slow down to 0.75× / 0.5×, show or hide subtitles (↓), go to the previous / next sentence (← →), or drag the progress bar to jump to any sentence.
- **No waiting** — the player is ready as soon as you open a video. Subtitles usually arrive within a few seconds and pick up from the sentence that's playing. The first videos in each list get their subtitles prepared in advance.
- **Listen first** — subtitles start hidden, and sentences you haven't reached yet are blurred in the transcript.
- **Click a word for its meaning** — phonetics, Chinese meanings, and a read-aloud button. Select a few words to look up a phrase.
- **Saved expressions** — save words and phrases together with where they appeared: the video, the time, the original sentence with its context, English learner definitions and example sentences.
- **Saved videos** — bookmark any video to come back to later.
- **Words** — words you looked up and expressions you saved come back for review on a spaced schedule based on the forgetting curve.
- **BBC 6 Minute English** — browse the episode list and open any episode to practise it sentence by sentence.
- **Your YouTube** — browse your own YouTube home feed, categories and search results inside the app (optional sign-in in the app's own YouTube window). Open a channel to see its videos and playlists, filter by upload date, and skip videos you've already watched.
- **Video size** — drag the divider to make the video larger or smaller.
- **Study time** — automatic study-time tracking, a daily goal from 30 to 240 minutes, sentences practised per day, a 7-day chart and a 30-day calendar.
- **History** — every video you have listened to, with how far you got.
- **Talk about it with Claude** — one click opens a Claude chat with the video and transcript filled in, so you can discuss it and practise speaking.
- **Day / night mode**, **English / Chinese interface**, and a choice of fonts.

| Picks | Saved expressions |
|---|---|
| ![Picks](docs/screenshots/picks.png) | ![Saved expressions](docs/screenshots/saved.png) |

| Study time | Night mode |
|---|---|
| ![Study time](docs/screenshots/study.png) | ![Night mode](docs/screenshots/dark.png) |

| Words (example data) |
|---|
| ![Words](docs/screenshots/words.png) |

## Download and install

1. Download the latest `.zip` from the **[Releases](../../releases)** page.
2. Right-click the zip → **Extract All**. (Don't run it from inside the zip.)
3. Double-click **`安装 Install.cmd`**. If Windows shows *"Windows protected your PC"*, click **More info → Run anyway**.
4. An **英语教练** icon appears on your desktop and the app opens.

No administrator rights are needed and no system settings are changed. To uninstall, double-click **`卸载 Uninstall.cmd`** (it asks before deleting your study records).

You can also clone this repository and run `Install.cmd`.

### Requirements

- Windows 10 or 11
- Microsoft Edge (built into Windows)
- Access to YouTube and Google

## How it works

For people who want to read or change the code:

- `app/launch.ps1` starts a small local web server on `127.0.0.1:47615` (PowerShell `HttpListener`) and opens the app in an Edge app window. The interface is plain HTML / CSS / JavaScript (`app/index.html`, `app/app.js`, `app/style.css`).
- Videos play through YouTube's embedded IFrame player.
- When you open a video, its transcript is read in a hidden Edge window through the DevTools protocol (`app/fetchtx.ps1`, `app/fetchtx.js`) and sent back to the local server. That window skips video, images and ads, so it loads quickly. (The small extension in `app/extension/` is only loaded in the app's own YouTube window.)
- Your YouTube home feed, categories and search are read in a hidden Edge window through the DevTools protocol (`app/homeread.ps1`, `app/homeread.js`). The first dozen videos show up right away and the rest are added as they load.
- Word lookups go through the local server to Youdao's web dictionary.
- Fonts (Inter, Manrope, Newsreader) load from Google Fonts.
- The BBC tab reads the public 6 Minute English episode list and finds the same episode on the BBC Learning English YouTube channel. It looks up one episode at a time, when you open it.
- The code also contains a "My videos" tab for video files on your own computer. It needs a separate set of speech and subtitle recognition tools that isn't included here, so the tab stays hidden.

## Privacy

Everything stays on your computer. Study records, saved items and your optional YouTube sign-in are kept in `%LOCALAPPDATA%\EnglishCoach`. The app has no server of its own and collects or uploads no personal data.

## Known limitations

- Version 1.2.0 is for Windows. The [Mac test version](../../releases/tag/v1.1.0) is still 1.1.0.
- While a video is paused, YouTube's own play button shows in the middle of the picture.
- Videos without English subtitles can't be practised sentence by sentence.
- YouTube, BBC or Youdao website changes can break transcripts, the home feed, the BBC list or word lookups.
- The **Picks** tab shows a fixed set of example videos; it does not update daily.

## Disclaimer

- This is an independent, non-commercial project for personal language learning. It is not affiliated with, endorsed by, or sponsored by YouTube, Google, the BBC, NetEase Youdao, or Anthropic. All trademarks belong to their respective owners.
- Videos are played through YouTube's embedded player. Video, caption and dictionary content belong to their respective owners. This project does not host, redistribute, or sell any of that content.
- The app reads publicly available web pages in a browser on your own computer. You are responsible for following YouTube's Terms of Service and the terms of any other service you use with it. Do not use this project for commercial purposes or to download or redistribute content.
- The software is provided "as is", without warranty of any kind. Features may stop working when third-party websites change. The authors are not liable for any damages, data loss, or account restrictions arising from its use.
- If you are a rights holder and have a concern, please open an issue and it will be addressed promptly.

## License

[MIT](LICENSE). Fonts are loaded from Google Fonts under the SIL Open Font License.

---

## 中文说明

**英语教练**是一个免费、开源的 Windows 桌面软件，用 YouTube 视频一句一句地练英语听力：每读完一句自动停下，字幕先藏起来，点单词就能看中文意思。

**项目主页：[yangshuo0930.github.io/english-coach](https://yangshuo0930.github.io/english-coach/)**，可以直接观看介绍视频（48 秒，AI 中文配音，由开源模型 [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) 生成）。也可以[下载 MP4](docs/demo.mp4?raw=true)（约 3.5 MB）。

### 主要功能

- **逐句精听**：一句读完自动停；↑ 再听一遍，↓ 显示 / 隐藏字幕，← → 上一句 / 下一句，可以放慢到 0.75× / 0.5×，也可以拖进度条跳到任意一句。
- **不用等**：点开视频就能先播放；字幕通常几秒内就到，自动从正在放的那一句接上。列表里最前面的视频会提前准备好字幕。
- **点词查中文**：音标、中文意思、朗读；用鼠标划选几个词可以查短语。
- **收藏表达**：连同出处一起收藏，包括哪个视频、第几秒、原句和上下文、英文解释和例句。也可以收藏视频。
- **背单词**：查过的词和收藏的表达自动加进来，按记忆曲线安排复习。
- **BBC 6 分钟英语**：浏览节目列表，点一期就能逐句精听。
- **我的 YouTube**：在软件里浏览自己的 YouTube 首页、分类和搜索结果（可选登录）。点频道名字可以看它的视频和合集，还能按发布时间筛选，看过的视频自动隐藏。
- **视频大小可调**：左右拖动中间的分隔线。
- **学习记录**：自动记录学习时间、每天练过的句子数，可以设 30 到 240 分钟的每日目标，有 7 天图表和 30 天日历；还有历史记录。
- **发给 Claude**：一键打开 Claude 对话，视频和文稿都已填好，可以接着用英语聊、练口语。
- **白天 / 夜间模式、中英文界面、可选字体。**

### 安装

1. 到 **[Releases](../../releases)** 页面下载最新的 zip。
2. 右键 zip →「全部解压缩」，不要在 zip 里面直接双击。
3. 双击「**安装 Install.cmd**」。如果弹出「Windows 已保护你的电脑」，点「更多信息」→「仍要运行」。
4. 桌面上会出现「英语教练」图标，软件会自动打开。

需要 Windows 10 / 11、Microsoft Edge（系统自带），并且能访问 YouTube 和 Google。卸载时双击「卸载 Uninstall.cmd」。

1.2.0 是 Windows 版，[Mac 测试版](../../releases/tag/v1.1.0)目前还是 1.1.0。

### 隐私

学习记录、收藏和 YouTube 登录状态都只保存在你自己的电脑上（`%LOCALAPPDATA%\EnglishCoach`）。软件没有自己的服务器，不收集、不上传任何个人数据。

### 免责声明

- 本项目是一个独立的、非商业的个人英语学习工具，与 YouTube、Google、BBC、网易有道、Anthropic 均无任何关联，也未获得它们的认可或赞助。文中提到的商标归各自所有者所有。
- 视频通过 YouTube 官方嵌入播放器播放。视频、字幕和词典内容的版权归各自所有者，本项目不托管、不转发、不出售这些内容。
- 软件只在你自己电脑上的浏览器里读取公开网页。使用者需要自行遵守 YouTube 服务条款以及所用其他服务的条款。请勿将本项目用于商业用途，或用来下载、传播他人内容。
- 本软件按「现状」提供，不附带任何形式的保证。第三方网站改版可能导致部分功能失效。因使用本软件造成的任何损失、数据丢失或账号限制，作者不承担责任。
- 如果你是版权方并对内容有疑问，请在 Issues 中联系，我们会尽快处理。

### 许可证

[MIT](LICENSE)。字体通过 Google Fonts 加载，使用 SIL Open Font License。
