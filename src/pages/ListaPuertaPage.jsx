import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Printer,
  RefreshCw,
  Users,
  CheckCircle2,
  Shield,
  ArrowDownAZ,
  LayoutGrid,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import { formatearFechaLarga } from '../services/eventoService';
import { CASAS_META, CASAS_ORDEN } from '../services/mesasService';

const MENU_LABELS = {
  normal: '',
  infantil: 'Infantil',
  vegetariano: 'Vegetariano',
  celiaco: 'Celíaco',
};

const normalizarClaveOrden = (texto = '') =>
  texto
    .trim()
    .replace(/^familia\s+/i, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const formatFechaHoraImpresion = (fechaDate) =>
  new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(fechaDate);

const construirCasillerosIntegrantes = (familia, cantidadTotal) => {
  const nombreFamNorm = (familia.nombre || '').trim().toLowerCase();
  const listaRaw = Array.isArray(familia.invitados) ? familia.invitados : [];

  const integrantesValidos = listaRaw
    .map((inv, idx) => {
      const nombre = (inv?.nombre || '').trim();
      const esPlaceholderNumerado =
        nombre.toLowerCase() === `${nombreFamNorm} #${idx + 1}` ||
        nombre.toLowerCase() === `invitado #${idx + 1}`;
      return {
        id: inv?.id || `${familia.id}-${idx + 1}`,
        nombre: esPlaceholderNumerado ? '' : nombre,
        menuTag: MENU_LABELS[inv?.tipo_menu] || '',
      };
    })
    .filter((i) => i.nombre || listaRaw.length > 0);

  const total = Math.max(1, cantidadTotal, integrantesValidos.length);
  const resultado = [];

  for (let i = 0; i < total; i += 1) {
    const item = integrantesValidos[i];
    if (item && item.nombre) {
      resultado.push(item);
    } else {
      resultado.push({
        id: `${familia.id}-slot-${i + 1}`,
        nombre: '',
        menuTag: item?.menuTag || '',
      });
    }
  }

  return resultado;
};

function BloqueFamiliaPortero({ item }) {
  const casilleros = construirCasillerosIntegrantes(item.familia, item.cantidad);

  return (
    <article
      className="print-avoid-break"
      style={{
        border: '1px solid #94A3B8',
        borderRadius: '5px',
        backgroundColor: '#FFFFFF',
        display: 'flex',
        alignItems: 'stretch',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      {/* Columna principal: Familia + Casa/Mesa + grilla 2 columnas de casilleros individuales */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          padding: '7px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        {/* Encabezado de la familia */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            gap: '4px 6px',
            borderBottom: '1px solid #E2E8F0',
            paddingBottom: '4px',
          }}
        >
          <span
            style={{
              fontWeight: 700,
              color: '#111111',
              fontSize: '9.8pt',
              lineHeight: 1.2,
            }}
          >
            {item.familia.nombre}
          </span>
          <span style={{ color: '#64748B', fontSize: '8.5pt' }}>·</span>
          <span
            style={{
              fontWeight: 600,
              color: '#334155',
              fontSize: '8.6pt',
              lineHeight: 1.2,
            }}
          >
            {item.nombreMesa}
          </span>
        </div>

        {/* Grilla compacta de 2 columnas con casillero individual por integrante */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '4px 12px',
          }}
        >
          {casilleros.map((persona) => (
            <div
              key={persona.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                minWidth: 0,
                fontSize: '8.9pt',
                color: '#111111',
                lineHeight: 1.25,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  display: 'inline-block',
                  width: '13px',
                  height: '13px',
                  border: '1.5px solid #111111',
                  borderRadius: '2px',
                  flexShrink: 0,
                  backgroundColor: '#FFFFFF',
                }}
              />
              {persona.nombre ? (
                <span
                  style={{
                    overflowWrap: 'anywhere',
                    fontWeight: 500,
                  }}
                >
                  {persona.nombre}
                  {persona.menuTag && (
                    <span style={{ color: '#475569', fontSize: '8pt', fontWeight: 600 }}>
                      {' '}
                      ({persona.menuTag})
                    </span>
                  )}
                </span>
              ) : (
                <span
                  style={{
                    flex: 1,
                    borderBottom: '1px dotted #94A3B8',
                    height: '12px',
                    maxWidth: '115px',
                  }}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Columna derecha: espacio manuscrito para conteo de ingreso (___ / N) */}
      <div
        style={{
          width: '74px',
          flexShrink: 0,
          borderLeft: '1px solid #CBD5E1',
          backgroundColor: '#F8FAFC',
          padding: '6px 6px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: '3px',
        }}
      >
        <span
          style={{
            fontSize: '6.8pt',
            color: '#475569',
            textTransform: 'uppercase',
            fontWeight: 600,
            letterSpacing: '0.03em',
          }}
        >
          Ingresó
        </span>
        <span
          style={{
            fontSize: '9.8pt',
            fontWeight: 700,
            color: '#111111',
            whiteSpace: 'nowrap',
          }}
        >
          ___ / {item.cantidad}
        </span>
      </div>
    </article>
  );
}

function HojaListaPuerta({
  evento,
  resumen,
  modoOrden,
  filasAlfabeticas,
  gruposPorMesa,
  nombreFiltroMesa,
  fechaImpresion,
}) {
  const quinceanera = evento?.nombre_quinceanera || 'Fiorella';
  const horaMostrada = evento?.hora && evento.hora !== '21:00' ? evento.hora : '22:00';
  const salonMostrado =
    evento?.salon && evento.salon.trim().toLowerCase() !== 'el gran comedor'
      ? evento.salon
      : 'Vallejo Eventos';

  const sinResultados =
    modoOrden === 'alfabetico' ? filasAlfabeticas.length === 0 : gruposPorMesa.length === 0;

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '100%',
        boxSizing: 'border-box',
        backgroundColor: '#FFFFFF',
        color: '#111111',
        fontFamily: "'Inter', Arial, sans-serif",
      }}
    >
      {/* Encabezado limpio para puerta */}
      <header
        style={{
          borderBottom: '2px solid #111111',
          paddingBottom: '9px',
          marginBottom: '12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '8px 12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h1
            style={{
              fontSize: '15pt',
              fontWeight: 700,
              color: '#111111',
              margin: 0,
              lineHeight: 1.2,
            }}
          >
            Control de ingreso · 15 años de {quinceanera}
          </h1>
          <p style={{ fontSize: '8.8pt', color: '#333333', marginTop: '3px' }}>
            <strong style={{ textTransform: 'capitalize' }}>
              {formatearFechaLarga(evento?.fecha || '2027-03-06')}
            </strong>
            {` · ${horaMostrada} hs · ${salonMostrado}`}
          </p>
        </div>

        <div style={{ textAlign: 'right', fontSize: '8pt', color: '#444444' }}>
          <div>Impreso: {fechaImpresion} hs</div>
          <div>
            Orden: {modoOrden === 'alfabetico' ? 'Alfabético (A–Z)' : 'Por Casa / Mesa'}
            {nombreFiltroMesa ? ` · ${nombreFiltroMesa}` : ''}
          </div>
        </div>
      </header>

      {/* Resumen superior simplificado */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '8px',
          marginBottom: '14px',
        }}
      >
        <div
          style={{
            border: '1px solid #94A3B8',
            borderRadius: '5px',
            padding: '7px 10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '6px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: '7.5pt', color: '#475569', textTransform: 'uppercase', fontWeight: 600 }}>
              Total en lista
            </div>
            <div style={{ fontSize: '7.5pt', color: '#64748B', marginTop: '1px' }}>
              {resumen.totalFamilias} {resumen.totalFamilias === 1 ? 'familia' : 'familias'}
            </div>
          </div>
          <div style={{ fontSize: '12.5pt', fontWeight: 700, color: '#111111', whiteSpace: 'nowrap' }}>
            {resumen.totalPersonas} {resumen.totalPersonas === 1 ? 'persona' : 'personas'}
          </div>
        </div>

        <div
          style={{
            border: '1px solid #94A3B8',
            borderRadius: '5px',
            padding: '7px 10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '6px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: '7.5pt', color: '#475569', textTransform: 'uppercase', fontWeight: 600 }}>
              Confirmados (ref.)
            </div>
            <div style={{ fontSize: '7.5pt', color: '#64748B', marginTop: '1px' }}>
              Registrados en sistema
            </div>
          </div>
          <div style={{ fontSize: '12.5pt', fontWeight: 700, color: '#111111', whiteSpace: 'nowrap' }}>
            {resumen.totalConfirmadosReferencia}
          </div>
        </div>
      </section>

      {/* Bloques por familia con casillero individual */}
      {sinResultados ? (
        <div
          style={{
            border: '1px solid #CBD5E1',
            borderRadius: '6px',
            padding: '20px',
            textAlign: 'center',
            color: '#475569',
            fontSize: '9.5pt',
          }}
        >
          No hay familias registradas para el filtro seleccionado.
        </div>
      ) : modoOrden === 'alfabetico' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filasAlfabeticas.map((item) => (
            <BloqueFamiliaPortero key={item.familia.id} item={item} />
          ))}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {gruposPorMesa.map((grupo) => (
            <section key={grupo.mesaId || 'sin-mesa'} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div
                className="print-avoid-break"
                style={{
                  backgroundColor: '#F1F5F9',
                  border: '1px solid #94A3B8',
                  borderRadius: '5px',
                  padding: '6px 10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '9.5pt',
                  fontWeight: 700,
                  color: '#111111',
                }}
              >
                <span>{grupo.nombreMesa}</span>
                <span style={{ fontSize: '8.4pt', fontWeight: 600, color: '#334155' }}>
                  {grupo.totalPersonas} {grupo.totalPersonas === 1 ? 'persona' : 'personas'} ·{' '}
                  {grupo.filas.length} {grupo.filas.length === 1 ? 'familia' : 'familias'}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                {grupo.filas.map((item) => (
                  <BloqueFamiliaPortero key={item.familia.id} item={item} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Pie simple para anotaciones en puerta */}
      <footer
        className="print-avoid-break"
        style={{
          marginTop: '16px',
          paddingTop: '10px',
          borderTop: '1px solid #94A3B8',
          fontSize: '8.5pt',
          color: '#334155',
        }}
      >
        <div style={{ fontWeight: 700, color: '#111111', marginBottom: '6px' }}>
          Notas de puerta:
        </div>
        <div style={{ borderBottom: '1px solid #CBD5E1', height: '20px' }} />
        <div style={{ borderBottom: '1px solid #CBD5E1', height: '20px' }} />
      </footer>
    </div>
  );
}

export default function ListaPuertaPage({
  familias = [],
  mesas = [],
  evento = null,
  onDataChange,
  onVolver,
}) {
  const [modoOrden, setModoOrden] = useState('alfabetico'); // 'alfabetico' | 'mesa'
  const [filtroMesaId, setFiltroMesaId] = useState('todas'); // 'todas' | 'sin_mesa' | 'casa:...' | <mesa.id>
  const [actualizando, setActualizando] = useState(false);
  const [fechaImpresion, setFechaImpresion] = useState(() =>
    formatFechaHoraImpresion(new Date())
  );

  // Filas base filtradas por Casa / Mesa
  const filasBase = useMemo(() => {
    const ordenMesas = new Map();
    mesas.forEach((m, idx) => ordenMesas.set(m.id, idx));

    return familias
      .filter((fam) => {
        if (filtroMesaId === 'todas') return true;
        if (filtroMesaId === 'sin_mesa') return !fam.mesa_id;
        if (filtroMesaId.startsWith('casa:')) {
          const casaKey = filtroMesaId.slice(5);
          const mesaObj = mesas.find((m) => m.id === fam.mesa_id);
          return mesaObj && (mesaObj.casa || mesaObj.color) === casaKey;
        }
        return fam.mesa_id === filtroMesaId;
      })
      .map((fam) => {
        const mesaObj = mesas.find((m) => m.id === fam.mesa_id) || null;
        const cantidad = (fam.invitados || []).length || Number(fam.cantidad || 1);
        return {
          familia: fam,
          cantidad,
          mesaId: mesaObj?.id || null,
          nombreMesa: mesaObj ? mesaObj.nombreCompleto || mesaObj.nombre : 'Sin mesa asignada',
          ordenMesa: mesaObj ? ordenMesas.get(mesaObj.id) ?? 999 : 9999,
        };
      });
  }, [familias, mesas, filtroMesaId]);

  const filasAlfabeticas = useMemo(
    () =>
      [...filasBase].sort((a, b) =>
        normalizarClaveOrden(a.familia.nombre).localeCompare(
          normalizarClaveOrden(b.familia.nombre),
          'es'
        )
      ),
    [filasBase]
  );

  const gruposPorMesa = useMemo(() => {
    const mapaGrupos = new Map();

    filasBase.forEach((item) => {
      const clave = item.mesaId || 'sin_mesa';
      if (!mapaGrupos.has(clave)) {
        mapaGrupos.set(clave, {
          mesaId: item.mesaId,
          nombreMesa: item.mesaId ? item.nombreMesa : 'Sin mesa asignada',
          orden: item.ordenMesa,
          filas: [],
          totalPersonas: 0,
        });
      }
      const grupo = mapaGrupos.get(clave);
      grupo.filas.push(item);
      grupo.totalPersonas += item.cantidad;
    });

    return Array.from(mapaGrupos.values())
      .sort((a, b) => a.orden - b.orden || a.nombreMesa.localeCompare(b.nombreMesa, 'es'))
      .map((g) => ({
        ...g,
        filas: [...g.filas].sort((a, b) =>
          normalizarClaveOrden(a.familia.nombre).localeCompare(
            normalizarClaveOrden(b.familia.nombre),
            'es'
          )
        ),
      }));
  }, [filasBase]);

  // Resumen superior: total en lista + confirmados totales en el sistema como referencia
  const resumen = useMemo(() => {
    const totalFamilias = filasBase.length;
    const totalPersonas = filasBase.reduce((acc, item) => acc + item.cantidad, 0);
    const totalConfirmadosReferencia = familias.reduce((acc, fam) => {
      if (fam.estado === 'no_asiste') return acc;
      return acc + (fam.invitados || []).filter((inv) => inv.confirmado).length;
    }, 0);

    return {
      totalFamilias,
      totalPersonas,
      totalConfirmadosReferencia,
    };
  }, [filasBase, familias]);

  const nombreFiltroMesa = useMemo(() => {
    if (filtroMesaId === 'todas') return '';
    if (filtroMesaId === 'sin_mesa') return 'Sin mesa asignada';
    if (filtroMesaId.startsWith('casa:')) {
      const casaKey = filtroMesaId.slice(5);
      return `Casa ${CASAS_META[casaKey]?.label || casaKey}`;
    }
    const found = mesas.find((m) => m.id === filtroMesaId);
    return found?.nombreCompleto || found?.nombre || '';
  }, [filtroMesaId, mesas]);

  const handleActualizar = async () => {
    if (actualizando) return;
    setActualizando(true);
    try {
      await onDataChange();
      setFechaImpresion(formatFechaHoraImpresion(new Date()));
    } finally {
      setActualizando(false);
    }
  };

  const handleImprimir = () => {
    setFechaImpresion(formatFechaHoraImpresion(new Date()));
    setTimeout(() => {
      window.print();
    }, 60);
  };

  const cardStyle = {
    backgroundColor: hpTheme.colors.bgCard,
    border: `1px solid ${hpTheme.colors.borderGold}`,
    borderRadius: '14px',
    padding: '14px',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Controles de pantalla (ocultos al imprimir) */}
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
          {onVolver && (
            <button
              type="button"
              onClick={onVolver}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'none',
                border: 'none',
                color: hpTheme.colors.goldLight,
                fontSize: '0.78rem',
                marginBottom: '4px',
              }}
            >
              <ArrowLeft size={14} />
              Volver a Invitados
            </button>
          )}
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              color: hpTheme.colors.gold,
              fontSize: '1.35rem',
            }}
          >
            Lista de Puerta (Imprimible)
          </h2>
          <p style={{ fontSize: '0.76rem', color: hpTheme.colors.textMuted, marginTop: '2px' }}>
            Tilde individual por integrante · Formato A4 listo para imprimir
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleActualizar}
            disabled={actualizando}
            title="Sincronizar últimos cambios desde Supabase"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: hpTheme.colors.bgCard,
              color: hpTheme.colors.goldLight,
              border: `1px solid ${hpTheme.colors.borderGold}`,
              borderRadius: '10px',
              padding: '10px 12px',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}
          >
            <RefreshCw
              size={15}
              style={actualizando ? { animation: 'spin 1s linear infinite' } : undefined}
            />
            Actualizar
          </button>

          <button
            type="button"
            onClick={handleImprimir}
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
            <Printer size={17} />
            Imprimir lista
          </button>
        </div>
      </div>

      {/* Panel de orden y filtro por Casa / Mesa */}
      <section
        style={{
          ...cardStyle,
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          {/* Píldoras de ordenamiento */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'alfabetico', label: 'Orden alfabético (A–Z)', icon: ArrowDownAZ },
              { id: 'mesa', label: 'Agrupado por Casa / Mesa', icon: LayoutGrid },
            ].map((op) => {
              const activo = modoOrden === op.id;
              const Icon = op.icon;
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setModoOrden(op.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 14px',
                    borderRadius: '999px',
                    border: `1px solid ${activo ? hpTheme.colors.gold : hpTheme.colors.borderGold}`,
                    backgroundColor: activo ? hpTheme.colors.gold : hpTheme.colors.bgPrimary,
                    color: activo ? hpTheme.colors.bgPrimary : hpTheme.colors.textSecondary,
                    fontSize: '0.8rem',
                    fontWeight: activo ? 700 : 500,
                  }}
                >
                  <Icon size={14} />
                  {op.label}
                </button>
              );
            })}
          </div>

          {/* Selector opcional por Casa / Mesa */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 200px', maxWidth: '280px' }}>
            <Shield size={15} color={hpTheme.colors.gold} style={{ flexShrink: 0 }} />
            <select
              aria-label="Filtrar por casa o mesa"
              value={filtroMesaId}
              onChange={(e) => setFiltroMesaId(e.target.value)}
              style={{
                width: '100%',
                backgroundColor: hpTheme.colors.bgPrimary,
                color: hpTheme.colors.goldLight,
                border: `1px solid ${hpTheme.colors.borderGold}`,
                borderRadius: '10px',
                padding: '8px 10px',
                fontSize: '0.82rem',
                outline: 'none',
              }}
            >
              <option value="todas">Todas las casas / mesas</option>
              <optgroup label="Por Casa completa">
                {CASAS_ORDEN.map((casaKey) => (
                  <option key={`casa:${casaKey}`} value={`casa:${casaKey}`}>
                    Toda la casa {CASAS_META[casaKey].label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Por Mesa específica">
                {mesas.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombreCompleto || m.nombre}
                  </option>
                ))}
              </optgroup>
              <option value="sin_mesa">Sin mesa asignada</option>
            </select>
          </div>
        </div>

        {/* Resumen rápido en pantalla */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '14px',
            fontSize: '0.78rem',
            color: hpTheme.colors.textSecondary,
            paddingTop: '4px',
            borderTop: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Users size={14} color={hpTheme.colors.gold} />
            Total en lista: <strong>{resumen.totalPersonas}</strong>{' '}
            {resumen.totalPersonas === 1 ? 'persona' : 'personas'} ({resumen.totalFamilias}{' '}
            {resumen.totalFamilias === 1 ? 'familia' : 'familias'})
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              color: hpTheme.colors.slytherin.text,
            }}
          >
            <CheckCircle2 size={14} />
            Referencia confirmados: <strong>{resumen.totalConfirmadosReferencia}</strong>
          </span>
        </div>
      </section>

      {/* Vista previa A4 adaptable al ancho del celular sin recorte lateral */}
      <section
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          padding: '14px 12px',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        <HojaListaPuerta
          evento={evento}
          resumen={resumen}
          modoOrden={modoOrden}
          filasAlfabeticas={filasAlfabeticas}
          gruposPorMesa={gruposPorMesa}
          nombreFiltroMesa={nombreFiltroMesa}
          fechaImpresion={fechaImpresion}
        />
      </section>

      {/* Hoja real de impresión A4 (oculta en pantalla, única visible con @media print) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="print-only-sheet">
            <HojaListaPuerta
              evento={evento}
              resumen={resumen}
              modoOrden={modoOrden}
              filasAlfabeticas={filasAlfabeticas}
              gruposPorMesa={gruposPorMesa}
              nombreFiltroMesa={nombreFiltroMesa}
              fechaImpresion={fechaImpresion}
            />
          </div>,
          document.body
        )}
    </div>
  );
}
