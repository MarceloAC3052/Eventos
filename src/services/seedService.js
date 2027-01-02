import { crearEventoEnSupabase, getActiveEventoId, savePerfil } from './eventoService';
import { crearMesasBaseSiVacio, getMesas } from './mesasService';
import { crearFamilia } from './invitadosService';
import { crearProveedor } from './pagosService';
import { crearInsumo } from './insumosService';
import { crearTarea } from './tareasService';
import { generateLocalId } from './session';

export const cargarDatosDePrueba = async (eventoIdExistente = null) => {
  let eventoId = eventoIdExistente || getActiveEventoId();

  if (!eventoId) {
    savePerfil({ nombre: 'Organizador', rol: 'Organizador' });
    const evento = await crearEventoEnSupabase({
      nombre_quinceanera: 'Sofía',
      fecha: '2027-05-15',
      hora: '22:00',
      salon: 'El Gran Comedor (Salón Real)',
      presupuesto_total: 4500000,
      dress_code: 'Elegante / Toque Mágico opcional',
    });
    eventoId = evento.id;
  }

  let mesas = await getMesas(eventoId);
  if (mesas.length === 0) {
    mesas = await crearMesasBaseSiVacio(eventoId);
  }

  const mesaGryf = mesas.find((m) => m.color === 'gryffindor')?.id || null;
  const mesaRav = mesas.find((m) => m.color === 'ravenclaw')?.id || null;
  const mesaSly = mesas.find((m) => m.color === 'slytherin')?.id || null;

  await Promise.all([
    crearFamilia({
      evento_id: eventoId,
      nombre: 'Familia Pérez',
      telefono_whatsapp: '3874000001',
      estado: 'confirmado',
      mesa_id: mesaGryf,
      notas: 'Tíos por parte de mamá',
      integrantes: [
        { nombre: 'Carlos Pérez', tipo_menu: 'normal', confirmado: true },
        { nombre: 'Laura Díaz', tipo_menu: 'vegetariano', confirmado: true },
        { nombre: 'Mía Pérez', tipo_menu: 'infantil', confirmado: true },
      ],
    }),
    crearFamilia({
      evento_id: eventoId,
      nombre: 'Familia Gómez',
      telefono_whatsapp: '3874000002',
      estado: 'pendiente',
      mesa_id: mesaRav,
      notas: 'Falta confirmar si va el hijo menor',
      integrantes: [
        { nombre: 'Martín Gómez', tipo_menu: 'normal', confirmado: false },
        { nombre: 'Ana Ruiz', tipo_menu: 'celiaco', confirmado: false },
      ],
    }),
    crearFamilia({
      evento_id: eventoId,
      nombre: 'Amigos del Colegio',
      telefono_whatsapp: '3874000003',
      estado: 'confirmado',
      mesa_id: mesaSly,
      notas: 'Grupo principal',
      integrantes: [
        { nombre: 'Valentina Cruz', tipo_menu: 'normal', confirmado: true },
        { nombre: 'Lucas Sosa', tipo_menu: 'normal', confirmado: true },
      ],
    }),
    crearProveedor({
      evento_id: eventoId,
      rubro: 'salon',
      nombre_proveedor: 'Salón Real Eventos',
      contacto_nombre: 'Marcos Benítez',
      telefono_whatsapp: '3874111222',
      monto_total: 1800000,
      notas: 'Incluye mesas, sillas, mantelería azul noche y vajilla completa',
      cuotas: [
        {
          id: generateLocalId(),
          monto: 600000,
          fecha_pago: '2026-11-10',
          fecha_vencimiento: '2026-11-10',
          metodo: 'transferencia',
          pagado: true,
        },
        {
          id: generateLocalId(),
          monto: 600000,
          fecha_pago: null,
          fecha_vencimiento: '2027-02-15',
          metodo: 'transferencia',
          pagado: false,
        },
      ],
    }),
    crearProveedor({
      evento_id: eventoId,
      rubro: 'catering',
      nombre_proveedor: 'Sabores Mágicos Catering',
      contacto_nombre: 'Lucía Morales',
      telefono_whatsapp: '3874222333',
      monto_total: 1500000,
      notas: 'Recepción, plato principal, menús especiales y mesa dulce',
      cuotas: [
        {
          id: generateLocalId(),
          monto: 500000,
          fecha_pago: '2026-12-01',
          fecha_vencimiento: '2026-12-01',
          metodo: 'efectivo',
          pagado: true,
        },
      ],
    }),
    crearProveedor({
      evento_id: eventoId,
      rubro: 'dj',
      nombre_proveedor: 'DJ Nox & Luces',
      contacto_nombre: 'Federico Luna',
      telefono_whatsapp: '3874333444',
      monto_total: 450000,
      notas: 'Sonido profesional, iluminación robótica y máquina de humo',
      cuotas: [
        {
          id: generateLocalId(),
          monto: 150000,
          fecha_pago: '2026-12-15',
          fecha_vencimiento: '2026-12-15',
          metodo: 'transferencia',
          pagado: true,
        },
      ],
    }),
    crearInsumo({
      evento_id: eventoId,
      categoria: 'bebida_sin_alcohol',
      nombre: 'Gaseosas línea Coca-Cola',
      nombre_tematico: 'Cerveza de Mantequilla y Pociones',
      cantidad: 40,
      unidad: 'botellas 2.25L',
      costo_estimado: 120000,
      estado: 'pendiente',
    }),
    crearInsumo({
      evento_id: eventoId,
      categoria: 'bebida_con_alcohol',
      nombre: 'Fernet y hielo',
      nombre_tematico: 'Elixir Oscuro',
      cantidad: 8,
      unidad: 'botellas',
      costo_estimado: 95000,
      estado: 'comprado',
    }),
    crearInsumo({
      evento_id: eventoId,
      categoria: 'mesa_dulce',
      nombre: 'Torta principal 3 pisos',
      nombre_tematico: 'Torta Sombrero Seleccionador',
      cantidad: 1,
      unidad: 'unidad',
      costo_estimado: 180000,
      estado: 'confirmado',
    }),
    crearTarea({
      evento_id: eventoId,
      titulo: 'Enviar tarjetas digitales de Hogwarts por WhatsApp',
      fecha_limite: '2027-03-01',
    }),
    crearTarea({
      evento_id: eventoId,
      titulo: 'Confirmar lista final de menús celíaco y vegetariano al catering',
      fecha_limite: '2027-05-01',
    }),
    crearTarea({
      evento_id: eventoId,
      titulo: 'Retirar souvenires y velas flotantes',
      fecha_limite: '2027-05-10',
    }),
  ]);

  return eventoId;
};
