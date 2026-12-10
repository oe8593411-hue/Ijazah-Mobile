// Recitation matching engine. It compares what the recognizer heard with the verified verse
// text and decides which words are ok, unsure, bad or skipped. Pure functions only: no React
// and no Expo, so the screen in app/recite.tsx and the evaluation harness in
// scripts/recitation-eval run the same decisions.
export function normalizeArabic(value: string) {
  return value.normalize("NFC")
    .replace(/ٰ/g, "ا") // dagger alif is a real long "a": مَٰلِكِ matches what is said: مالك
    .replace(/[ً-ٰٟۖ-ۭ]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ـ/g, "")
    .replace(/[^ء-ي\s]/g, " ").replace(/\s+/g, " ").trim();
}

export type WordState = "ok" | "unsure" | "bad" | "skipped";

// Letters that speech recognition often confuses: a mismatch on them costs half an error.
export const CONFUSABLE: Record<string, string> = { "ة": "ه", "ظ": "ض", "ط": "ت", "ذ": "ز", "ث": "س", "ؤ": "و", "ئ": "ي" };
export function letterCost(a: string, b: string) {
  if (a === b) return 0;
  if (CONFUSABLE[a] === b || CONFUSABLE[b] === a || (CONFUSABLE[a] && CONFUSABLE[a] === CONFUSABLE[b])) return 0.5;
  return 1;
}
export function weightedDistance(a: string, b: string) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + letterCost(a[i - 1], b[j - 1]));
    }
    prev = cur;
  }
  return prev[b.length];
}
// ---------- Results of the recognizer ----------

export type Heard = { alts: string[]; confidences: (number | undefined)[]; isFinal: boolean };

// Ignore recognizer callbacks unless they belong to the currently active browser session.
export function isCurrentSpeechSession(activeId: number | null, eventId: number) {
  return Number.isSafeInteger(eventId) && activeId === eventId;
}

const MAX_RECOGNIZER_ALTERNATIVES = 5;
// Bound retained transcript text as well as result count: browser recognition objects are untrusted,
// and a modest number of enormous transcript strings could otherwise remain in session state.
const MAX_RECOGNIZER_RESULTS = 8192;
const MAX_RECOGNIZER_TRANSCRIPT_CHARS = 4096;
const MAX_RECOGNIZER_TOTAL_TEXT_CHARS = 65536;

function isHeardResult(value: unknown): value is Heard {
  if (!value || typeof value !== "object") return false;
  const result = value as { alts?: unknown; confidences?: unknown; isFinal?: unknown };
  return Array.isArray(result.alts) &&
    result.alts.length <= MAX_RECOGNIZER_ALTERNATIVES &&
    Array.isArray(result.confidences) &&
    typeof result.isFinal === "boolean" &&
    Array.from(result.alts).every((alternative: unknown) => typeof alternative === "string");
}

// The recognizer's result list as plain data. Browser result objects are treated as untrusted input.
export function readResults(list: any): Heard[] {
  const out: Heard[] = [];
  if (!list || typeof list.length !== "number" || !Number.isSafeInteger(list.length) ||
      list.length < 0 || list.length > MAX_RECOGNIZER_RESULTS) return out;
  let retainedTextChars = 0;
  for (let i = 0; i < list.length; i++) {
    const result = list[i];
    if (!result || typeof result.length !== "number" || !Number.isSafeInteger(result.length) || result.length < 0) {
      // Preserve the recognizer result index, but never let a malformed entry become a final word.
      out.push({ alts: [], confidences: [], isFinal: false });
      continue;
    }
    const alts: string[] = [];
    const confidences: (number | undefined)[] = [];
    for (let j = 0; j < Math.min(result.length, MAX_RECOGNIZER_ALTERNATIVES); j++) {
      const alternative = result[j];
      const transcript = alternative?.transcript;
      if (typeof transcript === "string" && transcript.length > 0 &&
          transcript.length <= MAX_RECOGNIZER_TRANSCRIPT_CHARS &&
          retainedTextChars + transcript.length <= MAX_RECOGNIZER_TOTAL_TEXT_CHARS) {
        alts.push(transcript);
        retainedTextChars += transcript.length;
        const confidence = alternative?.confidence;
        // Some browsers omit confidence or report an invalid value. Never invent one.
        confidences.push(typeof confidence === "number" && Number.isFinite(confidence) && confidence >= 0 && confidence <= 1
          ? confidence
          : undefined);
      }
    }
    out.push({ alts, confidences, isFinal: !!result.isFinal });
  }
  return out;
}

