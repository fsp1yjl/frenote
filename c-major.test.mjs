import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { runInNewContext } from "node:vm";

const container = { innerHTML: "" };
globalThis.document = { querySelector: () => container };
const { CHORDS, chordShape } = await import("./c-major.js");
const { OPEN_PCS, fingeringDiagram } = await import("./fingering.js");

test("C 大调各级三和弦的组成与按法一致", () => {
  const scale = [0, 2, 4, 5, 7, 9, 11];
  const notePcs = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  assert.equal(CHORDS.length, 7);
  for (const [index, chord] of CHORDS.entries()) {
    const expected = [scale[index], scale[(index + 2) % 7], scale[(index + 4) % 7]];
    assert.deepEqual(chord.pcs, expected, chord.name);
    assert.deepEqual(chord.notes.map((note) => notePcs[note]), expected, chord.name);
    assert.equal(chord.frets.length, 6);
    assert.equal(chord.fingers.length, 6);
    const played = chord.frets.flatMap((fret, string) => {
      if (fret === null) return [];
      if (fret > 0) assert.ok(chord.fingers[string] >= 1 && chord.fingers[string] <= 4, chord.name);
      return [(OPEN_PCS[string] + fret) % 12];
    });
    assert.deepEqual([...new Set(played)].sort((a, b) => a - b), [...expected].sort((a, b) => a - b), chord.name);
    assert.equal(played[0], expected[0], `${chord.name} 的最低音应为根音`);
    for (const barre of chord.barres || []) {
      for (let string = barre.from; string <= barre.to; string += 1) {
        assert.ok(chord.frets[string] >= barre.fret, chord.name);
      }
    }
  }
});

test("页面渲染七个可访问的指法图，包括横按和闷弦", () => {
  assert.equal((container.innerHTML.match(/<article /g) || []).length, 7);
  assert.equal((container.innerHTML.match(/<svg /g) || []).length, 7);
  const f = CHORDS.find((chord) => chord.name === "F");
  const svg = fingeringDiagram(chordShape(f), f.name, f.type, (pc) => ["root", "third", "fifth"][f.pcs.indexOf(pc)]);
  assert.match(svg, /class="fingering-barre"/);
  assert.match(svg, /6弦不弹/);
  assert.match(svg, /1弦1品，1指/);
});

test("离线应用外壳包含页面及其依赖", async () => {
  let install;
  let cached;
  const self = {
    addEventListener(type, handler) {
      if (type === "install") install = handler;
    },
    skipWaiting() {},
  };
  const caches = { open: async () => ({ addAll: async (urls) => { cached = urls; } }) };
  runInNewContext(readFileSync(new URL("./sw.js", import.meta.url), "utf8"), { self, caches });
  let pending;
  install({ waitUntil(promise) { pending = promise; } });
  await pending;
  for (const url of ["./c-major.html", "./c-major.js", "./fingering.js", "./styles.css?v=caged-2", "./app.js?v=caged-2"]) {
    assert.ok(cached.includes(url), url);
    assert.ok(existsSync(new URL(url.split("?")[0], import.meta.url)), url);
  }
});
