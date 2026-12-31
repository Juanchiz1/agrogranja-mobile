// src/database/demo.js
// Finca de ejemplo. Se crea solo si la persona la pide y se puede borrar completa.
import { dbGet, insertRecord, enTransaccion } from './db';
import { sumarDias, todayISO } from '../utils/fechas';

const dia = (n) => sumarDias(todayISO(), n);

export const crearFincaDemo = async () => {
  const existente = await dbGet('SELECT id FROM usuarios WHERE es_demo = 1');
  if (existente) return existente.id;

  let uid;
  await enTransaccion(async () => {
    uid = await insertRecord('usuarios', {
      nombre: 'Productor de ejemplo', nombre_finca: 'Finca El Progreso', departamento: 'Córdoba', municipio: 'Montería',
      tipo_produccion: 'Agrícola y ganadera', hectareas_total: 5.5, es_demo: 1, onboarding_completado: 1,
    });
    const crear = (tabla, datos) => insertRecord(tabla, { usuario_id: uid, ...datos });
    const varios = async (tabla, columnas, filas) => {
      const ids = [];
      for (const fila of filas) {
        ids.push(await crear(tabla, Object.fromEntries(columnas.map((c, i) => [c, fila[i]]))));
      }
      return ids;
    };

    await varios('usuario_lineas', ['linea_codigo', 'cantidad_aprox'], [['cultivos', 5], ['bovino', 3], ['avicola', 24], ['porcino', 2]]);

    const [maiz, yuca, platano, , cebolla] = await varios('cultivos', ['tipo', 'nombre', 'fecha_siembra', 'area', 'unidad', 'estado', 'notas'], [
      ['Maíz', 'Maíz amarillo, lote 1', dia(-48), 2, 'hectareas', 'activo', 'Sembrado en temporada de lluvias'],
      ['Yuca', 'Yuca, lote 2', dia(-120), 1.5, 'hectareas', 'activo', 'Variedad criolla'],
      ['Plátano', 'Plátano dominico, lote 3', dia(-300), 1, 'hectareas', 'activo', null],
      ['Arroz', 'Arroz de cañuelar', dia(-27), 1, 'hectareas', 'activo', 'Cuidar de los pájaros'],
      ['Cebolla', 'Cebolla de la huerta', dia(-95), 200, 'metros2', 'cosechado', null],
    ]);

    const [mariposa, lucero, , ponedoras, cerda] = await varios('animales',
      ['especie', 'nombre_lote', 'cantidad', 'fecha_ingreso', 'peso_promedio', 'unidad_peso', 'ubicacion', 'etapa_vida', 'produccion', 'favorito'], [
        ['Ganado bovino', 'Mariposa', 1, dia(-700), 410, 'kg', 'Potrero 1', 'adulto', 'Leche', 1],
        ['Ganado bovino', 'Lucero', 1, dia(-500), 385, 'kg', 'Potrero 1', 'adulto', 'Leche', 0],
        ['Ganado bovino', 'Canela', 1, dia(-160), 120, 'kg', 'Potrero 2', 'juvenil', 'Cría', 0],
        ['Gallinas', 'Ponedoras', 24, dia(-210), 2, 'kg', 'Gallinero', 'adulto', 'Huevos', 0],
        ['Cerdos', 'Pancha', 1, dia(-420), 160, 'kg', 'Corral', 'adulto', 'Cría', 0],
      ]);

    await varios('gastos', ['categoria', 'descripcion', 'valor', 'fecha', 'proveedor', 'cultivo_id', 'animal_id'], [
      ['Alimento animal', 'Concentrado para ponedoras', 145000, dia(-2), 'AgroVeterinaria El Campo', null, ponedoras],
      ['Transporte', 'Flete a la plaza', 60000, dia(-5), null, null, null],
      ['Fertilizantes', 'Urea, 2 bultos', 236000, dia(-9), 'Fertilizantes del Sinú', maiz, null],
      ['Veterinario', 'Visita y vacunas', 80000, dia(-16), null, null, mariposa],
      ['Mano de obra', 'Limpieza de lotes', 80000, dia(-21), null, yuca, null],
      ['Semillas', 'Semilla de maíz híbrido', 185000, dia(-47), 'AgroSemillas', maiz, null],
      ['Alimento animal', 'Concentrado y sal', 190000, dia(-38), 'AgroVeterinaria El Campo', null, null],
      ['Mano de obra', 'Jornales de siembra', 300000, dia(-46), null, maiz, null],
      ['Plaguicidas', 'Herbicida', 65000, dia(-66), null, yuca, null],
      ['Alimento animal', 'Concentrado', 175000, dia(-72), null, null, null],
      ['Servicios', 'Energía y agua', 88000, dia(-80), null, null, null],
      ['Mano de obra', 'Arreglo de cercas', 260000, dia(-101), null, null, null],
      ['Fertilizantes', 'Abono orgánico', 120000, dia(-108), null, platano, null],
      ['Alimento animal', 'Concentrado', 168000, dia(-131), null, null, null],
      ['Herramientas', 'Machetes y limas', 74000, dia(-139), null, null, null],
      ['Mano de obra', 'Siembra de yuca', 280000, dia(-119), null, yuca, null],
    ]);
    await varios('ingresos', ['tipo', 'descripcion', 'valor_total', 'cantidad', 'unidad', 'fecha', 'comprador', 'cultivo_id', 'animal_id'], [
      ['produccion_animal', 'Leche de la semana', 224000, 112, 'litros', dia(-1), 'Quesera La Fe', null, mariposa],
      ['cosecha_propia', 'Plátano dominico', 420000, 350, 'kg', dia(-6), 'Tienda Don Rubén', platano, null],
      ['produccion_animal', 'Huevos, 12 cubetas', 192000, 12, 'cubetas', dia(-12), 'Doña Liliana', null, ponedoras],
      ['produccion_animal', 'Leche de la quincena', 410000, 205, 'litros', dia(-19), 'Quesera La Fe', null, mariposa],
      ['cosecha_propia', 'Cebolla', 427500, 30, 'bultos', dia(-34), 'Plaza de mercado', cebolla, null],
      ['produccion_animal', 'Leche del mes', 690000, 345, 'litros', dia(-41), 'Quesera La Fe', null, mariposa],
      ['animal', 'Venta de 4 lechones', 720000, 4, 'unidades', dia(-68), 'Carlos Pérez', null, cerda],
      ['produccion_animal', 'Leche del mes', 640000, 320, 'litros', dia(-75), 'Quesera La Fe', null, mariposa],
      ['cosecha_propia', 'Plátano dominico', 600000, 500, 'kg', dia(-104), 'Comerciante local', platano, null],
      ['produccion_animal', 'Leche del mes', 580000, 290, 'litros', dia(-112), 'Quesera La Fe', null, mariposa],
      ['produccion_animal', 'Leche del mes', 560000, 280, 'litros', dia(-136), 'Quesera La Fe', null, mariposa],
    ]);
    await varios('cosechas', ['cultivo_id', 'producto', 'cantidad', 'unidad', 'precio_unitario', 'valor_estimado', 'fecha_cosecha', 'calidad', 'destino', 'comprador', 'ingreso_creado'], [
      [platano, 'Plátano dominico', 350, 'kg', 1200, 420000, dia(-6), 'buena', 'venta', 'Tienda Don Rubén', 1],
      [cebolla, 'Cebolla', 30, 'bultos', 14250, 427500, dia(-34), 'buena', 'plaza_mercado', null, 1],
    ]);

    await varios('inventario', ['nombre', 'categoria', 'cantidad_actual', 'stock_minimo', 'unidad', 'precio_unitario', 'proveedor', 'uso_principal'], [
      ['Semilla de maíz híbrido', 'Semillas', 40, 10, 'kg', 8500, 'AgroSemillas', 'cultivo'],
      ['Urea', 'Fertilizantes', 150, 50, 'kg', 2360, 'Fertilizantes del Sinú', 'cultivo'],
      ['Herbicida', 'Plaguicidas', 2, 4, 'litros', 38000, 'Agroproveedora', 'cultivo'],
      ['Vacuna fiebre aftosa', 'Medicamentos veterinarios', 12, 5, 'dosis', 2500, 'Veterinaria Central', 'animal'],
      ['Fumigadora de espalda', 'Herramientas', 1, 0, 'unidades', 185000, null, 'cultivo'],
    ]);
    await varios('tareas', ['titulo', 'tipo', 'fecha', 'hora', 'prioridad', 'responsable', 'completada', 'cultivo_id', 'animal_id'], [
      ['Alimentar gallinas', 'otro', dia(0), '06:30', 'alta', 'José Manuel', 0, null, ponedoras],
      ['Riego del maíz', 'riego', dia(0), '16:00', 'media', null, 0, maiz, null],
      ['Fertilizar la yuca', 'fertilizacion', dia(-1), null, 'media', null, 0, yuca, null],
      ['Vacunar el ganado', 'vacunacion', dia(3), '08:00', 'alta', null, 0, null, mariposa],
      ['Limpiar canales', 'otro', dia(-8), null, 'baja', null, 1, null, null],
    ]);

    const [jose] = await varios('personas', ['tipo', 'nombre', 'telefono', 'direccion', 'cargo', 'valor_jornal'], [
      ['trabajador', 'José Manuel', '3000000001', 'Las Flores', 'Oficios varios', 60000],
      ['comprador', 'Carlos Pérez', '3000000002', 'Las Flores', null, null],
      ['proveedor', 'AgroVeterinaria El Campo', '3000000003', 'Montería', null, null],
    ]);
    await varios('persona_labores', ['persona_id', 'descripcion', 'fecha', 'horas', 'valor_dia', 'total_pagar'], [
      [jose, 'Limpieza del lote de yuca', dia(-21), 16, 60000, 120000], [jose, 'Arreglo de la cerca', dia(-4), 8, 60000, 60000], [jose, 'Riego del maíz', dia(-2), 8, 60000, 60000],
    ]);
    const jornales = await crear('gastos', { categoria: 'Mano de obra', descripcion: 'Pago a José Manuel: Jornales', valor: 120000, fecha: dia(-20), proveedor: 'José Manuel', persona_id: jose });
    await crear('persona_pagos', { persona_id: jose, concepto: 'Jornales', valor: 120000, fecha: dia(-20), metodo_pago: 'efectivo', gasto_id: jornales });

    const [fiado, , tienda] = await varios('deudas', ['tipo', 'persona', 'concepto', 'categoria', 'valor', 'fecha', 'fecha_limite'], [
      ['me_deben', 'Carlos Pérez', '6 bultos de yuca', null, 270000, dia(-24), dia(-3)],
      ['me_deben', 'Doña Rosa', 'Huevos', null, 36000, dia(-6), dia(9)],
      ['debo', 'AgroVeterinaria El Campo', 'Concentrado', 'Alimento animal', 120000, dia(-12), dia(12)],
    ]);
    const pago = await crear('ingresos', { tipo: 'venta', descripcion: 'Pago de Carlos Pérez: 6 bultos de yuca', valor_total: 100000, fecha: dia(-10), comprador: 'Carlos Pérez' });
    await crear('deuda_abonos', { deuda_id: fiado, valor: 100000, fecha: dia(-10), ingreso_id: pago });
    await crear('deuda_abonos', { deuda_id: tienda, valor: 40000, fecha: dia(-4) });
    await varios('lluvias', ['fecha', 'mm'], [[dia(-3), 12], [dia(-7), 28], [dia(-11), 6], [dia(-18), 35], [dia(-33), 22], [dia(-37), 41], [dia(-44), 18],
      [dia(-52), 30], [dia(-66), 55], [dia(-71), 38], [dia(-83), 47], [dia(-97), 60], [dia(-104), 25]]);

    for (let d = 13; d >= 1; d--) {
      const base = [8.4, 8.9, 8.1, 9.2, 9.6, 9.0, 8.7][d % 7];
      await crear('animal_ordenos', { animal_id: mariposa, litros: base, sesion: 'am', fecha: dia(-d) });
      await crear('animal_ordenos', { animal_id: mariposa, litros: Math.round((base - 2.3) * 10) / 10, sesion: 'pm', fecha: dia(-d) });
      const huevos = [19, 21, 20, 22, 18, 21, 20][d % 7];
      await crear('avicola_postura', {
        animal_id: ponedoras, fecha: dia(-d), huevos_total: huevos, huevos_rotos: d % 5 === 0 ? 1 : 0,
        aves_presentes: 24, porcentaje_postura: Math.round(huevos / 24 * 1000) / 10, alimento_kg: 2.6,
      });
    }
    await varios('animal_pesos', ['animal_id', 'peso', 'fecha'], [[mariposa, 392, dia(-120)], [mariposa, 401, dia(-60)], [mariposa, 410, dia(-10)]]);
    await varios('animal_reproduccion', ['animal_id', 'fecha_servicio', 'tipo_servicio', 'resultado_diagnostico', 'fecha_probable_parto'], [
      [mariposa, dia(-265), 'monta_natural', 'positivo', dia(18)], [lucero, dia(-50), 'inseminacion_artificial', 'pendiente', dia(233)],
    ]);
    await crear('porcicola_camadas', {
      cerda_id: cerda, numero_camada: 1, fecha_servicio: dia(-230), fecha_probable_parto: dia(-116), fecha_parto_real: dia(-115),
      lechones_nacidos_vivos: 9, lechones_nacidos_muertos: 1,
    });
    await varios('cultivo_eventos', ['cultivo_id', 'tipo', 'titulo', 'descripcion', 'fecha'], [
      [maiz, 'fertilizacion', 'Aplicación de urea', '50 kg por hectárea', dia(-9)],
      [maiz, 'plaga', 'Gusano cogollero', 'Pocas plantas en el lado norte', dia(-14)],
      [yuca, 'fumigacion', 'Control de hormiga', null, dia(-30)],
    ]);
    await varios('animal_eventos', ['animal_id', 'tipo', 'titulo', 'descripcion', 'fecha', 'proxima_dosis'], [
      [mariposa, 'vacunacion', 'Vacuna contra fiebre aftosa', null, dia(-16), dia(164)],
      [mariposa, 'desparasitacion', 'Desparasitación interna', null, dia(-40), dia(50)],
      [ponedoras, 'tratamiento', 'Vitaminas en el agua', 'Tres días seguidos', dia(-16), dia(14)],
    ]);

    const compania = await crear('companias', { nombre: 'Novillos de El Totumo', ubicacion: 'Vereda El Totumo', socio: 'Ramiro', rol: 'capital', socio_pct: 50 });
    await varios('compania_movimientos', ['compania_id', 'tipo', 'fecha', 'animales', 'kilos', 'precio_kilo', 'valor', 'detalle'], [
      [compania, 'compra', dia(-310), 12, 2160, 7500, 16200000, 'Subasta'],
      [compania, 'costo', dia(-310), null, null, null, 380000, 'Flete'],
      [compania, 'costo', dia(-190), null, null, null, 420000, 'Sal y melaza'],
      [compania, 'muerte', dia(-150), 1, null, null, null, 'Mordedura de culebra'],
      [compania, 'conteo', dia(-60), 11, null, null, null, null],
      [compania, 'venta', dia(-25), 5, 1650, 8400, 13860000, 'Frigorífico'],
    ]);
  });
  return uid;
};
