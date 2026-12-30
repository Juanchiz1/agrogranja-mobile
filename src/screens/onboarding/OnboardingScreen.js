// src/screens/onboarding/OnboardingScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dbGet, insertRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Icono, ICONO_LINEA } from '../../components/common/Icono';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { nowISO, parseNumero, parseEntero, numeroATexto } from '../../utils/helpers';

const LINEAS = [
  { codigo:'cultivos', nombre:'Cultivos', desc:'Maíz, yuca, plátano, hortalizas, frutales' },
  { codigo:'bovino', nombre:'Vacuno', desc:'Ganado para leche o carne' },
  { codigo:'porcino', nombre:'Porcícola', desc:'Cerdos para engorde o cría' },
  { codigo:'avicola', nombre:'Avícola', desc:'Gallinas ponedoras o pollos de engorde' },
  { codigo:'piscicola', nombre:'Piscícola', desc:'Tilapia, cachama en estanques' },
  { codigo:'caprino_ovino', nombre:'Cabras / Ovejas', desc:'Caprinos y ovinos' },
  { codigo:'apicola', nombre:'Apícola', desc:'Colmenas y producción de miel' },
  { codigo:'equino', nombre:'Equinos', desc:'Caballos y mulas de trabajo' },
  { codigo:'cunicola', nombre:'Cunícola', desc:'Conejos para carne' },
];

const PASOS = ['Bienvenida','Tu finca','Líneas productivas','¡Listo!'];

