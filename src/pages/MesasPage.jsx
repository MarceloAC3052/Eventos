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
  CASAS_META,
  CASAS_ORDEN,
  crearMesa,
  actualizarMesa,
  eliminarMesa,
  asignarFamiliaAMesa,
  crearMesasBaseSiVacio,
  siguienteNumeroParaCasa,
  formatOpcionMesaSelect,
  getEstadoDisponibilidadMesa,
} from '../services/mesasService';

const CASAS_ESTILOS = {
  gryffindor: {
    label: 'Gryffindor',
    accent: hpTheme.colors.gryffindor.light,
    main: hpTheme.colors.gryffindor.main,
    bg: hpTheme.colors.gryffindor.bg,
    text: hpTheme.colors.gryffindor.text,
    border: 'rgba(220, 38, 38, 0.45)',
    gradient: `linear-gradient(135deg, rgba(127, 29, 29, 0.36) 0%, ${hpTheme.colors.bgCard} 78%)`,
  },
  slytherin: {
    label: 'Slytherin',
    accent: hpTheme.colors.slytherin.light,
    main: hpTheme.colors.slytherin.main,
    bg: hpTheme.colors.slytherin.bg,
    text: hpTheme.colors.slytherin.text,
    border: 'rgba(22, 163, 74, 0.45)',
    gradient: `linear-gradient(135deg, rgba(20, 83, 45, 0.36) 0%, ${hpTheme.colors.bgCard} 78%)`,
  },
  ravenclaw: {
    label: 'Ravenclaw',
    accent: hpTheme.colors.ravenclaw.light,
    main: hpTheme.colors.ravenclaw.main,
    bg: hpTheme.colors.ravenclaw.bg,
    text: hpTheme.colors.ravenclaw.text,
    border: 'rgba(37, 99, 235, 0.45)',
    gradient: `linear-gradient(135deg, rgba(30, 58, 138, 0.36) 0%, ${hpTheme.colors.bgCard} 78%)`,
  },
  hufflepuff: {
    label: 'Hufflepuff',
    accent: hpTheme.colors.hufflepuff.light,
    main: hpTheme.colors.hufflepuff.main,
    bg: hpTheme.colors.hufflepuff.bg,
    text: hpTheme.colors.hufflepuff.text,
    border: 'rgba(202, 138, 4, 0.45)',
    gradient: `linear-gradient(135deg, rgba(133, 77, 14, 0.36) 0%, ${hpTheme.colors.bgCard} 78%)`,
  },
  gold: {
    label: 'Gran Comedor',
    accent: hpTheme.colors.gold,
    main: hpTheme.colors.goldDark,
    bg: 'rgba(212, 175, 55, 0.18)',
    text: hpTheme.colors.goldLight,
    border: 'rgba(212, 175, 55, 0.55)',
    gradient: `linear-gradient(135deg, rgba(153, 122, 21, 0.28) 0%, ${hpTheme.colors.bgCard} 75%)`,
  },
};

const CAPACIDADES_RAPIDAS = [8, 10, 12];

