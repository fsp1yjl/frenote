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
let lastTick = 0;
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
  const beat = Math.floor(position * lesson.bpm / 60) % 4;
  beats.forEach((node, i) => node.classList.toggle("on", i === beat));
}

function updateRate() {
  const rate = Number(el("rate").value);
  media.playbackRate = rate;
  el("tempo").textContent = Math.round(lesson.bpm * rate) + " BPM";
}

function moveTo(time) {
  position = Math.min(time, lesson.duration);
  if (ready) media.currentTime = position;
  lastTick = performance.now();
  paint();
}

function stop() {
  playing = false;
  media.pause();
  cancelAnimationFrame(frame);
  el("play").textContent = "▶ 跟练";
}

function tick() {
  if (!playing) return;
  const now = performance.now();
  const next = ready ? media.currentTime : position + (now - lastTick) * media.playbackRate / 1000;
  lastTick = now;
  const [start, end] = sectionBounds(lesson, selected);
  if (loop && (next >= end || media.ended)) {
    moveTo(start);
    if (media.ended || (ready && media.paused)) playMedia();
  } else if (next >= lesson.duration || media.ended) {
    stop();
    moveTo(lesson.duration);
    return;
  } else {
    position = next;
    paint();
  }
  frame = requestAnimationFrame(tick);
}

async function playMedia() {
  try {
    await media.play();
  } catch (error) {
    if (error.name === "AbortError") return;
    stop();
    el("status").textContent = "播放失败，请选择浏览器支持的音视频文件。";
  }
}

el("play").onclick = () => {
  if (playing) return stop();
  if (position >= lesson.duration) moveTo(loop ? lesson.sections[selected].start : 0);
  playing = true;
  lastTick = performance.now();
  if (ready) playMedia();
  el("play").textContent = "Ⅱ 暂停";
  frame = requestAnimationFrame(tick);
};
el("loop").onclick = () => {
  loop = !loop;
  el("loop").setAttribute("aria-pressed", String(loop));
};
el("rate").onchange = updateRate;
seek.oninput = () => moveTo(Number(seek.value));

function removeFile(message) {
  stop();
  ready = false;
  media.hidden = true;
  media.removeAttribute("src");
  media.load();
  if (localUrl) URL.revokeObjectURL(localUrl);
  localUrl = null;
  el("file").value = "";
  el("clear").hidden = true;
  el("play").disabled = false;
  el("status").textContent = message;
  lesson = song;
  renderGuide();
}

const initialStatus = el("status").textContent;
el("pick").onclick = () => el("file").click();
el("clear").onclick = () => removeFile(initialStatus);
el("file").onchange = () => {
  const file = el("file").files[0];
  if (!file) return;
  removeFile("正在读取本地文件…");
  localUrl = URL.createObjectURL(file);
  el("clear").hidden = false;
  el("play").disabled = true;
  media.onloadedmetadata = () => {
    if (media.currentSrc !== localUrl) return;
    const mode = clipMode(media.duration);
    const guide = practiceLesson(song, mode);
    if (!Number.isFinite(media.duration) || Math.abs(guide.duration - media.duration) > 2) {
      removeFile("时长不匹配。请选择约 5:28 的专辑版、六段人声或尾段分练视频。");
      return;
    }
    ready = true;
    lesson = { ...guide, duration: media.duration };
    media.hidden = !media.videoWidth;
    el("play").disabled = false;
    el("status").textContent = file.name + " · " + (mode === "album" ? "全曲" : "分练") + " · 仅本机播放";
    renderGuide();
  };
  media.onerror = () => {
    if (localUrl && media.error) removeFile("文件无法解码，请换用 MP3 或 MP4。");
  };
  media.src = localUrl;
};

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
  button.onclick = () => showChord(index);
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
