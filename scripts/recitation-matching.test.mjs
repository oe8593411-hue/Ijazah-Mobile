import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeArabic, wordCost, costState, alignFrom, emptyTrack,
  readFinal, endSpeech, startSpeech, readResults, takeSpeech, pendingWords, viewOf, isCurrentSpeechSession,
} from "../src/recitation/matching.ts";

test("normalizes Arabic diacritics and dagger alif without changing the base word", () => {
  assert.equal(normalizeArabic("مَٰلِكِ"), "مالك");
});

test("confusable and short-word mismatches stay uncertain rather than red", () => {
  assert.equal(wordCost("ظ", "ض"), 0.5);
  assert.equal(costState(wordCost("ظ", "ض")), "unsure");
});

test("an exact multi-word alignment marks every matched word correct", () => {
  const result = alignFrom(["الحمد", "لله"], 0, ["الحمد", "لله"]);
  assert.equal(result.cursor, 2);
  assert.deepEqual(result.cells.map(cell => cell?.state), ["ok", "ok"]);
});

test("a single omitted word is uncertain, not a definite error", () => {
  const result = alignFrom(["الحمد", "لله", "رب"], 0, ["الحمد", "رب"]);
  assert.equal(result.cursor, 3);
  assert.deepEqual(result.cells.map(cell => cell?.state), ["ok", "unsure", "ok"]);
});

test("two consecutive omitted words are marked skipped", () => {
  const result = alignFrom(["الحمد", "لله", "رب", "العالمين"], 0, ["الحمد", "العالمين"]);
  assert.equal(result.cursor, 4);
  assert.deepEqual(result.cells.map(cell => cell?.state), ["ok", "skipped", "skipped", "ok"]);
});

test("two ASR fragments can match one verified word conservatively", () => {
  const result = alignFrom(["الحمد"], 0, ["ال", "حمد"]);
  assert.equal(result.cursor, 1);
  assert.equal(result.cells[0]?.state, "ok");
});

test("one ASR token can cover two verified words without cursor loss", () => {
  const result = alignFrom(["عبد", "الله"], 0, ["عبدالله"]);
  assert.equal(result.cursor, 2);
  assert.deepEqual(result.cells.map(cell => cell?.state), ["ok", "ok"]);
});

test("text match wins over a high-confidence but worse ASR alternative", () => {
  const track = readFinal(["الحمد"], emptyTrack(1), ["الحمض", "الحمد"], [0.99, 0.01]);
  assert.equal(track.cursor, 1);
  assert.equal(track.states[0], "ok");
  assert.equal(track.heardAt[0], undefined);
});

test("endSpeech never commits interim hypotheses", () => {
  const expected = ["الحمد"];
  const track = emptyTrack(1);
  const speech = startSpeech(track);
  speech.results = [{ alts: ["الحمد"], confidences: [undefined], isFinal: false }];
  const ended = endSpeech(expected, track, speech);
  assert.equal(ended.cursor, 0);
  assert.deepEqual(ended.states, [undefined]);
});

test("recognizer confidence values outside 0..1 are discarded", () => {
  const list = [Object.assign([{ transcript: "الحمد", confidence: 1.5 }], { isFinal: false })];
  const parsed = readResults(list);
  assert.deepEqual(parsed[0].confidences, [undefined]);
});


test("final results advance once, interim words remain provisional, and a restarted session resumes at the cursor", () => {
  const expected = ["الحمد", "لله", "رب", "العالمين"];
  let track = emptyTrack(expected.length);
  let speech = startSpeech(track);

  let event = takeSpeech(expected, track, speech, [
    { alts: ["الحمد"], confidences: [undefined], isFinal: true },
    { alts: ["لله"], confidences: [undefined], isFinal: false },
  ]);
  track = event.track;
  speech = event.speech;
  assert.equal(track.cursor, 1);
  assert.equal(track.states[0], "ok");
  assert.equal(track.states[1], undefined);
  assert.equal(event.view.cursor, 2);

  event = takeSpeech(expected, track, speech, [
    { alts: ["الحمد"], confidences: [undefined], isFinal: true },
    { alts: ["لله"], confidences: [undefined], isFinal: true },
    { alts: ["رب"], confidences: [undefined], isFinal: false },
  ]);
  track = event.track;
  speech = event.speech;
  assert.equal(track.cursor, 2);
  assert.equal(track.states[1], "ok");
  assert.equal(track.states[2], undefined);
  assert.equal(event.view.cursor, 3);

  // A duplicate event must not consume already-final results a second time.
  event = takeSpeech(expected, track, speech, [
    { alts: ["الحمد"], confidences: [undefined], isFinal: true },
    { alts: ["لله"], confidences: [undefined], isFinal: true },
    { alts: ["رب"], confidences: [undefined], isFinal: false },
  ]);
  track = event.track;
  speech = event.speech;
  assert.equal(track.cursor, 2);

  track = endSpeech(expected, track, speech);
  assert.equal(track.cursor, 2);
  assert.equal(track.states[2], undefined);

  // A fresh recognizer session starts from the last committed word.
  const resumed = takeSpeech(expected, track, startSpeech(track), [
    { alts: ["رب"], confidences: [undefined], isFinal: true },
  ]);
  assert.equal(resumed.track.cursor, 3);
  assert.equal(resumed.track.states[2], "ok");
});