// Bound recognizer input before allocating the dynamic-programming matrices or running edit-distance loops.
// The aligner examines at most 90 Quran words per window; 180 heard tokens allows split-token noise.
// Per-token and total character limits also prevent a single enormous ASR token from causing
// weightedDistance to allocate a huge row or spend disproportionate CPU on an otherwise small transcript.
const MAX_HEARD_WORDS = 180;
const MAX_HEARD_TOKEN_CHARS = 128;
const MAX_HEARD_TOTAL_CHARS = 4096;

// ---------- Alignment of the heard words with the verified words ----------

// The recognizer may drop a word, add a filler, write two words as one, or one word as two.
// The alignment finds the most likely reading: a verified word that is not heard costs something,
// a heard word that matches nothing costs something, and the cheapest reading wins.
export const MISS_COST = 0.2;  // a verified word that was not heard
export const EXTRA_COST = 0.8; // a heard word that is not in the verified text
export const JOIN_COST = 0.3;  // two heard words for one verified word, or one heard word for two

// 0.1 or less: ok. Up to 0.5: unsure (the recognizer may be at fault). Otherwise (0.7): a different word.
// It must cost less than a skipped word plus an extra word, or a wrong word would be read as a skip.
export function wordCost(expected: string, heard: string) {
  if (expected === heard) return 0;
  // Very short Arabic words (و، ف، ب، ل...) are especially easy for ASR to
  // confuse. Never turn a one-character disagreement into a definite error.
  if (Math.min(expected.length, heard.length) < 2) return 0.5;
  const distance = weightedDistance(expected, heard);
  const ratio = distance / Math.max(expected.length, heard.length);
  // A non-zero distance may be a single confusable letter (ظ/ض, ذ/ز...).
  // Keep it "unsure", not "correct": similarity is not proof of exact recitation.
  return ratio <= 0.4 ? 0.5 : 0.7;
}
export function costState(cost: number): WordState {
  return cost <= 0.1 ? "ok" : cost <= 0.5 ? "unsure" : "bad";
}

// What has been read: per verified word a state (and what was heard for a wrong one), and the next word to read.
export type Track = { text: string; cursor: number; states: (WordState | undefined)[]; heardAt: (string | undefined)[] };
export type Cell = { state: WordState; heard?: string };

export function emptyTrack(n: number): Track {
  return { text: "", cursor: 0, states: Array(n).fill(undefined), heardAt: Array(n).fill(undefined) };
}

