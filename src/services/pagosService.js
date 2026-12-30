import { generateId, getCollection, saveCollection } from './storage';

const PROVEEDORES_KEY = 'proveedores';
const CUOTAS_KEY = 'cuotas';

export const getProveedores = () => {
  return getCollection(PROVEEDORES_KEY, []);
};

export const getCuotas = () => {
  return getCollection(CUOTAS_KEY, []);
};

export const getProveedoresConCuotas = () => {
  const proveedores = getCollection(PROVEEDORES_KEY, []);
  const cuotas = getCollection(CUOTAS_KEY, []);

  return proveedores.map((prov) => {
    const cuotasProv = cuotas
      .filter((c) => c.proveedor_id === prov.id)
      .sort((a, b) => (a.fecha_vencimiento || '').localeCompare(b.fecha_vencimiento || ''));

    const pagado = cuotasProv
      .filter((c) => c.pagado)
      .reduce((acc, c) => acc + Number(c.monto || 0), 0);
    const total = Number(prov.monto_total || 0);
    const saldo = Math.max(total - pagado, 0);
    const porcentaje = total > 0 ? Math.min(Math.round((pagado / total) * 100), 100) : 0;

    return {
      ...prov,
      contacto_nombre: prov.contacto_nombre || '',
      telefono_whatsapp: prov.telefono_whatsapp || '',
      cuotas: cuotasProv,
      pagado,
      saldo,
      porcentaje,
    };
  });
};

export const crearProveedor = ({
  rubro,
  nombre_proveedor,
  contacto_nombre = '',
  telefono_whatsapp = '',
  monto_total,
  notas = '',
}) => {
  const proveedores = getCollection(PROVEEDORES_KEY, []);
  const nuevo = {
    id: generateId(),
    rubro: rubro || 'salon',
    nombre_proveedor: nombre_proveedor.trim(),
    contacto_nombre: contacto_nombre.trim(),
    telefono_whatsapp: telefono_whatsapp.trim(),
    monto_total: Math.max(0, Number(monto_total) || 0),
    notas: notas.trim(),
  };
  saveCollection(PROVEEDORES_KEY, [...proveedores, nuevo]);
  return nuevo;
};

export const actualizarProveedor = (proveedorId, cambios) => {
  const proveedores = getCollection(PROVEEDORES_KEY, []);
  const actualizados = proveedores.map((p) =>
    p.id === proveedorId
      ? {
          ...p,
          ...cambios,
          nombre_proveedor:
            cambios.nombre_proveedor !== undefined
              ? cambios.nombre_proveedor.trim()
              : p.nombre_proveedor,
          contacto_nombre:
            cambios.contacto_nombre !== undefined
              ? cambios.contacto_nombre.trim()
              : p.contacto_nombre || '',
          telefono_whatsapp:
            cambios.telefono_whatsapp !== undefined
              ? cambios.telefono_whatsapp.trim()
              : p.telefono_whatsapp || '',
          monto_total:
            cambios.monto_total !== undefined
              ? Math.max(0, Number(cambios.monto_total) || 0)
              : p.monto_total,
          notas: cambios.notas !== undefined ? cambios.notas.trim() : p.notas || '',
        }
      : p
  );
  saveCollection(PROVEEDORES_KEY, actualizados);
};

export const eliminarProveedor = (proveedorId) => {
  const proveedores = getCollection(PROVEEDORES_KEY, []).filter((p) => p.id !== proveedorId);
  const cuotas = getCollection(CUOTAS_KEY, []).filter((c) => c.proveedor_id !== proveedorId);
  saveCollection(PROVEEDORES_KEY, proveedores);
  saveCollection(CUOTAS_KEY, cuotas);
};

export const registrarCuota = ({
  proveedor_id,
  monto,
  fecha_vencimiento,
  fecha_pago = null,
  metodo = 'transferencia',
  pagado = false,
}) => {
  const cuotas = getCollection(CUOTAS_KEY, []);
  const hoy = new Date().toISOString().slice(0, 10);

  const nuevaCuota = {
    id: generateId(),
    proveedor_id,
    monto: Math.max(0, Number(monto) || 0),
    fecha_vencimiento: fecha_vencimiento || hoy,
    fecha_pago: pagado ? fecha_pago || hoy : null,
    metodo: metodo || 'transferencia',
    pagado: Boolean(pagado),
  };

  saveCollection(CUOTAS_KEY, [...cuotas, nuevaCuota]);
  return nuevaCuota;
};

export const actualizarCuota = (cuotaId, cambios) => {
  const cuotas = getCollection(CUOTAS_KEY, []);
  const hoy = new Date().toISOString().slice(0, 10);

  const actualizadas = cuotas.map((c) => {
    if (c.id !== cuotaId) return c;
    const pagado = cambios.pagado !== undefined ? Boolean(cambios.pagado) : Boolean(c.pagado);
    const fechaPagoRaw =
      cambios.fecha_pago !== undefined ? cambios.fecha_pago : c.fecha_pago;

    return {
      ...c,
      ...cambios,
      monto: cambios.monto !== undefined ? Math.max(0, Number(cambios.monto) || 0) : c.monto,
      fecha_vencimiento:
        cambios.fecha_vencimiento !== undefined ? cambios.fecha_vencimiento : c.fecha_vencimiento,
      metodo: cambios.metodo !== undefined ? cambios.metodo : c.metodo,
      pagado,
      fecha_pago: pagado ? fechaPagoRaw || hoy : null,
    };
  });

  saveCollection(CUOTAS_KEY, actualizadas);
};

export const toggleEstadoCuota = (cuotaId) => {
  const cuotas = getCollection(CUOTAS_KEY, []);
  const hoy = new Date().toISOString().slice(0, 10);

  const actualizadas = cuotas.map((c) => {
    if (c.id !== cuotaId) return c;
    const nuevoPagado = !c.pagado;
    return {
      ...c,
      pagado: nuevoPagado,
      fecha_pago: nuevoPagado ? hoy : null,
    };
  });

  saveCollection(CUOTAS_KEY, actualizadas);
};

export const eliminarCuota = (cuotaId) => {
  const cuotas = getCollection(CUOTAS_KEY, []).filter((c) => c.id !== cuotaId);
  saveCollection(CUOTAS_KEY, cuotas);
};
