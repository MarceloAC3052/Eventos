import { supabase } from '../lib/supabase';
import { getActiveEventoId } from './session';
import { registrarActividad } from './actividadService';

const ORDEN_ESTADOS = ['pendiente', 'comprado', 'confirmado'];
const SEP = ' | ';

const codificarNombre = (nombre, nombreTematico = '') => {
  const real = (nombre || '').trim();
  const tematico = (nombreTematico || '').trim();
  return tematico ? `${real}${SEP}${tematico}` : real;
};

const normalizarInsumo = (row) => {
  const rawNombre = row.nombre || '';
  const idx = rawNombre.indexOf(SEP);
  const nombre = idx >= 0 ? rawNombre.slice(0, idx).trim() : rawNombre.trim();
  const nombre_tematico = idx >= 0 ? rawNombre.slice(idx + SEP.length).trim() : '';

  return {
    id: row.id,
    evento_id: row.evento_id,
    categoria: row.categoria || 'comida',
    nombre,
    nombre_tematico,
    cantidad: Number(row.cantidad || 0),
    unidad: row.unidad || 'unidades',
    costo_estimado: Number(row.costo_estimado || 0),
    estado: ORDEN_ESTADOS.includes(row.estado) ? row.estado : 'pendiente',
    created_at: row.created_at,
  };
};

export const getInsumos = async (eventoId = getActiveEventoId()) => {
  if (!eventoId) return [];

  const { data, error } = await supabase
    .from('menu_items')
    .select('*')
    .eq('evento_id', eventoId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error leyendo menu_items:', error.message);
    return [];
  }

  return (data || []).map(normalizarInsumo);
};

export const crearInsumo = async ({
  categoria = 'comida',
  nombre,
  nombre_tematico = '',
  cantidad = 1,
  unidad = 'unidades',
  costo_estimado = 0,
  estado = 'pendiente',
  evento_id = getActiveEventoId(),
}) => {
  if (!evento_id) throw new Error('No hay un evento activo.');

  const { data, error } = await supabase
    .from('menu_items')
    .insert({
      evento_id,
      categoria,
      nombre: codificarNombre(nombre, nombre_tematico),
      cantidad: Math.max(0, Number(cantidad) || 0),
      unidad: unidad.trim() || 'unidades',
      costo_estimado: Math.max(0, Number(costo_estimado) || 0),
      estado: ORDEN_ESTADOS.includes(estado) ? estado : 'pendiente',
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo agregar el ítem del menú.');
  }

  await registrarActividad({
    evento_id,
    accion: 'agregó ítem al menú',
    detalle: `${nombre.trim()} (${cantidad} ${unidad})`,
  });

  return normalizarInsumo(data);
};

export const actualizarInsumo = async (insumoId, cambios) => {
  const { data: row, error: fetchError } = await supabase
    .from('menu_items')
    .select('*')
    .eq('id', insumoId)
    .single();

  if (fetchError || !row) return null;
  const actual = normalizarInsumo(row);

  const nombreFinal = cambios.nombre !== undefined ? cambios.nombre : actual.nombre;
  const tematicoFinal =
    cambios.nombre_tematico !== undefined ? cambios.nombre_tematico : actual.nombre_tematico;

  const { data, error } = await supabase
    .from('menu_items')
    .update({
      categoria: cambios.categoria !== undefined ? cambios.categoria : actual.categoria,
      nombre: codificarNombre(nombreFinal, tematicoFinal),
      cantidad:
        cambios.cantidad !== undefined ? Math.max(0, Number(cambios.cantidad) || 0) : actual.cantidad,
      unidad: cambios.unidad !== undefined ? cambios.unidad.trim() : actual.unidad,
      costo_estimado:
        cambios.costo_estimado !== undefined
          ? Math.max(0, Number(cambios.costo_estimado) || 0)
          : actual.costo_estimado,
      estado: cambios.estado !== undefined ? cambios.estado : actual.estado,
    })
    .eq('id', insumoId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar el ítem.');
  }

  await registrarActividad({
    evento_id: row.evento_id,
    accion: 'editó ítem del menú',
    detalle: nombreFinal.trim(),
  });

  return normalizarInsumo(data);
};

export const rotarEstadoInsumo = async (insumoId, estadoActual = 'pendiente', nombreItem = '') => {
  const idx = ORDEN_ESTADOS.indexOf(estadoActual);
  const siguiente = ORDEN_ESTADOS[(idx + 1) % ORDEN_ESTADOS.length];

  const { data, error } = await supabase
    .from('menu_items')
    .update({ estado: siguiente })
    .eq('id', insumoId)
    .select('evento_id, nombre')
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo cambiar el estado del ítem.');
  }

  await registrarActividad({
    evento_id: data.evento_id,
    accion: 'cambió estado de menú',
    detalle: `${nombreItem || data.nombre.split(SEP)[0]} → ${siguiente}`,
  });
};

export const eliminarInsumo = async (insumoId, nombreItem = '') => {
  const { data: row } = await supabase
    .from('menu_items')
    .select('evento_id, nombre')
    .eq('id', insumoId)
    .maybeSingle();

  const { error } = await supabase.from('menu_items').delete().eq('id', insumoId);
  if (error) {
    throw new Error(error.message || 'No se pudo eliminar el ítem.');
  }

  await registrarActividad({
    evento_id: row?.evento_id || getActiveEventoId(),
    accion: 'eliminó ítem del menú',
    detalle: nombreItem || row?.nombre?.split(SEP)[0] || 'Ítem eliminado',
  });
};