// Aligns the heard words with the verified words from `from` on. It may skip verified words (at a cost),
// and it may ignore heard words. Returns the cells of the verified words it covers, and the new cursor.
export function alignFrom(expected: string[], from: number, heard: string[]) {
  // Guard the alignment boundary: a stale or corrupt cursor beyond the verified text
  // must not produce a negative cell-array size or invent words past the Quran text.
  const start = Math.max(0, Math.min(Number.isFinite(from) ? Math.floor(from) : 0, expected.length));
  if (!Array.isArray(heard) || Array.from(heard).some(word => typeof word !== "string")) {
    // Reject malformed token shapes before reading token lengths, including at end-of-text cursors.
    return { cursor: start, cells: [] as (Cell | undefined)[], cost: 1e9 };
  }
  if (start >= expected.length) {
    return { cursor: expected.length, cells: [] as (Cell | undefined)[], cost: heard.length * EXTRA_COST };
  }
  if (heard.length > MAX_HEARD_WORDS ||
      heard.some(word => word.length > MAX_HEARD_TOKEN_CHARS) ||
      heard.reduce((total, word) => total + word.length, 0) > MAX_HEARD_TOTAL_CHARS) {
    // Reject excessive token count/size before DP allocation or edit-distance work.
    // Keep the ordinary rejection cost for valid but oversized input for compatibility.
    return { cursor: start, cells: [] as (Cell | undefined)[], cost: heard.length * EXTRA_COST };
  }
  const W = Math.min(expected.length - start, 90);
  const m = heard.length;
  const INF = 1e9;
  const D: number[][] = Array.from({ length: m + 1 }, () => Array(W + 1).fill(INF));
  const B: string[][] = Array.from({ length: m + 1 }, () => Array(W + 1).fill(""));
  D[0][0] = 0;
  for (let j = 1; j <= W; j++) { D[0][j] = D[0][j - 1] + MISS_COST; B[0][j] = "D"; }
  for (let i = 1; i <= m; i++) {
    D[i][0] = D[i - 1][0] + EXTRA_COST; B[i][0] = "I";
    for (let j = 1; j <= W; j++) {
      const e = expected[start + j - 1];
      let best = D[i - 1][j - 1] + wordCost(e, heard[i - 1]);
      let op = "S";
      const tryOp = (cost: number, name: string) => { if (cost < best) { best = cost; op = name; } };
      tryOp(D[i][j - 1] + MISS_COST, "D");
      tryOp(D[i - 1][j] + EXTRA_COST, "I");
      if (i >= 2) tryOp(D[i - 2][j - 1] + wordCost(e, heard[i - 2] + heard[i - 1]) + JOIN_COST, "M");
      if (j >= 2) tryOp(D[i - 1][j - 2] + wordCost(expected[start + j - 2] + e, heard[i - 1]) + JOIN_COST, "P");
      D[i][j] = best;
      B[i][j] = op;
    }
  }
  let jEnd = 0;
  for (let j = 1; j <= W; j++) if (D[m][j] < D[m][jEnd]) jEnd = j;

  // Walk back from the best end: what each verified word was.
  const cells: (Cell | undefined)[] = Array(jEnd).fill(undefined);
  const missed: boolean[] = Array(jEnd).fill(false);
  let i = m, j = jEnd;
  while (i > 0 || j > 0) {
    const op = i === 0 ? "D" : j === 0 ? "I" : B[i][j];
    if (op === "S") {
      cells[j - 1] = { state: costState(wordCost(expected[start + j - 1], heard[i - 1])), heard: heard[i - 1] };
      i--; j--;
    } else if (op === "D") {
      missed[j - 1] = true;
      j--;
    } else if (op === "I") {
      i--;
    } else if (op === "M") {
      const joined = heard[i - 2] + " " + heard[i - 1];
      cells[j - 1] = { state: costState(wordCost(expected[start + j - 1], heard[i - 2] + heard[i - 1])), heard: joined };
      i -= 2; j--;
    } else {
      const c = costState(wordCost(expected[start + j - 2] + expected[start + j - 1], heard[i - 1]));
      cells[j - 2] = { state: c, heard: heard[i - 1] };
      cells[j - 1] = cells[j - 2];
      i--; j -= 2;
    }
  }
  // A verified word missed on its own is unsure (the recognizer may have dropped it); two in a row are skipped.
  for (let c = 0; c < jEnd; c++) {
    if (!missed[c]) continue;
    const run = (c > 0 && missed[c - 1]) || (c + 1 < jEnd && missed[c + 1]);
    cells[c] = { state: run ? "skipped" : "unsure" };
  }
  return { cursor: start + jEnd, cells, cost: D[m][jEnd] };
}

// What the recognizer has said in one session. Its results are cumulative: the first `done` of them are final
// and already read into the track; the rest are still changing.
export type Speech = { from: number; done: number; results: Heard[] };

