import test from "node:test";
import assert from "node:assert/strict";

class Element {
  constructor() {
    this.handlers = {};
    this.children = {};
    this.innerHTML = "";
    this.textContent = "";
  }
  addEventListener(type, handler) { this.handlers[type] = handler; }
  querySelector(selector) { return this.children[selector] ||= new Element(); }
  setAttribute() {}
  clickDataset(dataset) {
    this.handlers.click({ target: { closest: () => ({ dataset }) } });
  }
}

test("原 CAGED 页面仍可切换调性、类型和指型", async () => {
  const elements = new Map();
  globalThis.document = {
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, new Element());
      return elements.get(selector);
    },
    querySelectorAll() { return []; },
  };
  await import("./app.js");
  assert.equal(elements.get("#heroChordLetter").textContent, "E");
  assert.match(elements.get("#fingeringPanel").innerHTML, /E 型 · 左手按法/);
  elements.get("#keyPicker").clickDataset({ keyIndex: "0" });
  elements.get("#qualityPicker").clickDataset({ quality: "minor" });
  elements.get("#shapePicker").clickDataset({ shape: "A" });
  assert.equal(elements.get("#heroChordNotes").textContent, "C · Eb · G");
  assert.match(elements.get("#fingeringPanel").innerHTML, /Cm 小三和弦 A 型 左手按法/);
  assert.doesNotMatch(elements.get("#fingeringPanel").innerHTML, /undefined/);
});
