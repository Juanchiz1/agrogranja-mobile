// src/datos/catalogos.js
// Todas las listas de opciones de la app. Para agregar una categoría, especie o tipo, se cambia solo aquí.
// Las claves se guardan en la base de datos: no se renombran sin una migración.

// { clave: 'Etiqueta' } -> [{ value, label }], como lo piden SelectField y Chips
export const opciones = (mapa) => Object.entries(mapa).map(([value, label]) => ({ value, label }));
export const opcionesDe = (lista) => lista.map(x => ({ value: x, label: x }));

// ─── Cuentas ──────────────────────────────────────────────
export const CATEGORIAS_GASTO = [
  'Alimento animal', 'Mano de obra', 'Fertilizantes', 'Semillas', 'Plaguicidas', 'Veterinario', 'Medicamentos animales',
  'Transporte', 'Combustible', 'Herramientas', 'Servicios', 'Arriendo', 'Impuestos', 'Otro',
];

export const TIPO_INGRESO = {
  cosecha_propia: 'Cosecha', produccion_animal: 'Leche, huevos, miel', animal: 'Venta de animal', venta: 'Otra venta', otro: 'Otro ingreso',
};

export const METODO_PAGO = { efectivo: 'Efectivo', transferencia: 'Transferencia', otro: 'Otro' };

// ─── Bodega ───────────────────────────────────────────────
export const CATEGORIAS_INVENTARIO = ['Semillas', 'Fertilizantes', 'Plaguicidas', 'Herramientas', 'Medicamentos veterinarios', 'Alimento animal', 'Equipos', 'Otro'];
export const USO_INVENTARIO = { cultivo: 'Cultivo', animal: 'Animal', general: 'General' };

// Gastos que se guardan en bodega y el nombre de su categoría en Inventario
export const GASTO_EN_BODEGA = {
  'Alimento animal': 'Alimento animal', Fertilizantes: 'Fertilizantes', Semillas: 'Semillas', Plaguicidas: 'Plaguicidas',
  Herramientas: 'Herramientas', 'Medicamentos animales': 'Medicamentos veterinarios',
};

// ─── Cultivos ─────────────────────────────────────────────
export const TIPOS_CULTIVO = ['Maíz', 'Yuca', 'Ñame', 'Plátano', 'Arroz', 'Cebolla', 'Tomate', 'Papa', 'Frijol', 'Café', 'Cacao', 'Caña', 'Otro'];
export const ESTADO_CULTIVO = { activo: 'Activo', cosechado: 'Cosechado', vendido: 'Vendido' };
export const UNIDAD_AREA = { hectareas: 'Hectáreas', metros2: 'Metros cuadrados (m²)', fanegadas: 'Fanegadas', lotes: 'Lotes' };
export const UNIDAD_AREA_CORTA = { hectareas: 'ha', metros2: 'm²', fanegadas: 'fan.', lotes: 'lotes' };

export const EVENTO_CULTIVO = {
  aplicacion: 'Aplicación de insumo', riego: 'Riego', fertilizacion: 'Fertilización', fumigacion: 'Fumigación', poda: 'Poda',
  siembra: 'Resiembra o trasplante', plaga: 'Plaga', enfermedad: 'Enfermedad', cambio_estado: 'Cambio de estado',
  cosecha_parcial: 'Cosecha parcial', nota: 'Nota', otro: 'Otro',
};
// Categoría del gasto cuando un evento costó plata
export const GASTO_DE_EVENTO = { fertilizacion: 'Fertilizantes', aplicacion: 'Fertilizantes', fumigacion: 'Plaguicidas', traslado: 'Transporte', siembra: 'Semillas' };

export const CALIDAD_COSECHA = { excelente: 'Excelente', buena: 'Buena', regular: 'Regular', mala: 'Mala' };
export const DESTINO_COSECHA = {
  venta: 'Venta', plaza_mercado: 'Plaza de mercado', autoconsumo: 'Autoconsumo', almacenamiento: 'Almacenamiento', exportacion: 'Exportación', otro: 'Otro',
};

