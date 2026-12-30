const PERFIL_KEY = 'hp15_session_perfil';
const EVENTO_ID_KEY = 'hp15_session_evento_id';
const SESION_KEY = 'hp15_session';
const EVENTO_EXTRAS_PREFIX = 'hp15_evento_extras_';

export const generateLocalId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export const getPerfil = () => {
  try {
    const raw = localStorage.getItem(PERFIL_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const savePerfil = ({ nombre, rol = 'Organizador' }) => {
  const actual = getPerfil();
  const perfil = {
    id: actual?.id || generateLocalId(),
    nombre: (nombre || '').trim(),
    rol: rol || 'Organizador',
  };
  try {
    localStorage.setItem(PERFIL_KEY, JSON.stringify(perfil));
  } catch (error) {
    console.error('Error guardando perfil local:', error);
  }
  return perfil;
};

export const getUsuarioActualLabel = () => {
  const perfil = getPerfil();
  if (!perfil?.nombre) return 'Organizador';
  return `${perfil.nombre} (${perfil.rol || 'Organizador'})`;
};

export const getActiveEventoId = () => {
  try {
    const sesion = getSesionEvento();
    return sesion?.evento_id || localStorage.getItem(EVENTO_ID_KEY) || null;
  } catch {
    return null;
  }
};

export const getSesionEvento = () => {
  try {
    const raw = localStorage.getItem(SESION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const saveSesionEvento = ({ evento_id, codigo = '', usuario = '' }) => {
  try {
    const sesion = {
      evento_id: evento_id || null,
      codigo: (codigo || '').trim().toUpperCase(),
      usuario: (usuario || getUsuarioActualLabel()).trim(),
    };
    localStorage.setItem(SESION_KEY, JSON.stringify(sesion));
    if (evento_id) {
      localStorage.setItem(EVENTO_ID_KEY, evento_id);
    } else {
      localStorage.removeItem(EVENTO_ID_KEY);
    }
    return sesion;
  } catch (error) {
    console.error('Error guardando sesión del evento:', error);
    return null;
  }
};

export const setActiveEventoId = (eventoId, codigo = '') => {
  saveSesionEvento({
    evento_id: eventoId,
    codigo,
    usuario: getUsuarioActualLabel(),
  });
};

export const getEventoExtras = (eventoId) => {
  if (!eventoId) return {};
  try {
    const raw = localStorage.getItem(`${EVENTO_EXTRAS_PREFIX}${eventoId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const saveEventoExtras = (eventoId, extras) => {
  if (!eventoId) return;
  try {
    const actual = getEventoExtras(eventoId);
    localStorage.setItem(
      `${EVENTO_EXTRAS_PREFIX}${eventoId}`,
      JSON.stringify({ ...actual, ...extras })
    );
  } catch (error) {
    console.error('Error guardando extras del evento:', error);
  }
};

export const clearSessionLocal = () => {
  try {
    localStorage.removeItem(PERFIL_KEY);
    localStorage.removeItem(EVENTO_ID_KEY);
    localStorage.removeItem(SESION_KEY);
  } catch (error) {
    console.error('Error limpiando sesión local:', error);
  }
};
