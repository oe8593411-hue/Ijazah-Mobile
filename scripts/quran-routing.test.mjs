import test from "node:test";
import assert from "node:assert/strict";
import { resolveRecitationSelection } from "../src/quran/route-params.ts";

const SURAHS = Array.from({ length: 114 }, (_, index) => ({
  ayahCount: index === 0 ? 7 : index === 1 ? 286 : index === 113 ? 6 : 10,
}));

test("defaults missing or malformed route parameters to the first ayah", () => {
  assert.deepEqual(resolveRecitationSelection(undefined, undefined, SURAHS), { surahNumber: 1, startAyah: 1 });
  assert.deepEqual(resolveRecitationSelection("abc", "0", SURAHS), { surahNumber: 1, startAyah: 1 });
  assert.deepEqual(resolveRecitationSelection("1.5", "2.5", SURAHS), { surahNumber: 1, startAyah: 1 });
});

test("clamps surah numbers to the canonical 1..114 range", () => {
  assert.deepEqual(resolveRecitationSelection("999", "1", SURAHS), { surahNumber: 114, startAyah: 1 });
});

test("clamps an ayah beyond the selected surah to its final ayah", () => {
  assert.deepEqual(resolveRecitationSelection("1", "999", SURAHS), { surahNumber: 1, startAyah: 7 });
  assert.deepEqual(resolveRecitationSelection("2", "999", SURAHS), { surahNumber: 2, startAyah: 286 });
});

test("accepts valid numeric and string route parameters", () => {
  assert.deepEqual(resolveRecitationSelection(2, "286", SURAHS), { surahNumber: 2, startAyah: 286 });
});

test("returns a safe default when surah metadata is empty or unusable", () => {
  assert.deepEqual(resolveRecitationSelection("1", "1", []), { surahNumber: 1, startAyah: 1 });
  assert.deepEqual(resolveRecitationSelection("1", "1", [{ ayahCount: 0 }, { ayahCount: -1 }]), { surahNumber: 1, startAyah: 1 });
});

test("uses the first valid metadata entry when the requested surah boundary is invalid", () => {
  assert.deepEqual(resolveRecitationSelection("1", "99", [{ ayahCount: 0 }, { ayahCount: 3 }]), { surahNumber: 2, startAyah: 3 });
});
