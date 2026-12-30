import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  MessageCircle,
  Trash2,
  X,
  UserPlus,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import {
  getFamiliasConInvitados,
  crearFamilia,
  actualizarEstadoFamilia,
  toggleConfirmadoInvitado,
  eliminarFamilia,
} from '../services/invitadosService';
import { getMesas } from '../services/mesasService';
import { getEvento, construirMensajeInvitacion } from '../services/eventoService';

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

export default function InvitadosPage({ onDataChange }) {
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);

  // Estado del formulario de nueva familia
  const [nombreFamilia, setNombreFamilia] = useState('');
  const [telefono, setTelefono] = useState('');
  const [mesaId, setMesaId] = useState('');
  const [notas, setNotas] = useState('');
  const [integrantes, setIntegrantes] = useState([{ nombre: '', tipo_menu: 'normal' }]);

  const mesas = getMesas();
  const evento = getEvento();
  const familias = getFamiliasConInvitados();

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

  const handleAgregarIntegrante = () => {
    setIntegrantes((prev) => [...prev, { nombre: '', tipo_menu: 'normal' }]);
  };

  const handleCambiarIntegrante = (index, campo, valor) => {
    setIntegrantes((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [campo]: valor } : item))
    );
  };

  const handleQuitarIntegrante = (index) => {
    setIntegrantes((prev) => prev.filter((_, i) => i !== index));
  };

  const handleGuardarFamilia = (e) => {
    e.preventDefault();
    if (!nombreFamilia.trim()) return;

    crearFamilia({
      nombre: nombreFamilia,
      telefono_whatsapp: telefono,
      mesa_id: mesaId,
      notas,
      integrantes,
    });

    setNombreFamilia('');
    setTelefono('');
    setMesaId('');
    setNotas('');
    setIntegrantes([{ nombre: '', tipo_menu: 'normal' }]);
    setModalAbierto(false);
    onDataChange();
  };

  const handleWhatsApp = (familia) => {
    const numero = (familia.telefono_whatsapp || '').replace(/\D/g, '');
    if (!numero) return;
    const mensaje = construirMensajeInvitacion(evento, familia);
    window.open(`https://wa.me/549${numero}?text=${encodeURIComponent(mensaje)}`, '_blank');
  };

  const getMesaNombre = (id) => mesas.find((m) => m.id === id)?.nombre || 'Sin mesa';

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

        <button
          onClick={() => setModalAbierto(true)}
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
                    <p style={{ fontSize: '0.76rem', color: hpTheme.colors.textMuted, marginTop: '2px' }}>
                      Mesa: {getMesaNombre(familia.mesa_id)} · {familia.invitados.length} integrante(s)
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {familia.telefono_whatsapp && (
                      <button
                        onClick={() => handleWhatsApp(familia)}
                        title="Enviar WhatsApp"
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
                    )}

                    <select
                      value={familia.estado}
                      onChange={(e) => {
                        actualizarEstadoFamilia(familia.id, e.target.value);
                        onDataChange();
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
                      onClick={() => {
                        if (window.confirm(`¿Eliminar a ${familia.nombre} y sus integrantes?`)) {
                          eliminarFamilia(familia.id);
                          onDataChange();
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
                      onClick={() => {
                        toggleConfirmadoInvitado(inv.id);
                        onDataChange();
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

      {/* Modal Agregar Familia */}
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
            onSubmit={handleGuardarFamilia}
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
                Nueva Familia / Grupo
              </h3>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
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

            <select
              value={mesaId}
              onChange={(e) => setMesaId(e.target.value)}
              style={inputStyle}
            >
              <option value="">Asignar mesa (opcional)</option>
              {mesas.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>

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
                  onClick={handleAgregarIntegrante}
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
                <div key={idx} style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="text"
                    placeholder="Nombre del invitado"
                    value={item.nombre}
                    onChange={(e) => handleCambiarIntegrante(idx, 'nombre', e.target.value)}
                    style={{ ...inputStyle, flex: 2 }}
                  />
                  <select
                    value={item.tipo_menu}
                    onChange={(e) => handleCambiarIntegrante(idx, 'tipo_menu', e.target.value)}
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
                      onClick={() => handleQuitarIntegrante(idx)}
                      style={{ background: 'none', border: 'none', color: hpTheme.colors.gryffindor.text }}
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))}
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
              Guardar familia
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

