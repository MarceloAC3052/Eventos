import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Users,
  Armchair,
  Wallet,
  UtensilsCrossed,
  Mail,
  CheckSquare,
  CalendarDays,
  RotateCcw,
  Settings,
  X,
  User,
  LogOut,
  Copy,
  Check,
  Activity,
  Loader2,
  RefreshCw,
  Printer,
} from 'lucide-react';
import { hpTheme } from './theme/harryPotterTheme';
import { supabase } from './lib/supabase';
import { cargarDatosDePrueba } from './services/seedService';
import {
  getActiveEventoId,
  getEvento,
  getPerfil,
  reiniciarConfiguracion,
} from './services/eventoService';
import {
  calcularMesasConOcupacion,
  getEstadoDisponibilidadMesa,
  getMesas,
} from './services/mesasService';
import { getFamiliasConInvitados } from './services/invitadosService';
import { getProveedoresConCuotas } from './services/pagosService';
import { getInsumos } from './services/insumosService';
import { getTareas } from './services/tareasService';
import { getActividadReciente } from './services/actividadService';

import Onboarding from './components/Onboarding';
import InstallAppButton from './components/InstallAppButton';
import InvitacionPublicaView from './components/InvitacionPublicaView';
import InvitadosPage from './pages/InvitadosPage';
import ListaPuertaPage from './pages/ListaPuertaPage';
import PagosPage from './pages/PagosPage';
import InsumosPage from './pages/InsumosPage';
import TarjetaPage from './pages/TarjetaPage';
import TareasPage from './pages/TareasPage';

const TABS = [
  { id: 'dashboard', label: 'Inicio', icon: Sparkles },
  { id: 'invitados', label: 'Invitados', icon: Users },
  { id: 'pagos', label: 'Pagos', icon: Wallet },
  { id: 'insumos', label: 'Menú', icon: UtensilsCrossed },
  { id: 'tarjeta', label: 'Tarjeta', icon: Mail },
  { id: 'tareas', label: 'Tareas', icon: CheckSquare },
];

const formatARS = (valor = 0) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(valor);

const formatFechaHoraCorta = (iso) => {
  if (!iso) return '';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(fecha);
};

