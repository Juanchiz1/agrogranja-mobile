// src/screens/perfil/PerfilScreen.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, Image,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { Input, Button, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { dbQuery, dbRun, insertRecord } from '../../database/db';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { nowISO } from '../../utils/helpers';

const LINEAS_TODAS = [
  {codigo:'cultivos',nombre:'Cultivos',emoji:'🌱'},
  {codigo:'bovino',nombre:'Vacuno',emoji:'🐄'},
  {codigo:'porcino',nombre:'Porcícola',emoji:'🐷'},
  {codigo:'avicola',nombre:'Avícola',emoji:'🐔'},
  {codigo:'piscicola',nombre:'Piscícola',emoji:'🐟'},
  {codigo:'caprino_ovino',nombre:'Cabras/Ovejas',emoji:'🐐'},
  {codigo:'apicola',nombre:'Apícola',emoji:'🐝'},
  {codigo:'equino',nombre:'Equinos',emoji:'🐴'},
  {codigo:'cunicola',nombre:'Cunícola',emoji:'🐰'},
];

export default function PerfilScreen({ navigation }) {
  const { usuario, updateProfile, logout } = useAuth();
  const { syncAll, syncing, pendingCount, lastSync, refreshPending } = useSync();
  const [tab, setTab] = useState('perfil');
  const [lineasActivas, setLineasActivas] = useState([]);
  const [form, setForm] = useState({
    nombre: usuario?.nombre||'', nombre_finca: usuario?.nombre_finca||'',
    departamento: usuario?.departamento||'', municipio: usuario?.municipio||'',
    telefono: usuario?.telefono||'', tipo_produccion: usuario?.tipo_produccion||'',
    hectareas_total: usuario?.hectareas_total ? String(usuario.hectareas_total) : '',
    foto_perfil: usuario?.foto_perfil||null,
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => { loadLineas(); refreshPending(); }, []);

  const loadLineas = async () => {
    if (!usuario) return;
    const ul = await dbQuery('SELECT linea_codigo FROM usuario_lineas WHERE usuario_id=? AND activa=1', [usuario.id]);
    setLineasActivas((ul||[]).map(r=>r.linea_codigo));
  };

  const toggleLinea = async (codigo) => {
    if (!usuario) return;
    const activa = lineasActivas.includes(codigo);
    if (activa) {
      await dbRun('UPDATE usuario_lineas SET activa=0,actualizado_en=? WHERE usuario_id=? AND linea_codigo=?', [nowISO(),usuario.id,codigo]);
      setLineasActivas(p=>p.filter(c=>c!==codigo));
    } else {
      const existe = await dbQuery('SELECT id FROM usuario_lineas WHERE usuario_id=? AND linea_codigo=?', [usuario.id,codigo]);
      if (existe?.length) {
        await dbRun('UPDATE usuario_lineas SET activa=1,actualizado_en=? WHERE usuario_id=? AND linea_codigo=?', [nowISO(),usuario.id,codigo]);
      } else {
        await insertRecord('usuario_lineas',{usuario_id:usuario.id,linea_codigo:codigo,activa:1,creado_en:nowISO(),actualizado_en:nowISO()});
      }
      setLineasActivas(p=>[...p,codigo]);
    }
  };

  const handleSave = async () => {
    if (!form.nombre.trim()) { Alert.alert('Requerido','El nombre es requerido.'); return; }
    setSaving(true);
    try {
      await updateProfile({
        nombre: form.nombre.trim(),
        nombre_finca: form.nombre_finca.trim()||null,
        departamento: form.departamento.trim()||null,
        municipio: form.municipio.trim()||null,
        telefono: form.telefono.trim()||null,
        tipo_produccion: form.tipo_produccion.trim()||null,
        hectareas_total: form.hectareas_total ? parseFloat(form.hectareas_total) : null,
        foto_perfil: form.foto_perfil,
      });
      Alert.alert('✅','Perfil guardado.');
    } catch { Alert.alert('Error','No se pudo guardar.'); }
    finally { setSaving(false); }
  };

  const handleSync = async () => {
    const r = await syncAll(usuario);
    if (r) Alert.alert('Sincronización',`✅ ${r.ok} registros enviados a Supabase${r.err>0?`\n❌ ${r.err} errores`:'.'}`);
  };

  const handleLogout = () => Alert.alert('Cerrar sesión','¿Confirmar?',[
    {text:'Cancelar',style:'cancel'},
    {text:'Cerrar sesión',style:'destructive',onPress:logout},
  ]);

  const TABS = [['perfil','Perfil'],['finca','Finca'],['lineas','Mis líneas'],['sync','Sincronización']];

  return (
    <View style={s.container}>
      <View style={s.headerCard}>
        {form.foto_perfil
          ? <Image source={{uri:form.foto_perfil}} style={s.avatar}/>
          : <View style={s.avatarFallback}><Text style={s.avatarTxt}>{(usuario?.nombre||'U').charAt(0).toUpperCase()}</Text></View>
        }
        <Text style={s.headerNombre}>{usuario?.nombre}</Text>
        <Text style={s.headerEmail}>{usuario?.email}</Text>
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabsWrap}>
        <View style={s.tabs}>
          {TABS.map(([k,l])=>(
            <TouchableOpacity key={k} style={[s.tab,tab===k&&s.tabActive]} onPress={()=>setTab(k)}>
              <Text style={[s.tabTxt,tab===k&&s.tabTxtActive]}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Perfil */}
        {tab==='perfil'&&(
          <>
            <CameraButton currentPhoto={form.foto_perfil} onPhotoSelected={set('foto_perfil')} label="Foto de perfil"/>
            <Input label="Nombre *" value={form.nombre} onChangeText={set('nombre')} placeholder="Tu nombre completo"/>
            <Input label="Teléfono" value={form.telefono} onChangeText={set('telefono')} keyboardType="phone-pad"/>
            <Button title={saving?'Guardando...':'Guardar perfil'} onPress={handleSave} loading={saving} icon="save-outline"/>
          </>
        )}

        {/* Finca */}
        {tab==='finca'&&(
          <>
            <Input label="Nombre de la finca" value={form.nombre_finca} onChangeText={set('nombre_finca')}/>
            <View style={{flexDirection:'row',gap:8}}>
              <Input label="Departamento" value={form.departamento} onChangeText={set('departamento')} style={{flex:1}}/>
              <Input label="Municipio" value={form.municipio} onChangeText={set('municipio')} style={{flex:1}}/>
            </View>
            <Input label="Tipo de producción" value={form.tipo_produccion} onChangeText={set('tipo_produccion')} placeholder="Agrícola, Ganadera, Mixta..."/>
            <Input label="Hectáreas totales" value={form.hectareas_total} onChangeText={set('hectareas_total')} keyboardType="decimal-pad"/>
            <Button title={saving?'Guardando...':'Guardar finca'} onPress={handleSave} loading={saving} icon="save-outline"/>
          </>
        )}

        {/* Líneas productivas */}
        {tab==='lineas'&&(
          <>
            <Text style={s.lineasDesc}>Selecciona las líneas que manejas. Esto activa las secciones y módulos correspondientes en la app.</Text>
            <View style={s.lineasGrid}>
              {LINEAS_TODAS.map(l => {
                const activa = lineasActivas.includes(l.codigo);
                return (
                  <TouchableOpacity key={l.codigo} style={[s.lineaCard, activa&&s.lineaCardSel]}
                    onPress={()=>toggleLinea(l.codigo)} activeOpacity={0.75}>
                    <Text style={s.lineaEmoji}>{l.emoji}</Text>
                    <Text style={[s.lineaNombre, activa&&s.lineaNombreSel]}>{l.nombre}</Text>
                    {activa&&(
                      <View style={s.checkBadge}>
                        <Text style={{fontSize:9,color:'#fff',fontWeight:'800'}}>✓</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={s.lineasHint}>Los cambios se aplican inmediatamente.</Text>
          </>
        )}

        {/* Sincronización */}
        {tab==='sync'&&(
          <>
            <View style={s.syncCard}>
              <View style={[s.syncDot,{backgroundColor:Colors.success}]}/>
              <Text style={s.syncTit}>Sincronización con Supabase</Text>
            </View>

            <View style={s.syncInfo}>
              <View style={s.syncRow}>
                <Text style={s.syncLbl}>Registros pendientes</Text>
                <Text style={[s.syncVal,{color:pendingCount>0?Colors.warning:Colors.success}]}>{pendingCount}</Text>
              </View>
              <View style={s.syncRow}>
                <Text style={s.syncLbl}>Última sincronización</Text>
                <Text style={s.syncVal}>{lastSync?new Date(lastSync).toLocaleTimeString('es-CO'):'Nunca'}</Text>
              </View>
            </View>

            <Button
              title={syncing?'Sincronizando...':'☁️ Sincronizar ahora'}
              onPress={handleSync}
              loading={syncing}
              style={{marginBottom:Spacing.md}}/>

            <Text style={s.syncDesc}>
              La sincronización envía todos los registros locales a la base de datos en la nube (Supabase).
              Funciona cuando tienes internet. Los datos locales nunca se borran.
            </Text>

            <View style={s.tablasInfo}>
              <Text style={s.tablasInfoTit}>📋 Datos que se sincronizan</Text>
              {['Animales','Cultivos','Gastos','Ingresos','Cosechas','Inventario','Tareas','Personas','Eventos animales','Ordeños','Postura avícola','Reproducción','Camadas porcinas','Eventos cultivos'].map((t,i)=>(
                <Text key={i} style={s.tablaItem}>• {t}</Text>
              ))}
            </View>
          </>
        )}

        <Button title="Cerrar sesión" variant="danger" icon="log-out-outline"
          onPress={handleLogout} style={{marginTop:Spacing.xl}}/>
        <View style={{height:40}}/>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container:{flex:1,backgroundColor:Colors.background},
  headerCard:{backgroundColor:Colors.primary,alignItems:'center',paddingTop:24,paddingBottom:20,gap:4},
  avatar:{width:68,height:68,borderRadius:34,borderWidth:2,borderColor:Colors.secondary},
  avatarFallback:{width:68,height:68,borderRadius:34,backgroundColor:Colors.secondary,alignItems:'center',justifyContent:'center'},
  avatarTxt:{fontSize:30,fontWeight:'800',color:Colors.white},
  headerNombre:{fontSize:20,fontWeight:'800',color:Colors.white},
  headerEmail:{fontSize:13,color:Colors.secondaryLight},
  tabsWrap:{backgroundColor:Colors.surface,borderBottomWidth:1,borderBottomColor:Colors.border,maxHeight:48},
  tabs:{flexDirection:'row'},
  tab:{paddingVertical:13,paddingHorizontal:16,borderBottomWidth:2,borderBottomColor:'transparent'},
  tabActive:{borderBottomColor:Colors.secondary},
  tabTxt:{fontSize:13,fontWeight:'600',color:Colors.textMuted},
  tabTxtActive:{color:Colors.secondary},
  scroll:{padding:Spacing.base,paddingTop:Spacing.lg},
  // Lineas
  lineasDesc:{fontSize:13,color:Colors.textSecondary,marginBottom:Spacing.md,lineHeight:19},
  lineasGrid:{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:Spacing.md},
  lineaCard:{width:'30%',backgroundColor:Colors.surface,borderRadius:BorderRadius.xl,padding:Spacing.md,alignItems:'center',gap:4,borderWidth:2,borderColor:Colors.borderLight,...Shadows.small,position:'relative'},
  lineaCardSel:{borderColor:Colors.secondary,backgroundColor:Colors.secondary+'10'},
  lineaEmoji:{fontSize:28},
  lineaNombre:{fontSize:11,fontWeight:'700',color:Colors.textPrimary,textAlign:'center'},
  lineaNombreSel:{color:Colors.primary},
  checkBadge:{position:'absolute',top:4,right:4,width:16,height:16,borderRadius:8,backgroundColor:Colors.success,alignItems:'center',justifyContent:'center'},
  lineasHint:{fontSize:12,color:Colors.textMuted,textAlign:'center'},
  // Sync
  syncCard:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:Colors.surface,borderRadius:BorderRadius.lg,padding:Spacing.base,...Shadows.small,marginBottom:Spacing.md},
  syncDot:{width:12,height:12,borderRadius:6},
  syncTit:{fontSize:15,fontWeight:'700',color:Colors.textPrimary},
  syncInfo:{backgroundColor:Colors.surface,borderRadius:BorderRadius.lg,padding:Spacing.base,...Shadows.small,marginBottom:Spacing.md},
  syncRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingVertical:8,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  syncLbl:{fontSize:13,color:Colors.textSecondary},
  syncVal:{fontSize:14,fontWeight:'700',color:Colors.textPrimary},
  syncDesc:{fontSize:13,color:Colors.textMuted,lineHeight:19,marginBottom:Spacing.lg},
  tablasInfo:{backgroundColor:Colors.surface,borderRadius:BorderRadius.lg,padding:Spacing.base,...Shadows.small},
  tablasInfoTit:{fontSize:14,fontWeight:'700',color:Colors.textPrimary,marginBottom:8},
  tablaItem:{fontSize:13,color:Colors.textSecondary,paddingVertical:3},
});
