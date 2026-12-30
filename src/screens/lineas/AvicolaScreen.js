// src/screens/lineas/AvicolaScreen.js
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbGet, insertRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, nowISO, todayISO, parseNumero, parseEntero } from '../../utils/helpers';

export default function AvicolaScreen({ navigation }) {
  const { usuario } = useAuth();
  const isMounted = useRef(true);
  const [stats, setStats] = useState({ aves:0, huevosHoy:0, huevosMes:0, posturaPct:0 });
  const [registros, setRegistros] = useState([]);
  const [lotes, setLotes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [f, setF] = useState({ animal_id:'', huevos_total:'', huevos_rotos:'0', alimento_kg:'', fecha:todayISO() });

  useEffect(() => {
    isMounted.current = true;
    load();
    const unsub = navigation.addListener('focus', load);
    return () => { isMounted.current = false; unsub && unsub(); };
  }, []);

  const load = async () => {
    if (!usuario) return;
    const uid = usuario.id;
    const mes = todayISO().slice(0,7);
    try {
      const [aves, listaLotes, regs, hoy, mesTot] = await Promise.all([
        dbGet(`SELECT COALESCE(SUM(cantidad),0) as n FROM animales WHERE usuario_id=? AND estado='activo' AND (especie LIKE '%gallin%' OR especie LIKE '%pollo%' OR especie LIKE '%pato%' OR especie LIKE '%ave%')`, [uid]),
        dbQuery(`SELECT id,nombre_lote,especie,cantidad FROM animales WHERE usuario_id=? AND estado='activo' AND (especie LIKE '%gallin%' OR especie LIKE '%pollo%' OR especie LIKE '%ave%') ORDER BY nombre_lote`, [uid]),
        dbQuery(`SELECT p.*,a.nombre_lote FROM avicola_postura p LEFT JOIN animales a ON a.id=p.animal_id WHERE p.usuario_id=? ORDER BY p.fecha DESC LIMIT 20`, [uid]),
        dbGet(`SELECT COALESCE(SUM(huevos_total),0) as t FROM avicola_postura WHERE usuario_id=? AND fecha=?`, [uid, todayISO()]),
        dbGet(`SELECT COALESCE(SUM(huevos_total),0) as t FROM avicola_postura WHERE usuario_id=? AND fecha LIKE '${mes}%'`, [uid]),
      ]);
      if (isMounted.current) {
        setStats({ aves:aves?.n||0, huevosHoy:hoy?.t||0, huevosMes:mesTot?.t||0,
          posturaPct: aves?.n > 0 ? Math.round(((hoy?.t||0)/aves.n)*100) : 0 });
        setLotes(listaLotes||[]);
        setRegistros(regs||[]);
      }
    } catch(e) { console.log('[Avicola]',e.message); }
  };

  const guardar = async () => {
    if (!f.animal_id || parseEntero(f.huevos_total) === null) { Alert.alert('Requerido','Selecciona el lote e ingresa los huevos.'); return; }
    const lote = lotes.find(l => String(l.id)===f.animal_id);
    const aves = lote?.cantidad || null;
    const total = parseEntero(f.huevos_total);
    const pct = aves ? Math.round((total/aves)*100*10)/10 : null;
    try {
      await insertRecord('avicola_postura',{
        animal_id:parseInt(f.animal_id), usuario_id:usuario.id, fecha:f.fecha,
        huevos_total:total, huevos_rotos:parseEntero(f.huevos_rotos)||0,
        aves_presentes:aves, porcentaje_postura:pct,
        alimento_kg:f.alimento_kg?parseNumero(f.alimento_kg):null,
        pendiente_sync:1, creado_en:nowISO(),
      });
      setF({animal_id:'',huevos_total:'',huevos_rotos:'0',alimento_kg:'',fecha:todayISO()});
      setShowForm(false); load();
      Alert.alert('✅',`Postura registrada.${pct?` Postura del día: ${pct}%`:''}`);
    } catch(e) { Alert.alert('Error',e.message); }
  };

  return (
    <ScrollView style={s.c} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={s.statsRow}>
        {[
          {l:'Aves activas',v:stats.aves,c:'#F39C12'},
          {l:'Huevos hoy',v:stats.huevosHoy,c:Colors.success},
          {l:'Postura hoy',v:stats.posturaPct+'%',c:'#3498DB'},
          {l:'Huevos este mes',v:stats.huevosMes,c:'#9B59B6'},
        ].map((st,i)=>(
          <View key={i} style={[s.statCard,{borderTopColor:st.c}]}>
            <Text style={[s.statVal,{color:st.c}]}>{st.v}</Text>
            <Text style={s.statLbl}>{st.l}</Text>
          </View>
        ))}
      </View>

      <View style={s.secRow}>
        <Text style={s.secTit}>🥚 Registrar postura</Text>
        <TouchableOpacity style={[s.addBtn,{backgroundColor:'#F39C12'}]} onPress={()=>setShowForm(v=>!v)}>
          <Ionicons name={showForm?'close':'add'} size={22} color="#fff"/>
        </TouchableOpacity>
      </View>

      {showForm&&(
        <View style={s.form}>
          <Text style={s.fldLbl}>Lote de aves</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:10}}>
            <View style={{flexDirection:'row',gap:8}}>
              {lotes.map(l=>(
                <TouchableOpacity key={l.id} style={[s.loteBtn,f.animal_id===String(l.id)&&s.loteBtnSel]}
                  onPress={()=>setF(p=>({...p,animal_id:String(l.id)}))}>
                  <Text style={[s.loteBtnTxt,f.animal_id===String(l.id)&&{color:'#fff'}]}>
                    🐔 {l.nombre_lote||l.especie} ({l.cantidad})
                  </Text>
                </TouchableOpacity>
              ))}
              {lotes.length===0&&<Text style={{color:Colors.textMuted,padding:8}}>Sin lotes avícolas</Text>}
            </View>
          </ScrollView>
          <View style={{flexDirection:'row',gap:8,marginBottom:10}}>
            <View style={{flex:1}}>
              <Text style={s.fldLbl}>Huevos totales</Text>
              <TextInput style={s.fld} value={f.huevos_total} onChangeText={v=>setF(p=>({...p,huevos_total:v}))}
                keyboardType="number-pad" placeholder="45" placeholderTextColor={Colors.textMuted}/>
            </View>
            <View style={{flex:1}}>
              <Text style={s.fldLbl}>Rotos / sucios</Text>
              <TextInput style={s.fld} value={f.huevos_rotos} onChangeText={v=>setF(p=>({...p,huevos_rotos:v}))}
                keyboardType="number-pad" placeholder="2" placeholderTextColor={Colors.textMuted}/>
            </View>
          </View>
          <View style={{flexDirection:'row',gap:8,marginBottom:12}}>
            <View style={{flex:1}}>
              <Text style={s.fldLbl}>Alimento (kg)</Text>
              <TextInput style={s.fld} value={f.alimento_kg} onChangeText={v=>setF(p=>({...p,alimento_kg:v}))}
                keyboardType="decimal-pad" placeholder="5" placeholderTextColor={Colors.textMuted}/>
            </View>
            <View style={{flex:1}}>
              <Text style={s.fldLbl}>Fecha</Text>
              <TextInput style={s.fld} value={f.fecha} onChangeText={v=>setF(p=>({...p,fecha:v}))}
                placeholder="AAAA-MM-DD" placeholderTextColor={Colors.textMuted}/>
            </View>
          </View>
          <TouchableOpacity style={[s.guardarBtn,{backgroundColor:'#F39C12'}]} onPress={guardar}>
            <Text style={s.guardarTxt}>💾 Guardar postura</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={s.secTit}>📋 Historial de postura</Text>
      {registros.length===0
        ? <Text style={s.empty}>Sin registros. Toca + para empezar.</Text>
        : registros.map(r=>(
          <View key={r.id} style={s.regRow}>
            <Text style={s.regEmoji}>🥚</Text>
            <View style={{flex:1}}>
              <Text style={s.regLote}>{r.nombre_lote||'Lote'}</Text>
              <Text style={s.regFecha}>{formatDate(r.fecha)}{r.porcentaje_postura?` · ${r.porcentaje_postura}% postura`:''}</Text>
              {r.huevos_rotos>0&&<Text style={s.regRoto}>{r.huevos_rotos} rotos/sucios</Text>}
            </View>
            <Text style={s.regTotal}>{r.huevos_total} 🥚</Text>
          </View>
        ))
      }
      <View style={{height:40}}/>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  c:{flex:1,backgroundColor:Colors.background},
  statsRow:{flexDirection:'row',flexWrap:'wrap',gap:10,padding:Spacing.base},
  statCard:{width:'47%',backgroundColor:Colors.surface,borderRadius:BorderRadius.lg,padding:Spacing.md,alignItems:'center',borderTopWidth:3,...Shadows.small,gap:4},
  statVal:{fontSize:20,fontWeight:'800'},
  statLbl:{fontSize:11,color:Colors.textMuted,textAlign:'center'},
  secRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:Spacing.base,marginBottom:Spacing.md,marginTop:4},
  secTit:{fontSize:16,fontWeight:'700',color:Colors.textPrimary,paddingHorizontal:Spacing.base,marginBottom:10,marginTop:4},
  addBtn:{width:34,height:34,borderRadius:17,alignItems:'center',justifyContent:'center',marginRight:Spacing.base},
  form:{backgroundColor:Colors.surface,marginHorizontal:Spacing.base,borderRadius:BorderRadius.xl,padding:Spacing.base,...Shadows.small,marginBottom:16},
  fldLbl:{fontSize:12,fontWeight:'600',color:Colors.textSecondary,marginBottom:4},
  fld:{borderWidth:1.5,borderColor:Colors.border,borderRadius:BorderRadius.md,paddingHorizontal:10,paddingVertical:9,fontSize:14,color:Colors.textPrimary,backgroundColor:'#F8FAF8'},
  loteBtn:{paddingHorizontal:12,paddingVertical:8,borderRadius:BorderRadius.full,borderWidth:1.5,borderColor:Colors.border,backgroundColor:Colors.surfaceAlt},
  loteBtnSel:{backgroundColor:'#F39C12',borderColor:'#F39C12'},
  loteBtnTxt:{fontSize:13,fontWeight:'600',color:Colors.textPrimary},
  guardarBtn:{borderRadius:BorderRadius.xl,paddingVertical:13,alignItems:'center'},
  guardarTxt:{fontSize:15,fontWeight:'800',color:'#fff'},
  regRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:12,paddingHorizontal:Spacing.base,borderBottomWidth:1,borderBottomColor:Colors.borderLight,backgroundColor:Colors.surface},
  regEmoji:{fontSize:22,width:36,textAlign:'center'},
  regLote:{fontSize:14,fontWeight:'600',color:Colors.textPrimary},
  regFecha:{fontSize:12,color:Colors.textMuted},
  regRoto:{fontSize:11,color:Colors.danger},
  regTotal:{fontSize:17,fontWeight:'800',color:'#F39C12'},
  empty:{fontSize:13,color:Colors.textMuted,textAlign:'center',paddingVertical:24},
});
