import { useMemo, useState } from 'react';
import {
  Plus,
  Building2,
  UtensilsCrossed,
  Music,
  Camera,
  Sparkles,
  Shirt,
  PartyPopper,
  Package,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
  Trash2,
  Pencil,
  X,
  Banknote,
  Landmark,
  MessageCircle,
  User,
  Phone,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import {
  crearProveedor,
  actualizarProveedor,
  eliminarProveedor,
  registrarCuota,
  actualizarCuota,
  toggleEstadoCuota,
  eliminarCuota,
} from '../services/pagosService';
import { construirUrlWhatsApp, formatearFechaLarga } from '../services/eventoService';

const RUBROS = {
  salon: { label: 'Salón', icon: Building2 },
  catering: { label: 'Catering', icon: UtensilsCrossed },
  dj: { label: 'DJ', icon: Music },
  foto_video: { label: 'Foto / Video', icon: Camera },
  decoracion: { label: 'Decoración', icon: Sparkles },
  vestido: { label: 'Vestido', icon: Shirt },
  cotillon: { label: 'Cotillón', icon: PartyPopper },
  otro: { label: 'Otro', icon: Package },
};

const formatARS = (valor = 0) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(valor);

export default function PagosPage({ proveedores = [], evento = null, onDataChange }) {
  const [expandidoId, setExpandidoId] = useState(null);
  const [guardando, setGuardando] = useState(false);

  // Modal Proveedor
  const [modalProveedor, setModalProveedor] = useState(false);
  const [provEditando, setProvEditando] = useState(null);
  const [rubro, setRubro] = useState('salon');
  const [nombreProveedor, setNombreProveedor] = useState('');
  const [contactoNombre, setContactoNombre] = useState('');
  const [telefonoWhatsapp, setTelefonoWhatsapp] = useState('');
  const [montoTotal, setMontoTotal] = useState('');
  const [notasProv, setNotasProv] = useState('');

  // Modal Cuota (crear o editar)
  const [modalCuotaProv, setModalCuotaProv] = useState(null);
  const [cuotaEditando, setCuotaEditando] = useState(null);
  const [montoCuota, setMontoCuota] = useState('');
  const [fechaVencimiento, setFechaVencimiento] = useState('');
  const [metodo, setMetodo] = useState('transferencia');
  const [yaPagada, setYaPagada] = useState(false);
  const [fechaPago, setFechaPago] = useState('');

  const resumen = useMemo(() => {
    const presupuestoTotal = Number(evento?.presupuesto_total || 0);
    const totalPactado = proveedores.reduce((acc, p) => acc + Number(p.monto_total || 0), 0);
    const totalPagado = proveedores.reduce((acc, p) => acc + p.pagado, 0);
    const base = presupuestoTotal > 0 ? presupuestoTotal : totalPactado;
    const saldoPendiente = Math.max(base - totalPagado, 0);
    const porcentaje = base > 0 ? Math.min(Math.round((totalPagado / base) * 100), 100) : 0;
    return { presupuestoTotal, totalPactado, totalPagado, saldoPendiente, porcentaje };
  }, [evento, proveedores]);

  const abrirNuevoProveedor = () => {
    setProvEditando(null);
    setRubro('salon');
    setNombreProveedor('');
    setContactoNombre('');
    setTelefonoWhatsapp('');
    setMontoTotal('');
    setNotasProv('');
    setModalProveedor(true);
  };

  const abrirEditarProveedor = (prov, e) => {
    e.stopPropagation();
    setProvEditando(prov);
    setRubro(prov.rubro || 'salon');
    setNombreProveedor(prov.nombre_proveedor || '');
    setContactoNombre(prov.contacto_nombre || '');
    setTelefonoWhatsapp(prov.telefono_whatsapp || '');
    setMontoTotal(String(prov.monto_total || ''));
    setNotasProv(prov.notas || '');
    setModalProveedor(true);
  };

  const handleGuardarProveedor = async (e) => {
    e.preventDefault();
    if (!nombreProveedor.trim() || guardando) return;

    const payload = {
      rubro,
      nombre_proveedor: nombreProveedor,
      contacto_nombre: contactoNombre,
      telefono_whatsapp: telefonoWhatsapp,
      monto_total: Number(montoTotal) || 0,
      notas: notasProv,
    };

    setGuardando(true);
    try {
      if (provEditando) {
        await actualizarProveedor(provEditando.id, payload);
      } else {
        await crearProveedor(payload);
      }

      setModalProveedor(false);
      setProvEditando(null);
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'Error al guardar el proveedor.');
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarProveedor = async (prov, e) => {
    e.stopPropagation();
    if (
      window.confirm(
        `¿Eliminar a "${prov.nombre_proveedor}" junto con todas sus cuotas registradas?`
      )
    ) {
      try {
        await eliminarProveedor(prov.id, prov.nombre_proveedor);
        if (expandidoId === prov.id) setExpandidoId(null);
        await onDataChange();
      } catch (err) {
        window.alert(err?.message || 'Error al eliminar el proveedor.');
      }
    }
  };

  const handleWhatsAppProveedor = (prov, e) => {
    e.stopPropagation();
    const numero = (prov.telefono_whatsapp || '').replace(/\D/g, '');
    if (!numero) return;
    const saludo = prov.contacto_nombre ? `¡Hola ${prov.contacto_nombre}!` : `¡Hola ${prov.nombre_proveedor}!`;
    const fechaEvento = evento?.fecha ? formatearFechaLarga(evento.fecha) : 'a confirmar';
    const mensaje = `${saludo} Te escribo por los 15 años de ${
      evento?.nombre_quinceanera || 'Fiorella'
    } (${fechaEvento}).`;
    window.open(construirUrlWhatsApp(numero, mensaje), '_blank');
  };

  const abrirModalCuota = (prov) => {
    const hoy = new Date().toISOString().slice(0, 10);
    setModalCuotaProv(prov);
    setCuotaEditando(null);
    setMontoCuota(prov.saldo > 0 ? String(prov.saldo) : '');
    setFechaVencimiento(hoy);
    setMetodo('transferencia');
    setYaPagada(false);
    setFechaPago(hoy);
  };

  const abrirEditarCuota = (prov, cuota) => {
    const hoy = new Date().toISOString().slice(0, 10);
    setModalCuotaProv(prov);
    setCuotaEditando(cuota);
    setMontoCuota(String(cuota.monto || ''));
    setFechaVencimiento(cuota.fecha_vencimiento || hoy);
    setMetodo(cuota.metodo || 'transferencia');
    setYaPagada(Boolean(cuota.pagado));
    setFechaPago(cuota.fecha_pago || hoy);
  };

  const handleGuardarCuota = async (e) => {
    e.preventDefault();
    if (!modalCuotaProv || !Number(montoCuota) || guardando) return;

    setGuardando(true);
    try {
      if (cuotaEditando) {
        await actualizarCuota(modalCuotaProv.id, cuotaEditando.id, {
          monto: Number(montoCuota),
          fecha_vencimiento: fechaVencimiento,
          fecha_pago: yaPagada ? fechaPago : null,
          metodo,
          pagado: yaPagada,
        });
      } else {
        await registrarCuota({
          proveedor_id: modalCuotaProv.id,
          monto: Number(montoCuota),
          fecha_vencimiento: fechaVencimiento,
          fecha_pago: yaPagada ? fechaPago : null,
          metodo,
          pagado: yaPagada,
        });
      }

      setModalCuotaProv(null);
      setCuotaEditando(null);
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'Error al guardar la cuota.');
    } finally {
      setGuardando(false);
    }
  };

  const cardStyle = {
    backgroundColor: hpTheme.colors.bgCard,
    border: `1px solid ${hpTheme.colors.borderGold}`,
    borderRadius: '14px',
    padding: '15px',
  };

  const inputStyle = {
    width: '100%',
    backgroundColor: hpTheme.colors.bgPrimary,
    border: `1px solid ${hpTheme.colors.borderGold}`,
    borderRadius: '10px',
    color: hpTheme.colors.textPrimary,
    padding: '10px 12px',
    fontSize: '0.88rem',
    outline: 'none',
    fontFamily: hpTheme.fonts.body,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Encabezado */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div>
          <p
            style={{
              fontSize: '0.75rem',
              color: hpTheme.colors.goldLight,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            {proveedores.length} proveedor(es) · {resumen.porcentaje}% cubierto
          </p>
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              color: hpTheme.colors.gold,
              fontSize: '1.35rem',
              marginTop: '2px',
            }}
          >
            Pagos y Proveedores
          </h2>
        </div>

        <button
          onClick={abrirNuevoProveedor}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: hpTheme.colors.gold,
            color: hpTheme.colors.bgPrimary,
            border: 'none',
            borderRadius: '10px',
            padding: '10px 14px',
            fontWeight: 700,
            fontSize: '0.85rem',
          }}
        >
          <Plus size={18} />
          Agregar proveedor
        </button>
      </div>

      {/* Resumen superior de Presupuesto */}
      <section
        style={{
          ...cardStyle,
          background: `linear-gradient(135deg, rgba(153, 122, 21, 0.2) 0%, ${hpTheme.colors.bgCard} 70%)`,
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <span style={{ fontSize: '0.74rem', color: hpTheme.colors.textMuted }}>
              Presupuesto total
            </span>
            <p
              style={{
                fontFamily: hpTheme.fonts.heading,
                fontSize: '1.15rem',
                color: hpTheme.colors.goldLight,
                fontWeight: 700,
                marginTop: '2px',
              }}
            >
              {formatARS(resumen.presupuestoTotal)}
            </p>
          </div>

          <div>
            <span style={{ fontSize: '0.74rem', color: hpTheme.colors.textMuted }}>
              Total pagado
            </span>
            <p
              style={{
                fontSize: '1.15rem',
                color: hpTheme.colors.slytherin.text,
                fontWeight: 700,
                marginTop: '2px',
              }}
            >
              {formatARS(resumen.totalPagado)}
            </p>
          </div>

          <div>
            <span style={{ fontSize: '0.74rem', color: hpTheme.colors.textMuted }}>
              Saldo pendiente
            </span>
            <p
              style={{
                fontSize: '1.15rem',
                color: hpTheme.colors.hufflepuff.text,
                fontWeight: 700,
                marginTop: '2px',
              }}
            >
              {formatARS(resumen.saldoPendiente)}
            </p>
          </div>
        </div>

        {/* Barra de progreso dorada */}
        <div>
          <div
            style={{
              height: '8px',
              backgroundColor: hpTheme.colors.bgPrimary,
              borderRadius: '999px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${resumen.porcentaje}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${hpTheme.colors.goldDark}, ${hpTheme.colors.gold})`,
                transition: 'width 0.3s ease',
              }}
            />
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.75rem',
              color: hpTheme.colors.textMuted,
              marginTop: '6px',
              flexWrap: 'wrap',
              gap: '4px',
            }}
          >
            <span>Pactado con proveedores: {formatARS(resumen.totalPactado)}</span>
            <span style={{ color: hpTheme.colors.goldLight, fontWeight: 600 }}>
              {resumen.porcentaje}% abonado
            </span>
          </div>
        </div>
      </section>

      {/* Lista de Proveedores */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {proveedores.length === 0 ? (
          <div style={{ ...cardStyle, textAlign: 'center', color: hpTheme.colors.textMuted, padding: '28px' }}>
            Todavía no hay proveedores cargados. Tocá &quot;+ Agregar proveedor&quot; para comenzar.
          </div>
        ) : (
          proveedores.map((prov) => {
            const rubroCfg = RUBROS[prov.rubro] || RUBROS.otro;
            const RubroIcon = rubroCfg.icon;
            const abierto = expandidoId === prov.id;
            const cuotasPendientes = prov.cuotas.filter((c) => !c.pagado).length;

            return (
              <div key={prov.id} style={cardStyle}>
                {/* Cabecera clickeable para expandir cuotas */}
                <div
                  onClick={() => setExpandidoId(abierto ? null : prov.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '11px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '11px',
                          backgroundColor: 'rgba(212, 175, 55, 0.14)',
                          border: `1px solid ${hpTheme.colors.borderGold}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: hpTheme.colors.gold,
                          flexShrink: 0,
                          marginTop: '2px',
                        }}
                      >
                        <RubroIcon size={18} />
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em',
                            color: hpTheme.colors.gold,
                            fontWeight: 600,
                          }}
                        >
                          {rubroCfg.label}
                        </span>
                        <h3
                          style={{
                            fontFamily: hpTheme.fonts.heading,
                            fontSize: '1rem',
                            color: hpTheme.colors.textPrimary,
                            marginTop: '1px',
                          }}
                        >
                          {prov.nombre_proveedor}
                        </h3>

                        {(prov.contacto_nombre || prov.telefono_whatsapp) && (
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: '10px',
                              marginTop: '4px',
                              fontSize: '0.75rem',
                              color: hpTheme.colors.goldLight,
                            }}
                          >
                            {prov.contacto_nombre && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <User size={12} color={hpTheme.colors.gold} />
                                {prov.contacto_nombre}
                              </span>
                            )}
                            {prov.telefono_whatsapp && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: hpTheme.colors.textSecondary }}>
                                <Phone size={12} color={hpTheme.colors.slytherin.text} />
                                {prov.telefono_whatsapp}
                              </span>
                            )}
                          </div>
                        )}

                        {prov.notas && (
                          <p
                            style={{
                              fontSize: '0.77rem',
                              color: hpTheme.colors.textMuted,
                              marginTop: '4px',
                              lineHeight: 1.4,
                            }}
                          >
                            {prov.notas}
                          </p>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      {prov.telefono_whatsapp && (
                        <button
                          onClick={(e) => handleWhatsAppProveedor(prov, e)}
                          title="Enviar WhatsApp al proveedor"
                          style={{
                            backgroundColor: hpTheme.colors.slytherin.bg,
                            color: hpTheme.colors.slytherin.text,
                            border: `1px solid ${hpTheme.colors.slytherin.light}`,
                            borderRadius: '8px',
                            padding: '6px',
                            display: 'flex',
                          }}
                        >
                          <MessageCircle size={15} />
                        </button>
                      )}
                      <button
                        onClick={(e) => abrirEditarProveedor(prov, e)}
                        title="Editar proveedor"
                        style={{
                          background: 'rgba(15, 23, 42, 0.45)',
                          border: `1px solid ${hpTheme.colors.borderGold}`,
                          borderRadius: '8px',
                          color: hpTheme.colors.goldLight,
                          padding: '6px',
                          display: 'flex',
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={(e) => handleEliminarProveedor(prov, e)}
                        title="Eliminar proveedor"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: hpTheme.colors.gryffindor.text,
                          padding: '4px',
                          display: 'flex',
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                      <span style={{ color: hpTheme.colors.goldLight, display: 'flex' }}>
                        {abierto ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </span>
                    </div>
                  </div>

                  {/* Montos y barra de progreso */}
                  <div style={{ marginTop: '12px' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        fontSize: '0.82rem',
                        marginBottom: '6px',
                        flexWrap: 'wrap',
                        gap: '4px',
                      }}
                    >
                      <span>
                        <strong style={{ color: hpTheme.colors.slytherin.text }}>
                          {formatARS(prov.pagado)}
                        </strong>{' '}
                        <span style={{ color: hpTheme.colors.textMuted }}>
                          / {formatARS(prov.monto_total)}
                        </span>
                      </span>
                      <span style={{ color: hpTheme.colors.goldLight, fontSize: '0.76rem', fontWeight: 600 }}>
                        {prov.porcentaje}% ·{' '}
                        {prov.saldo > 0 ? `Faltan ${formatARS(prov.saldo)}` : 'Saldado'}
                      </span>
                    </div>

                    <div
                      style={{
                        height: '6px',
                        backgroundColor: hpTheme.colors.bgPrimary,
                        borderRadius: '999px',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${prov.porcentaje}%`,
                          height: '100%',
                          backgroundColor:
                            prov.porcentaje >= 100
                              ? hpTheme.colors.slytherin.light
                              : hpTheme.colors.gold,
                          transition: 'width 0.25s ease',
                        }}
                      />
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginTop: '6px',
                        fontSize: '0.74rem',
                        color: hpTheme.colors.textMuted,
                      }}
                    >
                      <span>
                        {prov.cuotas.length} cuota(s) registrada(s)
                        {cuotasPendientes > 0 ? ` · ${cuotasPendientes} pendiente(s)` : ''}
                      </span>
                      <span style={{ color: hpTheme.colors.gold }}>
                        {abierto ? 'Ocultar cuotas' : 'Ver cuotas / señas'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Detalle expandido de Cuotas / Señas */}
                {abierto && (
                  <div
                    style={{
                      marginTop: '14px',
                      paddingTop: '14px',
                      borderTop: `1px solid ${hpTheme.colors.borderGold}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '2px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.78rem',
                          color: hpTheme.colors.goldLight,
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                        }}
                      >
                        Cuotas y Señas
                      </span>
                      <button
                        onClick={() => abrirModalCuota(prov)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          backgroundColor: 'rgba(212, 175, 55, 0.16)',
                          color: hpTheme.colors.goldLight,
                          border: `1px solid ${hpTheme.colors.borderGold}`,
                          borderRadius: '8px',
                          padding: '6px 10px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                        }}
                      >
                        <Plus size={14} />
                        Registrar cuota
                      </button>
                    </div>

                    {prov.cuotas.length === 0 ? (
                      <p style={{ fontSize: '0.82rem', color: hpTheme.colors.textMuted, padding: '6px 0' }}>
                        No hay cuotas ni señas cargadas para este proveedor.
                      </p>
                    ) : (
                      prov.cuotas.map((cuota) => {
                        const st = cuota.pagado
                          ? hpTheme.statusColors.pagado
                          : hpTheme.statusColors.pendiente;
                        return (
                          <div
                            key={cuota.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '10px',
                              backgroundColor: hpTheme.colors.bgSecondary,
                              borderRadius: '10px',
                              padding: '10px 12px',
                              border: '1px solid rgba(255,255,255,0.05)',
                              flexWrap: 'wrap',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <button
                                onClick={async () => {
                                  try {
                                    await toggleEstadoCuota(prov.id, cuota.id);
                                    await onDataChange();
                                  } catch (err) {
                                    window.alert(err?.message || 'Error al actualizar cuota.');
                                  }
                                }}
                                title={cuota.pagado ? 'Marcar como pendiente' : 'Marcar como pagada'}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  display: 'flex',
                                  color: st.text,
                                  padding: 0,
                                }}
                              >
                                {cuota.pagado ? <CheckCircle2 size={20} /> : <Clock size={20} />}
                              </button>

                              <div>
                                <p style={{ fontSize: '0.92rem', fontWeight: 700 }}>
                                  {formatARS(cuota.monto)}
                                </p>
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    flexWrap: 'wrap',
                                    fontSize: '0.73rem',
                                    color: hpTheme.colors.textMuted,
                                    marginTop: '2px',
                                  }}
                                >
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                    {cuota.metodo === 'efectivo' ? (
                                      <Banknote size={12} />
                                    ) : (
                                      <Landmark size={12} />
                                    )}
                                    {cuota.metodo === 'efectivo' ? 'Efectivo' : 'Transferencia'}
                                  </span>
                                  <span>· Vence: {cuota.fecha_vencimiento || '—'}</span>
                                  {cuota.pagado && cuota.fecha_pago && (
                                    <span style={{ color: hpTheme.colors.slytherin.text }}>
                                      · Pagado: {cuota.fecha_pago}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <button
                                onClick={async () => {
                                  try {
                                    await toggleEstadoCuota(prov.id, cuota.id);
                                    await onDataChange();
                                  } catch (err) {
                                    window.alert(err?.message || 'Error al actualizar cuota.');
                                  }
                                }}
                                style={{
                                  backgroundColor: st.bg,
                                  color: st.text,
                                  border: 'none',
                                  borderRadius: '999px',
                                  padding: '4px 10px',
                                  fontSize: '0.72rem',
                                  fontWeight: 600,
                                }}
                              >
                                {cuota.pagado ? 'Pagada' : 'Pendiente'}
                              </button>
                              <button
                                onClick={() => abrirEditarCuota(prov, cuota)}
                                title="Editar cuota"
                                style={{
                                  background: 'rgba(15, 23, 42, 0.45)',
                                  border: `1px solid ${hpTheme.colors.borderGold}`,
                                  borderRadius: '7px',
                                  color: hpTheme.colors.goldLight,
                                  padding: '5px',
                                  display: 'flex',
                                }}
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                onClick={async () => {
                                  if (window.confirm('¿Eliminar esta cuota?')) {
                                    try {
                                      await eliminarCuota(prov.id, cuota.id);
                                      await onDataChange();
                                    } catch (err) {
                                      window.alert(err?.message || 'Error al eliminar cuota.');
                                    }
                                  }
                                }}
                                title="Eliminar cuota"
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: hpTheme.colors.gryffindor.text,
                                  padding: '4px',
                                  display: 'flex',
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal Agregar / Editar Proveedor */}
      {modalProveedor && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 50,
          }}
        >
          <form
            onSubmit={handleGuardarProveedor}
            style={{
              ...cardStyle,
              width: '100%',
              maxWidth: '450px',
              maxHeight: '90vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '11px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: hpTheme.fonts.heading, color: hpTheme.colors.gold }}>
                {provEditando ? 'Editar Proveedor' : 'Nuevo Proveedor'}
              </h3>
              <button
                type="button"
                onClick={() => setModalProveedor(false)}
                style={{ background: 'none', border: 'none', color: hpTheme.colors.textMuted }}
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                Rubro
              </label>
              <select value={rubro} onChange={(e) => setRubro(e.target.value)} style={inputStyle}>
                {Object.entries(RUBROS).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                Nombre del proveedor / empresa
              </label>
              <input
                type="text"
                required
                placeholder="Ej. Estudio Lumos Fotografía"
                value={nombreProveedor}
                onChange={(e) => setNombreProveedor(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                  Contacto (nombre)
                </label>
                <input
                  type="text"
                  placeholder="Ej. Marcos Benítez"
                  value={contactoNombre}
                  onChange={(e) => setContactoNombre(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                  WhatsApp
                </label>
                <input
                  type="tel"
                  placeholder="Ej. 3874111222"
                  value={telefonoWhatsapp}
                  onChange={(e) => setTelefonoWhatsapp(e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                Monto total pactado (ARS)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                required
                placeholder="Ej. 450000"
                value={montoTotal}
                onChange={(e) => setMontoTotal(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                Qué se pidió / Notas
              </label>
              <textarea
                rows={3}
                placeholder="Detallá qué incluye el servicio, horarios, entrega, etc."
                value={notasProv}
                onChange={(e) => setNotasProv(e.target.value)}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>

            <button
              type="submit"
              style={{
                backgroundColor: hpTheme.colors.gold,
                color: hpTheme.colors.bgPrimary,
                border: 'none',
                borderRadius: '10px',
                padding: '11px',
                fontWeight: 700,
                fontSize: '0.9rem',
                marginTop: '4px',
              }}
            >
              {provEditando ? 'Guardar cambios' : 'Guardar proveedor'}
            </button>
          </form>
        </div>
      )}

      {/* Modal Registrar / Editar Cuota */}
      {modalCuotaProv && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 50,
          }}
        >
          <form
            onSubmit={handleGuardarCuota}
            style={{
              ...cardStyle,
              width: '100%',
              maxWidth: '420px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontFamily: hpTheme.fonts.heading, color: hpTheme.colors.gold }}>
                  {cuotaEditando ? 'Editar Cuota / Pago' : 'Registrar Cuota / Seña'}
                </h3>
                <p style={{ fontSize: '0.78rem', color: hpTheme.colors.textMuted }}>
                  {modalCuotaProv.nombre_proveedor}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModalCuotaProv(null);
                  setCuotaEditando(null);
                }}
                style={{ background: 'none', border: 'none', color: hpTheme.colors.textMuted }}
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                Monto (ARS)
              </label>
              <input
                type="number"
                min="1"
                step="1000"
                required
                placeholder="Ej. 250000"
                value={montoCuota}
                onChange={(e) => setMontoCuota(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                  Fecha de vencimiento
                </label>
                <input
                  type="date"
                  required
                  value={fechaVencimiento}
                  onChange={(e) => setFechaVencimiento(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                  Método de pago
                </label>
                <select value={metodo} onChange={(e) => setMetodo(e.target.value)} style={inputStyle}>
                  <option value="transferencia">Transferencia</option>
                  <option value="efectivo">Efectivo</option>
                </select>
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.86rem',
                color: hpTheme.colors.textSecondary,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={yaPagada}
                onChange={(e) => setYaPagada(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: hpTheme.colors.gold }}
              />
              Marcar como pagada
            </label>

            {yaPagada && (
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                  Fecha de pago
                </label>
                <input
                  type="date"
                  value={fechaPago}
                  onChange={(e) => setFechaPago(e.target.value)}
                  style={inputStyle}
                />
              </div>
            )}

            <button
              type="submit"
              style={{
                backgroundColor: hpTheme.colors.gold,
                color: hpTheme.colors.bgPrimary,
                border: 'none',
                borderRadius: '10px',
                padding: '11px',
                fontWeight: 700,
                fontSize: '0.9rem',
                marginTop: '4px',
              }}
            >
              {cuotaEditando ? 'Guardar cambios' : 'Guardar cuota'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
