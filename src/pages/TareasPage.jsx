import { useMemo, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  Circle,
  CalendarDays,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';
import {
  crearTarea,
  toggleTarea,
  eliminarTarea,
} from '../services/tareasService';

export default function TareasPage({ tareas = [], onDataChange }) {
  const [titulo, setTitulo] = useState('');
  const [fechaLimite, setFechaLimite] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [hoyISO] = useState(() => new Date().toISOString().slice(0, 10));

  const resumen = useMemo(() => {
    const total = tareas.length;
    const completadas = tareas.filter((t) => t.completada).length;
    const pendientes = total - completadas;
    const porcentaje = total > 0 ? Math.round((completadas / total) * 100) : 0;
    return { total, completadas, pendientes, porcentaje };
  }, [tareas]);

  const handleAgregarTarea = async (e) => {
    e.preventDefault();
    if (!titulo.trim() || guardando) return;
    setGuardando(true);
    try {
      await crearTarea({ titulo, fecha_limite: fechaLimite });
      setTitulo('');
      setFechaLimite('');
      await onDataChange();
    } catch (err) {
      window.alert(err?.message || 'Error al crear la tarea.');
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (tarea) => {
    if (window.confirm(`¿Eliminar la tarea "${tarea.titulo}"?`)) {
      try {
        await eliminarTarea(tarea.id, tarea.titulo);
        await onDataChange();
      } catch (err) {
        window.alert(err?.message || 'Error al eliminar la tarea.');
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
      {/* Encabezado */}
      <div>
        <p
          style={{
            fontSize: '0.75rem',
            color: hpTheme.colors.goldLight,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          {resumen.completadas} de {resumen.total} completadas · {resumen.pendientes} pendiente(s)
        </p>
        <h2
          style={{
            fontFamily: hpTheme.fonts.heading,
            color: hpTheme.colors.gold,
            fontSize: '1.35rem',
            marginTop: '2px',
          }}
        >
          Tareas y Checklist
        </h2>
      </div>

      {/* Barra de progreso dorada */}
      <div style={cardStyle}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.8rem',
            color: hpTheme.colors.textSecondary,
            marginBottom: '8px',
          }}
        >
          <span>Progreso general de organización</span>
          <strong style={{ color: hpTheme.colors.goldLight }}>{resumen.porcentaje}%</strong>
        </div>
        <div
          style={{
            height: '7px',
            backgroundColor: hpTheme.colors.bgPrimary,
            borderRadius: '999px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${resumen.porcentaje}%`,
              height: '100%',
              background: `linear-gradient(90deg, ${hpTheme.colors.goldDark}, ${hpTheme.colors.gold})`,
              transition: 'width 0.25s ease',
            }}
          />
        </div>
      </div>

      {/* Formulario rápido + Agregar tarea */}
      <form
        onSubmit={handleAgregarTarea}
        style={{
          ...cardStyle,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <span
          style={{
            fontSize: '0.78rem',
            color: hpTheme.colors.goldLight,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          Nueva tarea
        </span>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <input
            type="text"
            required
            placeholder="Ej. Confirmar playlist con el DJ..."
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            style={{ ...inputStyle, flex: '2 1 200px' }}
          />
          <input
            type="date"
            aria-label="Fecha límite"
            value={fechaLimite}
            onChange={(e) => setFechaLimite(e.target.value)}
            style={{ ...inputStyle, flex: '1 1 140px' }}
          />
          <button
            type="submit"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              backgroundColor: hpTheme.colors.gold,
              color: hpTheme.colors.bgPrimary,
              border: 'none',
              borderRadius: '10px',
              padding: '10px 16px',
              fontWeight: 700,
              fontSize: '0.85rem',
              whiteSpace: 'nowrap',
            }}
          >
            <Plus size={17} />
            Agregar tarea
          </button>
        </div>
      </form>

      {/* Lista de tareas */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
        {tareas.length === 0 ? (
          <div style={{ ...cardStyle, textAlign: 'center', color: hpTheme.colors.textMuted, padding: '28px' }}>
            No hay tareas cargadas todavía.
          </div>
        ) : (
          tareas.map((tarea) => {
            const vencida = !tarea.completada && tarea.fecha_limite && tarea.fecha_limite < hoyISO;

            return (
              <div
                key={tarea.id}
                style={{
                  ...cardStyle,
                  padding: '12px 14px',
                  opacity: tarea.completada ? 0.65 : 1,
                  borderColor: vencida
                    ? 'rgba(220, 38, 38, 0.5)'
                    : hpTheme.colors.borderGold,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div
                  onClick={async () => {
                    try {
                      await toggleTarea(tarea.id, tarea.completada, tarea.titulo);
                      await onDataChange();
                    } catch (err) {
                      window.alert(err?.message || 'Error al actualizar tarea.');
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    flex: 1,
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ marginTop: '2px', flexShrink: 0 }}>
                    {tarea.completada ? (
                      <CheckCircle2 size={20} color={hpTheme.colors.slytherin.text} />
                    ) : (
                      <Circle size={20} color={hpTheme.colors.gold} />
                    )}
                  </div>

                  <div>
                    <p
                      style={{
                        fontSize: '0.92rem',
                        color: tarea.completada
                          ? hpTheme.colors.textMuted
                          : hpTheme.colors.textPrimary,
                        textDecoration: tarea.completada ? 'line-through' : 'none',
                        lineHeight: 1.35,
                      }}
                    >
                      {tarea.titulo}
                    </p>

                    {tarea.fecha_limite && (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          marginTop: '5px',
                          fontSize: '0.75rem',
                          color: vencida
                            ? hpTheme.colors.gryffindor.text
                            : tarea.completada
                              ? hpTheme.colors.textMuted
                              : hpTheme.colors.hufflepuff.text,
                        }}
                      >
                        {vencida ? <AlertCircle size={13} /> : <CalendarDays size={13} />}
                        <span>
                          {vencida ? 'Vencida · ' : 'Límite: '}
                          {tarea.fecha_limite}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleEliminar(tarea)}
                  title="Eliminar tarea"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: hpTheme.colors.gryffindor.text,
                    padding: '6px',
                    display: 'flex',
                    flexShrink: 0,
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
