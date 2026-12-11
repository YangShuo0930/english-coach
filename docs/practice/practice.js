"use strict";

const lessons = globalThis.ListenLessons;
const { score } = globalThis.ListenScore;
const byId = id => document.getElementById(id);
const storageKey = "english-coach-dictation-v1";
const audio = byId("audio");
const translations = {
  zh: {
    title: "听一句，写一句",
    intro: "从面试和职场对话开始。先听，再写下你听到的英文。",
    speed: "播放速度", replay: "从头重听", answer: "写下你听到的英文",
    placeholder: "在这里输入……", check: "检查答案", reveal: "直接看原句",
    transcript: "原句", previous: "上一句", next: "下一句 →", finish: "查看小结 →",
    lessons: "选择练习", progress: "本课进度", summaryTitle: "本课小结",
    back: "返回练习", restart: "清空本课并重练",
    footnote: "练习采用原创句子和合成语音。答案和进度保存在当前浏览器。",
    diffKey: "评分忽略大小写和标点。拼错、多写或少写的词会分别标出来。",
    play: "播放", pause: "暂停", noEntry: "先输入你听到的内容，或点「直接看原句」。",
    audioError: "音频无法播放。请刷新后重试。", scoreError: "答案过长，请缩短后再试。",
    revealed: "已查看原句", untouched: "未检查",
    extra: "多写", missing: "少写", replaced: "应为",
    line: number => "第 " + number + " 句",
    step: (number, total) => "第 " + number + " / " + total + " 句",
    progressText: (checked, total) => "已检查 " + checked + " / " + total + " 句",
    result: result => "得分 " + result.percentage + "% · 听对 " + result.correct + " / " + result.total + " 词",
    summaryStats: (checked, total, mean) => "已检查 " + checked + " / " + total + " 句" +
      (mean === null ? "。选择一句开始练习。" : " · 平均得分 " + mean + "%")
  },
  en: {
    title: "Listen. Type. Check.",
    intro: "Practise interview and workplace English one sentence at a time.",
    speed: "Playback speed", replay: "Replay", answer: "Type the English you hear",
    placeholder: "Type here…", check: "Check answer", reveal: "Show transcript",
    transcript: "Transcript", previous: "Previous", next: "Next →", finish: "View summary →",
    lessons: "Choose a lesson", progress: "Lesson progress", summaryTitle: "Lesson summary",
    back: "Return to practice", restart: "Clear and restart this lesson",
    footnote: "Original scripts with synthetic audio. Answers and progress are stored in this browser.",
    diffKey: "Capitalisation and punctuation are ignored. Missing, extra and changed words are marked.",
    play: "Play", pause: "Pause", noEntry: "Type what you heard, or choose Show transcript.",
    audioError: "Audio could not play. Reload the page and try again.", scoreError: "This answer is too long. Shorten it and try again.",
    revealed: "Transcript opened", untouched: "Unchecked",
    extra: "extra", missing: "missing", replaced: "expected",
    line: number => "Sentence " + number,
    step: (number, total) => "Sentence " + number + " of " + total,
    progressText: (checked, total) => checked + " of " + total + " checked",
    result: result => result.percentage + "% score · " + result.correct + " of " + result.total + " words matched",
    summaryStats: (checked, total, mean) => checked + " of " + total + " checked" +
      (mean === null ? ". Choose a sentence to begin." : " · " + mean + "% average score")
  }
};

function readSession() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; }
  catch { return {}; }
}

const saved = readSession();
const languageOptions = Object.keys(translations);
let language = languageOptions.includes(saved.language) ? saved.language : navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";
const progress = new Map(lessons.map(lesson => {
  const entry = saved.lessons?.[lesson.id];
  const records = lesson.items.map((_item, index) => {
    const record = entry?.records?.[index];
    const answer = typeof record?.answer === "string" ? record.answer.slice(0, 1024) : "";
    return {
      answer,
      // Regrade restored answers so the result always matches the displayed text.
      mode: record?.mode === "revealed" || (record?.mode === "checked" && answer.trim())
        ? record.mode : null
    };
  });
  const position = Number.isInteger(entry?.position) ? Math.min(records.length - 1, Math.max(0, entry.position)) : 0;
  return [lesson.id, { records, position }];
}));
let active = lessons.find(lesson => lesson.id === saved.active) || lessons[0];
let summaryOpen = false;