// ─── Animales ─────────────────────────────────────────────
export const ESPECIES = ['Ganado bovino', 'Gallinas', 'Cerdos', 'Cabras', 'Ovejas', 'Conejos', 'Caballos', 'Patos', 'Pavos', 'Peces', 'Abejas', 'Otro'];
export const ESTADO_ANIMAL = { activo: 'Activo', vendido: 'Vendido', muerte: 'Muerto' };
export const ETAPA_ANIMAL = { cria: 'Cría', juvenil: 'Juvenil', adulto: 'Adulto', reproductor: 'Reproductor' };
export const UNIDAD_PESO = { kg: 'Kilos (kg)', lb: 'Libras (lb)' };

export const EVENTO_ANIMAL = {
  vacunacion: 'Vacunación', desparasitacion: 'Desparasitación', tratamiento: 'Tratamiento', enfermedad: 'Enfermedad',
  traslado: 'Traslado', parto: 'Parto', venta: 'Venta', muerte: 'Muerte', nota: 'Nota', otro: 'Otro',
};
// Los demás los crea la app al registrar un parto, una venta o una muerte
export const EVENTOS_ANIMAL_A_MANO = ['vacunacion', 'desparasitacion', 'tratamiento', 'enfermedad', 'traslado', 'nota', 'otro'];
export const EVENTOS_CON_DOSIS = ['vacunacion', 'desparasitacion', 'tratamiento'];

// Qué se le registra a cada especie. dias: gestación promedio
const FAMILIAS = [
  { clave: 'bovino', patron: /bovin|vaca|toro|terner|novill|bufal/i, dias: 283, leche: true, cria: 'ternero' },
  { clave: 'cerdo', patron: /cerd|porcin|marran|puerc|lechon/i, dias: 114, camadas: true, cria: 'lechón' },
  { clave: 'ave', patron: /gallin|pollo|pato|pavo|codorni|\bave/i, huevos: true },
  { clave: 'cabra', patron: /cabr|chiv|caprin|ovej|ovin|carner/i, dias: 150, leche: true, cria: 'cría' },
  { clave: 'caballo', patron: /caball|yegua|equin|mula|burr/i, dias: 340, cria: 'potro' },
  { clave: 'conejo', patron: /conej/i, dias: 31, cria: 'cría' },
];
export const familiaDe = (animal) => {
  const texto = typeof animal === 'string' ? animal : animal?.especie || '';
  return FAMILIAS.find(f => f.patron.test(texto)) || { clave: 'otro' };
};

export const SESION_ORDENO = { am: 'Mañana', pm: 'Tarde', unica: 'Única' };
export const TIPO_SERVICIO = { monta_natural: 'Monta natural', inseminacion_artificial: 'Inseminación' };

// ─── Personas y tareas ────────────────────────────────────
export const TIPO_PERSONA = {
  trabajador: 'Trabajador', proveedor: 'Proveedor', comprador: 'Comprador', vecino: 'Vecino', familiar: 'Familiar', contacto: 'Contacto', otro: 'Otro',
};
export const CONTRATO = [
  { value: null, label: 'Sin contrato' }, { value: 'jornal', label: 'Jornal' }, { value: 'mensual', label: 'Mensual' },
  { value: 'destajo', label: 'Destajo' }, { value: 'temporal', label: 'Temporal' }, { value: 'otro', label: 'Otro' },
];
export const HORAS_JORNAL = 8;

export const TIPO_TAREA = {
  riego: 'Riego', fertilizacion: 'Fertilización', fumigacion: 'Fumigación', cosecha: 'Cosecha', poda: 'Poda',
  vacunacion: 'Vacunación', visita_veterinario: 'Veterinario', siembra: 'Siembra', otro: 'Otro',
};
export const PRIORIDAD = { alta: 'Alta', media: 'Media', baja: 'Baja' };

// ─── Ganado en compañía ───────────────────────────────────
export const ROL_COMPANIA = { capital: 'Pongo la plata', socio: 'Cuido los animales' };
export const MOVIMIENTO_COMPANIA = {
  compra: 'Compra', costo: 'Costo', venta: 'Venta', muerte: 'Muerte o faltante', conteo: 'Conteo',
  traslado_sale: 'Traslado, salen', traslado_entra: 'Traslado, entran',
};
export const COSTOS_COMPANIA = ['Flete', 'Sal y melaza', 'Medicinas', 'Vaquero', 'Pastaje', 'Comisión', 'Otro'];
