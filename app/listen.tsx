import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { router, useLocalSearchParams } from "expo-router";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { SURAHS } from "../src/quran/surahs";
import MUSHAF_PAGES from "../src/quran/mushaf-pages.json";
import { normalizeArabic } from "../src/recitation/matching";
import { usePreferences } from "../src/preferences";

const C = {
  bg: "#1F2023", bar: "#17181B", card: "#26292F", line: "#2E3136",
  ink: "#F4EFE3", muted: "#9AA0A6", gold: "#E0A93B", goldSoft: "rgba(224,169,59,0.16)",
  dark: "#1B1C1F", mask: "#34373E", cursor: "rgba(224,169,59,0.28)",
};
const QURAN_FONT = Platform.select({
  ios: "Geeza Pro",
  android: "serif",
  default: "'Amiri Quran', 'Amiri', 'Scheherazade New', serif",
});
const COLUMN_MAX = 540;

// Lines are filled like a mushaf: spare width goes into tatweels (kashida), which stretch letters instead of opening gaps.
const TATWEEL = "ـ";
const CONNECTS_LEFT = /[بتثجحخسشصضطظعغفقكلمنهيئ]/u;
const HARAKA = /[ً-ٰٟۖ-ۭ]/u;
const LETTER = /\p{L}/u;
const ALEF = /[اأإآٱ]/u;

// Places inside a word where a tatweel can sit: after a letter that joins the next one, past its harakat.
function joinPoints(text: string): number[] {
  const chars = Array.from(text);
  const points: number[] = [];
  chars.forEach((c, i) => {
    if (!CONNECTS_LEFT.test(c)) return;
    let j = i + 1;
    while (j < chars.length && HARAKA.test(chars[j])) j++;
    if (j >= chars.length || !LETTER.test(chars[j]) || chars[j] === "ء") return;
    if (c === "ل" && ALEF.test(chars[j])) return; // lam-alef stays one ligature
    points.push(j);
  });
  return points;
}

function stretchWord(text: string, count: number): string {
  const points = joinPoints(text);
  if (!points.length || count <= 0) return text;
  const at = new Map<number, number>();
  points.forEach((p, k) => at.set(p, Math.floor(count / points.length) + (k < count % points.length ? 1 : 0)));
  return Array.from(text).map((c, i) => TATWEEL.repeat(at.get(i) ?? 0) + c).join("");
}

// The basmala is shown above each surah, as in the mushaf, except At-Tawbah, which has none.
const BASMALA = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
const BASMALA_NORM = ["بسم", "الله", "الرحمان", "الرحيم"];

// The reciters offered for listening. Their audio comes from the same CDN as before, one ayah at a time.
const RECITERS = [
  { name: "مشاري العفاسي", id: "ar.alafasy" },
  { name: "محمود خليل الحصري", id: "ar.husary" },
  { name: "عبد الباسط عبد الصمد — مرتّل", id: "ar.abdulbasitmurattal" },
  { name: "ماهر المعيقلي", id: "ar.mahermuaiqly" },
  { name: "محمد صديق المنشاوي", id: "ar.minshawi" },
  { name: "عبد الرحمن السديس", id: "ar.abdurrahmaansudais" },
  { name: "سعود الشريم", id: "ar.saoodshuraym" },
  { name: "أبو بكر الشاطري", id: "ar.shaatree" },
];

// The CDN names each ayah file by its number in the whole Quran (1 to 6236).
function ayahAudioUrl(reciterId: string, ayahNumber: number) {
  return `https://cdn.islamic.network/quran/audio/128/${reciterId}/${ayahNumber}.mp3`;
}

// ---------- Screen ----------

