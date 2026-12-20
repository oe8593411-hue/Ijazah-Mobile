import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SURAHS } from "../src/quran/surahs";
import { usePreferences } from "../src/preferences";

const C={navy:"#071A33",cyan:"#35C7DE",bg:"#F4F8FC",ink:"#142A43",muted:"#788BA0",white:"#FFFFFF"};

type Ayah={surah:number;ayah:number;text:string};
type Corpus={source:string;edition:string;riwayah:string;script:string;version:string;sha256:string;ayahs:Ayah[]};

export default function SurahScreen(){
 const {t,rtl}=usePreferences();
 const s=useMemo(()=>makeStyles(rtl),[rtl]);
 const params=useLocalSearchParams<{number?:string}>();
 const number=Math.max(1,Math.min(114,Number(params.number)||1));
 const surah=SURAHS.find(x=>x.number===number) ?? SURAHS[0];
 const [corpus,setCorpus]=useState<Corpus|null>(null);
 const [error,setError]=useState("");
 
 useEffect(()=>{
   let active=true;
   import("../src/quran/verified-corpus.json").then((m)=>{
     if(active) setCorpus(m.default as Corpus);
   }).catch(()=>{ if(active) setError("quran.surah.corpusError"); });
   return ()=>{active=false};
 },[]);

 const ayahs=corpus?.ayahs.filter(x=>x.surah===number) ?? [];
 return <View style={s.root}>
  <View style={s.header}>
   <Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>{rtl ? "‹" : "›"}</Text></Pressable>
   <View style={s.headerCenter}><Text style={s.title}>{t("quran.surah.title", { name: surah.nameAr })}</Text><Text style={s.meta}>{t("quran.surah.meta", { riwaya: "حفص", count: surah.ayahCount })}</Text></View>
   <View style={s.badge}><Text style={s.badgeText}>{number}</Text></View>
  </View>
  <ScrollView style={s.body} contentContainerStyle={s.content}>
   <View style={s.source}><Text style={s.sourceTitle}>{t("quran.surah.sourceTitle")}</Text><Text style={s.sourceText}>{t("quran.surah.sourceText")}</Text></View>
   <Pressable style={s.listenSurah} onPress={()=>router.push({pathname:"/listen",params:{surah:String(number)}})}><Text style={s.listenSurahText}>{t("quran.surah.listen")}</Text></Pressable>
   <View style={s.recitationMode}>
    <Text style={s.recitationModeTitle}>{t("quran.surah.modeTitle")}</Text>
    <Pressable style={s.fullRecite} onPress={()=>router.push({pathname:"/recite",params:{surah:String(number),ayah:"1",scope:"surah"}})}>
     <Text style={s.fullReciteTitle}>{t("quran.surah.fullTitle")}</Text>
     <Text style={s.fullReciteSub}>{t("quran.surah.fullSub")}</Text>
    </Pressable>
    <Text style={s.recitationModeHint}>{t("quran.surah.modeHint")}</Text>
   </View>
   {!corpus && !error && <View style={s.loading}><Text style={s.loadingText}>{t("quran.surah.loading")}</Text></View>}
   {error && <View style={s.loading}><Text style={s.error}>{t(error)}</Text></View>}
   {ayahs.map((a)=><View key={a.ayah} style={s.ayah}>
      <View style={s.ayahNo}><Text style={s.ayahNoText}>{a.ayah}</Text></View>
      <Text style={s.ayahText}>{a.text}</Text>
      <Pressable style={s.recite} onPress={()=>router.push({pathname:"/recite",params:{surah:String(number),ayah:String(a.ayah)}})}>
       <Text style={s.reciteText}>{t("quran.surah.reciteAyah")}</Text>
      </Pressable>
   </View>)}
  </ScrollView>
 </View>
}

const makeStyles=(rtl:boolean)=>StyleSheet.create({
 root:{flex:1,backgroundColor:C.navy},header:{paddingTop:56,paddingHorizontal:18,paddingBottom:18,flexDirection:rtl?"row":"row-reverse",alignItems:"center"},back:{width:42,height:42,alignItems:"center",justifyContent:"center"},backText:{color:C.white,fontSize:34},headerCenter:{flex:1,alignItems:"center"},title:{color:C.white,fontSize:18,fontWeight:"900"},meta:{color:"#8EDFE7",fontSize:9,marginTop:4},badge:{width:38,height:38,borderRadius:13,backgroundColor:"#173451",alignItems:"center",justifyContent:"center"},badgeText:{color:"#B8F1F4",fontWeight:"900"},body:{backgroundColor:C.bg,borderTopLeftRadius:30,borderTopRightRadius:30},content:{padding:18,paddingBottom:45},listenSurah:{backgroundColor:C.navy,borderRadius:15,padding:14,marginTop:10,alignItems:"center"},listenSurahText:{color:C.white,fontWeight:"900",fontSize:12},recitationMode:{backgroundColor:C.white,borderRadius:18,padding:14,marginTop:12,borderWidth:1,borderColor:"#D5EDF5"},recitationModeTitle:{color:C.navy,fontSize:14,fontWeight:"900",textAlign:rtl?"right":"left",marginBottom:10},fullRecite:{backgroundColor:"#168DA5",borderRadius:14,padding:14,alignItems:"center"},fullReciteTitle:{color:C.white,fontSize:13,fontWeight:"900"},fullReciteSub:{color:"#DDF9FC",fontSize:10,marginTop:5},recitationModeHint:{color:C.muted,fontSize:10,lineHeight:17,textAlign:rtl?"right":"left",marginTop:10},source:{backgroundColor:"#E5F8FC",borderRadius:18,padding:14,borderWidth:1,borderColor:"#D5EDF5"},sourceTitle:{color:"#168DA5",fontWeight:"900",fontSize:12,textAlign:rtl?"right":"left"},sourceText:{color:"#52707D",fontSize:10,lineHeight:17,marginTop:4,textAlign:rtl?"right":"left"},loading:{backgroundColor:C.white,borderRadius:18,padding:22,marginTop:12,alignItems:"center"},loadingText:{color:C.muted,fontSize:11},error:{color:"#9A4B4B",fontSize:11,textAlign:"center"},ayah:{backgroundColor:C.white,borderRadius:20,padding:17,marginTop:12},ayahNo:{alignSelf:"flex-end",width:32,height:32,borderRadius:16,backgroundColor:"#E5F8FC",alignItems:"center",justifyContent:"center"},ayahNoText:{color:"#168DA5",fontWeight:"900",fontSize:11},ayahText:{color:C.ink,fontSize:25,lineHeight:48,textAlign:"right",marginTop:8},recite:{marginTop:12,backgroundColor:"#EAF7FC",borderRadius:13,padding:10,alignItems:"center"},reciteText:{color:"#168DA5",fontWeight:"800",fontSize:10}
});
