import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  MessageCircle,
  Trash2,
  X,
  UserPlus,
  Printer,
  Pencil,
  Shield,
  Crown,
  Users,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import {
  crearFamilia,
  actualizarFamilia,
  actualizarEstadoFamilia,
  toggleConfirmadoInvitado,
  eliminarFamilia,
} from '../services/invitadosService';
import {
  CASAS_ORDEN,
  asignarFamiliaAMesa,
  calcularMesasConOcupacion,
  crearMesasBaseSiVacio,
  formatOpcionMesaSelect,
  getEstadoDisponibilidadMesa,
  getMesas,
} from '../services/mesasService';
import {
  construirMensajeInvitacion,
  getActiveEventoId,
} from '../services/eventoService';

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'confirmado', label: 'Confirmado' },
  { id: 'pendiente', label: 'Pendiente' },
  { id: 'no_asiste', label: 'No asiste' },
];

const MENU_LABELS = {
  normal: 'Normal',
  infantil: 'Infantil',
  vegetariano: 'Vegetariano',
  celiaco: 'Celíaco',
};

const CASAS_CARD_STYLE = {
  gryffindor: {
    titulo: 'GRYFFINDOR',
    border: 'rgba(220, 38, 38, 0.48)',
    bg: hpTheme.colors.gryffindor.bg,
    text: hpTheme.colors.gryffindor.text,
    accent: hpTheme.colors.gryffindor.light,
    gradient: `linear-gradient(135deg, rgba(127, 29, 29, 0.42) 0%, ${hpTheme.colors.bgCard} 76%)`,
  },
  slytherin: {
    titulo: 'SLYTHERIN',
    border: 'rgba(22, 163, 74, 0.48)',
    bg: hpTheme.colors.slytherin.bg,
    text: hpTheme.colors.slytherin.text,
    accent: hpTheme.colors.slytherin.light,
    gradient: `linear-gradient(135deg, rgba(20, 83, 45, 0.42) 0%, ${hpTheme.colors.bgCard} 76%)`,
  },
  ravenclaw: {
    titulo: 'RAVENCLAW',
    border: 'rgba(37, 99, 235, 0.48)',
    bg: hpTheme.colors.ravenclaw.bg,
    text: hpTheme.colors.ravenclaw.text,
    accent: hpTheme.colors.ravenclaw.light,
    gradient: `linear-gradient(135deg, rgba(30, 58, 138, 0.42) 0%, ${hpTheme.colors.bgCard} 76%)`,
  },
  hufflepuff: {
    titulo: 'HUFFLEPUFF',
    border: 'rgba(202, 138, 4, 0.48)',
    bg: hpTheme.colors.hufflepuff.bg,
    text: hpTheme.colors.hufflepuff.text,
    accent: hpTheme.colors.hufflepuff.light,
    gradient: `linear-gradient(135deg, rgba(133, 77, 14, 0.42) 0%, ${hpTheme.colors.bgCard} 76%)`,
  },
  gold: {
    titulo: 'GRAN COMEDOR / MESA PRINCIPAL',
    border: 'rgba(212, 175, 55, 0.55)',
    bg: 'rgba(212, 175, 55, 0.16)',
    text: hpTheme.colors.goldLight,
    accent: hpTheme.colors.gold,
    gradient: `linear-gradient(135deg, rgba(153, 122, 21, 0.34) 0%, ${hpTheme.colors.bgCard} 74%)`,
  },
  sin_asignar: {
    titulo: 'SIN ASIGNAR',
    border: 'rgba(148, 163, 184, 0.4)',
    bg: 'rgba(148, 163, 184, 0.14)',
    text: hpTheme.colors.textSecondary,
    accent: hpTheme.colors.textMuted,
    gradient: `linear-gradient(135deg, rgba(71, 85, 105, 0.32) 0%, ${hpTheme.colors.bgCard} 76%)`,
  },
};

