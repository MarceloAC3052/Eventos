import { generateId, getCollection, saveCollection } from './storage';

export const cargarDatosDePrueba = (forzar = false) => {
  const eventoActual = getCollection('evento', null);
  if (eventoActual && !forzar) return;

  // 0. Perfil organizador por defecto (si no existe)
  const perfilActual = getCollection('perfil', null);
  if (!perfilActual || forzar) {
    saveCollection('perfil', {
      id: generateId(),
      nombre: perfilActual?.nombre || 'Organizador',
      rol: perfilActual?.rol || 'Papá',
    });
  }

  // 1. Evento principal
  const evento = {
    id: generateId(),
    nombre_quinceanera: 'Sofía',
    fecha: '2027-05-15',
    hora: '21:00',
    salon: 'El Gran Comedor (Salón Real)',
    direccion: 'Av. Principal 934',
    presupuesto_total: 4500000,
    dress_code: 'Elegante / Toque Mágico opcional',
    notas: 'Temática Harry Potter: azul noche, dorado y detalles de las casas.',
  };

  // 2. Mesas (Casas y lugares mágicos)
  const mesaGryffindor = { id: generateId(), nombre: 'Gryffindor', capacidad_max: 10, color: 'gryffindor' };
  const mesaSlytherin = { id: generateId(), nombre: 'Slytherin', capacidad_max: 10, color: 'slytherin' };
  const mesaRavenclaw = { id: generateId(), nombre: 'Ravenclaw', capacidad_max: 10, color: 'ravenclaw' };
  const mesaHufflepuff = { id: generateId(), nombre: 'Hufflepuff', capacidad_max: 10, color: 'hufflepuff' };
  const mesaGranComedor = { id: generateId(), nombre: 'Gran Comedor (Familia)', capacidad_max: 12, color: 'gold' };
  const mesas = [mesaGryffindor, mesaSlytherin, mesaRavenclaw, mesaHufflepuff, mesaGranComedor];

  // 3. Familias e Invitados
  const famPerez = {
    id: generateId(),
    nombre: 'Familia Pérez',
    telefono_whatsapp: '3874000001',
    estado: 'confirmado',
    mesa_id: mesaGryffindor.id,
    notas: 'Tíos por parte de mamá',
  };
  const famGomez = {
    id: generateId(),
    nombre: 'Familia Gómez',
    telefono_whatsapp: '3874000002',
    estado: 'pendiente',
    mesa_id: mesaRavenclaw.id,
    notas: 'Falta confirmar si va el hijo menor',
  };
  const famAmigos = {
    id: generateId(),
    nombre: 'Amigos del Colegio',
    telefono_whatsapp: '3874000003',
    estado: 'confirmado',
    mesa_id: mesaSlytherin.id,
    notas: 'Grupo principal',
  };
  const familias = [famPerez, famGomez, famAmigos];

  const invitados = [
    { id: generateId(), familia_id: famPerez.id, nombre: 'Carlos Pérez', tipo_menu: 'normal', confirmado: true },
    { id: generateId(), familia_id: famPerez.id, nombre: 'Laura Díaz', tipo_menu: 'vegetariano', confirmado: true },
    { id: generateId(), familia_id: famPerez.id, nombre: 'Mía Pérez', tipo_menu: 'infantil', confirmado: true },
    { id: generateId(), familia_id: famGomez.id, nombre: 'Martín Gómez', tipo_menu: 'normal', confirmado: false },
    { id: generateId(), familia_id: famGomez.id, nombre: 'Ana Ruiz', tipo_menu: 'celiaco', confirmado: false },
    { id: generateId(), familia_id: famAmigos.id, nombre: 'Valentina Cruz', tipo_menu: 'normal', confirmado: true },
    { id: generateId(), familia_id: famAmigos.id, nombre: 'Lucas Sosa', tipo_menu: 'normal', confirmado: true },
  ];

  // 4. Proveedores y Cuotas
  const provSalon = {
    id: generateId(),
    rubro: 'salon',
    nombre_proveedor: 'Salón Real Eventos',
    contacto_nombre: 'Marcos Benítez',
    telefono_whatsapp: '3874111222',
    monto_total: 1800000,
    notas: 'Incluye mesas, sillas, mantelería azul noche y vajilla completa',
  };
  const provCatering = {
    id: generateId(),
    rubro: 'catering',
    nombre_proveedor: 'Sabores Mágicos Catering',
    contacto_nombre: 'Lucía Morales',
    telefono_whatsapp: '3874222333',
    monto_total: 1500000,
    notas: 'Recepción, plato principal, menús especiales (celíaco/vegetariano) y mesa dulce',
  };
  const provDj = {
    id: generateId(),
    rubro: 'dj',
    nombre_proveedor: 'DJ Nox & Luces',
    contacto_nombre: 'Federico Luna',
    telefono_whatsapp: '3874333444',
    monto_total: 450000,
    notas: 'Sonido profesional, iluminación robótica y máquina de humo bajo',
  };
  const proveedores = [provSalon, provCatering, provDj];

  const cuotas = [
    { id: generateId(), proveedor_id: provSalon.id, monto: 600000, fecha_pago: '2026-11-10', fecha_vencimiento: '2026-11-10', metodo: 'transferencia', pagado: true },
    { id: generateId(), proveedor_id: provSalon.id, monto: 600000, fecha_pago: null, fecha_vencimiento: '2027-02-15', metodo: 'transferencia', pagado: false },
    { id: generateId(), proveedor_id: provCatering.id, monto: 500000, fecha_pago: '2026-12-01', fecha_vencimiento: '2026-12-01', metodo: 'efectivo', pagado: true },
    { id: generateId(), proveedor_id: provDj.id, monto: 150000, fecha_pago: '2026-12-15', fecha_vencimiento: '2026-12-15', metodo: 'transferencia', pagado: true },
  ];

  // 5. Comida y Bebidas
  const insumos = [
    { id: generateId(), categoria: 'bebida_sin_alcohol', nombre: 'Gaseosas línea Coca-Cola', nombre_tematico: 'Cerveza de Mantequilla y Pociones', cantidad: 40, unidad: 'botellas 2.25L', costo_estimado: 120000, estado: 'pendiente' },
    { id: generateId(), categoria: 'bebida_con_alcohol', nombre: 'Fernet y hielo', nombre_tematico: 'Elixir Oscuro', cantidad: 8, unidad: 'botellas', costo_estimado: 95000, estado: 'comprado' },
    { id: generateId(), categoria: 'mesa_dulce', nombre: 'Torta principal 3 pisos', nombre_tematico: 'Torta Sombrero Seleccionador', cantidad: 1, unidad: 'unidad', costo_estimado: 180000, estado: 'confirmado' },
  ];

  // 6. Tareas / Checklist
  const tareas = [
    { id: generateId(), titulo: 'Enviar tarjetas digitales de Hogwarts por WhatsApp', fecha_limite: '2027-03-01', completada: false },
    { id: generateId(), titulo: 'Confirmar lista final de menús celíaco y vegetariano al catering', fecha_limite: '2027-05-01', completada: false },
    { id: generateId(), titulo: 'Retirar souvenires y velas flotantes', fecha_limite: '2027-05-10', completada: false },
    { id: generateId(), titulo: 'Abonar seña del salón', fecha_limite: '2026-11-10', completada: true },
  ];

  saveCollection('evento', evento);
  saveCollection('mesas', mesas);
  saveCollection('familias', familias);
  saveCollection('invitados', invitados);
  saveCollection('proveedores', proveedores);
  saveCollection('cuotas', cuotas);
  saveCollection('insumos', insumos);
  saveCollection('tareas', tareas);
};

