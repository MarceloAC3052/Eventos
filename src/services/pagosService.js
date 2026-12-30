import { supabase } from '../lib/supabase';
import { generateLocalId, getActiveEventoId } from './session';
import { registrarActividad } from './actividadService';

const parseNotasProveedor = (row) => {
  if (row.notas) {
    try {
      const parsed = JSON.parse(row.notas);
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.cuotas)) {
        return {
          texto: parsed.texto || '',
          contacto_nombre: parsed.contacto_nombre || '',
          telefono_whatsapp: parsed.telefono_whatsapp || '',
          cuotas: parsed.cuotas.map((c) => ({
            id: c.id || generateLocalId(),
            proveedor_id: row.id,
            monto: Number(c.monto || 0),
            fecha_vencimiento: c.fecha_vencimiento || '',
            fecha_pago: c.pagado ? c.fecha_pago || null : null,
            metodo: c.metodo || 'transferencia',
            pagado: Boolean(c.pagado),
          })),
        };
      }
    } catch {
      // notas en texto plano
    }
  }

  return {
    texto: typeof row.notas === 'string' ? row.notas : '',
    contacto_nombre: '',
    telefono_whatsapp: '',
    cuotas: [],
  };
};

const normalizarProveedor = (row) => {
  const meta = parseNotasProveedor(row);
  const cuotasOrdenadas = [...meta.cuotas].sort((a, b) =>
    (a.fecha_vencimiento || '').localeCompare(b.fecha_vencimiento || '')
  );

  const pagadoDesdeCuotas = cuotasOrdenadas
    .filter((c) => c.pagado)
    .reduce((acc, c) => acc + Number(c.monto || 0), 0);

  const pagado =
    cuotasOrdenadas.length > 0 ? pagadoDesdeCuotas : Number(row.pagado || 0);
  const total = Number(row.costo_total || 0);
  const saldo = Math.max(total - pagado, 0);
  const porcentaje = total > 0 ? Math.min(Math.round((pagado / total) * 100), 100) : 0;

  return {
    id: row.id,
    evento_id: row.evento_id,
    rubro: row.rubro || 'salon',
    nombre_proveedor: row.nombre,
    nombre: row.nombre,
    contacto_nombre: meta.contacto_nombre,
    telefono_whatsapp: meta.telefono_whatsapp,
    monto_total: total,
    costo_total: total,
    notas: meta.texto,
    cuotas: cuotasOrdenadas,
    pagado,
    saldo,
    porcentaje,
    created_at: row.created_at,
  };
};

const serializarNotasProveedor = ({
  texto = '',
  contacto_nombre = '',
  telefono_whatsapp = '',
  cuotas = [],
}) =>
  JSON.stringify({
    texto: texto.trim(),
    contacto_nombre: contacto_nombre.trim(),
    telefono_whatsapp: telefono_whatsapp.trim(),
    cuotas,
  });

const sumarPagadoCuotas = (cuotas) =>
  cuotas.filter((c) => c.pagado).reduce((acc, c) => acc + Number(c.monto || 0), 0);

export const getProveedoresConCuotas = async (eventoId = getActiveEventoId()) => {
  if (!eventoId) return [];

  const { data, error } = await supabase
    .from('proveedores')
    .select('*')
    .eq('evento_id', eventoId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error leyendo proveedores:', error.message);
    return [];
  }

  return (data || []).map(normalizarProveedor);
};

export const getProveedores = async (eventoId = getActiveEventoId()) => {
  return getProveedoresConCuotas(eventoId);
};

