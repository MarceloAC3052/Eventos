import { generateId, getCollection, saveCollection } from './storage';

const INSUMOS_KEY = 'insumos';

const ORDEN_ESTADOS = ['pendiente', 'comprado', 'confirmado'];

export const getInsumos = () => {
  return getCollection(INSUMOS_KEY, []);
};

export const crearInsumo = ({
  categoria = 'comida',
  nombre,
  nombre_tematico = '',
  cantidad = 1,
  unidad = 'unidades',
  costo_estimado = 0,
  estado = 'pendiente',
}) => {
  const insumos = getCollection(INSUMOS_KEY, []);
  const nuevo = {
    id: generateId(),
    categoria,
    nombre: nombre.trim(),
    nombre_tematico: nombre_tematico.trim(),
    cantidad: Math.max(0, Number(cantidad) || 0),
    unidad: unidad.trim() || 'unidades',
    costo_estimado: Math.max(0, Number(costo_estimado) || 0),
    estado: ORDEN_ESTADOS.includes(estado) ? estado : 'pendiente',
  };
  saveCollection(INSUMOS_KEY, [...insumos, nuevo]);
  return nuevo;
};

export const actualizarInsumo = (insumoId, cambios) => {
  const insumos = getCollection(INSUMOS_KEY, []);
  const actualizados = insumos.map((item) =>
    item.id === insumoId
      ? {
          ...item,
          ...cambios,
          nombre: cambios.nombre !== undefined ? cambios.nombre.trim() : item.nombre,
          nombre_tematico:
            cambios.nombre_tematico !== undefined
              ? cambios.nombre_tematico.trim()
              : item.nombre_tematico,
          cantidad:
            cambios.cantidad !== undefined ? Math.max(0, Number(cambios.cantidad) || 0) : item.cantidad,
          unidad: cambios.unidad !== undefined ? cambios.unidad.trim() : item.unidad,
          costo_estimado:
            cambios.costo_estimado !== undefined
              ? Math.max(0, Number(cambios.costo_estimado) || 0)
              : item.costo_estimado,
        }
      : item
  );
  saveCollection(INSUMOS_KEY, actualizados);
};

export const rotarEstadoInsumo = (insumoId) => {
  const insumos = getCollection(INSUMOS_KEY, []);
  const actualizados = insumos.map((item) => {
    if (item.id !== insumoId) return item;
    const idx = ORDEN_ESTADOS.indexOf(item.estado);
    const siguiente = ORDEN_ESTADOS[(idx + 1) % ORDEN_ESTADOS.length];
    return { ...item, estado: siguiente };
  });
  saveCollection(INSUMOS_KEY, actualizados);
};

export const eliminarInsumo = (insumoId) => {
  const insumos = getCollection(INSUMOS_KEY, []).filter((i) => i.id !== insumoId);
  saveCollection(INSUMOS_KEY, insumos);
};
