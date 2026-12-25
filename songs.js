import { drill, drillAudio, parseDemo, scoreAt, neckMarkup, tabMarkup } from "./guitar.js";
import { chordShape, fingeringDiagram } from "./fingering.js";
import { jingzhong as song, sectionIndex, sectionBounds, clock, practiceLesson, clipMode } from "./lessons.js";

const el = (id) => document.getElementById(id);
const media = el("media");
const seek = el("seek");
const chapters = el("chapters");
const beats = document.querySelectorAll(".beats span");
let lesson = song;
let selected = -1;
let loop = false;
let playing = false;
let position = 0;
let chordIndex = 0;
let bars = drill(song.chords[chordIndex]);
let drawnStep = -1;
let displayedBar = 0;
let loadId = 0;
let drillUrl;
let frame;
let localUrl;
let ready = false;

el("title").textContent = song.title;
const byline = document.createElement("small");
byline.textContent = song.artist + " · " + song.album;
el("title").append(byline);
el("setup").textContent = song.key + "  /  4 拍  /  标准调弦  /  不夹变调夹";
el("source").href = song.source;

function renderGuide() {
  chapters.replaceChildren();
  lesson.sections.forEach(({ start, name }, index) => {
    const button = document.createElement("button");
    button.innerHTML = `<span>${clock(start)}</span>${name}`;
    button.onclick = () => moveTo(start);
    chapters.append(button);
  });
  el("total").textContent = clock(lesson.duration);
  for (const [i, button] of Array.from(el("contrast").children).entries()) {
    const target = song.compare[i][0];
    const match = lesson.sections.find((part) => part.name === song.sections[sectionIndex(song.sections, target)].name);
    button.disabled = !match;
    button.onclick = match ? () => moveTo(match.start) : null;
  }
  seek.max = lesson.duration;
  updateRate();
  selected = -1;
  moveTo(0);
}

function paint() {
  const index = sectionIndex(lesson.sections, position);
  if (index !== selected) {
    chapters.children[selected]?.removeAttribute("aria-current");
    selected = index;
    const button = chapters.children[index];
    button.setAttribute("aria-current", "true");
    const [start, end] = sectionBounds(lesson, index);
    el("part").textContent = lesson.sections[index].name;
    el("tip").textContent = lesson.sections[index].tip;
    el("range").textContent = `${clock(start)} — ${clock(end)}`;
    const bounds = chapters.getBoundingClientRect();
    const rect = button.getBoundingClientRect();
    if (rect.top < bounds.top || rect.bottom > bounds.bottom) {
      chapters.scrollTop += rect.top - bounds.top - bounds.height / 3;
    }
  }
  el("elapsed").textContent = clock(position);
  seek.value = position;
  drawScore();
  const beat = Math.floor(position * lesson.bpm / 60) % 4;
  beats.forEach((node, i) => node.classList.toggle("on", i === beat));
}

function drawScore() {
  if (el("stage").hidden) return;
  const step = Math.floor(position * lesson.bpm / 30);
  if (step === drawnStep) return;
  drawnStep = step;
  const { bar, slot, current, notes, chord, upcoming, next } = scoreAt(bars, position, lesson.bpm, !localUrl);
  const preview = localUrl && bar === 0 && !current[1].some(group => group.length);
  displayedBar = preview ? 1 : bar;
  el("strings").innerHTML = neckMarkup({ notes, upcoming: preview ? next[1][0] : upcoming });
  el("staff").innerHTML = tabMarkup(preview ? next : current, preview ? 0 : slot);
  el("live-chord").textContent = preview ? "预备" : current ? chord || "休止" : "结束";
  el("measure").textContent = preview ? "前奏预览" : current ? `第 ${bar + 1} 小节 · ${Math.floor(slot / 2) + 1} 拍` : "";
  el("plucking").textContent = preview ? `还有 ${4 - Math.floor(slot / 2)} 拍` :
    notes.map(([s, f]) => `${s} 弦${f ? f + " 品" : "空弦"}`).join(" + ") ||
    (current ? chord ? "延音" : "留白" : "");
  for (const [i, button] of Array.from(el("columns").children).entries()) {
    button.disabled = !current || (displayedBar * 8 + i) * 30 / lesson.bpm >= lesson.duration;
  }
}

