export const hpTheme = {
  colors: {
    // Fondos
    bgPrimary: '#0F172A',      // Azul noche mágico
    bgSecondary: '#161B2E',    // Carbón azulado
    bgCard: '#1E2233',         // Pergamino oscuro para tarjetas
    bgCardHover: '#252A40',

    // Bordes y acentos principales
    gold: '#D4AF37',           // Dorado envejecido
    goldLight: '#F3E5AB',      // Dorado claro / pergamino
    goldDark: '#997A15',
    borderGold: 'rgba(212, 175, 55, 0.3)',

    // Textos
    textPrimary: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',

    // Acentos de las Casas (también usados para estados)
    gryffindor: {
      main: '#7F1D1D',
      light: '#DC2626',
      bg: 'rgba(127, 29, 29, 0.25)',
      text: '#FCA5A5',
    },
    slytherin: {
      main: '#14532D',
      light: '#16A34A',
      bg: 'rgba(20, 83, 45, 0.25)',
      text: '#86EFAC',
    },
    ravenclaw: {
      main: '#1E3A8A',
      light: '#2563EB',
      bg: 'rgba(30, 58, 138, 0.25)',
      text: '#93C5FD',
    },
    hufflepuff: {
      main: '#854D0E',
      light: '#CA8A04',
      bg: 'rgba(133, 77, 14, 0.25)',
      text: '#FDE047',
    },
  },
  fonts: {
    heading: "'Cinzel', Georgia, serif",
    body: "'Inter', system-ui, -apple-system, sans-serif",
  },
  statusColors: {
    confirmado: { bg: 'rgba(20, 83, 45, 0.3)', text: '#86EFAC', label: 'Confirmado' },
    pagado: { bg: 'rgba(20, 83, 45, 0.3)', text: '#86EFAC', label: 'Pagado' },
    comprado: { bg: 'rgba(20, 83, 45, 0.3)', text: '#86EFAC', label: 'Comprado' },
    pendiente: { bg: 'rgba(133, 77, 14, 0.3)', text: '#FDE047', label: 'Pendiente' },
    invitado: { bg: 'rgba(30, 58, 138, 0.3)', text: '#93C5FD', label: 'Invitado' },
    no_asiste: { bg: 'rgba(127, 29, 29, 0.3)', text: '#FCA5A5', label: 'No asiste' },
  },
};
