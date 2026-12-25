// Times refer to the album recording, in seconds. A section ends at the next marker.
const verseTips = [
  "只弹强拍，给人声留出空间。听清句尾延音跨入间奏的位置。",
  "先让拇指单独走低音。换弦后放松前一根弦，别让两个低音糊在一起。",
  "对照第一段，听换气前后的留白。右手保持脉搏，左手延后松开。",
  "对照第二段的低音走向。先哼唱，再加上食指和中指的高声部。",
  "留意低音支点的变化。先单独练 F♯ 低音，再听它与高音的距离。",
  "注意起句的上跳和随后回落。与尾段第一次变唱交替听，比较重音和音域。",
];

const intro = "先听下降的低音，再找保留的高音。分开练两个声部，最后合在一起。";
const slide = "听持续的弦乐式长音。用同一根手指上滑、回滑，回落时轻揉。具体乐器仅凭混音难以确定。";
const ending = "听同音换字和短暂上扬。让每次拨弦有轻重，落句时缩小跳进。";

export const jingzhong = {
  title: "镜中", artist: "周云蓬", album: "四月旧州", key: "D 大调", bpm: 80, duration: 328,
  source: "https://music.163.com/song?id=28993141",
  sections: [
    { start: 0, name: "引入", tip: "数四拍，听弱起的高音。用这一小节准备右手位置。" },
    { start: 3, name: "前奏", tip: intro },
    ...verseTips.flatMap((tip, i) => [
      { start: 21 + 27 * i, name: `唱段 ${i + 1}`, tip },
      { start: 30 + 27 * i, name: `间奏 ${i + 1}`,
        tip: i === 0 || i === 4 ? "听低音换到空弦时的共鸣，与前奏对照。收句前别抢拍。" :
          "比较前奏和这次间奏的低音落点。人声可能还没结束，保持原来的拍速。" },
    ]),
    { start: 183, name: "留白", tip: "让余音自然衰减，心里继续数八小节。试着不看进度条，预判长音何时回来。" },
    ...Array.from({ length: 4 }, (_, i) => ({
      start: 207 + i * 12, name: `弦乐式长音 · ${i + 1}`, tip: slide,
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      start: 255 + i * 12, name: `末段变唱 ${i % 2 ? "B" : "A"} · ${i + 1}`,
      tip: ending + (i === 4 ? "最后一轮保持速度，逐渐减轻力度。" : ""),
    })),
    { start: 315, name: "尾奏淡出", tip: "跟着伴奏渐弱，不要越弹越快。留意最后一次余音消失的位置。" },
  ],
  compare: [
    [156, "前段起句有明显上跳，第二个字更高，随后回落。"],
    [255, "末段起音较低，围绕同音反复，短暂抬高后回到原来的音区。"],
  ],
  // Isolated voicings in reference order, not a playback sequence.
  chords: [
    ["D", "xx0232", "---132", [2, 6, 9], "先听四弦空弦。让二弦的高音保持清楚。"],
    ["Dmaj7", "xx0222", "---111", [2, 6, 9, 1], "小横按时保留四弦空弦，逐根检查是否清晰。", [2, 3, 5]],
    ["Dadd9", "xx0252", "---141", [2, 6, 9, 4], "小指够到二弦五品。先弹响一弦，再加入小指。", [2, 3, 5]],
    ["D/F♯", "2x0232", "2--143", [2, 6, 9], "六弦低音是三音。五弦不弹，左手放松。"],
    ["Dmaj7/A", "x00222", "---111", [2, 6, 9, 1], "食指小横按，听高音弦与空弦的共鸣。", [2, 3, 5]],
    ["Aadd9", "x02420", "--132-", [9, 1, 4, 11], "一弦空弦自然延音，三弦四品是附加的九音。"],
    ["A7", "x02020", "--1-2-", [9, 1, 4, 7], "检查三弦空弦是否被碰到。"],
    ["A6/C♯", "x42222", "-31111", [9, 1, 4, 6], "小横按配合五弦低音，先单独检查两端。", [2, 2, 5]],
    ["Bm7", "x20202", "-1-2-3", [11, 2, 6, 9], "让两根空弦自然延音，避免手指贴住相邻弦。"],
    ["F♯m", "244222", "134111", [6, 9, 1], "食指靠近品丝。先检查一弦和六弦，再补中间的音。", [2, 0, 5]],
    ["F♯m/C♯", "x44222", "-34111", [6, 9, 1], "从五弦起拨，比较最低音变化后的音色。", [2, 3, 5]],
    ["G/D", "xx0003", "-----3", [7, 11, 2], "只弹最细的四根弦，四弦作低音。"],
  ],
  techniques: [
    ["拇指与高声部", "拇指负责四至六弦，食指、中指、无名指分别照看三、二、一弦。先只弹低音，再加高音。试着让高音延续到换低音之后。"],
    ["读谱与哼唱", "以四弦空弦 D3 作简谱 1。上点、下点分别升降八度，下划线表示时值减半，0 为休止。先哼人声，再找同音的不同把位。"],
    ["模仿弦乐", "在三弦选相隔两品的两个位置。指腹靠近琴颈轻拨一次，保持按弦压力滑过去，再滑回来。停稳后轻揉，长音不足时才补拨。"],
    ["从慢练到合奏", "先用 0.75 倍速练到换把不抢拍，再回到原速。唱段末尾可以多听几秒间奏，体会人声和伴奏的重叠。"],
  ],
};

export function sectionIndex(sections, seconds) {
  return Math.max(0, sections.findLastIndex(({ start }) => start <= seconds));
}

export function sectionBounds(lesson, index) {
  return [lesson.sections[index].start, lesson.sections[index + 1]?.start ?? lesson.duration];
}

export function clock(seconds) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

// Local practice clips can omit the instrumental breaks and start with a count-in.
export function practiceLesson(song, mode) {
  if (mode === "album") return song;
  const [part, speed] = mode.split("-");
  const bpm = Number(speed);
  const bar = 240 / bpm;
  const clips = song.sections.filter(({ start }) => part === "ending"
    ? start >= 207 && start < 315
    : verseTips.some((_, index) => start === 21 + 27 * index));
  return {
    ...song, bpm, duration: bar * (1 + clips.length * 4),
    sections: [
      { start: 0, name: "预备拍", tip: "数完四拍开始练习。" },
      ...clips.map((section, i) => ({ ...section, start: bar * (1 + i * 4) })),
    ],
  };
}

export function clipMode(seconds) {
  for (const mode of ["verses-80", "verses-60", "ending-80", "ending-60"]) {
    if (Math.abs(practiceLesson(jingzhong, mode).duration - seconds) < 0.5) return mode;
  }
  return "album";
}
