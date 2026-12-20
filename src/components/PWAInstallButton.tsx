import { useState } from 'react';
import { IoDownloadOutline } from 'react-icons/io5';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { COLORS } from '../constants/theme';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="chip active"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
      >
        <IoDownloadOutline size={15} color={COLORS.deepGreen} />
        Install NearU on Device
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="chip active"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <IoDownloadOutline size={15} color={COLORS.deepGreen} />
          Add to iPhone Home Screen
        </button>

        {showIOSGuide && (
          <div
            className="modal-overlay"
            style={{ alignItems: 'center', padding: 16 }}
            onClick={() => setShowIOSGuide(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Install NearU on iPhone"
          >
            <div className="notif-modal" style={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
              <h3 className="modal-title" style={{ marginBottom: 8 }}>
                Install NearU on iPhone / iPad
              </h3>
              <p className="hub-sub" style={{ fontSize: 13, lineHeight: 1.5 }}>
                1. Tap the <strong>Share</strong> button in Safari.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
                <br />
                3. Open NearU from your Home Screen to enable mobile notifications.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="apply-btn"
                style={{ width: '100%', marginTop: 14 }}
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
