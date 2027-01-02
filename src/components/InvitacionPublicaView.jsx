import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Loader2,
  MapPin,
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
    border: 'rgba(127, 29, 29, 0.5)',
    bg: 'rgba(127, 29, 29, 0.09)',
    badgeText: '#6B1414',
  },
  slytherin: {
    border: 'rgba(20, 83, 45, 0.5)',
    bg: 'rgba(20, 83, 45, 0.09)',
    badgeText: '#14532D',
  },
  ravenclaw: {
    border: 'rgba(30, 58, 138, 0.5)',
    bg: 'rgba(30, 58, 138, 0.09)',
    badgeText: '#1E3A8A',
  },
  hufflepuff: {
    border: 'rgba(133, 77, 14, 0.52)',
    bg: 'rgba(133, 77, 14, 0.1)',
    badgeText: '#78420A',
  },
  gold: {
    border: 'rgba(153, 122, 21, 0.55)',
    bg: 'rgba(153, 122, 21, 0.11)',
    badgeText: '#6E510F',
  },
};

const SALON_DEFAULT = 'Vallejo Eventos';
const HORA_DEFAULT = '22:00';
const MAPA_UBICACION_URL = 'https://maps.app.goo.gl/TWuWDnJDBv9sQksf9';
const ALIAS_OBSEQUIO = 'Fiore.Forever.09';

const resolverHoraEvento = (hora) => {
  const limpia = String(hora || '').trim();
  if (!limpia || limpia === '21:00' || limpia === '21:00:00') return HORA_DEFAULT;
  return limpia.slice(0, 5);
};

const MENU_LABELS = {
  normal: 'Normal',
  infantil: 'Infantil',
  vegetariano: 'Vegetariano',
  celiaco: 'Celíaco',
};

