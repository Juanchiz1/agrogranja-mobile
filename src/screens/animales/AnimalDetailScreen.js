// src/screens/animales/AnimalDetailScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, Alert, TextInput,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbGet, dbQuery, dbRun, insertRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Card, Button, SelectField } from '../../components/common';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, formatNumber, plural, estadoAnimalLabel, especieAnimalEmoji, nowISO, todayISO, parseNumero, parseEntero } from '../../utils/helpers';

const EC = { activo: Colors.success, vendido: Colors.info, muerte: Colors.danger };
const TIPOS_EVT = [
  {value:'vacunacion',label:'💉 Vacunación'},{value:'traslado',label:'🚚 Traslado'},
  {value:'enfermedad',label:'🤒 Enfermedad'},{value:'tratamiento',label:'💊 Tratamiento'},
  {value:'monta',label:'🐄 Monta/Reproducción'},{value:'parto',label:'🐣 Parto'},
  {value:'desparasitacion',label:'🧪 Desparasitación'},{value:'peso',label:'⚖️ Peso'},
  {value:'produccion',label:'🥛 Producción'},{value:'nota',label:'📝 Nota'},{value:'otro',label:'📋 Otro'},
];
const EVT_EMOJI = {vacunacion:'💉',traslado:'🚚',enfermedad:'🤒',tratamiento:'💊',monta:'🐄',parto:'🐣',desparasitacion:'🧪',peso:'⚖️',produccion:'🥛',nota:'📝',otro:'📋'};

// Fuera del componente: si se declaran adentro, React los recrea en cada letra
// y el teclado se cierra mientras se escribe.
const Fld = ({label,value,onChange,placeholder,keyboard,style:fstyle}) => (
  <View style={[{marginBottom:10},fstyle]}>
    {label?<Text style={st.fldLbl}>{label}</Text>:null}
    <TextInput style={st.fld} value={value} onChangeText={onChange}
      placeholder={placeholder} keyboardType={keyboard||'default'}
      placeholderTextColor={Colors.textMuted} />
  </View>
);

const ChkRow = ({label,val,onPress}) => (
  <TouchableOpacity style={st.chkRow} onPress={onPress}>
    <View style={[st.chkBox,val&&st.chkBoxSel]}>
      {val&&<Ionicons name="checkmark" size={13} color="#fff"/>}
    </View>
    <Text style={st.chkLbl}>{label}</Text>
  </TouchableOpacity>
);

