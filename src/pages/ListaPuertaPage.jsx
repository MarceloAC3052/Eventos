import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Printer,
  RefreshCw,
  Users,
  CheckCircle2,
  Clock,
  Shield,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import { formatearFechaLarga } from '../services/eventoService';
import { CASAS_META, CASAS_ORDEN } from '../services/mesasService';

const MENU_LABELS = {
  normal: '',
  infantil: 'Menú Infantil',
  vegetariano: 'Vegetariano',
  celiaco: 'Celíaco',
};

const ESTADO_INVITADO_LABEL = (invitado, estadoFamilia) => {
  if (estadoFamilia === 'no_asiste') return 'No asiste';
  if (invitado.confirmado) return 'Confirmado';
  return 'Pendiente';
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

function HojaListaPuerta({
  evento,
  resumen,
  gruposPorMesa,
  filtroRsvp,
  nombreFiltroMesa,
  fechaImpresion,
}) {
  const quinceanera = evento?.nombre_quinceanera || 'Fiorella';

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        color: '#111111',
        fontFamily: "'Inter', Arial, sans-serif",
      }}
    >
      {/* Encabezado simple de la hoja impresa */}
      <header
        style={{
          borderBottom: '2px solid #111111',
          paddingBottom: '10px',
          marginBottom: '14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '16.5pt',
              fontWeight: 700,
              color: '#111111',
              margin: 0,
              lineHeight: 1.2,
            }}
          >
            Control de ingreso · 15 años de {quinceanera}
          </h1>
          <p style={{ fontSize: '9.2pt', color: '#333333', marginTop: '4px' }}>
            Evento:{' '}
            <strong style={{ textTransform: 'capitalize' }}>
              {formatearFechaLarga(evento?.fecha)}
            </strong>
            {evento?.hora ? ` · ${evento.hora} hs` : ''}
            {evento?.salon ? ` · ${evento.salon}` : ''}
          </p>
        </div>

        <div style={{ textAlign: 'right', fontSize: '8.5pt', color: '#444444' }}>
          <div>Impreso: {fechaImpresion} hs</div>
          <div>
            Vista: {filtroRsvp === 'confirmados' ? 'Solo confirmados' : 'Todos los invitados'}
            {nombreFiltroMesa ? ` · ${nombreFiltroMesa}` : ''}
          </div>
        </div>
      </header>

      {/* Resumen superior */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '8px',
          marginBottom: '16px',
        }}
      >
        {[
          { label: 'Familias', valor: resumen.totalFamilias },
          { label: 'Invitados', valor: resumen.totalInvitados },
          { label: 'Confirmados', valor: resumen.confirmados },
          { label: 'Pendientes', valor: resumen.pendientes },
        ].map((box) => (
          <div
            key={box.label}
            style={{
              border: '1px solid #94A3B8',
              borderRadius: '4px',
              padding: '6px 8px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '7.8pt', color: '#475569', textTransform: 'uppercase' }}>
              {box.label}
            </div>
            <div style={{ fontSize: '13pt', fontWeight: 700, color: '#111111', marginTop: '2px' }}>
              {box.valor}
            </div>
          </div>
        ))}
      </section>

      {/* Grupos por Casa y Mesa */}
      {gruposPorMesa.length === 0 ? (
        <div
          style={{
            border: '1px solid #CBD5E1',
            borderRadius: '6px',
            padding: '22px',
            textAlign: 'center',
            color: '#475569',
            fontSize: '10pt',
          }}
        >
          No hay invitados que coincidan con los filtros seleccionados.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {gruposPorMesa.map((grupo) => (
            <section
              key={grupo.mesaId || 'sin-mesa'}
              className="print-avoid-break"
              style={{
                border: '1px solid #94A3B8',
                borderRadius: '6px',
                overflow: 'hidden',
              }}
            >
              {/* Título de la Casa / Mesa */}
              <div
                style={{
                  backgroundColor: '#F1F5F9',
                  borderBottom: '1px solid #94A3B8',
                  padding: '7px 10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '10pt',
                  fontWeight: 700,
                  color: '#111111',
                }}
              >
                <span>{grupo.nombreMesa}</span>
                <span style={{ fontSize: '8.8pt', fontWeight: 600, color: '#334155' }}>
                  {grupo.totalPersonas} {grupo.totalPersonas === 1 ? 'invitado' : 'invitados'} ·{' '}
                  {grupo.familias.length} {grupo.familias.length === 1 ? 'familia' : 'familias'}
                </span>
              </div>

              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '9.3pt',
                  color: '#111111',
                }}
              >
                <thead>
                  <tr
                    style={{
                      borderBottom: '1px solid #CBD5E1',
                      backgroundColor: '#FAFAFA',
                      fontSize: '8.2pt',
                      color: '#334155',
                      textTransform: 'uppercase',
                    }}
                  >
                    <th style={{ width: '6%', padding: '6px', textAlign: 'center' }}>✓</th>
                    <th style={{ width: '28%', padding: '6px', textAlign: 'left' }}>Invitado</th>
                    <th style={{ width: '23%', padding: '6px', textAlign: 'left' }}>Familia</th>
                    <th style={{ width: '15%', padding: '6px', textAlign: 'center' }}>Estado</th>
                    <th style={{ width: '28%', padding: '6px', textAlign: 'left' }}>Observaciones</th>
                  </tr>
                </thead>
                {grupo.familias.map((fam) => (
                  <tbody key={fam.id} className="print-avoid-break">
                    {fam.invitadosVisibles.map((inv) => {
                      const estadoTexto = ESTADO_INVITADO_LABEL(inv, fam.estado);
                      const menuNota = MENU_LABELS[inv.tipo_menu] || '';
                      const observacionesPartes = [menuNota, fam.notas].filter(Boolean);
                      const observacionesTexto = observacionesPartes.join(' · ');

                      return (
                        <tr
                          key={inv.id}
                          style={{
                            borderBottom: '1px solid #E2E8F0',
                          }}
                        >
                          <td style={{ padding: '7px 6px', textAlign: 'center', verticalAlign: 'middle' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                width: '14px',
                                height: '14px',
                                border: '1.5px solid #111111',
                                borderRadius: '2px',
                                verticalAlign: 'middle',
                              }}
                            />
                          </td>
                          <td style={{ padding: '7px 6px', fontWeight: 600, verticalAlign: 'middle' }}>
                            {inv.nombre}
                          </td>
                          <td style={{ padding: '7px 6px', color: '#334155', verticalAlign: 'middle' }}>
                            {fam.nombre}
                          </td>
                          <td style={{ padding: '7px 6px', textAlign: 'center', verticalAlign: 'middle' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '2px 7px',
                                borderRadius: '999px',
                                border: '1px solid #94A3B8',
                                fontSize: '7.8pt',
                                fontWeight: estadoTexto === 'Confirmado' ? 700 : 500,
                                color: '#111111',
                                backgroundColor:
                                  estadoTexto === 'Confirmado' ? '#F1F5F9' : '#FFFFFF',
                              }}
                            >
                              {estadoTexto}
                            </span>
                          </td>
                          <td
                            style={{
                              padding: '7px 6px',
                              fontSize: '8.4pt',
                              color: '#334155',
                              verticalAlign: 'middle',
                            }}
                          >
                            {observacionesTexto}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                ))}
              </table>
            </section>
          ))}
        </div>
      )}

      {/* Pie simple para notas manuscritas en puerta */}
      <footer
        className="print-avoid-break"
        style={{
          marginTop: '18px',
          paddingTop: '10px',
          borderTop: '1px solid #94A3B8',
          fontSize: '8.8pt',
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
  const [filtroRsvp, setFiltroRsvp] = useState('todos'); // 'todos' | 'confirmados'
  const [filtroMesaId, setFiltroMesaId] = useState('todas'); // 'todas' | 'sin_mesa' | <mesa.id>
  const [actualizando, setActualizando] = useState(false);
  const [fechaImpresion, setFechaImpresion] = useState(() =>
    formatFechaHoraImpresion(new Date())
  );

  // Resumen global (o del filtro de casa/mesa actual)
  const resumen = useMemo(() => {
    const familiasBase = familias.filter((fam) => {
      if (filtroMesaId === 'todas') return true;
      if (filtroMesaId === 'sin_mesa') return !fam.mesa_id;
      if (filtroMesaId.startsWith('casa:')) {
        const casaKey = filtroMesaId.slice(5);
        const mesaObj = mesas.find((m) => m.id === fam.mesa_id);
        return mesaObj && (mesaObj.casa || mesaObj.color) === casaKey;
      }
      return fam.mesa_id === filtroMesaId;
    });

    const todosInv = familiasBase.flatMap((f) =>
      (f.invitados || []).map((inv) => ({ ...inv, estadoFamilia: f.estado }))
    );

    const confirmados = todosInv.filter(
      (i) => i.estadoFamilia !== 'no_asiste' && i.confirmado
    ).length;
    const pendientes = todosInv.filter(
      (i) => i.estadoFamilia !== 'no_asiste' && !i.confirmado
    ).length;

    return {
      totalFamilias: familiasBase.length,
      totalInvitados: todosInv.length,
      confirmados,
      pendientes,
    };
  }, [familias, mesas, filtroMesaId]);

  // Agrupación por Casa y Mesa específica con familias ordenadas alfabéticamente
  const gruposPorMesa = useMemo(() => {
    const ordenMesas = new Map();
    mesas.forEach((m, idx) => ordenMesas.set(m.id, idx));

    const mapaGrupos = new Map();

    familias.forEach((fam) => {
      const mesaObj = mesas.find((m) => m.id === fam.mesa_id) || null;
      const claveMesa = mesaObj ? mesaObj.id : 'sin_mesa';

      if (filtroMesaId !== 'todas') {
        if (filtroMesaId === 'sin_mesa' && mesaObj) return;
        if (filtroMesaId.startsWith('casa:')) {
          const casaKey = filtroMesaId.slice(5);
          if (!mesaObj || (mesaObj.casa || mesaObj.color) !== casaKey) return;
        } else if (filtroMesaId !== 'sin_mesa' && claveMesa !== filtroMesaId) {
          return;
        }
      }

      const invitadosVisibles = (fam.invitados || []).filter((inv) => {
        if (filtroRsvp === 'confirmados') {
          return fam.estado !== 'no_asiste' && Boolean(inv.confirmado);
        }
        return true;
      });

      if (invitadosVisibles.length === 0) return;

      if (!mapaGrupos.has(claveMesa)) {
        mapaGrupos.set(claveMesa, {
          mesaId: mesaObj?.id || null,
          nombreMesa: mesaObj
            ? mesaObj.nombreCompleto || mesaObj.nombre
            : 'Sin mesa asignada',
          orden: mesaObj ? ordenMesas.get(mesaObj.id) ?? 999 : 9999,
          familias: [],
          totalPersonas: 0,
        });
      }

      const grupo = mapaGrupos.get(claveMesa);
      grupo.familias.push({
        ...fam,
        invitadosVisibles,
      });
      grupo.totalPersonas += invitadosVisibles.length;
    });

    return Array.from(mapaGrupos.values())
      .sort((a, b) => a.orden - b.orden || a.nombreMesa.localeCompare(b.nombreMesa, 'es'))
      .map((g) => ({
        ...g,
        familias: [...g.familias].sort((a, b) =>
          normalizarClaveOrden(a.nombre).localeCompare(normalizarClaveOrden(b.nombre), 'es')
        ),
      }));
  }, [familias, mesas, filtroRsvp, filtroMesaId]);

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
            Formato A4 en blanco y negro sincronizado en vivo con Supabase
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

      {/* Panel de filtros */}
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
          {/* Píldoras: Todos vs Solo confirmados */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'todos', label: 'Todos los invitados' },
              { id: 'confirmados', label: 'Solo confirmados' },
            ].map((op) => {
              const activo = filtroRsvp === op.id;
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setFiltroRsvp(op.id)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '999px',
                    border: `1px solid ${activo ? hpTheme.colors.gold : hpTheme.colors.borderGold}`,
                    backgroundColor: activo ? hpTheme.colors.gold : hpTheme.colors.bgPrimary,
                    color: activo ? hpTheme.colors.bgPrimary : hpTheme.colors.textSecondary,
                    fontSize: '0.8rem',
                    fontWeight: activo ? 700 : 500,
                  }}
                >
                  {op.label}
                </button>
              );
            })}
          </div>

          {/* Selector opcional por Casa / Mesa */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '210px' }}>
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

        {/* Mini-indicadores de resumen en pantalla */}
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
            <strong>{resumen.totalFamilias}</strong> familias · <strong>{resumen.totalInvitados}</strong>{' '}
            invitados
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
            <strong>{resumen.confirmados}</strong> confirmados
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              color: hpTheme.colors.hufflepuff.text,
            }}
          >
            <Clock size={14} />
            <strong>{resumen.pendientes}</strong> pendientes
          </span>
        </div>
      </section>

      {/* Vista previa A4 fiel en pantalla */}
      <section
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          padding: '20px 18px',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
          overflowX: 'auto',
        }}
      >
        <div style={{ minWidth: '520px' }}>
          <HojaListaPuerta
            evento={evento}
            resumen={resumen}
            gruposPorMesa={gruposPorMesa}
            filtroRsvp={filtroRsvp}
            nombreFiltroMesa={nombreFiltroMesa}
            fechaImpresion={fechaImpresion}
          />
        </div>
      </section>

      {/* Hoja real de impresión A4 (oculta en pantalla, única visible con @media print) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="print-only-sheet">
            <HojaListaPuerta
              evento={evento}
              resumen={resumen}
              gruposPorMesa={gruposPorMesa}
              filtroRsvp={filtroRsvp}
              nombreFiltroMesa={nombreFiltroMesa}
              fechaImpresion={fechaImpresion}
            />
          </div>,
          document.body
        )}
    </div>
  );
}