test("alignment clamps a stale cursor past the verified text and does not invent words", () => {
  const result = alignFrom(["الحمد"], 2, ["لله"]);
  assert.equal(result.cursor, 1);
  assert.deepEqual(result.cells, []);
  assert.equal(result.cost, 0.8);
});


test("oversized recognizer transcripts fail closed before alignment allocation", () => {
  const heard = Array.from({ length: 181 }, (_, i) => `token${i}`);
  const result = alignFrom(["الحمد", "لله"], 0, heard);
  assert.equal(result.cursor, 0);
  assert.deepEqual(result.cells, []);
  assert.equal(result.cost, heard.length * 0.8);
});

test("a negative fractional cursor is normalized before alignment state writes", () => {
  const track = emptyTrack(2);
  track.cursor = -0.5;
  const repaired = readFinal(["الحمد", "لله"], track, ["الحمد"], [undefined]);
  assert.equal(repaired.cursor, 1);
  assert.equal(repaired.states[0], "ok");
  assert.equal(repaired.states[1], undefined);
  assert.equal(repaired.states.length, 2);
  assert.deepEqual(Object.keys(repaired.states), ["0", "1"]);
});


test("oversized individual ASR tokens fail closed before edit-distance allocation", () => {
  const result = alignFrom(["الحمد"], 0, ["ا".repeat(10000)]);
  assert.equal(result.cursor, 0);
  assert.deepEqual(result.cells, []);
});

test("excessive aggregate transcript characters fail closed before alignment allocation", () => {
  const heard = Array.from({ length: 80 }, () => "ا".repeat(60));
  const result = alignFrom(["الحمد", "لله"], 0, heard);
  assert.equal(result.cursor, 0);
  assert.deepEqual(result.cells, []);
});

test("excessive provisional result backlog is hidden without advancing committed words", () => {
  const expected = ["الحمد", "لله"];
  const track = emptyTrack(expected.length);
  const speech = startSpeech(track);
  const results = Array.from({ length: 25 }, () => ({
    alts: ["الحمد"], confidences: [undefined], isFinal: false,
  }));
  const event = takeSpeech(expected, track, speech, results);
  assert.equal(event.track.cursor, 0);
  assert.deepEqual(event.track.states, [undefined, undefined]);
  assert.equal(event.view.cursor, 0);
  assert.deepEqual(event.view.states, [undefined, undefined]);
});

test("oversized provisional transcript is hidden without committing a guess", () => {
  const expected = ["الحمد"];
  const track = emptyTrack(expected.length);
  const speech = startSpeech(track);
  const results = [{
    alts: ["ا".repeat(10000)], confidences: [undefined], isFinal: false,
  }];
  const event = takeSpeech(expected, track, speech, results);
  assert.equal(event.track.cursor, 0);
  assert.deepEqual(event.track.states, [undefined]);
  assert.equal(event.view.cursor, 0);
  assert.deepEqual(event.view.states, [undefined]);
});


test("malformed heard tokens are rejected without advancing the Quran cursor", () => {
  const result = alignFrom(["الحمد", "لله"], 0, ["الحمد", null]);
  assert.equal(result.cursor, 0);
  assert.deepEqual(result.cells, []);
});

test("oversized final ASR transcripts are skipped before normalization", () => {
  const track = emptyTrack(1);
  const result = readFinal(["الحمد"], track, ["الحمد".repeat(2000)]);
  assert.equal(result.cursor, 0);
  assert.deepEqual(result.states, [undefined]);
});

test("final ASR alternative processing is capped", () => {
  const track = emptyTrack(1);
  const alternatives = ["x", "x", "x", "x", "x", "الحمد"];
  const result = readFinal(["الحمد"], track, alternatives);
  assert.equal(result.cursor, 0);
  assert.deepEqual(result.states, [undefined]);
});

test("malformed heard input is rejected even when the cursor is already at the end", () => {
  const result = alignFrom(["الحمد"], 1, null);
  assert.equal(result.cursor, 1);
  assert.deepEqual(result.cells, []);
  assert.equal(result.cost, 1e9);
});

test("malformed browser recognition entries are ignored without becoming words", () => {
  assert.deepEqual(readResults(null), []);
  const parsed = readResults([
    null,
    Object.assign([
      { transcript: 42, confidence: 1 },
      { transcript: "الحمد", confidence: 1.5 },
    ], { isFinal: true }),
  ]);
  assert.deepEqual(parsed[0], { alts: [], confidences: [], isFinal: false });
  assert.deepEqual(parsed[1], { alts: ["الحمد"], confidences: [undefined], isFinal: true });
});

