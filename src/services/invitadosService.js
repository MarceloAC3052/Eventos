import { supabase } from '../lib/supabase';
import { generateLocalId, getActiveEventoId } from './session';
import { registrarActividad } from './actividadService';
import { normalizarMesa } from './mesasService';
import { normalizarFechaISO } from './eventoService';

const parseNotasFamilia = (row) => {
  const fallbackConfirmado = Boolean(row.confirmado);
  const fallbackEstado = fallbackConfirmado ? 'confirmado' : 'pendiente';
  const cantidadBase = Math.max(1, Number(row.cantidad || 1));

  if (row.notas) {
    try {
      const parsed = JSON.parse(row.notas);
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.integrantes)) {
        return {
          texto: parsed.texto || '',
          telefono_whatsapp: parsed.telefono_whatsapp || '',
          estado: parsed.estado || fallbackEstado,
          integrantes: parsed.integrantes.map((inv) => ({
            id: inv.id || generateLocalId(),
            familia_id: row.id,
            nombre: inv.nombre || 'Invitado',
            tipo_menu: inv.tipo_menu || 'normal',
            confirmado: Boolean(inv.confirmado),
          })),
        };
      }
    } catch {
      // notas en texto plano (creado manualmente en Supabase Studio)
    }
  }

  const integrantesFallback = Array.from({ length: cantidadBase }, (_, idx) => ({
    id: `${row.id}-${idx + 1}`,
    familia_id: row.id,
    nombre: cantidadBase === 1 ? row.nombre : `${row.nombre} #${idx + 1}`,
    tipo_menu: 'normal',
    confirmado: fallbackConfirmado,
  }));

  return {
    texto: typeof row.notas === 'string' ? row.notas : '',
    telefono_whatsapp: '',
    estado: fallbackEstado,
    integrantes: integrantesFallback,
  };
};

const normalizarFamiliaRow = (row) => {
  const meta = parseNotasFamilia(row);
  return {
    id: row.id,
    evento_id: row.evento_id,
    mesa_id: row.mesa_id || null,
    nombre: row.nombre,
    cantidad: meta.integrantes.length || Number(row.cantidad || 1),
    confirmado: Boolean(row.confirmado),
    estado: meta.estado,
    telefono_whatsapp: meta.telefono_whatsapp,
    notas: meta.texto,
    invitados: meta.integrantes,
    created_at: row.created_at,
  };
};

const serializarNotasFamilia = ({ texto = '', telefono_whatsapp = '', estado = 'pendiente', integrantes = [] }) =>
  JSON.stringify({
    texto: texto.trim(),
    telefono_whatsapp: telefono_whatsapp.trim(),
    estado,
    integrantes: integrantes.map((inv) => ({
      id: inv.id || generateLocalId(),
      nombre: inv.nombre.trim(),
      tipo_menu: inv.tipo_menu || 'normal',
      confirmado: Boolean(inv.confirmado),
    })),
  });

export const getFamiliasConInvitados = async (eventoId = getActiveEventoId()) => {
  if (!eventoId) return [];

  const { data, error } = await supabase
    .from('invitados')
    .select('*')
    .eq('evento_id', eventoId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error leyendo invitados:', error.message);
    return [];
  }

  return (data || []).map(normalizarFamiliaRow);
};

export const getFamilias = async (eventoId = getActiveEventoId()) => {
  return getFamiliasConInvitados(eventoId);
};

export const getInvitados = async (eventoId = getActiveEventoId()) => {
  const familias = await getFamiliasConInvitados(eventoId);
  return familias.flatMap((f) => f.invitados);
};

