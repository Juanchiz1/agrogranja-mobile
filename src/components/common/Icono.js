// src/components/common/Icono.js
// Dibujos a color para lo que hay en la finca (animales, cultivos, insumos) e íconos
// de línea para las acciones. Se ven igual en todos los celulares.
import React from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../utils/theme';
import { ILUSTRACIONES } from './ilustraciones';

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

export const Icono = ({ name, size = 22, color = Colors.primaryLight, style }) => {
  const dibujo = ILUSTRACIONES[name];
  if (dibujo) return <SvgXml xml={`<svg viewBox="0 0 32 32">${dibujo}</svg>`} width={size} height={size} style={style} />;
  return <MaterialCommunityIcons name={name || 'dots-horizontal'} size={size} color={color} style={style} />;
};

export const IconoCaja = ({ name, color = Colors.primaryLight, size = 44, style }) => {
  const esDibujo = Boolean(ILUSTRACIONES[name]);
  return (
    <View style={[{
      width: size, height: size, borderRadius: size * 0.28, alignItems: 'center', justifyContent: 'center',
      backgroundColor: esDibujo ? Colors.surfaceAlt : `${color}14`,
    }, style]}>
      <Icono name={name} size={size * (esDibujo ? 0.64 : 0.54)} color={color} />
    </View>
  );
};
