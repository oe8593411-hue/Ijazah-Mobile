import assert from "node:assert/strict";
import { test } from "node:test";
import { alignFrom, applyAlignment, emptyTrack, pendingWords } from "../../src/recitation/matching.ts";

const VERSE = ["بسم", "الله", "الرحمان", "الرحيم"];

test("a cursor past the verified text reads nothing and does not throw", () => {
  const r = alignFrom(VERSE, 99, ["بسم"]);
  assert.equal(r.cursor, VERSE.length);
  assert.deepEqual(r.cells, []);
});

test("a negative or non-finite cursor starts at the first verified word", () => {
  assert.equal(alignFrom(VERSE, -3, ["بسم", "الله"]).cursor, 2);
  assert.equal(alignFrom(VERSE, Number.NaN, ["بسم", "الله"]).cursor, 2);
});

test("an oversized transcript fails closed: nothing is marked and the cursor stays", () => {
  const many = alignFrom(VERSE, 0, Array(601).fill("بسم"));
  assert.equal(many.cursor, 0);
  assert.deepEqual(many.cells, []);
  const longToken = alignFrom(VERSE, 0, ["ب".repeat(129)]);
  assert.equal(longToken.cursor, 0);
  assert.deepEqual(longToken.cells, []);
});

test("a normal reading is unchanged by the guards", () => {
  const r = alignFrom(VERSE, 0, ["بسم", "الله", "الرحمان", "الرحيم"]);
  assert.equal(r.cursor, 4);
  assert.deepEqual(r.cells.map(cell => cell.state), ["ok", "ok", "ok", "ok"]);
});

test("applyAlignment with a corrupt cursor writes only inside the verified words", () => {
  const track = applyAlignment(emptyTrack(4), Number.NaN, { cursor: 99, cells: [{ state: "ok" }, { state: "bad", heard: "x" }] });
  assert.equal(track.cursor, 4);
  assert.equal(track.states.length, 4);
  assert.deepEqual(track.states.slice(0, 2), ["ok", "bad"]);
});

test("unfinished results past the bound show no overlay", () => {
  const speech = { from: 0, done: 0, results: Array.from({ length: 25 }, () => ({ alts: ["بسم"], isFinal: false })) };
  assert.deepEqual(pendingWords(VERSE, speech), []);
});
