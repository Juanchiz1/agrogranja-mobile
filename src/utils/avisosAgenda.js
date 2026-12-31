// src/utils/avisosAgenda.js
// Qué recordar y cuándo, según la agenda de la finca. No depende del teléfono: solo arma la lista.
import { dbQuery } from '../database/db';
import { formatCurrency, sumarDias } from './helpers';

const DIAS = 14;
const MAXIMO = 40; // Android limita cuántas alarmas puede tener una app
const aFecha = (dia, hora) => { const [a, m, d] = dia.split('-').map(Number); const [h, min] = hora.split(':').map(Number); return new Date(a, m - 1, d, h, min); };

// [{ fecha: Date, titulo, cuerpo }], del más cercano al más lejano
export const armarAvisos = async (uid, hoy, ahora, horaResumen) => {
  const hasta = sumarDias(hoy, DIAS);
  const rango = [uid, hoy, hasta];
  const [tareas, dosis, partos, deudas] = await Promise.all([
    dbQuery('SELECT titulo, fecha, hora FROM tareas WHERE usuario_id=? AND completada=0 AND fecha BETWEEN ? AND ? ORDER BY fecha, hora', rango),
    dbQuery(`SELECT e.titulo, e.proxima_dosis AS fecha, COALESCE(a.nombre_lote, a.especie) AS n FROM animal_eventos e JOIN animales a ON a.id=e.animal_id AND a.estado='activo'
      WHERE e.usuario_id=? AND e.proxima_dosis BETWEEN ? AND ?`, rango),
    dbQuery(`SELECT COALESCE(a.nombre_lote, a.especie) AS n, p.f AS fecha FROM (
        SELECT animal_id, fecha_probable_parto AS f, usuario_id FROM animal_reproduccion WHERE fecha_parto_real IS NULL AND COALESCE(resultado_diagnostico,'')<>'negativo'
        UNION ALL SELECT cerda_id, fecha_probable_parto, usuario_id FROM porcicola_camadas WHERE fecha_parto_real IS NULL) p
      JOIN animales a ON a.id=p.animal_id AND a.estado='activo' WHERE p.usuario_id=? AND p.f BETWEEN ? AND ?`, rango),
    dbQuery(`SELECT * FROM (SELECT persona, tipo, fecha_limite AS fecha, valor - COALESCE((SELECT SUM(valor) FROM deuda_abonos WHERE deuda_id=d.id),0) AS saldo
      FROM deudas d WHERE usuario_id=? AND fecha_limite BETWEEN ? AND ?) WHERE saldo>0`, rango),
  ]);

  const conHora = tareas.filter(t => /^\d{1,2}:\d{2}/.test(t.hora || ''));
  const porDia = {};
  const sumar = (dia, texto) => { (porDia[dia] ||= []).push(texto); };
  tareas.filter(t => !conHora.includes(t)).forEach(t => sumar(t.fecha, t.titulo));
  dosis.forEach(d => sumar(d.fecha, `${d.titulo}, ${d.n}`));
  partos.forEach(p => sumar(p.fecha, `Posible parto de ${p.n}`));
  deudas.forEach(d => sumar(d.fecha, d.tipo === 'me_deben' ? `${d.persona} te paga ${formatCurrency(d.saldo)}` : `Pagarle ${formatCurrency(d.saldo)} a ${d.persona}`));

  return [
    ...conHora.map(t => ({ fecha: aFecha(t.fecha, t.hora), titulo: t.titulo, cuerpo: 'Flor te lo recuerda. Márcala como hecha cuando termines.' })),
    ...Object.entries(porDia).map(([dia, cosas]) => ({
      fecha: aFecha(dia, horaResumen), titulo: cosas.length === 1 ? 'Hoy en la finca' : `Hoy hay ${cosas.length} cosas en la finca`,
      cuerpo: cosas.length > 4 ? `${cosas.slice(0, 4).join(' · ')} y ${cosas.length - 4} más` : cosas.join(' · '),
    })),
  ].filter(a => a.fecha > ahora).sort((a, b) => a.fecha - b.fecha).slice(0, MAXIMO);
};
