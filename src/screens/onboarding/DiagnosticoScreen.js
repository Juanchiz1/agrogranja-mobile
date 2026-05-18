// src/screens/onboarding/DiagnosticoScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';

const SUPABASE_URL = 'https://ksepwyzjlqwvwwbmfmzh.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtzZXB3eXpqbHF3dnd3Ym1mbXpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzNTU0MzMsImV4cCI6MjA5MTkzMTQzM30.TXtsi9jDQi5s_p5FhEJUl6meLV2BV6Mg7D1CU6VO_Ns';

const PREGUNTAS = [
  {
    key: 'd1',
    txt: '¿Con qué dispositivo accedes principalmente a AgroGranja?',
    opts: ['Celular básico / antiguo','Smartphone moderno','Tablet','Computador o portátil','Varios dispositivos'],
  },
  {
    key: 'd2',
    txt: '¿Cómo es tu acceso a internet en la finca?',
    opts: ['Bueno — siempre conectado','Intermitente — a veces falla','Solo en el casco urbano / pueblo','Sin internet en la finca','No tengo celular con datos'],
  },
  {
    key: 'd3',
    txt: 'Antes de AgroGranja, ¿qué tan cómodo te sentías usando apps o tecnología?',
    opts: ['No usaba tecnología','Solo llamadas y WhatsApp','Usaba algunas apps básicas','Con experiencia en varias apps','Muy cómodo con tecnología'],
  },
  {
    key: 'd4',
    txt: '¿Cómo registrabas la información de tu finca antes de AgroGranja?',
    opts: ['En cuadernos o papel','Solo en la memoria','En Excel o hojas de cálculo','En otra aplicación','No registraba nada'],
  },
  {
    key: 'd5',
    txt: 'Aproximadamente, ¿cuánto ganabas por mes con la finca antes de usar AgroGranja?',
    opts: ['Menos de $500.000','Entre $500.000 y $1.000.000','Entre $1.000.000 y $3.000.000','Entre $3.000.000 y $5.000.000','Más de $5.000.000'],
  },
  {
    key: 'd6',
    txt: '¿Cuánto gastabas mensualmente en la finca (insumos, personal, etc.) antes?',
    opts: ['Menos de $200.000','Entre $200.000 y $500.000','Entre $500.000 y $1.000.000','Entre $1.000.000 y $3.000.000','Más de $3.000.000'],
  },
];

const Radio = ({ label, sel, onPress }) => (
  <TouchableOpacity style={[s.opt, sel && s.optSel]} onPress={onPress} activeOpacity={0.75}>
    <View style={[s.radio, sel && s.radioSel]}>{sel && <View style={s.dot} />}</View>
    <Text style={[s.optTxt, sel && s.optTxtSel]}>{label}</Text>
  </TouchableOpacity>
);

