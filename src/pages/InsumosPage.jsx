import { useMemo, useState } from 'react';
import {
  Plus,
  UtensilsCrossed,
  Cake,
  CupSoda,
  Wine,
  Package,
  Sparkles,
  Pencil,
  Trash2,
  X,
  RefreshCw,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import {
  crearInsumo,
  actualizarInsumo,
  rotarEstadoInsumo,
  eliminarInsumo,
} from '../services/insumosService';

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'comida', label: 'Comida' },
  { id: 'bebidas', label: 'Bebidas' },
  { id: 'pendientes', label: 'Compras / Pendientes' },
];

const CATEGORIAS = {
  comida: { label: 'Comida / Plato principal', grupo: 'comida', icon: UtensilsCrossed },
  entrada: { label: 'Recepción / Entrada', grupo: 'comida', icon: UtensilsCrossed },
  mesa_dulce: { label: 'Mesa dulce / Torta', grupo: 'comida', icon: Cake },
  bebida_sin_alcohol: { label: 'Bebida sin alcohol', grupo: 'bebidas', icon: CupSoda },
  bebida_con_alcohol: { label: 'Bebida con alcohol', grupo: 'bebidas', icon: Wine },
  otros: { label: 'Otros / Descartables', grupo: 'otros', icon: Package },
};

const formatARS = (valor = 0) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(valor);

