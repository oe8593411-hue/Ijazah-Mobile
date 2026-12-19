import { SURAHS } from "./surahs";

function positiveInteger(value: unknown, fallback: number): number {
  if (typeof value !== "string" && typeof value !== "number") return fallback;
  if (typeof value === "string" && value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Resolve untrusted route parameters against the canonical surah metadata.
 * Invalid or out-of-range values fall back/clamp to a real ayah so the
 * recitation screen can never open beyond the selected surah.
 */
export function resolveRecitationSelection(surahParam: unknown, ayahParam: unknown) {
  const requestedSurah = positiveInteger(surahParam, 1);
  const surahNumber = Math.min(SURAHS.length, requestedSurah);
  const surah = SURAHS[surahNumber - 1];
  const requestedAyah = positiveInteger(ayahParam, 1);
  const startAyah = Math.min(surah.ayahCount, requestedAyah);

  return { surahNumber, startAyah };
}
