// One bar has eight slots. Each slot holds zero or more [string, fret] pairs.
const fingers = ["", "a", "m", "i", "P", "P", "P"];
const tuning = [0, 64, 59, 55, 50, 45, 40];

export function parseDemo(text) {
  // Treat HTML as inert text. Do not mount its DOM or execute any JavaScript.
  const audio = text.match(/src="data:audio\/mpeg;base64,([A-Za-z0-9+/]+=*)"/);
  const start = text.indexOf("const bars=");
  const end = text.indexOf(",notes=bars.flatMap", start);
  if (!audio || start < 0 || end < 0 || end - start > 200000) throw new Error("Invalid demo");
  const bars = JSON.parse(text.slice(start + "const bars=".length, end));
  const noteOK = (pair) => Array.isArray(pair) && pair.length === 2 &&
    pair.every(Number.isInteger) && pair[0] >= 1 && pair[0] <= 6 && pair[1] >= 0 && pair[1] <= 24;
  const slotOK = (slot) => Array.isArray(slot) && slot.length <= 6 && slot.every(noteOK) &&
    new Set(slot.map(([s]) => s)).size === slot.length;
  const barOK = (bar) => Array.isArray(bar) && bar.length === 2 &&
    typeof bar[0] === "string" && bar[0].length <= 64 &&
    Array.isArray(bar[1]) && bar[1].length === 8 && bar[1].every(slotOK);
  if (!Array.isArray(bars) || bars.length !== 109 || !bars.every(barOK)) throw new Error("Invalid score");
  const bytes = Uint8Array.from(atob(audio[1]), (c) => c.charCodeAt(0));
  return { bars, track: new Blob([bytes], { type: "audio/mpeg" }) };
}

// A basic picking drill on one chosen chord. Independent of the song arrangement.
export function drill([name, shape]) {
  const bass = 6 - shape.search(/\d/);
  const patterns = [[bass, 3, 2, 1, 2, 3, 2, 3], [bass, 2, 3, 1, bass, 3, 2, 1]];
  return patterns.map((pattern) => [name, pattern.map((s) => [[s, Number(shape[6 - s])]])]);
}

export function scoreAt(bars, seconds, bpm, repeat = false) {
  const exact = seconds * bpm / 30;
  const step = Math.floor(exact);
  const bar = Math.floor(step / 8);
  const slot = step % 8;
  const getBar = (i) => bars[repeat ? i % bars.length : i];
  const current = getBar(bar);
  const next = getBar(bar + 1);
  const [first, second] = (current?.[0] || "").split("|");
  const changes = second?.split(/\s{2,}/);
  const chord = slot < 4 || !changes ? first : changes[slot >= 6 && changes.length > 1 ? 1 : 0];
  return {
    bar, slot, chord, phase: exact - step, current, next,
    notes: current?.[1][slot] || [],
    upcoming: slot < 7 ? current?.[1][slot + 1] || [] : next?.[1][0] || [],
  };
}

// Only the short drill is synthesized. The demo uses its own embedded recording.
export function drillAudio(pattern, bpm, duration) {
  const rate = 16000;
  const samples = Math.round(rate * 30 / bpm);
  const cycle = new Float32Array(pattern.length * 8 * samples);
  pattern.forEach(([, slots], bar) => slots.forEach((notes, i) => {
    for (const [string, fret] of notes) {
      const frequency = 440 * 2 ** ((tuning[string] + fret - 69) / 12);
      for (let j = 0; j < rate * 1.5; j++) {
        const t = j / rate;
        const phase = 2 * Math.PI * frequency * t;
        const body = Math.sin(phase) + 0.43 * Math.sin(phase * 2.001) +
          Math.exp(-7 * t) * (0.31 * Math.sin(phase * 3.004) + 0.2 * Math.sin(phase * 5.01));
        const envelope = Math.min(1, t * 400) * Math.exp(-4.5 * t);
        cycle[((bar * 8 + i) * samples + j) % cycle.length] += body * envelope;
      }
    }
  }));
  // Render a seekable mono PCM track so playback, looping and pitch-preserving
  // speed changes use the very same media clock as an imported demo.
  const size = Math.round(rate * duration) * 2;
  const buffer = new ArrayBuffer(44 + size);
  const header = new DataView(buffer);
  const ascii = (offset, value) => [...value].forEach((ch, i) => header.setUint8(offset + i, ch.charCodeAt(0)));
  ascii(0, "RIFF");
  ascii(8, "WAVEfmt ");
  ascii(36, "data");
  for (const [offset, value] of [[4, size + 36], [16, 16], [24, rate], [28, rate * 2], [40, size]]) {
    header.setUint32(offset, value, true);
  }
  for (const [offset, value] of [[20, 1], [22, 1], [32, 2], [34, 16]]) header.setUint16(offset, value, true);
  const pcm = new Int16Array(buffer, 44);
  const loop = Int16Array.from(cycle, (value) => Math.round(value * 14000));
  for (let j = 0; j < pcm.length; j += loop.length) pcm.set(loop.subarray(0, pcm.length - j), j);
  for (let j = 0; j < 800; j++) pcm[pcm.length - 1 - j] *= j / 800;
  return new Blob([buffer], { type: "audio/wav" });
}

