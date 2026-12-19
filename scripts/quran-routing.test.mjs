import test from "node:test";
import assert from "node:assert/strict";
import { resolveRecitationSelection } from "../src/quran/route-params.ts";

test("defaults missing or malformed route parameters to the first ayah", () => {
  assert.deepEqual(resolveRecitationSelection(undefined, undefined), { surahNumber: 1, startAyah: 1 });
  assert.deepEqual(resolveRecitationSelection("abc", "0"), { surahNumber: 1, startAyah: 1 });
  assert.deepEqual(resolveRecitationSelection("1.5", "2.5"), { surahNumber: 1, startAyah: 1 });
});

test("clamps surah numbers to the canonical 1..114 range", () => {
  assert.deepEqual(resolveRecitationSelection("999", "1"), { surahNumber: 114, startAyah: 1 });
});

test("clamps an ayah beyond the selected surah to its final ayah", () => {
  assert.deepEqual(resolveRecitationSelection("1", "999"), { surahNumber: 1, startAyah: 7 });
  assert.deepEqual(resolveRecitationSelection("2", "999"), { surahNumber: 2, startAyah: 286 });
});

test("accepts valid numeric and string route parameters", () => {
  assert.deepEqual(resolveRecitationSelection(2, "286"), { surahNumber: 2, startAyah: 286 });
});
