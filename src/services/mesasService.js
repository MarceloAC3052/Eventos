import { supabase } from '../lib/supabase';
import { getActiveEventoId } from './session';
import { registrarActividad } from './actividadService';

export const CASAS_ORDEN = ['gryffindor', 'slytherin', 'ravenclaw', 'hufflepuff', 'gold'];

export const CASAS_META = {
  gryffindor: { key: 'gryffindor', label: 'Gryffindor', orden: 0 },
  slytherin: { key: 'slytherin', label: 'Slytherin', orden: 1 },
  ravenclaw: { key: 'ravenclaw', label: 'Ravenclaw', orden: 2 },
  hufflepuff: { key: 'hufflepuff', label: 'Hufflepuff', orden: 3 },
  gold: { key: 'gold', label: 'Gran Comedor', orden: 4 },
};

export const detectarCasaKeyMesa = (row) => {
  const colorRaw = (row?.color || '').toLowerCase().trim();
  if (CASAS_META[colorRaw]) return colorRaw;

  const nombre = (row?.nombre || '').toLowerCase();
  if (nombre.includes('gryffindor')) return 'gryffindor';
  if (nombre.includes('slytherin')) return 'slytherin';
  if (nombre.includes('ravenclaw')) return 'ravenclaw';
  if (nombre.includes('hufflepuff')) return 'hufflepuff';
  return 'gold';
};

export const extraerNumeroMesa = (nombre = '') => {
  const matchMesa = String(nombre).match(/mesa\s*#?\s*(\d+)/i);
  if (matchMesa) return Number(matchMesa[1]);
  const matchNum = String(nombre).match(/(\d+)\s*$/);
  if (matchNum) return Number(matchNum[1]);
  return 1;
};

export const construirNombreMesa = (casaKey, numero = 1, etiquetaCustom = '') => {
  const casaLabel = CASAS_META[casaKey]?.label || 'Gran Comedor';
  const sufijo = (etiquetaCustom || '').trim() || `Mesa ${Math.max(1, Number(numero) || 1)}`;
  // Si el usuario escribió ya el nombre de la casa adelante, evitar duplicarlo
  if (sufijo.toLowerCase().startsWith(casaLabel.toLowerCase())) {
    return sufijo;
  }
  return `${casaLabel} · ${sufijo}`;
};

export const normalizarMesa = (row) => {
  const casaKey = detectarCasaKeyMesa(row);
  const casaLabel = CASAS_META[casaKey]?.label || 'Gran Comedor';
  const rawNombre = (row?.nombre || '').trim();
  const numero = extraerNumeroMesa(rawNombre);

  // Determinar etiqueta limpia de la mesa (ej. "Mesa 1", "Mesa 2", o nombre custom como "Familia")
  let etiquetaMesa = `Mesa ${numero}`;
  if (rawNombre.includes('·')) {
    const parte = rawNombre.split('·').slice(1).join('·').trim();
    if (parte) etiquetaMesa = parte;
  } else if (rawNombre.includes('-')) {
    const parte = rawNombre.split('-').slice(1).join('-').trim();
    if (parte) etiquetaMesa = parte;
  } else if (
    rawNombre &&
    rawNombre.toLowerCase() !== casaLabel.toLowerCase() &&
    !rawNombre.toLowerCase().startsWith(`${casaLabel.toLowerCase()} (`)
  ) {
    // Si tiene algo extra como "Gryffindor 2" -> "Mesa 2"
    const sinCasa = rawNombre.replace(new RegExp(`^${casaLabel}\\s*`, 'i'), '').trim();
    if (/^\d+$/.test(sinCasa)) {
      etiquetaMesa = `Mesa ${sinCasa}`;
    } else if (sinCasa) {
      etiquetaMesa = sinCasa;
    }
  }

  const nombreCompleto = `${casaLabel} · ${etiquetaMesa}`;

  return {
    id: row.id,
    evento_id: row.evento_id,
    nombre: nombreCompleto,
    nombre_raw: rawNombre,
    casa: casaKey,
    casaLabel,
    numero,
    etiquetaMesa,
    nombreCompleto,
    capacidad: Number(row.capacidad || 10),
    capacidad_max: Number(row.capacidad || 10),
    color: casaKey,
    created_at: row.created_at,
  };
};

export const ordenarMesas = (mesas = []) => {
  return [...mesas].sort((a, b) => {
    const ordA = CASAS_META[a.casa]?.orden ?? 99;
    const ordB = CASAS_META[b.casa]?.orden ?? 99;
    if (ordA !== ordB) return ordA - ordB;
    if ((a.numero || 0) !== (b.numero || 0)) return (a.numero || 0) - (b.numero || 0);
    return (a.etiquetaMesa || '').localeCompare(b.etiquetaMesa || '', 'es');
  });
};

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

  return ordenarMesas((data || []).map(normalizarMesa));
};

