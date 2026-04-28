// src/screens/animales/AnimalDetailScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image, Alert, TextInput, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbGet, dbQuery, dbRun, insertRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Card, Button, SelectField } from '../../components/common';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatDate, estadoAnimalLabel, especieAnimalEmoji, formatNumber, nowISO, todayISO } from '../../utils/helpers';

const ESTADO_COLORS = { activo: Colors.success, vendido: Colors.info, muerte: Colors.danger };
const TIPO_EVENTO = [
  {value:'vacunacion',label:'💉 Vacunación'},{value:'traslado',label:'🚚 Traslado'},
  {value:'enfermedad',label:'🤒 Enfermedad'},{value:'tratamiento',label:'💊 Tratamiento'},
  {value:'monta',label:'🐄 Monta/Reproducción'},{value:'parto',label:'🐣 Parto'},
  {value:'desparasitacion',label:'🧪 Desparasitación'},{value:'peso',label:'⚖️ Registro de peso'},
  {value:'produccion',label:'🥛 Producción'},{value:'venta_parcial',label:'💰 Venta parcial'},
  {value:'nota',label:'📝 Nota general'},{value:'otro',label:'📋 Otro'},
];
const TIPO_PROD = [{value:'litros_leche',label:'🥛 Litros de leche'},{value:'huevos',label:'🥚 Huevos'},{value:'lana',label:'🧶 Lana (kg)'},{value:'miel',label:'🍯 Miel (kg)'},{value:'carne',label:'🥩 Carne (kg)'},{value:'otro',label:'📦 Otro'}];

