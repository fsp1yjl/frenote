export const OPEN_PCS = [4, 9, 2, 7, 11, 4];
export const STRING_LABELS = ["E", "A", "D", "G", "B", "E"];

export function fingeringDiagram(shape, chordName, typeLabel, toneClassForPc) {
  const startFret = shape.minFret <= 1 ? 1 : shape.minFret;
  const fretSpan = Math.max(4, shape.maxFret - startFret + 1);
  const left = 47;
  const top = 35;
  const stringGap = 34;
  const fretGap = 27;
  const bottom = top + fretSpan * fretGap;
  const right = left + stringGap * 5;
  const stringX = (stringIndex) => left + stringIndex * stringGap;
  const fretY = (fret) => top + (fret - startFret + 0.5) * fretGap;
  const activeStrings = new Set(Object.keys(shape.fretsByString).map(Number));
  const pieces = [];
  const positions = STRING_LABELS.map((_, index) => {
    const fret = shape.fretsByString[index];
    if (fret === undefined) return `${6 - index}弦不弹`;
    if (fret === 0) return `${6 - index}弦空弦`;
    return `${6 - index}弦${fret}品，${shape.fingering.fingers[index]}指`;
  });

  pieces.push(
    `<svg class="fingering-diagram" viewBox="0 0 276 ${bottom + 46}" role="img" aria-label="${chordName} ${typeLabel} 左手按法">`,
    `<title>${chordName} ${typeLabel} 左手按法</title>`,
    `<desc>从六弦到一弦：${positions.join("；")}。圆点数字表示左手手指，横条表示横按。</desc>`,
  );

  for (const barre of shape.fingering.barres) {
    const y = fretY(barre.fret);
    const x1 = stringX(barre.from);
    const x2 = stringX(barre.to);
    pieces.push(
      `<rect class="fingering-barre" x="${x1 - 12}" y="${y - 10}" width="${x2 - x1 + 24}" height="20" rx="10"/>`,
    );
  }

  for (let fretLine = 0; fretLine <= fretSpan; fretLine += 1) {
    const y = top + fretLine * fretGap;
    pieces.push(
      `<line class="${fretLine === 0 && startFret === 1 ? "fingering-nut" : "fingering-fret"}" x1="${left}" y1="${y}" x2="${right}" y2="${y}"/>`,
    );
  }

  for (let stringIndex = 0; stringIndex < 6; stringIndex += 1) {
    const x = stringX(stringIndex);
    const stringNumber = 6 - stringIndex;
    pieces.push(
      `<line class="fingering-string string-${stringNumber}" x1="${x}" y1="${top}" x2="${x}" y2="${bottom}"/>`,
      `<text class="fingering-string-name" x="${x}" y="${bottom + 18}">${stringNumber}</text>`,
      `<text class="fingering-string-note" x="${x}" y="${bottom + 31}">${STRING_LABELS[stringIndex]}</text>`,
    );
  }

  pieces.push(`<text class="fingering-fret-label" x="17" y="${top + 15}">${startFret}fr</text>`);

  for (let stringIndex = 0; stringIndex < 6; stringIndex += 1) {
    const x = stringX(stringIndex);
    if (!activeStrings.has(stringIndex)) {
      pieces.push(`<text class="fingering-muted" x="${x}" y="${top - 10}">×</text>`);
      continue;
    }

    const fret = shape.fretsByString[stringIndex];
    const toneClass = toneClassForPc((OPEN_PCS[stringIndex] + fret) % 12);
    if (fret === 0) {
      pieces.push(`<circle class="fingering-open ${toneClass}" cx="${x}" cy="${top - 11}" r="6"/>`);
      continue;
    }

    const finger = shape.fingering.fingers[stringIndex];
    const y = fretY(fret);
    pieces.push(
      `<circle class="fingering-finger ${toneClass}" cx="${x}" cy="${y}" r="10.5"/>`,
      `<text class="fingering-number" x="${x}" y="${y + 3.5}">${finger}</text>`,
    );
  }

  pieces.push("</svg>");
  return pieces.join("");
}

export function chordShape(chord) {
  const fretsByString = Object.fromEntries(
    chord.frets.flatMap((fret, index) => fret === null ? [] : [[index, fret]]),
  );
  const frets = Object.values(fretsByString);
  return {
    fretsByString,
    minFret: Math.min(...frets),
    maxFret: Math.max(...frets),
    fingering: { fingers: chord.fingers, barres: chord.barres || [] },
  };
}
