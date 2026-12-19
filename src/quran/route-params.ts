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
  if (!Array.isArray(surahs) || surahs.length === 0) {
    return { surahNumber: 1, startAyah: 1 };
  }

  const requestedSurah = positiveInteger(surahParam, 1);
  const requestedIndex = Math.min(surahs.length, requestedSurah) - 1;
  const isValidSurah = (entry: SurahBoundary | null | undefined): entry is SurahBoundary =>
    Boolean(entry) && Number.isSafeInteger(entry?.ayahCount) && (entry?.ayahCount ?? 0) > 0;
  const selectedIndex = isValidSurah(surahs[requestedIndex])
    ? requestedIndex
    : surahs.findIndex(isValidSurah);
  if (selectedIndex < 0) return { surahNumber: 1, startAyah: 1 };

  const surahNumber = selectedIndex + 1;
  const surah = surahs[selectedIndex];
  if (!isValidSurah(surah)) return { surahNumber: 1, startAyah: 1 };

  const requestedAyah = positiveInteger(ayahParam, 1);
  const startAyah = Math.min(surah.ayahCount, requestedAyah);

  return { surahNumber, startAyah };
}
