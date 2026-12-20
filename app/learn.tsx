import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View, ScrollView } from "react-native";
import { router } from "expo-router";
import { usePreferences } from "../src/preferences";

const lessons = [
  { name: "core.learn.madd", sub: "core.learn.maddSub" },
  { name: "core.learn.ghunna", sub: "core.learn.ghunnaSub" },
  { name: "core.learn.ikhfa", sub: "core.learn.ikhfaSub" },
  { name: "core.learn.idgham", sub: "core.learn.idghamSub" },
];

export default function Learn() {
  const { t, rtl } = usePreferences();
  const s = useMemo(() => makeStyles(rtl), [rtl]);
  return (
    <View style={s.root}>
      <View style={s.head}>
        <Pressable onPress={() => router.back()}>
          <Text style={s.back}>{rtl ? "‹" : "›"}</Text>
        </Pressable>
        <Text style={s.title}>{t("core.learn.title")}</Text>
        <View style={{ width: 28 }} />
      </View>
      <ScrollView contentContainerStyle={s.body}>
        <Text style={s.intro}>{t("core.learn.intro")}</Text>
        {lessons.map((lesson) => (
          <View style={s.card} key={lesson.name}>
            <Text style={s.badge}>{t("core.learn.badge")}</Text>
            <Text style={s.name}>{t(lesson.name)}</Text>
            <Text style={s.sub}>{t(lesson.sub)}</Text>
            <Text style={s.start}>{t("core.learn.start")}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const makeStyles = (rtl: boolean) => StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F4F8FC" },
  head: { paddingTop: 58, paddingHorizontal: 20, paddingBottom: 18, backgroundColor: "#071A33", flexDirection: rtl ? "row" : "row-reverse", justifyContent: "space-between", alignItems: "center" },
  back: { color: "#fff", fontSize: 34 },
  title: { color: "#fff", fontSize: 19, fontWeight: "800" },
  body: { padding: 20 },
  intro: { textAlign: rtl ? "right" : "left", color: "#788BA0", marginBottom: 16 },
  card: { backgroundColor: "#fff", borderRadius: 22, padding: 20, marginBottom: 12 },
  badge: { alignSelf: rtl ? "flex-end" : "flex-start", color: "#168DA5", fontSize: 11, fontWeight: "800" },
  name: { textAlign: rtl ? "right" : "left", color: "#071A33", fontSize: 20, fontWeight: "800", marginTop: 7 },
  sub: { textAlign: rtl ? "right" : "left", color: "#788BA0", marginTop: 5 },
  start: { color: "#168DA5", fontWeight: "800", marginTop: 16, textAlign: rtl ? "right" : "left" },
});
