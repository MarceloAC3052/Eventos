import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Crown,
  Loader2,
  MapPin,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import {
  confirmarAsistenciaPublica,
  getInvitacionPublicaPorId,
} from '../services/invitadosService';
import { formatearFechaLarga } from '../services/eventoService';

const PARTICULAS = [
  { top: '8%', left: '12%', size: 4, delay: '0s', duration: '5.5s' },
  { top: '16%', left: '84%', size: 5, delay: '1.1s', duration: '6.2s' },
  { top: '28%', left: '22%', size: 3, delay: '2.4s', duration: '5.8s' },
  { top: '34%', left: '74%', size: 4, delay: '0.6s', duration: '7s' },
  { top: '52%', left: '8%', size: 5, delay: '1.8s', duration: '6.4s' },
  { top: '61%', left: '90%', size: 3, delay: '0.9s', duration: '5.2s' },
  { top: '74%', left: '18%', size: 4, delay: '2.9s', duration: '6.8s' },
  { top: '82%', left: '80%', size: 5, delay: '1.5s', duration: '6s' },
  { top: '90%', left: '44%', size: 3, delay: '0.3s', duration: '5.6s' },
  { top: '12%', left: '52%', size: 3, delay: '2.1s', duration: '6.5s' },
];

const CASA_ESTILOS_CARTA = {
  gryffindor: {
    border: 'rgba(127, 29, 29, 0.45)',
    bg: 'rgba(127, 29, 29, 0.08)',
    accent: '#7F1D1D',
    badgeText: '#6B1414',
  },
  slytherin: {
    border: 'rgba(20, 83, 45, 0.45)',
    bg: 'rgba(20, 83, 45, 0.08)',
    accent: '#14532D',
    badgeText: '#14532D',
  },
  ravenclaw: {
    border: 'rgba(30, 58, 138, 0.45)',
    bg: 'rgba(30, 58, 138, 0.08)',
    accent: '#1E3A8A',
    badgeText: '#1E3A8A',
  },
  hufflepuff: {
    border: 'rgba(133, 77, 14, 0.48)',
    bg: 'rgba(133, 77, 14, 0.09)',
    accent: '#854D0E',
    badgeText: '#78420A',
  },
  gold: {
    border: 'rgba(153, 122, 21, 0.5)',
    bg: 'rgba(153, 122, 21, 0.1)',
    accent: '#8A6914',
    badgeText: '#6E510F',
  },
};

const MENU_LABELS = {
  normal: 'Normal',
  infantil: 'Infantil',
  vegetariano: 'Vegetariano',
  celiaco: 'Celíaco',
};

const detectarCasaKey = (mesa) => {
  if (mesa?.color && CASA_ESTILOS_CARTA[mesa.color]) return mesa.color;
  const texto = (mesa?.nombre || '').toLowerCase();
  if (texto.includes('gryffindor')) return 'gryffindor';
  if (texto.includes('slytherin')) return 'slytherin';
  if (texto.includes('ravenclaw')) return 'ravenclaw';
  if (texto.includes('hufflepuff')) return 'hufflepuff';
  return 'gold';
};

const generarArchivoICS = (evento, familiaNombre) => {
  const fechaStr = (evento?.fecha || '').replace(/-/g, '');
  if (fechaStr.length !== 8) return null;

  const [hhRaw = '21', mmRaw = '00'] = (evento?.hora || '21:00').split(':');
  const hh = hhRaw.padStart(2, '0');
  const mm = mmRaw.padStart(2, '0');

  const inicio = new Date(
    Number(fechaStr.slice(0, 4)),
    Number(fechaStr.slice(4, 6)) - 1,
    Number(fechaStr.slice(6, 8)),
    Number(hh),
    Number(mm)
  );
  const fin = new Date(inicio.getTime() + 5 * 60 * 60 * 1000);

  const fmtLocal = (d) =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(
      2,
      '0'
    )}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;

  const quince = evento?.nombre_quinceanera || 'Fiorella';
  const lugar = [evento?.salon, evento?.direccion].filter(Boolean).join(' - ') || 'Salón del evento';
  const dress = evento?.dress_code || 'Elegante';

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mis 15//Invitacion Oficial//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:mis15-${evento?.id || 'evento'}-${Date.now()}@mis15`,
    `DTSTAMP:${fmtLocal(new Date())}`,
    `DTSTART:${fmtLocal(inicio)}`,
    `DTEND:${fmtLocal(fin)}`,
    `SUMMARY:Mis 15 Años · ${quince}`,
    `LOCATION:${lugar.replace(/[,;]/g, ' ')}`,
    `DESCRIPTION:Invitación para ${familiaNombre}. Código de vestimenta: ${dress}.`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
};

