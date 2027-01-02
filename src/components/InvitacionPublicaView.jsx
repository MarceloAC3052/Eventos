import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import { formatearFechaLarga } from '../services/eventoService';
import {
  confirmarAsistenciaGrupoPublico,
  getFamiliasPublicasParaRsvp,
} from '../services/invitadosService';

const EVENTO_PUBLICO = {
  quinceanera: 'Fiorella',
  fechaISO: '2027-03-06',
  hora: '22:00',
  salon: 'Vallejo Eventos',
  dressCode: 'Elegante · Toque Mágico opcional',
  mapaUrl: 'https://maps.app.goo.gl/TWuWDnJDBv9sQksf9',
  aliasObsequio: 'Fiore.Forever09',
};

const normalizarTextoBusqueda = (texto = '') =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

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

const capitalizar = (texto = '') => {
  const limpio = String(texto || '').trim();
  if (!limpio) return '';
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
};

const generarArchivoICS = () => {
  const fechaStr = EVENTO_PUBLICO.fechaISO.replace(/-/g, '');
  const [hhRaw = '22', mmRaw = '00'] = EVENTO_PUBLICO.hora.split(':');
  const inicio = new Date(
    Number(fechaStr.slice(0, 4)),
    Number(fechaStr.slice(4, 6)) - 1,
    Number(fechaStr.slice(6, 8)),
    Number(hhRaw),
    Number(mmRaw)
  );
  const fin = new Date(inicio.getTime() + 6 * 60 * 60 * 1000);

  const fmtLocal = (d) =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(
      2,
      '0'
    )}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mis 15//Invitacion Oficial//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:mis15-fiorella-20270306@mis15`,
    `DTSTAMP:${fmtLocal(new Date())}`,
    `DTSTART:${fmtLocal(inicio)}`,
    `DTEND:${fmtLocal(fin)}`,
    `SUMMARY:Mis 15 Años · ${EVENTO_PUBLICO.quinceanera}`,
    `LOCATION:${EVENTO_PUBLICO.salon}`,
    `DESCRIPTION:Te invitamos a celebrar los 15 años de ${EVENTO_PUBLICO.quinceanera}. Código de vestimenta: ${EVENTO_PUBLICO.dressCode}. Ubicación: ${EVENTO_PUBLICO.mapaUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
};

export default function InvitacionPublicaView() {
  const [faseSobre, setFaseSobre] = useState('cerrado'); // 'cerrado' | 'abriendo' | 'abierta'

  // Modal de confirmación directa en Supabase (UPDATE sin WhatsApp)
  const [rsvpAbierto, setRsvpAbierto] = useState(false);
  const [familiasRsvp, setFamiliasRsvp] = useState([]);
  const [cargandoFamilias, setCargandoFamilias] = useState(false);
  const [busquedaFamilia, setBusquedaFamilia] = useState('');
  const [familiaSeleccionadaId, setFamiliaSeleccionadaId] = useState('');
  const [asiste, setAsiste] = useState(true);
  const [aclaracion, setAclaracion] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [rsvpError, setRsvpError] = useState('');
  const [rsvpConfirmado, setRsvpConfirmado] = useState(null); // { nombre, asiste }
  const [aliasCopiado, setAliasCopiado] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const audioRef = useRef(null);
  const userMutedRef = useRef(false);
  const timerAperturaRef = useRef(null);
  const timerAliasRef = useRef(null);

  const reproducirMusicaDirecto = () => {
    const audio = audioRef.current;
    if (!audio || userMutedRef.current) return;
    audio.muted = false;
    audio.volume = 0.4;
    audio.loop = true;
    if (!audio.paused) {
      setIsMuted(false);
      return;
    }
    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsMuted(false);
          })
          .catch(() => {
            // Bloqueado hasta el primer toque del invitado
          });
      } else {
        setIsMuted(false);
      }
    } catch {
      // Silencioso en caso de bloqueo de autoplay
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.muted = false;
      audio.volume = 0.4;
      audio.loop = true;
      try {
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Autoplay bloqueado por el navegador móvil; arrancará en el primer toque
          });
        }
      } catch {
        // Silencioso para evitar errores en consola
      }
    }

    const handlePrimerToque = (event) => {
      if (userMutedRef.current) return;
      if (event?.target?.closest?.('[data-audio-toggle="true"]')) return;
      const currentAudio = audioRef.current;
      if (!currentAudio || !currentAudio.paused) return;
      currentAudio.muted = false;
      currentAudio.volume = 0.4;
      currentAudio.loop = true;
      try {
        const p = currentAudio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => setIsMuted(false)).catch(() => {});
        } else {
          setIsMuted(false);
        }
      } catch {
        // Silencioso
      }
    };

    window.addEventListener('pointerdown', handlePrimerToque, { once: true });
    window.addEventListener('touchstart', handlePrimerToque, { once: true });

    return () => {
      window.removeEventListener('pointerdown', handlePrimerToque);
      window.removeEventListener('touchstart', handlePrimerToque);
      if (timerAperturaRef.current) clearTimeout(timerAperturaRef.current);
      if (timerAliasRef.current) clearTimeout(timerAliasRef.current);
      if (audio) {
        audio.pause();
      }
    };
  }, []);

  const handleToggleMusica = (e) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;

    if (!isMuted && !audio.paused) {
      userMutedRef.current = true;
      audio.muted = true;
      audio.pause();
      setIsMuted(true);
    } else {
      userMutedRef.current = false;
      audio.muted = false;
      audio.volume = 0.4;
      audio.loop = true;
      setIsMuted(false);
      try {
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      } catch {
        // Silencioso
      }
    }
  };

  const quinceanera = EVENTO_PUBLICO.quinceanera;
  const inicial = quinceanera.charAt(0).toUpperCase();
  const fechaTexto = capitalizar(formatearFechaLarga(EVENTO_PUBLICO.fechaISO));
  const horaTexto = `${EVENTO_PUBLICO.hora} hs`;
  const salonTexto = EVENTO_PUBLICO.salon;
  const dressCodeTexto = EVENTO_PUBLICO.dressCode;

  const handleAbrirSobre = () => {
    // Llamada directa y sincrónica dentro del onClick para cumplir con Safari iOS y Chrome Android
    reproducirMusicaDirecto();
    if (faseSobre !== 'cerrado') return;
    setFaseSobre('abriendo');
    timerAperturaRef.current = setTimeout(() => {
      setFaseSobre('abierta');
    }, 820);
  };

  const familiaSeleccionada = useMemo(
    () => familiasRsvp.find((f) => f.id === familiaSeleccionadaId) || null,
    [familiasRsvp, familiaSeleccionadaId]
  );

  const terminoNormalizado = useMemo(
    () => normalizarTextoBusqueda(busquedaFamilia),
    [busquedaFamilia]
  );

  const sugerenciasFamilias = useMemo(() => {
    if (terminoNormalizado.length < 2 || familiaSeleccionada) return [];
    return familiasRsvp.filter((fam) => {
      if (normalizarTextoBusqueda(fam.nombre).includes(terminoNormalizado)) {
        return true;
      }
      return (fam.integrantesNombres || []).some((n) =>
        normalizarTextoBusqueda(n).includes(terminoNormalizado)
      );
    });
  }, [familiasRsvp, terminoNormalizado, familiaSeleccionada]);

  const cargarFamiliasParaRsvp = async () => {
    setCargandoFamilias(true);
    setRsvpError('');
    try {
      const lista = await getFamiliasPublicasParaRsvp();
      setFamiliasRsvp(lista);
    } catch (err) {
      setRsvpError(err?.message || 'No se pudo cargar el listado de familias.');
    } finally {
      setCargandoFamilias(false);
    }
  };

  const handleAbrirRsvp = () => {
    setRsvpError('');
    setRsvpConfirmado(null);
    setBusquedaFamilia('');
    setFamiliaSeleccionadaId('');
    setAclaracion('');
    setAsiste(true);
    setRsvpAbierto(true);
    cargarFamiliasParaRsvp();
  };

  const handleCerrarRsvp = () => {
    if (enviando) return;
    setRsvpAbierto(false);
    setRsvpConfirmado(null);
  };

  const handleSeleccionarFamilia = (fam) => {
    const yaRespondio = fam.estado === 'confirmado' || fam.confirmado || fam.estado === 'no_asiste';
    if (yaRespondio) return;
    setFamiliaSeleccionadaId(fam.id);
    setBusquedaFamilia(fam.nombre);
    setRsvpError('');
  };

  const handleEnviarConfirmacion = async (e) => {
    e.preventDefault();
    if (enviando) return;

    if (!familiaSeleccionada) {
      setRsvpError('Buscá y seleccioná tu familia de la lista para continuar.');
      return;
    }

    const yaRespondio =
      familiaSeleccionada.estado === 'confirmado' ||
      familiaSeleccionada.confirmado ||
      familiaSeleccionada.estado === 'no_asiste';
    if (yaRespondio) {
      setRsvpError('Esta familia ya registró su respuesta anteriormente.');
      return;
    }

    setEnviando(true);
    setRsvpError('');

    try {
      const familiaActualizada = await confirmarAsistenciaGrupoPublico(familiaSeleccionada.id, {
        asiste,
        aclaracion,
      });

      setFamiliasRsvp((prev) =>
        prev.map((item) =>
          item.id === familiaActualizada.id
            ? { ...item, ...familiaActualizada }
            : item
        )
      );

      setRsvpConfirmado({
        nombre: familiaActualizada.nombre,
        asiste,
      });
    } catch (err) {
      setRsvpError(err?.message || 'No se pudo guardar la confirmación. Intentá nuevamente.');
    } finally {
      setEnviando(false);
    }
  };

  const handleCopiarAlias = async () => {
    try {
      await navigator.clipboard.writeText(EVENTO_PUBLICO.aliasObsequio);
    } catch {
      const area = document.createElement('textarea');
      area.value = EVENTO_PUBLICO.aliasObsequio;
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
    const ics = generarArchivoICS();
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mis-15-${quinceanera.toLowerCase()}.ics`;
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

  const audioElement = (
    <audio
      ref={audioRef}
      src="/musica.mp3"
      loop
      preload="auto"
      playsInline
      onPlay={() => setIsMuted(false)}
    />
  );

  // Render único para mantener montado el elemento <audio> al abrir el sobre
  return (
    <>
      {audioElement}

      {/* Botón flotante discreto para pausar / reactivar la música */}
      <button
        type="button"
        data-audio-toggle="true"
        onClick={handleToggleMusica}
        aria-label={!isMuted ? 'Pausar música de fondo' : 'Activar música de fondo'}
        title={!isMuted ? 'Silenciar música' : 'Activar música'}
        style={{
          position: 'fixed',
          top: '14px',
          right: '14px',
          zIndex: 52,
          width: '42px',
          height: '42px',
          borderRadius: '999px',
          backgroundColor: 'rgba(38, 18, 11, 0.82)',
          backdropFilter: 'blur(6px)',
          border: '1px solid rgba(212, 175, 55, 0.65)',
          color: !isMuted ? '#F3E5AB' : 'rgba(243, 229, 171, 0.55)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)',
        }}
      >
        {!isMuted ? <Volume2 size={19} /> : <VolumeX size={19} />}
      </button>

      {/* ESTADO 1: SOBRE CERRADO / ABRIENDO */}
      {faseSobre !== 'abierta' ? (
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
                Invitación Especial
              </p>
              <p
                style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: '1.42rem',
                  fontStyle: 'italic',
                  color: hpTheme.colors.goldLight,
                  marginTop: '6px',
                }}
              >
                Mis 15 Años · {quinceanera}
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
                fontSize: '1.12rem',
                letterSpacing: '0.05em',
                color: '#F3E5AB',
                textAlign: 'center',
                opacity: faseSobre === 'abriendo' ? 0 : 0.92,
                transition: 'opacity 0.35s ease',
              }}
            >
              Tocá el sobre para abrir la invitación
            </p>
          </div>
        </div>
      ) : (
        /* ESTADO 2: INVITACIÓN ABIERTA SOBRE /fondo-invitacion.png (9:19.5, max-w 430px) */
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
      {/* Aviso flotante de alias copiado */}
      {aliasCopiado && (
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
            backgroundColor: 'rgba(42, 23, 12, 0.96)',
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
          <span>¡Alias copiado! ({EVENTO_PUBLICO.aliasObsequio})</span>
          <button
            type="button"
            onClick={() => setAliasCopiado(false)}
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
            gap: '2.1cqw',
            padding: '0 1.8cqw',
          }}
        >
          <p
            style={{
              fontFamily: hpTheme.fonts.heading,
              fontSize: '3.2cqw',
              fontWeight: 700,
              letterSpacing: '0.24em',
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
              fontSize: '13.6cqw',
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
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: '3.75cqw',
              fontStyle: 'italic',
              fontWeight: 600,
              color: '#3B2314',
              lineHeight: 1.24,
              maxWidth: '90%',
              textWrap: 'balance',
            }}
          >
            Con gran alegría te invitamos a compartir una noche mágica.
          </p>

          {/* Ornamento dorado sutil */}
          <div
            aria-hidden="true"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '2cqw',
              width: '52%',
            }}
          >
            <span
              style={{
                flex: 1,
                height: '1px',
                background: 'linear-gradient(90deg, transparent, rgba(153, 122, 21, 0.75))',
              }}
            />
            <Sparkles style={{ width: '2.6cqw', height: '2.6cqw', color: '#997A15' }} />
            <span
              style={{
                flex: 1,
                height: '1px',
                background: 'linear-gradient(90deg, rgba(153, 122, 21, 0.75), transparent)',
              }}
            />
          </div>

          {/* Fecha, hora y salón */}
          <div
            style={{
              width: '92%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.55cqw',
            }}
          >
            <p
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '3.75cqw',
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
                fontSize: '3.3cqw',
                fontWeight: 600,
                color: '#4A2C1A',
                lineHeight: 1.15,
              }}
            >
              {horaTexto} · {salonTexto}
            </p>
          </div>
        </section>

        {/* 2. PAPEL DE FIESTA (centro-izquierda, sin repetir hora ni salón) */}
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
            gap: '0.75cqw',
            padding: '0 1cqw',
          }}
        >
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              fontSize: '3.65cqw',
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
              fontSize: '3.05cqw',
              fontStyle: 'italic',
              fontWeight: 600,
              color: '#3B2314',
              lineHeight: 1.1,
            }}
          >
            Recepción y cena
          </p>

          <a
            href={EVENTO_PUBLICO.mapaUrl}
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
            VER UBICACIÓN
          </a>
        </section>

        {/* 3. TARJETA AMARILLA DE VESTIMENTA (entre íconos de vestimenta y el moño) */}
        <section
          aria-label="Vestimenta"
          style={{
            position: 'absolute',
            top: '71.0%',
            left: '29.8%',
            width: '40.4%',
            height: '5.4%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '0.6cqw',
            padding: '0 1.2cqw',
          }}
        >
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              fontSize: '2.75cqw',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: '#5C1414',
              lineHeight: 1.08,
            }}
          >
            VESTIMENTA: FORMAL
          </h2>

          <p
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: '2.65cqw',
              fontWeight: 700,
              color: '#3B2314',
              lineHeight: 1.12,
            }}
          >
            {dressCodeTexto}
          </p>
        </section>

        {/* 4. PAPEL DE OBSEQUIO (abajo-centro, aprovechando el papel completo hasta 96.5%) */}
        <section
          aria-label="Obsequio"
          style={{
            position: 'absolute',
            top: '83.6%',
            left: '30.5%',
            width: '39.0%',
            height: '12.6%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '1.1cqw',
            padding: '0.8cqw 1.2cqw',
          }}
        >
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              fontSize: '3.05cqw',
              fontWeight: 700,
              letterSpacing: '0.14em',
              color: '#7F1D1D',
              lineHeight: 1.05,
            }}
          >
            OBSEQUIO
          </h2>

          <p
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: '2.85cqw',
              fontWeight: 700,
              color: '#2B1A10',
              lineHeight: 1.16,
              textWrap: 'balance',
              maxWidth: '96%',
            }}
          >
            Sobre con dinero en efectivo o también transferencia:
          </p>

          <button
            type="button"
            onClick={handleCopiarAlias}
            title="Tocar para copiar alias"
            aria-label={`Copiar alias ${EVENTO_PUBLICO.aliasObsequio}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1.2cqw',
              backgroundColor: aliasCopiado
                ? 'rgba(20, 83, 45, 0.14)'
                : 'rgba(201, 162, 75, 0.2)',
              border: `1px solid ${
                aliasCopiado ? 'rgba(20, 83, 45, 0.5)' : 'rgba(153, 122, 21, 0.55)'
              }`,
              borderRadius: '999px',
              padding: '0.85cqw 2.2cqw 0.85cqw 2.5cqw',
              maxWidth: '98%',
              lineHeight: 1,
            }}
          >
            <span
              style={{
                fontFamily: hpTheme.fonts.body,
                fontSize: '2.55cqw',
                fontWeight: 700,
                color: aliasCopiado ? '#14532D' : '#5C1414',
                letterSpacing: '0.01em',
                whiteSpace: 'nowrap',
              }}
            >
              {aliasCopiado ? '¡Alias copiado!' : EVENTO_PUBLICO.aliasObsequio}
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
                <Check style={{ width: '2.5cqw', height: '2.5cqw' }} />
              ) : (
                <Copy style={{ width: '2.35cqw', height: '2.35cqw' }} />
              )}
            </span>
          </button>
        </section>
      </main>

      {/* 5. BOTONES INTERACTIVOS REALES EN LA BASE (sin tapar el papel de Obsequio) */}
      <section
        aria-label="Acciones de la invitación"
        style={{
          width: '100%',
          maxWidth: '430px',
          margin: '0 auto',
          padding: '14px 20px 26px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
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
            gap: '8px',
            borderRadius: '10px',
            padding: '12px 16px',
            fontFamily: hpTheme.fonts.heading,
            fontSize: '0.88rem',
            fontWeight: 700,
            letterSpacing: '0.08em',
            lineHeight: 1.15,
          }}
        >
          <Check size={17} strokeWidth={2.8} style={{ flexShrink: 0 }} />
          CONFIRMAR ASISTENCIA
        </button>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '9px',
          }}
        >
          <a
            href={EVENTO_PUBLICO.mapaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hp-gold-secondary-btn"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              borderRadius: '9px',
              padding: '11px 10px',
              fontFamily: hpTheme.fonts.heading,
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.05em',
              lineHeight: 1.15,
              textDecoration: 'none',
            }}
          >
            <MapPin size={14} style={{ flexShrink: 0 }} />
            VER UBICACIÓN
          </a>

          <button
            type="button"
            onClick={handleAgendarCalendario}
            className="hp-gold-secondary-btn"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              borderRadius: '9px',
              padding: '11px 10px',
              fontFamily: hpTheme.fonts.heading,
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.04em',
              lineHeight: 1.15,
            }}
          >
            <CalendarPlus size={14} style={{ flexShrink: 0 }} />
            AGENDAR EN CALENDARIO
          </button>
        </div>
      </section>

      {/* Modal para confirmar asistencia directo en Supabase (sin WhatsApp) */}
      {rsvpAbierto && (
        <div
          onClick={handleCerrarRsvp}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(18, 9, 5, 0.84)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 60,
          }}
        >
          {rsvpConfirmado ? (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '400px',
                backgroundColor: hpTheme.colors.bgCard,
                border: `1.5px solid ${hpTheme.colors.gold}`,
                borderRadius: '16px',
                padding: '26px 22px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '12px',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.65)',
              }}
            >
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(212, 175, 55, 0.16)',
                  border: `1px solid ${hpTheme.colors.gold}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CheckCircle2 size={28} color={hpTheme.colors.gold} />
              </div>

              <h3
                style={{
                  fontFamily: hpTheme.fonts.heading,
                  color: hpTheme.colors.gold,
                  fontSize: '1.15rem',
                  lineHeight: 1.25,
                }}
              >
                {rsvpConfirmado.asiste
                  ? '¡Gracias! Asistencia registrada'
                  : 'Respuesta registrada'}
              </h3>

              <p
                style={{
                  fontSize: '0.9rem',
                  color: hpTheme.colors.goldLight,
                  lineHeight: 1.45,
                }}
              >
                ✓ Confirmación guardada para <strong>{rsvpConfirmado.nombre}</strong>
              </p>

              <button
                type="button"
                onClick={handleCerrarRsvp}
                className="hp-gold-metal-btn"
                style={{
                  width: '100%',
                  marginTop: '6px',
                  borderRadius: '11px',
                  padding: '11px 16px',
                  fontFamily: hpTheme.fonts.heading,
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                }}
              >
                Cerrar
              </button>
            </div>
          ) : (
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleEnviarConfirmacion}
              style={{
                width: '100%',
                maxWidth: '410px',
                backgroundColor: hpTheme.colors.bgCard,
                border: `1px solid ${hpTheme.colors.gold}`,
                borderRadius: '16px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.65)',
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
                    Mis 15 Años · {quinceanera}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={enviando}
                  onClick={handleCerrarRsvp}
                  aria-label="Cerrar"
                  style={{ background: 'none', border: 'none', color: hpTheme.colors.textMuted }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Selector Asiste / No asiste */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => setAsiste(true)}
                  style={{
                    padding: '10px 8px',
                    borderRadius: '10px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    border: `1px solid ${
                      asiste ? hpTheme.colors.gold : 'rgba(255, 255, 255, 0.12)'
                    }`,
                    backgroundColor: asiste
                      ? 'rgba(212, 175, 55, 0.2)'
                      : hpTheme.colors.bgSecondary,
                    color: asiste ? hpTheme.colors.goldLight : hpTheme.colors.textSecondary,
                  }}
                >
                  ¡Sí, asistimos!
                </button>
                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => setAsiste(false)}
                  style={{
                    padding: '10px 8px',
                    borderRadius: '10px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    border: `1px solid ${
                      !asiste ? hpTheme.colors.gryffindor.light : 'rgba(255, 255, 255, 0.12)'
                    }`,
                    backgroundColor: !asiste
                      ? 'rgba(127, 29, 29, 0.35)'
                      : hpTheme.colors.bgSecondary,
                    color: !asiste ? hpTheme.colors.gryffindor.text : hpTheme.colors.textSecondary,
                  }}
                >
                  No podremos ir
                </button>
              </div>

              {/* Buscador con autocompletado desde Supabase (sin mesa ni casa) */}
              <div style={{ position: 'relative' }}>
                <label
                  htmlFor="rsvp-buscador-familia"
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    color: hpTheme.colors.goldLight,
                    marginBottom: '6px',
                    fontWeight: 600,
                  }}
                >
                  Buscá tu familia o apellido *
                </label>

                <div style={{ position: 'relative' }}>
                  <Search
                    size={16}
                    color={hpTheme.colors.gold}
                    style={{
                      position: 'absolute',
                      left: '11px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    id="rsvp-buscador-familia"
                    type="text"
                    autoComplete="off"
                    disabled={cargandoFamilias || enviando}
                    placeholder={
                      cargandoFamilias
                        ? 'Cargando lista de invitados...'
                        : 'Escribí al menos 2 letras de tu apellido...'
                    }
                    value={busquedaFamilia}
                    onChange={(e) => {
                      setBusquedaFamilia(e.target.value);
                      if (familiaSeleccionadaId) setFamiliaSeleccionadaId('');
                      if (rsvpError) setRsvpError('');
                    }}
                    style={{
                      width: '100%',
                      backgroundColor: hpTheme.colors.bgPrimary,
                      border: `1px solid ${
                        familiaSeleccionada ? hpTheme.colors.gold : hpTheme.colors.borderGold
                      }`,
                      borderRadius: '10px',
                      color: hpTheme.colors.textPrimary,
                      padding: '10px 34px 10px 34px',
                      fontSize: '0.9rem',
                      outline: 'none',
                    }}
                  />
                  {busquedaFamilia && !enviando && (
                    <button
                      type="button"
                      aria-label="Limpiar búsqueda"
                      onClick={() => {
                        setBusquedaFamilia('');
                        setFamiliaSeleccionadaId('');
                        setRsvpError('');
                      }}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: hpTheme.colors.textMuted,
                        display: 'inline-flex',
                        padding: '4px',
                      }}
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                {/* Lista de sugerencias a partir de 2 caracteres */}
                {terminoNormalizado.length >= 2 && !familiaSeleccionada && (
                  <div
                    role="listbox"
                    aria-label="Coincidencias de familias"
                    style={{
                      marginTop: '6px',
                      maxHeight: '185px',
                      overflowY: 'auto',
                      backgroundColor: hpTheme.colors.bgPrimary,
                      border: `1px solid ${hpTheme.colors.borderGold}`,
                      borderRadius: '10px',
                      boxShadow: '0 10px 24px rgba(0, 0, 0, 0.45)',
                    }}
                  >
                    {sugerenciasFamilias.length === 0 ? (
                      <div
                        style={{
                          padding: '10px 12px',
                          fontSize: '0.8rem',
                          color: hpTheme.colors.textMuted,
                        }}
                      >
                        No encontramos coincidencias. Probá con otro apellido o nombre.
                      </div>
                    ) : (
                      sugerenciasFamilias.map((fam) => {
                        const yaConfirmo = fam.estado === 'confirmado' || fam.confirmado;
                        const yaNoAsiste = fam.estado === 'no_asiste';
                        const deshabilitada = yaConfirmo || yaNoAsiste;
                        return (
                          <button
                            key={fam.id}
                            type="button"
                            role="option"
                            aria-selected={false}
                            disabled={deshabilitada}
                            onClick={() => handleSeleccionarFamilia(fam)}
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '8px',
                              padding: '10px 12px',
                              backgroundColor: 'transparent',
                              border: 'none',
                              borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                              color: deshabilitada
                                ? hpTheme.colors.textMuted
                                : hpTheme.colors.textPrimary,
                              fontSize: '0.86rem',
                              textAlign: 'left',
                              cursor: deshabilitada ? 'not-allowed' : 'pointer',
                              opacity: deshabilitada ? 0.65 : 1,
                            }}
                          >
                            <span style={{ fontWeight: deshabilitada ? 500 : 600 }}>
                              {fam.nombre}
                            </span>
                            {yaConfirmo ? (
                              <span
                                style={{
                                  fontSize: '0.72rem',
                                  color: hpTheme.colors.slytherin.text,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                (Ya confirmó ✅)
                              </span>
                            ) : yaNoAsiste ? (
                              <span
                                style={{
                                  fontSize: '0.72rem',
                                  color: hpTheme.colors.textMuted,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                (Ya respondió)
                              </span>
                            ) : null}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}

                {terminoNormalizado.length > 0 &&
                  terminoNormalizado.length < 2 &&
                  !familiaSeleccionada && (
                    <p
                      style={{
                        fontSize: '0.74rem',
                        color: hpTheme.colors.textMuted,
                        marginTop: '5px',
                      }}
                    >
                      Escribí al menos 2 caracteres para ver las opciones.
                    </p>
                  )}
              </div>

              {/* Resumen solo lectura del grupo seleccionado */}
              {familiaSeleccionada && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '9px',
                    backgroundColor: 'rgba(212, 175, 55, 0.1)',
                    border: `1px solid ${hpTheme.colors.borderGold}`,
                    borderRadius: '10px',
                    padding: '10px 12px',
                    fontSize: '0.82rem',
                    color: hpTheme.colors.goldLight,
                    lineHeight: 1.35,
                  }}
                >
                  <Users size={16} color={hpTheme.colors.gold} style={{ flexShrink: 0 }} />
                  <span>
                    Esta confirmación aplica para toda la familia (
                    <strong>
                      {familiaSeleccionada.cantidad}{' '}
                      {familiaSeleccionada.cantidad === 1 ? 'persona' : 'personas'}
                    </strong>
                    ).
                  </span>
                </div>
              )}

              {/* Aclaración opcional */}
              <div>
                <label
                  htmlFor="rsvp-aclaracion"
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    color: hpTheme.colors.textSecondary,
                    marginBottom: '6px',
                  }}
                >
                  Aclaración opcional (menú vegetariano, celíaco, niños, etc.)
                </label>
                <input
                  id="rsvp-aclaracion"
                  type="text"
                  disabled={enviando}
                  placeholder="Opcional"
                  value={aclaracion}
                  onChange={(e) => setAclaracion(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: hpTheme.colors.bgPrimary,
                    border: `1px solid rgba(212, 175, 55, 0.35)`,
                    borderRadius: '10px',
                    color: hpTheme.colors.textPrimary,
                    padding: '9px 12px',
                    fontSize: '0.86rem',
                    outline: 'none',
                  }}
                />
              </div>

              {rsvpError && (
                <p style={{ fontSize: '0.8rem', color: hpTheme.colors.gryffindor.text }}>
                  {rsvpError}
                </p>
              )}

              <button
                type="submit"
                disabled={enviando || cargandoFamilias || !familiaSeleccionada}
                className="hp-gold-metal-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  borderRadius: '11px',
                  padding: '12px 16px',
                  fontFamily: hpTheme.fonts.heading,
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  letterSpacing: '0.06em',
                  marginTop: '2px',
                  opacity: enviando || cargandoFamilias || !familiaSeleccionada ? 0.55 : 1,
                  cursor:
                    enviando || cargandoFamilias || !familiaSeleccionada
                      ? 'not-allowed'
                      : 'pointer',
                }}
              >
                {enviando ? (
                  <>
                    <Loader2 size={17} style={{ animation: 'spin 1s linear infinite' }} />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Check size={17} strokeWidth={2.8} />
                    Confirmar asistencia
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      )}
        </div>
      )}
    </>
  );
}
