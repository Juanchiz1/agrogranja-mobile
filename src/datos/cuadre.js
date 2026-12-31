// src/datos/cuadre.js
// Cuentas del ganado en compañía. No toca la base de datos: recibe los movimientos y devuelve el estado.
//
// Cómo se cuadra:
// - Todo lo que se paga (animales, fletes, 4 por mil, sal) se suma al costo del lote.
// - Costo por animal = costo acumulado / animales vivos. Si uno se muere, su costo lo cargan los demás.
// - Plante de una venta = costo por animal x animales vendidos. Es la plata que se recupera.
//   Si se vende un grupo que costó distinto, el plante se puede fijar a mano.
// - Utilidad = venta - plante, y se reparte entre el socio y quien puso el capital.
import { diasEntre } from '../utils/fechas';

const DIAS_MES = 365 / 12;
export const CUATRO_POR_MIL = 0.004;
const redondear = (n) => Math.round(n);

export const ordenar = (movimientos) => [...movimientos].sort((a, b) => (a.fecha === b.fecha ? a.id - b.id : a.fecha < b.fecha ? -1 : 1));

// Reparte una venta según el estado del lote en ese momento
export const repartir = (estado, { animales, valor, kilos, fecha, plante: fijado }, socioPct) => {
  const plante = fijado ?? (estado.animales > 0 ? (estado.costo / estado.animales) * animales : 0);
  const utilidad = valor - plante;
  // Si hay pérdida la asume el capital: el socio puso trabajo, no plata
  const socio = utilidad > 0 ? utilidad * (socioPct / 100) : 0;
  const capital = utilidad - socio;
  const dias = estado.entrada ? Math.max(1, diasEntre(estado.entrada, fecha) - Math.round(estado.diasMedios)) : null;
  const rentabilidad = plante > 0 ? capital / plante : null;
  const pesoCompra = estado.animalesPesados > 0 ? estado.kilos / estado.animalesPesados : null;
  const pesoVenta = kilos > 0 ? kilos / animales : null;
  return {
    animales, valor: redondear(valor), plante: redondear(plante), utilidad: redondear(utilidad), socio: redondear(socio), capital: redondear(capital),
    rentabilidad, dias, meses: dias ? dias / DIAS_MES : null, rentabilidadMes: rentabilidad !== null && dias ? rentabilidad / Math.max(1, dias / DIAS_MES) : null,
    pesoCompra, pesoVenta, ganancia: pesoCompra && pesoVenta ? pesoVenta - pesoCompra : null,
  };
};

// entrada: primera compra. diasMedios: cuánto después de esa fecha entró, en promedio, el ganado que queda
const VACIO = { animales: 0, costo: 0, kilos: 0, animalesPesados: 0, entrada: null, diasMedios: 0 };

const sacar = (e, n, costo) => {
  const quedan = Math.max(0, e.animales - n);
  if (!quedan) return { ...VACIO };
  const parte = quedan / e.animales;
  return { ...e, animales: quedan, costo: Math.max(0, e.costo - costo), kilos: e.kilos * parte, animalesPesados: e.animalesPesados * parte };
};

// Recorre los movimientos en orden y devuelve cómo está el lote y cada venta cuadrada
export const cuadrar = (movimientos, socioPct) => {
  let e = { ...VACIO };
  const filas = [];
  const total = { comprados: 0, vendidos: 0, muertos: 0, invertido: 0, ventas: 0, utilidad: 0, socio: 0, capital: 0 };

  for (const m of ordenar(movimientos)) {
    const n = m.animales || 0;
    const valor = m.valor || 0;
    let cuadre = null;
    if (m.tipo === 'compra' || m.tipo === 'traslado_entra') {
      const entrada = e.entrada || m.fecha;
      e = {
        animales: e.animales + n, costo: e.costo + valor, entrada,
        kilos: e.kilos + (m.kilos || 0), animalesPesados: e.animalesPesados + (m.kilos > 0 ? n : 0),
        diasMedios: (e.diasMedios * e.animales + diasEntre(entrada, m.fecha) * n) / (e.animales + n || 1),
      };
      total.comprados += n; total.invertido += valor;
    } else if (m.tipo === 'costo') { e = { ...e, costo: e.costo + valor }; total.invertido += valor; }
    else if (m.tipo === 'muerte') {
      total.muertos += n;
      const quedan = e.animales - n;
      // El costo se queda en el lote: lo cargan los que siguen vivos
      e = quedan > 0 ? { ...sacar(e, n, 0), costo: e.costo } : { ...VACIO, costo: e.costo };
    } else if (m.tipo === 'venta') {
      cuadre = repartir(e, { animales: n, valor, kilos: m.kilos, fecha: m.fecha, plante: m.plante }, socioPct);
      e = sacar(e, n, cuadre.plante);
      total.vendidos += n; total.ventas += valor; total.utilidad += cuadre.utilidad; total.socio += cuadre.socio; total.capital += cuadre.capital;
    } else if (m.tipo === 'traslado_sale') { e = sacar(e, n, valor); total.invertido -= valor; }
    filas.push({ ...m, cuadre, quedan: e.animales, diferencia: m.tipo === 'conteo' ? n - e.animales : null });
  }

  // Lo más reciente primero, como se muestra
  filas.reverse();
  return {
    ...e, costo: redondear(e.costo), costoPorAnimal: e.animales > 0 ? redondear(e.costo / e.animales) : null,
    pesoPromedio: e.animalesPesados > 0 ? e.kilos / e.animalesPesados : null, total, movimientos: filas, cuadres: filas.filter(f => f.cuadre),
  };
};

// Cuántos animales había en una fecha, para no vender ni descontar más de los que quedan
export const animalesEn = (movimientos, fecha) => cuadrar(movimientos.filter(m => m.fecha <= fecha), 0).animales;
