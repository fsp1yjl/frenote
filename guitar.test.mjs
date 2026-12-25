import test from "node:test";
import assert from "node:assert/strict";
import { drill, drillAudio, parseDemo, scoreAt, neckMarkup, tabMarkup } from "./guitar.js";
import { jingzhong } from "./lessons.js";

const empty = () => Array.from({ length: 8 }, () => []);
const fixture = (bars) => '<audio src="data:audio/mpeg;base64,AAE="></audio>' +
  '<script>throw Error("never run");const bars=' + JSON.stringify(bars) + ',notes=bars.flatMap(b=>b[1])</script>';

test("本地 HTML 仅解析数据，拒绝非法弦号、品位、重弦和非 JSON 内容", async () => {
  const bars = Array.from({ length: 109 }, () => ["", empty()]);
  bars[1][0] = "<img onerror=alert(1)>";
  const demo = parseDemo(fixture(bars));
  assert.equal(demo.track.type, "audio/mpeg");
  assert.deepEqual([...new Uint8Array(await demo.track.arrayBuffer())], [0, 1]);
  assert.doesNotMatch(tabMarkup(demo.bars[1], 0), /img/);
  assert.throws(() => parseDemo(fixture(bars.slice(1))));
  assert.throws(() => parseDemo(fixture(bars).replace("const bars=", "const bars=alert(1),")));
  for (const slot of [[[0, 0]], [[7, 0]], [[1, 25]], [[2, -1]], [[1, "3"]], [[2, 3], [2, 5]]]) {
    bars[1][1][1] = slot;
    assert.throws(() => parseDemo(fixture(bars)));
  }
});

test("半拍边界、和弦切换、跨小节预告和末尾留白", () => {
  const bars = [["A|B  C", empty()], ["D", empty()]];
  bars[1][1][0] = [[3, 12], [1, 0]];
  assert.equal(scoreAt(bars, 1.499, 80).chord, "A");
  assert.equal(scoreAt(bars, 1.5, 80).chord, "B");
  assert.equal(scoreAt(bars, 2.25, 80).chord, "C");
  assert.deepEqual(scoreAt(bars, 2.999, 80).upcoming, scoreAt(bars, 3, 80).notes);
  assert.match(neckMarkup(scoreAt(bars, 3, 80)), />12<\/text>/);
  assert.equal(scoreAt(bars, 6, 80).current, undefined);
  assert.equal(scoreAt(bars, 6, 80, true).current, bars[0]);
});

test("内置练习拨弦符合指型，WAV 有声且按两小节重复", async () => {
  for (const chord of jingzhong.chords) {
    for (const [, slots] of drill(chord)) {
      for (const [[s, f]] of slots) assert.equal(String(f), chord[1][6 - s]);
    }
  }
  const track = drillAudio(drill(jingzhong.chords[0]), 80, 7);
  const buffer = await track.arrayBuffer();
  assert.equal(new DataView(buffer).getUint32(40, true), 7 * 16000 * 2);
  const samples = new Int16Array(buffer, 44);
  assert.ok(samples.slice(0, 1600).some(s => Math.abs(s) > 2000));
  assert.deepEqual(samples.slice(0, 1600), samples.slice(96000, 97600));
});
