import { useState } from 'react';
import { Sparkles, Mail, Shield, ArrowRight, RotateCcw } from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import { saveEvento, savePerfil } from '../services/eventoService';
import { crearMesasBaseSiVacio } from '../services/mesasService';
import InstallAppButton from './InstallAppButton';

const ROLES = ['Papá', 'Mamá', 'Organizador'];

export default function Onboarding({ onComplete, onLoadDemo }) {
  const [tuNombre, setTuNombre] = useState('');
  const [rol, setRol] = useState('Papá');
  const [nombreQuinceanera, setNombreQuinceanera] = useState('');
  const [fecha, setFecha] = useState('');
  const [presupuesto, setPresupuesto] = useState('');
  const [cargarMesasBase, setCargarMesasBase] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!tuNombre.trim() || !nombreQuinceanera.trim() || !fecha) return;

    savePerfil({
      nombre: tuNombre,
      rol,
    });

    saveEvento({
      nombre_quinceanera: nombreQuinceanera,
      fecha,
      presupuesto_total: presupuesto ? Number(presupuesto) : 0,
    });

    if (cargarMesasBase) {
      crearMesasBaseSiVacio();
    }

    onComplete();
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
          maxWidth: '470px',
          backgroundColor: hpTheme.colors.bgCard,
          border: `1px solid ${hpTheme.colors.gold}`,
          borderRadius: '18px',
          padding: '28px 22px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
          position: 'relative',
        }}
      >
        {/* Encabezado mágico */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            marginBottom: '22px',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '999px',
              background: `radial-gradient(circle at 35% 30%, ${hpTheme.colors.gryffindor.light} 0%, ${hpTheme.colors.gryffindor.main} 75%)`,
              border: `1.5px solid ${hpTheme.colors.gold}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: hpTheme.colors.goldLight,
              marginBottom: '14px',
              boxShadow: '0 6px 18px rgba(127, 29, 29, 0.45)',
            }}
          >
            <Mail size={24} />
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
              marginBottom: '6px',
            }}
          >
            <Sparkles size={13} />
            Organizador de 15 Años
          </p>

          <h1
            style={{
              fontFamily: hpTheme.fonts.heading,
              fontSize: '1.5rem',
              color: hpTheme.colors.goldLight,
              lineHeight: 1.25,
            }}
          >
            Bienvenidos al Gran Día
          </h1>

          <p
            style={{
              fontSize: '0.86rem',
              color: hpTheme.colors.textSecondary,
              fontStyle: 'italic',
              marginTop: '8px',
              lineHeight: 1.45,
            }}
          >
            &ldquo;Toda gran celebración comienza con una carta...&rdquo;
          </p>
        </div>

        {/* Formulario de configuración inicial */}
        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          {/* 1. Tu nombre y Rol */}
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
            <span style={labelStyle}>Tu rol en la organización</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {ROLES.map((opcion) => {
                const activo = rol === opcion;
                return (
                  <button
                    key={opcion}
                    type="button"
                    onClick={() => setRol(opcion)}
                    style={{
                      padding: '9px 8px',
                      borderRadius: '10px',
                      border: `1px solid ${activo ? hpTheme.colors.gold : hpTheme.colors.borderGold}`,
                      backgroundColor: activo
                        ? 'rgba(212, 175, 55, 0.2)'
                        : hpTheme.colors.bgPrimary,
                      color: activo ? hpTheme.colors.goldLight : hpTheme.colors.textSecondary,
                      fontSize: '0.82rem',
                      fontWeight: activo ? 700 : 500,
                    }}
                  >
                    {opcion}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Nombre de la quinceañera */}
          <div>
            <label htmlFor="onb-quinceanera" style={labelStyle}>
              Nombre de la quinceañera *
            </label>
            <input
              id="onb-quinceanera"
              type="text"
              required
              placeholder="Ej. Sofía"
              value={nombreQuinceanera}
              onChange={(e) => setNombreQuinceanera(e.target.value)}
              style={inputStyle}
            />
          </div>

          {/* 3. Fecha + 4. Presupuesto estimado */}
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

          {/* Opción mesas base sin invitados falsos */}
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
                Gryffindor, Slytherin, Ravenclaw, Hufflepuff y Gran Comedor (sin cargar invitados de prueba).
              </p>
            </div>
          </label>

          {/* Botón dorado Ingresar al panel */}
          <button
            type="submit"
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
              boxShadow: '0 6px 20px rgba(212, 175, 55, 0.28)',
            }}
          >
            Ingresar al panel
            <ArrowRight size={18} />
          </button>
        </form>

        {/* Acceso opcional a datos demo + botón sutil para instalar PWA */}
        <div
          style={{
            marginTop: '16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          {onLoadDemo && (
            <button
              type="button"
              onClick={onLoadDemo}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'none',
                border: 'none',
                color: hpTheme.colors.textMuted,
                fontSize: '0.78rem',
                textDecoration: 'underline',
              }}
            >
              <RotateCcw size={13} />
              ¿Preferís explorar primero? Cargar datos de prueba (Demo)
            </button>
          )}

          <InstallAppButton label="Instalar en el celular" />
        </div>
      </div>
    </div>
  );
}