const capitalizar = (texto = '') => {
  const limpio = String(texto || '').trim();
  if (!limpio) return '';
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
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
  const fechaStr = (evento?.fecha || '').replace(/-/g, '').slice(0, 8);
  if (fechaStr.length !== 8) return null;

  const horaResuelta = resolverHoraEvento(evento?.hora);
  const [hhRaw = '22', mmRaw = '00'] = horaResuelta.split(':');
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

  const quince = capitalizar(evento?.nombre_quinceanera || 'Fiorella');
  const salonIcs =
    evento?.salon && evento.salon.trim().toLowerCase() !== 'el gran comedor'
      ? evento.salon.trim()
      : SALON_DEFAULT;
  const lugar = [salonIcs, evento?.direccion].filter(Boolean).join(' - ') || SALON_DEFAULT;
  const dress = evento?.dress_code || 'Elegante · Toque Mágico opcional';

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

  // Modal RSVP y copiado de alias
  const [rsvpAbierto, setRsvpAbierto] = useState(false);
  const [rsvpIntegrantes, setRsvpIntegrantes] = useState([]);
  const [guardandoRsvp, setGuardandoRsvp] = useState(false);
  const [rsvpExito, setRsvpExito] = useState('');
  const [rsvpError, setRsvpError] = useState('');
  const [aliasCopiado, setAliasCopiado] = useState(false);

  const timerAperturaRef = useRef(null);
  const timerAliasRef = useRef(null);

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
      if (timerAliasRef.current) clearTimeout(timerAliasRef.current);
    };
  }, [familiaId]);

  const familia = datos?.familia || null;
  const evento = datos?.evento || null;
  const mesa = datos?.mesa || null;

  const quinceanera = capitalizar(evento?.nombre_quinceanera || 'Fiorella');
  const inicial = quinceanera.charAt(0).toUpperCase() || 'F';
  const casaKey = detectarCasaKey(mesa);
  const casaEstilo = CASA_ESTILOS_CARTA[casaKey] || CASA_ESTILOS_CARTA.gold;

  const casaMesaTexto = useMemo(() => {
    if (!mesa) return 'Casa asignada: A definir en recepción';
    const casaLabel = (mesa.casaLabel || mesa.nombre || '').toUpperCase();
    const etiquetaMesa = mesa.etiquetaMesa || 'Mesa 1';
    return `Casa asignada: ${casaLabel} · ${etiquetaMesa}`;
  }, [mesa]);

  const fechaTexto = useMemo(() => {
    const larga = formatearFechaLarga(evento?.fecha);
    return capitalizar(larga);
  }, [evento?.fecha]);

  const horaTexto = `${resolverHoraEvento(evento?.hora)} hs`;
  const salonConfigurado = (evento?.salon || '').trim();
  const salonTexto =
    !salonConfigurado || salonConfigurado.toLowerCase() === 'el gran comedor'
      ? SALON_DEFAULT
      : salonConfigurado;
  const dressCodeTexto = evento?.dress_code || 'Elegante · Toque Mágico opcional';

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

  const handleCopiarAlias = async () => {
    try {
      await navigator.clipboard.writeText(ALIAS_OBSEQUIO);
    } catch {
      const area = document.createElement('textarea');
      area.value = ALIAS_OBSEQUIO;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setAliasCopiado(true);
    if (timerAliasRef.current) clearTimeout(timerAliasRef.current);
    timerAliasRef.current = setTimeout(() => setAliasCopiado(false), 2400);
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

  const envelopeWrapperStyle = {
    minHeight: '100vh',
    position: 'relative',
    overflowX: 'hidden',
    background: 'radial-gradient(ellipse at top, #6B3624 0%, #4E2417 52%, #2F150D 100%)',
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
      <div style={envelopeWrapperStyle}>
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
      <div style={envelopeWrapperStyle}>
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

  // ESTADO 1: SOBRE CERRADO / ABRIENDO
  if (faseSobre !== 'abierta') {
    return (
      <div style={envelopeWrapperStyle}>
        {renderParticulas()}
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
                fontSize: '1.38rem',
                fontStyle: 'italic',
                color: hpTheme.colors.goldLight,
                marginTop: '6px',
              }}
            >
              Para: {familia.nombre}
            </p>
          </div>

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

            <div className="hp-envelope-pocket" />

            <div className="hp-envelope-flap">
              <div className="hp-envelope-flap-inner" />
            </div>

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
              fontSize: '1.08rem',
              letterSpacing: '0.06em',
              color: '#F3E5AB',
              opacity: faseSobre === 'abriendo' ? 0 : 0.92,
              transition: 'opacity 0.35s ease',
            }}
          >
            Tocá el sello para abrir
          </p>
        </div>
      </div>
    );
  }

  // ESTADO 2: INVITACIÓN ABIERTA SOBRE /fondo-invitacion.png (9:19.5, max-w 430px)
  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#3A1B11',
        backgroundImage: 'radial-gradient(ellipse at top, #5A2E1F 0%, #3A1B11 60%, #24100A 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        overflowX: 'hidden',
      }}
    >
      {/* Aviso flotante de confirmación RSVP o alias copiado */}
      {(rsvpExito || aliasCopiado) && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '12px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 55,
            width: 'calc(100% - 28px)',
            maxWidth: '400px',
            backgroundColor: aliasCopiado && !rsvpExito ? 'rgba(42, 23, 12, 0.96)' : 'rgba(20, 83, 45, 0.96)',
            border: '1px solid #D4AF37',
            color: '#F8FAFC',
            borderRadius: '12px',
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            fontSize: '0.82rem',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.5)',
          }}
        >
          <span>
            {aliasCopiado
              ? `¡Alias copiado! (${ALIAS_OBSEQUIO})`
              : rsvpExito}
          </span>
          <button
            type="button"
            onClick={() => {
              setRsvpExito('');
              setAliasCopiado(false);
            }}
            aria-label="Cerrar aviso"
            style={{ background: 'none', border: 'none', color: '#F3E5AB', flexShrink: 0 }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Lienzo principal con /fondo-invitacion.png y capas superpuestas */}
      <main className="hp-invitation-canvas hp-letter-card">
        {/* 1. PERGAMINO PRINCIPAL (debajo del sello de lacre) */}
        <section
          aria-label="Invitación principal"
          style={{
            position: 'absolute',
            top: '26.2%',
            left: '16%',
            width: '68%',
            height: '25.2%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '1.35cqw',
            padding: '0 1.5cqw',
          }}
        >
          <p
            style={{
              fontFamily: hpTheme.fonts.heading,
              fontSize: '3.05cqw',
              fontWeight: 700,
              letterSpacing: '0.22em',
              color: '#7F1D1D',
              textTransform: 'uppercase',
              lineHeight: 1.1,
            }}
          >
            MIS 15 AÑOS
          </p>

          <h1
            style={{
              fontFamily: "'Great Vibes', 'Cormorant Garamond', Georgia, serif",
              fontSize: '12.4cqw',
              fontWeight: 400,
              color: '#6E1414',
              lineHeight: 0.94,
              margin: '0.2cqw 0',
              textShadow: '0 1px 0 rgba(255, 250, 235, 0.7)',
            }}
          >
            {quinceanera}
          </h1>

          <p
            style={{
              fontFamily: hpTheme.fonts.heading,
              fontSize: '2.55cqw',
              fontWeight: 700,
              letterSpacing: '0.07em',
              color: '#4B2A18',
              lineHeight: 1.15,
              maxWidth: '94%',
            }}
          >
            Para: {familia.nombre}
          </p>

          <p
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: '3.45cqw',
              fontStyle: 'italic',
              fontWeight: 600,
              color: '#3B2314',
              lineHeight: 1.22,
              maxWidth: '92%',
            }}
          >
            Con gran alegría te invitamos a compartir una noche mágica.
          </p>

          {/* Etiqueta Casa y Mesa desde Supabase */}
          <div
            style={{
              backgroundColor: casaEstilo.bg,
              border: `1px solid ${casaEstilo.border}`,
              borderRadius: '1.6cqw',
              padding: '1cqw 2.4cqw',
              maxWidth: '96%',
            }}
          >
            <p
              style={{
                fontFamily: hpTheme.fonts.heading,
                fontSize: '2.45cqw',
                fontWeight: 700,
                letterSpacing: '0.04em',
                color: casaEstilo.badgeText,
                lineHeight: 1.2,
              }}
            >
              {casaMesaTexto}
            </p>
          </div>

          {/* Fecha, hora y salón desde Supabase */}
          <div
            style={{
              borderTop: '1px solid rgba(153, 122, 21, 0.35)',
              paddingTop: '1.1cqw',
              width: '90%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.35cqw',
            }}
          >
            <p
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '3.4cqw',
                fontWeight: 700,
                color: '#2B1A10',
                lineHeight: 1.15,
              }}
            >
              {fechaTexto}
            </p>
            <p
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '3.05cqw',
                fontWeight: 600,
                color: '#4A2C1A',
                lineHeight: 1.15,
              }}
            >
              {horaTexto} · {salonTexto}
            </p>
          </div>
        </section>

        {/* 2. PAPEL DE FIESTA (centro-izquierda, libre de la lechuza) */}
        <section
          aria-label="Fiesta"
          style={{
            position: 'absolute',
            top: '57.3%',
            left: '17.2%',
            width: '45.2%',
            height: '7.8%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '0.65cqw',
            padding: '0 1cqw',
          }}
        >
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              fontSize: '3.55cqw',
              fontWeight: 700,
              letterSpacing: '0.16em',
              color: '#7F1D1D',
              lineHeight: 1.05,
            }}
          >
            FIESTA
          </h2>

          <p
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: '2.95cqw',
              fontWeight: 700,
              color: '#2B1A10',
              lineHeight: 1.15,
              maxWidth: '100%',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {horaTexto} · {salonTexto}
          </p>

          <a
            href={MAPA_UBICACION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hp-gold-secondary-btn"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.9cqw',
              fontFamily: hpTheme.fonts.heading,
              fontSize: '2.05cqw',
              fontWeight: 700,
              letterSpacing: '0.07em',
              padding: '0.75cqw 2.4cqw',
              borderRadius: '1.2cqw',
              lineHeight: 1.1,
              textDecoration: 'none',
            }}
          >
            <MapPin style={{ width: '2.2cqw', height: '2.2cqw', flexShrink: 0 }} />
            CÓMO LLEGAR
          </a>
        </section>

        {/* 3. TARJETA AMARILLA DE VESTIMENTA (entre íconos de vestimenta y paleta/moño) */}
        <section
          aria-label="Vestimenta"
          style={{
            position: 'absolute',
            top: '70.9%',
            left: '29.8%',
            width: '40.4%',
            height: '3.9%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '0.35cqw',
            padding: '0 1cqw',
          }}
        >
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              fontSize: '2.55cqw',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: '#5C1414',
              lineHeight: 1.05,
            }}
          >
            VESTIMENTA: FORMAL
          </h2>

          <p
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: '2.45cqw',
              fontWeight: 700,
              color: '#3B2314',
              lineHeight: 1.08,
            }}
          >
            {dressCodeTexto}
          </p>
        </section>

        {/* 4. PAPEL DE OBSEQUIO (abajo-centro, entre el moño y la snitch) */}
        <section
          aria-label="Obsequio"
          style={{
            position: 'absolute',
            top: '83.3%',
            left: '29.2%',
            width: '35.2%',
            height: '5.8%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '0.4cqw',
            padding: '0.3cqw 1cqw',
          }}
        >
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              fontSize: '2.15cqw',
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: '#7F1D1D',
              lineHeight: 1,
            }}
          >
            OBSEQUIO
          </h2>

          <p
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: '1.9cqw',
              fontWeight: 700,
              color: '#2B1A10',
              lineHeight: 1.08,
              textWrap: 'balance',
              maxWidth: '98%',
            }}
          >
            Sobre con dinero en efectivo o también transferencia:
          </p>

          <button
            type="button"
            onClick={handleCopiarAlias}
            title="Tocar para copiar alias"
            aria-label={`Copiar alias ${ALIAS_OBSEQUIO}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1cqw',
              backgroundColor: aliasCopiado
                ? 'rgba(20, 83, 45, 0.14)'
                : 'rgba(201, 162, 75, 0.18)',
              border: `1px solid ${
                aliasCopiado ? 'rgba(20, 83, 45, 0.5)' : 'rgba(153, 122, 21, 0.5)'
              }`,
              borderRadius: '999px',
              padding: '0.45cqw 1.4cqw 0.45cqw 1.7cqw',
              maxWidth: '98%',
              lineHeight: 1,
            }}
          >
            <span
              style={{
                fontFamily: hpTheme.fonts.body,
                fontSize: '1.95cqw',
                fontWeight: 700,
                color: aliasCopiado ? '#14532D' : '#5C1414',
                letterSpacing: '0.01em',
                whiteSpace: 'nowrap',
              }}
            >
              {aliasCopiado ? '¡Alias copiado!' : ALIAS_OBSEQUIO}
            </span>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: aliasCopiado ? '#14532D' : '#6E4C14',
                flexShrink: 0,
              }}
            >
              {aliasCopiado ? (
                <Check style={{ width: '2cqw', height: '2cqw' }} />
              ) : (
                <Copy style={{ width: '1.9cqw', height: '1.9cqw' }} />
              )}
            </span>
          </button>
        </section>

        {/* 5. BOTONES INTERACTIVOS REALES EN LA BASE */}
        <section
          aria-label="Acciones de la invitación"
          style={{
            position: 'absolute',
            top: '90.2%',
            bottom: '1.1%',
            left: '6.5%',
            right: '6.5%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '1.6cqw',
          }}
        >
          <button
            type="button"
            onClick={handleAbrirRsvp}
            className="hp-gold-metal-btn"
            style={{
              width: '100%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1.6cqw',
              borderRadius: '1.8cqw',
              padding: '2.1cqw 3cqw',
              fontFamily: hpTheme.fonts.heading,
              fontSize: '3.05cqw',
              fontWeight: 700,
              letterSpacing: '0.08em',
              lineHeight: 1.1,
            }}
          >
            <Check style={{ width: '3.6cqw', height: '3.6cqw', strokeWidth: 2.8, flexShrink: 0 }} />
            {familia.estado === 'confirmado'
              ? `ASISTENCIA CONFIRMADA (${resumenConfirmacion.confirmados}/${resumenConfirmacion.total})`
              : familia.estado === 'no_asiste'
                ? 'ACTUALIZAR ASISTENCIA'
                : 'CONFIRMAR ASISTENCIA'}
          </button>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '2cqw',
            }}
          >
            <a
              href={MAPA_UBICACION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hp-gold-secondary-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '1.1cqw',
                borderRadius: '1.6cqw',
                padding: '1.85cqw 1.4cqw',
                fontFamily: hpTheme.fonts.heading,
                fontSize: '2.3cqw',
                fontWeight: 700,
                letterSpacing: '0.05em',
                lineHeight: 1.1,
                textDecoration: 'none',
              }}
            >
              <MapPin style={{ width: '2.8cqw', height: '2.8cqw', flexShrink: 0 }} />
              CÓMO LLEGAR
            </a>

            <button
              type="button"
              onClick={handleAgendarCalendario}
              className="hp-gold-secondary-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '1.1cqw',
                borderRadius: '1.6cqw',
                padding: '1.85cqw 1.4cqw',
                fontFamily: hpTheme.fonts.heading,
                fontSize: '2.3cqw',
                fontWeight: 700,
                letterSpacing: '0.04em',
                lineHeight: 1.1,
              }}
            >
              <CalendarPlus style={{ width: '2.8cqw', height: '2.8cqw', flexShrink: 0 }} />
              AGENDAR EN CALENDARIO
            </button>
          </div>
        </section>
      </main>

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
