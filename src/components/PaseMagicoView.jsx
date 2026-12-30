import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  Clock,
  MapPin,
  Sparkles,
  Wand2,
  Shield,
  Crown,
  Users,
  X,
  RotateCcw,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import { formatearFechaLarga } from '../services/eventoService';

const CASA_THEME_MAP = {
  gryffindor: {
    bg: hpTheme.colors.gryffindor.bg,
    solidBg: `linear-gradient(145deg, ${hpTheme.colors.gryffindor.main} 0%, #1E2233 85%)`,
    border: hpTheme.colors.gryffindor.light,
    text: hpTheme.colors.gryffindor.text,
    lema: 'Valentía, audacia y corazón noble',
  },
  slytherin: {
    bg: hpTheme.colors.slytherin.bg,
    solidBg: `linear-gradient(145deg, ${hpTheme.colors.slytherin.main} 0%, #1E2233 85%)`,
    border: hpTheme.colors.slytherin.light,
    text: hpTheme.colors.slytherin.text,
    lema: 'Astucia, elegancia y determinación',
  },
  ravenclaw: {
    bg: hpTheme.colors.ravenclaw.bg,
    solidBg: `linear-gradient(145deg, ${hpTheme.colors.ravenclaw.main} 0%, #1E2233 85%)`,
    border: hpTheme.colors.ravenclaw.light,
    text: hpTheme.colors.ravenclaw.text,
    lema: 'Ingenio, sabiduría y creatividad',
  },
  hufflepuff: {
    bg: hpTheme.colors.hufflepuff.bg,
    solidBg: `linear-gradient(145deg, ${hpTheme.colors.hufflepuff.main} 0%, #1E2233 85%)`,
    border: hpTheme.colors.hufflepuff.light,
    text: hpTheme.colors.hufflepuff.text,
    lema: 'Lealtad, alegría y amistad sincera',
  },
  gold: {
    bg: 'rgba(212, 175, 55, 0.2)',
    solidBg: `linear-gradient(145deg, ${hpTheme.colors.goldDark} 0%, #1E2233 80%)`,
    border: hpTheme.colors.gold,
    text: hpTheme.colors.goldLight,
    lema: 'Mesa de Honor · El Gran Comedor',
  },
};

const detectarColorCasa = (nombreCasa = '') => {
  const texto = nombreCasa.toLowerCase();
  if (texto.includes('gryffindor')) return 'gryffindor';
  if (texto.includes('slytherin')) return 'slytherin';
  if (texto.includes('ravenclaw')) return 'ravenclaw';
  if (texto.includes('hufflepuff')) return 'hufflepuff';
  return 'gold';
};

