// src/screens/encuesta/EncuestaScreen.js
import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';

const SUPABASE_URL = 'https://ksepwyzjlqwvwwbmfmzh.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtzZXB3eXpqbHF3dnd3Ym1mbXpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzNTU0MzMsImV4cCI6MjA5MTkzMTQzM30.TXtsi9jDQi5s_p5FhEJUl6meLV2BV6Mg7D1CU6VO_Ns';

const SecTit = ({ num, titulo }) => (
  <View style={s.secRow}>
    <View style={s.secNum}><Text style={s.secNumTxt}>{num}</Text></View>
    <Text style={s.secTit}>{titulo}</Text>
  </View>
);
const PLbl = ({ num, txt }) => (
  <View style={s.pRow}>
    <View style={s.pNum}><Text style={s.pNumTxt}>P{num}</Text></View>
    <Text style={s.pTxt}>{txt}</Text>
  </View>
);
const Radio = ({ label, sel, onPress }) => (
  <TouchableOpacity style={[s.opt, sel && s.optSel]} onPress={onPress} activeOpacity={0.75}>
    <View style={[s.radio, sel && s.radioSel]}>{sel && <View style={s.dot} />}</View>
    <Text style={[s.optTxt, sel && s.optTxtSel]}>{label}</Text>
  </TouchableOpacity>
);
const Check = ({ label, sel, onPress }) => (
  <TouchableOpacity style={[s.opt, sel && s.optSel]} onPress={onPress} activeOpacity={0.75}>
    <View style={[s.chk, sel && s.chkSel]}>{sel && <Ionicons name="checkmark" size={13} color="#fff" />}</View>
    <Text style={[s.optTxt, sel && s.optTxtSel]}>{label}</Text>
  </TouchableOpacity>
);
const Escala = ({ min, max, val, onChange, lblMin, lblMax }) => (
  <View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.escRow}>
      {Array.from({length: max-min+1}, (_,i)=>i+min).map(n=>(
        <TouchableOpacity key={n} style={[s.escBtn, val===n && s.escBtnSel]} onPress={()=>onChange(n)}>
          <Text style={[s.escTxt, val===n && s.escTxtSel]}>{n}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
    <View style={s.escLbls}><Text style={s.escLbl}>{lblMin}</Text><Text style={s.escLbl}>{lblMax}</Text></View>
  </View>
);
const Stars = ({ val, onChange }) => (
  <View style={s.starsRow}>
    {[1,2,3,4,5].map(n=>(
      <TouchableOpacity key={n} onPress={()=>onChange(n)} style={s.starBtn}>
        <Ionicons name={n<=(val||0)?'star':'star-outline'} size={38} color={n<=(val||0)?'#F39C12':Colors.border}/>
      </TouchableOpacity>
    ))}
    {val?<Text style={s.starLbl}>{val}/5</Text>:null}
  </View>
);

export default function EncuestaScreen({ navigation }) {
  const [sending, setSending] = useState(false);
  const [enviada, setEnviada] = useState(false);
  const { usuario } = useAuth();
  const [r, setR] = useState({
    p1:null,p2:null,p3:null,p4:null,p5:null,p6:[],p7:null,
    p8:null,p9:null,p10:null,p11:null,p12:null,p13:null,
    p14:null,p15:null,p16:null,p17:'',p18:'',p19:null,p20:'',
  });
  const set=(k,v)=>setR(p=>({...p,[k]:v}));
  const tog=(v)=>setR(p=>({...p,p6:p.p6.includes(v)?p.p6.filter(x=>x!==v):[...p.p6,v]}));

  const validar=()=>{
    const req=['p1','p2','p3','p4','p5','p7','p8','p9','p10','p11','p12','p13','p14','p15','p16','p19'];
    for(const k of req){if(!r[k])return 'Responde todas las preguntas obligatorias.';}
    if(!r.p6.length)return 'Selecciona al menos un módulo (P6).';
    return null;
  };

  const enviar=async()=>{
    const err=validar();
    if(err){Alert.alert('Faltan respuestas',err);return;}
    setSending(true);
    try{
      // tabla: encuesta_respuestas, columnas p1-p20
      await axios.post(`${SUPABASE_URL}/rest/v1/encuesta_respuestas`,{
        p1:r.p1, p2:r.p2, p3:r.p3, p4:r.p4, p5:r.p5,
        p6:r.p6.join(', '), p7:r.p7, p8:r.p8, p9:r.p9,
        p10:r.p10, p11:r.p11, p12:r.p12, p13:r.p13,
        p14:r.p14, p15:r.p15, p16:String(r.p16),
        p17:r.p17||null, p18:r.p18||null,
        p19:String(r.p19), p20:r.p20||null,
        instancia:'mobile',
        usuario_id: usuario?.id ? String(usuario.id) : null,
      },{
        headers:{
          apikey:SUPABASE_KEY,
          Authorization:`Bearer ${SUPABASE_KEY}`,
          'Content-Type':'application/json',
          Prefer:'return=minimal',
        },
        timeout:15000,
      });
      setEnviada(true);
    }catch(e){
      console.error('[Encuesta]',e?.response?.data,e?.response?.status);
      Alert.alert('Error al enviar','Verifica tu conexión e intenta de nuevo.\n'+(e?.response?.status||e.message));
    }finally{setSending(false);}
  };

  if(enviada) return(
    <View style={s.okWrap}>
      <View style={s.okIcon}><Ionicons name="checkmark-circle" size={72} color={Colors.success}/></View>
      <Text style={s.okTit}>¡Gracias por responder!</Text>
      <Text style={s.okSub}>Tu opinión nos ayuda a mejorar AgroGranja para los pequeños productores de Colombia.</Text>
      <TouchableOpacity style={s.okBtn} onPress={()=>navigation.goBack()}>
        <Text style={s.okBtnTxt}>Volver</Text>
      </TouchableOpacity>
    </View>
  );

  return(
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary}/>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={s.hero}>
          <Text style={s.heroTit}>¿Cómo te ha ayudado AgroGranja?</Text>
          <Text style={s.heroSub}>Encuesta de impacto · ~5 minutos · respuestas anónimas</Text>
        </View>

        {/* SECCIÓN 1 */}
        <SecTit num="1" titulo="Perfil del productor"/>
        <View style={s.card}>
          <PLbl num={1} txt="¿Qué tipo de producción manejas principalmente?"/>
          {['Cultivos agrícolas','Ganadería / animales','Avicultura','Mixto (animales y cultivos)','Otro'].map(o=>(
            <Radio key={o} label={o} sel={r.p1===o} onPress={()=>set('p1',o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={2} txt="¿Cuántas hectáreas aproximadamente abarca tu finca?"/>
          {['Menos de 1 ha','1–5 ha','5–20 ha','Más de 20 ha'].map(o=>(
            <Radio key={o} label={o} sel={r.p2===o} onPress={()=>set('p2',o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={3} txt="Antes de usar AgroGranja, ¿cómo registrabas la información de tu finca?"/>
          {['Cuadernos / papel','Memoria (no registraba)','Excel / hojas de cálculo','Otra aplicación','No registraba nada'].map(o=>(
            <Radio key={o} label={o} sel={r.p3===o} onPress={()=>set('p3',o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={4} txt="¿Cuánto tiempo llevas usando AgroGranja?"/>
          {['Menos de 1 mes','1–3 meses','3–6 meses','Más de 6 meses'].map(o=>(
            <Radio key={o} label={o} sel={r.p4===o} onPress={()=>set('p4',o)}/>
          ))}
        </View>

        {/* SECCIÓN 2 */}
        <SecTit num="2" titulo="Facilidad de uso y adopción"/>
        <View style={s.card}>
          <PLbl num={5} txt="¿Qué tan fácil fue aprender a usar AgroGranja sin necesitar ayuda?"/>
          {['Muy difícil','Difícil','Regular','Fácil','Muy fácil'].map(o=>(
            <Radio key={o} label={o} sel={r.p5===o} onPress={()=>set('p5',o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={6} txt="¿Qué módulos usas con mayor frecuencia? (elige varios)"/>
          <Text style={s.hint}>Selecciona todos los que apliquen</Text>
          {['Animales','Cultivos','Cosechas','Gastos','Ingresos','Inventario','Tareas','Personas / empleados','Reportes'].map(o=>(
            <Check key={o} label={o} sel={r.p6.includes(o)} onPress={()=>tog(o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={7} txt="¿Desde qué dispositivo accedes más a AgroGranja?"/>
          {['Celular','Computador','Tableta','Indistinto'].map(o=>(
            <Radio key={o} label={o} sel={r.p7===o} onPress={()=>set('p7',o)}/>
          ))}
        </View>

        {/* SECCIÓN 3 */}
        <SecTit num="3" titulo="Impacto en la gestión de la finca"/>
        <View style={s.card}>
          <PLbl num={8} txt="¿Sientes que tienes mejor control de los costos y gastos desde que usas AgroGranja?"/>
          {['No, igual que antes','Un poco mejor','Bastante mejor','Mucho mejor'].map(o=>(
            <Radio key={o} label={o} sel={r.p8===o} onPress={()=>set('p8',o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={9} txt="¿Ha mejorado tu capacidad para decidir qué cultivar, cuándo vender o qué comprar?"/>
          {['No ha cambiado','Algo ha mejorado','Ha mejorado bastante','Ha mejorado mucho'].map(o=>(
            <Radio key={o} label={o} sel={r.p9===o} onPress={()=>set('p9',o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={10} txt="¿AgroGranja te ha ayudado a reducir pérdidas (animales sin tratar, cultivos descuidados, insumos vencidos)?"/>
          {['No','En algo sí','Sí, notablemente','No aplica a mi caso'].map(o=>(
            <Radio key={o} label={o} sel={r.p10===o} onPress={()=>set('p10',o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={11} txt="¿Cuánto tiempo semanal crees que ahorras al tener la información organizada en la app?"/>
          {['No ahorro tiempo','Menos de 1 hora','1–3 horas','Más de 3 horas'].map(o=>(
            <Radio key={o} label={o} sel={r.p11===o} onPress={()=>set('p11',o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={12} txt="¿Has notado alguna mejora en tus ingresos o rentabilidad desde que empezaste a usar AgroGranja?"/>
          {['No he notado cambio','Creo que sí, aunque no puedo medirlo','Sí, he tenido mejoras claras','Es muy pronto para saberlo'].map(o=>(
            <Radio key={o} label={o} sel={r.p12===o} onPress={()=>set('p12',o)}/>
          ))}
        </View>

        {/* SECCIÓN 4 */}
        <SecTit num="4" titulo="Impacto en la vida del productor"/>
        <View style={s.card}>
          <PLbl num={13} txt="¿Sientes más tranquilidad o confianza al tener el control de tu finca mejor organizado?"/>
          {['No, igual que antes','Un poco más','Bastante más','Mucho más'].map(o=>(
            <Radio key={o} label={o} sel={r.p13===o} onPress={()=>set('p13',o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={14} txt="¿Has compartido o recomendado AgroGranja a otros productores de tu comunidad?"/>
          {['No','Lo he mencionado pero no la han usado','Sí, la he recomendado activamente'].map(o=>(
            <Radio key={o} label={o} sel={r.p14===o} onPress={()=>set('p14',o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={15} txt="¿Crees que una herramienta como AgroGranja puede hacer una diferencia real para los pequeños agricultores de tu región?"/>
          {['No lo creo','Tal vez','Sí, puede ayudar','Definitivamente sí'].map(o=>(
            <Radio key={o} label={o} sel={r.p15===o} onPress={()=>set('p15',o)}/>
          ))}
        </View>
        <View style={s.card}>
          <PLbl num={16} txt="En general, ¿cómo calificarías el impacto de AgroGranja en tu trabajo diario?"/>
          <Stars val={r.p16} onChange={v=>set('p16',v)}/>
          <Text style={s.starHint}>1 = ningún impacto · 5 = impacto muy positivo</Text>
        </View>

        {/* SECCIÓN 5 */}
        <SecTit num="5" titulo="Sugerencias y mejoras"/>
        <View style={s.card}>
          <PLbl num={17} txt="¿Qué funcionalidad le agregarías a AgroGranja que te haría la vida más fácil?"/>
          <TextInput style={s.textarea} multiline numberOfLines={4} value={r.p17}
            onChangeText={v=>set('p17',v)} placeholder="Cuéntanos tu idea..."
            placeholderTextColor={Colors.textMuted} textAlignVertical="top"/>
        </View>
        <View style={s.card}>
          <PLbl num={18} txt="¿Hay algo en la app que te resulte difícil, confuso o que no uses porque no lo entiendes?"/>
          <TextInput style={s.textarea} multiline numberOfLines={4} value={r.p18}
            onChangeText={v=>set('p18',v)} placeholder="Describe el problema..."
            placeholderTextColor={Colors.textMuted} textAlignVertical="top"/>
        </View>
        <View style={s.card}>
          <PLbl num={19} txt="Del 1 al 10, ¿qué tan probable es que recomiendes AgroGranja a otro productor?"/>
          <Escala min={1} max={10} val={r.p19} onChange={v=>set('p19',v)}
            lblMin="Muy poco probable" lblMax="Definitivamente sí"/>
        </View>
        <View style={s.card}>
          <PLbl num={20} txt="¿Algún comentario adicional sobre tu experiencia? (opcional)"/>
          <TextInput style={s.textarea} multiline numberOfLines={4} value={r.p20}
            onChangeText={v=>set('p20',v)} placeholder="Comentario libre..."
            placeholderTextColor={Colors.textMuted} textAlignVertical="top"/>
        </View>

        <TouchableOpacity style={[s.envBtn, sending&&{opacity:0.65}]} onPress={enviar} disabled={sending} activeOpacity={0.85}>
          {sending
            ?<View style={s.envInner}><ActivityIndicator size="small" color="#fff"/><Text style={s.envTxt}>Enviando...</Text></View>
            :<View style={s.envInner}><Ionicons name="send" size={20} color="#fff"/><Text style={s.envTxt}>Enviar encuesta</Text></View>
          }
        </TouchableOpacity>
        <Text style={s.priv}>🔒 Tus respuestas son anónimas y se usan solo para mejorar AgroGranja.</Text>
        <View style={{height:40}}/>
      </ScrollView>
    </View>
  );
}

const s=StyleSheet.create({
  container:{flex:1,backgroundColor:'#F0F4F0'},
  scroll:{paddingBottom:20},
  hero:{backgroundColor:Colors.primary,padding:Spacing.xl,paddingTop:Spacing.lg},
  heroTit:{fontSize:20,fontWeight:'800',color:Colors.white,marginBottom:6},
  heroSub:{fontSize:13,color:Colors.secondaryLight,lineHeight:19},
  secRow:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:Spacing.base,paddingTop:Spacing.lg,paddingBottom:Spacing.sm},
  secNum:{width:28,height:28,borderRadius:14,backgroundColor:Colors.secondary,alignItems:'center',justifyContent:'center'},
  secNumTxt:{fontSize:13,fontWeight:'800',color:Colors.white},
  secTit:{fontSize:15,fontWeight:'700',color:Colors.textPrimary,flex:1},
  card:{backgroundColor:Colors.white,marginHorizontal:Spacing.base,marginBottom:Spacing.md,borderRadius:BorderRadius.xl,padding:Spacing.base,...Shadows.small},
  pRow:{flexDirection:'row',gap:8,alignItems:'flex-start',marginBottom:14},
  pNum:{backgroundColor:Colors.secondary+'20',paddingHorizontal:7,paddingVertical:2,borderRadius:BorderRadius.sm,marginTop:1},
  pNumTxt:{fontSize:11,fontWeight:'800',color:Colors.secondary},
  pTxt:{flex:1,fontSize:14,fontWeight:'600',color:Colors.textPrimary,lineHeight:20},
  opt:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:11,paddingHorizontal:12,borderRadius:BorderRadius.md,marginBottom:5,backgroundColor:'#F8FAF8',borderWidth:1.5,borderColor:Colors.borderLight},
  optSel:{backgroundColor:Colors.secondary+'12',borderColor:Colors.secondary},
  optTxt:{flex:1,fontSize:14,color:Colors.textPrimary},
  optTxtSel:{color:Colors.primary,fontWeight:'600'},
  radio:{width:22,height:22,borderRadius:11,borderWidth:2,borderColor:Colors.border,alignItems:'center',justifyContent:'center'},
  radioSel:{borderColor:Colors.secondary},
  dot:{width:10,height:10,borderRadius:5,backgroundColor:Colors.secondary},
  chk:{width:22,height:22,borderRadius:5,borderWidth:2,borderColor:Colors.border,alignItems:'center',justifyContent:'center'},
  chkSel:{backgroundColor:Colors.secondary,borderColor:Colors.secondary},
  hint:{fontSize:12,color:Colors.textMuted,marginBottom:8},
  escRow:{paddingVertical:4,gap:6},
  escBtn:{width:38,height:38,borderRadius:19,borderWidth:1.5,borderColor:Colors.border,alignItems:'center',justifyContent:'center',backgroundColor:'#F8FAF8'},
  escBtnSel:{backgroundColor:Colors.secondary,borderColor:Colors.secondary},
  escTxt:{fontSize:13,fontWeight:'700',color:Colors.textSecondary},
  escTxtSel:{color:Colors.white},
  escLbls:{flexDirection:'row',justifyContent:'space-between',marginTop:8},
  escLbl:{fontSize:11,color:Colors.textMuted},
  starsRow:{flexDirection:'row',alignItems:'center',gap:4,paddingVertical:4},
  starBtn:{padding:3},
  starLbl:{fontSize:14,color:Colors.textMuted,marginLeft:8},
  starHint:{fontSize:12,color:Colors.textMuted,marginTop:8,textAlign:'center'},
  textarea:{borderWidth:1.5,borderColor:Colors.border,borderRadius:BorderRadius.md,padding:12,fontSize:14,color:Colors.textPrimary,minHeight:85,backgroundColor:'#F8FAF8'},
  envBtn:{backgroundColor:Colors.secondary,marginHorizontal:Spacing.base,borderRadius:BorderRadius.xl,paddingVertical:16,marginTop:Spacing.lg,...Shadows.medium},
  envInner:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10},
  envTxt:{fontSize:16,fontWeight:'800',color:Colors.white},
  priv:{textAlign:'center',fontSize:12,color:Colors.textMuted,marginTop:Spacing.md,paddingHorizontal:Spacing.xl,lineHeight:18},
  okWrap:{flex:1,backgroundColor:Colors.background,alignItems:'center',justifyContent:'center',padding:Spacing.xxxl},
  okIcon:{width:110,height:110,borderRadius:55,backgroundColor:Colors.success+'15',alignItems:'center',justifyContent:'center',marginBottom:Spacing.xl},
  okTit:{fontSize:24,fontWeight:'800',color:Colors.textPrimary,textAlign:'center',marginBottom:12},
  okSub:{fontSize:15,color:Colors.textSecondary,textAlign:'center',lineHeight:22,marginBottom:Spacing.xxl},
  okBtn:{backgroundColor:Colors.secondary,paddingHorizontal:Spacing.xxl,paddingVertical:14,borderRadius:BorderRadius.xl},
  okBtnTxt:{fontSize:16,fontWeight:'700',color:Colors.white},
});
