import { clearAllData, generateId, getCollection, saveCollection } from './storage';

const EVENTO_KEY = 'evento';
const PERFIL_KEY = 'perfil';

export const MENSAJE_BASE_DEFAULT = `✨ ¡Carta de Admisión a los 15 de {quinceanera}! ✨

Querida {familia}:
Tenemos el placer de informarles que han sido invitados a celebrar una noche mágica e inolvidable.

📅 Fecha: {fecha}
🕘 Hora: {hora} hs
🏰 Lugar: {salon}
📍 Dirección: {direccion}
👗 Dress code: {dress_code}

Por favor, confírmennos su asistencia respondiendo este mensaje. ¡Los esperamos con mucha ilusión! 🪄⚡`;

export const getPerfil = () => {
  return getCollection(PERFIL_KEY, null);
};

export const savePerfil = ({ nombre, rol = 'Organizador' }) => {
  const actual = getCollection(PERFIL_KEY, null);
  const perfil = {
    id: actual?.id || generateId(),
    nombre: (nombre || '').trim(),
    rol: rol || 'Organizador',
  };
  saveCollection(PERFIL_KEY, perfil);
  return perfil;
};

export const getEvento = () => {
  return getCollection(EVENTO_KEY, null);
};

export const saveEvento = (cambios) => {
  const actual = getCollection(EVENTO_KEY, null) || {
    id: generateId(),
    nombre_quinceanera: '',
    fecha: '',
    hora: '21:00',
    salon: 'El Gran Comedor',
    direccion: '',
    presupuesto_total: 0,
    dress_code: 'Elegante / Toque Mágico opcional',
    notas: '',
  };

  const actualizado = {
    ...actual,
    ...cambios,
    nombre_quinceanera:
      cambios.nombre_quinceanera !== undefined
        ? cambios.nombre_quinceanera.trim()
        : actual.nombre_quinceanera,
    presupuesto_total:
      cambios.presupuesto_total !== undefined
        ? Math.max(0, Number(cambios.presupuesto_total) || 0)
        : Number(actual.presupuesto_total) || 0,
  };

  saveCollection(EVENTO_KEY, actualizado);
  return actualizado;
};

export const actualizarEvento = (cambios) => {
  return saveEvento(cambios);
};

export const reiniciarConfiguracion = () => {
  clearAllData();
};

export const getMensajeBase = () => {
  const evento = getEvento();
  return evento?.mensaje_invitacion?.trim()
    ? evento.mensaje_invitacion
    : MENSAJE_BASE_DEFAULT;
};

export const guardarMensajeBase = (mensaje) => {
  return saveEvento({ mensaje_invitacion: mensaje });
};

export const formatearFechaLarga = (fechaISO) => {
  if (!fechaISO) return 'A confirmar';
  const partes = fechaISO.split('-');
  if (partes.length !== 3) return fechaISO;
  const fecha = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
  if (Number.isNaN(fecha.getTime())) return fechaISO;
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
      : evento?.mensaje_invitacion?.trim()
        ? evento.mensaje_invitacion
        : MENSAJE_BASE_DEFAULT;

  const nombreFamilia = familia?.nombre || 'Familia / Invitado';
  const fechaFormateada = formatearFechaLarga(evento?.fecha);

  return plantilla
    .replaceAll('{familia}', nombreFamilia)
    .replaceAll('{quinceanera}', evento?.nombre_quinceanera || 'Sofía')
    .replaceAll('{fecha}', fechaFormateada)
    .replaceAll('{hora}', evento?.hora || '21:00')
    .replaceAll('{salon}', evento?.salon || 'El Gran Comedor')
    .replaceAll('{direccion}', evento?.direccion || 'A confirmar')
    .replaceAll('{dress_code}', evento?.dress_code || 'Elegante');
};
