import { supabase } from '../lib/supabase';
import { getActiveEventoId } from './session';
import { getFamiliasConInvitados } from './invitadosService';
import { registrarActividad } from './actividadService';

const normalizarMesa = (row) => ({
  id: row.id,
  evento_id: row.evento_id,
  nombre: row.nombre,
  capacidad: Number(row.capacidad || 10),
  capacidad_max: Number(row.capacidad || 10),
  color: row.color || 'gryffindor',
  created_at: row.created_at,
});

export const getMesas = async (eventoId = getActiveEventoId()) => {
  if (!eventoId) return [];

  const { data, error } = await supabase
    .from('mesas')
    .select('*')
    .eq('evento_id', eventoId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error leyendo mesas:', error.message);
    return [];
  }

  return (data || []).map(normalizarMesa);
};

export const calcularMesasConOcupacion = (mesas, familias) => {
  return mesas.map((mesa) => {
    const familiasAsignadas = familias
      .filter((f) => f.mesa_id === mesa.id)
      .map((f) => ({
        ...f,
        cantidad_personas: f.invitados?.length || Number(f.cantidad || 0),
      }));

    const ocupados = familiasAsignadas.reduce((acc, f) => acc + f.cantidad_personas, 0);

    return {
      ...mesa,
      familias: familiasAsignadas,
      ocupados,
      excedida: ocupados > Number(mesa.capacidad_max || 0),
    };
  });
};

export const getMesasConOcupacion = async (eventoId = getActiveEventoId()) => {
  if (!eventoId) return [];
  const [mesas, familias] = await Promise.all([
    getMesas(eventoId),
    getFamiliasConInvitados(eventoId),
  ]);
  return calcularMesasConOcupacion(mesas, familias);
};

export const crearMesa = async ({
  nombre,
  capacidad_max = 10,
  color = 'gryffindor',
  evento_id = getActiveEventoId(),
}) => {
  if (!evento_id) throw new Error('No hay un evento activo.');

  const capacidadNum = Math.max(1, Number(capacidad_max) || 10);
  const { data, error } = await supabase
    .from('mesas')
    .insert({
      evento_id,
      nombre: nombre.trim(),
      capacidad: capacidadNum,
      color: color || 'gryffindor',
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo crear la mesa.');
  }

  await registrarActividad({
    evento_id,
    accion: 'creó mesa',
    detalle: `${data.nombre} (${capacidadNum} lugares)`,
  });

  return normalizarMesa(data);
};

export const actualizarMesa = async (mesaId, { nombre, capacidad_max, color }) => {
  const payload = {};
  if (nombre !== undefined) payload.nombre = nombre.trim();
  if (capacidad_max !== undefined) payload.capacidad = Math.max(1, Number(capacidad_max) || 1);
  if (color !== undefined) payload.color = color;

  const { data, error } = await supabase
    .from('mesas')
    .update(payload)
    .eq('id', mesaId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar la mesa.');
  }

  await registrarActividad({
    evento_id: data.evento_id,
    accion: 'editó mesa',
    detalle: `${data.nombre} (${data.capacidad} lugares)`,
  });

  return normalizarMesa(data);
};

export const eliminarMesa = async (mesaId, nombreMesa = '') => {
  const { data: row } = await supabase
    .from('mesas')
    .select('evento_id, nombre')
    .eq('id', mesaId)
    .maybeSingle();

  // Desasignar familias que estaban en esta mesa
  await supabase.from('invitados').update({ mesa_id: null }).eq('mesa_id', mesaId);

  const { error } = await supabase.from('mesas').delete().eq('id', mesaId);
  if (error) {
    throw new Error(error.message || 'No se pudo eliminar la mesa.');
  }

  await registrarActividad({
    evento_id: row?.evento_id || getActiveEventoId(),
    accion: 'eliminó mesa',
    detalle: nombreMesa || row?.nombre || 'Mesa eliminada',
  });
};

export const asignarFamiliaAMesa = async (familiaId, mesaId, nombreFamilia = '', nombreMesa = '') => {
  const { data, error } = await supabase
    .from('invitados')
    .update({ mesa_id: mesaId || null })
    .eq('id', familiaId)
    .select('evento_id, nombre')
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo asignar la mesa.');
  }

  await registrarActividad({
    evento_id: data.evento_id,
    accion: 'asignó mesa',
    detalle: `${nombreFamilia || data.nombre} → ${nombreMesa || (mesaId ? 'Mesa asignada' : 'Sin mesa')}`,
  });
};

export const crearMesasBaseSiVacio = async (eventoId = getActiveEventoId()) => {
  if (!eventoId) return [];

  const actuales = await getMesas(eventoId);
  if (actuales.length > 0) return actuales;

  const mesasBase = [
    { evento_id: eventoId, nombre: 'Gryffindor', capacidad: 10, color: 'gryffindor' },
    { evento_id: eventoId, nombre: 'Slytherin', capacidad: 10, color: 'slytherin' },
    { evento_id: eventoId, nombre: 'Ravenclaw', capacidad: 10, color: 'ravenclaw' },
    { evento_id: eventoId, nombre: 'Hufflepuff', capacidad: 10, color: 'hufflepuff' },
    { evento_id: eventoId, nombre: 'Gran Comedor (Familia)', capacidad: 12, color: 'gold' },
  ];

  const { data, error } = await supabase.from('mesas').insert(mesasBase).select();

  if (error) {
    console.error('Error creando mesas base:', error.message);
    return [];
  }

  return (data || []).map(normalizarMesa);
};
