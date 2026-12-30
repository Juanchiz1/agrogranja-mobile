// src/screens/personas/PersonaDetailScreen.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, Linking, Image, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dbGet, dbQuery, dbRun, insertRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Card, Button } from '../../components/common';
import { Colors, Spacing, BorderRadius } from '../../utils/theme';
import { formatDate, formatCurrency, tipoPersonaLabel, nowISO, todayISO, parseNumero } from '../../utils/helpers';

const TIPO_COLOR = {
  trabajador:Colors.personas, proveedor:Colors.inventario,
  comprador:Colors.success, vecino:Colors.textMuted,
  familiar:Colors.accent, contacto:Colors.tareas, otro:Colors.textMuted,
};
const TIPO_EMOJI = {
  trabajador:'👷', proveedor:'🏪', comprador:'🤝',
  vecino:'🏠', familiar:'👨‍👩‍👧', contacto:'📇', otro:'👤',
};

const HORAS_JORNAL = 8;

// Fuera del componente para que el teclado no se cierre al escribir
const Fld = ({label, value, onChange, placeholder, keyboard, style}) => (
  <View style={[{marginBottom:10}, style]}>
    {label?<Text style={s.fldLbl}>{label}</Text>:null}
    <TextInput style={s.fld} value={value} onChangeText={onChange}
      placeholder={placeholder} keyboardType={keyboard||'default'}
      placeholderTextColor={Colors.textMuted}/>
  </View>
);

