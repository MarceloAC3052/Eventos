import { useMemo, useState } from 'react';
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
  ExternalLink,
  Link2,
  Shield,
  Crown,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import {
  actualizarEvento,
  getMensajeBase,
  guardarMensajeBase,
  construirLinkInvitacion,
  construirMensajeInvitacion,
  construirUrlWhatsApp,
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
  '{link}',
];

export default function TarjetaPage({ evento = null, familias = [], mesas = [], onDataChange }) {
  const [familiaId, setFamiliaId] = useState(() => familias[0]?.id || '');
  const [copiadoMensaje, setCopiadoMensaje] = useState(false);
  const [copiadoLink, setCopiadoLink] = useState(false);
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

  const familiaSeleccionada = useMemo(() => {
    if (!familias.length) return null;
    if (!familiaId) return familias[0];
    return familias.find((f) => f.id === familiaId) || familias[0];
  }, [familias, familiaId]);

  const mesaAsignada = useMemo(() => {
    if (!familiaSeleccionada?.mesa_id) return null;
    return mesas.find((m) => m.id === familiaSeleccionada.mesa_id) || null;
  }, [familiaSeleccionada, mesas]);

  const linkPrivado = useMemo(
    () => (familiaSeleccionada?.id ? construirLinkInvitacion(familiaSeleccionada.id) : ''),
    [familiaSeleccionada]
  );

  const mensajeFinal = useMemo(
    () => construirMensajeInvitacion(evento, familiaSeleccionada),
    [evento, familiaSeleccionada]
  );

  const quinceanera = evento?.nombre_quinceanera || 'Fiorella';
  const inicial = quinceanera.trim().charAt(0).toUpperCase() || 'F';
  const totalInvitados = familiaSeleccionada?.invitados?.length || 0;
  const esGranComedor =
    mesaAsignada?.color === 'gold' ||
    (mesaAsignada?.nombre || '').toLowerCase().includes('gran comedor');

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
      hora: evento?.hora && evento.hora !== '21:00' ? evento.hora : '22:00',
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

  const copiarAlPortapapeles = async (texto, onSuccess) => {
    try {
      await navigator.clipboard.writeText(texto);
      onSuccess();
    } catch {
      const area = document.createElement('textarea');
      area.value = texto;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      onSuccess();
    }
  };

  const handleCopiarLink = () => {
    if (!linkPrivado) return;
    copiarAlPortapapeles(linkPrivado, () => {
      setCopiadoLink(true);
      setTimeout(() => setCopiadoLink(false), 2200);
    });
  };

  const handleCopiarMensaje = () => {
    copiarAlPortapapeles(mensajeFinal, () => {
      setCopiadoMensaje(true);
      setTimeout(() => setCopiadoMensaje(false), 2200);
    });
  };

  const handleEnviarWhatsApp = () => {
    const url = construirUrlWhatsApp(familiaSeleccionada?.telefono_whatsapp, mensajeFinal);
    window.open(url, '_blank');
  };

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
            Invitación digital · Enlace privado por familia
          </p>
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              color: hpTheme.colors.gold,
              fontSize: '1.35rem',
              marginTop: '2px',
            }}
          >
            Tarjeta de Invitación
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

      {/* Selector de familia + Enlace privado único */}
      <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <label
            htmlFor="tarjeta-select-familia"
            style={{
              display: 'block',
              fontSize: '0.78rem',
              color: hpTheme.colors.goldLight,
              marginBottom: '6px',
              fontWeight: 600,
            }}
          >
            Seleccioná una familia para ver su enlace privado
          </label>
          <select
            id="tarjeta-select-familia"
            value={familiaSeleccionada?.id || ''}
            onChange={(e) => setFamiliaId(e.target.value)}
            style={inputStyle}
          >
            {familias.length === 0 ? (
              <option value="">Todavía no hay familias cargadas</option>
            ) : (
              familias.map((f) => {
                const mesa = mesas.find((m) => m.id === f.mesa_id)?.nombre;
                return (
                  <option key={f.id} value={f.id}>
                    {f.nombre} ({f.invitados.length} pers.)
                    {mesa ? ` · ${mesa}` : ' · sin mesa'}
                  </option>
                );
              })
            )}
          </select>
        </div>

        {linkPrivado && (
          <div
            style={{
              backgroundColor: hpTheme.colors.bgPrimary,
              border: `1px solid ${hpTheme.colors.borderGold}`,
              borderRadius: '11px',
              padding: '10px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', color: hpTheme.colors.goldLight }}>
              <Link2 size={14} color={hpTheme.colors.gold} />
              <span>Enlace privado único (se actualiza solo si editás la familia o su mesa):</span>
            </div>

            <div
              style={{
                fontSize: '0.76rem',
                color: hpTheme.colors.textSecondary,
                wordBreak: 'break-all',
                backgroundColor: 'rgba(255,255,255,0.03)',
                padding: '7px 9px',
                borderRadius: '8px',
              }}
            >
              {linkPrivado}
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleCopiarLink}
                style={{
                  flex: '1 1 130px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  backgroundColor: 'rgba(212, 175, 55, 0.16)',
                  color: hpTheme.colors.goldLight,
                  border: `1px solid ${hpTheme.colors.borderGold}`,
                  borderRadius: '9px',
                  padding: '8px 12px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                }}
              >
                {copiadoLink ? <Check size={14} /> : <Copy size={14} />}
                {copiadoLink ? '¡Enlace copiado!' : 'Copiar enlace'}
              </button>

              <a
                href={linkPrivado}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  flex: '1 1 130px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  backgroundColor: hpTheme.colors.gold,
                  color: hpTheme.colors.bgPrimary,
                  textDecoration: 'none',
                  borderRadius: '9px',
                  padding: '8px 12px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                <ExternalLink size={14} />
                Ver vista pública
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Vista previa sobria estilo Carta de Pergamino (sin QR) */}
      <section
        style={{
          background: 'radial-gradient(ellipse at top, #FCF5E5 0%, #F4E7CC 55%, #E8D5B0 100%)',
          color: '#2B1E14',
          borderRadius: '15px',
          padding: '10px',
          border: '1.5px solid #C5A044',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
        }}
      >
        <div
          style={{
            border: '1px solid rgba(153, 122, 21, 0.55)',
            borderRadius: '10px',
            padding: '26px 20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '14px',
          }}
        >
          {/* Sello de lacre en relieve */}
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '999px',
              background:
                'radial-gradient(circle at 32% 28%, #9E2424 0%, #7F1D1D 58%, #4F0F0F 100%)',
              border: '1.5px solid #B8860B',
              boxShadow: '0 4px 12px rgba(91, 18, 18, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span
              style={{
                fontFamily: hpTheme.fonts.heading,
                fontSize: '1.5rem',
                fontWeight: 700,
                color: '#F3E5AB',
              }}
            >
              {inicial}
            </span>
          </div>

          <div>
            <p
              style={{
                fontFamily: hpTheme.fonts.heading,
                fontSize: '0.72rem',
                letterSpacing: '0.26em',
                color: '#7A5922',
                fontWeight: 600,
              }}
            >
              MIS 15 AÑOS
            </p>
            <h3
              style={{
                fontFamily: "'Great Vibes', 'Cormorant Garamond', Georgia, serif",
                fontSize: '3.1rem',
                fontWeight: 400,
                color: '#4A1818',
                lineHeight: 1.08,
                marginTop: '4px',
              }}
            >
              {quinceanera}
            </h3>
          </div>

          <p
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: '1.12rem',
              fontStyle: 'italic',
              color: '#3B2718',
              maxWidth: '380px',
            }}
          >
            &ldquo;Con gran alegría te invitamos a compartir una noche mágica.&rdquo;
          </p>

          {familiaSeleccionada && (
            <div
              style={{
                width: '100%',
                maxWidth: '440px',
                backgroundColor: 'rgba(153, 122, 21, 0.1)',
                border: '1px solid rgba(153, 122, 21, 0.42)',
                borderRadius: '10px',
                padding: '12px 14px',
              }}
            >
              <p
                style={{
                  fontFamily: hpTheme.fonts.heading,
                  fontSize: '0.92rem',
                  color: '#5B1A1A',
                  fontWeight: 700,
                }}
              >
                PARA: {familiaSeleccionada.nombre}
              </p>
              <p
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontFamily: hpTheme.fonts.heading,
                  fontSize: '0.82rem',
                  color: '#6E510F',
                  marginTop: '5px',
                  fontWeight: 600,
                }}
              >
                {esGranComedor ? <Crown size={14} /> : <Shield size={14} />}
                Casa asignada: {mesaAsignada ? mesaAsignada.nombre : 'A definir en recepción'}
              </p>
              {totalInvitados > 0 && (
                <p
                  style={{
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: '0.92rem',
                    fontStyle: 'italic',
                    color: '#7A5922',
                    marginTop: '4px',
                  }}
                >
                  Pase personal e intransferible · Válido para {totalInvitados}{' '}
                  {totalInvitados === 1 ? 'persona' : 'personas'}
                </p>
              )}
            </div>
          )}

          {/* Datos del evento */}
          <div
            style={{
              width: '100%',
              maxWidth: '460px',
              borderTop: '1px solid rgba(153, 122, 21, 0.35)',
              borderBottom: '1px solid rgba(153, 122, 21, 0.35)',
              padding: '12px 4px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: '9px',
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
              <span>
                {evento?.hora && evento.hora !== '21:00' ? evento.hora : '22:00'} hs
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <MapPin size={15} color="#7F1D1D" style={{ flexShrink: 0 }} />
              <span>
                {evento?.salon && evento.salon.trim().toLowerCase() !== 'el gran comedor'
                  ? evento.salon
                  : 'Vallejo Eventos'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Sparkles size={15} color="#7F1D1D" style={{ flexShrink: 0 }} />
              <span>{evento?.dress_code || 'Elegante'}</span>
            </div>
          </div>

          {/* Vista previa del mensaje para WhatsApp */}
          <div
            style={{
              width: '100%',
              maxWidth: '500px',
              backgroundColor: 'rgba(255, 250, 240, 0.55)',
              border: '1px dashed rgba(122, 89, 34, 0.4)',
              borderRadius: '10px',
              padding: '12px 14px',
              textAlign: 'left',
              whiteSpace: 'pre-wrap',
              fontSize: '0.82rem',
              lineHeight: 1.55,
              color: '#332215',
            }}
          >
            {mensajeFinal}
          </div>
        </div>
      </section>

      {/* Botones principales: Enviar por WhatsApp + Copiar mensaje */}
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
          {copiadoMensaje ? <Check size={18} /> : <Copy size={18} />}
          {copiadoMensaje ? '¡Mensaje copiado!' : 'Copiar mensaje'}
        </button>
      </div>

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
                disabled={guardando}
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
                Salón / Lugar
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
                Dirección (opcional)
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
                Código de vestimenta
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
              disabled={guardando}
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