for (let i = 0; i < 8; i++) {
  const button = document.createElement("button");
  button.setAttribute("aria-label", `第 ${Math.floor(i / 2) + 1} 拍${i % 2 ? "后半拍" : ""}`);
  button.onclick = () => moveTo((displayedBar * 8 + i) * 30 / lesson.bpm);
  el("columns").append(button);
}

function updateRate() {
  const rate = Number(el("rate").value);
  media.playbackRate = rate;
  el("tempo").textContent = Math.round(lesson.bpm * rate) + " BPM";
}

function moveTo(time) {
  position = Math.min(time, lesson.duration);
  if (ready) media.currentTime = position;
  paint();
}

function stop() {
  playing = false;
  media.pause();
  cancelAnimationFrame(frame);
  el("stage").classList.toggle("running", false);
  el("play").textContent = "▶ 跟练";
}

function tick() {
  if (!playing || !ready) return;
  if (media.seeking) {
    frame = requestAnimationFrame(tick);
    return;
  }
  const [start, end] = sectionBounds(lesson, selected);
  if (loop && (media.currentTime >= end || media.ended)) {
    moveTo(start);
    if (media.paused) playMedia();
  } else if (media.currentTime >= lesson.duration || media.ended) {
    stop();
    moveTo(lesson.duration);
    return;
  } else {
    position = media.currentTime;
    paint();
  }
  frame = requestAnimationFrame(tick);
}

async function playMedia() {
  const src = media.src;
  try {
    await media.play();
  } catch (error) {
    if (src !== media.src || !playing) return;
    stop();
    el("status").textContent = "播放失败，请检查浏览器的媒体播放权限或换一个文件。";
  }
}

function start() {
  if (position >= lesson.duration) moveTo(loop ? lesson.sections[selected].start : 0);
  if (!localUrl && !drillUrl) {
    drillUrl = URL.createObjectURL(drillAudio(bars, song.bpm, song.duration));
    media.onloadedmetadata = () => {
      if (media.currentSrc !== drillUrl) return;
      ready = true;
      moveTo(position);
      updateRate();
      if (playing) tick();
    };
    media.onerror = () => {
      if (drillUrl && media.error) removeFile("练习音频未能加载，请重试。");
    };
    media.src = drillUrl;
  }
  playing = true;
  el("play").textContent = "Ⅱ 暂停";
  el("stage").classList.toggle("running", true);
  playMedia();
  if (ready) frame = requestAnimationFrame(tick);
}

el("play").onclick = () => playing ? stop() : start();
el("loop").onclick = () => {
  loop = !loop;
  el("loop").setAttribute("aria-pressed", String(loop));
};
el("rate").onchange = updateRate;
seek.oninput = () => moveTo(Number(seek.value));

function releaseTrack() {
  stop();
  ready = false;
  media.onloadedmetadata = null;
  media.onerror = null;
  media.hidden = true;
  media.removeAttribute("src");
  media.load();
  if (localUrl) URL.revokeObjectURL(localUrl);
  if (drillUrl) URL.revokeObjectURL(drillUrl);
  localUrl = null;
  drillUrl = null;
  drawnStep = -1;
}

function removeFile(message) {
  loadId++;
  releaseTrack();
  el("file").value = "";
  el("clear").hidden = true;
  el("play").disabled = false;
  el("stage").hidden = false;
  el("status").textContent = message;
  lesson = song;
  bars = drill(song.chords[chordIndex]);
  renderGuide();
}

const initialStatus = el("status").textContent;
el("pick").onclick = () => el("file").click();
el("clear").onclick = () => removeFile(initialStatus);
el("file").onchange = () => openFile(el("file").files[0]);
el("player").ondragover = (event) => event.preventDefault();
el("player").ondrop = (event) => {
  event.preventDefault();
  openFile(event.dataTransfer.files[0]);
};

