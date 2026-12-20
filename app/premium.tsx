import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { usePreferences } from "../src/preferences";

const C={navy:"#071A33",navy2:"#102746",cyan:"#35C7DE",bg:"#F4F8FC",ink:"#142A43",muted:"#788BA0",white:"#FFFFFF",gold:"#F5D27A"};

const features=[
 {icon:"🎯",title:"core.premium.f1.title",desc:"core.premium.f1.desc"},
 {icon:"🧠",title:"core.premium.f2.title",desc:"core.premium.f2.desc"},
 {icon:"🎲",title:"core.premium.f3.title",desc:"core.premium.f3.desc"},
 {icon:"🎙️",title:"core.premium.f4.title",desc:"core.premium.f4.desc"},
];

export default function Premium(){
 const {t,rtl}=usePreferences();
 const s=useMemo(()=>makeStyles(rtl),[rtl]);
 return <View style={s.root}>
  <StatusBar style="light"/>
  <View style={s.header}>
   <Pressable onPress={()=>router.back()}><Text style={s.back}>{rtl ? "‹" : "›"}</Text></Pressable>
   <View style={{flex:1,alignItems:"center"}}><Text style={s.headerTitle}>{t("core.premium.title")}</Text><Text style={s.headerSub}>{t("core.premium.subtitle")}</Text></View>
   <Text style={s.crown}>♛</Text>
  </View>
  <ScrollView contentContainerStyle={s.content}>
   <View style={s.hero}>
    <View style={s.heroLabel}><Text style={s.labelText}>{t("core.premium.label")}</Text><Text style={s.spark}>✦</Text></View>
    <Text style={s.heroTitle}>{t("core.premium.heroTitle")}</Text>
    <Text style={s.heroText}>{t("core.premium.heroText")}</Text>
    <View style={s.priceBox}><Text style={s.price}>{t("core.premium.price")}</Text><Text style={s.priceSub}>{t("core.premium.priceSub")}</Text></View>
   </View>
   <Text style={s.section}>{t("core.premium.section")}</Text>
   {features.map(f=><View key={f.title} style={s.feature}><Text style={s.featureIcon}>{f.icon}</Text><View style={{flex:1}}><Text style={s.featureTitle}>{t(f.title)}</Text><Text style={s.featureDesc}>{t(f.desc)}</Text></View></View>)}
   <View style={s.statusCard}><Text style={s.statusTitle}>{t("core.premium.statusTitle")}</Text><Text style={s.statusText}>{t("core.premium.statusText")}</Text></View>
   <Pressable style={s.primary} onPress={()=>router.push("/smart-test")}><Text style={s.primaryText}>{t("core.premium.tryTest")}</Text></Pressable>
   <Pressable style={s.secondary} onPress={()=>router.push("/recite")}><Text style={s.secondaryText}>{t("core.premium.recite")}</Text></Pressable>
   <Text style={s.foot}>{t("core.premium.note")}</Text>
  </ScrollView>
 </View>
}

const makeStyles=(rtl:boolean)=>StyleSheet.create({
 root:{flex:1,backgroundColor:C.bg},header:{paddingTop:56,paddingHorizontal:20,paddingBottom:18,backgroundColor:C.navy,flexDirection:rtl?"row":"row-reverse",alignItems:"center",gap:12},back:{color:C.white,fontSize:34,width:28},headerTitle:{color:C.white,fontSize:19,fontWeight:"900"},headerSub:{color:"#9FB6CC",fontSize:10,marginTop:4},crown:{fontSize:26,color:C.gold},
 content:{padding:18,paddingBottom:42},hero:{backgroundColor:C.navy,borderRadius:26,padding:22,borderWidth:1,borderColor:"#1A4A65"},heroLabel:{flexDirection:rtl?"row":"row-reverse",justifyContent:"space-between",alignItems:"center"},labelText:{color:C.cyan,fontSize:11,fontWeight:"900",letterSpacing:1},spark:{color:C.gold,fontSize:27},heroTitle:{color:C.white,fontSize:24,fontWeight:"900",textAlign:rtl?"right":"left",marginTop:20,lineHeight:35},heroText:{color:"#B8C9D9",fontSize:12,lineHeight:21,textAlign:rtl?"right":"left",marginTop:9},priceBox:{marginTop:19,padding:15,borderRadius:16,backgroundColor:"#173654",alignItems:"center"},price:{color:C.gold,fontSize:23,fontWeight:"900"},priceSub:{color:"#B8C9D9",fontSize:10,marginTop:4},
 section:{fontSize:18,color:C.navy,fontWeight:"900",textAlign:rtl?"right":"left",marginTop:25,marginBottom:12},feature:{backgroundColor:C.white,borderRadius:18,padding:15,marginBottom:10,flexDirection:rtl?"row":"row-reverse",alignItems:"flex-start",gap:13},featureIcon:{fontSize:24,width:34,textAlign:"center"},featureTitle:{color:C.navy,fontSize:14,fontWeight:"900",textAlign:rtl?"right":"left"},featureDesc:{color:C.muted,fontSize:11,lineHeight:19,textAlign:rtl?"right":"left",marginTop:5},
 statusCard:{backgroundColor:"#FFF8E6",borderWidth:1,borderColor:"#F3DCA0",borderRadius:17,padding:15,marginTop:5},statusTitle:{color:"#805D11",fontSize:13,fontWeight:"900",textAlign:rtl?"right":"left"},statusText:{color:"#806F4C",fontSize:11,lineHeight:19,textAlign:rtl?"right":"left",marginTop:6},
 primary:{backgroundColor:C.cyan,borderRadius:16,padding:16,alignItems:"center",marginTop:17},primaryText:{color:C.navy,fontWeight:"900",fontSize:14},secondary:{borderWidth:1,borderColor:"#D6E0E9",borderRadius:16,padding:15,alignItems:"center",marginTop:9},secondaryText:{color:C.navy,fontWeight:"800",fontSize:13},foot:{color:"#8794A3",fontSize:10,lineHeight:17,textAlign:"center",marginTop:15}
});