const words = () => translations[language];
const state = () => progress.get(active.id);
const record = () => state().records[state().position];
const item = () => active.items[state().position];

function saveSession() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ language, active: active.id, lessons: Object.fromEntries(progress) }));
  } catch {
    // Practice remains available when browser storage is disabled.
  }
}

function gradeFor(lesson, position) {
  const record = progress.get(lesson.id).records[position];
  if (record.mode !== "checked") return null;
  try { return score(lesson.items[position].text, record.answer); }
  catch { return null; }
}

function playedTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const time = Math.floor(seconds);
  return Math.floor(time / 60) + ":" + String(time % 60).padStart(2, "0");
}

function updateAudioTime() {
  const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  byId("audio-progress").max = duration || 1;
  byId("audio-progress").value = audio.currentTime;
  byId("audio-time").textContent = playedTime(audio.currentTime) + (duration ? " / " + playedTime(duration) : "");
}

function updatePlayLabel() {
  const playing = !audio.paused && !audio.ended;
  byId("play-label").textContent = playing ? words().pause : words().play;
  byId("play").querySelector(".play-icon").textContent = playing ? "❚❚" : "▶";
}

function resetAudio() {
  audio.pause();
  audio.src = item().src;
  audio.load();
  audio.playbackRate = Number(byId("speed").value);
  byId("audio-status").textContent = "";
  updateAudioTime();
  updatePlayLabel();
}

async function play(restart = false) {
  byId("audio-status").textContent = "";
  if (restart || audio.ended) audio.currentTime = 0;
  try {
    audio.playbackRate = Number(byId("speed").value);
    await audio.play();
  } catch (error) {
    if (error.name !== "AbortError") byId("audio-status").textContent = words().audioError;
  }
}

function renderLocale() {
  document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  document.title = words().title + " · English Coach";
  const button = byId("language");
  button.textContent = language === "zh" ? "English" : "中文";
  button.setAttribute("aria-label", language === "zh" ? "Switch to English" : "切换到中文");
  document.querySelectorAll("[data-t]").forEach(node => { node.textContent = words()[node.dataset.t]; });
  byId("answer").placeholder = words().placeholder;
  updatePlayLabel();
}

function renderProgress() {
  const { records, position } = state();
  const checked = records.filter(entry => entry.mode === "checked").length;
  byId("progress-label").textContent = words().progressText(checked, records.length);
  const buttons = byId("steps");
  buttons.replaceChildren();
  for (const [index, entry] of records.entries()) {
    const button = document.createElement("button");
    const result = gradeFor(active, index);
    button.type = "button";
    button.className = "step";
    if (result) button.classList.add(result.percentage === 100 ? "correct" : "review");
    else if (entry.mode === "revealed") button.classList.add("review");
    if (!summaryOpen && index === position) button.setAttribute("aria-current", "step");
    button.textContent = index + 1;
    const detail = result ? result.percentage + "%" : entry.mode === "revealed" ? words().revealed : words().untouched;
    button.setAttribute("aria-label", words().line(index + 1) + " · " + detail);
    button.onclick = () => goTo(index);
    buttons.append(button);
  }
}

function renderLessons() {
  const list = byId("lessons");
  list.replaceChildren();
  for (const lesson of lessons) {
    const button = document.createElement("button");
    const title = document.createElement("strong");
    const description = document.createElement("span");
    button.type = "button";
    button.className = "lesson";
    button.setAttribute("aria-pressed", String(lesson === active));
    title.textContent = language === "zh" ? lesson.titleZh : lesson.title;
    description.textContent = language === "zh" ? lesson.descriptionZh : lesson.description;
    button.append(title, description);
    button.onclick = () => {
      active = lesson;
      goTo(state().position);
    };
    list.append(button);
  }
}

function renderFeedback() {
  const result = gradeFor(active, state().position);
  const opened = Boolean(result) || record().mode === "revealed";
  byId("feedback").hidden = !opened;
  if (!opened) return;
  byId("assessment").textContent = result ? words().result(result) : words().revealed;
  byId("transcript").textContent = item().text;
  byId("translation").textContent = item().translation;
  byId("translation").hidden = language !== "zh";
  const diff = byId("word-diff");
  diff.replaceChildren();
  byId("diff-key").hidden = !result;
  if (!result) return;
  for (const token of result.tokens) {
    const node = document.createElement("span");
    node.className = "word " + token.kind;
    node.lang = "en";
    node.textContent = token.actual ?? token.expected;
    if (token.kind !== "correct") {
      const mark = document.createElement("small");
      mark.lang = document.documentElement.lang;
      mark.textContent = token.kind === "replace" ? words().replaced + " " + token.expected : words()[token.kind];
      node.append(mark);
    }
    diff.append(node);
  }
}

