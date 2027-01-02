import { supabase } from '../lib/supabase';
import {
  clearSessionLocal,
  getActiveEventoId,
  getEventoExtras,
  getPerfil,
  getSesionEvento,
  saveEventoExtras,
  savePerfil,
  saveSesionEvento,
  setActiveEventoId,
} from './session';
import { registrarActividad } from './actividadService';

export {
  getPerfil,
  savePerfil,
  getActiveEventoId,
  setActiveEventoId,
  getSesionEvento,
  saveSesionEvento,
};

export const MENSAJE_BASE_DEFAULT = `✨ ¡Están invitados a los 15 años de {quinceanera}! ✨

Con gran alegría los invitamos a compartir una noche mágica e inolvidable.

💌 Abrí la invitación y confirmá tu asistencia acá:
{link}`;

const MENSAJES_BASE_ANTERIORES = [
  `✨ ¡Hola {familia}! ✨

Con gran alegría los invitamos a compartir una noche mágica en los 15 años de {quinceanera}.

💌 Abrí tu invitación personalizada y confirmá tu asistencia en este enlace privado:
{link}`,
  `✨ ¡Están invitados a los 15 años de {quinceanera}! ✨

Querida {familia}:
Con gran alegría los invitamos a compartir una noche mágica e inolvidable.

📅 Fecha: {fecha}
🕘 Hora: {hora} hs
🏰 Lugar: {salon}
👗 Dress code: {dress_code}

💌 Abrí tu carta personalizada y confirmá tu asistencia en este enlace privado:
{link}`,
];

const capitalizarNombre = (texto = '') => {
  const limpio = String(texto || '').trim();
  if (!limpio) return 'Fiorella';
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
};

export const normalizarFechaISO = (valor) => {
  if (!valor) return '';
  const str = String(valor).trim();
  const matchISO = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (matchISO) return `${matchISO[1]}-${matchISO[2]}-${matchISO[3]}`;
  const matchLatam = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (matchLatam) {
    return `${matchLatam[3]}-${matchLatam[2].padStart(2, '0')}-${matchLatam[1].padStart(2, '0')}`;
  }
  return str;
};

export const construirLinkInvitacion = () => {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return origin || 'https://eventos-woad-five.vercel.app';
};