const label = (x, y, value, cls = "") =>
  `<text x="${x}" y="${y}" class="${cls}" text-anchor="middle" dominant-baseline="central">${value}</text>`;

export function neckMarkup({ notes, upcoming }) {
  const all = notes.concat(upcoming);
  const frets = all.map(([, f]) => f).filter(Boolean);
  const high = Math.max(5, ...frets);
  const low = Math.min(high - 4, ...frets);
  const gap = 520 / (high - low + 1);
  const x = (f) => f ? 76 + (f - low + 0.64) * gap : 48;
  const y = (s) => 24 + (s - 1) * 35;
  const dot = ([s, f], cls) => `<g class="${cls}"><circle cx="${x(f)}" cy="${y(s)}" r="14"/>${label(x(f), y(s), f)}</g>`;
  let svg = '<rect width="760" height="240" fill="url(#spruce)"/><circle cx="696" cy="111" r="116" fill="#2a1c16" stroke="#735034" stroke-width="11"/><circle cx="696" cy="111" r="109" fill="#161211" stroke="#ebc995" stroke-width="3"/><rect width="598" height="240" fill="url(#ebony)"/><rect width="76" height="240" fill="#1d2522"/><rect x="72" width="5" height="240" fill="#ece2c9"/>';
  for (let f = low; f <= high; f++) {
    const right = 76 + (f - low + 1) * gap;
    svg += `<path d="M${right} 0v240" stroke="#c5b6a3" stroke-width="3"/>${label(right - gap / 2, 224, f, "fret")}`;
    if ([3, 5, 7, 9, 12, 15, 17, 19, 21].includes(f)) svg += `<circle cx="${right - gap / 2}" cy="111" r="5" fill="#cab79d"/>`;
  }
  for (let s = 1; s <= 6; s++) {
    const active = notes.some(([string]) => string === s);
    const color = active ? "#ffc266" : s <= 3 ? "#d8d7d3" : "#d4af80";
    svg += label(14, y(s), s, "fret") +
      `<path d="M30 ${y(s)}H760" class="${active ? "pluck" : ""}" stroke="${color}" stroke-width="${1 + s * 0.42}"/>`;
    if (active) svg += `<g class="hit"><circle cx="696" cy="${y(s)}" r="14"/>${label(696, y(s), fingers[s])}</g>`;
  }
  for (const pair of upcoming) {
    if (!notes.some(([s, f]) => s === pair[0] && f === pair[1])) svg += dot(pair, "ghost");
  }
  return svg + notes.map((pair) => dot(pair, "hit")).join("");
}

export function tabMarkup(bar, slot) {
  let svg = `<rect x="${40 + slot * 70}" y="3" width="70" height="155" rx="8" fill="#ffe0af"/>`;
  for (let s = 1; s <= 6; s++) {
    const y = 16 + (s - 1) * 23;
    svg += label(18, y, "eBGDAE"[s - 1]) + `<path d="M40 ${y}H600" stroke="#a5b2ac"/>`;
  }
  for (let i = 0; i < 8; i++) {
    const x = 75 + i * 70;
    svg += label(x, 148, i % 2 === 0 ? i / 2 + 1 : "&amp;", "count");
    for (const [s, f] of bar?.[1][i] || []) {
      const y = 16 + (s - 1) * 23;
      svg += `<rect x="${x - 13}" y="${y - 10}" width="26" height="20" rx="4" fill="${i === slot ? "#ffbf66" : "#fffcf5"}"/>`;
      svg += label(x, y, f);
    }
  }
  return svg;
}
