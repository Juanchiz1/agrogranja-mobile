// src/utils/luna.js
// Fases de la luna calculadas en el celular (Meeus, Astronomical Algorithms, cap. 49, términos principales).
const RAD = Math.PI / 180;
const sen = (g) => Math.sin(g * RAD);

export const FASES = ['Luna nueva', 'Cuarto creciente', 'Luna llena', 'Cuarto menguante'];

// Momento de la fase. k entero: luna nueva; .25, .5 y .75: las siguientes
const momento = (k) => {
  const T = k / 1236.85;
  const E = 1 - 0.002516 * T;
  const M = 2.5534 + 29.1053567 * k;
  const L = 201.5643 + 385.81693528 * k;
  const F = 160.7108 + 390.67050284 * k;
  const fase = ((Math.round(k * 4) % 4) + 4) % 4;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T;
  if (fase === 0 || fase === 2) {
    const nueva = fase === 0;
    jde += (nueva ? -0.4072 : -0.40614) * sen(L) + (nueva ? 0.17241 : 0.17302) * E * sen(M) + 0.0161 * sen(2 * L) + 0.0104 * sen(2 * F)
      + 0.0074 * E * sen(L - M) - 0.0051 * E * sen(L + M) + 0.0021 * E * E * sen(2 * M);
  } else {
    const w = 0.00306 - 0.00038 * E * Math.cos(M * RAD) + 0.00026 * Math.cos(L * RAD);
    jde += -0.62801 * sen(L) + 0.17172 * E * sen(M) - 0.01183 * E * sen(L + M) + 0.00862 * sen(2 * L) + 0.00804 * sen(2 * F)
      + 0.00454 * E * sen(L - M) + 0.00204 * E * E * sen(2 * M) + (fase === 1 ? w : -w);
  }
  return new Date((jde - 2440587.5) * 86400000 - 69000); // de tiempo dinámico a UTC
};

const inicioDelDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Próximas fases desde hoy: [{ fase, nombre, fecha }]
export const proximasFases = (desde = new Date(), cuantas = 4) => {
  const hoy = inicioDelDia(desde);
  let k = Math.floor((hoy.getFullYear() + hoy.getMonth() / 12 - 2000) * 12.3685) - 1;
  const lista = [];
  while (lista.length < cuantas) {
    const fecha = momento(k);
    if (fecha >= hoy) lista.push({ fase: ((Math.round(k * 4) % 4) + 4) % 4, nombre: FASES[((Math.round(k * 4) % 4) + 4) % 4], fecha });
    k += 0.25;
  }
  return lista;
};

// Cómo está la luna en un día: nombre, si crece o mengua y qué parte se ve iluminada
export const lunaDe = (dia = new Date()) => {
  const hoy = inicioDelDia(dia);
  const [siguiente] = proximasFases(hoy, 1);
  const esHoy = inicioDelDia(siguiente.fecha).getTime() === hoy.getTime();
  const anterior = (siguiente.fase + 3) % 4;
  const creciente = esHoy ? siguiente.fase === 0 || siguiente.fase === 1 : anterior < 2;
  const nuevas = proximasFases(hoy, 5).find(f => f.fase === 0).fecha;
  const edad = 1 - Math.min(1, (nuevas - (hoy.getTime() + 43200000)) / (29.530588 * 86400000));
  return {
    nombre: esHoy ? siguiente.nombre : creciente ? 'Luna creciente' : 'Luna menguante',
    creciente, esHoy, fase: esHoy ? siguiente.fase : null,
    iluminada: (1 - Math.cos(2 * Math.PI * edad)) / 2,
    siguiente,
  };
};

export const costumbreLunar = (creciente) => (creciente
  ? 'En creciente, muchos siembran lo que da fruto arriba: maíz, fríjol, hortalizas.'
  : 'En menguante, muchos siembran lo que crece bajo tierra (yuca, ñame), podan y cortan madera.');