export function startSpeech(track: Track): Speech {
  return { from: track.cursor, done: 0, results: [] };
}

// Reads one final result into the track, with the guess that fits it best from where the reading stands.
const MAX_FINAL_ALTERNATIVES = 5;
const MAX_FINAL_TEXT_CHARS = 4096;

export function readFinal(expected: string[], track: Track, alts: string[], confidences: (number | undefined)[] = []): Track {
  if (!Array.isArray(alts) || !Array.isArray(confidences)) return track;
  let best: { r: ReturnType<typeof alignFrom>; confidence: number; } | null = null;
  for (let i = 0; i < Math.min(alts.length, MAX_FINAL_ALTERNATIVES); i++) {
    const transcript = alts[i];
    // Bound transcript normalization/splitting and the alternative loop before alignment.
    if (typeof transcript !== "string" || transcript.length > MAX_FINAL_TEXT_CHARS) continue;
    const words = normalizeArabic(transcript).split(" ").filter(Boolean);
    if (!words.length) continue;
    const r = alignFrom(expected, track.cursor, words);
    const rawConfidence = confidences[i];
    const confidence = typeof rawConfidence === "number" && Number.isFinite(rawConfidence) ? rawConfidence : -1;
    // Text alignment remains the primary signal. ASR confidence only breaks exact cost ties;
    // a confident but textually worse alternative must never override a better Quran match.
    if (!best || r.cost < best.r.cost || (r.cost === best.r.cost && confidence > best.confidence)) {
      best = { r, confidence };
    }
  }
  return best ? applyAlignment(track, track.cursor, best.r) : track;
}

// The words still changing: each of the newest results keeps the guess that fits the session best.
// Keep the provisional overlay bounded separately from committed alignment limits.
// These results are not committed, so overload safely hides the overlay instead of guessing.
const MAX_PENDING_RESULTS = 24;
const MAX_PENDING_ALTERNATIVES = 5;
const MAX_PENDING_TEXT_CHARS = 512;

export function pendingWords(expected: string[], speech: Speech) {
  if (!speech || typeof speech !== "object" || !Array.isArray(speech.results) || !Number.isFinite(speech.done)) return [];
  const done = Math.max(0, Math.min(Math.floor(speech.done), speech.results.length));
  if (speech.results.length - done > MAX_PENDING_RESULTS) return [];
  const pending = speech.results.slice(done);
  if (pending.some(result =>
    !isHeardResult(result) ||
    result.alts.slice(0, MAX_PENDING_ALTERNATIVES).some(alt => alt.length > MAX_PENDING_TEXT_CHARS)
  )) return [];
  const choice = pending.map(() => 0);
  const wordsOf = (k: number, c: number) => {
    const transcript = pending[k].alts[c];
    return typeof transcript === "string" && transcript.length <= MAX_PENDING_TEXT_CHARS
      ? normalizeArabic(transcript).split(" ").filter(Boolean)
      : [];
  };
  const confidenceOf = (k: number, c: number) => {
    const value = pending[k].confidences?.[c];
    return typeof value === "number" && Number.isFinite(value) ? value : -1;
  };
  const joint = () => pending.flatMap((_, k) => wordsOf(k, choice[k]));
  let best = alignFrom(expected, speech.from, joint()).cost;
  for (let k = Math.max(0, pending.length - 3); k < pending.length; k++) {
    for (let c = 1; c < Math.min(pending[k].alts.length, MAX_PENDING_ALTERNATIVES); c++) {
      const keep = choice[k];
      choice[k] = c;
      const cost = alignFrom(expected, speech.from, joint()).cost;
      const improvesText = cost < best;
      const tiesTextAndImprovesConfidence = cost === best && confidenceOf(k, c) > confidenceOf(k, keep);
      if (improvesText || tiesTextAndImprovesConfidence) best = cost; else choice[k] = keep;
    }
  }
  return joint();
}

