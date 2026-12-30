// src/screens/lineas/PorcicolaScreen.js
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbGet, insertRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, nowISO, todayISO, parseEntero } from '../../utils/helpers';

export default function PorcicolaScreen({ navigation }) {
  const { usuario } = useAuth();
  const isMounted = useRef(true);
  const [stats, setStats] = useState({ total:0, ceba:0, crias:0, gestacion:0 });
  const [camadas, setCamadas] = useState([]);
  const [cerdas, setCerdas] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [f, setF] = useState({ cerda_id:'', fecha_servicio:todayISO(), fecha_parto_real:'', lechones_vivos:'', lechones_muertos:'0', observaciones:'' });

  useEffect(() => {
    isMounted.current = true;
    load();
    const unsub = navigation.addListener('focus', load);
    return () => { isMounted.current = false; unsub && unsub(); };
  }, []);

  const load = async () => {
    if (!usuario) return;
    const uid = usuario.id;
    try {
      const [tot, cams, listaCerdas] = await Promise.all([
        dbGet(`SELECT COALESCE(SUM(cantidad),0) as n FROM animales WHERE usuario_id=? AND estado='activo' AND (especie LIKE '%cerdo%' OR especie LIKE '%cerda%' OR especie LIKE '%porcin%' OR especie LIKE '%puerco%')`, [uid]),
        dbQuery(`SELECT c.*,a.nombre_lote FROM porcicola_camadas c LEFT JOIN animales a ON a.id=c.cerda_id WHERE c.usuario_id=? ORDER BY c.creado_en DESC LIMIT 15`, [uid]),
        dbQuery(`SELECT id,nombre_lote,especie FROM animales WHERE usuario_id=? AND estado='activo' AND (especie LIKE '%cerda%' OR especie LIKE '%porcin%' OR especie LIKE '%cerdo%') ORDER BY nombre_lote`, [uid]),
      ]);
      if (isMounted.current) {
        setStats({ total:tot?.n||0, gestacion: cams?.filter(c=>!c.fecha_parto_real).length||0 });
        setCamadas(cams||[]);
        setCerdas(listaCerdas||[]);
      }
    } catch(e) { console.log('[Porcicola]',e.message); }
  };

  const guardar = async () => {
    if (!f.cerda_id || !f.fecha_servicio) { Alert.alert('Requerido','Selecciona la cerda y fecha de servicio.'); return; }
    const numCam = (camadas.filter(c=>String(c.cerda_id)===f.cerda_id).length||0)+1;
    const d = new Date(f.fecha_servicio);
    d.setDate(d.getDate()+114);
    const partoProbable = d.toISOString().slice(0,10);
    try {
      await insertRecord('porcicola_camadas',{
        cerda_id:parseInt(f.cerda_id), usuario_id:usuario.id, numero_camada:numCam,
        fecha_servicio:f.fecha_servicio, tipo_servicio:'monta_natural',
        fecha_probable_parto:partoProbable,
        fecha_parto_real:f.fecha_parto_real||null,
        lechones_nacidos_vivos:f.lechones_vivos?parseEntero(f.lechones_vivos):null,
        lechones_nacidos_muertos:parseEntero(f.lechones_muertos)||0,
        observaciones:f.observaciones||null,
        pendiente_sync:1, creado_en:nowISO(),
      });
      setF({cerda_id:'',fecha_servicio:todayISO(),fecha_parto_real:'',lechones_vivos:'',lechones_muertos:'0',observaciones:''});
      setShowForm(false); load();
      Alert.alert('✅',`Camada #${numCam} registrada. Parto probable: ${formatDate(partoProbable)}`);
    } catch(e) { Alert.alert('Error',e.message); }
  };

  return (
    <ScrollView style={s.c} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={s.statsRow}>
        {[
          {l:'Cerdos activos',v:stats.total,c:'#E67E22'},
          {l:'Camadas registradas',v:camadas.length,c:Colors.success},
          {l:'En gestación',v:stats.gestacion,c:'#9B59B6'},
        ].map((st,i)=>(
          <View key={i} style={[s.statCard,{borderTopColor:st.c,width:'30%'}]}>
            <Text style={[s.statVal,{color:st.c}]}>{st.v}</Text>
            <Text style={s.statLbl}>{st.l}</Text>
          </View>
        ))}
      </View>

      <View style={s.secRow}>
        <Text style={s.secTit}>🐷 Registrar camada</Text>
        <TouchableOpacity style={[s.addBtn,{backgroundColor:'#E67E22'}]} onPress={()=>setShowForm(v=>!v)}>
          <Ionicons name={showForm?'close':'add'} size={22} color="#fff"/>
        </TouchableOpacity>
      </View>

      {showForm&&(
        <View style={s.form}>
          <Text style={s.fldLbl}>Cerda</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:10}}>
            <View style={{flexDirection:'row',gap:8}}>
              {cerdas.map(c=>(
                <TouchableOpacity key={c.id} style={[s.loteBtn,f.cerda_id===String(c.id)&&s.loteBtnSel]}
                  onPress={()=>setF(p=>({...p,cerda_id:String(c.id)}))}>
                  <Text style={[s.loteBtnTxt,f.cerda_id===String(c.id)&&{color:'#fff'}]}>
                    🐷 {c.nombre_lote||c.especie}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
          <View style={{flexDirection:'row',gap:8,marginBottom:10}}>
            <View style={{flex:1}}>
              <Text style={s.fldLbl}>Fecha de servicio</Text>
              <TextInput style={s.fld} value={f.fecha_servicio} onChangeText={v=>setF(p=>({...p,fecha_servicio:v}))} placeholder="AAAA-MM-DD" placeholderTextColor={Colors.textMuted}/>
            </View>
            <View style={{flex:1}}>
              <Text style={s.fldLbl}>Fecha real del parto</Text>
              <TextInput style={s.fld} value={f.fecha_parto_real} onChangeText={v=>setF(p=>({...p,fecha_parto_real:v}))} placeholder="Si ya ocurrió" placeholderTextColor={Colors.textMuted}/>
            </View>
          </View>
          <View style={{flexDirection:'row',gap:8,marginBottom:12}}>
            <View style={{flex:1}}>
              <Text style={s.fldLbl}>Lechones vivos</Text>
              <TextInput style={s.fld} value={f.lechones_vivos} onChangeText={v=>setF(p=>({...p,lechones_vivos:v}))} keyboardType="number-pad" placeholder="10" placeholderTextColor={Colors.textMuted}/>
            </View>
            <View style={{flex:1}}>
              <Text style={s.fldLbl}>Lechones muertos</Text>
              <TextInput style={s.fld} value={f.lechones_muertos} onChangeText={v=>setF(p=>({...p,lechones_muertos:v}))} keyboardType="number-pad" placeholder="0" placeholderTextColor={Colors.textMuted}/>
            </View>
          </View>
          <Text style={{fontSize:11,color:Colors.textMuted,marginBottom:10}}>📅 El parto probable se calcula automáticamente (+114 días desde el servicio)</Text>
          <TouchableOpacity style={[s.guardarBtn,{backgroundColor:'#E67E22'}]} onPress={guardar}>
            <Text style={s.guardarTxt}>💾 Registrar camada</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={s.secTit}>📋 Historial de camadas</Text>
      {camadas.length===0 ? <Text style={s.empty}>Sin camadas registradas.</Text>
        : camadas.map(c=>(
          <View key={c.id} style={s.camRow}>
            <View style={{flex:1}}>
              <Text style={s.camTit}>Camada #{c.numero_camada} — {c.nombre_lote||'Cerda'}</Text>
              <Text style={s.camFecha}>Servicio: {formatDate(c.fecha_servicio)}</Text>
              {!c.fecha_parto_real&&c.fecha_probable_parto&&(
                <Text style={[s.camFecha,{color:Colors.secondary}]}>Parto probable: {formatDate(c.fecha_probable_parto)}</Text>
              )}
              {c.fecha_parto_real&&(
                <Text style={[s.camFecha,{color:Colors.success}]}>✅ Parto: {formatDate(c.fecha_parto_real)}</Text>
              )}
            </View>
            {c.lechones_nacidos_vivos&&<Text style={s.camLech}>{c.lechones_nacidos_vivos} 🐷</Text>}
          </View>
        ))
      }
      <View style={{height:40}}/>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  c:{flex:1,backgroundColor:Colors.background},
  statsRow:{flexDirection:'row',gap:10,padding:Spacing.base,justifyContent:'space-between'},
  statCard:{backgroundColor:Colors.surface,borderRadius:BorderRadius.lg,padding:Spacing.md,alignItems:'center',borderTopWidth:3,...Shadows.small,gap:4},
  statVal:{fontSize:20,fontWeight:'800'},
  statLbl:{fontSize:10,color:Colors.textMuted,textAlign:'center'},
  secRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:Spacing.base,marginBottom:Spacing.md,marginTop:4},
  secTit:{fontSize:16,fontWeight:'700',color:Colors.textPrimary,paddingHorizontal:Spacing.base,marginBottom:10,marginTop:4},
  addBtn:{width:34,height:34,borderRadius:17,alignItems:'center',justifyContent:'center',marginRight:Spacing.base},
  form:{backgroundColor:Colors.surface,marginHorizontal:Spacing.base,borderRadius:BorderRadius.xl,padding:Spacing.base,...Shadows.small,marginBottom:16},
  fldLbl:{fontSize:12,fontWeight:'600',color:Colors.textSecondary,marginBottom:4},
  fld:{borderWidth:1.5,borderColor:Colors.border,borderRadius:BorderRadius.md,paddingHorizontal:10,paddingVertical:9,fontSize:14,color:Colors.textPrimary,backgroundColor:'#F8FAF8'},
  loteBtn:{paddingHorizontal:12,paddingVertical:8,borderRadius:BorderRadius.full,borderWidth:1.5,borderColor:Colors.border,backgroundColor:Colors.surfaceAlt},
  loteBtnSel:{backgroundColor:'#E67E22',borderColor:'#E67E22'},
  loteBtnTxt:{fontSize:13,fontWeight:'600',color:Colors.textPrimary},
  guardarBtn:{borderRadius:BorderRadius.xl,paddingVertical:13,alignItems:'center'},
  guardarTxt:{fontSize:15,fontWeight:'800',color:'#fff'},
  camRow:{flexDirection:'row',alignItems:'center',paddingVertical:12,paddingHorizontal:Spacing.base,borderBottomWidth:1,borderBottomColor:Colors.borderLight,backgroundColor:Colors.surface},
  camTit:{fontSize:14,fontWeight:'700',color:Colors.textPrimary},
  camFecha:{fontSize:12,color:Colors.textMuted,marginTop:2},
  camLech:{fontSize:18,fontWeight:'800',color:'#E67E22'},
  empty:{fontSize:13,color:Colors.textMuted,textAlign:'center',paddingVertical:24},
});
