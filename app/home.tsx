import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable, Image, useWindowDimensions } from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { usePreferences } from "../src/preferences";

const C = {
  ink: "#142A43",
  green: "#35C7DE",
  greenDeep: "#071A33",
  mint: "#E5F8FC",
  mint2: "#F1F7FB",
  gold: "#D5AA53",
  paper: "#F4F8FC",
  white: "#FFFFFF",
  muted: "#788BA0",
  line: "#E0EAF2",
  purple: "#4F9BB5",
  blue: "#35AFC7",
};

export default function Home() {
  const { t, rtl, dark } = usePreferences();
  const s = useMemo(() => makeStyles(rtl), [rtl]);
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  const bg = dark ? "#0D2A3D" : C.paper;
  const surface = dark ? "#102B49" : C.white;
  const text = dark ? "#F3FAFD" : C.ink;
  const muted = dark ? "#A8D8EF" : C.muted;

  return (
    <View style={[s.root, { backgroundColor: bg }]}>
      <StatusBar style={dark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={[s.content, wide && s.wideContent]}>
        <View style={s.header}>
          <View style={s.brand}>
            <Image source={require("../Ijazah profile picture.jpeg")} style={s.logoImage} resizeMode="contain" accessibilityLabel={t("core.logo.label")} />
            <View>
              <Text style={[s.brandName, { color: text }]}>{t("core.home.brandName")}</Text>
              <Text style={[s.brandSub, { color: muted }]}>{t("core.home.brandSub")}</Text>
            </View>
          </View>
        </View>

        <View style={[s.welcomeRow, wide && s.welcomeWide]}>
          <View style={s.welcomeCopy}>
            <Text style={[s.eyebrow, { color: C.green }]}>{t("core.home.eyebrow")}</Text>
            <Text style={[s.greeting, { color: text }]}>{t("core.home.greeting")}</Text>
            <Text style={[s.intro, { color: muted }]}>{t("core.home.intro")}</Text>
          </View>
          <View style={[s.ornament, wide && s.ornamentWide]}>
            <View style={s.orbitOne} />
            <View style={s.orbitTwo} />
            <Text style={s.bookEmoji}>📖</Text>
            <View style={s.sparkle}><Text style={s.sparkleText}>✦</Text></View>
          </View>
        </View>

        <View style={[s.streakPanel, { backgroundColor: dark ? "#102B49" : "#FFFFFF", borderColor: dark ? "#245C7B" : "#E0EAF2" }]}>
          <View style={s.streakHead}>
            <View style={s.streakBadge}><Text style={s.streakBadgeText}>✦</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={[s.streakTitle, { color: text }]}>{t("core.home.streakTitle")}</Text>
              <Text style={[s.streakSubtitle, { color: muted }]}>{t("core.home.streakSubtitle")}</Text>
            </View>
            <View style={s.streakCount}><Text style={s.streakCountNum}>١</Text><Text style={s.streakCountLabel}>{t("core.home.session")}</Text></View>
          </View>
          <View style={s.streakTrack}><View style={s.streakTrackFill} /></View>
          <View style={s.streakFoot}><Text style={[s.streakFootText, { color: muted }]}>{t("core.home.streakFoot")}</Text><Text style={s.streakFootMark}>بِسْمِ اللَّهِ</Text></View>
        </View>

        <View style={[s.mainGrid, wide && s.mainGridWide]}>
          <View style={[s.primaryColumn, wide && { flex: 1.2 }]}>
            <View style={s.hero}>
              <View style={s.heroTop}>
                <View style={s.livePill}><View style={s.liveDot} /><Text style={s.liveText}>{t("core.home.todayWird")}</Text></View>
                <Text style={s.heroDecoration}>✧</Text>
              </View>
              <Text style={s.heroTitle}>{t("core.home.heroTitle")}</Text>
              <Text style={s.heroSub}>{t("core.home.heroSub")}</Text>
              <View style={s.heroBottom}>
                <View style={s.progressWrap}>
                  <View style={s.progressTrack}><View style={s.progressFill} /></View>
                  <Text style={s.progressLabel}>{t("core.home.progressLabel")}</Text>
                </View>
                <View style={s.heroActions}>
                  <Pressable style={s.primaryButton} onPress={() => router.push("/journey")}><Text style={s.primaryButtonText}>{t("core.home.startJourney")}</Text></Pressable>
                  <Pressable style={s.listenButton} onPress={() => router.push("/listen")}><Text style={s.listenButtonText}>{t("core.home.listenQuran")}</Text></Pressable>
                </View>
              </View>
              <View style={s.heroGlow} />
            </View>

            <View style={s.sectionHeader}>
              <Text style={[s.sectionTitle, { color: text }]}>{t("core.home.dailySpace")}</Text>
              <Text style={[s.sectionHint, { color: muted }]}>{t("core.home.chooseWhere")}</Text>
            </View>
            <View style={s.actionGrid}>
              <Action title={t("core.quran.holy")} sub={t("core.home.quranSub")} icon="۞" tone="green" route="/quran" surface={surface} text={text} muted={muted} />
              <Action title={t("core.home.review")} sub={t("core.home.reviewSub")} icon="↻" tone="purple" route="/smart-test" surface={surface} text={text} muted={muted} />
              <Action title={t("core.home.tajweed")} sub={t("core.home.tajweedSub")} icon="✧" tone="gold" route="/tajweed" surface={surface} text={text} muted={muted} />
              <Action title={t("core.home.progress")} sub={t("core.home.progressSub")} icon="◔" tone="blue" route="/progress" surface={surface} text={text} muted={muted} />
            </View>
          </View>

          <View style={[s.sideColumn, wide && { flex: 0.8 }]}>
            <View style={[s.dailyCard, { backgroundColor: surface, borderColor: dark ? "#245C7B" : C.line }]}>
              <View style={s.dailyHeader}><Text style={s.dailyIcon}>☀</Text><Text style={[s.dailyTitle, { color: text }]}>{t("core.home.dailyTitle")}</Text></View>
              <Text style={[s.dailyArabic, { color: text }]}>{t("core.home.verse")}</Text>
              <Text style={[s.dailyRef, { color: muted }]}>{t("core.home.verseRef")}</Text>
              <View style={s.goldLine} />
              <Text style={[s.dailyNote, { color: muted }]}>{t("core.home.verseNote")}</Text>
            </View>

            <Pressable style={s.premium} onPress={() => router.push("/premium")}>
              <View style={s.premiumTop}><Text style={s.premiumCrown}>♛</Text><Text style={s.premiumLabel}>{t("core.premium.label")}</Text></View>
              <Text style={s.premiumTitle}>{t("core.home.premiumTitle")}</Text>
              <Text style={s.premiumSub}>{t("core.home.premiumSub")}</Text>
              <View style={s.premiumLink}><Text style={s.premiumLinkText}>{t("core.home.premiumLink")}</Text></View>
            </Pressable>

            <View style={[s.trustCard, { backgroundColor: dark ? "#102746" : C.mint2 }]}>
              <Text style={s.trustIcon}>✓</Text>
              <View style={{ flex: 1 }}>
                <Text style={[s.trustTitle, { color: text }]}>{t("core.home.trustTitle")}</Text>
                <Text style={[s.trustSub, { color: muted }]}>{t("core.home.trustSub")}</Text>
              </View>
            </View>
          </View>
        </View>
        <Text style={[s.footer, { color: muted }]}>{t("core.home.footer")}</Text>
      </ScrollView>
    </View>
  );
}

function Action({ title, sub, icon, tone, route, surface, text, muted }: {
  title: string; sub: string; icon: string; tone: "green" | "purple" | "gold" | "blue";
  route: "/quran" | "/smart-test" | "/tajweed" | "/progress";
  surface: string; text: string; muted: string;
}) {
  const { rtl } = usePreferences();
  const s = useMemo(() => makeStyles(rtl), [rtl]);
  const tones = { green: "#35C7DE", purple: "#4F9BB5", gold: "#B78A37", blue: "#D5AA53" };
  const pale = { green: "#EAF7FC", purple: "#E5F8FC", gold: "#EAF7FC", blue: "#EAF7FC" };
  return (
    <Pressable style={[s.actionCard, { backgroundColor: surface, borderColor: "#E0EAF2" }]} onPress={() => router.push(route)}>
      <View style={[s.actionIconBox, { backgroundColor: pale[tone] }]}><Text style={[s.actionIcon, { color: tones[tone] }]}>{icon}</Text></View>
      <Text style={[s.actionTitle, { color: text }]}>{title}</Text>
      <Text style={[s.actionSub, { color: muted }]}>{sub}</Text>
      <Text style={[s.actionArrow, { color: tones[tone] }]}>{rtl ? "↗" : "↖"}</Text>
    </Pressable>
  );
}

const makeStyles = (rtl: boolean) => StyleSheet.create({
  root: { flex: 1 },
  streakPanel: { borderRadius: 22, padding: 17, marginBottom: 22, borderWidth: 1, shadowColor: "#071A33", shadowOpacity: 0.04, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } },
  streakHead: { flexDirection: rtl ? "row" : "row-reverse", alignItems: "center", gap: 11 },
  streakBadge: { width: 42, height: 42, borderRadius: 15, backgroundColor: "#F4EBD7", alignItems: "center", justifyContent: "center" },
  streakBadgeText: { color: "#A57A2C", fontSize: 22, fontWeight: "900" },
  streakTitle: { fontSize: 13, fontWeight: "900", textAlign: rtl ? "right" : "left" },
  streakSubtitle: { fontSize: 10, marginTop: 4, textAlign: rtl ? "right" : "left" },
  streakCount: { minWidth: 52, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 13, backgroundColor: "#E5F8FC", alignItems: "center" },
  streakCountNum: { color: "#168DA5", fontSize: 18, fontWeight: "900" },
  streakCountLabel: { color: "#5C9CC2", fontSize: 8, fontWeight: "800", marginTop: 1 },
  streakTrack: { height: 6, backgroundColor: "#DCEEF6", borderRadius: 8, overflow: "hidden", marginTop: 16 },
  streakTrackFill: { width: "18%", height: 6, borderRadius: 8, backgroundColor: "#D5AA53", alignSelf: rtl ? undefined : "flex-end" },
  streakFoot: { flexDirection: rtl ? "row" : "row-reverse", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 10 },
  streakFootText: { fontSize: 10, textAlign: rtl ? "right" : "left", flex: 1 },
  streakFootMark: { color: "#A57A2C", fontSize: 10, fontWeight: "900" },
  content: { paddingHorizontal: 20, paddingTop: 26, paddingBottom: 40, maxWidth: 1120, width: "100%", alignSelf: "center" },
  wideContent: { paddingHorizontal: 34, paddingTop: 30 },
  header: { flexDirection: rtl ? "row" : "row-reverse", justifyContent: "space-between", alignItems: "center", marginBottom: 28 },
  brand: { flexDirection: rtl ? "row" : "row-reverse", alignItems: "center", gap: 11 },
  logoImage: { width: 52, height: 52 },
  logo: { width: 47, height: 47, borderRadius: 16, backgroundColor: C.green, alignItems: "center", justifyContent: "center", shadowColor: C.greenDeep, shadowOpacity: 0.16, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } },
  logoMark: { color: "#FFFFFF", fontSize: 27, fontWeight: "900" },
  logoBook: { position: "absolute", bottom: 8, width: 25, height: 7, borderTopWidth: 2, borderColor: "#B7E8F6", transform: [{ rotate: "-8deg" }] },
  brandName: { fontSize: 21, fontWeight: "900", textAlign: rtl ? "right" : "left" },
  brandSub: { fontSize: 10, marginTop: 2, textAlign: rtl ? "right" : "left" },
  controls: { flexDirection: rtl ? "row" : "row-reverse", alignItems: "center", gap: 7 },
  control: { height: 39, minWidth: 39, paddingHorizontal: 9, borderRadius: 13, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  controlText: { color: C.ink, fontSize: 12, fontWeight: "900" },
  avatar: { width: 39, height: 39, borderRadius: 14, backgroundColor: C.mint, alignItems: "center", justifyContent: "center", ...(rtl ? { marginLeft: 2 } : { marginRight: 2 }) },
  avatarText: { color: C.green, fontWeight: "900", fontSize: 16 },
  welcomeRow: { flexDirection: rtl ? "row" : "row-reverse", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 24, minHeight: 118 },
  welcomeWide: { paddingHorizontal: 6, minHeight: 150 },
  welcomeCopy: { flex: 1, alignItems: rtl ? "flex-end" : "flex-start" },
  eyebrow: { fontSize: 10, fontWeight: "900", letterSpacing: 1.5, marginBottom: 7 },
  greeting: { fontSize: 27, fontWeight: "900", textAlign: rtl ? "right" : "left" },
  intro: { fontSize: 12, lineHeight: 20, textAlign: rtl ? "right" : "left", marginTop: 6 },
  ornament: { width: 102, height: 102, borderRadius: 34, backgroundColor: C.mint, alignItems: "center", justifyContent: "center", overflow: "hidden", transform: [{ rotate: "-5deg" }] },
  ornamentWide: { width: 128, height: 128, borderRadius: 42 },
  orbitOne: { position: "absolute", width: 92, height: 92, borderWidth: 1, borderColor: "#7ABED8", borderRadius: 28, transform: [{ rotate: "35deg" }] },
  orbitTwo: { position: "absolute", width: 67, height: 67, borderWidth: 1, borderColor: "#B7E8F6", borderRadius: 23, transform: [{ rotate: "55deg" }] },
  bookEmoji: { fontSize: 39 },
  sparkle: { position: "absolute", top: 9, ...(rtl ? { right: 10 } : { left: 10 }), width: 24, height: 24, borderRadius: 12, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" },
  sparkleText: { color: "#FFFFFF", fontSize: 14 },
  mainGrid: { gap: 22 },
  mainGridWide: { flexDirection: rtl ? "row" : "row-reverse", alignItems: "flex-start", gap: 24 },
  primaryColumn: { flex: 1 },
  sideColumn: { gap: 14, marginTop: 0 },
  hero: { backgroundColor: C.greenDeep, borderRadius: 28, padding: 23, minHeight: 255, overflow: "hidden", borderWidth: 1, borderColor: "#246A8C" },
  heroTop: { flexDirection: rtl ? "row" : "row-reverse", alignItems: "center", justifyContent: "space-between" },
  livePill: { flexDirection: rtl ? "row" : "row-reverse", alignItems: "center", gap: 7, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 20, backgroundColor: "#164B6A" },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#80D6F0" },
  liveText: { color: "#B7E8F6", fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  heroDecoration: { color: "#D5AA53", fontSize: 32 },
  heroTitle: { color: "#FFFFFF", fontSize: 25, lineHeight: 35, fontWeight: "900", textAlign: rtl ? "right" : "left", marginTop: 16, maxWidth: 430, alignSelf: rtl ? "flex-end" : "flex-start" },
  heroSub: { color: "#C5E4F1", fontSize: 12, lineHeight: 20, textAlign: rtl ? "right" : "left", marginTop: 8 },
  heroBottom: { marginTop: 20, gap: 14 },
  progressWrap: { gap: 8 },
  progressTrack: { height: 5, backgroundColor: "#246A8C", borderRadius: 5, overflow: "hidden" },
  progressFill: { width: "8%", height: 5, backgroundColor: "#D5AA53", borderRadius: 5, alignSelf: rtl ? undefined : "flex-end" },
  progressLabel: { color: "#B7D7E8", fontSize: 10, textAlign: rtl ? "right" : "left" },
  heroActions: { flexDirection: rtl ? "row" : "row-reverse", flexWrap: "wrap", gap: 9, justifyContent: "flex-end" },
  primaryButton: { backgroundColor: "#D5AA53", paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, alignSelf: "flex-end" },
  primaryButtonText: { color: "#071A33", fontSize: 12, fontWeight: "900" },
  listenButton: { borderColor: "#80D6F0", borderWidth: 1, paddingVertical: 12, paddingHorizontal: 15, borderRadius: 14, alignSelf: "flex-end" },
  listenButtonText: { color: "#E7F7FD", fontSize: 12, fontWeight: "900" },
  heroGlow: { position: "absolute", width: 180, height: 180, borderRadius: 90, backgroundColor: "#247CA5", opacity: 0.35, ...(rtl ? { right: -92 } : { left: -92 }), top: 54 },
  sectionHeader: { marginTop: 26, marginBottom: 13, gap: 4, alignItems: rtl ? "flex-end" : "flex-start" },
  sectionTitle: { fontSize: 18, fontWeight: "900" },
  sectionHint: { fontSize: 11 },
  actionGrid: { flexDirection: rtl ? "row" : "row-reverse", flexWrap: "wrap", gap: 12 },
  actionCard: { width: "48%", minHeight: 145, borderRadius: 21, padding: 15, borderWidth: 1, overflow: "hidden" },
  actionIconBox: { width: 43, height: 43, borderRadius: 15, alignItems: "center", justifyContent: "center", alignSelf: rtl ? "flex-end" : "flex-start" },
  actionIcon: { fontSize: 25, fontWeight: "700" },
  actionTitle: { fontSize: 13, fontWeight: "900", textAlign: rtl ? "right" : "left", marginTop: 11 },
  actionSub: { fontSize: 10, textAlign: rtl ? "right" : "left", marginTop: 5, lineHeight: 16 },
  actionArrow: { fontSize: 16, fontWeight: "900", position: "absolute", bottom: 13, ...(rtl ? { left: 14 } : { right: 14 }) },
  dailyCard: { borderRadius: 23, padding: 19, borderWidth: 1 },
  dailyHeader: { flexDirection: rtl ? "row" : "row-reverse", alignItems: "center", justifyContent: "flex-end", gap: 8 },
  dailyIcon: { color: C.gold, fontSize: 20 },
  dailyTitle: { fontSize: 15, fontWeight: "900" },
  dailyArabic: { fontSize: 21, fontWeight: "900", textAlign: "center", lineHeight: 38, marginTop: 18 },
  dailyRef: { fontSize: 10, textAlign: "center", marginTop: 7 },
  goldLine: { height: 1, backgroundColor: "#A8DDED", width: 54, alignSelf: "center", marginTop: 15 },
  dailyNote: { fontSize: 11, lineHeight: 19, textAlign: "center", marginTop: 13 },
  premium: { backgroundColor: "#071A33", borderRadius: 23, padding: 20, borderWidth: 1, borderColor: "#1A4B70" },
  premiumTop: { flexDirection: rtl ? "row" : "row-reverse", alignItems: "center", justifyContent: "space-between" },
  premiumCrown: { color: "#D5AA53", fontSize: 24 },
  premiumLabel: { color: "#D5AA53", fontSize: 9, fontWeight: "900", letterSpacing: 1.5 },
  premiumTitle: { color: "#FFFFFF", fontSize: 19, fontWeight: "900", textAlign: rtl ? "right" : "left", marginTop: 13, lineHeight: 28 },
  premiumSub: { color: "#D1E5EE", fontSize: 11, lineHeight: 18, textAlign: rtl ? "right" : "left", marginTop: 7 },
  premiumLink: { backgroundColor: "#D5AA53", borderRadius: 13, padding: 12, marginTop: 15, alignItems: "center" },
  premiumLinkText: { color: "#071A33", fontSize: 11, fontWeight: "900" },
  trustCard: { borderRadius: 18, padding: 15, flexDirection: rtl ? "row" : "row-reverse", alignItems: "center", gap: 12 },
  trustIcon: { width: 31, height: 31, borderRadius: 16, overflow: "hidden", textAlign: "center", textAlignVertical: "center", backgroundColor: "#E5F8FC", color: "#168DA5", fontWeight: "900", fontSize: 18, paddingTop: 4 },
  trustTitle: { fontSize: 12, fontWeight: "900", textAlign: rtl ? "right" : "left" },
  trustSub: { fontSize: 10, lineHeight: 16, textAlign: rtl ? "right" : "left", marginTop: 3 },
  footer: { fontSize: 10, textAlign: "center", marginTop: 28 }
});
