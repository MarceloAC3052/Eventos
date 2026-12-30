import { supabase } from '../lib/supabase';
import { getActiveEventoId, getUsuarioActualLabel } from './session';
import { registrarActividad } from './actividadService';

const parseResponsable = (raw) => {
  if (!raw) return { responsable: '', fecha_limite: '' };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        responsable: parsed.responsable || '',
        fecha_limite: parsed.fecha_limite || '',
      };
    }
  } catch {
    // Texto plano en columna responsable
  }
  return { responsable: String(raw), fecha_limite: '' };
};

const codificarResponsable = ({ responsable = '', fecha_limite = '' }) => {
  if (!fecha_limite) return responsable.trim() || null;
  return JSON.stringify({
    responsable: responsable.trim(),
    fecha_limite: fecha_limite.trim(),
  });
};

const normalizarTarea = (row) => {
  const meta = parseResponsable(row.responsable);
  return {
    id: row.id,
    evento_id: row.evento_id,
    titulo: row.titulo,
    responsable: meta.responsable,
    fecha_limite: meta.fecha_limite,
    completada: Boolean(row.completada),
    created_at: row.created_at,
  };
};

export const getTareas = async (eventoId = getActiveEventoId()) => {
  if (!eventoId) return [];

  const { data, error } = await supabase
    .from('tareas')
    .select('*')
    .eq('evento_id', eventoId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error leyendo tareas:', error.message);
    return [];
  }

  return (data || [])
    .map(normalizarTarea)
    .sort((a, b) => {
      if (a.completada !== b.completada) return a.completada ? 1 : -1;
      const fechaA = a.fecha_limite || '9999-12-31';
      const fechaB = b.fecha_limite || '9999-12-31';
      return fechaA.localeCompare(fechaB);
    });
};

export const crearTarea = async ({
  titulo,
  fecha_limite = '',
  responsable = '',
  evento_id = getActiveEventoId(),
}) => {
  if (!evento_id) throw new Error('No hay un evento activo.');

  const respFinal = responsable.trim() || getUsuarioActualLabel();

  const { data, error } = await supabase
    .from('tareas')
    .insert({
      evento_id,
      titulo: titulo.trim(),
      responsable: codificarResponsable({ responsable: respFinal, fecha_limite }),
      completada: false,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo crear la tarea.');
  }

  await registrarActividad({
    evento_id,
    accion: 'creó tarea',
    detalle: titulo.trim(),
  });

  return normalizarTarea(data);
};

export const toggleTarea = async (tareaId, completadaActual = false, tituloTarea = '') => {
  const nuevoValor = !completadaActual;

  const { data, error } = await supabase
    .from('tareas')
    .update({ completada: nuevoValor })
    .eq('id', tareaId)
    .select('evento_id, titulo')
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar la tarea.');
  }

  await registrarActividad({
    evento_id: data.evento_id,
    accion: nuevoValor ? 'completó tarea' : 'reabrió tarea',
    detalle: tituloTarea || data.titulo,
  });
};

export const eliminarTarea = async (tareaId, tituloTarea = '') => {
  const { data: row } = await supabase
    .from('tareas')
    .select('evento_id, titulo')
    .eq('id', tareaId)
    .maybeSingle();

  const { error } = await supabase.from('tareas').delete().eq('id', tareaId);
  if (error) {
    throw new Error(error.message || 'No se pudo eliminar la tarea.');
  }

  await registrarActividad({
    evento_id: row?.evento_id || getActiveEventoId(),
    accion: 'eliminó tarea',
    detalle: tituloTarea || row?.titulo || 'Tarea eliminada',
  });
};