export const crearFamilia = async ({
  nombre,
  telefono_whatsapp = '',
  mesa_id = null,
  notas = '',
  integrantes = [],
  estado = 'pendiente',
  evento_id = getActiveEventoId(),
}) => {
  if (!evento_id) throw new Error('No hay un evento activo.');

  const integrantesLimpios = integrantes
    .filter((i) => i.nombre && i.nombre.trim())
    .map((i) => ({
      id: i.id || generateLocalId(),
      nombre: i.nombre.trim(),
      tipo_menu: i.tipo_menu || 'normal',
      confirmado: estado === 'confirmado' ? true : Boolean(i.confirmado),
    }));

  // Si no cargó nombres individuales, creamos 1 integrante con el nombre del grupo
  const listaFinal =
    integrantesLimpios.length > 0
      ? integrantesLimpios
      : [
          {
            id: generateLocalId(),
            nombre: nombre.trim(),
            tipo_menu: 'normal',
            confirmado: estado === 'confirmado',
          },
        ];

  const confirmadoGeneral =
    estado === 'confirmado' || (listaFinal.length > 0 && listaFinal.every((i) => i.confirmado));

  const { data, error } = await supabase
    .from('invitados')
    .insert({
      evento_id,
      mesa_id: mesa_id || null,
      nombre: nombre.trim(),
      cantidad: listaFinal.length,
      confirmado: confirmadoGeneral,
      notas: serializarNotasFamilia({
        texto: notas,
        telefono_whatsapp,
        estado: confirmadoGeneral ? 'confirmado' : estado,
        integrantes: listaFinal,
      }),
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo agregar la familia.');
  }

  await registrarActividad({
    evento_id,
    accion: 'agregó invitados',
    detalle: `${nombre.trim()} (${listaFinal.length} pers.)`,
  });

  return normalizarFamiliaRow(data);
};

export const actualizarFamilia = async (
  familiaId,
  { nombre, telefono_whatsapp = '', mesa_id = null, estado = 'pendiente', notas = '', integrantes = [] }
) => {
  const integrantesLimpios = integrantes
    .filter((i) => i.nombre && i.nombre.trim())
    .map((i) => ({
      id: i.id || generateLocalId(),
      nombre: i.nombre.trim(),
      tipo_menu: i.tipo_menu || 'normal',
      confirmado:
        estado === 'confirmado'
          ? true
          : estado === 'no_asiste'
            ? false
            : Boolean(i.confirmado),
    }));

  const listaFinal =
    integrantesLimpios.length > 0
      ? integrantesLimpios
      : [
          {
            id: generateLocalId(),
            nombre: nombre.trim(),
            tipo_menu: 'normal',
            confirmado: estado === 'confirmado',
          },
        ];

  const estadoFinal =
    estado === 'no_asiste'
      ? 'no_asiste'
      : estado === 'confirmado' || listaFinal.every((i) => i.confirmado)
        ? 'confirmado'
        : 'pendiente';

  const { data, error } = await supabase
    .from('invitados')
    .update({
      nombre: nombre.trim(),
      mesa_id: mesa_id || null,
      cantidad: listaFinal.length,
      confirmado: estadoFinal === 'confirmado',
      notas: serializarNotasFamilia({
        texto: notas,
        telefono_whatsapp,
        estado: estadoFinal,
        integrantes: listaFinal,
      }),
    })
    .eq('id', familiaId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar la familia.');
  }

  await registrarActividad({
    evento_id: data.evento_id,
    accion: 'editó invitados',
    detalle: `${nombre.trim()} (${listaFinal.length} pers.)`,
  });

  return normalizarFamiliaRow(data);
};

export const actualizarEstadoFamilia = async (familiaId, nuevoEstado) => {
  const { data: row, error: fetchError } = await supabase
    .from('invitados')
    .select('*')
    .eq('id', familiaId)
    .single();

  if (fetchError || !row) return null;

  const actual = normalizarFamiliaRow(row);
  let integrantesActualizados = actual.invitados;

  if (nuevoEstado === 'confirmado' || nuevoEstado === 'no_asiste' || nuevoEstado === 'pendiente') {
    const val = nuevoEstado === 'confirmado';
    integrantesActualizados = actual.invitados.map((inv) => ({ ...inv, confirmado: val }));
  }

  const { data, error } = await supabase
    .from('invitados')
    .update({
      confirmado: nuevoEstado === 'confirmado',
      notas: serializarNotasFamilia({
        texto: actual.notas,
        telefono_whatsapp: actual.telefono_whatsapp,
        estado: nuevoEstado,
        integrantes: integrantesActualizados,
      }),
    })
    .eq('id', familiaId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar el estado de la familia.');
  }

  await registrarActividad({
    evento_id: row.evento_id,
    accion: 'cambió asistencia',
    detalle: `${actual.nombre} → ${nuevoEstado.replace('_', ' ')}`,
  });

  return normalizarFamiliaRow(data);
};

export const toggleConfirmadoInvitado = async (familiaId, invitadoId) => {
  const { data: row, error: fetchError } = await supabase
    .from('invitados')
    .select('*')
    .eq('id', familiaId)
    .single();

  if (fetchError || !row) return null;

  const actual = normalizarFamiliaRow(row);
  let invitadoNombre = '';
  let nuevoValor = false;

  const integrantesActualizados = actual.invitados.map((inv) => {
    if (inv.id !== invitadoId) return inv;
    invitadoNombre = inv.nombre;
    nuevoValor = !inv.confirmado;
    return { ...inv, confirmado: nuevoValor };
  });

  const todosConfirmados =
    integrantesActualizados.length > 0 && integrantesActualizados.every((i) => i.confirmado);
  const nuevoEstadoFamilia = todosConfirmados ? 'confirmado' : 'pendiente';

  const { data, error } = await supabase
    .from('invitados')
    .update({
      confirmado: todosConfirmados,
      notas: serializarNotasFamilia({
        texto: actual.notas,
        telefono_whatsapp: actual.telefono_whatsapp,
        estado: nuevoEstadoFamilia,
        integrantes: integrantesActualizados,
      }),
    })
    .eq('id', familiaId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar la confirmación.');
  }

  await registrarActividad({
    evento_id: row.evento_id,
    accion: nuevoValor ? 'confirmó invitado' : 'marcó pendiente',
    detalle: `${invitadoNombre || actual.nombre} (${actual.nombre})`,
  });

  return normalizarFamiliaRow(data);
};

export const eliminarFamilia = async (familiaId, nombreFamilia = '') => {
  const { data: row } = await supabase
    .from('invitados')
    .select('evento_id, nombre')
    .eq('id', familiaId)
    .maybeSingle();

  const { error } = await supabase.from('invitados').delete().eq('id', familiaId);

  if (error) {
    throw new Error(error.message || 'No se pudo eliminar la familia.');
  }

  await registrarActividad({
    evento_id: row?.evento_id || getActiveEventoId(),
    accion: 'eliminó invitados',
    detalle: nombreFamilia || row?.nombre || 'Grupo eliminado',
  });
};

export const getInvitacionPublicaPorId = async (familiaId) => {
  if (!familiaId) return null;

  const { data: invRow, error: invError } = await supabase
    .from('invitados')
    .select('*')
    .eq('id', familiaId)
    .maybeSingle();

  if (invError || !invRow) {
    return null;
  }

  const familia = normalizarFamiliaRow(invRow);

  const [eventoRes, mesaRes] = await Promise.all([
    supabase.from('eventos').select('*').eq('id', invRow.evento_id).maybeSingle(),
    invRow.mesa_id
      ? supabase.from('mesas').select('*').eq('id', invRow.mesa_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  const eventoRow = eventoRes.data;
  const mesaRow = mesaRes.data;

  return {
    familia,
    evento: eventoRow
      ? {
          ...eventoRow,
          fecha: normalizarFechaISO(eventoRow.fecha) || null,
          presupuesto: Number(eventoRow.presupuesto || 0),
          presupuesto_total: Number(eventoRow.presupuesto || 0),
        }
      : null,
    mesa: mesaRow ? normalizarMesa(mesaRow) : null,
  };
};

export const confirmarAsistenciaPublica = async (
  familiaId,
  { integrantes = [], estado = 'confirmado' }
) => {
  const { data: row, error: fetchError } = await supabase
    .from('invitados')
    .select('*')
    .eq('id', familiaId)
    .single();

  if (fetchError || !row) {
    throw new Error('No se encontró la invitación para confirmar.');
  }

  const actual = normalizarFamiliaRow(row);
  const listaBase = integrantes.length > 0 ? integrantes : actual.invitados;

  const listaActualizada = listaBase.map((inv) => ({
    id: inv.id || generateLocalId(),
    nombre: inv.nombre.trim(),
    tipo_menu: inv.tipo_menu || 'normal',
    confirmado:
      estado === 'no_asiste'
        ? false
        : estado === 'confirmado' && integrantes.length === 0
          ? true
          : Boolean(inv.confirmado),
  }));

  const algunoConfirmado = listaActualizada.some((i) => i.confirmado);
  const todosConfirmados =
    listaActualizada.length > 0 && listaActualizada.every((i) => i.confirmado);

  const estadoFinal =
    estado === 'no_asiste' || !algunoConfirmado
      ? 'no_asiste'
      : todosConfirmados
        ? 'confirmado'
        : 'confirmado';

  const cantConfirmados = listaActualizada.filter((i) => i.confirmado).length;

  const { data, error } = await supabase
    .from('invitados')
    .update({
      confirmado: estadoFinal === 'confirmado',
      notas: serializarNotasFamilia({
        texto: actual.notas,
        telefono_whatsapp: actual.telefono_whatsapp,
        estado: estadoFinal,
        integrantes: listaActualizada,
      }),
    })
    .eq('id', familiaId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo guardar la confirmación.');
  }

  // Registrar actividad pública con el nombre de la familia
  try {
    await supabase.from('actividad').insert({
      evento_id: row.evento_id,
      usuario: `${actual.nombre} (Invitado)`,
      accion: estadoFinal === 'confirmado' ? 'confirmó asistencia' : 'indicó que no asiste',
      detalle:
        estadoFinal === 'confirmado'
          ? `${cantConfirmados} de ${listaActualizada.length} lugar(es) confirmado(s)`
          : 'No podrá asistir',
    });
  } catch {
    // No bloquear la confirmación del invitado si falla el log de actividad
  }

  return normalizarFamiliaRow(data);
};

export const getFamiliasPublicasParaRsvp = async () => {
  // 1. Buscar el evento principal (priorizando el activo en sesión o Fiorella, sino el más reciente)
  let eventoId = getActiveEventoId();

  if (!eventoId) {
    const { data: evFiorella } = await supabase
      .from('eventos')
      .select('id')
      .ilike('nombre_quinceanera', '%fiorella%')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (evFiorella?.id) {
      eventoId = evFiorella.id;
    } else {
      const { data: evUltimo } = await supabase
        .from('eventos')
        .select('id')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      eventoId = evUltimo?.id || null;
    }
  }

  if (!eventoId) return [];

  // 2. Traer solo los campos necesarios para RSVP (sin exponer mesa ni casa)
  const { data, error } = await supabase
    .from('invitados')
    .select('id, evento_id, nombre, cantidad, confirmado, notas, created_at')
    .eq('evento_id', eventoId);

  if (error) {
    throw new Error(error.message || 'No se pudo cargar el listado de familias.');
  }

  return (data || [])
    .map(normalizarFamiliaRow)
    .map((fam) => ({
      id: fam.id,
      nombre: fam.nombre,
      cantidad: fam.invitados.length || fam.cantidad || 1,
      estado: fam.estado,
      confirmado: fam.confirmado,
      integrantesNombres: fam.invitados.map((i) => i.nombre).filter(Boolean),
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
};

export const confirmarAsistenciaGrupoPublico = async (
  familiaId,
  { asiste = true, aclaracion = '' }
) => {
  if (!familiaId) {
    throw new Error('Seleccioná tu familia antes de confirmar.');
  }

  const { data: row, error: fetchError } = await supabase
    .from('invitados')
    .select('*')
    .eq('id', familiaId)
    .single();

  if (fetchError || !row) {
    throw new Error('No encontramos a la familia seleccionada.');
  }

  const actual = normalizarFamiliaRow(row);

  if (actual.estado === 'confirmado' || actual.confirmado || actual.estado === 'no_asiste') {
    throw new Error('Esta familia ya registró su respuesta anteriormente.');
  }

  const estadoFinal = asiste ? 'confirmado' : 'no_asiste';
  const integrantesActualizados = actual.invitados.map((inv) => ({
    ...inv,
    confirmado: Boolean(asiste),
  }));

  const notaInvitado = String(aclaracion || '').trim();
  const notasCombinadas = notaInvitado
    ? actual.notas
      ? `${actual.notas} | RSVP: ${notaInvitado}`
      : notaInvitado
    : actual.notas;

  // Actualización estricta por UPDATE sobre la fila existente (sin INSERT)
  const { data, error } = await supabase
    .from('invitados')
    .update({
      confirmado: Boolean(asiste),
      notas: serializarNotasFamilia({
        texto: notasCombinadas,
        telefono_whatsapp: actual.telefono_whatsapp,
        estado: estadoFinal,
        integrantes: integrantesActualizados,
      }),
    })
    .eq('id', familiaId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo guardar la confirmación.');
  }

  const actualizada = normalizarFamiliaRow(data);
  return {
    id: actualizada.id,
    nombre: actualizada.nombre,
    cantidad: actualizada.invitados.length || actualizada.cantidad || 1,
    estado: actualizada.estado,
    confirmado: actualizada.confirmado,
  };
};
