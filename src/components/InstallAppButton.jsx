import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, PlusSquare, Smartphone, X } from 'lucide-react';
import { hpTheme } from '../theme/harryPotterTheme';

const detectarStandalone = () => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
};

const detectarIOS = () => {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  return (
    /iphone|ipad|ipod/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
  );
};

export default function InstallAppButton({ label = 'Instalar app' }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(detectarStandalone);
  const [isIOS] = useState(detectarIOS);
  const [modalIOSAbierto, setModalIOSAbierto] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setModalIOSAbierto(false);
    };

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (e) => {
      if (e.matches) {
        setIsInstalled(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleDisplayModeChange);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleDisplayModeChange);
      }
    };
  }, []);

  // Ocultar si ya está instalada o si no es instalable ni iOS
  if (isInstalled || (!deferredPrompt && !isIOS)) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setIsInstalled(true);
        }
      } finally {
        setDeferredPrompt(null);
      }
      return;
    }

    if (isIOS) {
      setModalIOSAbierto(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        title="Instalar en el celular"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: 'rgba(212, 175, 55, 0.14)',
          color: hpTheme.colors.goldLight,
          border: `1px solid ${hpTheme.colors.borderGold}`,
          borderRadius: '10px',
          padding: '7px 11px',
          fontSize: '0.78rem',
          fontWeight: 600,
          whiteSpace: 'nowrap',
        }}
      >
        <Download size={14} color={hpTheme.colors.gold} />
        <span>{label}</span>
      </button>

      {/* Modal con instrucciones para iPhone / Safari (portal para evitar recorte por backdropFilter del header) */}
      {modalIOSAbierto &&
        createPortal(
          <div
            onClick={() => setModalIOSAbierto(false)}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.78)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              zIndex: 70,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '390px',
                backgroundColor: hpTheme.colors.bgCard,
                border: `1px solid ${hpTheme.colors.gold}`,
                borderRadius: '16px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                boxShadow: '0 18px 40px rgba(0, 0, 0, 0.5)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Smartphone size={18} color={hpTheme.colors.gold} />
                  <h3
                    style={{
                      fontFamily: hpTheme.fonts.heading,
                      color: hpTheme.colors.gold,
                      fontSize: '1.05rem',
                    }}
                  >
                    Instalar en iPhone
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setModalIOSAbierto(false)}
                  aria-label="Cerrar instrucciones"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: hpTheme.colors.textMuted,
                    display: 'flex',
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              <p
                style={{
                  fontSize: '0.9rem',
                  color: hpTheme.colors.textPrimary,
                  lineHeight: 1.5,
                }}
              >
                Para instalar en iPhone: tocá el botón <strong>Compartir</strong> abajo en Safari y
                luego elegí <strong>&apos;Agregar a inicio&apos;</strong>.
              </p>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  backgroundColor: hpTheme.colors.bgSecondary,
                  border: `1px solid ${hpTheme.colors.borderGold}`,
                  borderRadius: '11px',
                  padding: '12px',
                  fontSize: '0.8rem',
                  color: hpTheme.colors.textSecondary,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Share size={15} color={hpTheme.colors.gold} style={{ flexShrink: 0 }} />
                  <span>1. Tocá el ícono Compartir en la barra inferior de Safari.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <PlusSquare size={15} color={hpTheme.colors.gold} style={{ flexShrink: 0 }} />
                  <span>2. Elegí &ldquo;Agregar a inicio&rdquo; y confirmá con &ldquo;Agregar&rdquo;.</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalIOSAbierto(false)}
                style={{
                  backgroundColor: hpTheme.colors.gold,
                  color: hpTheme.colors.bgPrimary,
                  border: 'none',
                  borderRadius: '10px',
                  padding: '10px',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                }}
              >
                Entendido
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
