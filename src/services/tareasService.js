import { generateId, getCollection, saveCollection } from './storage';

const TAREAS_KEY = 'tareas';

export const getTareas = () => {
  const tareas = getCollection(TAREAS_KEY, []);
  return [...tareas].sort((a, b) => {
    if (Boolean(a.completada) !== Boolean(b.completada)) {
      return a.completada ? 1 : -1;
    }
    const fechaA = a.fecha_limite || '9999-12-31';
    const fechaB = b.fecha_limite || '9999-12-31';
    return fechaA.localeCompare(fechaB);
  });
};

export const crearTarea = ({ titulo, fecha_limite }) => {
  const tareas = getCollection(TAREAS_KEY, []);
  const nueva = {
    id: generateId(),
    titulo: titulo.trim(),
    fecha_limite: fecha_limite || '',
    completada: false,
  };
  saveCollection(TAREAS_KEY, [...tareas, nueva]);
  return nueva;
};

export const toggleTarea = (tareaId) => {
  const tareas = getCollection(TAREAS_KEY, []);
  const actualizadas = tareas.map((t) =>
    t.id === tareaId ? { ...t, completada: !t.completada } : t
  );
  saveCollection(TAREAS_KEY, actualizadas);
};

export const eliminarTarea = (tareaId) => {
  const tareas = getCollection(TAREAS_KEY, []).filter((t) => t.id !== tareaId);
  saveCollection(TAREAS_KEY, tareas);
};