export default function DiagnosticoScreen({ onComplete, onSkip }) {
  const { usuario } = useAuth();
  const [resp, setResp] = useState({ d1:null, d2:null, d3:null, d4:null, d5:null, d6:null });
  const [enviando, setEnviando] = useState(false);

  const set = (k, v) => setResp(p => ({ ...p, [k]: v }));

  const enviar = async () => {
    const sinResp = Object.entries(resp).filter(([,v]) => !v);
    if (sinResp.length > 0) {
      Alert.alert('Faltan respuestas', 'Por favor responde todas las preguntas.');
      return;
    }
    setEnviando(true);
    try {
      await axios.post(`${SUPABASE_URL}/rest/v1/diagnostico_inicial`, {
        ...resp,
        usuario_id: String(usuario?.id || 'mobile'),
        instancia: 'AgroGranja Mobile',
      }, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        timeout: 12000,
      });
      onComplete();
    } catch (e) {
      // Si falla el envío, igual completar para no bloquear al usuario
      console.log('[Diagnóstico] Error envío:', e.message);
      onComplete();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <View style={s.container}>
      <ScrollView contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* Intro */}
        <View style={s.intro}>
          <Text style={s.introTit}>🌱 Ayúdanos a conocerte mejor</Text>
          <Text style={s.introDesc}>
            Antes de continuar, responde 6 preguntas rápidas sobre tu situación{' '}
            <Text style={{ fontWeight:'700' }}>antes</Text> de usar AgroGranja.
            Tus respuestas son anónimas y nos ayudan a mejorar el software para
            productores de la región. Solo toma 2 minutos.
          </Text>
        </View>

        {PREGUNTAS.map((p, i) => (
          <View key={p.key} style={s.card}>
            <View style={s.pregRow}>
              <View style={s.numBadge}><Text style={s.numTxt}>{i + 1}</Text></View>
              <Text style={s.pregTxt}>{p.txt}</Text>
            </View>
            {p.opts.map(o => (
              <Radio key={o} label={o} sel={resp[p.key] === o} onPress={() => set(p.key, o)} />
            ))}
          </View>
        ))}

        <TouchableOpacity
          style={[s.enviarBtn, enviando && { opacity: 0.65 }]}
          onPress={enviar} disabled={enviando} activeOpacity={0.85}>
          {enviando
            ? <ActivityIndicator size="small" color="#fff" />
            : <Text style={s.enviarTxt}>Guardar y continuar →</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity style={s.omitirBtn} onPress={onSkip}>
          <Text style={s.omitirTxt}>Omitir por ahora</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex:1, backgroundColor:'#F0F4F0' },
  scroll: { padding: Spacing.base, paddingTop: 52 },
  intro: {
    backgroundColor: Colors.primary+'15', borderRadius: BorderRadius.lg,
    padding: Spacing.base, marginBottom: Spacing.lg,
    borderLeftWidth: 3, borderLeftColor: Colors.primary,
  },
  introTit: { fontSize:15, fontWeight:'700', color:Colors.primary, marginBottom:6 },
  introDesc: { fontSize:13, color:Colors.textSecondary, lineHeight:20 },
  card: {
    backgroundColor: Colors.white, borderRadius: BorderRadius.xl,
    padding: Spacing.base, marginBottom: Spacing.md, ...Shadows.small,
  },
  pregRow: { flexDirection:'row', gap:8, alignItems:'flex-start', marginBottom:12 },
  numBadge: {
    backgroundColor: Colors.secondary+'20', paddingHorizontal:7, paddingVertical:2,
    borderRadius: BorderRadius.sm, marginTop:1,
  },
  numTxt: { fontSize:11, fontWeight:'800', color:Colors.secondary },
  pregTxt: { flex:1, fontSize:14, fontWeight:'600', color:Colors.textPrimary, lineHeight:20 },
  opt: {
    flexDirection:'row', alignItems:'center', gap:10,
    paddingVertical:10, paddingHorizontal:12,
    borderRadius:BorderRadius.md, marginBottom:5,
    backgroundColor:'#F8FAF8', borderWidth:1.5, borderColor:Colors.borderLight,
  },
  optSel: { backgroundColor:Colors.secondary+'12', borderColor:Colors.secondary },
  optTxt: { flex:1, fontSize:13, color:Colors.textPrimary },
  optTxtSel: { color:Colors.primary, fontWeight:'600' },
  radio: {
    width:20, height:20, borderRadius:10,
    borderWidth:2, borderColor:Colors.border,
    alignItems:'center', justifyContent:'center',
  },
  radioSel: { borderColor:Colors.secondary },
  dot: { width:10, height:10, borderRadius:5, backgroundColor:Colors.secondary },
  enviarBtn: {
    backgroundColor: Colors.secondary, borderRadius:BorderRadius.xl,
    paddingVertical:15, alignItems:'center', marginTop:Spacing.lg,
    ...Shadows.medium,
  },
  enviarTxt: { fontSize:16, fontWeight:'800', color:Colors.white },
  omitirBtn: { alignItems:'center', paddingVertical:16 },
  omitirTxt: { fontSize:13, color:Colors.textMuted },
});