function App() {
  // Vista pública general en la URL base (/) y en /invitacion;
  // el panel de organizador vive en /admin (o /panel) y en PWA instalada con sesión activa.
  const [esVistaPublica] = useState(() => {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname.toLowerCase();
    if (path.startsWith('/admin') || path.startsWith('/panel')) {
      return false;
    }
    if (path.startsWith('/invitacion')) {
      return true;
    }
    const esStandalone =
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      Boolean(window.navigator?.standalone);
    if (esStandalone && getPerfil() && getActiveEventoId()) {
      return false;
    }
    return true;
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [ajustesAbierto, setAjustesAbierto] = useState(false);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  const [sessionVersion, setSessionVersion] = useState(0);
  const [cargandoInicial, setCargandoInicial] = useState(() =>
    Boolean(getPerfil() && getActiveEventoId())
  );
  const [sincronizando, setSincronizando] = useState(false);
  const [cargandoDemo, setCargandoDemo] = useState(false);

  const [hoyBase] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const [data, setData] = useState({
    evento: null,
    mesas: [],
    familias: [],
    proveedores: [],
    insumos: [],
    tareas: [],
    actividad: [],
  });

  const perfil = useMemo(() => {
    void sessionVersion;
    return getPerfil();
  }, [sessionVersion]);

  const activeEventoId = useMemo(() => {
    void sessionVersion;
    return getActiveEventoId();
  }, [sessionVersion]);

  const cargarTodo = useCallback(
    async ({ silencioso = false } = {}) => {
      if (esVistaPublica) return;
      const eventoId = getActiveEventoId();
      if (!eventoId) {
        setData({
          evento: null,
          mesas: [],
          familias: [],
          proveedores: [],
          insumos: [],
          tareas: [],
          actividad: [],
        });
        setCargandoInicial(false);
        return;
      }

      if (silencioso) {
        setSincronizando(true);
      } else {
        setCargandoInicial(true);
      }

      try {
        const [evento, mesas, familias, proveedores, insumos, tareas, actividad] =
          await Promise.all([
            getEvento(eventoId),
            getMesas(eventoId),
            getFamiliasConInvitados(eventoId),
            getProveedoresConCuotas(eventoId),
            getInsumos(eventoId),
            getTareas(eventoId),
            getActividadReciente(eventoId, 12),
          ]);

        if (!evento) {
          // El evento guardado en sesión ya no existe en Supabase
          reiniciarConfiguracion();
          setSessionVersion((v) => v + 1);
          return;
        }

        setData({
          evento,
          mesas,
          familias,
          proveedores,
          insumos,
          tareas,
          actividad,
        });
      } catch (err) {
        console.error('Error sincronizando con Supabase:', err);
      } finally {
        setCargandoInicial(false);
        setSincronizando(false);
      }
    },
    [esVistaPublica]
  );

  // Carga inicial cuando cambia el evento activo
  useEffect(() => {
    if (esVistaPublica || !perfil || !activeEventoId) return undefined;
    let cancelado = false;
    Promise.resolve().then(() => {
      if (!cancelado) {
        cargarTodo({ silencioso: false });
      }
    });
    return () => {
      cancelado = true;
    };
  }, [esVistaPublica, perfil, activeEventoId, cargarTodo]);

  // Suscripción en tiempo real a cambios de cualquier familiar en Supabase
  useEffect(() => {
    if (esVistaPublica || !activeEventoId) return undefined;

    const tablasConEventoId = [
      'mesas',
      'invitados',
      'proveedores',
      'menu_items',
      'tareas',
      'actividad',
    ];

    let channel = supabase.channel(`evento-live-${activeEventoId}`).on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'eventos',
        filter: `id=eq.${activeEventoId}`,
      },
      () => {
        cargarTodo({ silencioso: true });
      }
    );

    tablasConEventoId.forEach((table) => {
      channel = channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
          filter: `evento_id=eq.${activeEventoId}`,
        },
        () => {
          cargarTodo({ silencioso: true });
        }
      );
    });

    channel.subscribe();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        cargarTodo({ silencioso: true });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      supabase.removeChannel(channel);
    };
  }, [esVistaPublica, activeEventoId, cargarTodo]);

  const handleDataChange = useCallback(async () => {
    await cargarTodo({ silencioso: true });
  }, [cargarTodo]);

  const handleCopiarCodigo = async () => {
    const cod = data.evento?.codigo;
    if (!cod) return;
    try {
      await navigator.clipboard.writeText(cod);
      setCodigoCopiado(true);
      setTimeout(() => setCodigoCopiado(false), 2000);
    } catch {
      window.prompt('Copiá el código familiar:', cod);
    }
  };

  const handleCargarDemoEnEvento = async () => {
    if (
      !window.confirm(
        '¿Agregar datos de ejemplo (invitados, proveedores, menú y tareas) a este evento?'
      )
    ) {
      return;
    }
    setCargandoDemo(true);
    try {
      await cargarDatosDePrueba(activeEventoId);
      setAjustesAbierto(false);
      await cargarTodo({ silencioso: true });
    } catch (err) {
      window.alert(err?.message || 'Error al cargar datos de ejemplo.');
    } finally {
      setCargandoDemo(false);
    }
  };

  const handleSalirDelEvento = () => {
    if (
      window.confirm(
        '¿Desconectar este celular del evento actual? Los datos siguen guardados en la nube para el resto de la familia.'
      )
    ) {
      reiniciarConfiguracion();
      setAjustesAbierto(false);
      setActiveTab('dashboard');
      setSessionVersion((v) => v + 1);
    }
  };

  // Cálculos derivados
  const mesasConOcupacion = useMemo(
    () => calcularMesasConOcupacion(data.mesas, data.familias),
    [data.mesas, data.familias]
  );

  const diasRestantes = useMemo(() => {
    if (!data.evento?.fecha) return 0;
    const fechaEvento = new Date(`${data.evento.fecha}T00:00:00`);
    const diff = Math.ceil((fechaEvento - hoyBase) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  }, [data.evento, hoyBase]);

  // Vista pública general (URL base / o /invitacion)
  if (esVistaPublica) {
    return <InvitacionPublicaView />;
  }

  // Si todavía no hay perfil o evento activo en sesión, mostrar Onboarding
  if (!perfil || !activeEventoId) {
    return (
      <Onboarding
        onComplete={() => {
          setActiveTab('dashboard');
          setSessionVersion((v) => v + 1);
        }}
      />
    );
  }

  // Pantalla de carga inicial desde Supabase
  if (cargandoInicial && !data.evento) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: `radial-gradient(circle at top, #1b2238 0%, ${hpTheme.colors.bgPrimary} 60%)`,
          color: hpTheme.colors.goldLight,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          padding: '24px',
        }}
      >
        <Loader2 size={32} color={hpTheme.colors.gold} style={{ animation: 'spin 1s linear infinite' }} />
        <p style={{ fontFamily: hpTheme.fonts.heading, fontSize: '1.05rem' }}>
          Sincronizando el Gran Comedor...
        </p>
      </div>
    );
  }

  const todosInvitados = data.familias.flatMap((f) => f.invitados);
  const totalInvitados = todosInvitados.length;
  const confirmados = todosInvitados.filter((i) => i.confirmado).length;
  const pendientes = totalInvitados - confirmados;

  const totalPresupuesto = Number(data.evento?.presupuesto_total || 0);
  const totalPagado = data.proveedores.reduce((acc, p) => acc + Number(p.pagado || 0), 0);
  const saldoPendiente = Math.max(totalPresupuesto - totalPagado, 0);
  const porcentajePagado =
    totalPresupuesto > 0 ? Math.min(Math.round((totalPagado / totalPresupuesto) * 100), 100) : 0;

  const tareasPendientes = data.tareas.filter((t) => !t.completada);

  const cardStyle = {
    backgroundColor: hpTheme.colors.bgCard,
    border: `1px solid ${hpTheme.colors.borderGold}`,
    borderRadius: '14px',
    padding: '16px',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: `radial-gradient(circle at top, #1b2238 0%, ${hpTheme.colors.bgPrimary} 55%)`,
        color: hpTheme.colors.textPrimary,
        paddingBottom: '88px',
      }}
    >
      {/* Header */}
      <header
        style={{
          borderBottom: `1px solid ${hpTheme.colors.borderGold}`,
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          backdropFilter: 'blur(8px)',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            maxWidth: '960px',
            margin: '0 auto',
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h1
                style={{
                  fontFamily: hpTheme.fonts.heading,
                  color: hpTheme.colors.gold,
                  fontSize: '1.22rem',
                  letterSpacing: '0.04em',
                }}
              >
                Mis 15 · {data.evento?.nombre_quinceanera || 'Evento'}
              </h1>
              {data.evento?.codigo && (
                <button
                  type="button"
                  onClick={handleCopiarCodigo}
                  title="Tocar para copiar el código familiar"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: 'rgba(212, 175, 55, 0.14)',
                    color: hpTheme.colors.goldLight,
                    border: `1px solid ${hpTheme.colors.borderGold}`,
                    borderRadius: '999px',
                    padding: '2px 9px',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                  }}
                >
                  {codigoCopiado ? <Check size={11} /> : <Copy size={11} />}
                  {codigoCopiado ? 'Copiado' : data.evento.codigo}
                </button>
              )}
            </div>
            <p style={{ color: hpTheme.colors.textMuted, fontSize: '0.76rem', marginTop: '2px' }}>
              {data.evento?.salon || 'El Gran Comedor'} · {perfil.nombre} ({perfil.rol})
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <InstallAppButton label="Instalar app" />

            <button
              type="button"
              onClick={() => cargarTodo({ silencioso: true })}
              title="Actualizar datos desde la nube"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'transparent',
                color: hpTheme.colors.goldLight,
                border: `1px solid ${hpTheme.colors.borderGold}`,
                borderRadius: '10px',
                padding: '7px 9px',
              }}
            >
              <RefreshCw
                size={14}
                style={sincronizando ? { animation: 'spin 1s linear infinite' } : undefined}
              />
            </button>

            <button
              onClick={() => setAjustesAbierto(true)}
              title="Ajustes y código familiar"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: 'transparent',
                color: hpTheme.colors.goldLight,
                border: `1px solid ${hpTheme.colors.borderGold}`,
                borderRadius: '10px',
                padding: '7px 11px',
                fontSize: '0.78rem',
              }}
            >
              <Settings size={14} />
              Ajustes
            </button>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '18px 16px' }}>
        {activeTab === 'dashboard' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Banner cuenta regresiva */}
            <section
              style={{
                ...cardStyle,
                background: `linear-gradient(135deg, ${hpTheme.colors.gryffindor.main} 0%, #1E2233 65%)`,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '14px',
              }}
            >
              <div>
                <p
                  style={{
                    color: hpTheme.colors.goldLight,
                    fontSize: '0.8rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    marginBottom: '4px',
                  }}
                >
                  Cuenta regresiva al Gran Día
                </p>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                  <span
                    style={{
                      fontFamily: hpTheme.fonts.heading,
                      fontSize: '2.4rem',
                      color: hpTheme.colors.gold,
                      fontWeight: 700,
                      lineHeight: 1,
                    }}
                  >
                    {diasRestantes}
                  </span>
                  <span style={{ color: hpTheme.colors.textSecondary, fontSize: '0.95rem' }}>
                    días para la fiesta
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: hpTheme.colors.goldLight }}>
                  <CalendarDays size={18} />
                  <span style={{ fontSize: '0.9rem' }}>
                    {data.evento?.fecha || 'A confirmar'} ·{' '}
                    {data.evento?.hora && data.evento.hora !== '21:00' ? data.evento.hora : '22:00'}{' '}
                    hs
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => setActiveTab('puerta')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: 'rgba(15, 23, 42, 0.55)',
                      color: hpTheme.colors.goldLight,
                      border: `1px solid ${hpTheme.colors.borderGold}`,
                      borderRadius: '9px',
                      padding: '6px 11px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                    }}
                  >
                    <Printer size={14} />
                    Lista de puerta
                  </button>

                  <button
                    onClick={() => setActiveTab('tarjeta')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: 'rgba(212, 175, 55, 0.16)',
                      color: hpTheme.colors.goldLight,
                      border: `1px solid ${hpTheme.colors.borderGold}`,
                      borderRadius: '9px',
                      padding: '6px 11px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                    }}
                  >
                    <Mail size={14} />
                    Tarjeta &amp; Enlaces
                  </button>
                </div>
              </div>
            </section>

            {/* Tarjetas de resumen */}
            <section
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '14px',
              }}
            >
              {/* Invitados */}
              <div
                onClick={() => setActiveTab('invitados')}
                style={{ ...cardStyle, cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span style={{ color: hpTheme.colors.textMuted, fontSize: '0.85rem' }}>Invitados</span>
                  <Users size={18} color={hpTheme.colors.gold} />
                </div>
                <div style={{ fontSize: '1.7rem', fontWeight: 700 }}>{totalInvitados}</div>
                <div style={{ display: 'flex', gap: '10px', marginTop: '8px', fontSize: '0.8rem' }}>
                  <span style={{ color: hpTheme.colors.slytherin.text }}>✓ {confirmados} conf.</span>
                  <span style={{ color: hpTheme.colors.hufflepuff.text }}>• {pendientes} pend.</span>
                </div>
              </div>

              {/* Presupuesto y Pagos */}
              <div
                onClick={() => setActiveTab('pagos')}
                style={{ ...cardStyle, cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span style={{ color: hpTheme.colors.textMuted, fontSize: '0.85rem' }}>Pagado</span>
                  <Wallet size={18} color={hpTheme.colors.gold} />
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{formatARS(totalPagado)}</div>
                <div
                  style={{
                    height: '6px',
                    backgroundColor: '#0f172a',
                    borderRadius: '999px',
                    marginTop: '10px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${porcentajePagado}%`,
                      height: '100%',
                      backgroundColor: hpTheme.colors.gold,
                    }}
                  />
                </div>
                <p style={{ color: hpTheme.colors.textMuted, fontSize: '0.78rem', marginTop: '6px' }}>
                  Faltan {formatARS(saldoPendiente)} ({porcentajePagado}%)
                </p>
              </div>

              {/* Mesas */}
              <div
                onClick={() => setActiveTab('invitados')}
                style={{ ...cardStyle, cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span style={{ color: hpTheme.colors.textMuted, fontSize: '0.85rem' }}>Mesas mágicas</span>
                  <Armchair size={18} color={hpTheme.colors.gold} />
                </div>
                <div style={{ fontSize: '1.7rem', fontWeight: 700 }}>{mesasConOcupacion.length}</div>
                <p style={{ color: hpTheme.colors.textMuted, fontSize: '0.8rem', marginTop: '8px' }}>
                  {data.familias.length} familias / grupos cargados
                </p>
              </div>
            </section>

            {/* Mesas y Tareas pendientes */}
            <section
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                gap: '14px',
              }}
            >
              {/* Ocupación de Mesas */}
              <div style={cardStyle}>
                <h2
                  style={{
                    fontFamily: hpTheme.fonts.heading,
                    fontSize: '1rem',
                    color: hpTheme.colors.gold,
                    marginBottom: '12px',
                  }}
                >
                  Casas &amp; Mesas
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {mesasConOcupacion.length === 0 ? (
                    <p style={{ color: hpTheme.colors.textMuted, fontSize: '0.88rem' }}>
                      Aún no creaste mesas. Podés agregarlas desde la pestaña Mesas.
                    </p>
                  ) : (
                    mesasConOcupacion.map((mesa) => {
                      const estadoDisp = getEstadoDisponibilidadMesa(mesa);
                      const colorEstado =
                        estadoDisp.tipo === 'excedida'
                          ? hpTheme.colors.gryffindor.text
                          : estadoDisp.tipo === 'completa'
                            ? hpTheme.colors.textSecondary
                            : hpTheme.colors.slytherin.text;

                      return (
                        <div
                          key={mesa.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                            backgroundColor: hpTheme.colors.bgSecondary,
                            borderRadius: '10px',
                            padding: '10px 12px',
                            border: `1px solid ${
                              mesa.excedida ? 'rgba(220, 38, 38, 0.45)' : 'rgba(255,255,255,0.05)'
                            }`,
                          }}
                        >
                          <span style={{ fontSize: '0.88rem', fontWeight: 500 }}>{mesa.nombre}</span>
                          <span style={{ fontSize: '0.78rem', textAlign: 'right' }}>
                            <strong style={{ color: hpTheme.colors.goldLight }}>
                              {mesa.ocupados} / {mesa.capacidad_max}
                            </strong>{' '}
                            · <span style={{ color: colorEstado }}>{estadoDisp.texto}</span>
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Próximas tareas */}
              <div style={cardStyle}>
                <h2
                  style={{
                    fontFamily: hpTheme.fonts.heading,
                    fontSize: '1rem',
                    color: hpTheme.colors.gold,
                    marginBottom: '12px',
                  }}
                >
                  Próximas Tareas ({tareasPendientes.length})
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {tareasPendientes.length === 0 ? (
                    <p style={{ color: hpTheme.colors.textMuted, fontSize: '0.9rem' }}>
                      ¡No hay tareas pendientes!
                    </p>
                  ) : (
                    tareasPendientes.slice(0, 5).map((tarea) => (
                      <div
                        key={tarea.id}
                        style={{
                          backgroundColor: hpTheme.colors.bgSecondary,
                          borderRadius: '10px',
                          padding: '10px 12px',
                          border: '1px solid rgba(255,255,255,0.05)',
                        }}
                      >
                        <p style={{ fontSize: '0.88rem', color: hpTheme.colors.textPrimary }}>
                          {tarea.titulo}
                        </p>
                        {tarea.fecha_limite && (
                          <p
                            style={{
                              fontSize: '0.76rem',
                              color: hpTheme.colors.hufflepuff.text,
                              marginTop: '4px',
                            }}
                          >
                            Límite: {tarea.fecha_limite}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>

            {/* Últimos movimientos familiares (tabla actividad) */}
            <section style={cardStyle}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Activity size={17} color={hpTheme.colors.gold} />
                  <h2
                    style={{
                      fontFamily: hpTheme.fonts.heading,
                      fontSize: '1rem',
                      color: hpTheme.colors.gold,
                    }}
                  >
                    Últimos Movimientos
                  </h2>
                </div>
                <span style={{ fontSize: '0.74rem', color: hpTheme.colors.textMuted }}>
                  En tiempo real
                </span>
              </div>

              {data.actividad.length === 0 ? (
                <p style={{ color: hpTheme.colors.textMuted, fontSize: '0.86rem' }}>
                  Los cambios que haga la familia aparecerán acá al instante.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {data.actividad.slice(0, 8).map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '10px',
                        backgroundColor: hpTheme.colors.bgSecondary,
                        borderRadius: '10px',
                        padding: '9px 12px',
                        border: '1px solid rgba(255,255,255,0.05)',
                      }}
                    >
                      <div style={{ fontSize: '0.83rem', lineHeight: 1.4 }}>
                        <strong style={{ color: hpTheme.colors.goldLight }}>{item.usuario}</strong>{' '}
                        <span style={{ color: hpTheme.colors.textSecondary }}>{item.accion}</span>
                        {item.detalle && (
                          <span style={{ color: hpTheme.colors.textPrimary }}>
                            : {item.detalle}
                          </span>
                        )}
                      </div>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          color: hpTheme.colors.textMuted,
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}
                      >
                        {formatFechaHoraCorta(item.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'invitados' && (
          <InvitadosPage
            familias={data.familias}
            mesas={data.mesas}
            evento={data.evento}
            onDataChange={handleDataChange}
            onAbrirListaPuerta={() => setActiveTab('puerta')}
          />
        )}
        {activeTab === 'puerta' && (
          <ListaPuertaPage
            familias={data.familias}
            mesas={data.mesas}
            evento={data.evento}
            onDataChange={handleDataChange}
            onVolver={() => setActiveTab('invitados')}
          />
        )}
        {activeTab === 'pagos' && (
          <PagosPage
            proveedores={data.proveedores}
            evento={data.evento}
            onDataChange={handleDataChange}
          />
        )}
        {activeTab === 'insumos' && (
          <InsumosPage insumos={data.insumos} onDataChange={handleDataChange} />
        )}
        {activeTab === 'tarjeta' && (
          <TarjetaPage
            evento={data.evento}
            onDataChange={handleDataChange}
          />
        )}
        {activeTab === 'tareas' && (
          <TareasPage tareas={data.tareas} onDataChange={handleDataChange} />
        )}
      </main>

      {/* Modal de Ajustes */}
      {ajustesAbierto && (
        <div
          onClick={() => setAjustesAbierto(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 60,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              ...cardStyle,
              width: '100%',
              maxWidth: '420px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: hpTheme.fonts.heading, color: hpTheme.colors.gold }}>
                Ajustes y Código Familiar
              </h3>
              <button
                type="button"
                onClick={() => setAjustesAbierto(false)}
                style={{ background: 'none', border: 'none', color: hpTheme.colors.textMuted }}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                backgroundColor: hpTheme.colors.bgSecondary,
                borderRadius: '11px',
                padding: '12px',
                border: `1px solid ${hpTheme.colors.borderGold}`,
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(212, 175, 55, 0.16)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: hpTheme.colors.gold,
                  flexShrink: 0,
                }}
              >
                <User size={18} />
              </div>
              <div>
                <p style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                  {perfil.nombre} · {perfil.rol}
                </p>
                <p style={{ fontSize: '0.76rem', color: hpTheme.colors.textMuted }}>
                  15 años de {data.evento?.nombre_quinceanera} ({data.evento?.fecha || 'sin fecha'})
                </p>
              </div>
            </div>

            {/* Código para compartir con la familia */}
            {data.evento?.codigo && (
              <div
                style={{
                  backgroundColor: 'rgba(212, 175, 55, 0.1)',
                  border: `1px solid ${hpTheme.colors.gold}`,
                  borderRadius: '11px',
                  padding: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <div>
                  <p style={{ fontSize: '0.72rem', color: hpTheme.colors.textMuted }}>
                    Código para compartir con la familia:
                  </p>
                  <p
                    style={{
                      fontFamily: hpTheme.fonts.heading,
                      fontSize: '1.2rem',
                      color: hpTheme.colors.goldLight,
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      marginTop: '2px',
                    }}
                  >
                    {data.evento.codigo}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopiarCodigo}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    backgroundColor: hpTheme.colors.gold,
                    color: hpTheme.colors.bgPrimary,
                    border: 'none',
                    borderRadius: '9px',
                    padding: '8px 12px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                  }}
                >
                  {codigoCopiado ? <Check size={14} /> : <Copy size={14} />}
                  {codigoCopiado ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="button"
                disabled={cargandoDemo}
                onClick={handleCargarDemoEnEvento}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: hpTheme.colors.bgSecondary,
                  color: hpTheme.colors.goldLight,
                  border: `1px solid ${hpTheme.colors.borderGold}`,
                  borderRadius: '10px',
                  padding: '11px 14px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  opacity: cargandoDemo ? 0.65 : 1,
                }}
              >
                <RotateCcw size={15} />
                {cargandoDemo ? 'Cargando datos de ejemplo...' : 'Cargar datos de ejemplo (Demo)'}
              </button>

              <button
                type="button"
                onClick={handleSalirDelEvento}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: hpTheme.colors.gryffindor.bg,
                  color: hpTheme.colors.gryffindor.text,
                  border: `1px solid ${hpTheme.colors.gryffindor.light}`,
                  borderRadius: '10px',
                  padding: '11px 14px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                <LogOut size={15} />
                Cambiar de evento / Reiniciar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barra de navegación inferior (mobile-first) */}
      <nav
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.96)',
          borderTop: `1px solid ${hpTheme.colors.borderGold}`,
          backdropFilter: 'blur(10px)',
          zIndex: 30,
        }}
      >
        <div
          style={{
            maxWidth: '960px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-around',
            overflowX: 'auto',
            padding: '8px 6px',
          }}
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                style={{
                  background: 'none',
                  border: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                  minWidth: '52px',
                  color: isActive ? hpTheme.colors.gold : hpTheme.colors.textMuted,
                  fontSize: '0.7rem',
                  fontWeight: isActive ? 600 : 400,
                }}
              >
                <Icon size={20} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
