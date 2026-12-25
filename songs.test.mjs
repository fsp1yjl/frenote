import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OPEN_PCS } from "./fingering.js";
import { jingzhong as song, sectionIndex, sectionBounds, practiceLesson, clipMode, clock } from "./lessons.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("专辑时间轴覆盖到淡出，段落交界按下一段处理", () => {
  const { sections } = song;
  assert.equal(clock(song.duration), "5:28");
  assert.equal(sections.filter(({ name }) => name.startsWith("间奏")).length, 6);
  assert.equal(sections.filter(({ name }) => name.startsWith("末段变唱")).length, 5);
  for (const [index, part] of sections.entries()) {
    const [start, end] = sectionBounds(song, index);
    assert.equal(start, part.start);
    assert.ok(end > start);
    assert.equal(sectionIndex(sections, start), index);
    assert.equal(sectionIndex(sections, end - 0.01), index);
  }
  for (const [time, name] of [[156, "唱段 6"], [183, "留白"], [208, "弦乐式长音 · 1"], [256, "末段变唱 A · 1"], [303, "末段变唱 A · 5"]]) {
    assert.equal(sections[sectionIndex(sections, time)].name, name);
  }
});

test("分练视频使用独立预备拍、速度和段落，专辑时间不变", () => {
  for (const [mode, duration, count] of [["verses-80", 75, 6], ["verses-60", 100, 6], ["ending-80", 111, 9], ["ending-60", 148, 9]]) {
    assert.equal(clipMode(duration + 0.08), mode);
    const lesson = practiceLesson(song, mode);
    assert.equal(lesson.duration, duration);
    assert.equal(lesson.sections.length, count + 1);
    assert.equal(lesson.sections[1].start, 240 / lesson.bpm);
    assert.equal(sectionBounds(lesson, count)[1], duration);
  }
  assert.equal(practiceLesson(song, "ending-60").sections[5].start, 68);
  assert.equal(clipMode(328.2), "album");
  assert.equal(song.sections[1].start, 3);
});

test("和弦图的组成音、手指编号、横按与斜线低音一致", () => {
  const bassNotes = { "F♯": 6, "C♯": 1, D: 2, A: 9 };
  for (const [name, code, fingers, pcs, , barre] of song.chords) {
    assert.equal(code.length, 6);
    assert.equal(fingers.length, 6);
    const played = [];
    [...code].forEach((fret, i) => {
      if (fret !== "x") played.push((Number(fret) + OPEN_PCS[i]) % 12);
      if (Number(fret) > 0) assert.match(fingers[i], /[1-4]/, name);
      else assert.equal(fingers[i], "-", name);
      if (barre && i >= barre[1] && i <= barre[2]) assert.ok(Number(fret) >= barre[0]);
    });
    assert.deepEqual(new Set(played), new Set(pcs), name);
    assert.equal(played[0], name.includes("/") ? bassNotes[name.split("/")[1]] : pcs[0], name);
  }
});

test("三个页面互相连通，离线缓存包含全部课程依赖", () => {
  for (const path of ["index.html", "songs.html", "c-major.html"]) {
    const page = read(path);
    for (const url of ["index.html", "songs.html", "c-major.html"]) assert.ok(page.includes(`href="./${url}"`));
    assert.equal(page.match(/aria-current="page"/g).length, 1);
  }
  for (const path of ["songs.html", "songs.js", "songs.css", "guitar.js", "lessons.js", "fingering.js"]) {
    assert.ok(read("sw.js").includes(`"./${path}"`));
    assert.ok(read(path));
  }
});