export const construirUrlWhatsApp = (telefono = '', mensaje = '') => {
  let numero = String(telefono || '').replace(/\D/g, '');
  if (numero) {
    if (numero.startsWith('0')) numero = numero.slice(1);
    if (!numero.startsWith('54')) {
      numero = `549${numero}`;
    }
  }
  const encoded = encodeURIComponent(mensaje);
  return numero ? `https://wa.me/${numero}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
};

const normalizarEvento = (row) => {
  if (!row) return null;
  const extras = getEventoExtras(row.id);
  const presupuestoNum = Number(row.presupuesto || 0);
  return {
    ...row,
    fecha: normalizarFechaISO(row.fecha) || null,
    presupuesto: presupuestoNum,
    presupuesto_total: presupuestoNum,
    direccion: extras.direccion || '',
    mensaje_invitacion: extras.mensaje_invitacion || '',
  };
};

export const generarCodigoEvento = async (nombreQuinceanera = '') => {
  const base = nombreQuinceanera
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 10);

  const prefijo = base || 'MIS15';
  const candidatoBase = `${prefijo}15`;

  const { data: existe } = await supabase
    .from('eventos')
    .select('id')
    .ilike('codigo', candidatoBase)
    .maybeSingle();

  if (!existe) return candidatoBase;

  const sufijo = Math.floor(10 + Math.random() * 90);
  return `${candidatoBase}${sufijo}`;
};

export const crearEventoEnSupabase = async ({
  nombre_quinceanera,
  fecha,
  hora = '22:00',
  salon = 'Vallejo Eventos',
  presupuesto_total = 0,
  dress_code = 'Elegante / Toque Mágico opcional',
  codigo = '',
}) => {
  const codigoFinal =
    codigo.trim().toUpperCase() || (await generarCodigoEvento(nombre_quinceanera));

  const { data, error } = await supabase
    .from('eventos')
    .insert({
      codigo: codigoFinal,
      nombre_quinceanera: nombre_quinceanera.trim(),
      fecha: normalizarFechaISO(fecha) || null,
      hora: hora || '22:00',
      salon: salon || 'Vallejo Eventos',
      presupuesto: Math.max(0, Number(presupuesto_total) || 0),
      dress_code: dress_code || 'Elegante / Toque Mágico opcional',
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo crear el evento en Supabase.');
  }

  saveSesionEvento({
    evento_id: data.id,
    codigo: data.codigo,
  });

  await registrarActividad({
    evento_id: data.id,
    accion: 'creó evento',
    detalle: `Mis 15 de ${data.nombre_quinceanera} (código ${data.codigo})`,
  });

  return normalizarEvento(data);
};

export const unirseAEventoPorCodigo = async (codigoIngresado) => {
  const codigoLimpio = (codigoIngresado || '').trim().toUpperCase();
  if (!codigoLimpio) {
    throw new Error('Ingresá el código del evento.');
  }

  const { data, error } = await supabase
    .from('eventos')
    .select('*')
    .ilike('codigo', codigoLimpio)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Error consultando el código en Supabase.');
  }

  if (!data) {
    throw new Error(
      `No encontramos ningún evento con el código "${codigoLimpio}". Verificalo con quien creó el evento.`
    );
  }

  saveSesionEvento({
    evento_id: data.id,
    codigo: data.codigo,
  });

  await registrarActividad({
    evento_id: data.id,
    accion: 'se unió al evento',
    detalle: `Ingresó con el código ${data.codigo}`,
  });

  return normalizarEvento(data);
};

export const getEvento = async (eventoId = getActiveEventoId()) => {
  if (!eventoId) return null;

  const { data, error } = await supabase
    .from('eventos')
    .select('*')
    .eq('id', eventoId)
    .maybeSingle();

  if (error) {
    console.error('Error leyendo evento:', error.message);
    return null;
  }

  return normalizarEvento(data);
};

export const saveEvento = async (cambios, eventoId = getActiveEventoId()) => {
  if (!eventoId) return null;

  const payload = {};
  if (cambios.nombre_quinceanera !== undefined) {
    payload.nombre_quinceanera = cambios.nombre_quinceanera.trim();
  }
  if (cambios.fecha !== undefined) {
    payload.fecha = normalizarFechaISO(cambios.fecha) || null;
  }
  if (cambios.hora !== undefined) {
    payload.hora = cambios.hora;
  }
  if (cambios.salon !== undefined) {
    payload.salon = cambios.salon.trim();
  }
  if (cambios.dress_code !== undefined) {
    payload.dress_code = cambios.dress_code.trim();
  }
  if (cambios.presupuesto_total !== undefined || cambios.presupuesto !== undefined) {
    const val = cambios.presupuesto_total ?? cambios.presupuesto;
    payload.presupuesto = Math.max(0, Number(val) || 0);
  }

  // Campos extra (dirección / mensaje base personalizado)
  const extras = {};
  if (cambios.direccion !== undefined) extras.direccion = cambios.direccion.trim();
  if (cambios.mensaje_invitacion !== undefined) {
    extras.mensaje_invitacion = cambios.mensaje_invitacion;
  }
  if (Object.keys(extras).length > 0) {
    saveEventoExtras(eventoId, extras);
  }

  if (Object.keys(payload).length > 0) {
    const { data, error } = await supabase
      .from('eventos')
      .update(payload)
      .eq('id', eventoId)
      .select()
      .single();

    if (error) {
      throw new Error(error.message || 'No se pudo actualizar el evento.');
    }

    await registrarActividad({
      evento_id: eventoId,
      accion: 'editó el evento',
      detalle: `Actualizó datos de Mis 15 de ${data.nombre_quinceanera}`,
    });

    return normalizarEvento(data);
  }

  return getEvento(eventoId);
};

export const actualizarEvento = async (cambios) => {
  return saveEvento(cambios);
};

export const reiniciarConfiguracion = () => {
  // Solo limpia la sesión local del celular, sin borrar el evento compartido en Supabase
  clearSessionLocal();
};

export const getMensajeBase = (evento = null) => {
  const eventoId = evento?.id || getActiveEventoId();
  const extras = getEventoExtras(eventoId);
  const texto = (evento?.mensaje_invitacion || extras.mensaje_invitacion || '').trim();
  if (!texto || MENSAJES_BASE_ANTERIORES.some((prev) => prev.trim() === texto)) {
    return MENSAJE_BASE_DEFAULT;
  }
  return texto;
};

export const guardarMensajeBase = async (mensaje, eventoId = getActiveEventoId()) => {
  saveEventoExtras(eventoId, { mensaje_invitacion: mensaje });
  await registrarActividad({
    evento_id: eventoId,
    accion: 'editó tarjeta',
    detalle: 'Actualizó el mensaje base de invitación',
  });
  return getEvento(eventoId);
};

export const formatearFechaLarga = (fechaISO) => {
  const limpia = normalizarFechaISO(fechaISO);
  if (!limpia) return 'A confirmar';
  const partes = limpia.split('-');
  if (partes.length !== 3) return limpia;
  const fecha = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
  if (Number.isNaN(fecha.getTime())) return limpia;
  return new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(fecha);
};

export const construirMensajeInvitacion = (evento, familia = null, plantillaCustom = null) => {
  const plantilla =
    plantillaCustom !== null && plantillaCustom !== undefined
      ? plantillaCustom
      : getMensajeBase(evento);

  const nombreFamilia = familia?.nombre || 'Familia';
  const nombreQuinceanera = capitalizarNombre(evento?.nombre_quinceanera || 'Fiorella');
  const fechaFormateada = formatearFechaLarga(evento?.fecha || '2027-03-06');
  const linkPublico = construirLinkInvitacion();

  let resultado = plantilla
    .replaceAll('{familia}', nombreFamilia)
    .replaceAll('{quinceanera}', nombreQuinceanera)
    .replaceAll('{fecha}', fechaFormateada)
    .replaceAll('{hora}', evento?.hora && evento.hora !== '21:00' ? evento.hora : '22:00')
    .replaceAll('{salon}', evento?.salon || 'Vallejo Eventos')
    .replaceAll('{direccion}', evento?.direccion || evento?.salon || 'Vallejo Eventos')
    .replaceAll('{dress_code}', evento?.dress_code || 'Elegante · Toque Mágico opcional')
    .replaceAll('{link}', linkPublico);

  if (linkPublico && !plantilla.includes('{link}')) {
    resultado = `${resultado.trim()}\n\n💌 Abrí la invitación aquí:\n${linkPublico}`;
  }

  return resultado;
};
