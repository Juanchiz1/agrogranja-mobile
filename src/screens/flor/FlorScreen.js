// src/screens/flor/FlorScreen.js
// Conversación con Flor del Campo. Entiende dentro del celular, sin internet.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { useAuth } from '../../context/AuthContext';
import { FlorRedonda } from '../../components/common/Flor';
import { Icono } from '../../components/common/Icono';
import { cargarContexto } from '../../flor/contexto';
import { continuar, entender } from '../../flor/entender';
import { describir, registrar, revisar } from '../../flor/registrar';
import { observar, responder } from '../../flor/responder';
import { guardarTarea } from '../../datos/tareas';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';
import { programarRecordatorios } from '../../utils/recordatorios';
import { todayISO } from '../../utils/fechas';

const PREGUNTAS = {
  valor: '¿Cuánto fue?', categoria: '¿En qué fue el gasto?', persona: '¿Con quién es?', animal: '¿De cuál animal?',
  mm: '¿Cuántos milímetros marcó el pluviómetro?', titulo: '¿Qué te recuerdo?',
  vivas: '¿Cuántas crías nacieron vivas?', jornal: '¿A cuánto le pagas el día?',
};
const EJEMPLOS = ['Gasté 85 mil en abono', '¿Cómo voy este mes?', 'Le fié 50 mil a Carlos', '¿Quién me debe?'];
const AYUDA = {
  texto: 'Cuéntame lo que pasó en la finca y lo anoto. También respondo con tus cuentas. Por ejemplo:',
  filas: [['Cuentas', 'Vendí 10 litros de leche a 2.000'], ['Producción', 'Recogí 21 huevos'], ['Bodega', 'Usé 20 kilos de urea'], ['Fiados', 'Carlos me abonó 30 mil'], ['Jornales', 'José trabajó 2 días a 60 mil'], ['Animales', 'Parió la Canela'], ['Tareas', 'Recuérdame vacunar el lunes a las 6'], ['Lluvia', 'Llovió 20 milímetros']],
  sugerencias: ['¿Cuánto gasté este mes?', '¿Qué tareas tengo?', '¿Qué cultivo deja más?'],
};
const SUCESOS = {
  muerte: { texto: 'Lo siento mucho. Dime cuál fue y lo anoto, o búscalo en Animales.', animo: 'preocupada', ir: { label: 'Ver animales', tab: 'Animales' } },
  nacimiento: { texto: '¡Qué buena noticia! Agrégalo a tus animales.', animo: 'feliz', ir: { label: 'Agregar animal', tab: 'Animales', screen: 'AnimalForm' } },
  siembra: { texto: '¡Buena siembra! Anota el cultivo para seguirle los gastos y la cosecha.', animo: 'feliz', ir: { label: 'Agregar cultivo', tab: 'Cultivos', screen: 'CultivoForm' } },
};
// Pantalla para terminar a mano lo que Flor entendió
const enFormulario = (tab, screen) => (datos) => ({ tab, screen, params: { inicial: datos } });
const enFicha = (ver) => (datos) => ({ tab: 'Animales', screen: 'AnimalDetail', params: { id: datos.animal_id, ver } });
const CAMBIAR = {
  gasto: enFormulario('Finanzas', 'GastoForm'), ingreso: enFormulario('Finanzas', 'IngresoForm'), tarea: enFormulario('Mas', 'TareaForm'), deuda: enFormulario('Mas', 'DeudaForm'),
  venta: enFicha('ficha'), muerte: enFicha('ficha'), parto: enFicha('crias'), labor: (d) => ({ tab: 'Mas', screen: 'PersonaDetail', params: { id: d.persona_id } }),
};
// La cara que pone Flor al proponer o guardar
const ANIMO = { muerte: 'preocupada', parto: 'feliz', gasto: 'guino', ingreso: 'feliz' };

let siguienteId = 1;

