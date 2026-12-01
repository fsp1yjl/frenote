import { fingeringDiagram } from "./fingering.js";

// Frets and fingers run from the sixth string to the first; null means muted.
export const CHORDS = [
  { degree: "I", name: "C", type: "大三和弦", notes: ["C", "E", "G"], pcs: [0, 4, 7], frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
  { degree: "ii", name: "Dm", type: "小三和弦", notes: ["D", "F", "A"], pcs: [2, 5, 9], frets: [null, null, 0, 2, 3, 1], fingers: [null, null, null, 2, 3, 1] },
  { degree: "iii", name: "Em", type: "小三和弦", notes: ["E", "G", "B"], pcs: [4, 7, 11], frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null] },
  { degree: "IV", name: "F", type: "大三和弦", notes: ["F", "A", "C"], pcs: [5, 9, 0], frets: [null, null, 3, 2, 1, 1], fingers: [null, null, 3, 2, 1, 1], barres: [{ fret: 1, from: 4, to: 5 }] },
  { degree: "V", name: "G", type: "大三和弦", notes: ["G", "B", "D"], pcs: [7, 11, 2], frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3] },
  { degree: "vi", name: "Am", type: "小三和弦", notes: ["A", "C", "E"], pcs: [9, 0, 4], frets: [null, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null] },
  { degree: "vii°", name: "Bdim", type: "减三和弦", notes: ["B", "D", "F"], pcs: [11, 2, 5], frets: [null, 2, 3, 4, 3, null], fingers: [null, 1, 2, 4, 3, null] },
];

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

document.querySelector("#diatonicChords").innerHTML = CHORDS.map((chord, index) => {
  const shape = chordShape(chord);
  const toneClass = (pc) => ["root", "third", "fifth"][chord.pcs.indexOf(pc)];
  return `
    <article class="panel diatonic-card">
      <div class="diatonic-card-heading">
        <div>
          <p class="section-kicker">${index + 1} 级 · ${chord.degree}</p>
          <h2>${chord.name}</h2>
        </div>
        <span>${chord.type}</span>
      </div>
      <p class="diatonic-notes">组成音 <strong>${chord.notes.join(" · ")}</strong></p>
      ${fingeringDiagram(shape, chord.name, chord.type, toneClass)}
    </article>
  `;
}).join("");

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js").catch((error) => {
    console.warn("Service worker registration failed", error);
  });
}
