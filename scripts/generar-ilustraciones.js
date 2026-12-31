/* global __dirname */
// Genera src/components/common/ilustraciones.js con los dibujos que usa la app.
// Uso: npm run ilustraciones
// Dibujos: Fluent Emoji de Microsoft, licencia MIT (https://github.com/microsoft/fluentui-emoji)
const fs = require('fs');
const path = require('path');
const { icons } = require('@iconify-json/fluent-emoji-flat/icons.json');

const DIBUJOS = {
  // Líneas y animales
  planta: 'seedling', vaca: 'cow-face', cerdo: 'pig-face', gallina: 'chicken', pez: 'fish', oveja: 'ewe', cabra: 'goat',
  abeja: 'honeybee', caballo: 'horse-face', conejo: 'rabbit-face', pato: 'duck', pavo: 'turkey', huella: 'paw-prints',
  // Cultivos
  maiz: 'ear-of-corn', platano: 'banana', yuca: 'roasted-sweet-potato', papa: 'potato', tomate: 'tomato', cebolla: 'onion',
  arroz: 'sheaf-of-rice', frijol: 'beans', cafe: 'hot-beverage', aguacate: 'avocado', mango: 'mango', pina: 'pineapple',
  patilla: 'watermelon', zanahoria: 'carrot', limon: 'lemon', naranja: 'tangerine', coco: 'coconut', hortaliza: 'leafy-green',
  // Gastos, inventario e ingresos
  bolsa: 'money-bag', gasto: 'money-with-wings', abono: 'test-tube', plaguicida: 'lotion-bottle', trabajador: 'construction-worker',
  veterinario: 'stethoscope', medicina: 'pill', vacuna: 'syringe', herramienta: 'hammer-and-wrench', transporte: 'delivery-truck',
  servicios: 'light-bulb', arriendo: 'house', impuestos: 'page-facing-up', caja: 'package', tractor: 'tractor', combustible: 'fuel-pump',
  canasto: 'basket', leche: 'glass-of-milk', huevo: 'egg', recibo: 'receipt',
  // Eventos y tareas
  agua: 'droplet', tijeras: 'scissors', plaga: 'bug', enfermo: 'face-with-thermometer', parto: 'hatching-chick', peso: 'balance-scale',
  nota: 'memo', cambio: 'counterclockwise-arrows-button', lista: 'clipboard', manana: 'sunrise', tarde: 'sunset',
  // Personas y app
  agricultor: 'farmer', tienda: 'convenience-store', trato: 'handshake', vecino: 'house-with-garden', personas: 'busts-in-silhouette',
  contacto: 'card-index', granero: 'hut', grafica: 'bar-chart', calendario: 'spiral-calendar', copia: 'floppy-disk', escudo: 'shield',
  campana: 'bell', lluvia: 'cloud-with-rain', luna: 'crescent-moon', fiado: 'ledger',
  alerta: 'warning', listo: 'check-mark-button', ajustes: 'gear',
};

const faltan = Object.entries(DIBUJOS).filter(([, origen]) => !icons[origen]);
if (faltan.length) throw new Error(`No existen: ${faltan.map(f => f[1]).join(', ')}`);

// Flor del Campo es un dibujo propio: sus partes están en scripts/flor.svg
const flor = fs.readFileSync(path.join(__dirname, 'flor.svg'), 'utf8');
const parte = (id) => flor.match(new RegExp(`<g id="${id}"[^>]*>([\\s\\S]*?)</g>`))[1].replace(/\n/g, '');
const FLOR = Object.fromEntries(['base', 'normal', 'feliz', 'pensando'].map(id => [id, parte(id)]));

const lineas = Object.entries(DIBUJOS).map(([nombre, origen]) => `  ${nombre}: ${JSON.stringify(icons[origen].body)},`);
fs.writeFileSync(path.join(__dirname, '../src/components/common/ilustraciones.js'), `// Archivo generado por scripts/generar-ilustraciones.js. No editar a mano.
// Fluent Emoji, Copyright (c) Microsoft Corporation, licencia MIT.
/* eslint-disable */
export const ILUSTRACIONES = {
${lineas.join('\n')}
};

// Dibujo propio de la app
export const FLOR = ${JSON.stringify(FLOR, null, 2)};
`);
console.log(`${lineas.length} ilustraciones`);
