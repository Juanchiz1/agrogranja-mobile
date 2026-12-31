// src/screens/lineas/BovinoScreen.js
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbGet, insertRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { DateField } from '../../components/common/DateField';
import { Icono } from '../../components/common/Icono';
import { Linea } from '../../components/common/Graficos';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, formatNumber, nowISO, todayISO, parseNumero, sumarDias } from '../../utils/helpers';

export default function BovinoScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const isMounted = useRef(true);
  const [porDia, setPorDia] = useState([]);
  const [stats, setStats] = useState({ total:0, gestacion:0 });
  const [ordenos, setOrdenos] = useState([]);
  const [totalLeche, setTotalLeche] = useState({ hoy:0, mes:0 });
  const [vacas, setVacas] = useState([]);
  const [showOrdForm, setShowOrdForm] = useState(Boolean(route.params?.registrar));
  const [ordF, setOrdF] = useState({ animal_id:'', litros:'', sesion:'am', fecha:todayISO(), observaciones:'' });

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
      const [bovinos, gest, listaVacas, ords, leHoy, leMes, dias] = await Promise.all([
        dbGet(`SELECT COALESCE(SUM(cantidad),0) as n FROM animales WHERE usuario_id=? AND estado='activo' AND (especie LIKE '%bovino%' OR especie LIKE '%vaca%' OR especie LIKE '%toro%' OR especie LIKE '%ternero%')`, [uid]),
        dbGet(`SELECT COUNT(*) as n FROM animal_reproduccion WHERE usuario_id=? AND resultado_diagnostico='positivo' AND fecha_parto_real IS NULL`, [uid]),
        dbQuery(`SELECT id,nombre_lote,especie FROM animales WHERE usuario_id=? AND estado='activo' AND (especie LIKE '%bovino%' OR especie LIKE '%vaca%' OR especie LIKE '%toro%') ORDER BY favorito DESC`, [uid]),
        dbQuery(`SELECT o.*,a.nombre_lote FROM animal_ordenos o LEFT JOIN animales a ON a.id=o.animal_id WHERE o.usuario_id=? ORDER BY o.fecha DESC,o.sesion DESC LIMIT 15`, [uid]),
        dbGet(`SELECT COALESCE(SUM(litros),0) as t FROM animal_ordenos WHERE usuario_id=? AND fecha=?`, [uid, todayISO()]),
        dbGet(`SELECT COALESCE(SUM(litros),0) as t FROM animal_ordenos WHERE usuario_id=? AND fecha LIKE '${mes}%'`, [uid]),
        dbQuery('SELECT fecha, SUM(litros) AS valor FROM animal_ordenos WHERE usuario_id=? AND fecha>? GROUP BY fecha ORDER BY fecha', [uid, sumarDias(todayISO(), -14)]),
      ]);
      if (isMounted.current) {
        setStats({ total:bovinos?.n||0, gestacion:gest?.n||0 });
        setVacas(listaVacas||[]);
        if(listaVacas.length===1) setOrdF(p=>({...p,animal_id:String(listaVacas[0].id)}));
        setOrdenos(ords||[]);
        setPorDia(dias.map(d=>({etiqueta:formatDate(d.fecha).slice(0,5),valor:d.valor})));
        setTotalLeche({ hoy:leHoy?.t||0, mes:leMes?.t||0 });
      }
    } catch(e) { console.log('[Bovino]',e.message); }
  };

  const guardarOrdeno = async () => {
    if (!ordF.animal_id || !(parseNumero(ordF.litros) > 0)) {
      Alert.alert('Requerido','Selecciona el animal e ingresa los litros.'); return;
    }
    try {
      await insertRecord('animal_ordenos',{
        animal_id:parseInt(ordF.animal_id), usuario_id:usuario.id,
        litros:parseNumero(ordF.litros), sesion:ordF.sesion, fecha:ordF.fecha,
        observaciones:ordF.observaciones||null, creado_en:nowISO(),
      });
      setOrdF({animal_id:'',litros:'',sesion:'am',fecha:todayISO(),observaciones:''});
      setShowOrdForm(false); load();
      Alert.alert('Listo','Ordeño registrado.');
    } catch(e) { Alert.alert('Error',e.message); }
  };

  const SESIONES = [['am','Mañana'],['pm','Tarde'],['unica','Única']];

  return (
    <ScrollView style={s.c} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {/* Stats */}
      <View style={s.statsRow}>
        {[
          {l:'Bovinos activos',v:stats.total},
          {l:'En gestación',v:stats.gestacion},
          {l:'Litros hoy',v:formatNumber(totalLeche.hoy,1)+' L'},
          {l:'Litros este mes',v:formatNumber(totalLeche.mes,1)+' L'},
        ].map((st,i)=>(
          <View key={i} style={s.statCard}>
            <Text style={s.statVal}>{st.v}</Text>
            <Text style={s.statLbl}>{st.l}</Text>
          </View>
        ))}
      </View>

      {porDia.length>1&&(
        <View style={s.grafica}>
          <Text style={s.graficaTit}>Litros por día, últimas dos semanas</Text>
          <Linea datos={porDia} unidad="litros por día"/>
        </View>
      )}

      {/* Registrar ordeño */}
      <View style={s.secRow}>
        <Text style={s.secTit}>Registrar ordeño</Text>
        <TouchableOpacity style={[s.addBtn,{backgroundColor:Colors.secondary}]} onPress={()=>setShowOrdForm(v=>!v)}>
          <Ionicons name={showOrdForm?'close':'add'} size={22} color="#fff"/>
        </TouchableOpacity>
      </View>

      {showOrdForm&&(
        <View style={s.form}>
          <Text style={s.fldLbl}>Animal (toca para seleccionar)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:10}}>
            <View style={{flexDirection:'row',gap:8,paddingBottom:4}}>
              {vacas.map(v=>(
                <TouchableOpacity key={v.id}
                  style={[s.vacaBtn, ordF.animal_id===String(v.id)&&s.vacaBtnSel]}
                  onPress={()=>setOrdF(p=>({...p,animal_id:String(v.id)}))}>
                  <Text style={[s.vacaBtnTxt,ordF.animal_id===String(v.id)&&{color:'#fff'}]}>
                    {v.nombre_lote||v.especie}
                  </Text>
                </TouchableOpacity>
              ))}
              {vacas.length===0&&<Text style={{color:Colors.textMuted,padding:8}}>Sin bovinos registrados</Text>}
            </View>
          </ScrollView>

          <View style={{flexDirection:'row',gap:8,marginBottom:10}}>
            <View style={{flex:1}}>
              <Text style={s.fldLbl}>Litros</Text>
              <TextInput style={s.fld} value={ordF.litros} onChangeText={v=>setOrdF(p=>({...p,litros:v}))}
                keyboardType="decimal-pad" placeholder="8.5" placeholderTextColor={Colors.textMuted}/>
            </View>
            <View style={{flex:1}}>
              <Text style={s.fldLbl}>Fecha</Text>
              <DateField value={ordF.fecha} onChange={v=>setOrdF(p=>({...p,fecha:v}))} compacto />
            </View>
          </View>

          <Text style={s.fldLbl}>Sesión</Text>
          <View style={{flexDirection:'row',gap:8,marginBottom:12}}>
            {SESIONES.map(([k,l])=>(
              <TouchableOpacity key={k} style={[s.sesBtn,ordF.sesion===k&&s.sesBtnActive]}
                onPress={()=>setOrdF(p=>({...p,sesion:k}))}>
                <Text style={[s.sesTxt,ordF.sesion===k&&{color:'#fff',fontWeight:'700'}]}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput style={[s.fld,{marginBottom:12}]} value={ordF.observaciones}
            onChangeText={v=>setOrdF(p=>({...p,observaciones:v}))}
            placeholder="Observaciones (opcional)" placeholderTextColor={Colors.textMuted}/>

          <TouchableOpacity style={s.guardarBtn} onPress={guardarOrdeno}>
            <Text style={s.guardarTxt}>Guardar ordeño</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Historial */}
      <Text style={s.secTit}>Últimos ordeños</Text>
      {ordenos.length===0
        ? <Text style={s.empty}>Sin ordeños registrados. Toca + para empezar.</Text>
        : ordenos.map(o=>(
          <View key={o.id} style={s.ordRow}>
            <Icono name={o.sesion==='am'?'manana':o.sesion==='pm'?'tarde':'leche'} />
            <View style={{flex:1}}>
              <Text style={s.ordNombre}>{o.nombre_lote||'Animal #'+o.animal_id}</Text>
              <Text style={s.ordFecha}>{formatDate(o.fecha)} · {o.sesion.toUpperCase()}</Text>
            </View>
            <Text style={s.ordLitros}>{formatNumber(o.litros,1)} L</Text>
          </View>
        ))
      }

      {/* Accesos */}
      <Text style={[s.secTit,{marginTop:20}]}>Módulos</Text>
      <View style={s.modsRow}>
        {[
          {l:'Ver animales',i:'paw-outline',c:Colors.secondary,nav:()=>navigation.navigate('Animales')},
          {l:'Reportes',i:'bar-chart-outline',c:Colors.secondary,nav:()=>navigation.navigate('Finanzas',{screen:'Reportes'})},
        ].map((m,i)=>(
          <TouchableOpacity key={i} style={[s.modBtn,{borderTopColor:m.c}]} onPress={m.nav}>
            <Ionicons name={m.i} size={22} color={m.c}/>
            <Text style={s.modLbl}>{m.l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={{height:40}}/>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  grafica:{backgroundColor:Colors.surface,borderRadius:BorderRadius.lg,padding:Spacing.base,marginHorizontal:Spacing.base,marginBottom:Spacing.lg,...Shadows.small},
  graficaTit:{fontSize:15,fontWeight:'700',color:Colors.textPrimary,marginBottom:Spacing.sm},
  c:{flex:1,backgroundColor:Colors.background},
  statsRow:{flexDirection:'row',flexWrap:'wrap',gap:10,padding:Spacing.base},
  statCard:{width:'47%',backgroundColor:Colors.surface,borderRadius:BorderRadius.lg,padding:Spacing.md,alignItems:'center',...Shadows.small,gap:4},
  statVal:{color:Colors.textPrimary,fontSize:20,fontWeight:'800'},
  statLbl:{fontSize:11,color:Colors.textMuted,textAlign:'center'},
  secRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:Spacing.sm,marginTop:4},
  secTit:{fontSize:16,fontWeight:'700',color:Colors.textPrimary,paddingHorizontal:Spacing.base,marginBottom:10,marginTop:8},
  addBtn:{width:34,height:34,borderRadius:17,alignItems:'center',justifyContent:'center',marginRight:Spacing.base},
  form:{backgroundColor:Colors.surface,marginHorizontal:Spacing.base,borderRadius:BorderRadius.xl,padding:Spacing.base,...Shadows.small,marginBottom:16},
  fldLbl:{fontSize:12,fontWeight:'600',color:Colors.textSecondary,marginBottom:4},
  fld:{borderWidth:1.5,borderColor:Colors.border,borderRadius:BorderRadius.md,paddingHorizontal:10,paddingVertical:9,fontSize:14,color:Colors.textPrimary,backgroundColor:'#F8FAF8'},
  vacaBtn:{paddingHorizontal:12,paddingVertical:8,borderRadius:BorderRadius.full,borderWidth:1.5,borderColor:Colors.border,backgroundColor:Colors.surfaceAlt},
  vacaBtnSel:{backgroundColor:Colors.success,borderColor:Colors.success},
  vacaBtnTxt:{fontSize:13,fontWeight:'600',color:Colors.textPrimary},
  sesBtn:{flex:1,paddingVertical:8,borderRadius:BorderRadius.md,borderWidth:1.5,borderColor:Colors.border,alignItems:'center'},
  sesBtnActive:{backgroundColor:Colors.success,borderColor:Colors.success},
  sesTxt:{fontSize:12,fontWeight:'600',color:Colors.textSecondary},
  guardarBtn:{backgroundColor:Colors.success,borderRadius:BorderRadius.xl,paddingVertical:13,alignItems:'center'},
  guardarTxt:{fontSize:15,fontWeight:'800',color:'#fff'},
  ordRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:12,paddingHorizontal:Spacing.base,borderBottomWidth:1,borderBottomColor:Colors.borderLight,backgroundColor:Colors.surface},
  ordSes:{fontSize:22,width:36,textAlign:'center'},
  ordNombre:{fontSize:14,fontWeight:'600',color:Colors.textPrimary},
  ordFecha:{fontSize:12,color:Colors.textMuted},
  ordLitros:{fontSize:17,fontWeight:'800',color:Colors.success},
  empty:{fontSize:13,color:Colors.textMuted,textAlign:'center',paddingVertical:24,paddingHorizontal:32},
  modsRow:{flexDirection:'row',gap:12,paddingHorizontal:Spacing.base,marginBottom:12},
  modBtn:{flex:1,backgroundColor:Colors.surface,borderRadius:BorderRadius.xl,padding:Spacing.base,alignItems:'center',gap:8,...Shadows.small},
  modLbl:{fontSize:13,fontWeight:'700',color:Colors.textPrimary,textAlign:'center'},
});