export default function AnimalDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [animal, setAnimal] = useState(null);
  const [tab, setTab] = useState('info');
  const [eventos, setEventos] = useState([]);
  const [pesos, setPesos] = useState([]);
  const [ordenos, setOrdenos] = useState([]);
  const [postura, setPostura] = useState([]);
  const [reproduccion, setReproduccion] = useState([]);
  const [camadas, setCamadas] = useState([]);
  const [showEvtForm, setShowEvtForm] = useState(false);
  const [showPesoForm, setShowPesoForm] = useState(false);
  const [showOrdForm, setShowOrdForm] = useState(false);
  const [showPostForm, setShowPostForm] = useState(false);
  const [showRepForm, setShowRepForm] = useState(false);
  const [showCamForm, setShowCamForm] = useState(false);

  const [evtF, setEvtF] = useState({tipo:'nota',titulo:'',descripcion:'',fecha:todayISO(),genera_gasto:false,valor_gasto:'',proveedor:''});
  const [pesoF, setPesoF] = useState({peso:'',fecha:todayISO()});
  const [ordF, setOrdF] = useState({litros:'',sesion:'am',fecha:todayISO(),observaciones:''});
  const [postF, setPostF] = useState({huevos_total:'',huevos_rotos:'0',aves_presentes:'',alimento_kg:'',fecha:todayISO()});
  const [repF, setRepF] = useState({tipo_servicio:'monta_natural',fecha_servicio:todayISO(),macho_descripcion:'',fecha_probable_parto:'',observaciones:''});
  const [camF, setCamF] = useState({fecha_servicio:todayISO(),fecha_probable_parto:'',fecha_parto_real:'',lechones_nacidos_vivos:'',lechones_nacidos_muertos:'0',observaciones:''});

  useFocusEffect(useCallback(() => { load(); }, [id]));

  const load = async () => {
    const a = await dbGet('SELECT * FROM animales WHERE id=?', [id]);
    setAnimal(a);
    const [evts, ps, ords, post, rep, cam] = await Promise.all([
      dbQuery('SELECT * FROM animal_eventos WHERE animal_id=? ORDER BY fecha DESC LIMIT 20', [id]),
      dbQuery('SELECT * FROM animal_pesos WHERE animal_id=? ORDER BY fecha DESC LIMIT 10', [id]),
      dbQuery('SELECT * FROM animal_ordenos WHERE animal_id=? ORDER BY fecha DESC, sesion DESC LIMIT 15', [id]),
      dbQuery('SELECT * FROM avicola_postura WHERE animal_id=? ORDER BY fecha DESC LIMIT 15', [id]),
      dbQuery('SELECT * FROM animal_reproduccion WHERE animal_id=? ORDER BY fecha_servicio DESC LIMIT 10', [id]),
      dbQuery('SELECT * FROM porcicola_camadas WHERE cerda_id=? ORDER BY numero_camada DESC LIMIT 10', [id]),
    ]);
    setEventos(evts||[]); setPesos(ps||[]); setOrdenos(ords||[]);
    setPostura(post||[]); setReproduccion(rep||[]); setCamadas(cam||[]);
  };

  const eliminar = () => Alert.alert('Eliminar animal','¿Confirmar?',[
    {text:'Cancelar',style:'cancel'},
    {text:'Eliminar',style:'destructive',onPress:async()=>{ await dbRun('DELETE FROM animales WHERE id=?',[id]); navigation.goBack(); }},
  ]);

  const guardarEvt = async () => {
    if (!evtF.titulo.trim()) { Alert.alert('Requerido','Escribe un título.'); return; }
    if (evtF.genera_gasto && !(parseNumero(evtF.valor_gasto) > 0)) { Alert.alert('Requerido','Escribe el valor del gasto.'); return; }
    await insertRecord('animal_eventos',{animal_id:id,usuario_id:usuario.id,tipo:evtF.tipo,titulo:evtF.titulo.trim(),descripcion:evtF.descripcion||null,fecha:evtF.fecha,pendiente_sync:1,creado_en:nowISO()});
    if (evtF.genera_gasto && evtF.valor_gasto) {
      await insertRecord('gastos',{usuario_id:usuario.id,animal_id:id,categoria:'Veterinario',descripcion:`${evtF.tipo} — ${animal?.nombre_lote||animal?.especie}`,valor:parseNumero(evtF.valor_gasto),fecha:evtF.fecha,proveedor:evtF.proveedor||null,pendiente_sync:1,creado_en:nowISO()});
    }
    setEvtF({tipo:'nota',titulo:'',descripcion:'',fecha:todayISO(),genera_gasto:false,valor_gasto:'',proveedor:''});
    setShowEvtForm(false); load();
    Alert.alert('✅','Evento registrado'+(evtF.genera_gasto&&evtF.valor_gasto?' y gasto creado.':'.'));
  };

  const guardarPeso = async () => {
    if (!(parseNumero(pesoF.peso) > 0)) { Alert.alert('Requerido','Ingresa el peso.'); return; }
    await insertRecord('animal_pesos',{animal_id:id,usuario_id:usuario.id,peso:parseNumero(pesoF.peso),unidad:animal?.unidad_peso||'kg',fecha:pesoF.fecha,pendiente_sync:1,creado_en:nowISO()});
    await dbRun('UPDATE animales SET peso_promedio=?,actualizado_en=? WHERE id=?',[parseNumero(pesoF.peso),nowISO(),id]);
    setPesoF({peso:'',fecha:todayISO()}); setShowPesoForm(false); load();
  };

  const guardarOrdeno = async () => {
    if (!(parseNumero(ordF.litros) > 0)) { Alert.alert('Requerido','Ingresa los litros.'); return; }
    const litros = parseNumero(ordF.litros);
    await insertRecord('animal_ordenos',{animal_id:id,usuario_id:usuario.id,litros,sesion:ordF.sesion,fecha:ordF.fecha,observaciones:ordF.observaciones||null,pendiente_sync:1,creado_en:nowISO()});
    // Crear ingreso automático
    await insertRecord('ingresos',{usuario_id:usuario.id,animal_id:id,tipo:'produccion_animal',descripcion:`Ordeño ${ordF.sesion.toUpperCase()} — ${animal?.nombre_lote||'bovino'}`,valor_total:0,cantidad:litros,unidad:'litros',fecha:ordF.fecha,pendiente_sync:1,creado_en:nowISO()});
    setOrdF({litros:'',sesion:'am',fecha:todayISO(),observaciones:''}); setShowOrdForm(false); load();
    Alert.alert('✅','Ordeño registrado.');
  };

  const guardarPostura = async () => {
    if (parseEntero(postF.huevos_total) === null) { Alert.alert('Requerido','Ingresa el total de huevos.'); return; }
    const total = parseEntero(postF.huevos_total);
    const aves = postF.aves_presentes ? parseEntero(postF.aves_presentes) : animal?.cantidad || null;
    const pct = aves ? Math.round((total/aves)*100*10)/10 : null;
    await insertRecord('avicola_postura',{animal_id:id,usuario_id:usuario.id,fecha:postF.fecha,huevos_total:total,huevos_rotos:parseEntero(postF.huevos_rotos)||0,aves_presentes:aves,porcentaje_postura:pct,alimento_kg:postF.alimento_kg?parseNumero(postF.alimento_kg):null,pendiente_sync:1,creado_en:nowISO()});
    setPostF({huevos_total:'',huevos_rotos:'0',aves_presentes:'',alimento_kg:'',fecha:todayISO()}); setShowPostForm(false); load();
    Alert.alert('✅',`Postura registrada.${pct?` Postura: ${pct}%`:''}`);
  };

  const guardarReproduccion = async () => {
    if (!repF.fecha_servicio) { Alert.alert('Requerido','Fecha de servicio requerida.'); return; }
    // Calcular fecha probable parto bovino: +283 días
    let fechaParto = repF.fecha_probable_parto;
    if (!fechaParto && repF.fecha_servicio.length === 10) {
      const d = new Date(repF.fecha_servicio);
      d.setDate(d.getDate() + 283);
      fechaParto = d.toISOString().slice(0,10);
    }
    await insertRecord('animal_reproduccion',{animal_id:id,usuario_id:usuario.id,tipo_servicio:repF.tipo_servicio,fecha_servicio:repF.fecha_servicio,macho_descripcion:repF.macho_descripcion||null,fecha_probable_parto:fechaParto||null,resultado_diagnostico:'pendiente',observaciones:repF.observaciones||null,pendiente_sync:1,creado_en:nowISO(),actualizado_en:nowISO()});
    setRepF({tipo_servicio:'monta_natural',fecha_servicio:todayISO(),macho_descripcion:'',fecha_probable_parto:'',observaciones:''}); setShowRepForm(false); load();
    Alert.alert('✅',`Reproducción registrada.${fechaParto?` Parto probable: ${formatDate(fechaParto)}`:''}` );
  };

  const guardarCamada = async () => {
    if (!camF.fecha_servicio) { Alert.alert('Requerido','Fecha de servicio requerida.'); return; }
    let parto = camF.fecha_probable_parto;
    if (!parto && camF.fecha_servicio.length === 10) {
      const d = new Date(camF.fecha_servicio);
      d.setDate(d.getDate() + 114); // gestación cerda ~114 días
      parto = d.toISOString().slice(0,10);
    }
    const numCam = (camadas.length || 0) + 1;
    await insertRecord('porcicola_camadas',{cerda_id:id,usuario_id:usuario.id,numero_camada:numCam,fecha_servicio:camF.fecha_servicio,tipo_servicio:'monta_natural',fecha_probable_parto:parto,fecha_parto_real:camF.fecha_parto_real||null,lechones_nacidos_vivos:camF.lechones_nacidos_vivos?parseEntero(camF.lechones_nacidos_vivos):null,lechones_nacidos_muertos:parseEntero(camF.lechones_nacidos_muertos)||0,observaciones:camF.observaciones||null,pendiente_sync:1,creado_en:nowISO()});
    setCamF({fecha_servicio:todayISO(),fecha_probable_parto:'',fecha_parto_real:'',lechones_nacidos_vivos:'',lechones_nacidos_muertos:'0',observaciones:''}); setShowCamForm(false); load();
    Alert.alert('✅',`Camada #${numCam} registrada.${parto?` Parto probable: ${formatDate(parto)}`:''}` );
  };

  if (!animal) return <View style={st.container}/>;

  const esBovino = animal.especie?.toLowerCase().includes('bovino') || animal.especie?.toLowerCase().includes('vaca');
  const esAve = animal.especie?.toLowerCase().includes('gallin') || animal.especie?.toLowerCase().includes('pato') || animal.especie?.toLowerCase().includes('pavo') || animal.especie?.toLowerCase().includes('ave');
  const esCerdo = animal.especie?.toLowerCase().includes('cerdo') || animal.especie?.toLowerCase().includes('cerda') || animal.especie?.toLowerCase().includes('porci');
  const ec = EC[animal.estado] || Colors.primary;

  const TABS = [
    {k:'info',l:'Info',i:'information-circle-outline'},
    {k:'pesos',l:'Pesos',i:'barbell-outline'},
    ...(esBovino?[{k:'ordenos',l:'Ordeños',i:'water-outline'},{k:'repro',l:'Reproducción',i:'heart-outline'}]:[]),
    ...(esAve?[{k:'postura',l:'Postura',i:'egg-outline'}]:[]),
    ...(esCerdo?[{k:'camadas',l:'Camadas',i:'list-outline'}]:[]),
    {k:'eventos',l:'Historial',i:'time-outline'},
  ];

  return (
    <View style={st.container}>
      {/* Banner */}
      {animal.foto
        ? <Image source={{uri:animal.foto}} style={st.foto}/>
        : <View style={[st.banner,{backgroundColor:ec}]}>
            <Text style={st.bannerEmoji}>{especieAnimalEmoji(animal.especie)}</Text>
            {animal.favorito===1&&<Text style={st.fav}>⭐ Favorito</Text>}
          </View>
      }

      {/* Header */}
      <View style={st.header}>
        <View style={{flex:1}}>
          <Text style={st.nombre}>{animal.nombre_lote||animal.especie}</Text>
          <Text style={st.sub}>{animal.especie} · {animal.etapa_vida}{animal.raza?` · ${animal.raza}`:''}</Text>
        </View>
        <View style={[st.badge,{backgroundColor:ec+'20'}]}>
          <Text style={[st.badgeTxt,{color:ec}]}>{estadoAnimalLabel[animal.estado]||animal.estado}</Text>
        </View>
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.tabsWrap}>
        <View style={st.tabs}>
          {TABS.map(t=>(
            <TouchableOpacity key={t.k} style={[st.tab,tab===t.k&&st.tabActive]} onPress={()=>setTab(t.k)}>
              <Ionicons name={t.i} size={15} color={tab===t.k?Colors.secondary:Colors.textMuted}/>
              <Text style={[st.tabTxt,tab===t.k&&st.tabTxtActive]}>{t.l}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <ScrollView style={st.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* ── INFO ── */}
        {tab==='info'&&(
          <>
            <View style={st.grid}>
              {[
                {l:'Cantidad',v:plural(animal.cantidad,'cabeza','cabezas'),i:'layers-outline'},
                {l:'Peso promedio',v:animal.peso_promedio?`${formatNumber(animal.peso_promedio)} ${animal.unidad_peso}`:'—',i:'barbell-outline'},
                {l:'Ubicación',v:animal.ubicacion||'—',i:'location-outline'},
                {l:'Ingreso',v:formatDate(animal.fecha_ingreso),i:'calendar-outline'},
                ...(animal.produccion?[{l:'Producción',v:animal.produccion,i:'egg-outline'}]:[]),
                ...(animal.raza?[{l:'Raza',v:animal.raza,i:'paw-outline'}]:[]),
              ].map((x,i)=>(
                <View key={i} style={st.infoItem}>
                  <Ionicons name={x.i} size={14} color={Colors.textMuted}/>
                  <View><Text style={st.infoL}>{x.l}</Text><Text style={st.infoV}>{x.v}</Text></View>
                </View>
              ))}
            </View>
            {animal.notas&&<Card style={{marginBottom:12}}><Text style={st.notasTxt}>📝 {animal.notas}</Text></Card>}
            <View style={{flexDirection:'row',gap:10,marginBottom:24}}>
              <Button title="Editar" icon="pencil-outline" variant="outline" style={{flex:1}} onPress={()=>navigation.navigate('AnimalForm',{id})}/>
              <Button title="Eliminar" icon="trash-outline" variant="danger" style={{flex:1}} onPress={eliminar}/>
            </View>
          </>
        )}

        {/* ── PESOS ── */}
        {tab==='pesos'&&(
          <>
            <View style={st.secRow}>
              <Text style={st.secTit}>⚖️ Registro de pesos</Text>
              <TouchableOpacity style={st.addBtn} onPress={()=>setShowPesoForm(v=>!v)}>
                <Ionicons name={showPesoForm?'close':'add'} size={20} color="#fff"/>
              </TouchableOpacity>
            </View>
            {showPesoForm&&(
              <Card style={{marginBottom:12}}>
                <View style={{flexDirection:'row',gap:8}}>
                  <Fld label={`Peso (${animal.unidad_peso||'kg'})`} value={pesoF.peso} onChange={v=>setPesoF(p=>({...p,peso:v}))} keyboard="decimal-pad" placeholder="125.5" style={{flex:1}}/>
                  <Fld label="Fecha" value={pesoF.fecha} onChange={v=>setPesoF(p=>({...p,fecha:v}))} placeholder="AAAA-MM-DD" style={{flex:1}}/>
                </View>
                <Button title="Guardar peso" onPress={guardarPeso} size="sm"/>
              </Card>
            )}
            {pesos.length===0&&<Text style={st.empty}>Sin registros de peso</Text>}
            {pesos.map(p=>(
              <View key={p.id} style={st.pesoItem}>
                <Ionicons name="barbell-outline" size={16} color={Colors.animales}/>
                <Text style={st.pesoVal}>{formatNumber(p.peso)} {p.unidad}</Text>
                <Text style={st.pesoFecha}>{formatDate(p.fecha)}</Text>
              </View>
            ))}
          </>
        )}

        {/* ── ORDEÑOS ── */}
        {tab==='ordenos'&&(
          <>
            <View style={st.secRow}>
              <Text style={st.secTit}>🥛 Ordeños</Text>
              <TouchableOpacity style={[st.addBtn,{backgroundColor:Colors.success}]} onPress={()=>setShowOrdForm(v=>!v)}>
                <Ionicons name={showOrdForm?'close':'add'} size={20} color="#fff"/>
              </TouchableOpacity>
            </View>
            {showOrdForm&&(
              <Card style={{marginBottom:12}}>
                <View style={{flexDirection:'row',gap:8}}>
                  <Fld label="Litros" value={ordF.litros} onChange={v=>setOrdF(p=>({...p,litros:v}))} keyboard="decimal-pad" placeholder="8.5" style={{flex:1}}/>
                  <Fld label="Fecha" value={ordF.fecha} onChange={v=>setOrdF(p=>({...p,fecha:v}))} placeholder="AAAA-MM-DD" style={{flex:1}}/>
                </View>
                <Text style={st.fldLbl}>Sesión</Text>
                <View style={{flexDirection:'row',gap:8,marginBottom:10}}>
                  {[['am','Mañana 🌅'],['pm','Tarde 🌇'],['unica','Única']].map(([k,l])=>(
                    <TouchableOpacity key={k} style={[st.sesBtn,ordF.sesion===k&&st.sesBtnActive]} onPress={()=>setOrdF(p=>({...p,sesion:k}))}>
                      <Text style={[st.sesTxt,ordF.sesion===k&&{color:Colors.white}]}>{l}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Fld label="Observaciones" value={ordF.observaciones} onChange={v=>setOrdF(p=>({...p,observaciones:v}))} placeholder="Ej: leche con sangre, cuarto inflamado..."/>
                <Button title="Registrar ordeño" onPress={guardarOrdeno} size="sm"/>
              </Card>
            )}
            {ordenos.length===0&&<Text style={st.empty}>Sin ordeños registrados</Text>}
            {ordenos.map(o=>(
              <View key={o.id} style={st.ordItem}>
                <Text style={st.ordEmoji}>{o.sesion==='am'?'🌅':'🌇'}</Text>
                <View style={{flex:1}}>
                  <Text style={st.ordLitros}>{formatNumber(o.litros,1)} L</Text>
                  <Text style={st.ordMeta}>{o.sesion.toUpperCase()} · {formatDate(o.fecha)}</Text>
                </View>
                {o.observaciones&&<Text style={st.ordNote} numberOfLines={1}>{o.observaciones}</Text>}
              </View>
            ))}
          </>
        )}

        {/* ── REPRODUCCIÓN (bovinos) ── */}
        {tab==='repro'&&(
          <>
            <View style={st.secRow}>
              <Text style={st.secTit}>🐄 Reproducción</Text>
              <TouchableOpacity style={[st.addBtn,{backgroundColor:'#8E44AD'}]} onPress={()=>setShowRepForm(v=>!v)}>
                <Ionicons name={showRepForm?'close':'add'} size={20} color="#fff"/>
              </TouchableOpacity>
            </View>
            {showRepForm&&(
              <Card style={{marginBottom:12}}>
                <Text style={st.fldLbl}>Tipo de servicio</Text>
                <View style={{flexDirection:'row',gap:8,marginBottom:10}}>
                  {[['monta_natural','Monta natural'],['inseminacion_artificial','Inseminación artificial']].map(([k,l])=>(
                    <TouchableOpacity key={k} style={[st.sesBtn,repF.tipo_servicio===k&&{backgroundColor:'#8E44AD',borderColor:'#8E44AD'}]} onPress={()=>setRepF(p=>({...p,tipo_servicio:k}))}>
                      <Text style={[st.sesTxt,repF.tipo_servicio===k&&{color:'#fff'}]}>{l}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={{flexDirection:'row',gap:8}}>
                  <Fld label="Fecha de servicio" value={repF.fecha_servicio} onChange={v=>setRepF(p=>({...p,fecha_servicio:v}))} placeholder="AAAA-MM-DD" style={{flex:1}}/>
                  <Fld label="Toro / semen" value={repF.macho_descripcion} onChange={v=>setRepF(p=>({...p,macho_descripcion:v}))} placeholder="Toro Simón" style={{flex:1}}/>
                </View>
                <Fld label="Observaciones" value={repF.observaciones} onChange={v=>setRepF(p=>({...p,observaciones:v}))} placeholder="Ej: Se llevó al potrero 2 días"/>
                <Text style={st.hint}>📅 Parto probable se calcula automáticamente (+283 días)</Text>
                <Button title="Registrar servicio" onPress={guardarReproduccion} size="sm" style={{marginTop:8}}/>
              </Card>
            )}
            {reproduccion.length===0&&<Text style={st.empty}>Sin registros de reproducción</Text>}
            {reproduccion.map(r=>(
              <View key={r.id} style={st.reproItem}>
                <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:6}}>
                  <Text style={st.reproTipo}>{r.tipo_servicio==='inseminacion_artificial'?'🧪 IA':'🐄 Monta natural'}</Text>
                  <View style={[st.reproBadge,{backgroundColor:r.resultado_diagnostico==='positivo'?Colors.success+'20':r.resultado_diagnostico==='negativo'?Colors.danger+'20':Colors.warning+'20'}]}>
                    <Text style={[st.reproBadgeTxt,{color:r.resultado_diagnostico==='positivo'?Colors.success:r.resultado_diagnostico==='negativo'?Colors.danger:Colors.warning}]}>
                      {r.resultado_diagnostico==='positivo'?'✅ Preñada':r.resultado_diagnostico==='negativo'?'❌ Negativo':'⏳ Pendiente'}
                    </Text>
                  </View>
                </View>
                <Text style={st.reproFecha}>🗓 Servicio: {formatDate(r.fecha_servicio)}</Text>
                {r.macho_descripcion&&<Text style={st.reproSub}>🐂 {r.macho_descripcion}</Text>}
                {r.fecha_probable_parto&&<Text style={[st.reproFecha,{color:Colors.secondary}]}>🐣 Parto probable: {formatDate(r.fecha_probable_parto)}</Text>}
                {r.fecha_parto_real&&<Text style={[st.reproFecha,{color:Colors.success}]}>✅ Parto real: {formatDate(r.fecha_parto_real)}</Text>}
                {r.observaciones&&<Text style={st.reproSub}>{r.observaciones}</Text>}
              </View>
            ))}
          </>
        )}

        {/* ── POSTURA AVÍCOLA ── */}
        {tab==='postura'&&(
          <>
            <View style={st.secRow}>
              <Text style={st.secTit}>🥚 Postura diaria</Text>
              <TouchableOpacity style={[st.addBtn,{backgroundColor:'#F39C12'}]} onPress={()=>setShowPostForm(v=>!v)}>
                <Ionicons name={showPostForm?'close':'add'} size={20} color="#fff"/>
              </TouchableOpacity>
            </View>
            {showPostForm&&(
              <Card style={{marginBottom:12}}>
                <View style={{flexDirection:'row',gap:8}}>
                  <Fld label="Huevos totales" value={postF.huevos_total} onChange={v=>setPostF(p=>({...p,huevos_total:v}))} keyboard="number-pad" placeholder="45" style={{flex:1}}/>
                  <Fld label="Rotos/sucios" value={postF.huevos_rotos} onChange={v=>setPostF(p=>({...p,huevos_rotos:v}))} keyboard="number-pad" placeholder="2" style={{flex:1}}/>
                </View>
                <View style={{flexDirection:'row',gap:8}}>
                  <Fld label="Aves presentes" value={postF.aves_presentes} onChange={v=>setPostF(p=>({...p,aves_presentes:v}))} keyboard="number-pad" placeholder={String(animal.cantidad||'')} style={{flex:1}}/>
                  <Fld label="Alimento (kg)" value={postF.alimento_kg} onChange={v=>setPostF(p=>({...p,alimento_kg:v}))} keyboard="decimal-pad" placeholder="5" style={{flex:1}}/>
                </View>
                <Fld label="Fecha" value={postF.fecha} onChange={v=>setPostF(p=>({...p,fecha:v}))} placeholder="AAAA-MM-DD"/>
                <Button title="Registrar postura" onPress={guardarPostura} size="sm"/>
              </Card>
            )}
            {postura.length===0&&<Text style={st.empty}>Sin registros de postura</Text>}
            {postura.map(p=>(
              <View key={p.id} style={st.postItem}>
                <Text style={st.postEmoji}>🥚</Text>
                <View style={{flex:1}}>
                  <Text style={st.postTotal}>{p.huevos_total} huevos</Text>
                  <Text style={st.postMeta}>{formatDate(p.fecha)}{p.porcentaje_postura?` · ${p.porcentaje_postura}% postura`:''}</Text>
                  {p.huevos_rotos>0&&<Text style={st.postNote}>{p.huevos_rotos} rotos/sucios</Text>}
                </View>
                {p.alimento_kg&&<Text style={st.postAlim}>{p.alimento_kg} kg alim.</Text>}
              </View>
            ))}
          </>
        )}

        {/* ── CAMADAS PORCINAS ── */}
        {tab==='camadas'&&(
          <>
            <View style={st.secRow}>
              <Text style={st.secTit}>🐷 Camadas / Reproducción</Text>
              <TouchableOpacity style={[st.addBtn,{backgroundColor:'#E67E22'}]} onPress={()=>setShowCamForm(v=>!v)}>
                <Ionicons name={showCamForm?'close':'add'} size={20} color="#fff"/>
              </TouchableOpacity>
            </View>
            {showCamForm&&(
              <Card style={{marginBottom:12}}>
                <View style={{flexDirection:'row',gap:8}}>
                  <Fld label="Fecha de servicio" value={camF.fecha_servicio} onChange={v=>setCamF(p=>({...p,fecha_servicio:v}))} placeholder="AAAA-MM-DD" style={{flex:1}}/>
                  <Fld label="Verraco" value={camF.verraco_descripcion||''} onChange={v=>setCamF(p=>({...p,verraco_descripcion:v}))} placeholder="Nombre" style={{flex:1}}/>
                </View>
                <Text style={st.hint}>📅 Parto probable calculado (+114 días)</Text>
                <Text style={[st.fldLbl,{marginTop:8}]}>Si el parto ya ocurrió</Text>
                <View style={{flexDirection:'row',gap:8}}>
                  <Fld label="Fecha real del parto" value={camF.fecha_parto_real} onChange={v=>setCamF(p=>({...p,fecha_parto_real:v}))} placeholder="AAAA-MM-DD" style={{flex:1}}/>
                  <Fld label="Lechones vivos" value={camF.lechones_nacidos_vivos} onChange={v=>setCamF(p=>({...p,lechones_nacidos_vivos:v}))} keyboard="number-pad" placeholder="10" style={{flex:1}}/>
                </View>
                <Fld label="Lechones muertos" value={camF.lechones_nacidos_muertos} onChange={v=>setCamF(p=>({...p,lechones_nacidos_muertos:v}))} keyboard="number-pad" placeholder="0"/>
                <Fld label="Observaciones" value={camF.observaciones} onChange={v=>setCamF(p=>({...p,observaciones:v}))} placeholder="..."/>
                <Button title="Registrar camada" onPress={guardarCamada} size="sm"/>
              </Card>
            )}
            {camadas.length===0&&<Text style={st.empty}>Sin camadas registradas</Text>}
            {camadas.map(c=>(
              <View key={c.id} style={st.camItem}>
                <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:4}}>
                  <Text style={st.camTit}>Camada #{c.numero_camada}</Text>
                  {c.lechones_nacidos_vivos&&<Text style={st.camLech}>{c.lechones_nacidos_vivos} lechones vivos 🐷</Text>}
                </View>
                <Text style={st.camFecha}>Servicio: {formatDate(c.fecha_servicio)}</Text>
                {c.fecha_probable_parto&&!c.fecha_parto_real&&<Text style={[st.camFecha,{color:Colors.secondary}]}>Parto probable: {formatDate(c.fecha_probable_parto)}</Text>}
                {c.fecha_parto_real&&<Text style={[st.camFecha,{color:Colors.success}]}>✅ Parto: {formatDate(c.fecha_parto_real)}</Text>}
                {c.observaciones&&<Text style={st.camNote}>{c.observaciones}</Text>}
              </View>
            ))}
          </>
        )}

        {/* ── HISTORIAL EVENTOS ── */}
        {tab==='eventos'&&(
          <>
            <View style={st.secRow}>
              <Text style={st.secTit}>📋 Historial de eventos</Text>
              <TouchableOpacity style={[st.addBtn,{backgroundColor:Colors.tareas}]} onPress={()=>setShowEvtForm(v=>!v)}>
                <Ionicons name={showEvtForm?'close':'add'} size={20} color="#fff"/>
              </TouchableOpacity>
            </View>
            {showEvtForm&&(
              <Card style={{marginBottom:12}}>
                <SelectField value={evtF.tipo} options={TIPOS_EVT} onSelect={v=>setEvtF(p=>({...p,tipo:v}))} style={{marginBottom:8}}/>
                <Fld label="Título *" value={evtF.titulo} onChange={v=>setEvtF(p=>({...p,titulo:v}))} placeholder="Ej: Vacuna fiebre aftosa"/>
                <Fld label="Descripción" value={evtF.descripcion} onChange={v=>setEvtF(p=>({...p,descripcion:v}))} placeholder="Detalles..."/>
                <Fld label="Fecha" value={evtF.fecha} onChange={v=>setEvtF(p=>({...p,fecha:v}))} placeholder="AAAA-MM-DD"/>
                <ChkRow label="Este evento generó un gasto" val={evtF.genera_gasto} onPress={()=>setEvtF(p=>({...p,genera_gasto:!p.genera_gasto}))}/>
                {evtF.genera_gasto&&(
                  <View style={{flexDirection:'row',gap:8,marginTop:8}}>
                    <Fld label="Valor $" value={evtF.valor_gasto} onChange={v=>setEvtF(p=>({...p,valor_gasto:v}))} keyboard="decimal-pad" placeholder="50000" style={{flex:1}}/>
                    <Fld label="Proveedor" value={evtF.proveedor} onChange={v=>setEvtF(p=>({...p,proveedor:v}))} placeholder="Veterinaria..." style={{flex:1}}/>
                  </View>
                )}
                <Button title="Guardar evento" onPress={guardarEvt} size="sm" style={{marginTop:8}}/>
              </Card>
            )}
            {eventos.length===0&&<Text style={st.empty}>Sin eventos. ¡Agrega el primero!</Text>}
            <View style={st.timeline}>
              {eventos.map((e,i)=>(
                <View key={e.id} style={st.tlItem}>
                  <View style={st.tlLeft}>
                    <View style={st.tlDot}><Text style={{fontSize:18}}>{EVT_EMOJI[e.tipo]||'📋'}</Text></View>
                    {i<eventos.length-1&&<View style={st.tlLine}/>}
                  </View>
                  <View style={st.tlContent}>
                    <View style={{flexDirection:'row',justifyContent:'space-between'}}>
                      <Text style={st.tlTit}>{e.titulo}</Text>
                      <Text style={st.tlFecha}>{formatDate(e.fecha)}</Text>
                    </View>
                    {e.descripcion&&<Text style={st.tlDesc}>{e.descripcion}</Text>}
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        <View style={{height:40}}/>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  container:{flex:1,backgroundColor:Colors.background},
  foto:{width:'100%',height:200},
  banner:{height:120,alignItems:'center',justifyContent:'center',gap:4},
  bannerEmoji:{fontSize:50},
  fav:{fontSize:14,color:Colors.white,fontWeight:'700'},
  header:{flexDirection:'row',alignItems:'flex-start',gap:8,padding:Spacing.base,backgroundColor:Colors.surface,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  nombre:{fontSize:20,fontWeight:'800',color:Colors.textPrimary},
  sub:{fontSize:13,color:Colors.textMuted,marginTop:2},
  badge:{paddingHorizontal:10,paddingVertical:4,borderRadius:999},
  badgeTxt:{fontSize:12,fontWeight:'700'},
  tabsWrap:{flexGrow:0,backgroundColor:Colors.surface,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  tabs:{flexDirection:'row',paddingHorizontal:Spacing.sm},
  tab:{flexDirection:'row',alignItems:'center',gap:5,paddingVertical:12,paddingHorizontal:12,borderBottomWidth:2,borderBottomColor:'transparent'},
  tabActive:{borderBottomColor:Colors.secondary},
  tabTxt:{fontSize:12,fontWeight:'600',color:Colors.textMuted},
  tabTxtActive:{color:Colors.secondary},
  body:{flex:1,padding:Spacing.base},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:Spacing.md},
  infoItem:{flexDirection:'row',gap:8,alignItems:'flex-start',width:'47%',backgroundColor:Colors.surface,borderRadius:BorderRadius.md,padding:Spacing.md,...Shadows.small},
  infoL:{fontSize:11,color:Colors.textMuted},
  infoV:{fontSize:13,fontWeight:'700',color:Colors.textPrimary},
  notasTxt:{fontSize:13,color:Colors.textPrimary,lineHeight:19},
  secRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:Spacing.md,marginTop:4},
  secTit:{fontSize:16,fontWeight:'700',color:Colors.textPrimary},
  addBtn:{width:32,height:32,borderRadius:16,backgroundColor:Colors.animales,alignItems:'center',justifyContent:'center'},
  fldLbl:{fontSize:12,fontWeight:'600',color:Colors.textSecondary,marginBottom:4},
  fld:{borderWidth:1.5,borderColor:Colors.border,borderRadius:BorderRadius.md,paddingHorizontal:10,paddingVertical:9,fontSize:14,color:Colors.textPrimary,backgroundColor:'#F8FAF8'},
  chkRow:{flexDirection:'row',alignItems:'center',gap:10,marginTop:4,marginBottom:4},
  chkBox:{width:22,height:22,borderRadius:5,borderWidth:2,borderColor:Colors.border,alignItems:'center',justifyContent:'center'},
  chkBoxSel:{backgroundColor:Colors.secondary,borderColor:Colors.secondary},
  chkLbl:{fontSize:13,color:Colors.textPrimary,flex:1},
  hint:{fontSize:12,color:Colors.textMuted,marginBottom:6},
  sesBtn:{flex:1,paddingVertical:8,borderRadius:BorderRadius.md,borderWidth:1.5,borderColor:Colors.border,alignItems:'center'},
  sesBtnActive:{backgroundColor:Colors.success,borderColor:Colors.success},
  sesTxt:{fontSize:12,fontWeight:'600',color:Colors.textSecondary},
  empty:{fontSize:13,color:Colors.textMuted,textAlign:'center',paddingVertical:20},
  pesoItem:{flexDirection:'row',alignItems:'center',gap:8,paddingVertical:10,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  pesoVal:{flex:1,fontSize:14,fontWeight:'600',color:Colors.animales},
  pesoFecha:{fontSize:12,color:Colors.textMuted},
  ordItem:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:10,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  ordEmoji:{fontSize:22},
  ordLitros:{fontSize:15,fontWeight:'700',color:Colors.success},
  ordMeta:{fontSize:12,color:Colors.textMuted},
  ordNote:{fontSize:11,color:Colors.textMuted},
  postItem:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:10,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  postEmoji:{fontSize:22},
  postTotal:{fontSize:15,fontWeight:'700',color:Colors.textPrimary},
  postMeta:{fontSize:12,color:Colors.textMuted},
  postNote:{fontSize:11,color:Colors.danger},
  postAlim:{fontSize:12,color:Colors.textMuted},
  reproItem:{backgroundColor:Colors.surface,borderRadius:BorderRadius.lg,padding:Spacing.md,marginBottom:Spacing.md,...Shadows.small},
  reproTipo:{fontSize:14,fontWeight:'700',color:Colors.textPrimary},
  reproBadge:{paddingHorizontal:8,paddingVertical:3,borderRadius:999},
  reproBadgeTxt:{fontSize:11,fontWeight:'700'},
  reproFecha:{fontSize:13,color:Colors.textSecondary,marginTop:3},
  reproSub:{fontSize:12,color:Colors.textMuted,marginTop:2},
  camItem:{backgroundColor:Colors.surface,borderRadius:BorderRadius.lg,padding:Spacing.md,marginBottom:Spacing.md,...Shadows.small},
  camTit:{fontSize:14,fontWeight:'700',color:Colors.textPrimary},
  camLech:{fontSize:13,color:Colors.success,fontWeight:'600'},
  camFecha:{fontSize:12,color:Colors.textSecondary,marginTop:2},
  camNote:{fontSize:12,color:Colors.textMuted,marginTop:4},
  timeline:{gap:0},
  tlItem:{flexDirection:'row',gap:12,paddingBottom:16},
  tlLeft:{alignItems:'center'},
  tlDot:{width:38,height:38,borderRadius:19,backgroundColor:Colors.secondary+'20',alignItems:'center',justifyContent:'center'},
  tlLine:{width:2,flex:1,backgroundColor:Colors.borderLight,marginTop:4},
  tlContent:{flex:1,paddingTop:6},
  tlTit:{flex:1,fontSize:14,fontWeight:'700',color:Colors.textPrimary},
  tlFecha:{fontSize:12,color:Colors.textMuted},
  tlDesc:{fontSize:13,color:Colors.textSecondary,marginTop:2},
});