test("播放器切换文件、对比定位、循环、变速和错误恢复", async () => {
  class Element {
    children = [];
    value = "1";
    classList = { toggle() {} };
    append(child) { this.children.push(child); }
    replaceChildren() { this.children = []; }
    setAttribute(name, value) { this[name] = value; }
    removeAttribute(name) { delete this[name]; }
    getBoundingClientRect() { return { top: 0, bottom: 0 }; }
    pause() { this.paused = true; }
    play() { this.paused = false; }
    load() {}
  }
  const nodes = Object.fromEntries([...read("songs.html").matchAll(/id="([^"]+)"/g)].map(([, id]) => [id, new Element()]));
  let tick;
  globalThis.requestAnimationFrame = (fn) => { tick = fn; };
  globalThis.cancelAnimationFrame = () => { tick = null; };
  globalThis.document = {
    getElementById: (id) => nodes[id],
    createElement: () => new Element(),
    querySelectorAll: () => [],
  };
  await import("./songs.js");
  assert.equal(nodes.chapters.children.length, song.sections.length);
  nodes.contrast.children[1].onclick();
  assert.equal(nodes.elapsed.textContent, "4:15");
  nodes.chords.children[2].onclick();
  assert.match(nodes.diagram.innerHTML, /Dadd9/);
  assert.doesNotMatch(nodes.diagram.innerHTML, /undefined/);
  nodes.play.onclick();
  Object.assign(nodes.media, { currentSrc: nodes.media.src, duration: song.duration, videoWidth: 0 });
  nodes.media.onloadedmetadata();
  assert.equal(nodes.media.paused, false);
  assert.equal(nodes.media.currentTime, 255);
  const previousNeck = nodes.strings.innerHTML;
  nodes.media.currentTime += 0.4;
  tick();
  assert.notEqual(nodes.strings.innerHTML, previousNeck);
  nodes.play.onclick();
  assert.equal(tick, null);
  nodes.columns.children[3].onclick();
  assert.equal(nodes.media.currentTime, 256.125);
  const mockBars = Array.from({length: 109}, () => ["", Array.from({length: 8}, () => [])]);
  mockBars[1][0] = "Demo";
  mockBars[1][1][0] = [[1, 0]];
  const html = '<audio src="data:audio/mpeg;base64,AAE=">const bars=' + JSON.stringify(mockBars) + ',notes=bars.flatMap';
  nodes.file.files = [new File([html], "test.html")];
  await nodes.file.onchange();
  nodes.media.currentSrc = nodes.media.src;
  nodes.media.onloadedmetadata();
  assert.equal(nodes["live-chord"].textContent, "预备");
  nodes.columns.children[0].onclick();
  assert.equal(nodes.media.currentTime, 3);
  assert.equal(nodes["live-chord"].textContent, "Demo");
  assert.equal(nodes.plucking.textContent, "1 弦空弦");
  nodes.chords.children[0].onclick();
  assert.equal(nodes["live-chord"].textContent, "Demo");
  function load(seconds) {
    nodes.file.files = [new File([], "demo.mp4")];
    nodes.file.onchange();
    Object.assign(nodes.media, { duration: seconds, currentSrc: nodes.media.src, videoWidth: 1280 });
    nodes.media.onloadedmetadata();
  }
  load(111);
  assert.ok(nodes.stage.hidden);
  assert.equal(nodes.media.hidden, false);
  assert.equal(nodes.contrast.children[0].disabled, true);
  nodes.contrast.children[1].onclick();
  assert.equal(nodes.media.currentTime, 51);
  nodes.rate.value = "0.75";
  nodes.rate.onchange();
  assert.equal(nodes.tempo.textContent, "60 BPM");
  nodes.loop.onclick();
  nodes.play.onclick();
  nodes.media.currentTime = 63.01;
  tick();
  assert.equal(nodes.media.currentTime, 51);
  nodes.loop.onclick();
  nodes.media.currentTime = 63.01;
  tick();
  assert.equal(nodes.part.textContent, "末段变唱 B · 2");
  nodes.clear.onclick();
  assert.equal(tick, null);
  assert.equal(nodes.total.textContent, "5:28");
  load(14);
  assert.match(nodes.status.textContent, /不匹配/);
  assert.equal(nodes.media.src, undefined);
});