export default function InvitacionPublicaView({ familiaId }) {
  const [cargando, setCargando] = useState(true);
  const [datos, setDatos] = useState(null);
  const [faseSobre, setFaseSobre] = useState('cerrado'); // 'cerrado' | 'abriendo' | 'abierta'

  // Modal / panel RSVP
  const [rsvpAbierto, setRsvpAbierto] = useState(false);
  const [rsvpIntegrantes, setRsvpIntegrantes] = useState([]);
  const [guardandoRsvp, setGuardandoRsvp] = useState(false);
  const [rsvpExito, setRsvpExito] = useState('');
  const [rsvpError, setRsvpError] = useState('');

  const timerAperturaRef = useRef(null);

  useEffect(() => {
    let cancelado = false;
    getInvitacionPublicaPorId(familiaId)
      .then((res) => {
        if (!cancelado) {
          setDatos(res);
          setCargando(false);
        }
      })
      .catch(() => {
        if (!cancelado) {
          setDatos(null);
          setCargando(false);
        }
      });

    return () => {
      cancelado = true;
      if (timerAperturaRef.current) clearTimeout(timerAperturaRef.current);
    };
  }, [familiaId]);

  const familia = datos?.familia || null;
  const evento = datos?.evento || null;
  const mesa = datos?.mesa || null;

  const quinceanera = evento?.nombre_quinceanera || 'Fiorella';
  const inicial = quinceanera.trim().charAt(0).toUpperCase() || 'F';
  const casaKey = detectarCasaKey(mesa);
  const casaEstilo = CASA_ESTILOS_CARTA[casaKey] || CASA_ESTILOS_CARTA.gold;
  const esGranComedor =
    casaKey === 'gold' || (mesa?.nombre || '').toLowerCase().includes('gran comedor');

  const resumenConfirmacion = useMemo(() => {
    const lista = familia?.invitados || [];
    const total = lista.length;
    const confirmados = lista.filter((i) => i.confirmado).length;
    return { total, confirmados };
  }, [familia]);

  const handleAbrirSobre = () => {
    if (faseSobre !== 'cerrado') return;
    setFaseSobre('abriendo');
    timerAperturaRef.current = setTimeout(() => {
      setFaseSobre('abierta');
    }, 820);
  };

  const handleAbrirRsvp = () => {
    const base = (familia?.invitados || []).map((inv) => ({
      ...inv,
      // Al abrir RSVP por primera vez cuando está pendiente, preseleccionamos asistencia para facilitar el 1-toque
      confirmado: familia?.estado === 'pendiente' ? true : Boolean(inv.confirmado),
    }));
    setRsvpIntegrantes(base);
    setRsvpError('');
    setRsvpAbierto(true);
  };

  const handleToggleIntegranteRsvp = (invId) => {
    setRsvpIntegrantes((prev) =>
      prev.map((item) =>
        item.id === invId ? { ...item, confirmado: !item.confirmado } : item
      )
    );
  };

  const handleGuardarRsvp = async (marcarNoAsiste = false) => {
    if (!familia?.id || guardandoRsvp) return;
    setGuardandoRsvp(true);
    setRsvpError('');
    try {
      const listaEnviar = marcarNoAsiste
        ? rsvpIntegrantes.map((i) => ({ ...i, confirmado: false }))
        : rsvpIntegrantes;
      const hayConfirmados = listaEnviar.some((i) => i.confirmado);

      const familiaActualizada = await confirmarAsistenciaPublica(familia.id, {
        integrantes: listaEnviar,
        estado: marcarNoAsiste || !hayConfirmados ? 'no_asiste' : 'confirmado',
      });

      setDatos((prev) => (prev ? { ...prev, familia: familiaActualizada } : prev));
      setRsvpAbierto(false);
      setRsvpExito(
        marcarNoAsiste || !hayConfirmados
          ? 'Registramos tu respuesta. ¡Muchas gracias por avisarnos!'
          : '¡Gracias por confirmar! Te esperamos para celebrar juntos.'
      );
    } catch (err) {
      setRsvpError(err?.message || 'No se pudo guardar la confirmación. Intentá nuevamente.');
    } finally {
      setGuardandoRsvp(false);
    }
  };

  const handleVerUbicacion = () => {
    const query = [evento?.salon, evento?.direccion].filter(Boolean).join(' ').trim();
    if (!query) return;
    window.open(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleAgendarCalendario = () => {
    const ics = generarArchivoICS(evento, familia?.nombre || 'Invitado');
    if (!ics) return;

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mis-15-${quinceanera.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Fondo común azul noche + partículas sutiles
  const wrapperStyle = {
    minHeight: '100vh',
    position: 'relative',
    overflowX: 'hidden',
    background: 'radial-gradient(ellipse at top, #1A2442 0%, #0F172A 55%, #090E1C 100%)',
    color: hpTheme.colors.textPrimary,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '28px 16px',
  };

  const renderParticulas = () => (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 0,
      }}
    >
      {PARTICULAS.map((p, idx) => (
        <span
          key={idx}
          style={{
            position: 'absolute',
            top: p.top,
            left: p.left,
            width: `${p.size}px`,
            height: `${p.size}px`,
            borderRadius: '999px',
            backgroundColor: '#F3E5AB',
            boxShadow: '0 0 12px 3px rgba(212, 175, 55, 0.45)',
            animation: `hpFloatMote ${p.duration} ease-in-out ${p.delay} infinite`,
          }}
        />
      ))}
    </div>
  );

  if (cargando) {
    return (
      <div style={wrapperStyle}>
        {renderParticulas()}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <Loader2
            size={28}
            color={hpTheme.colors.gold}
            style={{ animation: 'spin 1s linear infinite' }}
          />
          <p
            style={{
              fontFamily: hpTheme.fonts.heading,
              color: hpTheme.colors.goldLight,
              fontSize: '0.95rem',
              letterSpacing: '0.08em',
            }}
          >
            Preparando tu carta...
          </p>
        </div>
      </div>
    );
  }

  if (!familia || !evento) {
    return (
      <div style={wrapperStyle}>
        {renderParticulas()}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            width: '100%',
            maxWidth: '400px',
            backgroundColor: hpTheme.colors.bgCard,
            border: `1px solid ${hpTheme.colors.borderGold}`,
            borderRadius: '16px',
            padding: '28px 22px',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              fontFamily: hpTheme.fonts.heading,
              color: hpTheme.colors.gold,
              fontSize: '1.15rem',
              marginBottom: '8px',
            }}
          >
            Invitación no encontrada
          </p>
          <p style={{ fontSize: '0.88rem', color: hpTheme.colors.textSecondary, lineHeight: 1.55 }}>
            Este enlace privado no corresponde a ninguna familia registrada o fue eliminado.
            Consultá con los organizadores para recibir el enlace correcto.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={wrapperStyle}>
      {renderParticulas()}

      {/* ESTADO 1: SOBRE CERRADO / ABRIENDO */}
      {faseSobre !== 'abierta' && (
        <div
          className="hp-envelope-stage"
          style={{
            position: 'relative',
            zIndex: 2,
            width: '100%',
            maxWidth: '420px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '24px',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <p
              style={{
                fontFamily: hpTheme.fonts.heading,
                fontSize: '0.72rem',
                letterSpacing: '0.26em',
                color: hpTheme.colors.gold,
                textTransform: 'uppercase',
              }}
            >
              Invitación Privada
            </p>
            <p
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '1.35rem',
                fontStyle: 'italic',
                color: hpTheme.colors.goldLight,
                marginTop: '6px',
              }}
            >
              Para: {familia.nombre}
            </p>
          </div>

          {/* Sobre elegante con sello de lacre central */}
          <div
            className={`hp-envelope-card ${faseSobre === 'abriendo' ? 'is-opening' : ''}`}
            onClick={handleAbrirSobre}
            role="button"
            tabIndex={0}
            aria-label="Abrir invitación"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleAbrirSobre();
              }
            }}
            style={{ cursor: 'pointer' }}
          >
            {/* Carta crema que se desliza hacia arriba al abrir */}
            <div className="hp-envelope-paper-peek">
              <span
                style={{
                  fontFamily: hpTheme.fonts.heading,
                  fontSize: '0.68rem',
                  letterSpacing: '0.24em',
                  color: '#7A5922',
                }}
              >
                MIS 15 AÑOS
              </span>
              <span
                style={{
                  fontFamily: "'Great Vibes', Georgia, serif",
                  fontSize: '2.3rem',
                  color: '#5B1A1A',
                  marginTop: '2px',
                }}
              >
                {quinceanera}
              </span>
            </div>

            {/* Bolsillo inferior del sobre */}
            <div className="hp-envelope-pocket" />

            {/* Solapa triangular superior */}
            <div className="hp-envelope-flap">
              <div className="hp-envelope-flap-inner" />
            </div>

            {/* Sello de lacre en relieve con la inicial */}
            <button
              type="button"
              className="hp-wax-seal-btn"
              onClick={(e) => {
                e.stopPropagation();
                handleAbrirSobre();
              }}
              aria-label={`Abrir sobre tocando el sello ${inicial}`}
            >
              <span
                style={{
                  width: '62px',
                  height: '62px',
                  borderRadius: '999px',
                  border: '1px solid rgba(243, 229, 171, 0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: hpTheme.fonts.heading,
                  fontSize: '2rem',
                  fontWeight: 700,
                  color: '#F3E5AB',
                  textShadow: '0 2px 3px rgba(0, 0, 0, 0.55)',
                }}
              >
                {inicial}
              </span>
            </button>
          </div>

          <p
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: '1.05rem',
              letterSpacing: '0.06em',
              color: hpTheme.colors.textSecondary,
              opacity: faseSobre === 'abriendo' ? 0 : 0.9,
              transition: 'opacity 0.35s ease',
            }}
          >
            Tocá el sello para abrir
          </p>
        </div>
      )}

      {/* ESTADO 2: CARTA DE PERGAMINO ABIERTA */}
      {faseSobre === 'abierta' && (
        <main
          className="hp-letter-card"
          style={{
            position: 'relative',
            zIndex: 2,
            width: '100%',
            maxWidth: '540px',
          }}
        >
          <article
            style={{
              background:
                'radial-gradient(ellipse at top, #FCF5E5 0%, #F4E7CC 55%, #E8D5B0 100%)',
              color: '#2B1E14',
              borderRadius: '14px',
              padding: '10px',
              border: '1.5px solid #C5A044',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6)',
            }}
          >
            {/* Marco interior dorado fino */}
            <div
              style={{
                border: '1px solid rgba(153, 122, 21, 0.55)',
                borderRadius: '9px',
                padding: '30px 22px 26px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '16px',
              }}
            >
              {/* Emblema discreto superior con inicial */}
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '999px',
                  background:
                    'radial-gradient(circle at 32% 28%, #9E2424 0%, #7F1D1D 58%, #4F0F0F 100%)',
                  border: '1.5px solid #B8860B',
                  boxShadow: '0 4px 12px rgba(91, 18, 18, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <span
                  style={{
                    fontFamily: hpTheme.fonts.heading,
                    fontSize: '1.35rem',
                    fontWeight: 700,
                    color: '#F3E5AB',
                  }}
                >
                  {inicial}
                </span>
              </div>

              {/* Encabezado sutil + Nombre destacado */}
              <div>
                <p
                  style={{
                    fontFamily: hpTheme.fonts.heading,
                    fontSize: '0.76rem',
                    letterSpacing: '0.28em',
                    color: '#7A5922',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                  }}
                >
                  MIS 15 AÑOS
                </p>

                <h1
                  style={{
                    fontFamily: "'Great Vibes', 'Cormorant Garamond', Georgia, serif",
                    fontSize: '3.6rem',
                    fontWeight: 400,
                    color: '#4A1818',
                    lineHeight: 1.08,
                    marginTop: '6px',
                  }}
                >
                  {quinceanera}
                </h1>
              </div>

              {/* Ornamento dorado */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  width: '150px',
                }}
              >
                <span
                  style={{
                    flex: 1,
                    height: '1px',
                    background: 'linear-gradient(90deg, transparent, #997A15)',
                  }}
                />
                <Sparkles size={13} color="#997A15" />
                <span
                  style={{
                    flex: 1,
                    height: '1px',
                    background: 'linear-gradient(90deg, #997A15, transparent)',
                  }}
                />
              </div>

              {/* Saludo y frase formal */}
              <div style={{ maxWidth: '410px' }}>
                <p
                  style={{
                    fontFamily: hpTheme.fonts.heading,
                    fontSize: '0.96rem',
                    color: '#3B2314',
                    letterSpacing: '0.06em',
                    marginBottom: '8px',
                  }}
                >
                  PARA: {familia.nombre}
                </p>
                <p
                  style={{
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: '1.22rem',
                    fontStyle: 'italic',
                    color: '#3B2718',
                    lineHeight: 1.5,
                  }}
                >
                  &ldquo;Con gran alegría te invitamos a compartir una noche mágica.&rdquo;
                </p>
              </div>

              {/* Bloque destacado de Casa y Mesa asignada desde Supabase */}
              <div
                style={{
                  width: '100%',
                  backgroundColor: casaEstilo.bg,
                  border: `1px solid ${casaEstilo.border}`,
                  borderRadius: '10px',
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    color: casaEstilo.accent,
                  }}
                >
                  {esGranComedor ? <Crown size={16} /> : <Shield size={16} />}
                  <span
                    style={{
                      fontFamily: hpTheme.fonts.heading,
                      fontSize: '0.92rem',
                      fontWeight: 700,
                      letterSpacing: '0.05em',
                      color: casaEstilo.badgeText,
                    }}
                  >
                    {mesa
                      ? `${(mesa.casaLabel || mesa.nombre).toUpperCase()} · ${mesa.etiquetaMesa || 'Mesa 1'}`
                      : 'Casa y mesa a definir en recepción'}
                  </span>
                </div>

                {familia.invitados?.length > 0 && (
                  <p
                    style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontSize: '0.98rem',
                      color: '#4E3622',
                      lineHeight: 1.4,
                    }}
                  >
                    {familia.invitados.map((inv) => inv.nombre).join(' · ')}
                  </p>
                )}
              </div>

              {/* Datos del evento bien ordenados */}
              <div
                style={{
                  width: '100%',
                  borderTop: '1px solid rgba(153, 122, 21, 0.35)',
                  borderBottom: '1px solid rgba(153, 122, 21, 0.35)',
                  padding: '16px 6px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                  gap: '14px',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '9px' }}>
                  <CalendarDays
                    size={16}
                    color="#7F1D1D"
                    style={{ marginTop: '2px', flexShrink: 0 }}
                  />
                  <div>
                    <p
                      style={{
                        fontFamily: hpTheme.fonts.heading,
                        fontSize: '0.67rem',
                        letterSpacing: '0.14em',
                        color: '#7A5922',
                        textTransform: 'uppercase',
                      }}
                    >
                      Fecha
                    </p>
                    <p
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        color: '#2B1E14',
                        textTransform: 'capitalize',
                      }}
                    >
                      {formatearFechaLarga(evento.fecha)}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '9px' }}>
                  <Clock size={16} color="#7F1D1D" style={{ marginTop: '2px', flexShrink: 0 }} />
                  <div>
                    <p
                      style={{
                        fontFamily: hpTheme.fonts.heading,
                        fontSize: '0.67rem',
                        letterSpacing: '0.14em',
                        color: '#7A5922',
                        textTransform: 'uppercase',
                      }}
                    >
                      Hora
                    </p>
                    <p
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        color: '#2B1E14',
                      }}
                    >
                      {evento.hora || '21:00'} hs
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '9px' }}>
                  <MapPin size={16} color="#7F1D1D" style={{ marginTop: '2px', flexShrink: 0 }} />
                  <div>
                    <p
                      style={{
                        fontFamily: hpTheme.fonts.heading,
                        fontSize: '0.67rem',
                        letterSpacing: '0.14em',
                        color: '#7A5922',
                        textTransform: 'uppercase',
                      }}
                    >
                      Lugar
                    </p>
                    <p
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        color: '#2B1E14',
                      }}
                    >
                      {evento.salon || 'A confirmar'}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '9px' }}>
                  <Sparkles
                    size={16}
                    color="#7F1D1D"
                    style={{ marginTop: '2px', flexShrink: 0 }}
                  />
                  <div>
                    <p
                      style={{
                        fontFamily: hpTheme.fonts.heading,
                        fontSize: '0.67rem',
                        letterSpacing: '0.14em',
                        color: '#7A5922',
                        textTransform: 'uppercase',
                      }}
                    >
                      Código de vestimenta
                    </p>
                    <p
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        color: '#2B1E14',
                      }}
                    >
                      {evento.dress_code || 'Elegante'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Estado actual de RSVP si ya respondió */}
              {(rsvpExito || familia.estado === 'confirmado' || familia.estado === 'no_asiste') && (
                <div
                  style={{
                    width: '100%',
                    borderRadius: '9px',
                    padding: '9px 12px',
                    fontSize: '0.82rem',
                    backgroundColor:
                      familia.estado === 'no_asiste'
                        ? 'rgba(127, 29, 29, 0.09)'
                        : 'rgba(20, 83, 45, 0.1)',
                    border:
                      familia.estado === 'no_asiste'
                        ? '1px solid rgba(127, 29, 29, 0.35)'
                        : '1px solid rgba(20, 83, 45, 0.35)',
                    color: familia.estado === 'no_asiste' ? '#7F1D1D' : '#14532D',
                    fontWeight: 600,
                  }}
                >
                  {rsvpExito ||
                    (familia.estado === 'confirmado'
                      ? `Asistencia confirmada (${resumenConfirmacion.confirmados} de ${resumenConfirmacion.total} ${
                          resumenConfirmacion.total === 1 ? 'lugar' : 'lugares'
                        })`
                      : 'Indicaste que no podrás asistir')}
                </div>
              )}

              {/* Botones finos en dorado */}
              <div
                style={{
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '9px',
                  marginTop: '2px',
                }}
              >
                <button
                  type="button"
                  onClick={handleAbrirRsvp}
                  style={{
                    width: '100%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    background: 'linear-gradient(135deg, #B8860B 0%, #D4AF37 55%, #B8860B 100%)',
                    color: '#1E150C',
                    border: '1px solid #997A15',
                    borderRadius: '10px',
                    padding: '12px 16px',
                    fontFamily: hpTheme.fonts.heading,
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    boxShadow: '0 4px 14px rgba(153, 122, 21, 0.28)',
                  }}
                >
                  <Check size={16} />
                  {familia.estado === 'confirmado'
                    ? 'Actualizar asistencia'
                    : 'Confirmar asistencia'}
                </button>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '8px',
                  }}
                >
                  <button
                    type="button"
                    onClick={handleVerUbicacion}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      backgroundColor: 'rgba(255, 250, 240, 0.55)',
                      color: '#5B4016',
                      border: '1px solid rgba(153, 122, 21, 0.65)',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      fontFamily: hpTheme.fonts.heading,
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      letterSpacing: '0.05em',
                    }}
                  >
                    <MapPin size={14} />
                    Ver ubicación
                  </button>

                  <button
                    type="button"
                    onClick={handleAgendarCalendario}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      backgroundColor: 'rgba(255, 250, 240, 0.55)',
                      color: '#5B4016',
                      border: '1px solid rgba(153, 122, 21, 0.65)',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      fontFamily: hpTheme.fonts.heading,
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      letterSpacing: '0.05em',
                    }}
                  >
                    <CalendarPlus size={14} />
                    Agendar en calendario
                  </button>
                </div>
              </div>

              {/* Pie discreto */}
              <p
                style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: '0.9rem',
                  fontStyle: 'italic',
                  color: '#7A5922',
                  marginTop: '4px',
                }}
              >
                Pase personal e intransferible · Válido para {resumenConfirmacion.total}{' '}
                {resumenConfirmacion.total === 1 ? 'persona' : 'personas'}
              </p>
            </div>
          </article>
        </main>
      )}

      {/* Modal RSVP para confirmar asistencia por integrante en Supabase */}
      {rsvpAbierto && (
        <div
          onClick={() => setRsvpAbierto(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(6, 10, 22, 0.82)',
            backdropFilter: 'blur(5px)',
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
              width: '100%',
              maxWidth: '420px',
              backgroundColor: hpTheme.colors.bgCard,
              border: `1px solid ${hpTheme.colors.gold}`,
              borderRadius: '16px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3
                  style={{
                    fontFamily: hpTheme.fonts.heading,
                    color: hpTheme.colors.gold,
                    fontSize: '1.08rem',
                  }}
                >
                  Confirmar asistencia
                </h3>
                <p style={{ fontSize: '0.78rem', color: hpTheme.colors.textMuted }}>
                  {familia.nombre}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRsvpAbierto(false)}
                style={{ background: 'none', border: 'none', color: hpTheme.colors.textMuted }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: '0.83rem', color: hpTheme.colors.textSecondary }}>
              Marcá quiénes asisten a los 15 de {quinceanera}:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {rsvpIntegrantes.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => handleToggleIntegranteRsvp(inv.id)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: hpTheme.colors.bgSecondary,
                    border: `1px solid ${
                      inv.confirmado ? hpTheme.colors.gold : 'rgba(255,255,255,0.08)'
                    }`,
                    borderRadius: '10px',
                    padding: '10px 12px',
                    color: hpTheme.colors.textPrimary,
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                    {inv.confirmado ? (
                      <CheckCircle2 size={18} color={hpTheme.colors.slytherin.text} />
                    ) : (
                      <Circle size={18} color={hpTheme.colors.textMuted} />
                    )}
                    <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{inv.nombre}</span>
                  </div>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      color: hpTheme.colors.goldLight,
                      backgroundColor: 'rgba(212, 175, 55, 0.14)',
                      padding: '2px 8px',
                      borderRadius: '999px',
                    }}
                  >
                    {MENU_LABELS[inv.tipo_menu] || 'Normal'}
                  </span>
                </button>
              ))}
            </div>

            {rsvpError && (
              <p style={{ fontSize: '0.8rem', color: hpTheme.colors.gryffindor.text }}>
                {rsvpError}
              </p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '2px' }}>
              <button
                type="button"
                disabled={guardandoRsvp}
                onClick={() => handleGuardarRsvp(false)}
                style={{
                  backgroundColor: hpTheme.colors.gold,
                  color: hpTheme.colors.bgPrimary,
                  border: 'none',
                  borderRadius: '10px',
                  padding: '11px',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  opacity: guardandoRsvp ? 0.7 : 1,
                }}
              >
                {guardandoRsvp ? 'Guardando...' : 'Guardar confirmación'}
              </button>

              <button
                type="button"
                disabled={guardandoRsvp}
                onClick={() => handleGuardarRsvp(true)}
                style={{
                  backgroundColor: 'transparent',
                  color: hpTheme.colors.gryffindor.text,
                  border: `1px solid rgba(220, 38, 38, 0.35)`,
                  borderRadius: '10px',
                  padding: '9px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                No podremos asistir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
