import { supabase } from '../lib/supabase';
import { getActiveEventoId, getUsuarioActualLabel } from './session';

export const registrarActividad = async ({ evento_id, accion, detalle = '' }) => {
  const targetEventoId = evento_id || getActiveEventoId();
  if (!targetEventoId) return null;

  const usuario = getUsuarioActualLabel();

  try {
    const { data, error } = await supabase
      .from('actividad')
      .insert({
        evento_id: targetEventoId,
        usuario,
        accion,
        detalle,
      })
      .select()
      .single();

    if (error) {
      console.warn('No se pudo registrar actividad:', error.message);
      return null;
    }
    return data;
  } catch (err) {
    console.warn('Error registrando actividad:', err);
    return null;
  }
};

export const getActividadReciente = async (eventoId = getActiveEventoId(), limite = 12) => {
  if (!eventoId) return [];

  const { data, error } = await supabase
    .from('actividad')
    .select('id, evento_id, usuario, accion, detalle, created_at')
    .eq('evento_id', eventoId)
    .order('created_at', { ascending: false })
    .limit(limite);

  if (error) {
    console.error('Error cargando actividad:', error.message);
    return [];
  }

  return data || [];
};