export default function FlorScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const insets = useSafeAreaInsets();
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState('');
  const [pendiente, setPendiente] = useState(null); // { mensajeId, ...propuesta }
  const [ocupada, setOcupada] = useState(false);
  const lista = useRef(null);

  const agregar = useCallback((m) => {
    const id = siguienteId++;
    setMensajes(p => [...p, { id, de: 'flor', ...m }]);
    return id;
  }, []);
  const cambiar = (id, cambios) => setMensajes(p => p.map(m => (m.id === id ? { ...m, ...cambios } : m)));

  useEffect(() => {
    let activa = true;
    (async () => {
      const avisos = await observar(await cargarContexto(usuario.id)).catch(e => { console.warn('[flor]', e.message); return []; });
      if (!activa) return;
      agregar({ texto: `Hola, ${usuario.nombre.split(' ')[0]}. Soy Flor del Campo. Cuéntame qué pasó hoy en la finca o pregúntame por tus cuentas.`, sugerencias: avisos.length ? [] : EJEMPLOS });
      if (avisos.length) agregar({ texto: 'Esto me llamó la atención:', animo: avisos[0].animo, avisos: avisos.slice(0, 3), sugerencias: EJEMPLOS });
      if (route.params?.decir) enviar(route.params.decir);
    })();
    return () => { activa = false; Speech.stop(); };
  // Solo al abrir: la conversación no se reinicia si cambia algo de la finca
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const abrir = ({ tab, screen, params }) => navigation.popTo('Tabs', { screen: tab, params: screen ? { screen, params, initial: false } : undefined });

  // Muestra la propuesta o pregunta lo que falta
  const proponer = (p, ctx) => {
    if (p.falta) {
      const sugerencias = p.falta === 'categoria' ? ctx.categorias.slice(0, 6) : p.falta === 'animal' ? p.opciones.map(a => a.nombre_lote || a.especie) : p.falta === 'persona' ? ctx.personas.slice(0, 5).map(x => x.nombre) : [];
      agregar({ texto: PREGUNTAS[p.falta], animo: 'pensando', sugerencias });
      setPendiente(p);
      return;
    }
    const problema = revisar(p);
    if (problema) { agregar({ texto: problema, animo: 'sorprendida' }); setPendiente(null); return; }
    const mensajeId = agregar({ texto: p.clase === 'muerte' ? 'Lo siento mucho. ¿Lo anoto así?' : p.clase === 'parto' ? '¡Qué alegría! ¿Lo anoto así?' : '¿Lo anoto así?', animo: ANIMO[p.clase], propuesta: p });
    setPendiente({ ...p, mensajeId });
  };

  const guardar = async (p) => {
    setOcupada(true);
    try {
      const { texto: listo, deshacer } = await registrar(usuario.id, p);
      cambiar(p.mensajeId, { estado: 'guardado' });
      agregar({ texto: listo, animo: p.clase === 'muerte' ? 'preocupada' : 'feliz', deshacer });
      setPendiente(null);
      programarRecordatorios(usuario.id);
    } catch (e) {
      console.warn('[flor]', e.message);
      agregar({ texto: 'No pude guardarlo. Inténtalo de nuevo.' });
    } finally { setOcupada(false); }
  };
  const descartar = (p) => { if (p?.mensajeId) cambiar(p.mensajeId, { estado: 'descartado' }); setPendiente(null); };

  const deshacer = async (m) => {
    cambiar(m.id, { deshacer: null });
    try { await m.deshacer(); agregar({ texto: 'Lo deshice.' }); } catch (e) { console.warn('[flor]', e.message); agregar({ texto: 'No pude deshacerlo. Bórralo desde su lista.' }); }
  };

  const llamarVeterinario = async (animal) => {
    const id = await guardarTarea(usuario.id, null, {
      titulo: `Llamar al veterinario${animal ? ` por ${animal.nombre_lote || animal.especie}` : ''}`, tipo: 'visita_veterinario', fecha: todayISO(), prioridad: 'alta', animal_id: animal?.id ?? null,
    });
    if (id) agregar({ texto: 'Quedó en tus tareas de hoy, con prioridad alta.', ir: { label: 'Ver agenda', tab: 'Mas', screen: 'Tareas' } });
  };

  const enviar = async (dicho) => {
    const frase = dicho.trim();
    if (!frase || ocupada) return;
    setTexto('');
    agregar({ de: 'yo', texto: frase });
    setOcupada(true);
    try {
      const ctx = await cargarContexto(usuario.id);
      if (pendiente) {
        const r = continuar(frase, pendiente, ctx);
        if (r?.confirmar) { await guardar(pendiente); return; }
        descartar(pendiente);
        if (r?.cancelar) { agregar({ texto: 'Listo, no anoto nada.' }); return; }
        if (r) { proponer({ ...r.pendiente, mensajeId: null }, ctx); return; }
      }
      const r = entender(frase, ctx);
      if (r.datos) { proponer(r, ctx); return; }
      const respuesta = {
        consulta: () => responder(r, ctx),
        saludo: () => ({ texto: '¡Hola! ¿Qué anotamos hoy?', animo: 'feliz', sugerencias: EJEMPLOS }),
        gracias: () => ({ texto: 'Con gusto. Aquí estoy para lo que necesites.', animo: 'feliz' }),
        ayuda: () => AYUDA,
        salud: () => ({ texto: 'Con la salud de los animales no me arriesgo a aconsejar: ni remedios ni dosis. Eso lo debe decir un veterinario. ¿Te lo dejo como tarea para hoy?', animo: 'preocupada', veterinario: { animal: r.animal || null } }),
        suceso: () => SUCESOS[r.que],
        editar: () => ({ texto: 'Para cambiar o borrar algo, ábrelo en su lista. Lo que acabo de anotar lo puedes deshacer aquí mismo.', ir: { label: 'Ver cuentas', tab: 'Finanzas' } }),
        sinAnimal: () => ({ texto: r.de === 'huevos' ? 'Primero agrega tus gallinas en Animales y después anoto los huevos.' : 'Primero agrega la vaca en Animales y después anoto el ordeño.', ir: { label: 'Agregar animal', tab: 'Animales', screen: 'AnimalForm' } }),
      }[r.clase];
      agregar(respuesta ? await respuesta() : { texto: 'Eso no lo entendí. Dímelo corto, como en estos ejemplos:', animo: 'pensando', sugerencias: EJEMPLOS });
    } catch (e) {
      console.warn('[flor]', e.message);
      agregar({ texto: 'Algo falló al buscar en tus datos. Inténtalo de nuevo.' });
    } finally { setOcupada(false); }
  };

  const ultimo = mensajes[mensajes.length - 1];

  return (
    <View style={styles.pantalla}>
      <ScrollView ref={lista} style={{ flex: 1 }} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => lista.current?.scrollToEnd({ animated: true })}>
        {mensajes.map((m, i) => (m.de === 'yo'
          ? <View key={m.id} style={styles.mio}><Text style={styles.mioTxt}>{m.texto}</Text></View>
          : (
            <View key={m.id} style={styles.fila}>
              {mensajes[i - 1]?.de !== 'flor' ? <FlorRedonda size={44} animo={m.animo} /> : <View style={{ width: 44 }} />}
              <View style={{ flex: 1, alignItems: 'flex-start' }}>
                <View style={[styles.burbuja, m.propuesta && { alignSelf: 'stretch' }]}>
                  <View style={styles.textoFila}>
                    <Text style={styles.texto}>{m.texto}</Text>
                    <TouchableOpacity onPress={() => decirEnVoz(m)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Escuchar">
                      <Ionicons name="volume-medium-outline" size={20} color={Colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                  {m.filas?.length > 0 && (
                    <View style={styles.tabla}>
                      {m.filas.map(([a, b], j) => (
                        <View key={j} style={styles.dato}>
                          <Text style={styles.datoNombre}>{a}</Text><Text style={styles.datoValor}>{b}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {m.avisos?.map((a, j) => (
                    <TouchableOpacity key={j} style={styles.aviso} onPress={() => abrir(a.ir)}>
                      <Icono name={a.icono} size={26} /><Text style={styles.avisoTxt}>{a.texto}</Text>
                      <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                    </TouchableOpacity>
                  ))}
                  {m.propuesta && <Propuesta propuesta={m.propuesta} estado={m.estado} ocupada={ocupada}
                    onGuardar={() => guardar({ ...m.propuesta, mensajeId: m.id })} onNo={() => descartar({ mensajeId: m.id })}
                    onCambiar={CAMBIAR[m.propuesta.clase] && (() => { descartar({ mensajeId: m.id }); abrir(CAMBIAR[m.propuesta.clase](m.propuesta.datos)); })} />}
                  {m.ir && <TouchableOpacity style={styles.enlace} onPress={() => abrir(m.ir)}><Text style={styles.enlaceTxt}>{m.ir.label}</Text></TouchableOpacity>}
                  {m.veterinario && ultimo.id === m.id && <TouchableOpacity style={styles.enlace} onPress={() => llamarVeterinario(m.veterinario.animal)}><Text style={styles.enlaceTxt}>Sí, dejar la tarea</Text></TouchableOpacity>}
                  {m.deshacer && <TouchableOpacity style={styles.enlace} onPress={() => deshacer(m)}><Text style={styles.enlaceTxt}>Deshacer</Text></TouchableOpacity>}
                </View>
                {ultimo.id === m.id && m.sugerencias?.length > 0 && (
                  <View style={styles.sugerencias}>
                    {m.sugerencias.map(s => <TouchableOpacity key={s} style={styles.sugerencia} onPress={() => enviar(s)}><Text style={styles.sugerenciaTxt}>{s}</Text></TouchableOpacity>)}
                  </View>
                )}
              </View>
            </View>
          )))}
      </ScrollView>

      <View style={[styles.pie, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <View style={styles.entrada}>
          <TextInput style={styles.input} value={texto} onChangeText={setTexto} placeholder="Escribe o dicta con el teclado" placeholderTextColor={Colors.textMuted}
            onSubmitEditing={() => enviar(texto)} returnKeyType="send" submitBehavior="submit" maxLength={200} accessibilityLabel="Mensaje para Flor" />
          <TouchableOpacity style={[styles.enviar, !texto.trim() && { opacity: 0.4 }]} onPress={() => enviar(texto)} disabled={!texto.trim() || ocupada} accessibilityLabel="Enviar">
            <Ionicons name="arrow-up" size={24} color={Colors.white} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const decirEnVoz = async (m) => {
  const hablando = await Speech.isSpeakingAsync();
  await Speech.stop();
  if (hablando) return;
  const partes = [m.texto, ...(m.filas || []).map(f => f.join(': ')), ...(m.avisos || []).map(a => a.texto)];
  // "$85.000" se oye mejor como "85.000 pesos"
  Speech.speak(partes.join('. ').replace(/\$([\d.]+)/g, '$1 pesos'), { language: 'es-CO' });
};

const Propuesta = ({ propuesta, estado, ocupada, onGuardar, onNo, onCambiar }) => {
  const { titulo, icono, valor, filas } = describir(propuesta);
  return (
    <View style={[styles.tarjeta, estado === 'descartado' && { opacity: 0.5 }]}>
      <View style={styles.tarjetaTop}>
        <Icono name={icono} size={34} />
        <View style={{ flex: 1 }}>
          <Text style={styles.tarjetaTit}>{titulo}</Text>
          <Text style={styles.tarjetaVal}>{valor}</Text>
        </View>
      </View>
      {filas.map(([a, b]) => <View key={a} style={styles.dato}><Text style={styles.datoNombre}>{a}</Text><Text style={styles.datoValor}>{b}</Text></View>)}
      {estado
        ? <Text style={styles.estado}>{estado === 'guardado' ? 'Anotado' : 'Sin anotar'}</Text>
        : (
          <View style={styles.botones}>
            <TouchableOpacity style={[styles.boton, styles.botonSi]} onPress={onGuardar} disabled={ocupada}><Text style={[styles.botonTxt, { color: Colors.white }]}>Anotar</Text></TouchableOpacity>
            {onCambiar && <TouchableOpacity style={styles.boton} onPress={onCambiar}><Text style={styles.botonTxt}>Cambiar</Text></TouchableOpacity>}
            <TouchableOpacity style={styles.boton} onPress={onNo}><Text style={styles.botonTxt}>No</Text></TouchableOpacity>
          </View>
        )}
    </View>
  );
};

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.base, gap: Spacing.md },
  fila: { flexDirection: 'row', gap: 8 },
  burbuja: { maxWidth: '100%', backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, borderTopLeftRadius: 4, padding: Spacing.md, ...Shadows.small },
  textoFila: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  texto: { flexShrink: 1, fontSize: 16, lineHeight: 23, color: Colors.textPrimary },
  mio: { alignSelf: 'flex-end', maxWidth: '82%', backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.lg, borderTopRightRadius: 4, paddingVertical: 10, paddingHorizontal: 14 },
  mioTxt: { fontSize: 16, lineHeight: 23, color: Colors.white },
  tabla: { marginTop: 8, alignSelf: 'stretch' },
  dato: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 7, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  datoNombre: { flexShrink: 1, fontSize: 14, color: Colors.textSecondary },
  datoValor: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: Colors.textPrimary, textAlign: 'right' },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.borderLight, marginTop: 6 },
  avisoTxt: { flex: 1, fontSize: 15, lineHeight: 21, color: Colors.textPrimary },
  enlace: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center', marginTop: 4 },
  enlaceTxt: { fontSize: 15, fontWeight: '700', color: Colors.secondary },
  tarjeta: { alignSelf: 'stretch', marginTop: 10, padding: Spacing.md, borderRadius: BorderRadius.md, backgroundColor: Colors.surfaceAlt },
  tarjetaTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  tarjetaTit: { fontSize: 13, color: Colors.textSecondary },
  tarjetaVal: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  botones: { flexDirection: 'row', gap: 8, marginTop: 10 },
  boton: { flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: BorderRadius.md, backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border },
  botonSi: { backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  botonTxt: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  estado: { marginTop: 8, fontSize: 14, fontWeight: '700', color: Colors.textSecondary },
  sugerencias: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  sugerencia: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 14, borderRadius: BorderRadius.md, backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border },
  sugerenciaTxt: { fontSize: 14, fontWeight: '600', color: Colors.primaryLight },
  pie: { backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.borderLight, paddingHorizontal: Spacing.md, paddingTop: 10 },
  entrada: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, minHeight: 50, fontSize: 16, color: Colors.textPrimary, backgroundColor: Colors.surfaceAlt, borderRadius: BorderRadius.lg, paddingHorizontal: 16 },
  enviar: { width: 50, height: 50, borderRadius: 25, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center' },
});
