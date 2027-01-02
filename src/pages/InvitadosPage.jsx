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
  asignarFamiliaAMesa,
  calcularMesasConOcupacion,
  crearMesasBaseSiVacio,
  formatOpcionMesaSelect,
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

export default function InvitadosPage({
  familias = [],
  mesas: mesasProp = [],
  evento = null,
  onDataChange,
  onAbrirListaPuerta,
}) {
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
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

  // Recalcular ocupación y lugares libres en vivo (incluyendo cambios optimistas instantáneos)
  const mesas = useMemo(() => {
    const familiasEfectivas = familias.map((f) =>
      mesasOptimistas[f.id] !== undefined
        ? { ...f, mesa_id: mesasOptimistas[f.id] || null }
        : f
    );
    return calcularMesasConOcupacion(mesasBase, familiasEfectivas);
  }, [mesasBase, familias, mesasOptimistas]);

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

  const resumen = useMemo(() => {
    const todos = familias.flatMap((f) => f.invitados);
    const conf = todos.filter((i) => i.confirmado).length;
    return { total: todos.length, confirmados: conf, pendientes: todos.length - conf };
  }, [familias]);

  const familiasFiltradas = useMemo(() => {
    return familias.filter((f) => {
      const coincideEstado = filtro === 'todos' || f.estado === filtro;
      const texto = busqueda.toLowerCase();
      const coincideTexto =
        !texto ||
        f.nombre.toLowerCase().includes(texto) ||
        f.invitados.some((i) => i.nombre.toLowerCase().includes(texto));
      return coincideEstado && coincideTexto;
    });
  }, [familias, filtro, busqueda]);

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

  const handleCambiarMesaRapido = async (familia, nuevaMesaId) => {
    const mesaDestino = mesas.find((m) => m.id === nuevaMesaId);
    setMesasOptimistas((prev) => ({ ...prev, [familia.id]: nuevaMesaId }));
    try {
      await asignarFamiliaAMesa(
        familia.id,
        nuevaMesaId || null,
        familia.nombre,
        mesaDestino?.nombre || 'Sin mesa'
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
      {/* Encabezado y contadores */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <p style={{ fontSize: '0.75rem', color: hpTheme.colors.goldLight, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            {resumen.confirmados} confirmados · {resumen.pendientes} pendientes
          </p>
          <h2 style={{ fontFamily: hpTheme.fonts.heading, color: hpTheme.colors.gold, fontSize: '1.35rem', marginTop: '2px' }}>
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

      {/* Aviso útil si el evento todavía no tiene mesas creadas en Supabase */}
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

      {/* Buscador */}
      <div style={{ position: 'relative' }}>
        <Search
          size={16}
          color={hpTheme.colors.textMuted}
          style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
        />
        <input
          type="text"
          placeholder="Buscar familia o invitado..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          style={{ ...inputStyle, paddingLeft: '36px' }}
        />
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

      {/* Lista de familias */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {familiasFiltradas.length === 0 ? (
          <div style={{ ...cardStyle, textAlign: 'center', color: hpTheme.colors.textMuted, padding: '28px' }}>
            No hay familias que coincidan con el filtro.
          </div>
        ) : (
          familiasFiltradas.map((familia) => {
            const st = hpTheme.statusColors[familia.estado] || hpTheme.statusColors.pendiente;
            return (
              <div key={familia.id} style={cardStyle}>
                {/* Cabecera de la familia */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '10px' }}>
                  <div>
                    <h3 style={{ fontFamily: hpTheme.fonts.heading, fontSize: '1.02rem', color: hpTheme.colors.goldLight }}>
                      {familia.nombre}
                    </h3>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '6px',
                        marginTop: '4px',
                        fontSize: '0.76rem',
                        color: hpTheme.colors.textMuted,
                      }}
                    >
                      <span>Mesa:</span>
                      <select
                        aria-label={`Mesa asignada a ${familia.nombre}`}
                        value={
                          mesasOptimistas[familia.id] !== undefined
                            ? mesasOptimistas[familia.id]
                            : familia.mesa_id || ''
                        }
                        onChange={(e) => handleCambiarMesaRapido(familia, e.target.value)}
                        style={{
                          backgroundColor: hpTheme.colors.bgPrimary,
                          color: hpTheme.colors.goldLight,
                          border: `1px solid ${hpTheme.colors.borderGold}`,
                          borderRadius: '8px',
                          padding: '3px 8px',
                          fontSize: '0.74rem',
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
                      <span>· {familia.invitados.length} integrante(s)</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      onClick={() => handleWhatsApp(familia)}
                      title="Enviar invitación con enlace privado por WhatsApp"
                      style={{
                        backgroundColor: hpTheme.colors.slytherin.bg,
                        color: hpTheme.colors.slytherin.text,
                        border: `1px solid ${hpTheme.colors.slytherin.light}`,
                        borderRadius: '8px',
                        padding: '6px',
                        display: 'flex',
                      }}
                    >
                      <MessageCircle size={15} />
                    </button>

                    <button
                      onClick={() => abrirModalEditar(familia)}
                      title="Editar familia"
                      style={{
                        backgroundColor: 'rgba(15, 23, 42, 0.45)',
                        color: hpTheme.colors.goldLight,
                        border: `1px solid ${hpTheme.colors.borderGold}`,
                        borderRadius: '8px',
                        padding: '6px',
                        display: 'flex',
                      }}
                    >
                      <Pencil size={14} />
                    </button>

                    <select
                      value={familia.estado}
                      onChange={async (e) => {
                        try {
                          await actualizarEstadoFamilia(familia.id, e.target.value);
                          await onDataChange();
                        } catch (err) {
                          window.alert(err?.message || 'No se pudo actualizar el estado.');
                        }
                      }}
                      style={{
                        backgroundColor: st.bg,
                        color: st.text,
                        border: 'none',
                        borderRadius: '999px',
                        padding: '5px 10px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <option value="confirmado" style={{ color: '#000' }}>Confirmado</option>
                      <option value="pendiente" style={{ color: '#000' }}>Pendiente</option>
                      <option value="no_asiste" style={{ color: '#000' }}>No asiste</option>
                    </select>

                    <button
                      onClick={async () => {
                        if (window.confirm(`¿Eliminar a ${familia.nombre} y sus integrantes?`)) {
                          try {
                            await eliminarFamilia(familia.id, familia.nombre);
                            await onDataChange();
                          } catch (err) {
                            window.alert(err?.message || 'No se pudo eliminar la familia.');
                          }
                        }
                      }}
                      title="Eliminar familia"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: hpTheme.colors.gryffindor.text,
                        padding: '4px',
                        display: 'flex',
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Lista de integrantes */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {familia.invitados.map((inv) => (
                    <div
                      key={inv.id}
                      onClick={async () => {
                        try {
                          await toggleConfirmadoInvitado(familia.id, inv.id);
                          await onDataChange();
                        } catch (err) {
                          window.alert(err?.message || 'No se pudo actualizar.');
                        }
                      }}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        backgroundColor: hpTheme.colors.bgSecondary,
                        borderRadius: '9px',
                        padding: '8px 10px',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {inv.confirmado ? (
                          <CheckCircle2 size={17} color={hpTheme.colors.slytherin.text} />
                        ) : (
                          <Circle size={17} color={hpTheme.colors.textMuted} />
                        )}
                        <span
                          style={{
                            fontSize: '0.88rem',
                            color: inv.confirmado ? hpTheme.colors.textPrimary : hpTheme.colors.textSecondary,
                          }}
                        >
                          {inv.nombre}
                        </span>
                      </div>

                      <span
                        style={{
                          fontSize: '0.7rem',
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
            );
          })
        )}
      </div>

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