export default function AnimalDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [animal, setAnimal] = useState(null);
  const [eventos, setEventos] = useState([]);
  const [pesos, setPesos] = useState([]);
  const [producciones, setProducciones] = useState([]);
  const [showEvt, setShowEvt] = useState(false);
  const [showProd, setShowProd] = useState(false);
  const [showPeso, setShowPeso] = useState(false);

  const [evtForm, setEvtForm] = useState({ tipo:'nota', titulo:'', descripcion:'', fecha:todayISO(), genera_gasto:false, valor_gasto:'', proveedor:'' });
  const [prodForm, setProdForm] = useState({ tipo_prod:'litros_leche', cantidad:'', fecha:todayISO(), precio_unitario:'', genera_ingreso:true });
  const [pesoForm, setPesoForm] = useState({ peso:'', fecha:todayISO() });

  useFocusEffect(useCallback(() => { loadData(); }, [id]));

  const loadData = async () => {
    const a = await dbGet('SELECT * FROM animales WHERE id=?', [id]);
    setAnimal(a);
    const evts = await dbQuery('SELECT * FROM animal_eventos WHERE animal_id=? ORDER BY fecha DESC, creado_en DESC LIMIT 20', [id]);
    setEventos(evts);
    const ps = await dbQuery('SELECT * FROM animal_pesos WHERE animal_id=? ORDER BY fecha DESC LIMIT 10', [id]);
    setPesos(ps);
    const prods = await dbQuery('SELECT * FROM animal_produccion WHERE animal_id=? ORDER BY fecha DESC LIMIT 10', [id]);
    setProducciones(prods);
  };

  const handleDelete = () => {
    Alert.alert('Eliminar animal','¿Confirmar eliminación?',[
      {text:'Cancelar',style:'cancel'},
      {text:'Eliminar',style:'destructive',onPress:async()=>{ await dbRun('DELETE FROM animales WHERE id=?',[id]); navigation.goBack(); }},
    ]);
  };

  const guardarEvento = async () => {
    if (!evtForm.titulo.trim()) { Alert.alert('Requerido','Escribe un título.'); return; }
    await insertRecord('animal_eventos',{
      animal_id:id, usuario_id:usuario.id,
      tipo:evtForm.tipo, titulo:evtForm.titulo.trim(),
      descripcion:evtForm.descripcion.trim()||null, fecha:evtForm.fecha,
      pendiente_sync:1, creado_en:nowISO(),
    });
    // Si genera gasto, registrarlo
    if (evtForm.genera_gasto && evtForm.valor_gasto) {
      await insertRecord('gastos',{
        usuario_id:usuario.id, animal_id:id,
        categoria:'Veterinario',
        descripcion:`${TIPO_EVENTO.find(t=>t.value===evtForm.tipo)?.label||evtForm.tipo} — ${animal?.nombre_lote||animal?.especie}`,
        valor:parseFloat(evtForm.valor_gasto),
        fecha:evtForm.fecha, proveedor:evtForm.proveedor||null,
        pendiente_sync:1, creado_en:nowISO(),
      });
    }
    setEvtForm({tipo:'nota',titulo:'',descripcion:'',fecha:todayISO(),genera_gasto:false,valor_gasto:'',proveedor:''});
    setShowEvt(false);
    loadData();
    Alert.alert('✅ Guardado','Evento registrado.');
  };

  const guardarProduccion = async () => {
    if (!prodForm.cantidad) { Alert.alert('Requerido','Ingresa la cantidad.'); return; }
    const cant = parseFloat(prodForm.cantidad);
    const precio = prodForm.precio_unitario ? parseFloat(prodForm.precio_unitario) : null;
    const total = precio ? cant * precio : null;
    await insertRecord('animal_produccion',{
      animal_id:id, usuario_id:usuario.id,
      tipo_produccion:prodForm.tipo_prod, cantidad:cant,
      unidad:prodForm.tipo_prod.includes('litros')?'litros':prodForm.tipo_prod.includes('huevos')?'unidades':'kg',
      precio_unitario:precio, valor_total:total,
      fecha:prodForm.fecha, vendido:0,
      ingreso_creado:prodForm.genera_ingreso&&total?1:0,
      pendiente_sync:1, creado_en:nowISO(),
    });
    // Si genera ingreso
    if (prodForm.genera_ingreso && total) {
      await insertRecord('ingresos',{
        usuario_id:usuario.id, animal_id:id,
        tipo:'produccion_animal',
        descripcion:`${TIPO_PROD.find(t=>t.value===prodForm.tipo_prod)?.label||prodForm.tipo_prod} — ${animal?.nombre_lote||animal?.especie}`,
        cantidad:cant, valor_total:total, precio_unitario:precio,
        fecha:prodForm.fecha, pendiente_sync:1, creado_en:nowISO(),
      });
    }
    setProdForm({tipo_prod:'litros_leche',cantidad:'',fecha:todayISO(),precio_unitario:'',genera_ingreso:true});
    setShowProd(false);
    loadData();
    Alert.alert('✅ Guardado','Producción registrada'+(prodForm.genera_ingreso&&total?' e ingreso creado.':'.'));
  };

  const guardarPeso = async () => {
    if (!pesoForm.peso) { Alert.alert('Requerido','Ingresa el peso.'); return; }
    await insertRecord('animal_pesos',{
      animal_id:id, usuario_id:usuario.id,
      peso:parseFloat(pesoForm.peso), unidad:animal?.unidad_peso||'kg',
      fecha:pesoForm.fecha, pendiente_sync:1, creado_en:nowISO(),
    });
    await dbRun('UPDATE animales SET peso_promedio=?,actualizado_en=? WHERE id=?',[parseFloat(pesoForm.peso),nowISO(),id]);
    setPesoForm({peso:'',fecha:todayISO()});
    setShowPeso(false);
    loadData();
  };

  if (!animal) return null;
  const ec = ESTADO_COLORS[animal.estado] || Colors.primary;

  const EVT_EMOJI = {vacunacion:'💉',traslado:'🚚',enfermedad:'🤒',tratamiento:'💊',monta:'🐄',parto:'🐣',desparasitacion:'🧪',peso:'⚖️',produccion:'🥛',venta_parcial:'💰',nota:'📝',otro:'📋'};

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Banner con foto o emoji */}
      {animal.foto ? (
        <Image source={{uri:animal.foto}} style={styles.foto}/>
      ):(
        <View style={[styles.banner,{backgroundColor:ec}]}>
          <Text style={styles.bannerEmoji}>{especieAnimalEmoji(animal.especie)}</Text>
          {animal.favorito===1&&<Text style={styles.favorito}>⭐ Favorito</Text>}
        </View>
      )}

      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{flex:1}}>
            <Text style={styles.nombre}>{animal.nombre_lote||animal.especie}</Text>
            <Text style={styles.especie}>{animal.especie} · {animal.etapa_vida}</Text>
          </View>
          <View style={[styles.estadoBadge,{backgroundColor:ec+'20'}]}>
            <Text style={[styles.estadoTxt,{color:ec}]}>{estadoAnimalLabel[animal.estado]||animal.estado}</Text>
          </View>
        </View>

        {/* Info grid */}
        <View style={styles.infoGrid}>
          {[
            {l:'Cantidad',v:`${animal.cantidad} cabeza${animal.cantidad!==1?'s':''}`,i:'layers-outline'},
            {l:'Peso promedio',v:animal.peso_promedio?`${formatNumber(animal.peso_promedio)} ${animal.unidad_peso}`:'—',i:'barbell-outline'},
            {l:'Ubicación',v:animal.ubicacion||'—',i:'location-outline'},
            {l:'Ingreso',v:formatDate(animal.fecha_ingreso),i:'calendar-outline'},
            ...(animal.produccion?[{l:'Producción',v:animal.produccion,i:'egg-outline'}]:[]),
            ...(animal.valor_venta?[{l:'Valor venta',v:formatCurrency(animal.valor_venta),i:'cash-outline'}]:[]),
          ].map((x,i)=>(
            <View key={i} style={styles.infoItem}>
              <Ionicons name={x.i} size={14} color={Colors.textMuted}/>
              <View><Text style={styles.infoL}>{x.l}</Text><Text style={styles.infoV}>{x.v}</Text></View>
            </View>
          ))}
        </View>

        {animal.notas&&<Card style={{marginBottom:Spacing.md}}><Text style={styles.notasLbl}>📝 Notas</Text><Text style={styles.notasTxt}>{animal.notas}</Text></Card>}

        {/* Acciones */}
        <View style={styles.actions}>
          <Button title="Editar" icon="pencil-outline" variant="outline" style={{flex:1}} onPress={()=>navigation.navigate('AnimalForm',{id})}/>
          <Button title="Eliminar" icon="trash-outline" variant="danger" style={{flex:1}} onPress={handleDelete}/>
        </View>

        {/* Registro de pesos */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>⚖️ Registro de pesos</Text>
          <TouchableOpacity onPress={()=>setShowPeso(!showPeso)} style={styles.addBtn}>
            <Ionicons name="add" size={20} color={Colors.white}/>
          </TouchableOpacity>
        </View>
        {showPeso&&(
          <Card>
            <View style={{flexDirection:'row',gap:8}}>
              <View style={{flex:1}}>
                <Text style={styles.fldLbl}>Peso ({animal.unidad_peso||'kg'})</Text>
                <TextInput style={styles.fld} value={pesoForm.peso} onChangeText={v=>setPesoForm(p=>({...p,peso:v}))} keyboardType="decimal-pad" placeholder="125.5"/>
              </View>
              <View style={{flex:1}}>
                <Text style={styles.fldLbl}>Fecha</Text>
                <TextInput style={styles.fld} value={pesoForm.fecha} onChangeText={v=>setPesoForm(p=>({...p,fecha:v}))} placeholder="AAAA-MM-DD"/>
              </View>
            </View>
            <Button title="Guardar peso" onPress={guardarPeso} size="sm" style={{marginTop:8}}/>
          </Card>
        )}
        {pesos.map(p=>(
          <View key={p.id} style={styles.pesoItem}>
            <Ionicons name="barbell-outline" size={16} color={Colors.animales}/>
            <Text style={styles.pesoVal}>{formatNumber(p.peso)} {p.unidad}</Text>
            <Text style={styles.pesoFecha}>{formatDate(p.fecha)}</Text>
          </View>
        ))}
        {!pesos.length&&<Text style={styles.emptyTxt}>Sin registros de peso</Text>}

        {/* Producción */}
        <View style={[styles.sectionRow,{marginTop:Spacing.lg}]}>
          <Text style={styles.sectionTitle}>🥛 Producción</Text>
          <TouchableOpacity onPress={()=>setShowProd(!showProd)} style={[styles.addBtn,{backgroundColor:Colors.success}]}>
            <Ionicons name="add" size={20} color={Colors.white}/>
          </TouchableOpacity>
        </View>
        {showProd&&(
          <Card>
            <Text style={styles.fldLbl}>Tipo de producción</Text>
            <SelectField value={prodForm.tipo_prod} options={TIPO_PROD} onSelect={v=>setProdForm(p=>({...p,tipo_prod:v}))} style={{marginBottom:8}}/>
            <View style={{flexDirection:'row',gap:8,marginBottom:8}}>
              <View style={{flex:1}}>
                <Text style={styles.fldLbl}>Cantidad</Text>
                <TextInput style={styles.fld} value={prodForm.cantidad} onChangeText={v=>setProdForm(p=>({...p,cantidad:v}))} keyboardType="decimal-pad" placeholder="15"/>
              </View>
              <View style={{flex:1}}>
                <Text style={styles.fldLbl}>Precio unitario ($)</Text>
                <TextInput style={styles.fld} value={prodForm.precio_unitario} onChangeText={v=>setProdForm(p=>({...p,precio_unitario:v}))} keyboardType="decimal-pad" placeholder="1200"/>
              </View>
            </View>
            <View style={{flexDirection:'row',gap:8,marginBottom:8}}>
              <View style={{flex:1}}>
                <Text style={styles.fldLbl}>Fecha</Text>
                <TextInput style={styles.fld} value={prodForm.fecha} onChangeText={v=>setProdForm(p=>({...p,fecha:v}))} placeholder="AAAA-MM-DD"/>
              </View>
            </View>
            <TouchableOpacity style={styles.checkRow} onPress={()=>setProdForm(p=>({...p,genera_ingreso:!p.genera_ingreso}))}>
              <View style={[styles.chkBox,prodForm.genera_ingreso&&styles.chkBoxSel]}>
                {prodForm.genera_ingreso&&<Ionicons name="checkmark" size={13} color="#fff"/>}
              </View>
              <Text style={styles.chkLbl}>Registrar como ingreso automáticamente</Text>
            </TouchableOpacity>
            <Button title="Guardar producción" onPress={guardarProduccion} size="sm" style={{marginTop:8}}/>
          </Card>
        )}
        {producciones.map(p=>(
          <View key={p.id} style={styles.prodItem}>
            <Text style={styles.prodEmoji}>🥛</Text>
            <View style={{flex:1}}>
              <Text style={styles.prodTipo}>{p.tipo_produccion}</Text>
              <Text style={styles.prodFecha}>{formatDate(p.fecha)}</Text>
            </View>
            <View style={{alignItems:'flex-end'}}>
              <Text style={styles.prodCant}>{formatNumber(p.cantidad)} {p.unidad}</Text>
              {p.valor_total?<Text style={styles.prodValor}>{formatCurrency(p.valor_total)}</Text>:null}
            </View>
          </View>
        ))}
        {!producciones.length&&<Text style={styles.emptyTxt}>Sin registros de producción</Text>}

        {/* Historial de eventos */}
        <View style={[styles.sectionRow,{marginTop:Spacing.lg}]}>
          <Text style={styles.sectionTitle}>📋 Historial de eventos</Text>
          <TouchableOpacity onPress={()=>setShowEvt(!showEvt)} style={[styles.addBtn,{backgroundColor:Colors.tareas}]}>
            <Ionicons name="add" size={20} color={Colors.white}/>
          </TouchableOpacity>
        </View>
        {showEvt&&(
          <Card>
            <Text style={styles.fldLbl}>Tipo de evento</Text>
            <SelectField value={evtForm.tipo} options={TIPO_EVENTO} onSelect={v=>setEvtForm(p=>({...p,tipo:v}))} style={{marginBottom:8}}/>
            <Text style={styles.fldLbl}>Título *</Text>
            <TextInput style={[styles.fld,{marginBottom:8}]} value={evtForm.titulo} onChangeText={v=>setEvtForm(p=>({...p,titulo:v}))} placeholder="Ej: Vacuna contra fiebre aftosa"/>
            <Text style={styles.fldLbl}>Descripción</Text>
            <TextInput style={[styles.fld,{marginBottom:8,minHeight:60}]} value={evtForm.descripcion} onChangeText={v=>setEvtForm(p=>({...p,descripcion:v}))} placeholder="Detalles adicionales..." multiline/>
            <Text style={styles.fldLbl}>Fecha</Text>
            <TextInput style={[styles.fld,{marginBottom:8}]} value={evtForm.fecha} onChangeText={v=>setEvtForm(p=>({...p,fecha:v}))} placeholder="AAAA-MM-DD"/>
            <TouchableOpacity style={styles.checkRow} onPress={()=>setEvtForm(p=>({...p,genera_gasto:!p.genera_gasto}))}>
              <View style={[styles.chkBox,evtForm.genera_gasto&&styles.chkBoxSel]}>
                {evtForm.genera_gasto&&<Ionicons name="checkmark" size={13} color="#fff"/>}
              </View>
              <Text style={styles.chkLbl}>Este evento generó un gasto</Text>
            </TouchableOpacity>
            {evtForm.genera_gasto&&(
              <View style={{flexDirection:'row',gap:8,marginTop:8}}>
                <View style={{flex:1}}>
                  <Text style={styles.fldLbl}>Valor ($)</Text>
                  <TextInput style={styles.fld} value={evtForm.valor_gasto} onChangeText={v=>setEvtForm(p=>({...p,valor_gasto:v}))} keyboardType="decimal-pad" placeholder="50000"/>
                </View>
                <View style={{flex:1}}>
                  <Text style={styles.fldLbl}>Proveedor</Text>
                  <TextInput style={styles.fld} value={evtForm.proveedor} onChangeText={v=>setEvtForm(p=>({...p,proveedor:v}))} placeholder="Veterinaria..."/>
                </View>
              </View>
            )}
            <Button title="Guardar evento" onPress={guardarEvento} size="sm" style={{marginTop:10}}/>
          </Card>
        )}
        {eventos.length===0&&<Text style={styles.emptyTxt}>Sin eventos registrados. ¡Agrega el primero!</Text>}
        <View style={styles.timeline}>
          {eventos.map((evt,i)=>(
            <View key={evt.id} style={styles.timelineItem}>
              <View style={styles.tlLeft}>
                <View style={styles.tlDot}><Text style={styles.tlEmoji}>{EVT_EMOJI[evt.tipo]||'📋'}</Text></View>
                {i<eventos.length-1&&<View style={styles.tlLine}/>}
              </View>
              <View style={styles.tlContent}>
                <Text style={styles.tlTit}>{evt.titulo}</Text>
                {evt.descripcion&&<Text style={styles.tlDesc}>{evt.descripcion}</Text>}
                <Text style={styles.tlFecha}>{formatDate(evt.fecha)}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{height:40}}/>
      </View>
    </ScrollView>
  );
}

const styles=StyleSheet.create({
  container:{flex:1,backgroundColor:Colors.background},
  foto:{width:'100%',height:220},
  banner:{height:140,alignItems:'center',justifyContent:'center',gap:8},
  bannerEmoji:{fontSize:56},
  favorito:{fontSize:16,color:Colors.white,fontWeight:'700'},
  content:{padding:Spacing.base},
  header:{flexDirection:'row',alignItems:'flex-start',gap:8,marginBottom:Spacing.lg},
  nombre:{fontSize:22,fontWeight:'800',color:Colors.textPrimary},
  especie:{fontSize:14,color:Colors.textMuted,marginTop:2,textTransform:'capitalize'},
  estadoBadge:{paddingHorizontal:10,paddingVertical:4,borderRadius:999},
  estadoTxt:{fontSize:12,fontWeight:'700'},
  infoGrid:{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:Spacing.md},
  infoItem:{flexDirection:'row',gap:8,alignItems:'flex-start',width:'47%',backgroundColor:Colors.surface,borderRadius:BorderRadius.md,padding:Spacing.md,...Shadows.small},
  infoL:{fontSize:11,color:Colors.textMuted},
  infoV:{fontSize:13,fontWeight:'700',color:Colors.textPrimary},
  notasLbl:{fontSize:13,fontWeight:'700',color:Colors.textSecondary,marginBottom:4},
  notasTxt:{fontSize:14,color:Colors.textPrimary,lineHeight:20},
  actions:{flexDirection:'row',gap:Spacing.sm,marginBottom:Spacing.xl},
  sectionRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:Spacing.md},
  sectionTitle:{fontSize:16,fontWeight:'700',color:Colors.textPrimary},
  addBtn:{width:32,height:32,borderRadius:16,backgroundColor:Colors.animales,alignItems:'center',justifyContent:'center'},
  fldLbl:{fontSize:12,fontWeight:'600',color:Colors.textSecondary,marginBottom:4},
  fld:{borderWidth:1.5,borderColor:Colors.border,borderRadius:BorderRadius.md,paddingHorizontal:10,paddingVertical:9,fontSize:14,color:Colors.textPrimary,backgroundColor:'#F8FAF8'},
  checkRow:{flexDirection:'row',alignItems:'center',gap:10,marginTop:4},
  chkBox:{width:22,height:22,borderRadius:5,borderWidth:2,borderColor:Colors.border,alignItems:'center',justifyContent:'center'},
  chkBoxSel:{backgroundColor:Colors.secondary,borderColor:Colors.secondary},
  chkLbl:{fontSize:13,color:Colors.textPrimary,flex:1},
  pesoItem:{flexDirection:'row',alignItems:'center',gap:8,paddingVertical:10,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  pesoVal:{flex:1,fontSize:14,fontWeight:'600',color:Colors.animales},
  pesoFecha:{fontSize:12,color:Colors.textMuted},
  prodItem:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:10,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  prodEmoji:{fontSize:20},
  prodTipo:{fontSize:13,fontWeight:'600',color:Colors.textPrimary,textTransform:'capitalize'},
  prodFecha:{fontSize:12,color:Colors.textMuted},
  prodCant:{fontSize:14,fontWeight:'700',color:Colors.textPrimary},
  prodValor:{fontSize:12,color:Colors.success,fontWeight:'600'},
  emptyTxt:{fontSize:13,color:Colors.textMuted,textAlign:'center',paddingVertical:12},
  timeline:{gap:0},
  timelineItem:{flexDirection:'row',gap:12,paddingBottom:16},
  tlLeft:{alignItems:'center'},
  tlDot:{width:36,height:36,borderRadius:18,backgroundColor:Colors.secondary+'20',alignItems:'center',justifyContent:'center'},
  tlEmoji:{fontSize:18},
  tlLine:{width:2,flex:1,backgroundColor:Colors.borderLight,marginTop:4},
  tlContent:{flex:1,paddingTop:6},
  tlTit:{fontSize:14,fontWeight:'600',color:Colors.textPrimary},
  tlDesc:{fontSize:13,color:Colors.textSecondary,marginTop:2},
  tlFecha:{fontSize:12,color:Colors.textMuted,marginTop:4},
});