export const calcularMesasConOcupacion = (mesas, familias) => {
  return ordenarMesas(mesas).map((mesa) => {
    const familiasAsignadas = familias
      .filter((f) => f.mesa_id === mesa.id)
      .map((f) => ({
        ...f,
        cantidad_personas: f.invitados?.length || Number(f.cantidad || 0),
      }));

    const ocupados = familiasAsignadas.reduce((acc, f) => acc + f.cantidad_personas, 0);
    const capacidad = Number(mesa.capacidad_max ?? mesa.capacidad ?? 0);
    const disponibles = capacidad - ocupados;

    return {
      ...mesa,
      familias: familiasAsignadas,
      ocupados,
      disponibles,
      completa: disponibles === 0 && capacidad > 0,
      excedida: disponibles < 0,
    };
  });
};

export const formatOpcionMesaSelect = (mesa) => {
  const nombre = mesa.nombreCompleto || mesa.nombre;
  const capacidad = Number(mesa.capacidad_max ?? mesa.capacidad ?? 0);
  const ocupados = Number(mesa.ocupados ?? 0);
  const disponibles = mesa.disponibles !== undefined ? mesa.disponibles : capacidad - ocupados;

  if (disponibles > 0) {
    return `${nombre} (quedan ${disponibles})`;
  }
  if (disponibles === 0) {
    return `${nombre} (completa)`;
  }
  return `${nombre} (excede ${Math.abs(disponibles)})`;
};

export const getEstadoDisponibilidadMesa = (mesa) => {
  const capacidad = Number(mesa.capacidad_max ?? mesa.capacidad ?? 0);
  const ocupados = Number(mesa.ocupados ?? 0);
  const disponibles = mesa.disponibles !== undefined ? mesa.disponibles : capacidad - ocupados;

  if (disponibles > 0) {
    return {
      tipo: 'libre',
      disponibles,
      texto: `Quedan ${disponibles} ${disponibles === 1 ? 'libre' : 'libres'}`,
    };
  }
  if (disponibles === 0) {
    return {
      tipo: 'completa',
      disponibles: 0,
      texto: 'Mesa completa',
    };
  }
  const exceso = Math.abs(disponibles);
  return {
    tipo: 'excedida',
    disponibles,
    texto: `Excede por ${exceso} ${exceso === 1 ? 'lugar' : 'lugares'}`,
  };
};

export const siguienteNumeroParaCasa = (mesas = [], casaKey = 'gryffindor') => {
  const deCasa = mesas.filter((m) => (m.casa || m.color) === casaKey);
  if (deCasa.length === 0) return 1;
  const maxNum = deCasa.reduce((max, m) => Math.max(max, Number(m.numero || 1)), 0);
  return maxNum + 1;
};

