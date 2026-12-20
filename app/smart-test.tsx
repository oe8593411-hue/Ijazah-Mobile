import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { usePreferences } from "../src/preferences";

const C = { navy:"#071A33", cyan:"#35C7DE", bg:"#F4F8FC", ink:"#142A43", muted:"#788BA0", white:"#FFFFFF" };

type Preset={labelKey:string;startSurah:number;startAyah:number;endSurah:number;endAyah:number;descriptionKey:string};

const presets:Preset[]=[
 {labelKey:"progress.smart.preset.ayahs.label",startSurah:1,startAyah:1,endSurah:1,endAyah:7,descriptionKey:"progress.smart.preset.ayahs.desc"},
 {labelKey:"progress.smart.preset.surah.label",startSurah:1,startAyah:1,endSurah:1,endAyah:7,descriptionKey:"progress.smart.preset.surah.desc"},
 {labelKey:"progress.smart.preset.surahs.label",startSurah:1,startAyah:1,endSurah:3,endAyah:92,descriptionKey:"progress.smart.preset.surahs.desc"},
 {labelKey:"progress.smart.preset.juz.label",startSurah:1,startAyah:1,endSurah:2,endAyah:141,descriptionKey:"progress.smart.preset.juz.desc"},
 {labelKey:"progress.smart.preset.juzs.label",startSurah:1,startAyah:1,endSurah:5,endAyah:81,descriptionKey:"progress.smart.preset.juzs.desc"},
];

// Difficulty ids stay Arabic: smart-test-session.tsx matches them. They are internal values and are never displayed.
const difficulties=[{id:"سهل",labelKey:"progress.smart.difficulty.easy"},{id:"متوسط",labelKey:"progress.smart.difficulty.medium"},{id:"صعب",labelKey:"progress.smart.difficulty.hard"}];