async function openFile(file) {
  if (!file) return;
  removeFile("正在读取本地文件…");
  const id = loadId;
  el("clear").hidden = false;
  el("play").disabled = true;
  let demo;
  if (/\.html?$/i.test(file.name) || file.type === "text/html") {
    try {
      if (file.size > 32 * 1024 * 1024) throw new Error("File too large");
      const text = await file.text();
      if (id !== loadId) return;
      demo = parseDemo(text);
    } catch {
      if (id === loadId) removeFile("演示文件格式不匹配，请选择原始 Jingzhong.html。");
      return;
    }
  }
  localUrl = URL.createObjectURL(demo?.track ?? file);
  media.onloadedmetadata = () => {
    if (id !== loadId || media.currentSrc !== localUrl) return;
    const mode = demo ? "album" : clipMode(media.duration);
    const guide = practiceLesson(song, mode);
    if (!Number.isFinite(media.duration) || Math.abs(guide.duration - media.duration) > 2) {
      removeFile("时长不匹配。请选择约 5:28 的专辑版、六段人声或尾段分练视频。");
      return;
    }
    ready = true;
    lesson = { ...guide, duration: media.duration };
    media.hidden = !media.videoWidth;
    el("stage").hidden = !demo;
    if (demo) bars = demo.bars;
    drawnStep = -1;
    el("play").disabled = false;
    const modeName = demo ? "逐音同步" : media.videoWidth ? "视频跟练" : "音频与节拍 · 无指法数据";
    el("status").textContent = file.name + " · " + modeName + " · 仅本机播放";
    renderGuide();
  };
  media.onerror = () => {
    if (id === loadId && media.error) removeFile("文件无法解码，请换用 MP3 或 MP4。");
  };
  media.src = localUrl;
}

for (const [start, description] of song.compare) {
  const button = document.createElement("button");
  button.innerHTML = `<strong>${clock(start)} ↗</strong><span>${description}</span>`;
  el("contrast").append(button);
}

function showChord(index) {
  const [name, code, fingers, pcs, tip, barre] = song.chords[index];
  const decode = (text) => [...text].map((char) => /\d/.test(char) ? Number(char) : null);
  const shape = chordShape({
    frets: decode(code), fingers: decode(fingers),
    barres: barre ? [{ fret: barre[0], from: barre[1], to: barre[2] }] : [],
  });
  const tone = (pc) => ["root", "third", "fifth", "seventh"][pcs.indexOf(pc)];
  el("diagram").innerHTML = fingeringDiagram(shape, name, "练习", tone);
  el("notes").innerHTML = `<strong>${name}</strong><code>${code}</code><p>${tip}</p>`;
  Array.from(el("chords").children).forEach((button, i) => button.setAttribute("aria-pressed", String(index === i)));
}

song.chords.forEach(([name], index) => {
  const button = document.createElement("button");
  button.textContent = name;
  button.onclick = () => {
    showChord(index);
    chordIndex = index;
    if (localUrl || el("play").disabled) return;
    const resume = playing;
    releaseTrack();
    bars = drill(song.chords[index]);
    paint();
    if (resume) start();
  };
  el("chords").append(button);
});
el("techniques").innerHTML = song.techniques.map(([title, text]) =>
  `<details><summary>${title}</summary><p>${text}</p></details>`).join("");
let scoreUrl;
el("score").onchange = () => {
  const file = el("score").files[0];
  if (scoreUrl) URL.revokeObjectURL(scoreUrl);
  const valid = file?.type === "application/pdf";
  el("open-score").hidden = !valid;
  el("score-error").textContent = file && !valid ? "请选择 PDF 文件。" : "";
  if (valid) {
    scoreUrl = URL.createObjectURL(file);
    el("open-score").href = scoreUrl;
  }
};

el("slide").onclick = () => {
  const high = document.querySelector(".rail").classList.toggle("high");
  el("landing").textContent = high ? "3 弦 4 品 · B3 · 简谱 6" : "3 弦 2 品 · A3 · 简谱 5";
  el("slide").textContent = high ? "从 4 品滑回 2 品" : "从 2 品滑到 4 品";
};

showChord(0);
renderGuide();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js").catch(console.warn);
}
