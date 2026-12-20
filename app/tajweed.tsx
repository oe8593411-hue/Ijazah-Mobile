import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { usePreferences } from "../src/preferences";
import { StatusBar } from "expo-status-bar";

const lessons = [
  { titleKey: "quran.tajweed.nun.title", summaryKey: "quran.tajweed.nun.summary", detailKey: "quran.tajweed.nun.detail" },
  { titleKey: "quran.tajweed.meem.title", summaryKey: "quran.tajweed.meem.summary", detailKey: "quran.tajweed.meem.detail" },
  { titleKey: "quran.tajweed.madd.title", summaryKey: "quran.tajweed.madd.summary", detailKey: "quran.tajweed.madd.detail" },
  { titleKey: "quran.tajweed.qalqalah.title", summaryKey: "quran.tajweed.qalqalah.summary", detailKey: "quran.tajweed.qalqalah.detail" },
  { titleKey: "quran.tajweed.ghunna.title", summaryKey: "quran.tajweed.ghunna.summary", detailKey: "quran.tajweed.ghunna.detail" },
];

export default function TajweedGuide() {
  const { t, rtl } = usePreferences();
  const s = useMemo(() => makeStyles(rtl), [rtl]);
  return (
    <View style={s.root}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Pressable onPress={() => router.back()}><Text style={s.back}>{rtl ? "‹" : "›"}</Text></Pressable>
        <View style={s.headCopy}><Text style={s.title}>{t("quran.tajweed.title")}</Text><Text style={s.subtitle}>{t("quran.tajweed.subtitle")}</Text></View>
        <Text style={s.mark}>✦</Text>
      </View>
      <ScrollView style={s.body} contentContainerStyle={s.content}>
        <View style={s.notice}><Text style={s.noticeTitle}>{t("quran.tajweed.noticeTitle")}</Text><Text style={s.noticeText}>{t("quran.tajweed.noticeText")}</Text></View>
        {lessons.map((lesson, i) => (
          <View key={lesson.titleKey} style={s.card}>
            <View style={s.cardHead}><View style={s.num}><Text style={s.numText}>{i + 1}</Text></View><Text style={s.cardTitle}>{t(lesson.titleKey)}</Text></View>
            <Text style={s.summary}>{t(lesson.summaryKey)}</Text>
            <Text style={s.detail}>{t(lesson.detailKey)}</Text>
          </View>
        ))}
        <Pressable style={s.button} onPress={() => router.push("/recite")}><Text style={s.buttonText}>{t("quran.tajweed.toRecite")}</Text></Pressable>
      </ScrollView>
    </View>
  );
}

const makeStyles = (rtl: boolean) => StyleSheet.create({
  root:{flex:1,backgroundColor:"#071A33"},
  header:{paddingTop:56,paddingHorizontal:20,paddingBottom:18,flexDirection:rtl?"row":"row-reverse",alignItems:"center",gap:14},
  back:{color:"#FFFFFF",fontSize:34,width:30},
  headCopy:{flex:1,alignItems:"center"},
  title:{color:"#FFFFFF",fontSize:19,fontWeight:"900"},
  subtitle:{color:"#8EDFE7",fontSize:9,marginTop:4},
  mark:{color:"#35C7DE",fontSize:24},
  body:{backgroundColor:"#F4F8FC",borderTopLeftRadius:28,borderTopRightRadius:28},
  content:{padding:18,paddingBottom:40},
  notice:{backgroundColor:"#E5F8FC",borderRadius:18,padding:16,borderWidth:1,borderColor:"#D5EDF5",marginBottom:12},
  noticeTitle:{color:"#168DA5",fontSize:13,fontWeight:"900",textAlign:rtl?"right":"left"},
  noticeText:{color:"#52707D",fontSize:11,lineHeight:19,marginTop:6,textAlign:rtl?"right":"left"},
  card:{backgroundColor:"#FFFFFF",borderRadius:19,padding:17,marginBottom:11},
  cardHead:{flexDirection:rtl?"row":"row-reverse",alignItems:"center",gap:10},
  num:{width:32,height:32,borderRadius:11,backgroundColor:"#E5F8FC",alignItems:"center",justifyContent:"center"},
  numText:{color:"#168DA5",fontWeight:"900"},
  cardTitle:{flex:1,color:"#071A33",fontSize:14,fontWeight:"900",textAlign:rtl?"right":"left"},
  summary:{color:"#168DA5",fontSize:12,fontWeight:"800",textAlign:rtl?"right":"left",marginTop:12},
  detail:{color:"#6D7E90",fontSize:11,lineHeight:19,textAlign:rtl?"right":"left",marginTop:7},
  button:{backgroundColor:"#35C7DE",borderRadius:16,padding:16,alignItems:"center",marginTop:5},
  buttonText:{color:"#071A33",fontSize:14,fontWeight:"900"}
});