export const crearMesa = async ({
  nombre,
  etiquetaMesa = '',
  numero = null,
  capacidad_max = 10,
  color = 'gryffindor',
  evento_id = getActiveEventoId(),
}) => {
  if (!evento_id) throw new Error('No hay un evento activo.');

  const casaKey = CASAS_META[color] ? color : 'gryffindor';
  let nombreFinal = (nombre || '').trim();

  if (!nombreFinal) {
    const numFinal = numero || siguienteNumeroParaCasa(await getMesas(evento_id), casaKey);
    nombreFinal = construirNombreMesa(casaKey, numFinal, etiquetaMesa);
  } else {
    // Asegurar formato consistente "Casa · Mesa X" si solo escribió "Mesa 2"
    const casaLabel = CASAS_META[casaKey].label;
    if (!nombreFinal.toLowerCase().includes(casaLabel.toLowerCase())) {
      nombreFinal = `${casaLabel} · ${nombreFinal}`;
    }
  }

  const capacidadNum = Math.max(1, Number(capacidad_max) || 10);
  const { data, error } = await supabase
    .from('mesas')
    .insert({
      evento_id,
      nombre: nombreFinal,
      capacidad: capacidadNum,
      color: casaKey,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo crear la mesa.');
  }

  const mesaNormalizada = normalizarMesa(data);

  await registrarActividad({
    evento_id,
    accion: 'creó mesa',
    detalle: `${mesaNormalizada.nombreCompleto} (${capacidadNum} lugares)`,
  });

  return mesaNormalizada;
};

export const actualizarMesa = async (mesaId, { nombre, etiquetaMesa, capacidad_max, color }) => {
  const payload = {};
  const casaKey = color && CASAS_META[color] ? color : null;

  if (casaKey) {
    payload.color = casaKey;
  }

  if (etiquetaMesa !== undefined && casaKey) {
    payload.nombre = construirNombreMesa(casaKey, 1, etiquetaMesa);
  } else if (nombre !== undefined) {
    let nombreLimpio = nombre.trim();
    if (casaKey) {
      const casaLabel = CASAS_META[casaKey].label;
      if (!nombreLimpio.toLowerCase().includes(casaLabel.toLowerCase())) {
        nombreLimpio = `${casaLabel} · ${nombreLimpio}`;
      }
    }
    payload.nombre = nombreLimpio;
  }

  if (capacidad_max !== undefined) {
    payload.capacidad = Math.max(1, Number(capacidad_max) || 1);
  }

  const { data, error } = await supabase
    .from('mesas')
    .update(payload)
    .eq('id', mesaId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar la mesa.');
  }

  const mesaNormalizada = normalizarMesa(data);

  await registrarActividad({
    evento_id: data.evento_id,
    accion: 'editó mesa',
    detalle: `${mesaNormalizada.nombreCompleto} (${mesaNormalizada.capacidad} lugares)`,
  });

  return mesaNormalizada;
};

export const eliminarMesa = async (mesaId, nombreMesa = '') => {
  const { data: row } = await supabase
    .from('mesas')
    .select('evento_id, nombre, color')
    .eq('id', mesaId)
    .maybeSingle();

  // Desasignar familias que estaban en esta mesa
  await supabase.from('invitados').update({ mesa_id: null }).eq('mesa_id', mesaId);

  const { error } = await supabase.from('mesas').delete().eq('id', mesaId);
  if (error) {
    throw new Error(error.message || 'No se pudo eliminar la mesa.');
  }

  const nombreLog = nombreMesa || (row ? normalizarMesa(row).nombreCompleto : 'Mesa eliminada');

  await registrarActividad({
    evento_id: row?.evento_id || getActiveEventoId(),
    accion: 'eliminó mesa',
    detalle: nombreLog,
  });
};

export const asignarFamiliaAMesa = async (
  familiaId,
  mesaId,
  nombreFamilia = '',
  nombreMesa = ''
) => {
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
    { evento_id: eventoId, nombre: 'Gryffindor · Mesa 1', capacidad: 10, color: 'gryffindor' },
    { evento_id: eventoId, nombre: 'Slytherin · Mesa 1', capacidad: 10, color: 'slytherin' },
    { evento_id: eventoId, nombre: 'Ravenclaw · Mesa 1', capacidad: 10, color: 'ravenclaw' },
    { evento_id: eventoId, nombre: 'Hufflepuff · Mesa 1', capacidad: 10, color: 'hufflepuff' },
    { evento_id: eventoId, nombre: 'Gran Comedor · Mesa 1', capacidad: 12, color: 'gold' },
  ];

  const { data, error } = await supabase.from('mesas').insert(mesasBase).select();

  if (error) {
    console.error('Error creando mesas base:', error.message);
    return [];
  }

  return ordenarMesas((data || []).map(normalizarMesa));
};
