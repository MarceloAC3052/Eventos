import { generateId, getCollection, saveCollection } from './storage';

const MESAS_KEY = 'mesas';
const FAMILIAS_KEY = 'familias';
const INVITADOS_KEY = 'invitados';

export const getMesas = () => {
  return getCollection(MESAS_KEY, []);
};

export const getMesasConOcupacion = () => {
  const mesas = getCollection(MESAS_KEY, []);
  const familias = getCollection(FAMILIAS_KEY, []);
  const invitados = getCollection(INVITADOS_KEY, []);

  return mesas.map((mesa) => {
    const familiasAsignadas = familias
      .filter((f) => f.mesa_id === mesa.id)
      .map((f) => {
        const integrantes = invitados.filter((inv) => inv.familia_id === f.id);
        return {
          ...f,
          invitados: integrantes,
          cantidad_personas: integrantes.length,
        };
      });

    const ocupados = familiasAsignadas.reduce((acc, f) => acc + f.cantidad_personas, 0);

    return {
      ...mesa,
      familias: familiasAsignadas,
      ocupados,
      excedida: ocupados > Number(mesa.capacidad_max || 0),
    };
  });
};

export const crearMesa = ({ nombre, capacidad_max = 10, color = 'gryffindor' }) => {
  const mesas = getCollection(MESAS_KEY, []);
  const nuevaMesa = {
    id: generateId(),
    nombre: nombre.trim(),
    capacidad_max: Math.max(1, Number(capacidad_max) || 10),
    color: color || 'gryffindor',
  };
  saveCollection(MESAS_KEY, [...mesas, nuevaMesa]);
  return nuevaMesa;
};

export const actualizarMesa = (mesaId, { nombre, capacidad_max, color }) => {
  const mesas = getCollection(MESAS_KEY, []);
  const actualizadas = mesas.map((m) =>
    m.id === mesaId
      ? {
          ...m,
          nombre: nombre !== undefined ? nombre.trim() : m.nombre,
          capacidad_max:
            capacidad_max !== undefined ? Math.max(1, Number(capacidad_max) || 1) : m.capacidad_max,
          color: color !== undefined ? color : m.color,
        }
      : m
  );
  saveCollection(MESAS_KEY, actualizadas);
  return actualizadas.find((m) => m.id === mesaId) || null;
};

export const eliminarMesa = (mesaId) => {
  const mesas = getCollection(MESAS_KEY, []).filter((m) => m.id !== mesaId);
  const familias = getCollection(FAMILIAS_KEY, []).map((f) =>
    f.mesa_id === mesaId ? { ...f, mesa_id: null } : f
  );
  saveCollection(MESAS_KEY, mesas);
  saveCollection(FAMILIAS_KEY, familias);
};

export const asignarFamiliaAMesa = (familiaId, mesaId) => {
  const familias = getCollection(FAMILIAS_KEY, []);
  const actualizadas = familias.map((f) =>
    f.id === familiaId ? { ...f, mesa_id: mesaId || null } : f
  );
  saveCollection(FAMILIAS_KEY, actualizadas);
};

export const crearMesasBaseSiVacio = () => {
  const actuales = getCollection(MESAS_KEY, []);
  if (actuales.length > 0) return actuales;

  const mesasBase = [
    { id: generateId(), nombre: 'Gryffindor', capacidad_max: 10, color: 'gryffindor' },
    { id: generateId(), nombre: 'Slytherin', capacidad_max: 10, color: 'slytherin' },
    { id: generateId(), nombre: 'Ravenclaw', capacidad_max: 10, color: 'ravenclaw' },
    { id: generateId(), nombre: 'Hufflepuff', capacidad_max: 10, color: 'hufflepuff' },
    { id: generateId(), nombre: 'Gran Comedor (Familia)', capacidad_max: 12, color: 'gold' },
  ];

  saveCollection(MESAS_KEY, mesasBase);
  return mesasBase;
};