function renderLine(withAudio) {
  const { position, records } = state();
  byId("exercise-title").textContent = language === "zh" ? active.titleZh : active.title;
  byId("line-count").textContent = words().step(position + 1, records.length);
  byId("answer").value = record().answer;
  byId("previous").disabled = position === 0;
  byId("next").textContent = position === records.length - 1 ? words().finish : words().next;
  byId("notice").textContent = "";
  renderFeedback();
  if (withAudio) resetAudio();
}

function goTo(position, focus = true) {
  state().position = position;
  summaryOpen = false;
  byId("summary").hidden = true;
  byId("exercise").hidden = false;
  renderLine(true);
  renderLessons();
  renderProgress();
  saveSession();
  if (focus) {
    const title = byId("exercise-title");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: "nearest" });
  }
}

function showSummary(focus = true) {
  audio.pause();
  summaryOpen = true;
  byId("exercise").hidden = true;
  byId("summary").hidden = false;
  const scores = [];
  const list = byId("summary-lines");
  list.replaceChildren();
  for (const [index, entry] of state().records.entries()) {
    const result = gradeFor(active, index);
    if (result) scores.push(result.percentage);
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.className = "summary-line";
    button.type = "button";
    button.textContent = words().line(index + 1) + " · " + (result
      ? result.percentage + "%" : entry.mode === "revealed" ? words().revealed : words().untouched);
    button.onclick = () => goTo(index);
    row.append(button);
    list.append(row);
  }
  const average = scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : null;
  byId("summary-stats").textContent = words().summaryStats(scores.length, state().records.length, average);
  renderProgress();
  if (focus) byId("summary-title").focus();
}

byId("language").onclick = () => {
  language = language === "zh" ? "en" : "zh";
  renderLocale();
  renderLessons();
  if (summaryOpen) showSummary(false);
  else { renderLine(false); renderProgress(); }
  saveSession();
};
byId("answer").oninput = event => {
  const entry = record();
  entry.answer = event.target.value;
  byId("notice").textContent = "";
  if (entry.mode === "checked") {
    entry.mode = null;
    renderFeedback();
    renderProgress();
  }
  saveSession();
};
byId("answer-form").onsubmit = event => {
  event.preventDefault();
  if (!record().answer.trim()) {
    byId("notice").textContent = words().noEntry;
    byId("answer").focus();
    return;
  }
  try {
    score(item().text, record().answer);
  } catch {
    byId("notice").textContent = words().scoreError;
    return;
  }
  record().mode = "checked";
  byId("notice").textContent = "";
  renderFeedback();
  renderProgress();
  saveSession();
};
byId("answer").onkeydown = event => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !event.isComposing) {
    event.preventDefault();
    byId("answer-form").requestSubmit();
  }
};
byId("reveal").onclick = () => {
  record().mode ??= "revealed";
  byId("notice").textContent = "";
  renderFeedback();
  renderProgress();
  saveSession();
};
byId("play").onclick = () => { if (audio.paused) play(); else audio.pause(); };
byId("replay").onclick = () => play(true);
byId("speed").onchange = event => { audio.playbackRate = Number(event.target.value); };
for (const event of ["play", "pause", "ended"]) audio.addEventListener(event, updatePlayLabel);
for (const event of ["loadedmetadata", "durationchange", "timeupdate"]) audio.addEventListener(event, updateAudioTime);
audio.onerror = () => { byId("audio-status").textContent = words().audioError; };
byId("previous").onclick = () => goTo(state().position - 1);
byId("next").onclick = () => {
  const { position, records } = state();
  if (position === records.length - 1) showSummary();
  else goTo(position + 1);
};
byId("back").onclick = () => goTo(state().position);
byId("restart").onclick = () => {
  state().records = active.items.map(() => ({ answer: "", mode: null }));
  goTo(0);
};
renderLocale();
goTo(state().position, false);
