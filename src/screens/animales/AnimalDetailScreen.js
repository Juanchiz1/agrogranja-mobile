// src/screens/animales/AnimalDetailScreen.js
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common';
import { Datos, Encabezado, Fila, Pares, Pestanas, Registros } from '../../components/common/Detalle';
import { FormEvento } from '../../components/common/FormEvento';
import { ICONO_EVENTO, iconoEspecie } from '../../components/common/Icono';
import { Linea } from '../../components/common/Graficos';
import { FilaOrdeno, FilaPostura, FormOrdeno, FormPeso, FormPostura } from './registros/Produccion';
import { FormParto, FormServicio, Servicio } from './registros/Crias';
import { FormSalida } from './registros/Salida';
import { ESTADO_ANIMAL, ETAPA_ANIMAL, EVENTO_ANIMAL, EVENTOS_ANIMAL_A_MANO, EVENTOS_CON_DOSIS, familiaDe } from '../../datos/catalogos';
import {
  borrarEvento, borrarOrdeno, borrarPeso, borrarPostura, borrarServicio, eliminarAnimal, historialAnimal, leerAnimal, nombreAnimal, registrarEvento,
} from '../../datos/animales';
import { useDatos } from '../../hooks/useDatos';
import { confirmar } from '../../utils/avisos';
import { fechaCercana, formatDate } from '../../utils/fechas';
import { formatNumber, plural } from '../../utils/numeros';
import { BorderRadius, Colors, COLOR_ESTADO, Spacing } from '../../utils/theme';

const cargarFicha = async (id) => {
  const [animal, historial] = await Promise.all([leerAnimal(id), historialAnimal(id)]);
  return animal && { animal, ...historial };
};

