type SurahBoundary = { ayahCount: number };

function positiveInteger(value: unknown, fallback: number): number {
  if (typeof value !== "string" && typeof value !== "number") return fallback;
  if (typeof value === "string" && value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Resolve untrusted route parameters against canonical surah metadata.
 * Invalid or out-of-range values fall back/clamp to a real ayah.
 */
export function resolveRecitationSelection(
  surahParam: unknown,
  ayahParam: unknown,
  surahs: readonly SurahBoundary[],
) {
  const requestedSurah = positiveInteger(surahParam, 1);
  const surahNumber = Math.min(surahs.length, requestedSurah);
  const surah = surahs[surahNumber - 1] ?? surahs[0];
  const requestedAyah = positiveInteger(ayahParam, 1);
  const startAyah = Math.min(surah.ayahCount, requestedAyah);

  return { surahNumber, startAyah };
}
