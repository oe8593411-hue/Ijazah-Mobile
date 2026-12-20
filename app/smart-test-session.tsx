import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { buildSmartTest, SmartTestQuestion } from "../src/memory/test";
import { usePreferences } from "../src/preferences";

type Ayah={surah:number;ayah:number;text:string};
type Corpus={ayahs:Ayah[]};
type Params={count?:string;difficulty?:string;startSurah?:string;startAyah?:string;endSurah?:string;endAyah?:string};

export default function SmartTestSession(){
 const { t, rtl } = usePreferences();
 const s = useMemo(() => makeStyles(rtl), [rtl]);
 const params=useLocalSearchParams<Params>();
 const count=Math.max(5,Math.min(30,Number(params.count)||10));
 const difficulty=(params.difficulty==="سهل"?"easy":params.difficulty==="صعب"?"hard":"medium") as "easy"|"medium"|"hard";
 const startSurah=Number(params.startSurah)||1,startAyah=Number(params.startAyah)||1,endSurah=Number(params.endSurah)||1,endAyah=Number(params.endAyah)||7;
 const [corpus,setCorpus]=useState<Corpus|null>(null),[index,setIndex]=useState(0),[started,setStarted]=useState(false),[done,setDone]=useState(false);
 useEffect(()=>{import("../src/quran/verified-corpus.json").then(m=>setCorpus(m.default as Corpus));},[]);
 const questions=useMemo<SmartTestQuestion[]>(()=>{
   if(!corpus) return [];
   const candidates=corpus.ayahs.filter(a=>(a.surah>startSurah || (a.surah===startSurah&&a.ayah>=startAyah)) && (a.surah<endSurah || (a.surah===endSurah&&a.ayah<=endAyah))).map(a=>({surah:a.surah,ayah:a.ayah,wordCount:a.text.trim().split(/\s+/).length}));
   return buildSmartTest(candidates,count,difficulty);
 },[corpus,count,difficulty,startSurah,startAyah,endSurah,endAyah]);
 const q=questions[index];
 function next(){if(index+1>=questions.length){setDone(true);return;}setIndex(x=>x+1);}
 if(!corpus) return <View style={s.root}><Text style={s.loading}>{t("progress.session.loading")}</Text></View>;
 if(!questions.length) return <View style={s.root}><Text style={s.loading}>{t("progress.session.empty")}</Text></View>;
 if(done) return <View style={s.root}><StatusBar style="light"/><View style={s.done}><Text style={s.doneIcon}>🏆</Text><Text style={s.doneTitle}>{t("progress.session.doneTitle")}</Text><Text style={s.doneText}>{t("progress.session.doneText",{count:questions.length})}</Text><Pressable style={s.primary} onPress={()=>router.replace("/smart-test")}><Text style={s.primaryText}>{t("progress.session.newTest")}</Text></Pressable></View></View>;
 return <View style={s.root}>
  <StatusBar style="light"/>
  <View style={s.header}><Pressable onPress={()=>router.back()}><Text style={s.back}>{rtl?"‹":"›"}</Text></Pressable><View style={{flex:1,alignItems:"center"}}><Text style={s.title}>{t("progress.session.title")}</Text><Text style={s.meta}>{t("progress.session.meta",{current:index+1,total:questions.length})}</Text></View><Text style={s.counter}>{Math.round(((index+1)/questions.length)*100)}%</Text></View>
  <ScrollView style={s.body} contentContainerStyle={s.content}>
   <View style={s.progress}><View style={[s.progressFill,{width:`${((index+1)/questions.length)*100}%`}]}/></View>
   <View style={s.card}>
    <Text style={s.type}>{q?.type==="continue"?t("progress.session.typeContinue"):t("progress.session.typeRandom")}</Text>
    <Text style={s.location}>{t("progress.session.location",{surah:String(q?.surah),ayah:String(q?.ayah)})}</Text>
    <Text style={s.prompt}>{q?.type==="random_start"?t("progress.session.promptRandom"):t("progress.session.promptDefault")}</Text>
    <View style={s.hidden}><Text style={s.hiddenTitle}>🔐 {t("progress.session.hiddenTitle")}</Text><Text style={s.hiddenText}>{t("progress.session.hiddenText")}</Text></View>
   </View>
   <View style={s.recordCard}>
    <Text style={s.mic}>🎙️</Text><Text style={s.recordTitle}>{t("progress.session.readyTitle")}</Text><Text style={s.recordText}>{t("progress.session.readyText")}</Text>
    <Pressable style={s.secondary} onPress={()=>router.push({pathname:"/recite",params:{surah:String(q?.surah),ayah:String(q?.ayah)}})}><Text style={s.secondaryText}>🎙️ {t("progress.session.openRecite")}</Text></Pressable>
   </View>
   {started && <View style={s.note}><Text style={s.noteText}>{t("progress.session.note")}</Text></View>}
   <Pressable style={s.primary} onPress={()=>{setStarted(true);next();}}><Text style={s.primaryText}>{index+1===questions.length?t("progress.session.finish"):t("progress.session.next")}</Text></Pressable>
  </ScrollView>
 </View>
}
const makeStyles=(rtl:boolean)=>StyleSheet.create({
 root:{flex:1,backgroundColor:"#071A33"},
 header:{paddingTop:56,paddingHorizontal:18,paddingBottom:18,flexDirection:rtl?"row":"row-reverse",alignItems:"center"},
 back:{color:"#fff",fontSize:34},
 title:{color:"#fff",fontSize:18,fontWeight:"900"},
 meta:{color:"#8EDFE7",fontSize:10,marginTop:3},
 counter:{color:"#B8F1F4",fontWeight:"900",fontSize:11},
 body:{backgroundColor:"#F4F8FC",borderTopLeftRadius:30,borderTopRightRadius:30},
 content:{padding:20,paddingBottom:45},
 progress:{height:7,backgroundColor:"#E0E7ED",borderRadius:7,overflow:"hidden"},
 progressFill:{height:7,backgroundColor:"#35C7DE",borderRadius:7},
 card:{backgroundColor:"#fff",borderRadius:24,padding:20,marginTop:16},
 type:{color:"#168DA5",fontSize:11,fontWeight:"900",textAlign:rtl?"right":"left"},
 location:{color:"#071A33",fontSize:14,fontWeight:"900",textAlign:rtl?"right":"left",marginTop:7},
 prompt:{color:"#142A43",fontSize:21,fontWeight:"900",lineHeight:32,textAlign:rtl?"right":"left",marginTop:20},
 hidden:{backgroundColor:"#EAF7FC",borderRadius:16,padding:13,marginTop:20},
 hiddenTitle:{color:"#168DA5",fontSize:11,fontWeight:"900",textAlign:rtl?"right":"left"},
 hiddenText:{color:"#6F8795",fontSize:10,textAlign:rtl?"right":"left",marginTop:4},
 recordCard:{backgroundColor:"#fff",borderRadius:24,padding:20,marginTop:12,alignItems:"center"},
 mic:{fontSize:34},
 recordTitle:{color:"#071A33",fontSize:17,fontWeight:"900",marginTop:8},
 recordText:{color:"#788BA0",fontSize:10,lineHeight:17,textAlign:"center",marginTop:6},
 secondary:{marginTop:15,borderRadius:15,backgroundColor:"#E5F8FC",paddingVertical:13,paddingHorizontal:22},
 secondaryText:{color:"#168DA5",fontWeight:"900"},
 primary:{backgroundColor:"#35C7DE",borderRadius:18,padding:16,alignItems:"center",marginTop:16},
 primaryText:{color:"#071A33",fontSize:15,fontWeight:"900"},
 note:{backgroundColor:"#FFF8E6",borderRadius:15,padding:12,marginTop:12},
 noteText:{color:"#766341",fontSize:10,textAlign:"center"},
 loading:{color:"#fff",textAlign:"center",marginTop:160,fontSize:14},
 done:{flex:1,alignItems:"center",justifyContent:"center",padding:28},
 doneIcon:{fontSize:54},
 doneTitle:{color:"#fff",fontSize:25,fontWeight:"900",marginTop:15},
 doneText:{color:"#B5C7D8",fontSize:12,lineHeight:20,textAlign:"center",marginTop:10},
});