export default function Listen() {
  const { t, rtl } = usePreferences();
  const s = useMemo(() => makeStyles(rtl), [rtl]);
  const params = useLocalSearchParams<{ surah?: string }>();
  const surahNumber = Math.max(1, Math.min(114, Number(params.surah) || 1));
  const surahName = SURAHS.find(x => x.number === surahNumber)?.nameAr || "";
  const { width: screenWidth } = useWindowDimensions();

  const [reciterId, setReciterId] = useState(RECITERS[0].id);
  const reciter = RECITERS.find(r => r.id === reciterId) ?? RECITERS[0];
  const [referenceText, setReferenceText] = useState("");
  const [ayahCount, setAyahCount] = useState(0);
  const [ayahBase, setAyahBase] = useState(0); // how many ayahs of the Quran come before this surah
  const [ready, setReady] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [cur, setCur] = useState(0); // the ayah being played or paused on; 0 before the start and after the end
  const [wantPlay, setWantPlay] = useState(false); // the reader asked for playback and has not paused: holds between two ayahs
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [colWidth, setColWidth] = useState(0);

  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const playing = wantPlay || status.playing;
  const sessionRef = useRef(0); // every action bumps it, so a clip that loads late cannot start after a pause or a change
  const loadedRef = useRef("");  // which clip the player holds now
  const scrollRef = useRef<ScrollView>(null);
  const columnTopRef = useRef(0);
  const lineTopRef = useRef<Record<number, number>>({});

  // Web only: load the Amiri Quran font (SIL OFL) for the mushaf text.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    if (document.getElementById("amiri-quran-font")) return;
    const link = document.createElement("link");
    link.id = "amiri-quran-font";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Amiri:wght@400;700&display=swap";
    document.head.appendChild(link);
  }, []);

  // The verified Hafs text of the whole surah, and where this surah starts in the Quran.
  useEffect(() => {
    import("../src/quran/verified-corpus.json").then((m) => {
      const corpus = m.default as { ayahs: { surah: number; ayah: number; text: string }[] };
      const hits = corpus.ayahs.filter(x => x.surah === surahNumber);
      if (!hits.length) return;
      setReferenceText(hits.map(x => x.text + ` ﴿${x.ayah}﴾`).join(" "));
      setAyahCount(hits.length);
      setAyahBase(corpus.ayahs.findIndex(x => x.surah === surahNumber));
      setReady(true);
    }).catch(() => setNotice(t("listen.notice.mushafFailed")));
  }, [surahNumber]);

  // A new surah starts from the top, with nothing playing.
  useEffect(() => {
    sessionRef.current++;
    try { player.pause(); } catch {}
    loadedRef.current = "";
    setCur(0);
    setWantPlay(false);
    setFinished(false);
    setLoading(false);
    setNotice("");
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [surahNumber]);

  const tokens = useMemo(() => referenceText.split(/\s+/u).filter(Boolean), [referenceText]);
  const wordInfo = useMemo(() => tokens.map(text => {
    const marker = /^﴿\d+﴾$/u.test(text);
    return {
      text,
      marker,
      num: marker ? text.replace(/[﴿﴾]/g, "") : "",
      norm: marker ? "" : normalizeArabic(text).replace(/ /g, ""),
    };
  }), [tokens]);

  // Which ayah each token belongs to (a marker closes its ayah).
  const ayahOfToken = useMemo(() => {
    let ayahNo = 1;
    return wordInfo.map(w => {
      const v = ayahNo;
      if (w.marker) ayahNo = Number(w.num) + 1;
      return v;
    });
  }, [wordInfo]);

  // Most surahs open with the basmala inside verse 1. It is shown once, as the header, and the verses flow after it.
  const hasBasmala = surahNumber !== 1 && surahNumber !== 9 && BASMALA_NORM.every((n, k) => wordInfo[k]?.norm === n);
  const headerEnd = surahNumber === 1 ? wordInfo.findIndex(w => w.marker) + 1 : hasBasmala ? BASMALA_NORM.length : 0;
  const showBasmala = surahNumber !== 9;

  const columnWidth = Math.min(screenWidth, COLUMN_MAX) - 40;
  // The width the column really has once laid out, so the lines fill exactly what is shown.
  const fitWidth = colWidth || columnWidth;

  // Measure each word with the mushaf font (web canvas) so the lines really fill the column.
  const [wordWidths, setWordWidths] = useState<number[] | null>(null);
  const [tatWidth, setTatWidth] = useState(0);
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined" || !wordInfo.length) return;
    let cancelled = false;
    const measure = () => {
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx || cancelled) return;
      ctx.font = `30px 'Amiri Quran', 'Amiri', serif`;
      setWordWidths(wordInfo.map(w => (w.marker ? 26 : ctx.measureText(w.text).width)));
      setTatWidth(ctx.measureText(TATWEEL).width);
    };
    const fonts = (document as any).fonts;
    if (fonts?.load) fonts.load(`30px 'Amiri Quran'`).then(measure, measure);
    else measure();
    return () => { cancelled = true; };
  }, [wordInfo]);

  // Break the surah into lines that fill the column, like a mushaf page. A new Madinah page always starts a new line.
  const { rows: lines, pageAt } = useMemo(() => {
    const gap = 8; // 4px margin on each side of a word
    const rows: number[][] = [];
    const pageAt: Record<number, number> = {}; // line index -> the mushaf page that line starts
    let row: number[] = [];
    let used = 0;
    let openPage = 0;
    wordInfo.forEach((w, i) => {
      if (i < headerEnd) return;
      const page = pageOfAyah(surahNumber, ayahOfToken[i]);
      const width = wordWidths ? wordWidths[i] : w.marker ? 26 : Math.max(1, w.norm.length) * 15;
      const wd = width + gap;
      const newPage = page !== openPage;
      if (row.length && (newPage || used + wd > fitWidth)) { rows.push(row); row = []; used = 0; }
      if (newPage) { pageAt[rows.length] = page; openPage = page; }
      row.push(i);
      used += wd;
    });
    if (row.length) rows.push(row);
    return { rows, pageAt };
  }, [wordInfo, wordWidths, fitWidth, headerEnd, ayahOfToken, surahNumber]);

  // Spare width in each line becomes tatweels. A line that would need more than 30% of its words' width is left
  // centred at normal size instead (like the last line of a page), so no word is stretched out of shape.
  const stretched = useMemo(() => {
    const words = new Map<number, string>();
    const centred = new Set<number>();
    if (!wordWidths || !tatWidth) return { words, centred };
    lines.forEach((line, li) => {
      const used = line.reduce((sum, i) => sum + wordWidths[i] + 8, 0);
      const spare = fitWidth - used;
      if (spare <= 0) return;
      const cands = line.filter(i => !wordInfo[i].marker && joinPoints(wordInfo[i].text).length > 0);
      const capacity = cands.reduce((sum, i) => sum + wordWidths[i], 0) * 0.3;
      if (spare > capacity) { centred.add(li); return; }
      let left = Math.floor(spare / tatWidth);
      const count = new Map<number, number>();
      while (left > 0 && cands.length) {
        for (const i of cands) {
          if (left <= 0) break;
          count.set(i, (count.get(i) ?? 0) + 1);
          left--;
        }
      }
      count.forEach((n, i) => words.set(i, stretchWord(wordInfo[i].text, n)));
    });
    return { words, centred };
  }, [lines, wordWidths, tatWidth, fitWidth, wordInfo]);

  // ---------- Playback: one clip per ayah, so the ayah that is playing is known exactly ----------

  const clipKey = (rid: string, ayah: number) => `${surahNumber}:${rid}:${ayah}`;

  async function playFrom(ayah: number, rid: string = reciterId) {
    const session = ++sessionRef.current;
    loadedRef.current = "";
    setCur(ayah);
    setFinished(false);
    setNotice("");
    setWantPlay(true);
    setLoading(true);
    try {
      await player.replace({ uri: ayahAudioUrl(rid, ayahBase + ayah) });
      if (session !== sessionRef.current) return;
      player.play();
      loadedRef.current = clipKey(rid, ayah);
    } catch {
      if (session === sessionRef.current) {
        setWantPlay(false);
        setNotice(t("listen.notice.ayahFailed"));
      }
    } finally {
      if (session === sessionRef.current) setLoading(false);
    }
  }

  // One ayah's clip has ended: go on to the next ayah, or end the surah after the last one.
  const onClipEnd = useRef<() => void>(() => {});
  onClipEnd.current = () => {
    if (cur > 0 && cur < ayahCount) { void playFrom(cur + 1); return; }
    loadedRef.current = "";
    setCur(0);
    setWantPlay(false);
    setFinished(true);
  };
  useEffect(() => {
    if (status.didJustFinish) onClipEnd.current();
  }, [status.didJustFinish]);

  function togglePlay() {
    if (loading) { // a tap while a clip is still loading stops it
      sessionRef.current++;
      setLoading(false);
      setWantPlay(false);
      try { player.pause(); } catch {}
      return;
    }
    if (playing) { setWantPlay(false); player.pause(); return; }
    if (cur > 0 && loadedRef.current === clipKey(reciterId, cur)) { setWantPlay(true); player.play(); return; }
    void playFrom(cur > 0 ? cur : 1);
  }

  function restart() {
    void playFrom(1);
  }

  function chooseReciter(id: string) {
    if (id === reciterId) return;
    const wasOn = playing || loading;
    sessionRef.current++;
    try { player.pause(); } catch {}
    loadedRef.current = "";
    setLoading(false);
    setWantPlay(false);
    setReciterId(id);
    if (wasOn && cur > 0) void playFrom(cur, id); // carry on from the same ayah with the new reciter
  }

  function openSurahs() {
    sessionRef.current++;
    try { player.pause(); } catch {}
    setLoading(false);
    setWantPlay(false);
    router.push({ pathname: "/surahs", params: { current: String(surahNumber), target: "listen" } });
  }

  function goSurah(n: number) {
    router.replace({ pathname: "/listen", params: { surah: String(n) } });
  }

  // ---------- Highlight: the ayah being played, kept in view ----------

  const activeLine = useMemo(
    () => (cur > 1 ? lines.findIndex(line => line.some(i => ayahOfToken[i] === cur && !wordInfo[i].marker)) : -1),
    [lines, cur, ayahOfToken, wordInfo]
  );
  useEffect(() => {
    if (!playing) return;
    if (cur <= 1) { scrollRef.current?.scrollTo({ y: 0, animated: true }); return; }
    const top = lineTopRef.current[activeLine];
    if (top === undefined) return;
    scrollRef.current?.scrollTo({ y: Math.max(0, columnTopRef.current + top - 120), animated: true });
  }, [cur, activeLine, playing]);

  // One word of the verses (or of the header), lit while its ayah is the one playing.
  const renderWord = (i: number) => {
    const info = wordInfo[i];
    const active = cur > 0 && ayahOfToken[i] === cur;
    if (info.marker) return <AyahMark key={i} num={info.num} active={active} />;
    const shown = stretched.words.get(i) ?? info.text;
    return <Text key={i} style={[s.word, hidden && s.masked, active && s.active]}>{shown}</Text>;
  };

  const fraction = status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0;
  const progress = finished ? 1 : ayahCount && cur > 0 ? Math.min(1, (cur - 1 + fraction) / ayahCount) : 0;

  let statusText = t("listen.status.start", { name: surahName });
  if (loading) statusText = t("listen.status.loading", { ayah: cur });
  else if (playing) statusText = t("listen.status.playing", { ayah: cur, total: ayahCount, reciter: reciter.name });
  else if (finished) statusText = t("listen.status.finished");
  else if (cur > 0) statusText = t("listen.status.paused", { ayah: cur });

  return (
    <View style={s.root}>
      <StatusBar style="light" />

      <View style={s.topBar}>
        <Pressable onPress={() => router.back()} style={s.backButton}><Text style={s.back}>{rtl ? "›" : "‹"}</Text></Pressable>
        <View style={s.titleBlock}>
          <Text style={s.title} numberOfLines={1}>{surahName ? t("listen.title.surah", { name: surahName }) : t("listen.title.default")}</Text>
          <Text style={s.subtitle}>حفص عن عاصم</Text>
        </View>
        <View style={s.segment}>
          <Pressable onPress={() => setHidden(false)} style={[s.segItem, !hidden && s.segActive]}>
            <Text style={[s.segText, !hidden && s.segTextActive]}>{t("listen.segment.ayahs")}</Text>
          </Pressable>
          <Pressable onPress={() => setHidden(true)} style={[s.segItem, hidden && s.segActive]}>
            <Text style={[s.segText, hidden && s.segTextActive]}>{t("listen.segment.hidden")}</Text>
          </Pressable>
        </View>
      </View>
      <View style={s.progressTrack}><View style={[s.progressFill, { width: `${progress * 100}%` }]} /></View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.readerBar} contentContainerStyle={s.readerChips}>
        {RECITERS.map(r => {
          const on = r.id === reciterId;
          return (
            <Pressable key={r.id} onPress={() => chooseReciter(r.id)} style={[s.chip, on && s.chipOn]}>
              <Text style={[s.chipText, on && s.chipTextOn]}>{r.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView ref={scrollRef} style={s.body} contentContainerStyle={s.content}>
        {ready ? (
          <View style={s.column} onLayout={e => { columnTopRef.current = e.nativeEvent.layout.y; setColWidth(e.nativeEvent.layout.width); }}>
            {showBasmala && (surahNumber === 1 || hasBasmala ? (
              <View style={[s.line, s.header, { justifyContent: "center" }]}>
                {wordInfo.slice(0, headerEnd).map((_, i) => renderWord(i))}
              </View>
            ) : (
              <Text style={s.basmala}>{BASMALA}</Text>
            ))}
            {lines.map((line, li) => (
              <View key={li} onLayout={e => { lineTopRef.current[li] = e.nativeEvent.layout.y; }}>
                {pageAt[li] !== undefined && <PageMark num={pageAt[li]} />}
                <View style={[s.line, stretched.centred.has(li) ? { justifyContent: "center" } : null]}>
                  {line.map(renderWord)}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text style={s.loading}>{t("listen.loading.mushaf")}</Text>
        )}

        {finished && (
          <View style={s.navRow}>
            {surahNumber > 1 && (
              <Pressable onPress={() => goSurah(surahNumber - 1)} style={s.navButton}>
                <Text style={s.navText}>{t("listen.nav.previous")}</Text>
              </Pressable>
            )}
            {surahNumber < 114 && (
              <Pressable onPress={() => goSurah(surahNumber + 1)} style={s.navButton}>
                <Text style={s.navText}>{t("listen.nav.next")}</Text>
              </Pressable>
            )}
          </View>
        )}
        <Text style={s.footnote}>
          {t("listen.footnote.source")}
        </Text>
      </ScrollView>

      <View style={s.footer}>
        {!!notice && <Text style={s.notice}>{notice}</Text>}
        <Text style={s.status}>{statusText}</Text>
        <View style={s.dock}>
          <View style={s.dockEnd}>
            <Pressable onPress={restart} disabled={!ready} style={[s.dockSide, !ready && s.disabled]}>
              <Text style={s.dockIcon}>↻</Text>
              <Text style={s.dockLabel}>{t("listen.dock.restart")}</Text>
            </Pressable>
          </View>

          <Pressable onPress={togglePlay} disabled={!ready} accessibilityLabel={playing ? t("listen.a11y.pause") : t("listen.a11y.play")} style={[s.play, !ready && s.disabled]}>
            {loading ? <ActivityIndicator color={C.dark} /> : <Text style={s.playIcon}>{playing ? "Ⅱ" : "▶"}</Text>}
          </Pressable>

          <View style={[s.dockEnd, { justifyContent: "flex-end" }]}>
            <Pressable onPress={openSurahs} style={s.dockSide}>
              <Text style={s.dockIcon}>📖</Text>
              <Text style={s.dockLabel}>{t("listen.dock.surah")}</Text>
            </Pressable>
            <Pressable onPress={() => setHidden(v => !v)} style={s.dockSide}>
              <Text style={s.dockIcon}>{hidden ? "👁" : "🙈"}</Text>
              <Text style={s.dockLabel}>{hidden ? t("listen.dock.show") : t("listen.dock.hide")}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

// The Madinah mushaf page of an ayah: the last page whose start is at or before it.
function pageOfAyah(surah: number, ayah: number): number {
  let page = 1;
  for (let p = 0; p < MUSHAF_PAGES.pages.length; p++) {
    const [ps, pa] = MUSHAF_PAGES.pages[p];
    if (ps > surah || (ps === surah && pa > ayah)) break;
    page = p + 1;
  }
  return page;
}

// Divider at the start of a mushaf page, with its number.
function PageMark({ num }: { num: number }) {
  const { t, rtl } = usePreferences();
  const s = useMemo(() => makeStyles(rtl), [rtl]);
  return (
    <View style={s.pageMark}>
      <Text style={s.pageNum}>{t("listen.page.number", { num })}</Text>
    </View>
  );
}

// The ayah number inside a gold ring, the way the mushaf marks the end of a verse.
function AyahMark({ num, active }: { num: string; active: boolean }) {
  const { rtl } = usePreferences();
  const s = useMemo(() => makeStyles(rtl), [rtl]);
  return (
    <View style={[s.ayahMark, active && s.ayahMarkActive]}>
      <View style={s.ayahRing}>
        <Text style={[s.ayahNum, active && s.ayahNumActive]}>{num}</Text>
      </View>
    </View>
  );
}

const makeStyles = (rtl: boolean) => StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  topBar: { paddingTop: Platform.OS === "web" ? 8 : 52, paddingHorizontal: 12, paddingBottom: 6, flexDirection: rtl ? "row" : "row-reverse", alignItems: "center", gap: 8, backgroundColor: C.bar },
  backButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  back: { color: C.gold, fontSize: 34, lineHeight: 36 },
  titleBlock: { flex: 1, alignItems: rtl ? "flex-start" : "flex-end" },
  title: { color: C.ink, fontSize: 17, fontWeight: "700" },
  subtitle: { color: C.muted, fontSize: 11, marginTop: 2 },
  segment: { flexDirection: rtl ? "row" : "row-reverse", backgroundColor: C.card, borderRadius: 20, padding: 3, borderWidth: 1, borderColor: C.line },
  segItem: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  segActive: { backgroundColor: C.gold },
  segText: { color: C.muted, fontSize: 12, fontWeight: "600" },
  segTextActive: { color: C.dark },
  progressTrack: { height: 3, backgroundColor: C.line },
  progressFill: { height: 3, backgroundColor: C.gold, alignSelf: rtl ? "flex-start" : "flex-end" },
  readerBar: { flexGrow: 0, backgroundColor: C.bar, borderBottomWidth: 1, borderBottomColor: C.line },
  readerChips: { paddingHorizontal: 12, paddingVertical: 8, gap: 8, flexDirection: rtl ? "row" : "row-reverse" },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  chipOn: { backgroundColor: C.gold, borderColor: C.gold },
  chipText: { color: C.muted, fontSize: 12, fontWeight: "600" },
  chipTextOn: { color: C.dark },
  body: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 250, alignItems: "center" },
  column: { width: "100%", maxWidth: COLUMN_MAX },
  line: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", flexWrap: "nowrap", marginBottom: 0 },
  word: { color: C.ink, fontFamily: QURAN_FONT, fontSize: 30, lineHeight: 46, marginHorizontal: 4, writingDirection: "rtl" },
  active: { backgroundColor: C.cursor, borderRadius: 6 },
  masked: { color: "transparent", backgroundColor: C.mask, borderRadius: 6 },
  ayahMark: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: C.gold, backgroundColor: C.goldSoft, alignItems: "center", justifyContent: "center", marginHorizontal: 4 },
  ayahMarkActive: { backgroundColor: C.gold },
  ayahRing: { width: 18, height: 18, borderRadius: 9, borderWidth: 0.8, borderColor: C.gold, alignItems: "center", justifyContent: "center" },
  ayahNum: { color: C.gold, fontSize: 10, fontWeight: "700", textAlign: "center" },
  ayahNumActive: { color: C.dark },
  pageMark: { alignItems: "center", marginTop: 18, marginBottom: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line },
  pageNum: { color: C.gold, fontSize: 12, fontWeight: "700" },
  header: { width: "100%", marginBottom: 14 },
  basmala: { width: "100%", color: C.ink, fontFamily: QURAN_FONT, fontSize: 30, lineHeight: 46, textAlign: "center", writingDirection: "rtl", marginBottom: 14 },
  loading: { textAlign: "center", color: C.muted, marginTop: 40 },
  navRow: { flexDirection: rtl ? "row" : "row-reverse", gap: 8, marginTop: 24, width: "100%", maxWidth: COLUMN_MAX },
  navButton: { flex: 1, backgroundColor: C.bar, borderRadius: 14, paddingVertical: 12, alignItems: "center", borderWidth: 1, borderColor: C.gold },
  navText: { color: C.gold, fontWeight: "700", fontSize: 13 },
  footnote: { color: C.muted, fontSize: 10, lineHeight: 17, textAlign: "center", marginTop: 20, maxWidth: COLUMN_MAX },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: 10, paddingBottom: 28, paddingHorizontal: 18, backgroundColor: C.bar, borderTopWidth: 1, borderTopColor: C.line },
  notice: { textAlign: "center", color: C.gold, fontSize: 11, lineHeight: 17, marginBottom: 6 },
  status: { textAlign: "center", fontWeight: "600", color: C.ink, fontSize: 13 },
  dock: { flexDirection: rtl ? "row" : "row-reverse", alignItems: "center", justifyContent: "space-between", marginTop: 12, backgroundColor: C.card, borderRadius: 40, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: C.line },
  dockSide: { alignItems: "center", gap: 2, paddingHorizontal: 6 },
  dockEnd: { flex: 1, flexDirection: rtl ? "row" : "row-reverse", alignItems: "center" },
  dockIcon: { fontSize: 20, color: C.ink },
  dockLabel: { color: C.muted, fontSize: 11, fontWeight: "600" },
  play: { width: 84, height: 84, borderRadius: 42, backgroundColor: C.gold, alignItems: "center", justifyContent: "center", shadowColor: C.gold, shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 7 },
  playIcon: { fontSize: 30, color: C.dark, fontWeight: "700" },
  disabled: { opacity: 0.4 },
});
