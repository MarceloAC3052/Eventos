import { useMemo, useState } from 'react';
import {
  Plus,
  Crown,
  Shield,
  AlertTriangle,
  Pencil,
  Trash2,
  X,
  Users,
  UserCheck,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import {
  crearMesa,
  actualizarMesa,
  eliminarMesa,
  asignarFamiliaAMesa,
  crearMesasBaseSiVacio,
} from '../services/mesasService';

const CASAS_ESTILOS = {
  gryffindor: {
    label: 'Gryffindor',
    accent: hpTheme.colors.gryffindor.light,
    main: hpTheme.colors.gryffindor.main,
    bg: hpTheme.colors.gryffindor.bg,
    text: hpTheme.colors.gryffindor.text,
    border: 'rgba(220, 38, 38, 0.45)',
    gradient: `linear-gradient(135deg, rgba(127, 29, 29, 0.42) 0%, ${hpTheme.colors.bgCard} 75%)`,
  },
  slytherin: {
    label: 'Slytherin',
    accent: hpTheme.colors.slytherin.light,
    main: hpTheme.colors.slytherin.main,
    bg: hpTheme.colors.slytherin.bg,
    text: hpTheme.colors.slytherin.text,
    border: 'rgba(22, 163, 74, 0.45)',
    gradient: `linear-gradient(135deg, rgba(20, 83, 45, 0.42) 0%, ${hpTheme.colors.bgCard} 75%)`,
  },
  ravenclaw: {
    label: 'Ravenclaw',
    accent: hpTheme.colors.ravenclaw.light,
    main: hpTheme.colors.ravenclaw.main,
    bg: hpTheme.colors.ravenclaw.bg,
    text: hpTheme.colors.ravenclaw.text,
    border: 'rgba(37, 99, 235, 0.45)',
    gradient: `linear-gradient(135deg, rgba(30, 58, 138, 0.42) 0%, ${hpTheme.colors.bgCard} 75%)`,
  },
  hufflepuff: {
    label: 'Hufflepuff',
    accent: hpTheme.colors.hufflepuff.light,
    main: hpTheme.colors.hufflepuff.main,
    bg: hpTheme.colors.hufflepuff.bg,
    text: hpTheme.colors.hufflepuff.text,
    border: 'rgba(202, 138, 4, 0.45)',
    gradient: `linear-gradient(135deg, rgba(133, 77, 14, 0.42) 0%, ${hpTheme.colors.bgCard} 75%)`,
  },
  gold: {
    label: 'Gran Comedor (Dorado)',
    accent: hpTheme.colors.gold,
    main: hpTheme.colors.goldDark,
    bg: 'rgba(212, 175, 55, 0.18)',
    text: hpTheme.colors.goldLight,
    border: 'rgba(212, 175, 55, 0.55)',
    gradient: `linear-gradient(135deg, rgba(153, 122, 21, 0.32) 0%, ${hpTheme.colors.bgCard} 70%)`,
  },
};

export default function MesasPage({ mesas = [], familias = [], onDataChange }) {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [mesaEditando, setMesaEditando] = useState(null);
  const [nombre, setNombre] = useState('');
  const [capacidadMax, setCapacidadMax] = useState('10');
  const [color, setColor] = useState('gryffindor');
  const [guardando, setGuardando] = useState(false);

  const resumen = useMemo(() => {
    const capacidadTotal = mesas.reduce((acc, m) => acc + Number(m.capacidad_max || 0), 0);
    const totalOcupados = mesas.reduce((acc, m) => acc + m.ocupados, 0);
    const excedidas = mesas.filter((m) => m.excedida).length;
    return { capacidadTotal, totalOcupados, excedidas };
  }, [mesas]);

  const familiasSinMesa = useMemo(
    () => familias.filter((f) => !f.mesa_id || !mesas.some((m) => m.id === f.mesa_id)),
    [familias, mesas]
  );

  const abrirModalNueva = () => {
    setMesaEditando(null);
    setNombre('');
    setCapacidadMax('10');
    setColor('gryffindor');
    setModalAbierto(true);
  };

  const abrirModalEditar = (mesa) => {
    setMesaEditando(mesa);
    setNombre(mesa.nombre);
    setCapacidadMax(String(mesa.capacidad_max));
    setColor(mesa.color || 'gryffindor');
    setModalAbierto(true);
  };

  const handleGuardarMesa = async (e) => {
    e.preventDefault();
    if (!nombre.trim() || guardando) return;

    setGuardando(true);
    try {
      if (mesaEditando) {
        await actualizarMesa(mesaEditando.id, {
          nombre,
          capacidad_max: Number(capacidadMax) || 10,
          color,
        });
      } else {
        await crearMesa({
          nombre,
          capacidad_max: Number(capacidadMax) || 10,
          color,
        });
      }

      setModalAbierto(false);
      setMesaEditando(null);
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'Error al guardar la mesa.');
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarMesa = async (mesa) => {
    if (
      window.confirm(
        `¿Eliminar la mesa "${mesa.nombre}"? Las familias asignadas quedarán sin mesa.`
      )
    ) {
      try {
        await eliminarMesa(mesa.id, mesa.nombre);
        await onDataChange();
      } catch (err) {
        window.alert(err?.message || 'Error al eliminar la mesa.');
      }
    }
  };

  const handleAsignarFamilia = async (familiaId, nuevaMesaId) => {
    if (!familiaId) return;
    const fam = familias.find((f) => f.id === familiaId);
    const mesaDestino = mesas.find((m) => m.id === nuevaMesaId);
    try {
      await asignarFamiliaAMesa(
        familiaId,
        nuevaMesaId || null,
        fam?.nombre || '',
        mesaDestino?.nombre || 'Sin mesa'
      );
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'Error al asignar mesa.');
    }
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
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Encabezado */}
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
            {resumen.totalOcupados} / {resumen.capacidadTotal} lugares asignados · {mesas.length} mesas
          </p>
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              color: hpTheme.colors.gold,
              fontSize: '1.35rem',
              marginTop: '2px',
            }}
          >
            Mesas y Casas
          </h2>
        </div>

        <button
          onClick={abrirModalNueva}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: hpTheme.colors.gold,
            color: hpTheme.colors.bgPrimary,
            border: 'none',
            borderRadius: '10px',
            padding: '10px 14px',
            fontWeight: 700,
            fontSize: '0.85rem',
          }}
        >
          <Plus size={18} />
          Nueva mesa
        </button>
      </div>

      {/* Alerta global si alguna mesa supera capacidad */}
      {resumen.excedidas > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            backgroundColor: hpTheme.colors.gryffindor.bg,
            border: `1px solid ${hpTheme.colors.gryffindor.light}`,
            borderRadius: '12px',
            padding: '10px 14px',
            color: hpTheme.colors.gryffindor.text,
            fontSize: '0.84rem',
          }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <span>
            Hay {resumen.excedidas} mesa(s) que superan su capacidad máxima. Reasigná alguna familia o ampliá el cupo.
          </span>
        </div>
      )}

      {/* Estado vacío con botón rápido para cargar las 5 mesas base */}
      {mesas.length === 0 && (
        <div
          style={{
            backgroundColor: hpTheme.colors.bgCard,
            border: `1px solid ${hpTheme.colors.borderGold}`,
            borderRadius: '14px',
            padding: '24px 16px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <p style={{ color: hpTheme.colors.textSecondary, fontSize: '0.9rem' }}>
            Todavía no hay mesas creadas para este evento.
          </p>
          <button
            type="button"
            disabled={guardando}
            onClick={async () => {
              setGuardando(true);
              try {
                await crearMesasBaseSiVacio();
                await onDataChange();
              } catch (err) {
                window.alert(err?.message || 'No se pudieron crear las mesas base.');
              } finally {
                setGuardando(false);
              }
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              backgroundColor: hpTheme.colors.gold,
              color: hpTheme.colors.bgPrimary,
              border: 'none',
              borderRadius: '10px',
              padding: '10px 16px',
              fontWeight: 700,
              fontSize: '0.86rem',
            }}
          >
            <Shield size={16} />
            {guardando ? 'Creando mesas...' : 'Cargar las 5 mesas base de Hogwarts'}
          </button>
        </div>
      )}

      {/* Grilla de Mesas */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '14px',
        }}
      >
        {mesas.map((mesa) => {
          const estilo = CASAS_ESTILOS[mesa.color] || CASAS_ESTILOS.gold;
          const esGranComedor =
            mesa.color === 'gold' || mesa.nombre.toLowerCase().includes('gran comedor');
          const porcentaje =
            mesa.capacidad_max > 0
              ? Math.min(Math.round((mesa.ocupados / mesa.capacidad_max) * 100), 100)
              : 0;
          const familiasDisponibles = familias.filter((f) => f.mesa_id !== mesa.id);

          return (
            <div
              key={mesa.id}
              style={{
                gridColumn: esGranComedor ? '1 / -1' : 'auto',
                background: estilo.gradient,
                border: `1px solid ${mesa.excedida ? hpTheme.colors.gryffindor.light : estilo.border}`,
                borderRadius: '14px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {/* Cabecera de la mesa */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      backgroundColor: estilo.bg,
                      border: `1px solid ${estilo.border}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: estilo.text,
                      flexShrink: 0,
                    }}
                  >
                    {esGranComedor ? <Crown size={18} /> : <Shield size={18} />}
                  </div>
                  <div>
                    <h3
                      style={{
                        fontFamily: hpTheme.fonts.heading,
                        fontSize: '1.05rem',
                        color: estilo.text,
                      }}
                    >
                      {mesa.nombre}
                    </h3>
                    <span style={{ fontSize: '0.75rem', color: hpTheme.colors.textMuted }}>
                      {mesa.familias.length} familia(s) ·{' '}
                      <strong style={{ color: mesa.excedida ? hpTheme.colors.gryffindor.text : hpTheme.colors.goldLight }}>
                        {mesa.ocupados} / {mesa.capacidad_max}
                      </strong>{' '}
                      lugares
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <button
                    onClick={() => abrirModalEditar(mesa)}
                    title="Editar mesa"
                    style={{
                      background: 'rgba(15, 23, 42, 0.45)',
                      border: `1px solid ${hpTheme.colors.borderGold}`,
                      borderRadius: '8px',
                      color: hpTheme.colors.goldLight,
                      padding: '6px',
                      display: 'flex',
                    }}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => handleEliminarMesa(mesa)}
                    title="Eliminar mesa"
                    style={{
                      background: 'rgba(15, 23, 42, 0.45)',
                      border: `1px solid rgba(220, 38, 38, 0.35)`,
                      borderRadius: '8px',
                      color: hpTheme.colors.gryffindor.text,
                      padding: '6px',
                      display: 'flex',
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Barra de ocupación */}
              <div>
                <div
                  style={{
                    height: '7px',
                    backgroundColor: 'rgba(15, 23, 42, 0.75)',
                    borderRadius: '999px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${porcentaje}%`,
                      height: '100%',
                      backgroundColor: mesa.excedida ? hpTheme.colors.gryffindor.light : estilo.accent,
                      transition: 'width 0.25s ease',
                    }}
                  />
                </div>

                {mesa.excedida && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginTop: '7px',
                      color: hpTheme.colors.gryffindor.text,
                      fontSize: '0.78rem',
                      fontWeight: 600,
                    }}
                  >
                    <AlertTriangle size={14} />
                    <span>
                      Supera la capacidad por {mesa.ocupados - mesa.capacidad_max} lugar(es)
                    </span>
                  </div>
                )}
              </div>

              {/* Familias asignadas */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {mesa.familias.length === 0 ? (
                  <p style={{ fontSize: '0.8rem', color: hpTheme.colors.textMuted, fontStyle: 'italic' }}>
                    Sin familias asignadas todavía.
                  </p>
                ) : (
                  mesa.familias.map((fam) => (
                    <div
                      key={fam.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        backgroundColor: 'rgba(15, 23, 42, 0.65)',
                        borderRadius: '9px',
                        padding: '8px 10px',
                        border: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <p
                          style={{
                            fontSize: '0.85rem',
                            color: hpTheme.colors.textPrimary,
                            fontWeight: 500,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {fam.nombre}
                        </p>
                        <p style={{ fontSize: '0.72rem', color: hpTheme.colors.textMuted }}>
                          {fam.cantidad_personas} integrante(s)
                        </p>
                      </div>

                      <select
                        aria-label={`Cambiar mesa de ${fam.nombre}`}
                        value={mesa.id}
                        onChange={(e) => handleAsignarFamilia(fam.id, e.target.value)}
                        style={{
                          backgroundColor: hpTheme.colors.bgCard,
                          color: hpTheme.colors.goldLight,
                          border: `1px solid ${hpTheme.colors.borderGold}`,
                          borderRadius: '8px',
                          padding: '4px 8px',
                          fontSize: '0.74rem',
                          maxWidth: '130px',
                          cursor: 'pointer',
                        }}
                      >
                        <option value="">Sin mesa</option>
                        {mesas.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))
                )}
              </div>

              {/* Selector rápido para asignar familia a esta mesa */}
              {familiasDisponibles.length > 0 && (
                <select
                  value=""
                  onChange={(e) => handleAsignarFamilia(e.target.value, mesa.id)}
                  style={{
                    ...inputStyle,
                    padding: '8px 10px',
                    fontSize: '0.8rem',
                    color: hpTheme.colors.goldLight,
                    backgroundColor: 'rgba(15, 23, 42, 0.7)',
                    cursor: 'pointer',
                  }}
                >
                  <option value="">+ Asignar familia a {mesa.nombre}...</option>
                  {familiasDisponibles.map((fam) => {
                    const mesaActual = mesas.find((m) => m.id === fam.mesa_id)?.nombre;
                    return (
                      <option key={fam.id} value={fam.id}>
                        {fam.nombre} ({fam.invitados.length} pers.)
                        {mesaActual ? ` · en ${mesaActual}` : ' · sin mesa'}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>
          );
        })}
      </div>

      {/* Familias sin mesa asignada */}
      {familiasSinMesa.length > 0 && (
        <div
          style={{
            backgroundColor: hpTheme.colors.bgCard,
            border: `1px solid ${hpTheme.colors.borderGold}`,
            borderRadius: '14px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={17} color={hpTheme.colors.hufflepuff.text} />
            <h3
              style={{
                fontFamily: hpTheme.fonts.heading,
                fontSize: '0.96rem',
                color: hpTheme.colors.hufflepuff.text,
              }}
            >
              Familias sin mesa asignada ({familiasSinMesa.length})
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {familiasSinMesa.map((fam) => (
              <div
                key={fam.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  backgroundColor: hpTheme.colors.bgSecondary,
                  borderRadius: '10px',
                  padding: '9px 12px',
                }}
              >
                <div>
                  <p style={{ fontSize: '0.88rem', fontWeight: 500 }}>{fam.nombre}</p>
                  <p style={{ fontSize: '0.75rem', color: hpTheme.colors.textMuted }}>
                    {fam.invitados.length} integrante(s)
                  </p>
                </div>

                <select
                  value=""
                  onChange={(e) => handleAsignarFamilia(fam.id, e.target.value)}
                  style={{
                    backgroundColor: hpTheme.colors.bgPrimary,
                    color: hpTheme.colors.goldLight,
                    border: `1px solid ${hpTheme.colors.borderGold}`,
                    borderRadius: '8px',
                    padding: '6px 10px',
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                  }}
                >
                  <option value="">Elegir mesa...</option>
                  {mesas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre} ({m.ocupados}/{m.capacidad_max})
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {familiasSinMesa.length === 0 && familias.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: hpTheme.colors.slytherin.text,
            fontSize: '0.8rem',
            padding: '2px 4px',
          }}
        >
          <UserCheck size={15} />
          <span>Todas las familias cargadas tienen una mesa asignada.</span>
        </div>
      )}

      {/* Modal Crear / Editar Mesa */}
      {modalAbierto && (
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
            onSubmit={handleGuardarMesa}
            style={{
              backgroundColor: hpTheme.colors.bgCard,
              border: `1px solid ${hpTheme.colors.borderGold}`,
              borderRadius: '14px',
              padding: '18px',
              width: '100%',
              maxWidth: '420px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: hpTheme.fonts.heading, color: hpTheme.colors.gold }}>
                {mesaEditando ? 'Editar Mesa' : 'Nueva Mesa Mágica'}
              </h3>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                style={{ background: 'none', border: 'none', color: hpTheme.colors.textMuted }}
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                Nombre de la mesa
              </label>
              <input
                type="text"
                required
                placeholder="Ej. Gryffindor 2, Mesa Amigos, Gran Comedor"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                Capacidad máxima (lugares)
              </label>
              <input
                type="number"
                min="1"
                max="100"
                required
                value={capacidadMax}
                onChange={(e) => setCapacidadMax(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '6px' }}>
                Color / Casa
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                {Object.entries(CASAS_ESTILOS).map(([key, cfg]) => {
                  const selected = color === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setColor(key)}
                      style={{
                        gridColumn: key === 'gold' ? '1 / -1' : 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '9px 10px',
                        borderRadius: '10px',
                        backgroundColor: selected ? cfg.bg : hpTheme.colors.bgPrimary,
                        border: `1px solid ${selected ? cfg.accent : 'rgba(255,255,255,0.08)'}`,
                        color: selected ? cfg.text : hpTheme.colors.textSecondary,
                        fontSize: '0.82rem',
                        fontWeight: selected ? 600 : 400,
                      }}
                    >
                      <span
                        style={{
                          width: '12px',
                          height: '12px',
                          borderRadius: '999px',
                          backgroundColor: cfg.accent,
                          flexShrink: 0,
                        }}
                      />
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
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
              {mesaEditando ? 'Guardar cambios' : 'Crear mesa'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
