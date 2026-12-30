import { useMemo, useState } from 'react';
import {
  Sparkles,
  Mail,
  Shield,
  ArrowRight,
  KeyRound,
  PlusCircle,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import {
  crearEventoEnSupabase,
  savePerfil,
  unirseAEventoPorCodigo,
} from '../services/eventoService';
import { crearMesasBaseSiVacio } from '../services/mesasService';
import InstallAppButton from './InstallAppButton';

const ROLES = ['Mamá', 'Abuelo', 'Abuela', 'Organizador', 'Otro'];

export default function Onboarding({ onComplete }) {
  const [modo, setModo] = useState('crear'); // 'crear' | 'unirme'

  const [tuNombre, setTuNombre] = useState('');
  const [rol, setRol] = useState('Mamá');
  const [rolOtro, setRolOtro] = useState('');

  // Campos para Crear evento nuevo
  const [nombreQuinceanera, setNombreQuinceanera] = useState('');
  const [fecha, setFecha] = useState('');
  const [presupuesto, setPresupuesto] = useState('');
  const [cargarMesasBase, setCargarMesasBase] = useState(true);

  // Campos para Unirme por código
  const [codigoEvento, setCodigoEvento] = useState('');

  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const codigoSugerido = useMemo(() => {
    const limpio = nombreQuinceanera
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 10);
    return limpio ? `${limpio}15` : 'FIORELA15';
  }, [nombreQuinceanera]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!tuNombre.trim()) {
      setErrorMsg('Ingresá tu nombre para continuar.');
      return;
    }

    const rolFinal = rol === 'Otro' && rolOtro.trim() ? rolOtro.trim() : rol;

    setCargando(true);
    try {
      savePerfil({ nombre: tuNombre, rol: rolFinal });

      if (modo === 'crear') {
        if (!nombreQuinceanera.trim() || !fecha) {
          setErrorMsg('Completá el nombre de la quinceañera y la fecha de la fiesta.');
          setCargando(false);
          return;
        }

        const eventoCreado = await crearEventoEnSupabase({
          nombre_quinceanera: nombreQuinceanera,
          fecha,
          presupuesto_total: presupuesto ? Number(presupuesto) : 0,
        });

        if (cargarMesasBase && eventoCreado?.id) {
          await crearMesasBaseSiVacio(eventoCreado.id);
        }
      } else {
        if (!codigoEvento.trim()) {
          setErrorMsg('Ingresá el código del evento que te compartieron.');
          setCargando(false);
          return;
        }
        await unirseAEventoPorCodigo(codigoEvento);
      }

      onComplete();
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo conectar con Supabase. Verificá tu conexión.');
    } finally {
      setCargando(false);
    }
  };

  const inputStyle = {
    width: '100%',
    backgroundColor: hpTheme.colors.bgPrimary,
    border: `1px solid ${hpTheme.colors.borderGold}`,
    borderRadius: '10px',
    color: hpTheme.colors.textPrimary,
    padding: '11px 13px',
    fontSize: '0.9rem',
    outline: 'none',
    fontFamily: hpTheme.fonts.body,
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.78rem',
    color: hpTheme.colors.goldLight,
    marginBottom: '6px',
    fontWeight: 600,
    letterSpacing: '0.02em',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: `radial-gradient(circle at top, #1d2542 0%, ${hpTheme.colors.bgPrimary} 60%)`,
        color: hpTheme.colors.textPrimary,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          backgroundColor: hpTheme.colors.bgCard,
          border: `1px solid ${hpTheme.colors.gold}`,
          borderRadius: '18px',
          padding: '26px 22px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
        }}
      >
        {/* Encabezado mágico */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '999px',
              background: `radial-gradient(circle at 35% 30%, ${hpTheme.colors.gryffindor.light} 0%, ${hpTheme.colors.gryffindor.main} 75%)`,
              border: `1.5px solid ${hpTheme.colors.gold}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: hpTheme.colors.goldLight,
              marginBottom: '12px',
              boxShadow: '0 6px 18px rgba(127, 29, 29, 0.45)',
            }}
          >
            <Mail size={23} />
          </div>

          <p
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.72rem',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: hpTheme.colors.gold,
              fontWeight: 600,
              marginBottom: '5px',
            }}
          >
            <Sparkles size={13} />
            Organizador Familiar en Tiempo Real
          </p>

          <h1
            style={{
              fontFamily: hpTheme.fonts.heading,
              fontSize: '1.48rem',
              color: hpTheme.colors.goldLight,
              lineHeight: 1.25,
            }}
          >
            Bienvenidos al Gran Día
          </h1>

          <p
            style={{
              fontSize: '0.84rem',
              color: hpTheme.colors.textSecondary,
              fontStyle: 'italic',
              marginTop: '6px',
            }}
          >
            &ldquo;Toda gran celebración comienza con una carta...&rdquo;
          </p>
        </div>

        {/* Selector de modo: Crear evento nuevo vs Unirme a un evento existente */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '6px',
            backgroundColor: hpTheme.colors.bgPrimary,
            padding: '5px',
            borderRadius: '12px',
            border: `1px solid ${hpTheme.colors.borderGold}`,
            marginBottom: '18px',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setModo('crear');
              setErrorMsg('');
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '9px 8px',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: modo === 'crear' ? hpTheme.colors.gold : 'transparent',
              color: modo === 'crear' ? hpTheme.colors.bgPrimary : hpTheme.colors.textSecondary,
              fontSize: '0.78rem',
              fontWeight: 700,
              lineHeight: 1.2,
              textAlign: 'center',
            }}
          >
            <PlusCircle size={15} style={{ flexShrink: 0 }} />
            <span>Crear evento nuevo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setModo('unirme');
              setErrorMsg('');
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '9px 8px',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: modo === 'unirme' ? hpTheme.colors.gold : 'transparent',
              color: modo === 'unirme' ? hpTheme.colors.bgPrimary : hpTheme.colors.textSecondary,
              fontSize: '0.78rem',
              fontWeight: 700,
              lineHeight: 1.2,
              textAlign: 'center',
            }}
          >
            <KeyRound size={15} style={{ flexShrink: 0 }} />
            <span>Unirme a un evento existente</span>
          </button>
        </div>

        {/* Mensaje de error si ocurre */}
        {errorMsg && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: hpTheme.colors.gryffindor.bg,
              border: `1px solid ${hpTheme.colors.gryffindor.light}`,
              borderRadius: '10px',
              padding: '10px 12px',
              color: hpTheme.colors.gryffindor.text,
              fontSize: '0.82rem',
              marginBottom: '14px',
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Formulario */}
        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          {/* Tu nombre y Rol (comunes a ambos modos) */}
          <div>
            <label htmlFor="onb-tu-nombre" style={labelStyle}>
              Tu nombre *
            </label>
            <input
              id="onb-tu-nombre"
              type="text"
              required
              placeholder="Ej. Marcelo"
              value={tuNombre}
              onChange={(e) => setTuNombre(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <span style={labelStyle}>Tu rol en la familia</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {ROLES.map((opcion) => {
                const activo = rol === opcion;
                return (
                  <button
                    key={opcion}
                    type="button"
                    onClick={() => setRol(opcion)}
                    style={{
                      flex: '1 1 82px',
                      padding: '8px 8px',
                      borderRadius: '10px',
                      border: `1px solid ${activo ? hpTheme.colors.gold : hpTheme.colors.borderGold}`,
                      backgroundColor: activo
                        ? 'rgba(212, 175, 55, 0.2)'
                        : hpTheme.colors.bgPrimary,
                      color: activo ? hpTheme.colors.goldLight : hpTheme.colors.textSecondary,
                      fontSize: '0.8rem',
                      fontWeight: activo ? 700 : 500,
                    }}
                  >
                    {opcion}
                  </button>
                );
              })}
            </div>

            {rol === 'Otro' && (
              <input
                type="text"
                placeholder="Especificá tu rol (ej. Tío, Hermana, Madrina...)"
                value={rolOtro}
                onChange={(e) => setRolOtro(e.target.value)}
                style={{ ...inputStyle, marginTop: '8px' }}
              />
            )}
          </div>

          {modo === 'crear' ? (
            <>
              <div>
                <label htmlFor="onb-quinceanera" style={labelStyle}>
                  Nombre de la quinceañera *
                </label>
                <input
                  id="onb-quinceanera"
                  type="text"
                  required
                  placeholder="Ej. Fiorela"
                  value={nombreQuinceanera}
                  onChange={(e) => setNombreQuinceanera(e.target.value)}
                  style={inputStyle}
                />
                <p style={{ fontSize: '0.73rem', color: hpTheme.colors.textMuted, marginTop: '5px' }}>
                  Código familiar sugerido:{' '}
                  <strong style={{ color: hpTheme.colors.goldLight, letterSpacing: '0.06em' }}>
                    {codigoSugerido}
                  </strong>
                </p>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: '12px',
                }}
              >
                <div>
                  <label htmlFor="onb-fecha" style={labelStyle}>
                    Fecha de la fiesta *
                  </label>
                  <input
                    id="onb-fecha"
                    type="date"
                    required
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label htmlFor="onb-presupuesto" style={labelStyle}>
                    Presupuesto ARS (opcional)
                  </label>
                  <input
                    id="onb-presupuesto"
                    type="number"
                    min="0"
                    step="50000"
                    placeholder="Ej. 4500000"
                    value={presupuesto}
                    onChange={(e) => setPresupuesto(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  backgroundColor: hpTheme.colors.bgSecondary,
                  border: `1px solid ${hpTheme.colors.borderGold}`,
                  borderRadius: '11px',
                  padding: '11px 12px',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={cargarMesasBase}
                  onChange={(e) => setCargarMesasBase(e.target.checked)}
                  style={{
                    width: '16px',
                    height: '16px',
                    marginTop: '2px',
                    accentColor: hpTheme.colors.gold,
                    flexShrink: 0,
                  }}
                />
                <div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      color: hpTheme.colors.goldLight,
                    }}
                  >
                    <Shield size={13} color={hpTheme.colors.gold} />
                    Crear las mesas base de Hogwarts
                  </span>
                  <p
                    style={{
                      fontSize: '0.74rem',
                      color: hpTheme.colors.textMuted,
                      marginTop: '2px',
                      lineHeight: 1.4,
                    }}
                  >
                    Gryffindor, Slytherin, Ravenclaw, Hufflepuff y Gran Comedor.
                  </p>
                </div>
              </label>
            </>
          ) : (
            <div>
              <label htmlFor="onb-codigo" style={labelStyle}>
                Código del evento *
              </label>
              <input
                id="onb-codigo"
                type="text"
                required
                placeholder="Ej. FIORELA15"
                value={codigoEvento}
                onChange={(e) => setCodigoEvento(e.target.value.toUpperCase())}
                style={{
                  ...inputStyle,
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  fontWeight: 700,
                  fontSize: '1rem',
                }}
              />
              <p style={{ fontSize: '0.75rem', color: hpTheme.colors.textMuted, marginTop: '6px' }}>
                Pedile este código a quien creó el evento (lo ve en el encabezado o en Ajustes).
              </p>
            </div>
          )}

          {/* Botón principal */}
          <button
            type="submit"
            disabled={cargando}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: `linear-gradient(135deg, ${hpTheme.colors.gold}, #E5C158)`,
              color: hpTheme.colors.bgPrimary,
              border: 'none',
              borderRadius: '12px',
              padding: '13px 16px',
              fontWeight: 700,
              fontSize: '0.95rem',
              marginTop: '4px',
              opacity: cargando ? 0.75 : 1,
              boxShadow: '0 6px 20px rgba(212, 175, 55, 0.28)',
            }}
          >
            {cargando ? (
              <>
                <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                Conectando...
              </>
            ) : (
              <>
                {modo === 'crear' ? 'Crear evento e ingresar' : 'Unirme al evento'}
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {/* Botón sutil para instalar PWA */}
        <div
          style={{
            marginTop: '16px',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <InstallAppButton label="Instalar en el celular" />
        </div>
      </div>
    </div>
  );
}
