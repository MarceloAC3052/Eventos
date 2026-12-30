import { generateId, getCollection, saveCollection } from './storage';

const FAMILIAS_KEY = 'familias';
const INVITADOS_KEY = 'invitados';

export const getFamilias = () => getCollection(FAMILIAS_KEY, []);

export const getInvitados = () => getCollection(INVITADOS_KEY, []);

export const getFamiliasConInvitados = () => {
  const familias = getCollection(FAMILIAS_KEY, []);
  const invitados = getCollection(INVITADOS_KEY, []);

  return familias.map((familia) => ({
    ...familia,
    invitados: invitados.filter((inv) => inv.familia_id === familia.id),
  }));
};

export const crearFamilia = ({ nombre, telefono_whatsapp, mesa_id = null, notas = '', integrantes = [] }) => {
  const familias = getCollection(FAMILIAS_KEY, []);
  const invitados = getCollection(INVITADOS_KEY, []);

  const nuevaFamilia = {
    id: generateId(),
    nombre: nombre.trim(),
    telefono_whatsapp: telefono_whatsapp.trim(),
    estado: 'pendiente',
    mesa_id: mesa_id || null,
    notas: notas.trim(),
  };

  const nuevosInvitados = integrantes
    .filter((i) => i.nombre.trim())
    .map((i) => ({
      id: generateId(),
      familia_id: nuevaFamilia.id,
      nombre: i.nombre.trim(),
      tipo_menu: i.tipo_menu || 'normal',
      confirmado: false,
    }));

  saveCollection(FAMILIAS_KEY, [...familias, nuevaFamilia]);
  saveCollection(INVITADOS_KEY, [...invitados, ...nuevosInvitados]);
  return nuevaFamilia;
};

export const actualizarEstadoFamilia = (familiaId, nuevoEstado) => {
  const familias = getCollection(FAMILIAS_KEY, []);
  const invitados = getCollection(INVITADOS_KEY, []);

  const familiasActualizadas = familias.map((f) =>
    f.id === familiaId ? { ...f, estado: nuevoEstado } : f
  );

  // Si marca la familia completa como confirmada o no_asiste, sincronizamos sus integrantes
  let invitadosActualizados = invitados;
  if (nuevoEstado === 'confirmado' || nuevoEstado === 'no_asiste') {
    const confirmedValue = nuevoEstado === 'confirmado';
    invitadosActualizados = invitados.map((inv) =>
      inv.familia_id === familiaId ? { ...inv, confirmado: confirmedValue } : inv
    );
  }

  saveCollection(FAMILIAS_KEY, familiasActualizadas);
  saveCollection(INVITADOS_KEY, invitadosActualizados);
};

export const toggleConfirmadoInvitado = (invitadoId) => {
  const invitados = getCollection(INVITADOS_KEY, []);
  const familias = getCollection(FAMILIAS_KEY, []);

  const objetivo = invitados.find((i) => i.id === invitadoId);
  if (!objetivo) return;

  const invitadosActualizados = invitados.map((i) =>
    i.id === invitadoId ? { ...i, confirmado: !i.confirmado } : i
  );

  // Recalcular estado automático de la familia según sus integrantes
  const delGrupo = invitadosActualizados.filter((i) => i.familia_id === objetivo.familia_id);
  const todosConfirmados = delGrupo.length > 0 && delGrupo.every((i) => i.confirmado);
  const algunoConfirmado = delGrupo.some((i) => i.confirmado);

  const nuevoEstadoFamilia = todosConfirmados
    ? 'confirmado'
    : algunoConfirmado
      ? 'pendiente'
      : 'pendiente';

  const familiasActualizadas = familias.map((f) =>
    f.id === objetivo.familia_id ? { ...f, estado: nuevoEstadoFamilia } : f
  );

  saveCollection(INVITADOS_KEY, invitadosActualizados);
  saveCollection(FAMILIAS_KEY, familiasActualizadas);
};

export const eliminarFamilia = (familiaId) => {
  const familias = getCollection(FAMILIAS_KEY, []).filter((f) => f.id !== familiaId);
  const invitados = getCollection(INVITADOS_KEY, []).filter((i) => i.familia_id !== familiaId);
  saveCollection(FAMILIAS_KEY, familias);
  saveCollection(INVITADOS_KEY, invitados);
};