export default function InsumosPage({ insumos = [], onDataChange }) {
  const [filtro, setFiltro] = useState('todos');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [itemEditando, setItemEditando] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const [categoria, setCategoria] = useState('comida');
  const [nombre, setNombre] = useState('');
  const [nombreTematico, setNombreTematico] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [unidad, setUnidad] = useState('unidades');
  const [costoEstimado, setCostoEstimado] = useState('');
  const [estado, setEstado] = useState('pendiente');

  const resumen = useMemo(() => {
    const costoTotal = insumos.reduce((acc, i) => acc + Number(i.costo_estimado || 0), 0);
    const pendientes = insumos.filter((i) => i.estado === 'pendiente').length;
    return { costoTotal, pendientes, total: insumos.length };
  }, [insumos]);

  const insumosFiltrados = useMemo(() => {
    return insumos.filter((item) => {
      const cat = CATEGORIAS[item.categoria] || CATEGORIAS.otros;
      if (filtro === 'todos') return true;
      if (filtro === 'comida') return cat.grupo === 'comida';
      if (filtro === 'bebidas') return cat.grupo === 'bebidas';
      if (filtro === 'pendientes') return item.estado === 'pendiente';
      return true;
    });
  }, [insumos, filtro]);

  const abrirModalNuevo = () => {
    setItemEditando(null);
    setCategoria('comida');
    setNombre('');
    setNombreTematico('');
    setCantidad('1');
    setUnidad('unidades');
    setCostoEstimado('');
    setEstado('pendiente');
    setModalAbierto(true);
  };

  const abrirModalEditar = (item) => {
    setItemEditando(item);
    setCategoria(item.categoria || 'comida');
    setNombre(item.nombre || '');
    setNombreTematico(item.nombre_tematico || '');
    setCantidad(String(item.cantidad ?? 1));
    setUnidad(item.unidad || 'unidades');
    setCostoEstimado(String(item.costo_estimado ?? ''));
    setEstado(item.estado || 'pendiente');
    setModalAbierto(true);
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    if (!nombre.trim() || guardando) return;

    const payload = {
      categoria,
      nombre,
      nombre_tematico: nombreTematico,
      cantidad: Number(cantidad) || 0,
      unidad,
      costo_estimado: Number(costoEstimado) || 0,
      estado,
    };

    setGuardando(true);
    try {
      if (itemEditando) {
        await actualizarInsumo(itemEditando.id, payload);
      } else {
        await crearInsumo(payload);
      }

      setModalAbierto(false);
      setItemEditando(null);
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'Error al guardar el ítem.');
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (item) => {
    if (window.confirm(`¿Eliminar "${item.nombre}" de la lista?`)) {
      try {
        await eliminarInsumo(item.id, item.nombre);
        await onDataChange();
      } catch (err) {
        window.alert(err?.message || 'Error al eliminar el ítem.');
      }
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
    fontSize: '0.88rem',
    outline: 'none',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
            {resumen.total} ítem(s) · {resumen.pendientes} pendiente(s) · Est. {formatARS(resumen.costoTotal)}
          </p>
          <h2
            style={{
              fontFamily: hpTheme.fonts.heading,
              color: hpTheme.colors.gold,
              fontSize: '1.35rem',
              marginTop: '2px',
            }}
          >
            Comida y Bebidas
          </h2>
        </div>

        <button
          onClick={abrirModalNuevo}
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
          Agregar ítem
        </button>
      </div>

      {/* Pestañas de filtro */}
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

      {/* Lista de ítems */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {insumosFiltrados.length === 0 ? (
          <div style={{ ...cardStyle, textAlign: 'center', color: hpTheme.colors.textMuted, padding: '28px' }}>
            No hay ítems en esta categoría.
          </div>
        ) : (
          insumosFiltrados.map((item) => {
            const cat = CATEGORIAS[item.categoria] || CATEGORIAS.otros;
            const Icon = cat.icon;
            const st = hpTheme.statusColors[item.estado] || hpTheme.statusColors.pendiente;

            return (
              <div
                key={item.id}
                style={{
                  ...cardStyle,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 220px', minWidth: 0 }}>
                  {/* Ícono circular */}
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '999px',
                      backgroundColor: 'rgba(212, 175, 55, 0.14)',
                      border: `1px solid ${hpTheme.colors.borderGold}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: hpTheme.colors.gold,
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={19} />
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <h3
                      style={{
                        fontSize: '0.95rem',
                        fontWeight: 600,
                        color: hpTheme.colors.textPrimary,
                      }}
                    >
                      {item.nombre}
                    </h3>

                    {item.nombre_tematico && (
                      <p
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.78rem',
                          color: hpTheme.colors.goldLight,
                          fontStyle: 'italic',
                          marginTop: '2px',
                        }}
                      >
                        <Sparkles size={12} color={hpTheme.colors.gold} />
                        {item.nombre_tematico}
                      </p>
                    )}

                    <p style={{ fontSize: '0.76rem', color: hpTheme.colors.textMuted, marginTop: '3px' }}>
                      {item.cantidad} {item.unidad} · Est.{' '}
                      <strong style={{ color: hpTheme.colors.textSecondary }}>
                        {formatARS(item.costo_estimado)}
                      </strong>
                    </p>
                  </div>
                </div>

                {/* Estado rápido + Acciones */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    onClick={async () => {
                      try {
                        await rotarEstadoInsumo(item.id, item.estado, item.nombre);
                        await onDataChange();
                      } catch (err) {
                        window.alert(err?.message || 'Error al cambiar estado.');
                      }
                    }}
                    title="Tocar para cambiar estado (Pendiente → Comprado → Confirmado)"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      backgroundColor: st.bg,
                      color: st.text,
                      border: `1px solid ${st.text}44`,
                      borderRadius: '999px',
                      padding: '5px 11px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                    }}
                  >
                    <RefreshCw size={11} />
                    {st.label}
                  </button>

                  <button
                    onClick={() => abrirModalEditar(item)}
                    title="Editar ítem"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: hpTheme.colors.textMuted,
                      padding: '5px',
                      display: 'flex',
                    }}
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    onClick={() => handleEliminar(item)}
                    title="Eliminar ítem"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: hpTheme.colors.gryffindor.text,
                      padding: '5px',
                      display: 'flex',
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal Agregar / Editar Ítem */}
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
            onSubmit={handleGuardar}
            style={{
              ...cardStyle,
              width: '100%',
              maxWidth: '450px',
              maxHeight: '90vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: hpTheme.fonts.heading, color: hpTheme.colors.gold }}>
                {itemEditando ? 'Editar Ítem' : 'Nuevo Ítem de Menú'}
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
                Categoría
              </label>
              <select value={categoria} onChange={(e) => setCategoria(e.target.value)} style={inputStyle}>
                {Object.entries(CATEGORIAS).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                Nombre real (para compras / proveedor)
              </label>
              <input
                type="text"
                required
                placeholder="Ej. Gaseosas línea Coca-Cola"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                Nombre temático de Hogwarts (opcional)
              </label>
              <input
                type="text"
                placeholder="Ej. Cerveza de Mantequilla"
                value={nombreTematico}
                onChange={(e) => setNombreTematico(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                  Cantidad
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                  Unidad
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. botellas, cajas, porciones"
                  value={unidad}
                  onChange={(e) => setUnidad(e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                  Costo estimado (ARS)
                </label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  placeholder="Ej. 85000"
                  value={costoEstimado}
                  onChange={(e) => setCostoEstimado(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: hpTheme.colors.goldLight, marginBottom: '5px' }}>
                  Estado inicial
                </label>
                <select value={estado} onChange={(e) => setEstado(e.target.value)} style={inputStyle}>
                  <option value="pendiente">Pendiente</option>
                  <option value="comprado">Comprado</option>
                  <option value="confirmado">Confirmado</option>
                </select>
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
              {itemEditando ? 'Guardar cambios' : 'Guardar ítem'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