export default function PersonaDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [persona, setPersona] = useState(null);
  const [tab, setTab] = useState('info');
  const [labores, setLabores] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [totalPagado, setTotalPagado] = useState(0);
  const [showLaborForm, setShowLaborForm] = useState(false);
  const [showPagoForm, setShowPagoForm] = useState(false);
  const [laborF, setLaborF] = useState({ descripcion:'', fecha:todayISO(), horas:'', valor_dia:'', total:'' });
  const [pagoF, setPagoF] = useState({ concepto:'', valor:'', fecha:todayISO(), metodo:'efectivo' });

  useEffect(() => {
    load();
    const unsub = navigation.addListener('focus', load);
    return () => unsub && unsub();
  }, [id]);

  const load = async () => {
    const p = await dbGet('SELECT * FROM personas WHERE id=?', [id]);
    setPersona(p);
    const [labs, pgs] = await Promise.all([
      dbQuery('SELECT * FROM persona_labores WHERE persona_id=? ORDER BY fecha DESC LIMIT 20', [id]),
      dbQuery('SELECT * FROM persona_pagos WHERE persona_id=? ORDER BY fecha DESC LIMIT 20', [id]),
    ]);
    setLabores(labs || []);
    setPagos(pgs || []);
    const tot = await dbGet('SELECT COALESCE(SUM(valor),0) as t FROM persona_pagos WHERE persona_id=?', [id]);
    setTotalPagado(tot?.t || 0);
  };

  const eliminar = () => Alert.alert('Eliminar persona', '¿Confirmar?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: async () => {
      await dbRun('DELETE FROM personas WHERE id=?', [id]);
      navigation.goBack();
    }},
  ]);

  const guardarLabor = async () => {
    if (!laborF.descripcion.trim()) { Alert.alert('Requerido', 'Descripción requerida.'); return; }
    const total = laborF.total ? parseNumero(laborF.total) :
      laborF.valor_dia ? Math.round((parseNumero(laborF.valor_dia) || 0) * (parseNumero(laborF.horas) ?? HORAS_JORNAL) / HORAS_JORNAL) : null;
    try {
      await insertRecord('persona_labores', {
        persona_id: id, usuario_id: usuario.id,
        descripcion: laborF.descripcion.trim(), fecha: laborF.fecha,
        horas: laborF.horas ? parseNumero(laborF.horas) : null,
        valor_dia: laborF.valor_dia ? parseNumero(laborF.valor_dia) : null,
        total_pagar: total,
        pendiente_sync: 1, creado_en: nowISO(),
      });
      setLaborF({ descripcion:'', fecha:todayISO(), horas:'', valor_dia:'', total:'' });
      setShowLaborForm(false); load();
      Alert.alert('✅', 'Labor registrada.' + (total ? ` Total: ${formatCurrency(total)}` : ''));
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const guardarPago = async () => {
    if (!(parseNumero(pagoF.valor) > 0) || !pagoF.concepto.trim()) { Alert.alert('Requerido', 'Escribe el concepto y un valor válido.'); return; }
    try {
      await insertRecord('persona_pagos', {
        persona_id: id, usuario_id: usuario.id,
        concepto: pagoF.concepto.trim(), valor: parseNumero(pagoF.valor),
        fecha: pagoF.fecha, metodo_pago: pagoF.metodo,
        pendiente_sync: 1, creado_en: nowISO(),
      });
      // Registrar como gasto
      await insertRecord('gastos', {
        usuario_id: usuario.id,
        categoria: 'Mano de obra',
        descripcion: `Pago a ${persona?.nombre} — ${pagoF.concepto}`,
        valor: parseNumero(pagoF.valor),
        fecha: pagoF.fecha, proveedor: persona?.nombre,
        pendiente_sync: 1, creado_en: nowISO(),
      });
      setPagoF({ concepto:'', valor:'', fecha:todayISO(), metodo:'efectivo' });
      setShowPagoForm(false); load();
      Alert.alert('✅', `Pago de ${formatCurrency(parseNumero(pagoF.valor))} registrado y agregado a gastos.`);
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const llamar = () => {
    if (!persona?.telefono) return;
    Linking.openURL(`tel:${persona.telefono}`);
  };

  const whatsapp = () => {
    if (!persona?.telefono) return;
    const num = persona.telefono.replace(/\D/g,'');
    Linking.openURL(`https://wa.me/${num.length === 10 ? `57${num}` : num}`);
  };

  if (!persona) return <View style={s.container}/>;
  const tc = TIPO_COLOR[persona.tipo] || Colors.primary;

  const TABS = [
    {k:'info',l:'Info',i:'person-outline'},
    {k:'labores',l:'Labores',i:'construct-outline'},
    {k:'pagos',l:'Pagos',i:'cash-outline'},
  ];

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, {backgroundColor:tc}]}>
        {persona.foto
          ? <Image source={{uri:persona.foto}} style={s.foto}/>
          : <View style={s.avatarWrap}>
              <Text style={s.avatarEmoji}>{TIPO_EMOJI[persona.tipo]||'👤'}</Text>
            </View>
        }
        <Text style={s.headerNombre}>{persona.nombre}</Text>
        <View style={[s.tipoBadge,{backgroundColor:'rgba(255,255,255,0.2)'}]}>
          <Text style={s.tipoTxt}>{tipoPersonaLabel[persona.tipo]||persona.tipo}</Text>
        </View>
        {/* Acciones rápidas */}
        <View style={s.headerActions}>
          {persona.telefono&&(
            <>
              <TouchableOpacity style={s.headerBtn} onPress={llamar}>
                <Ionicons name="call" size={20} color="#fff"/>
                <Text style={s.headerBtnTxt}>Llamar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.headerBtn,{backgroundColor:'rgba(255,255,255,0.2)'}]} onPress={whatsapp}>
                <Ionicons name="logo-whatsapp" size={20} color="#fff"/>
                <Text style={s.headerBtnTxt}>WhatsApp</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      {/* Tabs */}
      <View style={s.tabs}>
        {TABS.map(t=>(
          <TouchableOpacity key={t.k} style={[s.tab,tab===t.k&&s.tabActive]} onPress={()=>setTab(t.k)}>
            <Ionicons name={t.i} size={14} color={tab===t.k?Colors.secondary:Colors.textMuted}/>
            <Text style={[s.tabTxt,tab===t.k&&s.tabTxtActive]}>{t.l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* ── INFO ── */}
        {tab==='info'&&(
          <View style={{padding:Spacing.base}}>
            {[
              {l:'Teléfono',v:persona.telefono,i:'call-outline'},
              {l:'Email',v:persona.email,i:'mail-outline'},
              {l:'Documento',v:persona.documento,i:'card-outline'},
              {l:'Cargo / Rol',v:persona.cargo,i:'briefcase-outline'},
              {l:'Dirección',v:persona.direccion,i:'location-outline'},
            ].filter(x=>x.v).map((x,i)=>(
              <View key={i} style={s.infoRow}>
                <Ionicons name={x.i} size={16} color={tc}/>
                <View style={{flex:1}}>
                  <Text style={s.infoL}>{x.l}</Text>
                  <Text style={s.infoV}>{x.v}</Text>
                </View>
              </View>
            ))}
            {persona.notas&&(
              <Card style={{marginTop:Spacing.md}}>
                <Text style={s.notasLbl}>📝 Notas</Text>
                <Text style={s.notasTxt}>{persona.notas}</Text>
              </Card>
            )}
            <View style={{flexDirection:'row',gap:10,marginTop:Spacing.xl}}>
              <Button title="Editar" icon="pencil-outline" variant="outline" style={{flex:1}}
                onPress={()=>navigation.navigate('PersonaForm',{id})}/>
              <Button title="Eliminar" icon="trash-outline" variant="danger" style={{flex:1}}
                onPress={eliminar}/>
            </View>
            <View style={{height:40}}/>
          </View>
        )}

        {/* ── LABORES ── */}
        {tab==='labores'&&(
          <View style={{padding:Spacing.base}}>
            <View style={s.secRow}>
              <Text style={s.secTit}>🔨 Historial de labores</Text>
              <TouchableOpacity style={[s.addBtn,{backgroundColor:Colors.personas}]}
                onPress={()=>setShowLaborForm(v=>!v)}>
                <Ionicons name={showLaborForm?'close':'add'} size={20} color="#fff"/>
              </TouchableOpacity>
            </View>
            {showLaborForm&&(
              <Card style={{marginBottom:12}}>
                <Fld label="Descripción de la labor *" value={laborF.descripcion}
                  onChange={v=>setLaborF(p=>({...p,descripcion:v}))} placeholder="Ej: Desmonte lote 2"/>
                <View style={{flexDirection:'row',gap:8}}>
                  <Fld label="Fecha" value={laborF.fecha} onChange={v=>setLaborF(p=>({...p,fecha:v}))}
                    placeholder="AAAA-MM-DD" style={{flex:1}}/>
                  <Fld label="Horas" value={laborF.horas} onChange={v=>setLaborF(p=>({...p,horas:v}))}
                    keyboard="decimal-pad" placeholder="8" style={{flex:1}}/>
                </View>
                <View style={{flexDirection:'row',gap:8}}>
                  <Fld label="Valor del jornal ($)" value={laborF.valor_dia} onChange={v=>setLaborF(p=>({...p,valor_dia:v}))}
                    keyboard="decimal-pad" placeholder="50000" style={{flex:1}}/>
                  <Fld label="Total ($)" value={laborF.total} onChange={v=>setLaborF(p=>({...p,total:v}))}
                    keyboard="decimal-pad" placeholder="Se calcula solo" style={{flex:1}}/>
                </View>
                <Button title="Registrar labor" onPress={guardarLabor} size="sm" style={{marginTop:4}}/>
              </Card>
            )}
            {labores.length===0
              ? <Text style={s.empty}>Sin labores registradas</Text>
              : labores.map(l=>(
                <View key={l.id} style={s.laborItem}>
                  <View style={{flex:1}}>
                    <Text style={s.laborDesc}>{l.descripcion}</Text>
                    <Text style={s.laborMeta}>{formatDate(l.fecha)}
                      {l.horas?` · ${l.horas}h`:''}</Text>
                  </View>
                  {l.total_pagar>0&&<Text style={s.laborTotal}>{formatCurrency(l.total_pagar)}</Text>}
                </View>
              ))
            }
            <View style={{height:40}}/>
          </View>
        )}

        {/* ── PAGOS ── */}
        {tab==='pagos'&&(
          <View style={{padding:Spacing.base}}>
            {/* Resumen */}
            <View style={s.pagoResumen}>
              <Text style={s.pagoResumenLbl}>Total pagado</Text>
              <Text style={s.pagoResumenVal}>{formatCurrency(totalPagado)}</Text>
            </View>
            <View style={s.secRow}>
              <Text style={s.secTit}>💰 Historial de pagos</Text>
              <TouchableOpacity style={[s.addBtn,{backgroundColor:Colors.success}]}
                onPress={()=>setShowPagoForm(v=>!v)}>
                <Ionicons name={showPagoForm?'close':'add'} size={20} color="#fff"/>
              </TouchableOpacity>
            </View>
            {showPagoForm&&(
              <Card style={{marginBottom:12}}>
                <Fld label="Concepto *" value={pagoF.concepto} onChange={v=>setPagoF(p=>({...p,concepto:v}))}
                  placeholder="Ej: Pago semana del 14 al 18"/>
                <View style={{flexDirection:'row',gap:8}}>
                  <Fld label="Valor $" value={pagoF.valor} onChange={v=>setPagoF(p=>({...p,valor:v}))}
                    keyboard="decimal-pad" placeholder="200000" style={{flex:1}}/>
                  <Fld label="Fecha" value={pagoF.fecha} onChange={v=>setPagoF(p=>({...p,fecha:v}))}
                    placeholder="AAAA-MM-DD" style={{flex:1}}/>
                </View>
                <Text style={s.fldLbl}>Método de pago</Text>
                <View style={{flexDirection:'row',gap:8,marginBottom:10}}>
                  {['efectivo','transferencia','otro'].map(m=>(
                    <TouchableOpacity key={m} style={[s.metBtn,pagoF.metodo===m&&s.metBtnActive]}
                      onPress={()=>setPagoF(p=>({...p,metodo:m}))}>
                      <Text style={[s.metBtnTxt,pagoF.metodo===m&&{color:'#fff'}]}>
                        {m==='efectivo'?'💵 Efectivo':m==='transferencia'?'📱 Transferencia':'📋 Otro'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Button title="Registrar pago" onPress={guardarPago} size="sm" style={{marginTop:4}}/>
              </Card>
            )}
            {pagos.length===0
              ? <Text style={s.empty}>Sin pagos registrados</Text>
              : pagos.map(p=>(
                <View key={p.id} style={s.pagoItem}>
                  <View style={s.pagoIcon}>
                    <Ionicons name="cash-outline" size={20} color={Colors.success}/>
                  </View>
                  <View style={{flex:1}}>
                    <Text style={s.pagoConcepto}>{p.concepto}</Text>
                    <Text style={s.pagoMeta}>{formatDate(p.fecha)} · {p.metodo_pago||'efectivo'}</Text>
                  </View>
                  <Text style={s.pagoValor}>{formatCurrency(p.valor)}</Text>
                </View>
              ))
            }
            <View style={{height:40}}/>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container:{flex:1,backgroundColor:Colors.background},
  header:{alignItems:'center',paddingTop:30,paddingBottom:24,paddingHorizontal:Spacing.base,gap:8},
  foto:{width:80,height:80,borderRadius:40,borderWidth:3,borderColor:'rgba(255,255,255,0.5)'},
  avatarWrap:{width:80,height:80,borderRadius:40,backgroundColor:'rgba(255,255,255,0.2)',alignItems:'center',justifyContent:'center'},
  avatarEmoji:{fontSize:38},
  headerNombre:{fontSize:22,fontWeight:'800',color:'#fff',textAlign:'center'},
  tipoBadge:{paddingHorizontal:12,paddingVertical:4,borderRadius:999},
  tipoTxt:{fontSize:13,color:'#fff',fontWeight:'700'},
  headerActions:{flexDirection:'row',gap:10,marginTop:4},
  headerBtn:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'rgba(0,0,0,0.2)',paddingHorizontal:16,paddingVertical:8,borderRadius:999},
  headerBtnTxt:{fontSize:13,color:'#fff',fontWeight:'600'},
  tabs:{flexDirection:'row',backgroundColor:Colors.surface,borderBottomWidth:1,borderBottomColor:Colors.border},
  tab:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5,paddingVertical:12,borderBottomWidth:2,borderBottomColor:'transparent'},
  tabActive:{borderBottomColor:Colors.secondary},
  tabTxt:{fontSize:12,fontWeight:'600',color:Colors.textMuted},
  tabTxtActive:{color:Colors.secondary},
  infoRow:{flexDirection:'row',alignItems:'flex-start',gap:12,paddingVertical:12,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  infoL:{fontSize:11,color:Colors.textMuted},
  infoV:{fontSize:14,fontWeight:'600',color:Colors.textPrimary},
  notasLbl:{fontSize:13,fontWeight:'700',color:Colors.textSecondary,marginBottom:4},
  notasTxt:{fontSize:14,color:Colors.textPrimary,lineHeight:20},
  secRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:Spacing.md},
  secTit:{fontSize:16,fontWeight:'700',color:Colors.textPrimary},
  addBtn:{width:32,height:32,borderRadius:16,alignItems:'center',justifyContent:'center'},
  fldLbl:{fontSize:12,fontWeight:'600',color:Colors.textSecondary,marginBottom:4},
  fld:{borderWidth:1.5,borderColor:Colors.border,borderRadius:BorderRadius.md,paddingHorizontal:10,paddingVertical:9,fontSize:14,color:Colors.textPrimary,backgroundColor:'#F8FAF8'},
  laborItem:{flexDirection:'row',alignItems:'center',paddingVertical:12,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  laborDesc:{fontSize:14,fontWeight:'600',color:Colors.textPrimary},
  laborMeta:{fontSize:12,color:Colors.textMuted,marginTop:2},
  laborTotal:{fontSize:14,fontWeight:'700',color:Colors.success},
  pagoResumen:{backgroundColor:Colors.success+'15',borderRadius:BorderRadius.lg,padding:Spacing.base,flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:Spacing.lg,borderLeftWidth:3,borderLeftColor:Colors.success},
  pagoResumenLbl:{fontSize:14,color:Colors.textSecondary,fontWeight:'600'},
  pagoResumenVal:{fontSize:20,fontWeight:'800',color:Colors.success},
  pagoItem:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  pagoIcon:{width:40,height:40,borderRadius:20,backgroundColor:Colors.success+'15',alignItems:'center',justifyContent:'center'},
  pagoConcepto:{fontSize:14,fontWeight:'600',color:Colors.textPrimary},
  pagoMeta:{fontSize:12,color:Colors.textMuted,marginTop:2},
  pagoValor:{fontSize:15,fontWeight:'800',color:Colors.success},
  metBtn:{flex:1,paddingVertical:8,borderRadius:BorderRadius.md,borderWidth:1.5,borderColor:Colors.border,alignItems:'center'},
  metBtnActive:{backgroundColor:Colors.success,borderColor:Colors.success},
  metBtnTxt:{fontSize:11,fontWeight:'600',color:Colors.textSecondary,textAlign:'center'},
  empty:{fontSize:13,color:Colors.textMuted,textAlign:'center',paddingVertical:24},
});