export const crearProveedor = async ({
  rubro = 'salon',
  nombre_proveedor,
  contacto_nombre = '',
  telefono_whatsapp = '',
  monto_total = 0,
  notas = '',
  cuotas = [],
  evento_id = getActiveEventoId(),
}) => {
  if (!evento_id) throw new Error('No hay un evento activo.');

  const totalNum = Math.max(0, Number(monto_total) || 0);
  const pagadoNum = sumarPagadoCuotas(cuotas);

  const { data, error } = await supabase
    .from('proveedores')
    .insert({
      evento_id,
      rubro: rubro || 'salon',
      nombre: nombre_proveedor.trim(),
      costo_total: totalNum,
      pagado: pagadoNum,
      notas: serializarNotasProveedor({
        texto: notas,
        contacto_nombre,
        telefono_whatsapp,
        cuotas,
      }),
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo agregar el proveedor.');
  }

  await registrarActividad({
    evento_id,
    accion: 'agregó proveedor',
    detalle: `${data.nombre} ($${totalNum.toLocaleString('es-AR')})`,
  });

  return normalizarProveedor(data);
};

export const actualizarProveedor = async (proveedorId, cambios) => {
  const { data: row, error: fetchError } = await supabase
    .from('proveedores')
    .select('*')
    .eq('id', proveedorId)
    .single();

  if (fetchError || !row) return null;
  const actual = normalizarProveedor(row);

  const nombreFinal =
    cambios.nombre_proveedor !== undefined
      ? cambios.nombre_proveedor.trim()
      : actual.nombre_proveedor;
  const rubroFinal = cambios.rubro !== undefined ? cambios.rubro : actual.rubro;
  const totalFinal =
    cambios.monto_total !== undefined
      ? Math.max(0, Number(cambios.monto_total) || 0)
      : actual.monto_total;

  const { data, error } = await supabase
    .from('proveedores')
    .update({
      rubro: rubroFinal,
      nombre: nombreFinal,
      costo_total: totalFinal,
      notas: serializarNotasProveedor({
        texto: cambios.notas !== undefined ? cambios.notas : actual.notas,
        contacto_nombre:
          cambios.contacto_nombre !== undefined ? cambios.contacto_nombre : actual.contacto_nombre,
        telefono_whatsapp:
          cambios.telefono_whatsapp !== undefined
            ? cambios.telefono_whatsapp
            : actual.telefono_whatsapp,
        cuotas: actual.cuotas,
      }),
    })
    .eq('id', proveedorId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar el proveedor.');
  }

  await registrarActividad({
    evento_id: row.evento_id,
    accion: 'editó proveedor',
    detalle: nombreFinal,
  });

  return normalizarProveedor(data);
};

export const eliminarProveedor = async (proveedorId, nombreProv = '') => {
  const { data: row } = await supabase
    .from('proveedores')
    .select('evento_id, nombre')
    .eq('id', proveedorId)
    .maybeSingle();

  const { error } = await supabase.from('proveedores').delete().eq('id', proveedorId);
  if (error) {
    throw new Error(error.message || 'No se pudo eliminar el proveedor.');
  }

  await registrarActividad({
    evento_id: row?.evento_id || getActiveEventoId(),
    accion: 'eliminó proveedor',
    detalle: nombreProv || row?.nombre || 'Proveedor eliminado',
  });
};

export const registrarCuota = async ({
  proveedor_id,
  monto,
  fecha_vencimiento,
  fecha_pago = null,
  metodo = 'transferencia',
  pagado = false,
}) => {
  const { data: row, error: fetchError } = await supabase
    .from('proveedores')
    .select('*')
    .eq('id', proveedor_id)
    .single();

  if (fetchError || !row) throw new Error('Proveedor no encontrado.');
  const actual = normalizarProveedor(row);
  const hoy = new Date().toISOString().slice(0, 10);

  const nuevaCuota = {
    id: generateLocalId(),
    proveedor_id,
    monto: Math.max(0, Number(monto) || 0),
    fecha_vencimiento: fecha_vencimiento || hoy,
    fecha_pago: pagado ? fecha_pago || hoy : null,
    metodo: metodo || 'transferencia',
    pagado: Boolean(pagado),
  };

  const cuotasActualizadas = [...actual.cuotas, nuevaCuota];
  const nuevoPagado = sumarPagadoCuotas(cuotasActualizadas);

  const { error } = await supabase
    .from('proveedores')
    .update({
      pagado: nuevoPagado,
      notas: serializarNotasProveedor({
        texto: actual.notas,
        contacto_nombre: actual.contacto_nombre,
        telefono_whatsapp: actual.telefono_whatsapp,
        cuotas: cuotasActualizadas,
      }),
    })
    .eq('id', proveedor_id);

  if (error) {
    throw new Error(error.message || 'No se pudo registrar la cuota.');
  }

  await registrarActividad({
    evento_id: row.evento_id,
    accion: pagado ? 'registró pago' : 'agregó cuota',
    detalle: `${actual.nombre_proveedor} · $${nuevaCuota.monto.toLocaleString('es-AR')}`,
  });

  return nuevaCuota;
};

export const actualizarCuota = async (proveedorId, cuotaId, cambios) => {
  const { data: row, error: fetchError } = await supabase
    .from('proveedores')
    .select('*')
    .eq('id', proveedorId)
    .single();

  if (fetchError || !row) return null;
  const actual = normalizarProveedor(row);
  const hoy = new Date().toISOString().slice(0, 10);

  const cuotasActualizadas = actual.cuotas.map((c) => {
    if (c.id !== cuotaId) return c;
    const pagado = cambios.pagado !== undefined ? Boolean(cambios.pagado) : Boolean(c.pagado);
    const fechaPagoRaw = cambios.fecha_pago !== undefined ? cambios.fecha_pago : c.fecha_pago;
    return {
      ...c,
      ...cambios,
      monto: cambios.monto !== undefined ? Math.max(0, Number(cambios.monto) || 0) : c.monto,
      pagado,
      fecha_pago: pagado ? fechaPagoRaw || hoy : null,
    };
  });

  const nuevoPagado = sumarPagadoCuotas(cuotasActualizadas);

  const { error } = await supabase
    .from('proveedores')
    .update({
      pagado: nuevoPagado,
      notas: serializarNotasProveedor({
        texto: actual.notas,
        contacto_nombre: actual.contacto_nombre,
        telefono_whatsapp: actual.telefono_whatsapp,
        cuotas: cuotasActualizadas,
      }),
    })
    .eq('id', proveedorId);

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar la cuota.');
  }

  await registrarActividad({
    evento_id: row.evento_id,
    accion: 'editó cuota',
    detalle: `${actual.nombre_proveedor}`,
  });
};