export default function OnboardingScreen({ onComplete, onSkip }) {
  const { usuario, updateProfile } = useAuth();
  const [paso, setPaso] = useState(0);
  const [lineasSel, setLineasSel] = useState([]);
  const [cantidades, setCantidades] = useState({});
  const [fincaData, setFincaData] = useState({
    nombre_finca: usuario?.nombre_finca || '',
    departamento: usuario?.departamento || '',
    municipio: usuario?.municipio || '',
    hectareas_total: usuario?.hectareas_total ? numeroATexto(usuario.hectareas_total) : '',
  });
  const [guardando, setGuardando] = useState(false);

  const toggleLinea = (codigo) => {
    setLineasSel(prev =>
      prev.includes(codigo) ? prev.filter(c => c !== codigo) : [...prev, codigo]
    );
  };

  const guardarLineas = async () => {
    if (lineasSel.length === 0) {
      Alert.alert('Selecciona al menos una línea productiva');
      return;
    }
    setGuardando(true);
    try {
      // Guardar datos finca
      if (fincaData.nombre_finca.trim()) {
        await updateProfile({
          nombre_finca: fincaData.nombre_finca.trim(),
          departamento: fincaData.departamento.trim() || null,
          municipio: fincaData.municipio.trim() || null,
          hectareas_total: fincaData.hectareas_total ? parseNumero(fincaData.hectareas_total) : null,
        });
      }
      // Guardar líneas
      for (const codigo of lineasSel) {
        const existe = await dbGet(
          'SELECT id FROM usuario_lineas WHERE usuario_id=? AND linea_codigo=?',
          [usuario.id, codigo]
        );
        if (!existe) {
          const cant = cantidades[codigo] ? parseEntero(cantidades[codigo]) : null;
          await insertRecord('usuario_lineas', {
            usuario_id: usuario.id,
            linea_codigo: codigo,
            cantidad_aprox: cant,
            escala: 'pequena',
            activa: 1,
            creado_en: nowISO(),
            actualizado_en: nowISO(),
          });
        }
      }
      onComplete(lineasSel);
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setGuardando(false);
    }
  };

  const setFinca = (k) => (v) => setFincaData(p => ({ ...p, [k]: v }));

  // ── Pasos ────────────────────────────────────────────
  const renderPaso0 = () => (
    <View style={s.pasoWrap}>
      <Icono name="sprout" size={64} color={Colors.secondary} />
      <Text style={s.pasoTit}>¡Bienvenido a AgroGranja!</Text>
      <Text style={s.pasoDesc}>
        Vamos a configurar tu finca en 3 pasos.{'\n'}
        La aplicación se adaptará a lo que tú produces.
      </Text>
      <View style={s.features}>
        {['Gestión de cultivos y animales','Control de gastos e ingresos','Tareas y recordatorios','Registro de cosechas'].map((f,i) => (
          <View key={i} style={s.featureRow}>
            <Text style={s.featureTxt}>{f}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  const renderPaso1 = () => (
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <Icono name="barn" size={64} color={Colors.secondary} />
      <Text style={s.pasoTit}>Cuéntanos de tu finca</Text>
      <Text style={s.pasoDesc}>Esto personaliza tus reportes y recomendaciones.</Text>

      <View style={s.fieldWrap}>
        <Text style={s.fieldLbl}>Nombre de la finca</Text>
        <TextInput style={s.field} value={fincaData.nombre_finca}
          onChangeText={setFinca('nombre_finca')} placeholder="Ej: Finca La Esperanza" />
      </View>
      <View style={s.row2}>
        <View style={[s.fieldWrap, {flex:1}]}>
          <Text style={s.fieldLbl}>Departamento</Text>
          <TextInput style={s.field} value={fincaData.departamento}
            onChangeText={setFinca('departamento')} placeholder="Córdoba" />
        </View>
        <View style={[s.fieldWrap, {flex:1}]}>
          <Text style={s.fieldLbl}>Municipio</Text>
          <TextInput style={s.field} value={fincaData.municipio}
            onChangeText={setFinca('municipio')} placeholder="Montería" />
        </View>
      </View>
      <View style={s.fieldWrap}>
        <Text style={s.fieldLbl}>Hectáreas totales (opcional)</Text>
        <TextInput style={s.field} value={fincaData.hectareas_total}
          onChangeText={setFinca('hectareas_total')} placeholder="2.5" keyboardType="decimal-pad" />
      </View>
    </ScrollView>
  );

  const renderPaso2 = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      <Icono name="tractor-variant" size={64} color={Colors.secondary} />
      <Text style={s.pasoTit}>¿Qué manejas en tu finca?</Text>
      <Text style={s.pasoDesc}>Selecciona todo lo que aplique. Puedes cambiarlo después.</Text>

      <View style={s.lineasGrid}>
        {LINEAS.map(l => {
          const sel = lineasSel.includes(l.codigo);
          return (
            <TouchableOpacity key={l.codigo}
              style={[s.lineaCard, sel && s.lineaCardSel]}
              onPress={() => toggleLinea(l.codigo)}
              activeOpacity={0.75}>
              <Icono name={ICONO_LINEA[l.codigo]} size={28} />
              <Text style={[s.lineaNombre, sel && s.lineaNombreSel]}>{l.nombre}</Text>
              <Text style={s.lineaDesc}>{l.desc}</Text>
              {sel && (
                <View style={s.lineaCheck}>
                  <Ionicons name="checkmark" size={12} color="#fff" />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {lineasSel.length > 0 && (
        <View style={s.cantidadesWrap}>
          <Text style={s.cantTit}>¿Cuántos tienes aproximadamente?</Text>
          {lineasSel.map(codigo => {
            const linea = LINEAS.find(l => l.codigo === codigo);
            const lbl = codigo === 'cultivos' ? 'Hectáreas' : codigo === 'piscicola' ? 'Estanques' : 'Cabezas / colmenas';
            return (
              <View key={codigo} style={s.cantRow}>
                <Text style={s.cantLbl}>{linea.nombre}</Text>
                <TextInput style={s.cantInput} value={cantidades[codigo] || ''}
                  onChangeText={v => setCantidades(p => ({ ...p, [codigo]: v }))}
                  placeholder={`# ${lbl}`} keyboardType="numeric" />
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );

  const renderPaso3 = () => (
    <View style={s.pasoWrap}>
      <Icono name="check-circle-outline" size={64} color={Colors.secondary} />
      <Text style={s.pasoTit}>¡Todo listo!</Text>
      <Text style={s.pasoDesc}>
        Tu finca está configurada con {lineasSel.length} línea{lineasSel.length !== 1 ? 's' : ''} productiva{lineasSel.length !== 1 ? 's' : ''}.
      </Text>
      <View style={s.resumenLineas}>
        {lineasSel.map(c => {
          const l = LINEAS.find(x => x.codigo === c);
          return (
            <View key={c} style={s.resumenItem}>
              <Icono name={ICONO_LINEA[l?.codigo]} />
              <Text style={s.resumenNombre}>{l?.nombre}</Text>
              {cantidades[c] && <Text style={s.resumenCant}>{cantidades[c]}</Text>}
            </View>
          );
        })}
      </View>
    </View>
  );

  const pasos = [renderPaso0, renderPaso1, renderPaso2, renderPaso3];
  const esPasoFinal = paso === 3;

  return (
    <View style={s.container}>
      {/* Progress dots */}
      <View style={s.dots}>
        {PASOS.map((_, i) => (
          <View key={i} style={[s.dot, i === paso && s.dotActive, i < paso && s.dotDone]} />
        ))}
      </View>

      {/* Contenido */}
      <View style={s.content}>
        {pasos[paso]()}
      </View>

      {/* Botones */}
      <View style={s.footer}>
        {paso > 0 && (
          <TouchableOpacity style={s.backBtn} onPress={() => setPaso(p => p - 1)}>
            <Ionicons name="chevron-back" size={20} color={Colors.primary} />
            <Text style={s.backTxt}>Atrás</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[s.nextBtn, guardando && { opacity: 0.6 }]}
          disabled={guardando}
          onPress={() => {
            if (esPasoFinal) { guardarLineas(); }
            else if (paso === 2 && lineasSel.length === 0) {
              Alert.alert('Selecciona al menos una línea productiva');
            } else {
              setPaso(p => p + 1);
            }
          }}>
          <Text style={s.nextTxt}>
            {esPasoFinal ? (guardando ? 'Guardando...' : '¡Empezar!') : 'Siguiente'}
          </Text>
        </TouchableOpacity>
      </View>

      {paso === 0 && (
        <TouchableOpacity style={s.skipBtn} onPress={onSkip}>
          <Text style={s.skipTxt}>Omitir configuración</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex:1, backgroundColor: Colors.background },
  dots: { flexDirection:'row', justifyContent:'center', gap:8, paddingTop:52, paddingBottom:16 },
  dot: { width:8, height:8, borderRadius:4, backgroundColor:Colors.borderLight },
  dotActive: { width:24, backgroundColor:Colors.secondary },
  dotDone: { backgroundColor:Colors.success },
  content: { flex:1, paddingHorizontal:Spacing.xl, paddingBottom:Spacing.base },
  pasoWrap: { flex:1, alignItems:'center', justifyContent:'center', gap:16 },
  bigEmoji: { fontSize:64, textAlign:'center' },
  pasoTit: { fontSize:26, fontWeight:'800', color:Colors.textPrimary, textAlign:'center' },
  pasoDesc: { fontSize:15, color:Colors.textSecondary, textAlign:'center', lineHeight:22 },
  features: { width:'100%', gap:10, marginTop:8 },
  featureRow: { flexDirection:'row', alignItems:'center', backgroundColor:Colors.surface, borderRadius:BorderRadius.md, padding:12, ...Shadows.small },
  featureTxt: { fontSize:14, color:Colors.textPrimary, fontWeight:'500' },
  fieldWrap: { marginBottom:12 },
  fieldLbl: { fontSize:12, fontWeight:'600', color:Colors.textSecondary, marginBottom:4 },
  field: { borderWidth:1.5, borderColor:Colors.border, borderRadius:BorderRadius.md, paddingHorizontal:12, paddingVertical:11, fontSize:14, color:Colors.textPrimary, backgroundColor:Colors.surface },
  row2: { flexDirection:'row', gap:10 },
  lineasGrid: { flexDirection:'row', flexWrap:'wrap', gap:10, marginBottom:16 },
  lineaCard: { width:'47%', backgroundColor:Colors.surface, borderRadius:BorderRadius.xl, padding:14, borderWidth:2, borderColor:Colors.borderLight, alignItems:'center', gap:4, ...Shadows.small, position:'relative' },
  lineaCardSel: { borderColor:Colors.secondary, backgroundColor:Colors.secondary+'10' },
  lineaEmoji: { fontSize:30 },
  lineaNombre: { fontSize:13, fontWeight:'700', color:Colors.textPrimary, textAlign:'center' },
  lineaNombreSel: { color:Colors.primary },
  lineaDesc: { fontSize:11, color:Colors.textMuted, textAlign:'center' },
  lineaCheck: { position:'absolute', top:6, right:6, width:18, height:18, borderRadius:9, backgroundColor:Colors.success, alignItems:'center', justifyContent:'center' },
  cantidadesWrap: { backgroundColor:Colors.surface, borderRadius:BorderRadius.lg, padding:Spacing.base, gap:10, marginBottom:20, ...Shadows.small },
  cantTit: { fontSize:14, fontWeight:'700', color:Colors.textPrimary, marginBottom:4 },
  cantRow: { flexDirection:'row', alignItems:'center', justifyContent:'space-between', gap:10 },
  cantLbl: { fontSize:13, color:Colors.textPrimary, flex:1 },
  cantInput: { width:100, borderWidth:1.5, borderColor:Colors.border, borderRadius:BorderRadius.md, paddingHorizontal:10, paddingVertical:8, fontSize:14, textAlign:'center', backgroundColor:'#F8FAF8' },
  resumenLineas: { flexDirection:'row', flexWrap:'wrap', gap:10, justifyContent:'center', marginTop:8 },
  resumenItem: { backgroundColor:Colors.surface, borderRadius:BorderRadius.lg, padding:12, alignItems:'center', gap:4, ...Shadows.small, minWidth:80 },
  resumenEmoji: { fontSize:28 },
  resumenNombre: { fontSize:12, fontWeight:'700', color:Colors.textPrimary, textAlign:'center' },
  resumenCant: { fontSize:11, color:Colors.textMuted },
  footer: { flexDirection:'row', gap:12, padding:Spacing.base, paddingBottom:Spacing.xl, alignItems:'center' },
  backBtn: { flexDirection:'row', alignItems:'center', gap:4, paddingHorizontal:12, paddingVertical:12 },
  backTxt: { fontSize:14, color:Colors.primary, fontWeight:'600' },
  nextBtn: { flex:1, backgroundColor:Colors.secondary, borderRadius:BorderRadius.xl, paddingVertical:15, alignItems:'center', ...Shadows.medium },
  nextTxt: { fontSize:16, fontWeight:'800', color:Colors.white },
  skipBtn: { alignItems:'center', paddingBottom:Spacing.xl },
  skipTxt: { fontSize:13, color:Colors.textMuted },
});
