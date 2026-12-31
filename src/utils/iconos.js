// src/utils/iconos.js
// Qué dibujo corresponde a cada línea, categoría, evento, especie o cultivo.
export const ICONO_LINEA = {
  cultivos: 'planta', bovino: 'vaca', porcino: 'cerdo', avicola: 'gallina', piscicola: 'pez',
  caprino_ovino: 'cabra', apicola: 'abeja', equino: 'caballo', cunicola: 'conejo',
};

export const ICONO_CATEGORIA = {
  Semillas: 'planta', Fertilizantes: 'abono', Plaguicidas: 'plaguicida', 'Mano de obra': 'trabajador',
  Veterinario: 'veterinario', 'Alimento animal': 'maiz', 'Medicamentos animales': 'medicina',
  'Medicamentos veterinarios': 'medicina', Herramientas: 'herramienta', Transporte: 'transporte',
  Combustible: 'combustible', Servicios: 'servicios', Arriendo: 'arriendo', Impuestos: 'impuestos', Equipos: 'tractor', Otro: 'caja',
};

export const ICONO_INGRESO = {
  cosecha_propia: 'canasto', produccion_animal: 'leche', animal: 'vaca', venta: 'bolsa', otro: 'caja',
};

export const ICONO_PERSONA = {
  trabajador: 'trabajador', proveedor: 'tienda', comprador: 'trato', vecino: 'vecino',
  familiar: 'personas', contacto: 'contacto', otro: 'agricultor',
};

export const ICONO_EVENTO = {
  aplicacion: 'abono', riego: 'agua', fertilizacion: 'abono', fumigacion: 'plaguicida', poda: 'tijeras', siembra: 'planta',
  plaga: 'plaga', cambio_estado: 'cambio', cosecha_parcial: 'canasto', cosecha: 'canasto',
  vacunacion: 'vacuna', traslado: 'transporte', tratamiento: 'medicina', monta: 'vaca', parto: 'parto',
  desparasitacion: 'medicina', peso: 'peso', produccion: 'leche', visita_veterinario: 'veterinario',
  enfermedad: 'enfermo', nota: 'nota', otro: 'lista',
};

const buscar = (texto, reglas, defecto) => {
  const t = (texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return reglas.find(([palabras]) => palabras.some(p => t.includes(p)))?.[1] || defecto;
};

export const iconoEspecie = (especie) => buscar(especie, [
  [['bovino', 'vaca', 'toro', 'ternero', 'res'], 'vaca'], [['cerd', 'porcin'], 'cerdo'], [['gallina', 'pollo', 'aviar'], 'gallina'],
  [['oveja', 'ovino'], 'oveja'], [['cabra', 'caprin'], 'cabra'], [['conejo'], 'conejo'], [['pato', 'ganso'], 'pato'], [['pavo'], 'pavo'],
  [['pez', 'peces', 'tilapia', 'trucha', 'cachama', 'bocachico'], 'pez'], [['abeja'], 'abeja'], [['caballo', 'yegua', 'equino', 'mula', 'burro'], 'caballo'],
], 'huella');

export const iconoCultivo = (tipo) => buscar(tipo, [
  [['maiz'], 'maiz'], [['platano', 'banano', 'guineo'], 'platano'], [['yuca', 'name', 'batata'], 'yuca'], [['papa'], 'papa'],
  [['tomate'], 'tomate'], [['cebolla', 'ajo'], 'cebolla'], [['arroz', 'trigo', 'cana'], 'arroz'], [['frijol', 'arveja'], 'frijol'],
  [['cafe', 'cacao'], 'cafe'], [['aguacate'], 'aguacate'], [['mango'], 'mango'], [['pina'], 'pina'], [['patilla', 'sandia', 'melon'], 'patilla'],
  [['zanahoria'], 'zanahoria'], [['limon'], 'limon'], [['naranja', 'mandarina'], 'naranja'], [['coco'], 'coco'],
  [['lechuga', 'hortaliza', 'repollo', 'cilantro', 'espinaca'], 'hortaliza'],
], 'planta');