export const toggleEstadoCuota = async (proveedorId, cuotaId) => {
  const { data: row, error: fetchError } = await supabase
    .from('proveedores')
    .select('*')
    .eq('id', proveedorId)
    .single();

  if (fetchError || !row) return null;
  const actual = normalizarProveedor(row);
  const hoy = new Date().toISOString().slice(0, 10);

  let montoLog = 0;
  let marcadoPagado = false;

  const cuotasActualizadas = actual.cuotas.map((c) => {
    if (c.id !== cuotaId) return c;
    marcadoPagado = !c.pagado;
    montoLog = c.monto;
    return {
      ...c,
      pagado: marcadoPagado,
      fecha_pago: marcadoPagado ? hoy : null,
    };
  });

  const nuevoPagado = sumarPagadoCuotas(cuotasActualizadas);

  const { error } = await supabase
    .from('proveedores')
    .update({
      pagado: nuevoPagado,
      notas: serializarNotasProveedor({
        texto: actual.notas,
        contacto_nombre: actual.contacto_nombre,
        telefono_whatsapp: actual.telefono_whatsapp,
        cuotas: cuotasActualizadas,
      }),
    })
    .eq('id', proveedorId);

  if (error) {
    throw new Error(error.message || 'No se pudo cambiar el estado de la cuota.');
  }

  await registrarActividad({
    evento_id: row.evento_id,
    accion: marcadoPagado ? 'marcó cuota pagada' : 'marcó cuota pendiente',
    detalle: `${actual.nombre_proveedor} · $${Number(montoLog).toLocaleString('es-AR')}`,
  });
};

export const eliminarCuota = async (proveedorId, cuotaId) => {
  const { data: row, error: fetchError } = await supabase
    .from('proveedores')
    .select('*')
    .eq('id', proveedorId)
    .single();

  if (fetchError || !row) return null;
  const actual = normalizarProveedor(row);

  const cuotasActualizadas = actual.cuotas.filter((c) => c.id !== cuotaId);
  const nuevoPagado = sumarPagadoCuotas(cuotasActualizadas);

  const { error } = await supabase
    .from('proveedores')
    .update({
      pagado: nuevoPagado,
      notas: serializarNotasProveedor({
        texto: actual.notas,
        contacto_nombre: actual.contacto_nombre,
        telefono_whatsapp: actual.telefono_whatsapp,
        cuotas: cuotasActualizadas,
      }),
    })
    .eq('id', proveedorId);

  if (error) {
    throw new Error(error.message || 'No se pudo eliminar la cuota.');
  }

  await registrarActividad({
    evento_id: row.evento_id,
    accion: 'eliminó cuota',
    detalle: actual.nombre_proveedor,
  });
};
