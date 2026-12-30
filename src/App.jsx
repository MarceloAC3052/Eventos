import { useMemo, useState } from 'react';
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
  Trash2,
} from 'lucide-react';
import { hpTheme } from './theme/harryPotterTheme';
import { cargarDatosDePrueba } from './services/seedService';
import {
  getEvento,
  getPerfil,
  reiniciarConfiguracion,
} from './services/eventoService';
import { getMesasConOcupacion } from './services/mesasService';
import { getFamilias, getInvitados } from './services/invitadosService';
import { getProveedores, getCuotas } from './services/pagosService';
import { getInsumos } from './services/insumosService';
import { getTareas } from './services/tareasService';

import Onboarding from './components/Onboarding';
import InstallAppButton from './components/InstallAppButton';
import PaseMagicoView from './components/PaseMagicoView';
import InvitadosPage from './pages/InvitadosPage';
import MesasPage from './pages/MesasPage';
import PagosPage from './pages/PagosPage';
import InsumosPage from './pages/InsumosPage';
import TarjetaPage from './pages/TarjetaPage';
import TareasPage from './pages/TareasPage';

const TABS = [
  { id: 'dashboard', label: 'Inicio', icon: Sparkles },
  { id: 'invitados', label: 'Invitados', icon: Users },
  { id: 'mesas', label: 'Mesas', icon: Armchair },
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

function App() {
  const [pasePublico] = useState(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    if (params.get('pase') !== '1') return null;
    return {
      quince: params.get('quince') || '',
      familia: params.get('familia') || 'Invitación General',
      casa: params.get('casa') || 'A definir en recepción',
      cant: Number(params.get('cant') || 0),
      fecha: params.get('fecha') || '',
      hora: params.get('hora') || '',
      salon: params.get('salon') || '',
      direccion: params.get('direccion') || '',
      dressCode: params.get('dressCode') || '',
    };
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [refreshKey, setRefreshKey] = useState(0);
  const [ajustesAbierto, setAjustesAbierto] = useState(false);
  const [hoyBase] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const handleDataChange = () => setRefreshKey((k) => k + 1);

  const data = useMemo(() => {
    void refreshKey;
    const perfil = getPerfil();
    const evento = getEvento();
    const mesas = getMesasConOcupacion();
    const familias = getFamilias();
    const invitados = getInvitados();
    const proveedores = getProveedores();
    const cuotas = getCuotas();
    const insumos = getInsumos();
    const tareas = getTareas();

    return { perfil, evento, mesas, familias, invitados, proveedores, cuotas, insumos, tareas };
  }, [refreshKey]);

  const handleResetSeed = () => {
    if (
      window.confirm(
        '¿Cargar los datos de prueba iniciales? Se reemplazarán los datos actuales.'
      )
    ) {
      cargarDatosDePrueba(true);
      setAjustesAbierto(false);
      setActiveTab('dashboard');
      setRefreshKey((k) => k + 1);
    }
  };

  const handleLoadDemoFromOnboarding = () => {
    cargarDatosDePrueba(true);
    setActiveTab('dashboard');
    setRefreshKey((k) => k + 1);
  };

  const handleReiniciarConfiguracion = () => {
    if (
      window.confirm(
        '¿Reiniciar toda la configuración local? Se borrarán los datos cargados y volverás a la pantalla de bienvenida.'
      )
    ) {
      reiniciarConfiguracion();
      setAjustesAbierto(false);
      setActiveTab('dashboard');
      setRefreshKey((k) => k + 1);
    }
  };

  // Cálculos del Dashboard
  const diasRestantes = useMemo(() => {
    if (!data.evento?.fecha) return 0;
    const fechaEvento = new Date(`${data.evento.fecha}T00:00:00`);
    const diff = Math.ceil((fechaEvento - hoyBase) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  }, [data.evento, hoyBase]);

  // Si la URL incluye ?pase=1, mostrar directamente el Pase Mágico sin Onboarding ni barra inferior
  if (pasePublico) {
    return <PaseMagicoView pase={pasePublico} />;
  }

  // Si todavía no hay perfil o evento configurado, mostrar pantalla de Onboarding
  if (!data.perfil || !data.evento) {
    return (
      <Onboarding
        onComplete={() => {
          setActiveTab('dashboard');
          setRefreshKey((k) => k + 1);
        }}
        onLoadDemo={handleLoadDemoFromOnboarding}
      />
    );
  }

  const totalInvitados = data.invitados.length;
  const confirmados = data.invitados.filter((i) => i.confirmado).length;
  const pendientes = totalInvitados - confirmados;

  const totalPresupuesto = Number(data.evento?.presupuesto_total || 0);
  const totalPagado = data.cuotas
    .filter((c) => c.pagado)
    .reduce((acc, c) => acc + Number(c.monto || 0), 0);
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
            gap: '12px',
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: hpTheme.fonts.heading,
                color: hpTheme.colors.gold,
                fontSize: '1.25rem',
                letterSpacing: '0.04em',
              }}
            >
              Mis 15 · {data.evento?.nombre_quinceanera || 'Evento'}
            </h1>
            <p style={{ color: hpTheme.colors.textMuted, fontSize: '0.78rem', marginTop: '2px' }}>
              {data.evento?.salon || 'El Gran Comedor'} · {data.perfil.nombre} ({data.perfil.rol})
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <InstallAppButton label="Instalar app" />

            <button
              onClick={() => setAjustesAbierto(true)}
              title="Ajustes y configuración"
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
                    {data.evento?.fecha} · {data.evento?.hora} hs
                  </span>
                </div>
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
                  Tarjeta QR &amp; Casa
                </button>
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
                onClick={() => setActiveTab('mesas')}
                style={{ ...cardStyle, cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span style={{ color: hpTheme.colors.textMuted, fontSize: '0.85rem' }}>Mesas mágicas</span>
                  <Armchair size={18} color={hpTheme.colors.gold} />
                </div>
                <div style={{ fontSize: '1.7rem', fontWeight: 700 }}>{data.mesas.length}</div>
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
                  {data.mesas.length === 0 ? (
                    <p style={{ color: hpTheme.colors.textMuted, fontSize: '0.88rem' }}>
                      Aún no creaste mesas. Podés agregarlas desde la pestaña Mesas.
                    </p>
                  ) : (
                    data.mesas.map((mesa) => (
                      <div
                        key={mesa.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          backgroundColor: hpTheme.colors.bgSecondary,
                          borderRadius: '10px',
                          padding: '10px 12px',
                          border: `1px solid ${
                            mesa.excedida ? 'rgba(220, 38, 38, 0.45)' : 'rgba(255,255,255,0.05)'
                          }`,
                        }}
                      >
                        <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{mesa.nombre}</span>
                        <span
                          style={{
                            fontSize: '0.82rem',
                            color: mesa.excedida
                              ? hpTheme.colors.gryffindor.text
                              : hpTheme.colors.goldLight,
                          }}
                        >
                          {mesa.ocupados} / {mesa.capacidad_max} lug.
                        </span>
                      </div>
                    ))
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
          </div>
        )}

        {activeTab === 'invitados' && <InvitadosPage onDataChange={handleDataChange} />}
        {activeTab === 'mesas' && <MesasPage onDataChange={handleDataChange} />}
        {activeTab === 'pagos' && <PagosPage onDataChange={handleDataChange} />}
        {activeTab === 'insumos' && <InsumosPage onDataChange={handleDataChange} />}
        {activeTab === 'tarjeta' && <TarjetaPage onDataChange={handleDataChange} />}
        {activeTab === 'tareas' && <TareasPage onDataChange={handleDataChange} />}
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
              maxWidth: '410px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: hpTheme.fonts.heading, color: hpTheme.colors.gold }}>
                Ajustes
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
                  {data.perfil.nombre} · {data.perfil.rol}
                </p>
                <p style={{ fontSize: '0.76rem', color: hpTheme.colors.textMuted }}>
                  15 años de {data.evento.nombre_quinceanera} ({data.evento.fecha || 'sin fecha'})
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="button"
                onClick={handleResetSeed}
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
                }}
              >
                <RotateCcw size={15} />
                Cargar datos de prueba (Demo)
              </button>

              <button
                type="button"
                onClick={handleReiniciarConfiguracion}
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
                <Trash2 size={15} />
                Reiniciar configuración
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