export default function MesasPage({ mesas = [], familias = [], onDataChange }) {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [mesaEditando, setMesaEditando] = useState(null);
  const [etiquetaMesa, setEtiquetaMesa] = useState('Mesa 1');
  const [capacidadMax, setCapacidadMax] = useState('10');
  const [color, setColor] = useState('gryffindor');
  const [guardando, setGuardando] = useState(false);
  const [creandoCasaKey, setCreandoCasaKey] = useState(null);

  const resumen = useMemo(() => {
    const capacidadTotal = mesas.reduce((acc, m) => acc + Number(m.capacidad_max || 0), 0);
    const totalOcupados = mesas.reduce((acc, m) => acc + m.ocupados, 0);
    const excedidas = mesas.filter((m) => m.excedida).length;
    return { capacidadTotal, totalOcupados, excedidas };
  }, [mesas]);

  const seccionesPorCasa = useMemo(() => {
    return CASAS_ORDEN.map((casaKey) => {
      const mesasCasa = mesas.filter((m) => (m.casa || m.color) === casaKey);
      const totalPersonas = mesasCasa.reduce((acc, m) => acc + m.ocupados, 0);
      const capacidadCasa = mesasCasa.reduce((acc, m) => acc + Number(m.capacidad_max || 0), 0);
      const excedidasCasa = mesasCasa.filter((m) => m.excedida).length;
      return {
        casaKey,
        meta: CASAS_META[casaKey],
        estilo: CASAS_ESTILOS[casaKey] || CASAS_ESTILOS.gold,
        mesas: mesasCasa,
        totalPersonas,
        capacidadCasa,
        excedidasCasa,
      };
    });
  }, [mesas]);

  const familiasSinMesa = useMemo(
    () => familias.filter((f) => !f.mesa_id || !mesas.some((m) => m.id === f.mesa_id)),
    [familias, mesas]
  );

  const abrirModalNueva = (casaInicial = 'gryffindor') => {
    const siguiente = siguienteNumeroParaCasa(mesas, casaInicial);
    setMesaEditando(null);
    setColor(casaInicial);
    setEtiquetaMesa(`Mesa ${siguiente}`);
    setCapacidadMax(casaInicial === 'gold' ? '12' : '10');
    setModalAbierto(true);
  };

  const abrirModalEditar = (mesa) => {
    setMesaEditando(mesa);
    setColor(mesa.casa || mesa.color || 'gryffindor');
    setEtiquetaMesa(mesa.etiquetaMesa || `Mesa ${mesa.numero || 1}`);
    setCapacidadMax(String(mesa.capacidad_max || 10));
    setModalAbierto(true);
  };

  const handleAgregarMesaRapidaEnCasa = async (casaKey) => {
    if (creandoCasaKey) return;
    setCreandoCasaKey(casaKey);
    try {
      const siguiente = siguienteNumeroParaCasa(mesas, casaKey);
      await crearMesa({
        color: casaKey,
        numero: siguiente,
        etiquetaMesa: `Mesa ${siguiente}`,
        capacidad_max: casaKey === 'gold' ? 12 : 10,
      });
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'No se pudo crear la nueva mesa.');
    } finally {
      setCreandoCasaKey(null);
    }
  };

  const handleGuardarMesa = async (e) => {
    e.preventDefault();
    if (!etiquetaMesa.trim() || guardando) return;

    setGuardando(true);
    try {
      if (mesaEditando) {
        await actualizarMesa(mesaEditando.id, {
          etiquetaMesa: etiquetaMesa.trim(),
          capacidad_max: Number(capacidadMax) || 10,
          color,
        });
      } else {
        await crearMesa({
          etiquetaMesa: etiquetaMesa.trim(),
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
        `¿Eliminar "${mesa.nombreCompleto}"? Las familias asignadas quedarán sin mesa.`
      )
    ) {
      try {
        await eliminarMesa(mesa.id, mesa.nombreCompleto);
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
        mesaDestino?.nombreCompleto || 'Sin mesa'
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
            {resumen.totalOcupados} / {resumen.capacidadTotal} lugares asignados · {mesas.length} mesa(s)
          </p>
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              color: hpTheme.colors.gold,
              fontSize: '1.35rem',
              marginTop: '2px',
            }}
          >
            Casas y Mesas
          </h2>
        </div>

        <button
          onClick={() => abrirModalNueva('gryffindor')}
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

      {/* Alerta global si alguna mesa individual supera capacidad */}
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
            Hay {resumen.excedidas} mesa(s) que superan su capacidad individual. Tocá{' '}
            <strong>+ Agregar mesa</strong> dentro de la casa y reasigná alguna familia o editá el cupo.
          </span>
        </div>
      )}

      {/* Estado vacío inicial con botón rápido para las 5 mesas base */}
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

      {/* Secciones agrupadas por Casa (4 Casas + Gran Comedor) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {seccionesPorCasa.map(({ casaKey, meta, estilo, mesas: mesasCasa, totalPersonas, capacidadCasa }) => {
          const esGranComedor = casaKey === 'gold';
          const creandoEstaCasa = creandoCasaKey === casaKey;

          return (
            <section
              key={casaKey}
              style={{
                background: estilo.gradient,
                border: `1px solid ${estilo.border}`,
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              {/* Encabezado de la Casa con resumen y botón + Agregar mesa */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '11px',
                      backgroundColor: estilo.bg,
                      border: `1px solid ${estilo.border}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: estilo.text,
                      flexShrink: 0,
                    }}
                  >
                    {esGranComedor ? <Crown size={20} /> : <Shield size={20} />}
                  </div>

                  <div>
                    <h3
                      style={{
                        fontFamily: hpTheme.fonts.heading,
                        fontSize: '1.1rem',
                        color: estilo.text,
                        letterSpacing: '0.03em',
                      }}
                    >
                      {meta.label}
                    </h3>
                    <p style={{ fontSize: '0.78rem', color: hpTheme.colors.textSecondary, marginTop: '2px' }}>
                      <strong>{mesasCasa.length}</strong> {mesasCasa.length === 1 ? 'mesa' : 'mesas'} ·{' '}
                      <strong style={{ color: hpTheme.colors.goldLight }}>{totalPersonas}</strong>{' '}
                      {totalPersonas === 1 ? 'persona' : 'personas'}
                      {capacidadCasa > 0 ? ` (cap. total ${capacidadCasa})` : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={creandoEstaCasa}
                  onClick={() => handleAgregarMesaRapidaEnCasa(casaKey)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    backgroundColor: 'rgba(15, 23, 42, 0.72)',
                    color: estilo.text,
                    border: `1px solid ${estilo.border}`,
                    borderRadius: '9px',
                    padding: '7px 12px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    opacity: creandoEstaCasa ? 0.65 : 1,
                  }}
                >
                  <Plus size={15} />
                  {creandoEstaCasa ? 'Agregando...' : 'Agregar mesa'}
                </button>
              </div>

              {/* Mesas individuales dentro de esta Casa */}
              {mesasCasa.length === 0 ? (
                <div
                  style={{
                    backgroundColor: 'rgba(15, 23, 42, 0.5)',
                    borderRadius: '11px',
                    padding: '14px',
                    fontSize: '0.82rem',
                    color: hpTheme.colors.textMuted,
                    textAlign: 'center',
                  }}
                >
                  Sin mesas en {meta.label}. Tocá <strong>+ Agregar mesa</strong> para crear Mesa 1.
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(265px, 1fr))',
                    gap: '12px',
                  }}
                >
                  {mesasCasa.map((mesa) => {
                    const porcentaje =
                      mesa.capacidad_max > 0
                        ? Math.min(Math.round((mesa.ocupados / mesa.capacidad_max) * 100), 100)
                        : 0;
                    const estadoDisp = getEstadoDisponibilidadMesa(mesa);
                    const colorEstadoDisp =
                      estadoDisp.tipo === 'excedida'
                        ? hpTheme.colors.gryffindor.text
                        : estadoDisp.tipo === 'completa'
                          ? hpTheme.colors.textSecondary
                          : hpTheme.colors.slytherin.text;
                    const familiasDisponibles = familias.filter((f) => f.mesa_id !== mesa.id);

                    return (
                      <div
                        key={mesa.id}
                        style={{
                          backgroundColor: 'rgba(15, 23, 42, 0.72)',
                          border: `1px solid ${
                            mesa.excedida ? hpTheme.colors.gryffindor.light : 'rgba(255,255,255,0.08)'
                          }`,
                          borderRadius: '12px',
                          padding: '13px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                        }}
                      >
                        {/* Cabecera de la mesa individual */}
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '8px',
                          }}
                        >
                          <div>
                            <h4
                              style={{
                                fontFamily: hpTheme.fonts.heading,
                                fontSize: '0.96rem',
                                color: hpTheme.colors.goldLight,
                              }}
                            >
                              {mesa.etiquetaMesa}
                            </h4>
                            <p style={{ fontSize: '0.75rem', color: hpTheme.colors.textMuted, marginTop: '2px', lineHeight: 1.35 }}>
                              <strong
                                style={{
                                  color: mesa.excedida
                                    ? hpTheme.colors.gryffindor.text
                                    : hpTheme.colors.textPrimary,
                                }}
                              >
                                {mesa.ocupados} / {mesa.capacidad_max} lugares
                              </strong>{' '}
                              ·{' '}
                              <span style={{ color: colorEstadoDisp, fontWeight: 600 }}>
                                {estadoDisp.texto}
                              </span>
                            </p>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <button
                              type="button"
                              onClick={() => abrirModalEditar(mesa)}
                              title="Editar capacidad y nombre de esta mesa"
                              style={{
                                background: 'rgba(30, 34, 51, 0.85)',
                                border: `1px solid ${hpTheme.colors.borderGold}`,
                                borderRadius: '7px',
                                color: hpTheme.colors.goldLight,
                                padding: '5px',
                                display: 'flex',
                              }}
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEliminarMesa(mesa)}
                              title="Eliminar esta mesa"
                              style={{
                                background: 'rgba(30, 34, 51, 0.85)',
                                border: '1px solid rgba(220, 38, 38, 0.35)',
                                borderRadius: '7px',
                                color: hpTheme.colors.gryffindor.text,
                                padding: '5px',
                                display: 'flex',
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        {/* Barra de ocupación individual */}
                        <div>
                          <div
                            style={{
                              height: '6px',
                              backgroundColor: '#090E1C',
                              borderRadius: '999px',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${porcentaje}%`,
                                height: '100%',
                                backgroundColor: mesa.excedida
                                  ? hpTheme.colors.gryffindor.light
                                  : estilo.accent,
                                transition: 'width 0.25s ease',
                              }}
                            />
                          </div>

                          {mesa.excedida && (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px',
                                marginTop: '6px',
                                color: hpTheme.colors.gryffindor.text,
                                fontSize: '0.75rem',
                                fontWeight: 600,
                              }}
                            >
                              <AlertTriangle size={13} />
                              <span>
                                Supera la capacidad por {mesa.ocupados - mesa.capacidad_max} lugar(es)
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Familias asignadas a esta mesa */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {mesa.familias.length === 0 ? (
                            <p
                              style={{
                                fontSize: '0.76rem',
                                color: hpTheme.colors.textMuted,
                                fontStyle: 'italic',
                              }}
                            >
                              Mesa libre.
                            </p>
                          ) : (
                            mesa.familias.map((fam) => (
                              <div
                                key={fam.id}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: '6px',
                                  backgroundColor: hpTheme.colors.bgCard,
                                  borderRadius: '8px',
                                  padding: '7px 9px',
                                  border: '1px solid rgba(255,255,255,0.05)',
                                }}
                              >
                                <div style={{ minWidth: 0 }}>
                                  <p
                                    style={{
                                      fontSize: '0.82rem',
                                      color: hpTheme.colors.textPrimary,
                                      fontWeight: 500,
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {fam.nombre}
                                  </p>
                                  <p style={{ fontSize: '0.7rem', color: hpTheme.colors.textMuted }}>
                                    {fam.cantidad_personas}{' '}
                                    {fam.cantidad_personas === 1 ? 'persona' : 'personas'}
                                  </p>
                                </div>

                                <select
                                  aria-label={`Cambiar mesa de ${fam.nombre}`}
                                  value={mesa.id}
                                  onChange={(e) => handleAsignarFamilia(fam.id, e.target.value)}
                                  style={{
                                    backgroundColor: hpTheme.colors.bgPrimary,
                                    color: hpTheme.colors.goldLight,
                                    border: `1px solid ${hpTheme.colors.borderGold}`,
                                    borderRadius: '7px',
                                    padding: '4px 6px',
                                    fontSize: '0.72rem',
                                    maxWidth: '175px',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <option value="">Sin mesa</option>
                                  {mesas.map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {formatOpcionMesaSelect(m)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Selector rápido para traer una familia a esta mesa */}
                        {familiasDisponibles.length > 0 && (
                          <select
                            value=""
                            onChange={(e) => handleAsignarFamilia(e.target.value, mesa.id)}
                            style={{
                              ...inputStyle,
                              padding: '7px 9px',
                              fontSize: '0.76rem',
                              color: hpTheme.colors.goldLight,
                              cursor: 'pointer',
                            }}
                          >
                            <option value="">+ Asignar familia a {mesa.etiquetaMesa}...</option>
                            {familiasDisponibles.map((fam) => {
                              const mesaActual = mesas.find((m) => m.id === fam.mesa_id)?.nombreCompleto;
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
              )}
            </section>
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
                    maxWidth: '220px',
                  }}
                >
                  <option value="">Elegir mesa...</option>
                  {mesas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {formatOpcionMesaSelect(m)}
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
          <span>Todas las familias cargadas tienen una mesa específica asignada.</span>
        </div>
      )}

      {/* Modal Crear / Editar Mesa Individual */}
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
                {mesaEditando ? 'Editar Mesa' : 'Nueva Mesa'}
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
              <label
                style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  color: hpTheme.colors.goldLight,
                  marginBottom: '6px',
                }}
              >
                Casa
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                {CASAS_ORDEN.map((key) => {
                  const cfg = CASAS_ESTILOS[key];
                  const selected = color === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setColor(key);
                        if (!mesaEditando) {
                          const sig = siguienteNumeroParaCasa(mesas, key);
                          setEtiquetaMesa(`Mesa ${sig}`);
                        }
                      }}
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

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  color: hpTheme.colors.goldLight,
                  marginBottom: '5px',
                }}
              >
                Nombre / Número de mesa
              </label>
              <input
                type="text"
                required
                placeholder="Ej. Mesa 1, Mesa 2, Mesa Principal"
                value={etiquetaMesa}
                onChange={(e) => setEtiquetaMesa(e.target.value)}
                style={inputStyle}
              />
              <p style={{ fontSize: '0.72rem', color: hpTheme.colors.textMuted, marginTop: '4px' }}>
                Se mostrará como:{' '}
                <strong style={{ color: hpTheme.colors.goldLight }}>
                  {CASAS_META[color]?.label || 'Gran Comedor'} · {etiquetaMesa.trim() || 'Mesa 1'}
                </strong>
              </p>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  color: hpTheme.colors.goldLight,
                  marginBottom: '5px',
                }}
              >
                Capacidad máxima de esta mesa (lugares)
              </label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={capacidadMax}
                  onChange={(e) => setCapacidadMax(e.target.value)}
                  style={{ ...inputStyle, flex: 1 }}
                />
                <div style={{ display: 'flex', gap: '5px' }}>
                  {CAPACIDADES_RAPIDAS.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCapacidadMax(String(num))}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: `1px solid ${
                          Number(capacidadMax) === num
                            ? hpTheme.colors.gold
                            : hpTheme.colors.borderGold
                        }`,
                        backgroundColor:
                          Number(capacidadMax) === num
                            ? 'rgba(212, 175, 55, 0.22)'
                            : hpTheme.colors.bgPrimary,
                        color: hpTheme.colors.goldLight,
                        fontSize: '0.78rem',
                        fontWeight: 600,
                      }}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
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
                opacity: guardando ? 0.7 : 1,
              }}
            >
              {guardando ? 'Guardando...' : mesaEditando ? 'Guardar cambios' : 'Crear mesa'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
