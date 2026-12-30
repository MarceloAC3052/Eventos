import { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  MessageCircle,
  Copy,
  Check,
  FileEdit,
  Settings,
  X,
  RotateCcw,
  CalendarDays,
  Clock,
  MapPin,
  Sparkles,
  Wand2,
  Download,
  Shield,
  Crown,
  Users,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import {
  actualizarEvento,
  getMensajeBase,
  guardarMensajeBase,
  construirMensajeInvitacion,
  formatearFechaLarga,
  MENSAJE_BASE_DEFAULT,
} from '../services/eventoService';

const PLACEHOLDERS = [
  '{familia}',
  '{quinceanera}',
  '{fecha}',
  '{hora}',
  '{salon}',
  '{direccion}',
  '{dress_code}',
];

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

export default function TarjetaPage({ evento = null, familias = [], mesas = [], onDataChange }) {
  const [familiaId, setFamiliaId] = useState(() => familias[0]?.id || '');
  const [copiado, setCopiado] = useState(false);
  const [descargado, setDescargado] = useState(false);
  const [guardando, setGuardando] = useState(false);

  // Modal editar mensaje base
  const [modalMensaje, setModalMensaje] = useState(false);
  const [mensajeDraft, setMensajeDraft] = useState('');

  // Modal editar datos del evento
  const [modalEvento, setModalEvento] = useState(false);
  const [formEvento, setFormEvento] = useState({
    nombre_quinceanera: '',
    fecha: '',
    hora: '',
    salon: '',
    direccion: '',
    dress_code: '',
    presupuesto_total: '',
  });

  // Modal Sombrero Seleccionador
  const [modalSombrero, setModalSombrero] = useState(false);
  const [faseSombrero, setFaseSombrero] = useState('pensando'); // 'pensando' | 'revelado'
  const timerSombreroRef = useRef(null);
  const qrContainerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerSombreroRef.current) {
        clearTimeout(timerSombreroRef.current);
      }
    };
  }, []);

  const familiaSeleccionada = useMemo(() => {
    if (!familiaId) return null;
    return familias.find((f) => f.id === familiaId) || familias[0] || null;
  }, [familias, familiaId]);

  const mesaAsignada = useMemo(() => {
    if (!familiaSeleccionada?.mesa_id) return null;
    return mesas.find((m) => m.id === familiaSeleccionada.mesa_id) || null;
  }, [familiaSeleccionada, mesas]);

  const infoFamilia = useMemo(() => {
    const nombreFamilia = familiaSeleccionada?.nombre || 'Invitación General';
    const nombreMesa = mesaAsignada?.nombre || 'A definir en recepción';
    const colorMesa = mesaAsignada?.color || 'gold';
    const totalInvitados = familiaSeleccionada?.invitados?.length || 0;
    const confirmados =
      familiaSeleccionada?.invitados?.filter((i) => i.confirmado).length || 0;

    return {
      nombreFamilia,
      nombreMesa,
      colorMesa,
      totalInvitados,
      confirmados,
    };
  }, [familiaSeleccionada, mesaAsignada]);

  const qrUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const params = new URLSearchParams({
      pase: '1',
      quince: evento?.nombre_quinceanera || '',
      familia: familiaSeleccionada ? infoFamilia.nombreFamilia : 'Invitación General',
      casa: familiaSeleccionada ? infoFamilia.nombreMesa : 'A definir en recepción',
      cant: String(familiaSeleccionada ? infoFamilia.totalInvitados : 0),
      fecha: evento?.fecha || '',
      hora: evento?.hora || '',
      salon: evento?.salon || '',
      dressCode: evento?.dress_code || '',
    });
    if (evento?.direccion) {
      params.set('direccion', evento.direccion);
    }
    return `${origin}/?${params.toString()}`;
  }, [evento, familiaSeleccionada, infoFamilia]);

  const leyendaPase = familiaSeleccionada
    ? `Pase personal e intransferible · Válido para ${infoFamilia.totalInvitados} ${
        infoFamilia.totalInvitados === 1 ? 'persona' : 'personas'
      }`
    : 'Pase personal e intransferible';

  const mensajeFinal = useMemo(
    () => construirMensajeInvitacion(evento, familiaSeleccionada),
    [evento, familiaSeleccionada]
  );

  const inicial = (evento?.nombre_quinceanera || 'S').trim().charAt(0).toUpperCase() || 'S';

  const abrirModalMensaje = () => {
    setMensajeDraft(getMensajeBase(evento));
    setModalMensaje(true);
  };

  const handleGuardarMensaje = async (e) => {
    e.preventDefault();
    if (guardando) return;
    setGuardando(true);
    try {
      await guardarMensajeBase(mensajeDraft, evento?.id);
      setModalMensaje(false);
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'Error al guardar el mensaje.');
    } finally {
      setGuardando(false);
    }
  };

  const abrirModalEvento = () => {
    setFormEvento({
      nombre_quinceanera: evento?.nombre_quinceanera || '',
      fecha: evento?.fecha || '',
      hora: evento?.hora || '',
      salon: evento?.salon || '',
      direccion: evento?.direccion || '',
      dress_code: evento?.dress_code || '',
      presupuesto_total: String(evento?.presupuesto_total || ''),
    });
    setModalEvento(true);
  };

  const handleGuardarEvento = async (e) => {
    e.preventDefault();
    if (guardando) return;
    setGuardando(true);
    try {
      await actualizarEvento({
        ...formEvento,
        presupuesto_total: Number(formEvento.presupuesto_total) || 0,
      });
      setModalEvento(false);
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'Error al actualizar el evento.');
    } finally {
      setGuardando(false);
    }
  };

  const iniciarRevelacionSombrero = () => {
    if (timerSombreroRef.current) clearTimeout(timerSombreroRef.current);
    setModalSombrero(true);
    setFaseSombrero('pensando');
    timerSombreroRef.current = setTimeout(() => {
      setFaseSombrero('revelado');
    }, 1150);
  };

  const cerrarModalSombrero = () => {
    if (timerSombreroRef.current) clearTimeout(timerSombreroRef.current);
    setModalSombrero(false);
  };

  const handleDescargarTarjetaQR = () => {
    const qrCanvas = qrContainerRef.current?.querySelector('canvas');
    if (!qrCanvas) return;

    // Genera una tarjeta PNG prolija lista para adjuntar por WhatsApp
    const width = 720;
    const height = 960;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    // Fondo pergamino
    const grad = ctx.createRadialGradient(width / 2, 160, 40, width / 2, height / 2, 620);
    grad.addColorStop(0, '#FBF0D9');
    grad.addColorStop(0.6, '#F5E6C8');
    grad.addColorStop(1, '#E6CE9F');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Doble borde dorado
    ctx.strokeStyle = '#B8860B';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, width - 40, height - 40);
    ctx.strokeStyle = 'rgba(153, 122, 21, 0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, width - 68, height - 68);

    // Sello de lacre bordó
    ctx.beginPath();
    ctx.arc(width / 2, 108, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#7F1D1D';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#D4AF37';
    ctx.stroke();

    ctx.fillStyle = '#F3E5AB';
    ctx.font = 'bold 42px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(inicial, width / 2, 110);

    // Títulos
    ctx.fillStyle = '#7A5922';
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.fillText('INVITACIÓN OFICIAL · PASE DE ADMISIÓN', width / 2, 184);

    ctx.fillStyle = '#3B2314';
    ctx.font = 'bold 40px Cinzel, Georgia, serif';
    ctx.fillText(`Mis 15 · ${evento?.nombre_quinceanera || 'Sofía'}`, width / 2, 234);

    // Línea divisoria
    ctx.strokeStyle = '#B8860B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 120, 266);
    ctx.lineTo(width / 2 + 120, 266);
    ctx.stroke();

    // Familia y Casa
    ctx.fillStyle = '#5B1A1A';
    ctx.font = 'bold 28px Cinzel, Georgia, serif';
    ctx.fillText(infoFamilia.nombreFamilia, width / 2, 314);

    ctx.fillStyle = '#4A3423';
    ctx.font = '600 20px Inter, sans-serif';
    ctx.fillText(`Casa / Mesa: ${infoFamilia.nombreMesa}`, width / 2, 352);

    if (familiaSeleccionada) {
      ctx.fillStyle = '#6B4E35';
      ctx.font = '18px Inter, sans-serif';
      ctx.fillText(
        `Invitados: ${infoFamilia.totalInvitados} · Confirmados: ${infoFamilia.confirmados}`,
        width / 2,
        384
      );
    }

    // Marco del QR
    const qrSize = 320;
    const qrX = (width - qrSize) / 2;
    const qrY = 420;
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36);
    ctx.strokeStyle = '#B8860B';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

    // Leyenda discreta de pase personal debajo del QR
    ctx.fillStyle = '#7A5922';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText(leyendaPase, width / 2, 782);

    // Datos del evento al pie
    ctx.fillStyle = '#3B2314';
    ctx.font = '600 19px Inter, sans-serif';
    ctx.fillText(
      `${formatearFechaLarga(evento?.fecha)} · ${evento?.hora || '21:00'} hs`,
      width / 2,
      826
    );

    ctx.fillStyle = '#5B4028';
    ctx.font = '18px Inter, sans-serif';
    ctx.fillText(
      `${evento?.salon || 'El Gran Comedor'}${evento?.direccion ? ` · ${evento.direccion}` : ''}`,
      width / 2,
      860
    );

    ctx.fillStyle = '#8A6B3A';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText('Escaneá este QR con tu celular para abrir tu Pase Mágico', width / 2, 898);

    const slug = infoFamilia.nombreFamilia
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const link = document.createElement('a');
    link.download = `tarjeta-qr-${slug || 'invitacion'}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();

    setDescargado(true);
    setTimeout(() => setDescargado(false), 2200);
  };

  const handleEnviarWhatsApp = () => {
    const numero = (familiaSeleccionada?.telefono_whatsapp || '').replace(/\D/g, '');
    const encoded = encodeURIComponent(mensajeFinal);
    const url = numero
      ? `https://wa.me/549${numero}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  const handleCopiarMensaje = async () => {
    try {
      await navigator.clipboard.writeText(mensajeFinal);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2200);
    } catch {
      const area = document.createElement('textarea');
      area.value = mensajeFinal;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2200);
    }
  };

  const casaVisual = CASA_THEME_MAP[infoFamilia.colorMesa] || CASA_THEME_MAP.gold;
  const esGranComedor =
    infoFamilia.colorMesa === 'gold' ||
    infoFamilia.nombreMesa.toLowerCase().includes('gran comedor');

  const cardStyle = {
    backgroundColor: hpTheme.colors.bgCard,
    border: `1px solid ${hpTheme.colors.borderGold}`,
    borderRadius: '14px',
    padding: '14px',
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
      {/* Encabezado y botones de edición */}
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
            Carta de admisión · QR local &amp; Sombrero Seleccionador
          </p>
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              color: hpTheme.colors.gold,
              fontSize: '1.35rem',
              marginTop: '2px',
            }}
          >
            Tarjeta de Hogwarts
          </h2>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={abrirModalMensaje}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: hpTheme.colors.bgCard,
              color: hpTheme.colors.goldLight,
              border: `1px solid ${hpTheme.colors.borderGold}`,
              borderRadius: '10px',
              padding: '8px 12px',
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
          >
            <FileEdit size={15} />
            Editar mensaje
          </button>

          <button
            onClick={abrirModalEvento}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: hpTheme.colors.bgCard,
              color: hpTheme.colors.goldLight,
              border: `1px solid ${hpTheme.colors.borderGold}`,
              borderRadius: '10px',
              padding: '8px 12px',
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
          >
            <Settings size={15} />
            Datos del evento
          </button>
        </div>
      </div>

      {/* Selector de familia para personalizar */}
      <div style={cardStyle}>
        <label
          style={{
            display: 'block',
            fontSize: '0.78rem',
            color: hpTheme.colors.goldLight,
            marginBottom: '6px',
            fontWeight: 600,
          }}
        >
          Previsualizar carta y QR para familia / grupo
        </label>
        <select
          value={familiaSeleccionada?.id || ''}
          onChange={(e) => setFamiliaId(e.target.value)}
          style={inputStyle}
        >
          <option value="">Invitación general (sin destinatario fijo)</option>
          {familias.map((f) => {
            const mesa = mesas.find((m) => m.id === f.mesa_id)?.nombre;
            return (
              <option key={f.id} value={f.id}>
                {f.nombre} ({f.invitados.length} pers.)
                {mesa ? ` · ${mesa}` : ' · sin mesa'}
              </option>
            );
          })}
        </select>
      </div>

      {/* Carta de Admisión de Hogwarts (Pergamino + QR) */}
      <section
        style={{
          background: 'radial-gradient(circle at top, #FBF0D9 0%, #F5E6C8 55%, #EAD3A8 100%)',
          color: '#2B1D12',
          borderRadius: '16px',
          padding: '10px',
          border: '2px solid #C59B27',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
        }}
      >
        {/* Borde dorado doble interior */}
        <div
          style={{
            border: '1.5px solid rgba(153, 122, 21, 0.65)',
            borderRadius: '11px',
            padding: '24px 20px',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '14px',
          }}
        >
          {/* Sello de lacre bordó con inicial */}
          <div
            style={{
              width: '66px',
              height: '66px',
              borderRadius: '999px',
              background: 'radial-gradient(circle at 35% 30%, #A92222 0%, #7F1D1D 60%, #581111 100%)',
              border: '2px solid #5B1212',
              boxShadow: '0 4px 12px rgba(91, 18, 18, 0.45), inset 0 0 0 4px rgba(212, 175, 55, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span
              style={{
                fontFamily: hpTheme.fonts.heading,
                fontSize: '1.85rem',
                fontWeight: 700,
                color: '#F3E5AB',
                textShadow: '0 1px 2px rgba(0,0,0,0.45)',
              }}
            >
              {inicial}
            </span>
          </div>

          {/* Título de la carta */}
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
            <h3
              style={{
                fontFamily: hpTheme.fonts.heading,
                fontSize: '1.55rem',
                color: '#3B2314',
                marginTop: '4px',
                lineHeight: 1.2,
              }}
            >
              Mis 15 Años · {evento?.nombre_quinceanera || 'Sofía'}
            </h3>
          </div>

          <div
            style={{
              width: '90px',
              height: '1px',
              background: 'linear-gradient(90deg, transparent, #997A15, transparent)',
            }}
          />

          {/* Destinatario y Casa */}
          <div>
            <p
              style={{
                fontFamily: hpTheme.fonts.heading,
                fontSize: '1.08rem',
                color: '#5B1A1A',
                fontWeight: 700,
              }}
            >
              Para: {infoFamilia.nombreFamilia}
            </p>
            {familiaSeleccionada && (
              <p style={{ fontSize: '0.78rem', color: '#6E4E2E', marginTop: '3px' }}>
                Casa / Mesa asignada: <strong>{infoFamilia.nombreMesa}</strong> ·{' '}
                {infoFamilia.totalInvitados} invitado(s)
              </p>
            )}
          </div>

          {/* Datos del evento destacados */}
          <div
            style={{
              width: '100%',
              maxWidth: '480px',
              backgroundColor: 'rgba(153, 122, 21, 0.1)',
              border: '1px solid rgba(153, 122, 21, 0.35)',
              borderRadius: '10px',
              padding: '12px 14px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '8px',
              textAlign: 'left',
              fontSize: '0.82rem',
              color: '#3B2718',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <CalendarDays size={15} color="#7F1D1D" style={{ flexShrink: 0 }} />
              <span style={{ textTransform: 'capitalize' }}>
                {formatearFechaLarga(evento?.fecha)}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Clock size={15} color="#7F1D1D" style={{ flexShrink: 0 }} />
              <span>{evento?.hora || '21:00'} hs</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <MapPin size={15} color="#7F1D1D" style={{ flexShrink: 0 }} />
              <span>
                {evento?.salon || 'El Gran Comedor'}
                {evento?.direccion ? ` · ${evento.direccion}` : ''}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Sparkles size={15} color="#7F1D1D" style={{ flexShrink: 0 }} />
              <span>{evento?.dress_code || 'Elegante'}</span>
            </div>
          </div>

          {/* Bloque de QR local scaneable sin internet */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              padding: '14px 16px',
              backgroundColor: 'rgba(255, 253, 247, 0.85)',
              border: '1.5px solid rgba(153, 122, 21, 0.55)',
              borderRadius: '12px',
              maxWidth: '300px',
              width: '100%',
            }}
          >
            <span
              style={{
                fontSize: '0.68rem',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: '#7A5922',
                fontWeight: 700,
              }}
            >
              Pase Mágico · Código QR
            </span>

            <div
              ref={qrContainerRef}
              style={{
                padding: '6px',
                backgroundColor: '#FFFDF7',
                borderRadius: '8px',
                border: '1px solid rgba(153, 122, 21, 0.35)',
                display: 'inline-flex',
              }}
            >
              <QRCodeCanvas
                value={qrUrl}
                size={176}
                bgColor="#FFFDF7"
                fgColor="#2B1D12"
                level="M"
                includeMargin={true}
              />
            </div>

            <p
              style={{
                fontSize: '0.73rem',
                fontStyle: 'italic',
                fontWeight: 500,
                color: '#7A5922',
                lineHeight: 1.4,
                marginTop: '2px',
              }}
            >
              {leyendaPase}
            </p>

            <p style={{ fontSize: '0.68rem', color: '#8A6B3A', lineHeight: 1.35 }}>
              Escaneá el QR con tu celular para abrir tu Pase Mágico
            </p>
          </div>

          {/* Vista previa del mensaje exacto que se enviará */}
          <div
            style={{
              width: '100%',
              maxWidth: '520px',
              backgroundColor: 'rgba(255, 250, 240, 0.55)',
              border: '1px dashed rgba(122, 89, 34, 0.4)',
              borderRadius: '10px',
              padding: '12px 14px',
              textAlign: 'left',
              whiteSpace: 'pre-wrap',
              fontSize: '0.84rem',
              lineHeight: 1.55,
              color: '#332215',
            }}
          >
            {mensajeFinal}
          </div>
        </div>
      </section>

      {/* Botones de experiencia Sombrero Seleccionador + Descarga QR */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '10px',
        }}
      >
        <button
          onClick={iniciarRevelacionSombrero}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            background: `linear-gradient(135deg, ${hpTheme.colors.gryffindor.main}, #4B1D52)`,
            color: hpTheme.colors.goldLight,
            border: `1px solid ${hpTheme.colors.gold}`,
            borderRadius: '12px',
            padding: '12px 16px',
            fontWeight: 700,
            fontSize: '0.88rem',
          }}
        >
          <Wand2 size={18} />
          Probar revelación de Casa
        </button>

        <button
          onClick={handleDescargarTarjetaQR}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            backgroundColor: hpTheme.colors.bgCard,
            color: hpTheme.colors.goldLight,
            border: `1px solid ${hpTheme.colors.gold}`,
            borderRadius: '12px',
            padding: '12px 16px',
            fontWeight: 700,
            fontSize: '0.88rem',
          }}
        >
          {descargado ? <Check size={18} /> : <Download size={18} />}
          {descargado ? '¡Tarjeta QR descargada!' : 'Descargar tarjeta (QR)'}
        </button>
      </div>

      {/* Dos botones principales: WhatsApp + Copiar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '10px',
        }}
      >
        <button
          onClick={handleEnviarWhatsApp}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            backgroundColor: hpTheme.colors.slytherin.light,
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '12px',
            padding: '13px 16px',
            fontWeight: 700,
            fontSize: '0.92rem',
          }}
        >
          <MessageCircle size={18} />
          Enviar por WhatsApp
        </button>

        <button
          onClick={handleCopiarMensaje}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            backgroundColor: hpTheme.colors.gold,
            color: hpTheme.colors.bgPrimary,
            border: 'none',
            borderRadius: '12px',
            padding: '13px 16px',
            fontWeight: 700,
            fontSize: '0.92rem',
          }}
        >
          {copiado ? <Check size={18} /> : <Copy size={18} />}
          {copiado ? '¡Mensaje copiado!' : 'Copiar mensaje'}
        </button>
      </div>

      {/* Modal Animado: El Sombrero Seleccionador */}
      {modalSombrero && (
        <div
          onClick={cerrarModalSombrero}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(6, 10, 22, 0.86)',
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
              maxWidth: '420px',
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
              onClick={cerrarModalSombrero}
              aria-label="Cerrar revelación"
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
                  Eligiendo la Casa ideal para <strong>{infoFamilia.nombreFamilia}</strong>...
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
                    {infoFamilia.nombreFamilia} pertenece a:
                  </p>
                  <h3
                    style={{
                      fontFamily: hpTheme.fonts.heading,
                      fontSize: '1.85rem',
                      color: casaVisual.text,
                      marginTop: '4px',
                      letterSpacing: '0.04em',
                    }}
                  >
                    ¡{infoFamilia.nombreMesa}!
                  </h3>
                  <p
                    style={{
                      fontSize: '0.8rem',
                      color: hpTheme.colors.goldLight,
                      fontStyle: 'italic',
                      marginTop: '4px',
                    }}
                  >
                    {mesaAsignada ? casaVisual.lema : 'Asigná una mesa en la pestaña Mesas'}
                  </p>
                </div>

                {/* Cantidad de lugares confirmados */}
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
                    <p style={{ fontSize: '0.9rem', fontWeight: 700, color: hpTheme.colors.textPrimary }}>
                      {familiaSeleccionada
                        ? `${infoFamilia.confirmados} de ${infoFamilia.totalInvitados} lugar(es) confirmado(s)`
                        : 'Vista previa general'}
                    </p>
                    <p style={{ fontSize: '0.74rem', color: hpTheme.colors.textMuted }}>
                      Mis 15 · {evento?.nombre_quinceanera || 'Sofía'} · {evento?.salon || 'El Gran Comedor'}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', width: '100%', marginTop: '4px' }}>
                  <button
                    type="button"
                    onClick={iniciarRevelacionSombrero}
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
                    onClick={cerrarModalSombrero}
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
                    ¡Genial!
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal Editar Mensaje Base */}
      {modalMensaje && (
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
            onSubmit={handleGuardarMensaje}
            style={{
              ...cardStyle,
              width: '100%',
              maxWidth: '500px',
              maxHeight: '90vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: hpTheme.fonts.heading, color: hpTheme.colors.gold }}>
                Editar Mensaje Base
              </h3>
              <button
                type="button"
                onClick={() => setModalMensaje(false)}
                style={{ background: 'none', border: 'none', color: hpTheme.colors.textMuted }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: '0.78rem', color: hpTheme.colors.textMuted }}>
              Tocá una variable para insertarla en el texto; se reemplazará automáticamente:
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {PLACEHOLDERS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setMensajeDraft((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${tag}`)
                  }
                  style={{
                    backgroundColor: 'rgba(212, 175, 55, 0.14)',
                    color: hpTheme.colors.goldLight,
                    border: `1px solid ${hpTheme.colors.borderGold}`,
                    borderRadius: '999px',
                    padding: '4px 9px',
                    fontSize: '0.73rem',
                  }}
                >
                  {tag}
                </button>
              ))}
            </div>

            <textarea
              rows={9}
              required
              value={mensajeDraft}
              onChange={(e) => setMensajeDraft(e.target.value)}
              style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setMensajeDraft(MENSAJE_BASE_DEFAULT)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: 'transparent',
                  color: hpTheme.colors.textSecondary,
                  border: `1px solid ${hpTheme.colors.borderGold}`,
                  borderRadius: '10px',
                  padding: '9px 12px',
                  fontSize: '0.8rem',
                }}
              >
                <RotateCcw size={14} />
                Restaurar original
              </button>

              <button
                type="submit"
                style={{
                  backgroundColor: hpTheme.colors.gold,
                  color: hpTheme.colors.bgPrimary,
                  border: 'none',
                  borderRadius: '10px',
                  padding: '10px 18px',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                }}
              >
                Guardar mensaje
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Editar Datos del Evento */}
      {modalEvento && (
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
            onSubmit={handleGuardarEvento}
            style={{
              ...cardStyle,
              width: '100%',
              maxWidth: '460px',
              maxHeight: '90vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '11px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: hpTheme.fonts.heading, color: hpTheme.colors.gold }}>
                Datos del Evento
              </h3>
              <button
                type="button"
                onClick={() => setModalEvento(false)}
                style={{ background: 'none', border: 'none', color: hpTheme.colors.textMuted }}
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '4px' }}>
                Nombre de la quinceañera
              </label>
              <input
                type="text"
                required
                value={formEvento.nombre_quinceanera}
                onChange={(e) => setFormEvento((p) => ({ ...p, nombre_quinceanera: e.target.value }))}
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '4px' }}>
                  Fecha
                </label>
                <input
                  type="date"
                  required
                  value={formEvento.fecha}
                  onChange={(e) => setFormEvento((p) => ({ ...p, fecha: e.target.value }))}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '4px' }}>
                  Hora
                </label>
                <input
                  type="time"
                  required
                  value={formEvento.hora}
                  onChange={(e) => setFormEvento((p) => ({ ...p, hora: e.target.value }))}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '4px' }}>
                Salón
              </label>
              <input
                type="text"
                required
                value={formEvento.salon}
                onChange={(e) => setFormEvento((p) => ({ ...p, salon: e.target.value }))}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '4px' }}>
                Dirección
              </label>
              <input
                type="text"
                value={formEvento.direccion}
                onChange={(e) => setFormEvento((p) => ({ ...p, direccion: e.target.value }))}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '4px' }}>
                Dress code
              </label>
              <input
                type="text"
                value={formEvento.dress_code}
                onChange={(e) => setFormEvento((p) => ({ ...p, dress_code: e.target.value }))}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '4px' }}>
                Presupuesto total (ARS)
              </label>
              <input
                type="number"
                min="0"
                step="10000"
                value={formEvento.presupuesto_total}
                onChange={(e) => setFormEvento((p) => ({ ...p, presupuesto_total: e.target.value }))}
                style={inputStyle}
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
              Guardar datos del evento
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