export default function SmartTest(){
 const { t, rtl } = usePreferences();
 const s = useMemo(() => makeStyles(rtl), [rtl]);
 const [range,setRange]=useState(0);
 const [difficulty,setDifficulty]=useState("متوسط");
 const [count,setCount]=useState(10);
 const selected=presets[range];

 return <View style={s.root}>
  <StatusBar style="light"/>
  <View style={s.header}>
   <Pressable onPress={()=>router.back()}><Text style={s.back}>{rtl?"‹":"›"}</Text></Pressable>
   <View style={{flex:1,alignItems:"center"}}><Text style={s.title}>{t("progress.smart.title")}</Text><Text style={s.sub}>{t("progress.smart.subtitle")}</Text></View>
   <View style={s.premium}><Text style={s.premiumText}>{t("progress.smart.premium")}</Text></View>
  </View>
  <ScrollView style={s.body} contentContainerStyle={s.content}>
   <View style={s.hero}>
    <Text style={s.heroIcon}>🧠</Text><Text style={s.heroTitle}>{t("progress.smart.hero.title")}</Text>
    <Text style={s.heroText}>{t("progress.smart.hero.text")}</Text>
   </View>
   <Text style={s.section}>{t("progress.smart.range.section")}</Text>
   <View style={s.chips}>{presets.map((x,i)=><Pressable key={x.labelKey} onPress={()=>setRange(i)} style={[s.chip,range===i&&s.chipActive]}><Text style={[s.chipText,range===i&&s.chipTextActive]}>{t(x.labelKey)}</Text></Pressable>)}</View>
   <View style={s.card}>
    <Text style={s.cardTitle}>{t("progress.smart.selected.title")}</Text>
    <View style={s.rangeRow}><Box value={`${selected.startSurah}:${selected.startAyah}`} label={t("progress.smart.box.start")}/><Text style={s.arrow}>{rtl?"→":"←"}</Text><Box value={`${selected.endSurah}:${selected.endAyah}`} label={t("progress.smart.box.end")}/></View>
    <Text style={s.selectedText}>{t(selected.descriptionKey)}</Text>
    <Text style={s.hint}>{t("progress.smart.range.hint")}</Text>
   </View>
   <Text style={s.section}>{t("progress.smart.difficulty.section")}</Text>
   <View style={s.segment}>{difficulties.map(x=><Pressable key={x.id} onPress={()=>setDifficulty(x.id)} style={[s.segmentItem,difficulty===x.id&&s.segmentActive]}><Text style={[s.segmentText,difficulty===x.id&&s.segmentTextActive]}>{t(x.labelKey)}</Text></Pressable>)}</View>
   <View style={s.card}>
    <View style={s.countRow}><View><Text style={s.cardTitle}>{t("progress.smart.count.title")}</Text><Text style={s.hint}>{t("progress.smart.count.hint")}</Text></View><Text style={s.count}>{count}</Text></View>
    <View style={s.countButtons}><Pressable onPress={()=>setCount(Math.max(5,count-5))} style={s.countBtn}><Text style={s.countBtnText}>−</Text></Pressable><Pressable onPress={()=>setCount(Math.min(30,count+5))} style={s.countBtn}><Text style={s.countBtnText}>+</Text></Pressable></View>
   </View>
   <Text style={s.section}>{t("progress.smart.types.section")}</Text>
   {[
    ["▶","progress.smart.types.continue"],["↗","progress.smart.types.nextTwo"],["✦","progress.smart.types.random"]
   ].map(([icon,labelKey],i)=><View key={i} style={s.question}><View style={s.qIcon}><Text>{icon}</Text></View><View style={{flex:1}}><Text style={s.qTitle}>{t(labelKey)}</Text><Text style={s.qText}>{t("progress.smart.types.hint")}</Text></View></View>)}
   <View style={s.truth}><Text style={s.truthTitle}>🔐 {t("progress.smart.truth.title")}</Text><Text style={s.truthText}>{t("progress.smart.truth.text")}</Text></View>
   <Pressable style={s.start} onPress={()=>router.push({pathname:"/smart-test-session",params:{count:String(count),difficulty, startSurah:String(selected.startSurah),startAyah:String(selected.startAyah),endSurah:String(selected.endSurah),endAyah:String(selected.endAyah)}})}>
    <Text style={s.startText}>{t("progress.smart.start.title")}</Text><Text style={s.startSub}>{t("progress.smart.start.sub")}</Text>
   </Pressable>
  </ScrollView>
 </View>
}
function Box({value,label}:{value:string;label:string}){const { rtl } = usePreferences(); const s = useMemo(() => makeStyles(rtl), [rtl]); return <View style={s.box}><Text style={s.boxLabel}>{label}</Text><Text style={s.boxValue}>{value}</Text></View>}
const makeStyles=(rtl:boolean)=>StyleSheet.create({
 root:{flex:1,backgroundColor:C.navy},
 header:{paddingTop:56,paddingHorizontal:18,paddingBottom:18,flexDirection:rtl?"row":"row-reverse",alignItems:"center"},
 back:{color:C.white,fontSize:34},
 title:{color:C.white,fontSize:19,fontWeight:"900"},
 sub:{color:"#8EDFE7",fontSize:10,marginTop:3},
 premium:{borderRadius:9,borderWidth:1,borderColor:"#2B6474",paddingHorizontal:7,paddingVertical:5},
 premiumText:{color:"#B8F1F4",fontSize:8,fontWeight:"900"},
 body:{backgroundColor:C.bg,borderTopLeftRadius:30,borderTopRightRadius:30},
 content:{padding:20,paddingBottom:45},
 hero:{backgroundColor:C.navy,borderRadius:24,padding:20},
 heroIcon:{fontSize:28},
 heroTitle:{color:C.white,fontSize:19,fontWeight:"900",marginTop:10,textAlign:rtl?"right":"left"},
 heroText:{color:"#B5C7D8",fontSize:11,lineHeight:18,marginTop:7,textAlign:rtl?"right":"left"},
 section:{color:C.navy,fontSize:16,fontWeight:"900",marginTop:22,marginBottom:10,textAlign:rtl?"right":"left"},
 chips:{flexDirection:rtl?"row":"row-reverse",flexWrap:"wrap",gap:8},
 chip:{backgroundColor:C.white,borderRadius:14,paddingHorizontal:13,paddingVertical:10},
 chipActive:{backgroundColor:"#DDF7FA",borderWidth:1,borderColor:C.cyan},
 chipText:{color:C.muted,fontSize:11,fontWeight:"700"},
 chipTextActive:{color:"#168DA5"},
 card:{backgroundColor:C.white,borderRadius:20,padding:17,marginTop:14},
 cardTitle:{color:C.ink,fontSize:14,fontWeight:"900"},
 rangeRow:{flexDirection:rtl?"row":"row-reverse",alignItems:"center",justifyContent:"space-between",marginTop:13},
 box:{backgroundColor:"#F2F5F8",borderRadius:14,padding:12,width:"40%"},
 boxLabel:{color:C.muted,fontSize:9},
 boxValue:{color:C.navy,fontSize:18,fontWeight:"900",marginTop:3},
 arrow:{color:C.cyan,fontSize:20,fontWeight:"900"},
 selectedText:{color:C.ink,fontSize:11,fontWeight:"800",textAlign:rtl?"right":"left",marginTop:10},
 hint:{color:C.muted,fontSize:9,lineHeight:16,marginTop:8},
 segment:{flexDirection:rtl?"row":"row-reverse",backgroundColor:"#E8EDF2",padding:4,borderRadius:15},
 segmentItem:{flex:1,paddingVertical:10,alignItems:"center",borderRadius:11},
 segmentActive:{backgroundColor:C.white},
 segmentText:{color:C.muted,fontSize:11,fontWeight:"700"},
 segmentTextActive:{color:C.navy},
 countRow:{flexDirection:rtl?"row":"row-reverse",alignItems:"center",justifyContent:"space-between"},
 count:{fontSize:27,fontWeight:"900",color:C.cyan},
 countButtons:{flexDirection:rtl?"row":"row-reverse",gap:8,marginTop:12},
 countBtn:{width:38,height:34,borderRadius:10,backgroundColor:"#E5F8FC",alignItems:"center",justifyContent:"center"},
 countBtnText:{fontSize:20,color:"#168DA5"},
 question:{backgroundColor:C.white,borderRadius:18,padding:13,flexDirection:rtl?"row":"row-reverse",alignItems:"center",marginBottom:8},
 qIcon:{width:38,height:38,borderRadius:12,backgroundColor:"#E5F8FC",alignItems:"center",justifyContent:"center",...(rtl?{marginRight:12}:{marginLeft:12})},
 qTitle:{color:C.ink,fontSize:12,fontWeight:"900"},
 qText:{color:C.muted,fontSize:9,marginTop:3,lineHeight:15},
 truth:{backgroundColor:"#FFF8E6",borderRadius:18,padding:15,marginTop:14,borderWidth:1,borderColor:"#F4DFA4"},
 truthTitle:{color:"#8A6514",fontSize:12,fontWeight:"900"},
 truthText:{color:"#766341",fontSize:10,lineHeight:17,marginTop:5},
 start:{backgroundColor:C.cyan,borderRadius:19,padding:16,alignItems:"center",marginTop:18},
 startText:{color:C.navy,fontSize:16,fontWeight:"900"},
 startSub:{color:"#174C59",fontSize:9,marginTop:3}
});