test("malformed pending result objects hide the provisional overlay safely", () => {
  const speech = startSpeech(emptyTrack(1));
  speech.results = [null];
  assert.deepEqual(pendingWords(["الحمد"], speech), []);
});

test("sparse alternative arrays are rejected before provisional rendering", () => {
  const speech = startSpeech(emptyTrack(1));
  speech.results = [{ alts: new Array(1), confidences: [], isFinal: false }];
  assert.deepEqual(pendingWords(["الحمد"], speech), []);
});

test("malformed final result entries do not crash or advance the Quran cursor", () => {
  const track = emptyTrack(1);
  const event = takeSpeech(["الحمد"], track, startSpeech(track), [null]);
  assert.equal(event.track.cursor, 0);
  assert.deepEqual(event.track.states, [undefined]);
  assert.deepEqual(event.view.states, [undefined]);
});

test("session end skips malformed result entries and only commits valid final results", () => {
  const track = emptyTrack(1);
  const speech = {
    from: 0,
    done: 0,
    results: [null, { alts: ["الحمد"], confidences: [undefined], isFinal: true }],
  };
  const ended = endSpeech(["الحمد"], track, speech);
  assert.equal(ended.cursor, 1);
  assert.equal(ended.states[0], "ok");
});


test("excessive cumulative recognizer result lists are rejected before iteration", () => {
  let indexed = false;
  const list = {
    length: 8193,
    get 0() {
      indexed = true;
      throw new Error("oversized result list must not be iterated");
    },
  };
  assert.deepEqual(readResults(list), []);
  assert.equal(indexed, false);
});


test("a malformed cumulative result is skipped so a later valid final result can commit", () => {
  const expected = ["الحمد", "لله"];
  const track = emptyTrack(2);
  const event = takeSpeech(expected, track, startSpeech(track), [
    null,
    { alts: ["الحمد"], confidences: [undefined], isFinal: true },
  ]);
  assert.equal(event.speech.done, 2);
  assert.equal(event.track.cursor, 1);
  assert.equal(event.track.states[0], "ok");
  assert.equal(event.track.states[1], undefined);
});


test("browser recognition parsing skips oversized transcripts without retaining them", () => {
  const list = [Object.assign([
    { transcript: "ا".repeat(4097), confidence: 0.99 },
    { transcript: "الحمد", confidence: 0.8 },
  ], { isFinal: true })];
  const parsed = readResults(list);
  assert.deepEqual(parsed[0].alts, ["الحمد"]);
  assert.deepEqual(parsed[0].confidences, [0.8]);
});

test("browser recognition parsing enforces a cumulative retained-text budget", () => {
  const list = Array.from({ length: 4 }, (_, group) => Object.assign(
    Array.from({ length: 5 }, (_, index) => ({
      transcript: String.fromCharCode(0x627 + group * 5 + index).repeat(4096),
      confidence: 0.9,
    })),
    { isFinal: true },
  ));
  const parsed = readResults(list);
  assert.deepEqual(parsed.map(result => result.alts.length), [5, 5, 5, 1]);
  assert.equal(parsed.flatMap(result => result.alts).reduce((total, text) => total + text.length, 0), 65536);
});


test("recognizer callbacks are accepted only for the active session id", () => {
  assert.equal(isCurrentSpeechSession(12, 12), true);
  assert.equal(isCurrentSpeechSession(13, 12), false);
  assert.equal(isCurrentSpeechSession(null, 12), false);
  assert.equal(isCurrentSpeechSession(12, 12.5), false);
});

test("late speech events after teardown fail closed without applying recognizer results", () => {
  const expected = ["الحمد"];
  const track = emptyTrack(1);
  const event = takeSpeech(expected, track, null, [
    { alts: ["الحمد"], confidences: [undefined], isFinal: true },
  ]);
  assert.equal(event.track, track);
  assert.equal(event.speech.from, 0);
  assert.equal(event.speech.done, 0);
  assert.deepEqual(event.track.states, [undefined]);
  assert.deepEqual(event.view.states, [undefined]);
});

test("viewOf safely ignores a stale or missing speech session", () => {
  const track = emptyTrack(1);
  assert.equal(viewOf(["الحمد"], track, null), track);
  assert.equal(viewOf(["الحمد"], track, { from: 0, done: 0 }), track);
});


test("sparse heard-token arrays are rejected without throwing or advancing the Quran cursor", () => {
  const heard = new Array(1);
  const result = alignFrom(["الحمد"], 0, heard);
  assert.equal(result.cursor, 0);
  assert.deepEqual(result.cells, []);
  assert.equal(result.cost, 1e9);
});
