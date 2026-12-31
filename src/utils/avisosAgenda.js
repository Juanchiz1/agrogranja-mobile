// src/utils/avisosAgenda.js
// Qué recordar y cuándo, según la agenda de la finca. No depende del teléfono: solo arma la lista.
import { dosisEntre, nombreAnimal, partosEntre } from '../datos/animales';
import { listarDeudas } from '../datos/deudas';
import { tareasPendientes } from '../datos/tareas';
import { sumarDias } from './fechas';
import { formatCurrency } from './numeros';

const DIAS = 14;
const MAXIMO = 40; // Android limita cuántas alarmas puede tener una app
const aFecha = (dia, hora) => { const [a, m, d] = dia.split('-').map(Number); const [h, min] = hora.split(':').map(Number); return new Date(a, m - 1, d, h, min); };

// [{ fecha: Date, titulo, cuerpo }], del más cercano al más lejano
export const armarAvisos = async (uid, hoy, ahora, horaResumen) => {
  const hasta = sumarDias(hoy, DIAS);
  const [tareas, dosis, partos, deudas] = await Promise.all([
    tareasPendientes(uid, hoy, hasta), dosisEntre(uid, hoy, hasta), partosEntre(uid, hoy, hasta), listarDeudas(uid),
  ]);

  const conHora = tareas.filter(t => /^\d{1,2}:\d{2}/.test(t.hora || ''));
  const porDia = {};
  const sumar = (dia, texto) => { (porDia[dia] ||= []).push(texto); };
  tareas.filter(t => !conHora.includes(t)).forEach(t => sumar(t.fecha, t.titulo));
  dosis.forEach(d => sumar(d.fecha, `${d.titulo}, ${nombreAnimal(d)}`));
  partos.forEach(p => sumar(p.fecha, `Posible parto de ${nombreAnimal(p)}`));
  deudas.filter(d => d.saldo > 0 && d.fecha_limite >= hoy && d.fecha_limite <= hasta).forEach(d => sumar(d.fecha_limite, d.tipo === 'me_deben' ? `${d.persona} te paga ${formatCurrency(d.saldo)}` : `Pagarle ${formatCurrency(d.saldo)} a ${d.persona}`));

  return [
    ...conHora.map(t => ({ fecha: aFecha(t.fecha, t.hora), titulo: t.titulo, cuerpo: 'Flor te lo recuerda. Márcala como hecha cuando termines.' })),
    ...Object.entries(porDia).map(([dia, cosas]) => ({
      fecha: aFecha(dia, horaResumen), titulo: cosas.length === 1 ? 'Hoy en la finca' : `Hoy hay ${cosas.length} cosas en la finca`,
      cuerpo: cosas.length > 4 ? `${cosas.slice(0, 4).join(' · ')} y ${cosas.length - 4} más` : cosas.join(' · '),
    })),
  ].filter(a => a.fecha > ahora).sort((a, b) => a.fecha - b.fecha).slice(0, MAXIMO);
};