function FamiliaModal({
  abierto,
  familiaEditando,
  mesas = [],
  guardando,
  cargandoMesasBase,
  nombreFamilia,
  setNombreFamilia,
  telefono,
  setTelefono,
  mesaId,
  setMesaId,
  estadoFamilia,
  setEstadoFamilia,
  notas,
  setNotas,
  integrantes,
  onAgregarIntegrante,
  onCambiarIntegrante,
  onQuitarIntegrante,
  onCargarMesasBase,
  onCerrar,
  onGuardar,
  cardStyle,
  inputStyle,
}) {
  if (!abierto) return null;

  return (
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
        onSubmit={onGuardar}
        style={{
          ...cardStyle,
          width: '100%',
          maxWidth: '460px',
          maxHeight: '90vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontFamily: hpTheme.fonts.heading, color: hpTheme.colors.gold }}>
            {familiaEditando ? 'Editar Familia / Grupo' : 'Nueva Familia / Grupo'}
          </h3>
          <button
            type="button"
            onClick={onCerrar}
            style={{ background: 'none', border: 'none', color: hpTheme.colors.textMuted }}
          >
            <X size={20} />
          </button>
        </div>

        <input
          type="text"
          required
          placeholder="Nombre (ej. Familia Rodríguez)"
          value={nombreFamilia}
          onChange={(e) => setNombreFamilia(e.target.value)}
          style={inputStyle}
        />

        <input
          type="tel"
          placeholder="WhatsApp (ej. 3874123456)"
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
          style={inputStyle}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div>
            <label
              htmlFor="modal-familia-mesa"
              style={{
                display: 'block',
                fontSize: '0.75rem',
                color: hpTheme.colors.goldLight,
                marginBottom: '4px',
              }}
            >
              Mesa asignada
            </label>
            <select
              id="modal-familia-mesa"
              value={mesaId}
              onChange={(e) => setMesaId(e.target.value)}
              style={inputStyle}
            >
              <option value="">Sin mesa</option>
              {mesas.map((mesa) => (
                <option key={mesa.id} value={mesa.id}>
                  {formatOpcionMesaSelect(mesa)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="modal-familia-estado"
              style={{
                display: 'block',
                fontSize: '0.75rem',
                color: hpTheme.colors.goldLight,
                marginBottom: '4px',
              }}
            >
              Estado
            </label>
            <select
              id="modal-familia-estado"
              value={estadoFamilia}
              onChange={(e) => setEstadoFamilia(e.target.value)}
              style={inputStyle}
            >
              <option value="pendiente">Pendiente</option>
              <option value="confirmado">Confirmado</option>
              <option value="no_asiste">No asiste</option>
            </select>
          </div>
        </div>

        {mesas.length === 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              backgroundColor: 'rgba(212, 175, 55, 0.1)',
              border: `1px solid ${hpTheme.colors.borderGold}`,
              borderRadius: '10px',
              padding: '8px 10px',
              fontSize: '0.76rem',
              color: hpTheme.colors.goldLight,
              flexWrap: 'wrap',
            }}
          >
            <span>Este evento aún no tiene mesas creadas.</span>
            <button
              type="button"
              disabled={cargandoMesasBase}
              onClick={onCargarMesasBase}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                backgroundColor: hpTheme.colors.gold,
                color: hpTheme.colors.bgPrimary,
                border: 'none',
                borderRadius: '8px',
                padding: '5px 10px',
                fontSize: '0.74rem',
                fontWeight: 700,
              }}
            >
              <Shield size={13} />
              {cargandoMesasBase ? 'Creando...' : 'Cargar mesas base'}
            </button>
          </div>
        )}

        <input
          type="text"
          placeholder="Notas (opcional, ej. Tíos por parte de mamá)"
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          style={inputStyle}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', color: hpTheme.colors.goldLight }}>Integrantes</span>
            <button
              type="button"
              onClick={onAgregarIntegrante}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: 'none',
                border: 'none',
                color: hpTheme.colors.gold,
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
            >
              <UserPlus size={14} /> Agregar otro
            </button>
          </div>

          {integrantes.map((item, idx) => (
            <div key={item.id || idx} style={{ display: 'flex', gap: '6px' }}>
              <input
                type="text"
                placeholder="Nombre del invitado"
                value={item.nombre}
                onChange={(e) => onCambiarIntegrante(idx, 'nombre', e.target.value)}
                style={{ ...inputStyle, flex: 2 }}
              />
              <select
                value={item.tipo_menu}
                onChange={(e) => onCambiarIntegrante(idx, 'tipo_menu', e.target.value)}
                style={{ ...inputStyle, flex: 1 }}
              >
                <option value="normal">Normal</option>
                <option value="infantil">Infantil</option>
                <option value="vegetariano">Vegetariano</option>
                <option value="celiaco">Celíaco</option>
              </select>
              {integrantes.length > 1 && (
                <button
                  type="button"
                  onClick={() => onQuitarIntegrante(idx)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: hpTheme.colors.gryffindor.text,
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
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
          {guardando
            ? 'Guardando...'
            : familiaEditando
              ? 'Guardar cambios'
              : 'Guardar familia'}
        </button>
      </form>
    </div>
  );
}

/** Fila compacta de familia (colapsada por defecto, desplegable al tocar) */
function FamiliaRow({
  familia,
  mesas,
  mesaActualId,
  expandida,
  mostrarEtiquetaMesa = false,
  onToggleExpandir,
  onWhatsApp,
  onEditar,
  onCambiarEstado,
  onEliminar,
  onCambiarMesa,
  onToggleIntegrante,
}) {
  const st = hpTheme.statusColors[familia.estado] || hpTheme.statusColors.pendiente;
  const cantTotal = familia.invitados.length;
  const cantConf = familia.invitados.filter((i) => i.confirmado).length;
  const mesaNombre = mesas.find((m) => m.id === mesaActualId)?.nombreCompleto || 'Sin mesa';

  return (
    <div
      style={{
        backgroundColor: 'rgba(15, 23, 42, 0.74)',
        border: `1px solid ${expandida ? hpTheme.colors.gold : 'rgba(255, 255, 255, 0.08)'}`,
        borderRadius: '11px',
        overflow: 'hidden',
        transition: 'border-color 0.2s ease',
      }}
    >
      {/* Fila compacta */}
      <div
        onClick={onToggleExpandir}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 11px',
          cursor: 'pointer',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: '1 1 150px' }}>
          <span style={{ color: hpTheme.colors.gold, display: 'flex', flexShrink: 0 }}>
            {expandida ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>

          <div style={{ minWidth: 0 }}>
            <h4
              style={{
                fontFamily: hpTheme.fonts.heading,
                fontSize: '0.94rem',
                color: hpTheme.colors.goldLight,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {familia.nombre}
            </h4>
            <p style={{ fontSize: '0.73rem', color: hpTheme.colors.textMuted, marginTop: '1px' }}>
              {cantTotal} {cantTotal === 1 ? 'integrante' : 'integrantes'}
              {cantTotal > 0 && familia.estado !== 'no_asiste'
                ? ` · ${cantConf} conf.`
                : ''}
              {mostrarEtiquetaMesa ? ` · ${mesaNombre}` : ''}
            </p>
          </div>
        </div>

        {/* Acciones rápidas */}
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}
        >
          <button
            type="button"
            onClick={() => onWhatsApp(familia)}
            title="Enviar invitación con enlace privado por WhatsApp"
            style={{
              backgroundColor: hpTheme.colors.slytherin.bg,
              color: hpTheme.colors.slytherin.text,
              border: `1px solid ${hpTheme.colors.slytherin.light}`,
              borderRadius: '7px',
              padding: '5px',
              display: 'flex',
            }}
          >
            <MessageCircle size={14} />
          </button>

          <button
            type="button"
            onClick={() => onEditar(familia)}
            title="Editar familia"
            style={{
              backgroundColor: 'rgba(30, 34, 51, 0.9)',
              color: hpTheme.colors.goldLight,
              border: `1px solid ${hpTheme.colors.borderGold}`,
              borderRadius: '7px',
              padding: '5px',
              display: 'flex',
            }}
          >
            <Pencil size={13} />
          </button>

          <select
            aria-label={`Estado de ${familia.nombre}`}
            value={familia.estado}
            onChange={(e) => onCambiarEstado(familia.id, e.target.value)}
            style={{
              backgroundColor: st.bg,
              color: st.text,
              border: 'none',
              borderRadius: '999px',
              padding: '4px 8px',
              fontSize: '0.72rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <option value="confirmado" style={{ color: '#000' }}>Confirmado</option>
            <option value="pendiente" style={{ color: '#000' }}>Pendiente</option>
            <option value="no_asiste" style={{ color: '#000' }}>No asiste</option>
          </select>

          <button
            type="button"
            onClick={() => onEliminar(familia)}
            title="Eliminar familia"
            style={{
              background: 'none',
              border: 'none',
              color: hpTheme.colors.gryffindor.text,
              padding: '4px',
              display: 'flex',
            }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {/* Detalle desplegable: Selector de mesa + Integrantes individuales */}
      {expandida && (
        <div
          style={{
            borderTop: `1px solid rgba(212, 175, 55, 0.22)`,
            padding: '10px 11px 12px',
            backgroundColor: 'rgba(11, 17, 32, 0.55)',
            display: 'flex',
            flexDirection: 'column',
            gap: '9px',
          }}
        >
          {/* Selector en vivo de Casa / Mesa */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <label
              htmlFor={`mesa-select-${familia.id}`}
              style={{ fontSize: '0.74rem', color: hpTheme.colors.goldLight, fontWeight: 600 }}
            >
              Cambiar de mesa / casa:
            </label>
            <select
              id={`mesa-select-${familia.id}`}
              value={mesaActualId || ''}
              onChange={(e) => onCambiarMesa(familia, e.target.value)}
              style={{
                flex: '1 1 190px',
                backgroundColor: hpTheme.colors.bgPrimary,
                color: hpTheme.colors.goldLight,
                border: `1px solid ${hpTheme.colors.borderGold}`,
                borderRadius: '8px',
                padding: '6px 9px',
                fontSize: '0.76rem',
                fontWeight: 500,
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="">Sin mesa</option>
              {mesas.map((mesa) => (
                <option key={mesa.id} value={mesa.id}>
                  {formatOpcionMesaSelect(mesa)}
                </option>
              ))}
            </select>
          </div>

          {familia.notas && (
            <p style={{ fontSize: '0.75rem', color: hpTheme.colors.textMuted, fontStyle: 'italic' }}>
              Nota: {familia.notas}
            </p>
          )}

          {/* Lista de integrantes individuales */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {familia.invitados.map((inv) => (
              <div
                key={inv.id}
                onClick={() => onToggleIntegrante(familia.id, inv.id)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: hpTheme.colors.bgCard,
                  borderRadius: '8px',
                  padding: '7px 10px',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {inv.confirmado ? (
                    <CheckCircle2 size={16} color={hpTheme.colors.slytherin.text} />
                  ) : (
                    <Circle size={16} color={hpTheme.colors.textMuted} />
                  )}
                  <span
                    style={{
                      fontSize: '0.85rem',
                      color: inv.confirmado
                        ? hpTheme.colors.textPrimary
                        : hpTheme.colors.textSecondary,
                    }}
                  >
                    {inv.nombre}
                  </span>
                </div>

                <span
                  style={{
                    fontSize: '0.69rem',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(212,175,55,0.12)',
                    color: hpTheme.colors.goldLight,
                  }}
                >
                  {MENU_LABELS[inv.tipo_menu] || 'Normal'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function InvitadosPage({
  familias = [],
  mesas: mesasProp = [],
  evento = null,
  onDataChange,
  onAbrirListaPuerta,
}) {
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [casaAbierta, setCasaAbierta] = useState(null);
  const [familiasExpandidas, setFamiliasExpandidas] = useState({});

  const [modalAbierto, setModalAbierto] = useState(false);
  const [familiaEditando, setFamiliaEditando] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [cargandoMesasBase, setCargandoMesasBase] = useState(false);
  const [mesasOptimistas, setMesasOptimistas] = useState({});
  const [mesasLocales, setMesasLocales] = useState(null);

  // Estado del formulario de familia (crear / editar)
  const [nombreFamilia, setNombreFamilia] = useState('');
  const [telefono, setTelefono] = useState('');
  const [mesaId, setMesaId] = useState('');
  const [estadoFamilia, setEstadoFamilia] = useState('pendiente');
  const [notas, setNotas] = useState('');
  const [integrantes, setIntegrantes] = useState([
    { nombre: '', tipo_menu: 'normal', confirmado: false },
  ]);

  const eventoIdActual = evento?.id || getActiveEventoId();

  // Cargar siempre las mesas reales desde Supabase al montar la vista de Invitados
  const recargarMesasDesdeSupabase = useCallback(async () => {
    if (!eventoIdActual) return;
    const lista = await getMesas(eventoIdActual);
    setMesasLocales(lista);
  }, [eventoIdActual]);

  useEffect(() => {
    let cancelado = false;
    if (!eventoIdActual) return undefined;
    getMesas(eventoIdActual).then((lista) => {
      if (!cancelado) {
        setMesasLocales(lista);
      }
    });
    return () => {
      cancelado = true;
    };
  }, [eventoIdActual, mesasProp]);

  const mesasBase = mesasLocales !== null ? mesasLocales : mesasProp;

  // Familias aplicando cambios optimistas de mesa para feedback instantáneo
  const familiasConMesaActual = useMemo(
    () =>
      familias.map((f) =>
        mesasOptimistas[f.id] !== undefined
          ? { ...f, mesa_id: mesasOptimistas[f.id] || null }
          : f
      ),
    [familias, mesasOptimistas]
  );

  // Mesas con ocupación y lugares libres recalculados en vivo
  const mesas = useMemo(
    () => calcularMesasConOcupacion(mesasBase, familiasConMesaActual),
    [mesasBase, familiasConMesaActual]
  );

  const resumen = useMemo(() => {
    const todos = familias.flatMap((f) => f.invitados);
    const conf = todos.filter((i) => i.confirmado).length;
    return { total: todos.length, confirmados: conf, pendientes: todos.length - conf };
  }, [familias]);

  const textoBusqueda = busqueda.trim().toLowerCase();
  const hayBusquedaActiva = textoBusqueda.length > 0;

  const familiasFiltradas = useMemo(() => {
    return familiasConMesaActual.filter((f) => {
      const coincideEstado = filtro === 'todos' || f.estado === filtro;
      const coincideTexto =
        !textoBusqueda ||
        f.nombre.toLowerCase().includes(textoBusqueda) ||
        f.invitados.some((i) => i.nombre.toLowerCase().includes(textoBusqueda));
      return coincideEstado && coincideTexto;
    });
  }, [familiasConMesaActual, filtro, textoBusqueda]);

  // Tarjetas por Casa (+ Gran Comedor + Sin asignar si corresponde)
  const bloquesPorCasa = useMemo(() => {
    const mesasPorId = new Map(mesas.map((m) => [m.id, m]));

    const bloquesCasas = CASAS_ORDEN.map((casaKey) => {
      const mesasCasa = mesas.filter((m) => (m.casa || m.color) === casaKey);
      const familiasCasa = familiasFiltradas.filter((f) => {
        const m = mesasPorId.get(f.mesa_id);
        return m && (m.casa || m.color) === casaKey;
      });

      const integrantesCasa = familiasCasa.flatMap((f) =>
        f.invitados.map((inv) => ({ ...inv, estadoFamilia: f.estado }))
      );
      const totalPersonas = integrantesCasa.length;
      const confirmados = integrantesCasa.filter(
        (i) => i.estadoFamilia !== 'no_asiste' && i.confirmado
      ).length;
      const pendientes = integrantesCasa.filter(
        (i) => i.estadoFamilia !== 'no_asiste' && !i.confirmado
      ).length;

      const gruposMesas = mesasCasa.map((m) => ({
        mesa: m,
        familias: familiasCasa.filter((f) => f.mesa_id === m.id),
      }));

      return {
        key: casaKey,
        estilo: CASAS_CARD_STYLE[casaKey] || CASAS_CARD_STYLE.gold,
        cantMesas: mesasCasa.length,
        cantFamilias: familiasCasa.length,
        totalPersonas,
        confirmados,
        pendientes,
        gruposMesas,
        esSinAsignar: false,
      };
    });

    // Familias sin mesa asignada (o cuya mesa fue eliminada)
    const familiasSinMesa = familiasFiltradas.filter(
      (f) => !f.mesa_id || !mesasPorId.has(f.mesa_id)
    );

    if (familiasSinMesa.length > 0) {
      const integrantesSin = familiasSinMesa.flatMap((f) =>
        f.invitados.map((inv) => ({ ...inv, estadoFamilia: f.estado }))
      );
      const confirmadosSin = integrantesSin.filter(
        (i) => i.estadoFamilia !== 'no_asiste' && i.confirmado
      ).length;
      const pendientesSin = integrantesSin.filter(
        (i) => i.estadoFamilia !== 'no_asiste' && !i.confirmado
      ).length;

      bloquesCasas.push({
        key: 'sin_asignar',
        estilo: CASAS_CARD_STYLE.sin_asignar,
        cantMesas: 0,
        cantFamilias: familiasSinMesa.length,
        totalPersonas: integrantesSin.length,
        confirmados: confirmadosSin,
        pendientes: pendientesSin,
        gruposMesas: [{ mesa: null, familias: familiasSinMesa }],
        esSinAsignar: true,
      });
    }

    return bloquesCasas;
  }, [mesas, familiasFiltradas]);

  const toggleExpandirFamilia = (famId) => {
    setFamiliasExpandidas((prev) => ({ ...prev, [famId]: !prev[famId] }));
  };

  const handleCargarMesasBase = async () => {
    if (!eventoIdActual || cargandoMesasBase) return;
    setCargandoMesasBase(true);
    try {
      const creadas = await crearMesasBaseSiVacio(eventoIdActual);
      setMesasLocales(creadas);
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'No se pudieron crear las mesas base.');
    } finally {
      setCargandoMesasBase(false);
    }
  };

  const abrirModalNueva = () => {
    setFamiliaEditando(null);
    setNombreFamilia('');
    setTelefono('');
    setMesaId('');
    setEstadoFamilia('pendiente');
    setNotas('');
    setIntegrantes([{ nombre: '', tipo_menu: 'normal', confirmado: false }]);
    setModalAbierto(true);
    recargarMesasDesdeSupabase();
  };

  const abrirModalEditar = (familia) => {
    setFamiliaEditando(familia);
    setNombreFamilia(familia.nombre || '');
    setTelefono(familia.telefono_whatsapp || '');
    setMesaId(familia.mesa_id || '');
    setEstadoFamilia(familia.estado || 'pendiente');
    setNotas(familia.notas || '');
    setIntegrantes(
      familia.invitados?.length > 0
        ? familia.invitados.map((inv) => ({
            id: inv.id,
            nombre: inv.nombre || '',
            tipo_menu: inv.tipo_menu || 'normal',
            confirmado: Boolean(inv.confirmado),
          }))
        : [{ nombre: '', tipo_menu: 'normal', confirmado: false }]
    );
    setModalAbierto(true);
    recargarMesasDesdeSupabase();
  };

  const handleAgregarIntegrante = () => {
    setIntegrantes((prev) => [...prev, { nombre: '', tipo_menu: 'normal', confirmado: false }]);
  };

  const handleCambiarIntegrante = (index, campo, valor) => {
    setIntegrantes((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [campo]: valor } : item))
    );
  };

  const handleQuitarIntegrante = (index) => {
    setIntegrantes((prev) => prev.filter((_, i) => i !== index));
  };

  const handleGuardarFamilia = async (e) => {
    e.preventDefault();
    if (!nombreFamilia.trim() || guardando) return;

    setGuardando(true);
    try {
      const mesaFinal = mesaId || null;

      if (familiaEditando) {
        await actualizarFamilia(familiaEditando.id, {
          nombre: nombreFamilia,
          telefono_whatsapp: telefono,
          mesa_id: mesaFinal,
          estado: estadoFamilia,
          notas,
          integrantes,
        });
      } else {
        await crearFamilia({
          nombre: nombreFamilia,
          telefono_whatsapp: telefono,
          mesa_id: mesaFinal,
          estado: estadoFamilia,
          notas,
          integrantes,
        });
      }

      setFamiliaEditando(null);
      setNombreFamilia('');
      setTelefono('');
      setMesaId('');
      setEstadoFamilia('pendiente');
      setNotas('');
      setIntegrantes([{ nombre: '', tipo_menu: 'normal', confirmado: false }]);
      setModalAbierto(false);
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'Error al guardar la familia.');
    } finally {
      setGuardando(false);
    }
  };

  const handleWhatsApp = (familia) => {
    const numero = (familia.telefono_whatsapp || '').replace(/\D/g, '');
    const mensaje = construirMensajeInvitacion(evento, familia);
    const encoded = encodeURIComponent(mensaje);
    const url = numero
      ? `https://wa.me/549${numero}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  const handleCambiarEstado = async (famId, nuevoEstado) => {
    try {
      await actualizarEstadoFamilia(famId, nuevoEstado);
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'No se pudo actualizar el estado.');
    }
  };

  const handleEliminarFamilia = async (familia) => {
    if (window.confirm(`¿Eliminar a ${familia.nombre} y sus integrantes?`)) {
      try {
        await eliminarFamilia(familia.id, familia.nombre);
        await onDataChange();
      } catch (err) {
        window.alert(err?.message || 'No se pudo eliminar la familia.');
      }
    }
  };

  const handleToggleIntegrante = async (famId, invId) => {
    try {
      await toggleConfirmadoInvitado(famId, invId);
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'No se pudo actualizar.');
    }
  };

  const handleCambiarMesaRapido = async (familia, nuevaMesaId) => {
    const mesaDestino = mesas.find((m) => m.id === nuevaMesaId);
    setMesasOptimistas((prev) => ({ ...prev, [familia.id]: nuevaMesaId }));
    try {
      await asignarFamiliaAMesa(
        familia.id,
        nuevaMesaId || null,
        familia.nombre,
        mesaDestino?.nombreCompleto || 'Sin mesa'
      );
      await onDataChange();
      setMesasOptimistas((prev) => {
        const next = { ...prev };
        delete next[familia.id];
        return next;
      });
    } catch (err) {
      setMesasOptimistas((prev) => {
        const next = { ...prev };
        delete next[familia.id];
        return next;
      });
      window.alert(err?.message || 'No se pudo cambiar la mesa en Supabase.');
    }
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
    fontSize: '0.9rem',
    outline: 'none',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Encabezado y botones principales */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '8px',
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
            {resumen.total} personas · {resumen.confirmados} confirmados · {resumen.pendientes} pendientes
          </p>
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              color: hpTheme.colors.gold,
              fontSize: '1.35rem',
              marginTop: '2px',
            }}
          >
            Invitados y Familias
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {onAbrirListaPuerta && (
            <button
              type="button"
              onClick={onAbrirListaPuerta}
              title="Abrir lista de puerta imprimible en A4"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: hpTheme.colors.bgCard,
                color: hpTheme.colors.goldLight,
                border: `1px solid ${hpTheme.colors.borderGold}`,
                borderRadius: '10px',
                padding: '10px 13px',
                fontWeight: 600,
                fontSize: '0.84rem',
              }}
            >
              <Printer size={16} color={hpTheme.colors.gold} />
              Lista de puerta
            </button>
          )}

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
            Agregar familia
          </button>
        </div>
      </div>

      {/* Aviso si el evento aún no tiene mesas creadas */}
      {mesasLocales !== null && mesas.length === 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
            backgroundColor: 'rgba(212, 175, 55, 0.1)',
            border: `1px solid ${hpTheme.colors.borderGold}`,
            borderRadius: '12px',
            padding: '10px 14px',
            fontSize: '0.82rem',
            color: hpTheme.colors.goldLight,
          }}
        >
          <span>Todavía no hay mesas creadas para este evento.</span>
          <button
            type="button"
            disabled={cargandoMesasBase}
            onClick={handleCargarMesasBase}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: hpTheme.colors.gold,
              color: hpTheme.colors.bgPrimary,
              border: 'none',
              borderRadius: '9px',
              padding: '7px 12px',
              fontSize: '0.78rem',
              fontWeight: 700,
            }}
          >
            <Shield size={14} />
            {cargandoMesasBase ? 'Creando mesas...' : 'Cargar las 5 mesas base'}
          </button>
        </div>
      )}

      {/* Buscador inteligente */}
      <div style={{ position: 'relative' }}>
        <Search
          size={16}
          color={hpTheme.colors.textMuted}
          style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
        />
        <input
          type="text"
          placeholder="Buscar familia o invitado (ej. Aguirre, Marcelo)..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          style={{ ...inputStyle, paddingLeft: '36px', paddingRight: busqueda ? '36px' : '12px' }}
        />
        {busqueda && (
          <button
            type="button"
            onClick={() => setBusqueda('')}
            aria-label="Limpiar búsqueda"
            style={{
              position: 'absolute',
              right: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: hpTheme.colors.textMuted,
              display: 'flex',
            }}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Píldoras de filtro */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
        {FILTROS.map((f) => {
          const activo = filtro === f.id;
          return (
            <button
              key={f.id}
              onClick={() => setFiltro(f.id)}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: `1px solid ${activo ? hpTheme.colors.gold : hpTheme.colors.borderGold}`,
                backgroundColor: activo ? hpTheme.colors.gold : hpTheme.colors.bgCard,
                color: activo ? hpTheme.colors.bgPrimary : hpTheme.colors.textSecondary,
                fontSize: '0.8rem',
                fontWeight: activo ? 700 : 500,
                whiteSpace: 'nowrap',
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* MODO BÚSQUEDA DIRECTA: muestra coincidencias sin tener que entrar casa por casa */}
      {hayBusquedaActiva ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <p style={{ fontSize: '0.78rem', color: hpTheme.colors.goldLight }}>
            {familiasFiltradas.length}{' '}
            {familiasFiltradas.length === 1 ? 'resultado encontrado' : 'resultados encontrados'} para
            &ldquo;{busqueda.trim()}&rdquo;
          </p>

          {familiasFiltradas.length === 0 ? (
            <div
              style={{
                ...cardStyle,
                textAlign: 'center',
                color: hpTheme.colors.textMuted,
                padding: '28px',
              }}
            >
              No hay familias ni invitados que coincidan con la búsqueda.
            </div>
          ) : (
            familiasFiltradas.map((familia) => (
              <FamiliaRow
                key={familia.id}
                familia={familia}
                mesas={mesas}
                mesaActualId={familia.mesa_id}
                expandida={Boolean(familiasExpandidas[familia.id])}
                mostrarEtiquetaMesa={true}
                onToggleExpandir={() => toggleExpandirFamilia(familia.id)}
                onWhatsApp={handleWhatsApp}
                onEditar={abrirModalEditar}
                onCambiarEstado={handleCambiarEstado}
                onEliminar={handleEliminarFamilia}
                onCambiarMesa={handleCambiarMesaRapido}
                onToggleIntegrante={handleToggleIntegrante}
              />
            ))
          )}
        </div>
      ) : (
        /* MODO PRINCIPAL: RECTÁNGULOS POR CASA (desplegables por Mesa y Familia) */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {bloquesPorCasa.map((bloque) => {
            const abierta = casaAbierta === bloque.key;
            const { estilo } = bloque;
            const IconoCasa =
              bloque.key === 'gold' ? Crown : bloque.esSinAsignar ? Users : Shield;

            return (
              <section
                key={bloque.key}
                style={{
                  background: estilo.gradient,
                  border: `1px solid ${abierta ? hpTheme.colors.gold : estilo.border}`,
                  borderRadius: '15px',
                  overflow: 'hidden',
                  transition: 'border-color 0.2s ease',
                }}
              >
                {/* Rectángulo clickeable de la Casa */}
                <button
                  type="button"
                  onClick={() => setCasaAbierta(abierta ? null : bloque.key)}
                  style={{
                    width: '100%',
                    background: 'none',
                    border: 'none',
                    padding: '15px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    textAlign: 'left',
                    color: hpTheme.colors.textPrimary,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '12px',
                        backgroundColor: estilo.bg,
                        border: `1px solid ${estilo.border}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: estilo.text,
                        flexShrink: 0,
                      }}
                    >
                      <IconoCasa size={21} />
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <h3
                        style={{
                          fontFamily: hpTheme.fonts.heading,
                          fontSize: '1.02rem',
                          letterSpacing: '0.05em',
                          color: estilo.text,
                        }}
                      >
                        {estilo.titulo}
                      </h3>

                      <p
                        style={{
                          fontSize: '0.78rem',
                          color: hpTheme.colors.textSecondary,
                          marginTop: '3px',
                        }}
                      >
                        {!bloque.esSinAsignar && (
                          <>
                            <strong>{bloque.cantMesas}</strong>{' '}
                            {bloque.cantMesas === 1 ? 'mesa' : 'mesas'} ·{' '}
                          </>
                        )}
                        <strong>{bloque.cantFamilias}</strong>{' '}
                        {bloque.cantFamilias === 1 ? 'familia' : 'familias'}
                      </p>

                      <p
                        style={{
                          fontSize: '0.75rem',
                          color: hpTheme.colors.textMuted,
                          marginTop: '2px',
                        }}
                      >
                        <strong style={{ color: hpTheme.colors.goldLight }}>
                          {bloque.totalPersonas}{' '}
                          {bloque.totalPersonas === 1 ? 'persona' : 'personas'}
                        </strong>{' '}
                        ·{' '}
                        <span style={{ color: hpTheme.colors.slytherin.text }}>
                          {bloque.confirmados} confirmados
                        </span>{' '}
                        ·{' '}
                        <span style={{ color: hpTheme.colors.hufflepuff.text }}>
                          {bloque.pendientes} pendientes
                        </span>
                      </p>
                    </div>
                  </div>

                  <span
                    style={{
                      color: estilo.text,
                      display: 'flex',
                      alignItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {abierta ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                  </span>
                </button>

                {/* Contenido desplegado de esta Casa (agrupado por Mesa) */}
                {abierta && (
                  <div
                    style={{
                      borderTop: `1px solid ${estilo.border}`,
                      padding: '12px 14px 14px',
                      backgroundColor: 'rgba(11, 17, 32, 0.45)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                    }}
                  >
                    {bloque.esSinAsignar ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {bloque.gruposMesas[0].familias.map((fam) => (
                          <FamiliaRow
                            key={fam.id}
                            familia={fam}
                            mesas={mesas}
                            mesaActualId={fam.mesa_id}
                            expandida={Boolean(familiasExpandidas[fam.id])}
                            onToggleExpandir={() => toggleExpandirFamilia(fam.id)}
                            onWhatsApp={handleWhatsApp}
                            onEditar={abrirModalEditar}
                            onCambiarEstado={handleCambiarEstado}
                            onEliminar={handleEliminarFamilia}
                            onCambiarMesa={handleCambiarMesaRapido}
                            onToggleIntegrante={handleToggleIntegrante}
                          />
                        ))}
                      </div>
                    ) : bloque.gruposMesas.length === 0 ? (
                      <p style={{ fontSize: '0.82rem', color: hpTheme.colors.textMuted }}>
                        Esta casa aún no tiene mesas creadas. Podés agregarlas desde la pestaña Mesas.
                      </p>
                    ) : (
                      bloque.gruposMesas.map(({ mesa, familias: familiasEnMesa }) => {
                        const estadoDisp = getEstadoDisponibilidadMesa(mesa);
                        const colorEstado =
                          estadoDisp.tipo === 'excedida'
                            ? hpTheme.colors.gryffindor.text
                            : estadoDisp.tipo === 'completa'
                              ? hpTheme.colors.textSecondary
                              : hpTheme.colors.slytherin.text;

                        // Si hay filtro de estado activo y esta mesa no tiene coincidencias, omitirla
                        if (filtro !== 'todos' && familiasEnMesa.length === 0) {
                          return null;
                        }

                        return (
                          <div
                            key={mesa.id}
                            style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
                          >
                            {/* Encabezado de Mesa con lugares libres */}
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '8px',
                                paddingBottom: '4px',
                                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                                flexWrap: 'wrap',
                              }}
                            >
                              <span
                                style={{
                                  fontFamily: hpTheme.fonts.heading,
                                  fontSize: '0.86rem',
                                  color: hpTheme.colors.goldLight,
                                  fontWeight: 700,
                                }}
                              >
                                {mesa.etiquetaMesa}
                              </span>
                              <span style={{ fontSize: '0.74rem', color: hpTheme.colors.textMuted }}>
                                {mesa.ocupados} / {mesa.capacidad_max} lug. ·{' '}
                                <strong style={{ color: colorEstado }}>{estadoDisp.texto}</strong>
                              </span>
                            </div>

                            {familiasEnMesa.length === 0 ? (
                              <p
                                style={{
                                  fontSize: '0.78rem',
                                  color: hpTheme.colors.textMuted,
                                  fontStyle: 'italic',
                                  paddingLeft: '4px',
                                }}
                              >
                                Sin familias asignadas en {mesa.etiquetaMesa}.
                              </p>
                            ) : (
                              familiasEnMesa.map((fam) => (
                                <FamiliaRow
                                  key={fam.id}
                                  familia={fam}
                                  mesas={mesas}
                                  mesaActualId={fam.mesa_id}
                                  expandida={Boolean(familiasExpandidas[fam.id])}
                                  onToggleExpandir={() => toggleExpandirFamilia(fam.id)}
                                  onWhatsApp={handleWhatsApp}
                                  onEditar={abrirModalEditar}
                                  onCambiarEstado={handleCambiarEstado}
                                  onEliminar={handleEliminarFamilia}
                                  onCambiarMesa={handleCambiarMesaRapido}
                                  onToggleIntegrante={handleToggleIntegrante}
                                />
                              ))
                            )}
                          </div>
                        );
                      })
                    )}

                    {!bloque.esSinAsignar &&
                      filtro !== 'todos' &&
                      bloque.cantFamilias === 0 && (
                        <p style={{ fontSize: '0.8rem', color: hpTheme.colors.textMuted }}>
                          No hay familias con estado &ldquo;
                          {FILTROS.find((f) => f.id === filtro)?.label}&rdquo; en esta casa.
                        </p>
                      )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Modal Agregar / Editar Familia */}
      <FamiliaModal
        abierto={modalAbierto}
        familiaEditando={familiaEditando}
        mesas={mesas}
        guardando={guardando}
        cargandoMesasBase={cargandoMesasBase}
        nombreFamilia={nombreFamilia}
        setNombreFamilia={setNombreFamilia}
        telefono={telefono}
        setTelefono={setTelefono}
        mesaId={mesaId}
        setMesaId={setMesaId}
        estadoFamilia={estadoFamilia}
        setEstadoFamilia={setEstadoFamilia}
        notas={notas}
        setNotas={setNotas}
        integrantes={integrantes}
        onAgregarIntegrante={handleAgregarIntegrante}
        onCambiarIntegrante={handleCambiarIntegrante}
        onQuitarIntegrante={handleQuitarIntegrante}
        onCargarMesasBase={handleCargarMesasBase}
        onCerrar={() => {
          setModalAbierto(false);
          setFamiliaEditando(null);
        }}
        onGuardar={handleGuardarFamilia}
        cardStyle={cardStyle}
        inputStyle={inputStyle}
      />
    </div>
  );
}