export default function PaseMagicoView({ pase }) {
  const [modalSombrero, setModalSombrero] = useState(false);
  const [faseSombrero, setFaseSombrero] = useState('pensando');
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const quince = pase.quince || 'Sofía';
  const familia = pase.familia || 'Invitación General';
  const casa = pase.casa || 'A definir en recepción';
  const cant = Number(pase.cant || 0);
  const fecha = pase.fecha || '';
  const hora = pase.hora || '21:00';
  const salon = pase.salon || 'El Gran Comedor';
  const direccion = pase.direccion || '';
  const dressCode = pase.dressCode || 'Elegante';

  const esInvitacionGeneral =
    cant <= 0 || familia.toLowerCase() === 'invitación general';
  const inicial = quince.trim().charAt(0).toUpperCase() || 'S';

  const leyendaPase = esInvitacionGeneral
    ? 'Pase personal e intransferible'
    : `Pase personal e intransferible · Válido para ${cant} ${
        cant === 1 ? 'persona' : 'personas'
      }`;

  const colorKey = detectarColorCasa(casa);
  const casaVisual = CASA_THEME_MAP[colorKey] || CASA_THEME_MAP.gold;
  const esGranComedor =
    colorKey === 'gold' || casa.toLowerCase().includes('gran comedor');

  const abrirSombrero = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setModalSombrero(true);
    setFaseSombrero('pensando');
    timerRef.current = setTimeout(() => {
      setFaseSombrero('revelado');
    }, 1150);
  };

  const cerrarSombrero = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setModalSombrero(false);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: `radial-gradient(circle at top, #1d2542 0%, ${hpTheme.colors.bgPrimary} 60%)`,
        color: hpTheme.colors.textPrimary,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
      }}
    >
      <div style={{ width: '100%', maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Carta de Admisión de Hogwarts (Pergamino) */}
        <section
          style={{
            background: 'radial-gradient(circle at top, #FBF0D9 0%, #F5E6C8 55%, #EAD3A8 100%)',
            color: '#2B1D12',
            borderRadius: '18px',
            padding: '10px',
            border: '2px solid #C59B27',
            boxShadow: '0 18px 44px rgba(0, 0, 0, 0.55)',
            animation: 'hpRevealPop 0.45s ease-out',
          }}
        >
          {/* Borde dorado doble interior */}
          <div
            style={{
              border: '1.5px solid rgba(153, 122, 21, 0.65)',
              borderRadius: '12px',
              padding: '28px 20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: '16px',
            }}
          >
            {/* Sello de lacre bordó con inicial */}
            <div
              style={{
                width: '70px',
                height: '70px',
                borderRadius: '999px',
                background:
                  'radial-gradient(circle at 35% 30%, #A92222 0%, #7F1D1D 60%, #581111 100%)',
                border: '2px solid #5B1212',
                boxShadow:
                  '0 5px 14px rgba(91, 18, 18, 0.45), inset 0 0 0 4px rgba(212, 175, 55, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span
                style={{
                  fontFamily: hpTheme.fonts.heading,
                  fontSize: '1.95rem',
                  fontWeight: 700,
                  color: '#F3E5AB',
                  textShadow: '0 1px 2px rgba(0,0,0,0.45)',
                }}
              >
                {inicial}
              </span>
            </div>

            {/* Encabezado */}
            <div>
              <p
                style={{
                  fontSize: '0.7rem',
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  color: '#7A5922',
                  fontWeight: 700,
                }}
              >
                Colegio de Magia y Celebración · Invitación Oficial
              </p>
              <h1
                style={{
                  fontFamily: hpTheme.fonts.heading,
                  fontSize: '1.65rem',
                  color: '#3B2314',
                  marginTop: '6px',
                  lineHeight: 1.2,
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                }}
              >
                Mis 15 Años · {quince}
              </h1>
            </div>

            <div
              style={{
                width: '96px',
                height: '1px',
                background: 'linear-gradient(90deg, transparent, #997A15, transparent)',
              }}
            />

            {/* Destinatario, Casa/Mesa y cantidad */}
            <div>
              <p
                style={{
                  fontFamily: hpTheme.fonts.heading,
                  fontSize: '1.15rem',
                  color: '#5B1A1A',
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                }}
              >
                PARA: {familia}
              </p>

              <p style={{ fontSize: '0.84rem', color: '#5B4028', marginTop: '6px' }}>
                Casa / Mesa asignada: <strong style={{ color: '#3B2314' }}>{casa}</strong>
                {!esInvitacionGeneral && (
                  <>
                    {' '}
                    · <strong>{cant}</strong> {cant === 1 ? 'invitado' : 'invitados'}
                  </>
                )}
              </p>
            </div>

            {/* Recuadro de datos del evento */}
            <div
              style={{
                width: '100%',
                backgroundColor: 'rgba(153, 122, 21, 0.11)',
                border: '1px solid rgba(153, 122, 21, 0.38)',
                borderRadius: '11px',
                padding: '14px 16px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
                gap: '10px',
                textAlign: 'left',
                fontSize: '0.84rem',
                color: '#3B2718',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CalendarDays size={16} color="#7F1D1D" style={{ flexShrink: 0 }} />
                <span style={{ textTransform: 'capitalize' }}>
                  {formatearFechaLarga(fecha)}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={16} color="#7F1D1D" style={{ flexShrink: 0 }} />
                <span>{hora} hs</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={16} color="#7F1D1D" style={{ flexShrink: 0 }} />
                <span>
                  {salon}
                  {direccion ? ` · ${direccion}` : ''}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={16} color="#7F1D1D" style={{ flexShrink: 0 }} />
                <span>{dressCode}</span>
              </div>
            </div>

            {/* Botón sutil Ver mi Casa */}
            <button
              type="button"
              onClick={abrirSombrero}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                background: 'linear-gradient(135deg, #7F1D1D, #581111)',
                color: '#F3E5AB',
                border: '1.5px solid #B8860B',
                borderRadius: '999px',
                padding: '10px 20px',
                fontFamily: hpTheme.fonts.heading,
                fontSize: '0.86rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
                boxShadow: '0 6px 16px rgba(127, 29, 29, 0.3)',
              }}
            >
              <Wand2 size={16} />
              Ver mi Casa
            </button>

            {/* Aviso discreto */}
            <p
              style={{
                fontSize: '0.75rem',
                fontStyle: 'italic',
                fontWeight: 500,
                color: '#7A5922',
                lineHeight: 1.45,
                marginTop: '2px',
              }}
            >
              {leyendaPase}
            </p>
          </div>
        </section>
      </div>

      {/* Modal Animado: El Sombrero Seleccionador */}
      {modalSombrero && (
        <div
          onClick={cerrarSombrero}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(6, 10, 22, 0.88)',
            backdropFilter: 'blur(6px)',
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
              maxWidth: '410px',
              borderRadius: '18px',
              padding: '24px 20px',
              background:
                faseSombrero === 'revelado'
                  ? casaVisual.solidBg
                  : `radial-gradient(circle at top, #282342 0%, ${hpTheme.colors.bgCard} 75%)`,
              border: `2px solid ${
                faseSombrero === 'revelado' ? casaVisual.border : hpTheme.colors.gold
              }`,
              textAlign: 'center',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
              animation:
                faseSombrero === 'revelado'
                  ? 'hpRevealPop 0.45s ease-out, hpGlowPulse 2.4s ease-in-out infinite'
                  : 'hpRevealPop 0.25s ease-out',
            }}
          >
            <button
              type="button"
              onClick={cerrarSombrero}
              aria-label="Cerrar"
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                background: 'rgba(15, 23, 42, 0.55)',
                border: `1px solid ${hpTheme.colors.borderGold}`,
                borderRadius: '999px',
                color: hpTheme.colors.textSecondary,
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={16} />
            </button>

            <span
              style={{
                fontSize: '0.72rem',
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: hpTheme.colors.goldLight,
                fontWeight: 700,
              }}
            >
              El Sombrero Seleccionador
            </span>

            {faseSombrero === 'pensando' ? (
              <div
                style={{
                  padding: '24px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '14px',
                }}
              >
                <div
                  style={{
                    width: '76px',
                    height: '76px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(212, 175, 55, 0.14)',
                    border: `2px solid ${hpTheme.colors.gold}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: hpTheme.colors.gold,
                    animation: 'hpHatFloat 0.9s ease-in-out infinite',
                  }}
                >
                  <Wand2 size={34} />
                </div>
                <p
                  style={{
                    fontFamily: hpTheme.fonts.heading,
                    fontSize: '1.15rem',
                    color: hpTheme.colors.goldLight,
                  }}
                >
                  &ldquo;Mmm... difícil, muy difícil...&rdquo;
                </p>
                <p style={{ fontSize: '0.84rem', color: hpTheme.colors.textSecondary }}>
                  Buscando la Casa asignada para <strong>{familia}</strong>...
                </p>
              </div>
            ) : (
              <>
                <div
                  style={{
                    width: '78px',
                    height: '78px',
                    borderRadius: '999px',
                    backgroundColor: casaVisual.bg,
                    border: `2px solid ${casaVisual.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: casaVisual.text,
                    boxShadow: `0 0 24px ${casaVisual.border}55`,
                  }}
                >
                  {esGranComedor ? <Crown size={36} /> : <Shield size={36} />}
                </div>

                <div>
                  <p style={{ fontSize: '0.84rem', color: hpTheme.colors.textSecondary }}>
                    {familia} pertenece a:
                  </p>
                  <h2
                    style={{
                      fontFamily: hpTheme.fonts.heading,
                      fontSize: '1.85rem',
                      color: casaVisual.text,
                      marginTop: '4px',
                      letterSpacing: '0.04em',
                    }}
                  >
                    ¡{casa}!
                  </h2>
                  <p
                    style={{
                      fontSize: '0.8rem',
                      color: hpTheme.colors.goldLight,
                      fontStyle: 'italic',
                      marginTop: '4px',
                    }}
                  >
                    {casaVisual.lema}
                  </p>
                </div>

                <div
                  style={{
                    width: '100%',
                    backgroundColor: 'rgba(15, 23, 42, 0.68)',
                    border: `1px solid ${casaVisual.border}`,
                    borderRadius: '12px',
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                  }}
                >
                  <Users size={18} color={casaVisual.text} />
                  <div style={{ textAlign: 'left' }}>
                    <p style={{ fontSize: '0.88rem', fontWeight: 700, color: hpTheme.colors.textPrimary }}>
                      {esInvitacionGeneral
                        ? 'Invitación Oficial'
                        : `Válido para ${cant} ${cant === 1 ? 'persona' : 'personas'}`}
                    </p>
                    <p style={{ fontSize: '0.74rem', color: hpTheme.colors.textMuted }}>
                      Mis 15 · {quince} · {salon}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', width: '100%', marginTop: '4px' }}>
                  <button
                    type="button"
                    onClick={abrirSombrero}
                    style={{
                      flex: 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      backgroundColor: 'rgba(15, 23, 42, 0.7)',
                      color: hpTheme.colors.goldLight,
                      border: `1px solid ${hpTheme.colors.borderGold}`,
                      borderRadius: '10px',
                      padding: '10px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                    }}
                  >
                    <RotateCcw size={14} />
                    Repetir
                  </button>
                  <button
                    type="button"
                    onClick={cerrarSombrero}
                    style={{
                      flex: 1,
                      backgroundColor: hpTheme.colors.gold,
                      color: hpTheme.colors.bgPrimary,
                      border: 'none',
                      borderRadius: '10px',
                      padding: '10px',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                    }}
                  >
                    ¡Nos vemos ahí!
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