// Writes an alignment onto the track, from the word where it starts.
export function applyAlignment(track: Track, from: number, r: { cursor: number; cells: (Cell | undefined)[] }): Track {
  // Guard writes as well as the DP boundary: a stale, negative, fractional, or
  // non-finite cursor must never create non-array properties or silently miss cells.
  const safeFrom = Math.max(0, Math.min(Number.isFinite(from) ? Math.floor(from) : 0, track.states.length));
  const rawCursor = Number.isFinite(r.cursor) ? Math.floor(r.cursor) : safeFrom;
  const safeCursor = Math.max(safeFrom, Math.min(rawCursor, track.states.length));
  const next: Track = { text: track.text, cursor: safeCursor, states: track.states.slice(), heardAt: track.heardAt.slice() };
  r.cells.slice(0, safeCursor - safeFrom).forEach((c, k) => {
    if (!c) return;
    next.states[safeFrom + k] = c.state;
    next.heardAt[safeFrom + k] = c.state === "bad" ? c.heard : undefined;
  });
  return next;
}

// What the session shows now: the track with the words still changing on top. The newest word of a result
// still being said waits until it settles.
export function viewOf(expected: string[], track: Track, speech: Speech): Track {
  // Public callers may still hold a stale recognizer object after teardown. Never dereference
  // its result list until the session shape has been validated.
  if (!speech || typeof speech !== "object" || !Array.isArray(speech.results)) return track;
  const words = pendingWords(expected, speech);
  let r = alignFrom(expected, speech.from, words);
  const last = speech.results[speech.results.length - 1];
  if (last && !last.isFinal && words.length) {
    const newest = words[words.length - 1];
    const settled = r.cells.some(c => c && c.state === "ok" && c.heard !== undefined && c.heard.split(" ").pop() === newest);
    if (!settled) r = alignFrom(expected, speech.from, words.slice(0, -1));
  }
  return applyAlignment(track, speech.from, r);
}

// One event of a recognizer session: final results are read into the track, and the view is what is shown now.
export function takeSpeech(expected: string[], track: Track, speech: Speech, results: Heard[]) {
  // A late browser event can arrive after the session has been torn down. Fail closed instead
  // of dereferencing a missing session or accidentally applying that event to a new session.
  if (!speech || typeof speech !== "object" || !Array.isArray(speech.results) ||
      !Number.isFinite(speech.from) || !Number.isFinite(speech.done)) {
    const idle = startSpeech(track);
    return { track, speech: idle, view: track };
  }
  const safeResults = Array.isArray(results) ? results : [];
  let t = track;
  let done = Number.isFinite(speech?.done)
    ? Math.max(0, Math.min(Math.floor(speech.done), safeResults.length))
    : 0;
  while (done < safeResults.length) {
    const result = safeResults[done];
    // A malformed cumulative entry must not block later valid final results forever.
    // Skip its slot without committing anything or advancing the Quran word cursor.
    if (!isHeardResult(result)) {
      done++;
      continue;
    }
    if (!result.isFinal) break;
    t = readFinal(expected, t, result.alts, result.confidences);
    done++;
  }
  const next: Speech = { from: t.cursor, done, results: safeResults };
  return { track: t, speech: next, view: viewOf(expected, t, next) };
}

// The session has ended: commit only results the recognizer explicitly marked final.
// Interim hypotheses are unstable and can change or disappear after a pause; treating them as
// final here can paint a correct word as wrong just because Chrome stopped listening mid-word.
export function endSpeech(expected: string[], track: Track, speech: Speech): Track {
  if (!speech || !Array.isArray(speech.results) || !Number.isFinite(speech.done)) return track;
  let t = track;
  const done = Math.max(0, Math.min(Math.floor(speech.done), speech.results.length));
  for (let k = done; k < speech.results.length; k++) {
    const result = speech.results[k];
    if (!isHeardResult(result) || !result.isFinal) continue;
    t = readFinal(expected, t, result.alts, result.confidences);
  }
  return t;
}