export default function AnimalDetailScreen({ navigation, route }) {
  const { id, ver = 'ficha' } = route.params;
  const { usuario: { id: uid } } = useAuth();
  const [pestana, setPestana] = useState(ver);
  useEffect(() => setPestana(ver), [id, ver]); // un aviso puede abrir otra pestaña
  const [ficha, recargar] = useDatos(useCallback(() => cargarFicha(id), [id]));

  if (!ficha) return <View style={styles.pantalla} />;
  const { animal } = ficha;
  const familia = familiaDe(animal);
  const activo = animal.estado === 'activo';
  const servicios = familia.camadas ? ficha.camadas : ficha.servicios;
  const gestacion = servicios.some(s => !s.fecha_parto_real && s.resultado_diagnostico !== 'negativo');
  const pestanas = [
    ['ficha', 'Ficha'], ['historial', 'Salud'], familia.leche && ['leche', 'Leche'], familia.huevos && ['huevos', 'Huevos'], familia.dias && ['crias', 'Crías'], ['pesos', 'Pesos'],
  ].filter(Boolean);

  const listo = (cerrar) => () => { cerrar(); recargar(); };
  const borrar = (que, detalle, accion) => () => confirmar(`Borrar ${que}`, detalle, 'Borrar', async () => { await accion(); recargar(); });

  return (
    <View style={styles.pantalla}>
      <Encabezado foto={animal.foto} icono={iconoEspecie(animal.especie)} titulo={nombreAnimal(animal)}
        detalle={[animal.especie, animal.cantidad > 1 && plural(animal.cantidad, 'animal', 'animales')].filter(Boolean).join(' · ')}
        etiqueta={{ texto: ESTADO_ANIMAL[animal.estado], color: COLOR_ESTADO[animal.estado] }} />
      <Pestanas pestanas={pestanas} value={pestana} onChange={setPestana} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {pestana === 'ficha' && (
          <>
            <Datos datos={[
              ['Etapa', ETAPA_ANIMAL[animal.etapa_vida]], ['Raza', animal.raza], ['Peso', animal.peso_promedio && `${formatNumber(animal.peso_promedio)} ${animal.unidad_peso}`],
              ['Partos', animal.num_partos || null], ['Está en', animal.ubicacion], ['Nació', formatDate(animal.fecha_nacimiento)], ['Llegó', formatDate(animal.fecha_ingreso)],
              ['Produce', animal.produccion], ['Notas', animal.notas],
            ]} />
            {activo && (
              <View style={{ marginTop: Spacing.lg }}>
                <Registros titulo="¿Se vendió o se murió?" items={[]} formulario={(cerrar) => <FormSalida uid={uid} animal={animal} onListo={listo(cerrar)} />} />
              </View>
            )}
            <Pares>
              <Button title="Editar" icon="create-outline" variant="secondary" style={{ flex: 1 }} onPress={() => navigation.navigate('AnimalForm', { id })} />
              <Button title="Eliminar" icon="trash-outline" variant="ghost" style={{ flex: 1 }} textStyle={{ color: Colors.danger }}
                onPress={() => confirmar('Eliminar animal', 'Se borra con todo su historial. Si se vendió o se murió, mejor anótalo arriba. Los gastos e ingresos se conservan.', 'Eliminar', async () => { await eliminarAnimal(id); navigation.goBack(); })} />
            </Pares>
          </>
        )}

        {pestana === 'historial' && (
          <Registros titulo="Salud e historial" vacio="Anota vacunas, purgas y tratamientos. Si se repiten, Flor te avisa." items={ficha.eventos}
            formulario={(cerrar) => (
              <FormEvento tipos={EVENTOS_ANIMAL_A_MANO.map(value => ({ value, label: EVENTO_ANIMAL[value] }))} conDosis={EVENTOS_CON_DOSIS} ejemplo="Ej: Aftosa"
                onGuardar={async (evento, gasto) => { await registrarEvento(uid, animal, evento, gasto); listo(cerrar)(); }} />
            )}>
            {e => (
              <Fila icono={ICONO_EVENTO[e.tipo] || 'nota'} titulo={e.titulo} detalle={[fechaCercana(e.fecha), e.dosis].filter(Boolean).join(' · ')}
                nota={[e.proxima_dosis && `Se repite el ${formatDate(e.proxima_dosis)}`, e.descripcion].filter(Boolean).join('. ')}
                onBorrar={borrar('registro', `${e.titulo}.${e.gasto_id || e.ingreso_id ? ' También sale de las cuentas.' : ''}${e.tipo === 'venta' || e.tipo === 'muerte' ? ' La cantidad y el estado del animal no cambian: corrígelos en Editar.' : ''}`, () => borrarEvento(e.id))} />
            )}
          </Registros>
        )}

        {pestana === 'leche' && (
          <Registros titulo="Ordeños" vacio="Aún no hay ordeños." items={ficha.ordenos} formulario={(cerrar) => <FormOrdeno uid={uid} animales={[animal]} onListo={listo(cerrar)} />}>
            {o => <FilaOrdeno ordeno={o} onBorrar={borrar('ordeño', `${formatNumber(o.litros, 1)} litros.`, () => borrarOrdeno(o.id))} />}
          </Registros>
        )}

        {pestana === 'huevos' && (
          <Registros titulo="Huevos por día" vacio="Aún no hay huevos anotados." items={ficha.postura} formulario={(cerrar) => <FormPostura uid={uid} animales={[animal]} onListo={listo(cerrar)} />}>
            {p => <FilaPostura postura={p} onBorrar={borrar('registro', plural(p.huevos_total, 'huevo', 'huevos'), () => borrarPostura(p.id))} />}
          </Registros>
        )}

        {pestana === 'crias' && (
          <>
            <Registros titulo="Montas y partos" vacio="Anota la monta y te avisamos cuándo pariría." items={servicios}
              formulario={(cerrar) => <FormServicio uid={uid} animales={[animal]} onListo={listo(cerrar)} />}>
              {s => <Servicio uid={uid} animal={animal} servicio={s} onCambio={recargar} onBorrar={borrar('registro', 'Las crías que ya agregaste se conservan.', () => borrarServicio(animal, s.id))} />}
            </Registros>
            {!gestacion && (
              <View style={{ marginTop: Spacing.lg }}>
                <Registros titulo="¿Parió y no anotaste la monta?" items={[]} formulario={(cerrar) => <FormParto uid={uid} animal={animal} onListo={listo(cerrar)} />} />
              </View>
            )}
          </>
        )}

        {pestana === 'pesos' && (
          <>
            {ficha.pesos.length > 1 && (
              <View style={styles.grafica}><Linea datos={[...ficha.pesos].reverse().map(p => ({ etiqueta: formatDate(p.fecha).slice(0, 5), valor: p.peso }))} unidad={ficha.pesos[0].unidad} /></View>
            )}
            <Registros titulo="Pesos" vacio="Pesa al animal cada mes para ver cómo gana." items={ficha.pesos} formulario={(cerrar) => <FormPeso uid={uid} animal={animal} onListo={listo(cerrar)} />}>
              {p => <Fila icono="peso" titulo={fechaCercana(p.fecha)} valor={`${formatNumber(p.peso)} ${p.unidad}`} onBorrar={borrar('peso', `${formatNumber(p.peso)} ${p.unidad}.`, () => borrarPeso(p.id, id))} />}
            </Registros>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.base, paddingBottom: Spacing.xxxl },
  grafica: { padding: Spacing.base, marginBottom: Spacing.md, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg },
});
