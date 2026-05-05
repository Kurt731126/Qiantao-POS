import React, { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../store/useStore';

/**
 * LockScreen — App 啟動密碼鎖畫面
 * 數字鍵盤 UI，4 位數 PIN 碼輸入
 * 密碼正確後進入主系統
 */
export function LockScreen() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const unlock = useAppStore((s) => s.unlock);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const newPin = pin + digit;
    setPin(newPin);
    setError(false);

    if (newPin.length === 4) {
      // 延遲一小段時間讓使用者看到第 4 個圓點填滿
      setTimeout(() => {
        const success = unlock(newPin);
        if (!success) {
          setError(true);
          setShake(true);
          setTimeout(() => {
            setPin('');
            setShake(false);
          }, 500);
        }
      }, 150);
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  };

  // 實體鍵盤支援
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

  return (
    <div ref={containerRef} style={styles.overlay}>
      {/* 背景裝飾 */}
      <div style={styles.bgOrb1} />
      <div style={styles.bgOrb2} />

      <div style={styles.container}>
        {/* Logo / 標題 */}
        <div style={styles.logoSection}>
          <div style={styles.logoCircle}>
            <span style={styles.logoEmoji}>🍜</span>
          </div>
          <h1 style={styles.title}>作伙來 POS</h1>
          <p style={styles.subtitle}>請輸入密碼以解鎖系統</p>
        </div>

        {/* PIN 顯示圓點 */}
        <div style={{
          ...styles.dotRow,
          ...(shake ? styles.shakeAnimation : {}),
        }}>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                ...styles.dot,
                ...(i < pin.length
                  ? (error ? styles.dotFilledError : styles.dotFilled)
                  : {}),
                ...(i < pin.length ? { transform: 'scale(1.15)' } : {}),
              }}
            />
          ))}
        </div>

        {/* 錯誤訊息 */}
        <p style={{
          ...styles.errorMsg,
          opacity: error ? 1 : 0,
        }}>
          密碼錯誤，請重新輸入
        </p>

        {/* 數字鍵盤 */}
        <div style={styles.keypad}>
          {keys.map((key, idx) => {
            if (key === '') return <div key={idx} style={styles.emptyKey} />;
            if (key === 'del') {
              return (
                <button
                  key={idx}
                  style={styles.key}
                  onClick={handleDelete}
                  id="lockscreen-key-delete"
                >
                  <span style={{ fontSize: 20 }}>⌫</span>
                </button>
              );
            }
            return (
              <button
                key={idx}
                style={styles.key}
                onClick={() => handleDigit(key)}
                id={`lockscreen-key-${key}`}
              >
                <span style={styles.keyDigit}>{key}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 內嵌動畫樣式 */}
      <style>{`
        @keyframes lockscreen-shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-12px); }
          40% { transform: translateX(12px); }
          60% { transform: translateX(-8px); }
          80% { transform: translateX(8px); }
        }
        @keyframes lockscreen-float1 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(30px, -20px) scale(1.05); }
        }
        @keyframes lockscreen-float2 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-20px, 30px) scale(1.08); }
        }
        @keyframes lockscreen-pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        #lockscreen-key-delete:active,
        [id^="lockscreen-key-"]:active {
          transform: scale(0.92) !important;
          background: rgba(194, 153, 88, 0.25) !important;
        }
      `}</style>
    </div>
  );
}

/* ─── 行內樣式 ───────────────────────────────────────── */
const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 100000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 40%, #0f172a 100%)',
    overflow: 'hidden',
  },
  bgOrb1: {
    position: 'absolute',
    width: 400,
    height: 400,
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(194,153,88,0.12) 0%, transparent 70%)',
    top: '-10%',
    right: '-5%',
    animation: 'lockscreen-float1 8s ease-in-out infinite',
  },
  bgOrb2: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)',
    bottom: '-5%',
    left: '-3%',
    animation: 'lockscreen-float2 10s ease-in-out infinite',
  },
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 20,
    zIndex: 1,
    padding: '32px 40px',
    borderRadius: 28,
    background: 'rgba(255,255,255,0.04)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255,255,255,0.08)',
    boxShadow: '0 24px 80px rgba(0,0,0,0.4)',
  },
  logoSection: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: '50%',
    background: 'linear-gradient(135deg, rgba(194,153,88,0.2), rgba(194,153,88,0.05))',
    border: '2px solid rgba(194,153,88,0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    animation: 'lockscreen-pulse 3s ease-in-out infinite',
  },
  logoEmoji: {
    fontSize: 36,
  },
  title: {
    margin: 0,
    fontSize: 24,
    fontWeight: 800,
    background: 'linear-gradient(135deg, #c29958, #e8c87a)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    letterSpacing: 2,
  },
  subtitle: {
    margin: 0,
    fontSize: 13,
    color: 'rgba(255,255,255,0.45)',
    letterSpacing: 1,
  },
  dotRow: {
    display: 'flex',
    gap: 18,
    margin: '8px 0',
  },
  shakeAnimation: {
    animation: 'lockscreen-shake 0.4s ease-in-out',
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: '50%',
    border: '2px solid rgba(255,255,255,0.25)',
    background: 'transparent',
    transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
  },
  dotFilled: {
    background: 'linear-gradient(135deg, #c29958, #e8c87a)',
    borderColor: 'rgba(194,153,88,0.6)',
    boxShadow: '0 0 12px rgba(194,153,88,0.4)',
  },
  dotFilledError: {
    background: '#ef4444',
    borderColor: 'rgba(239,68,68,0.6)',
    boxShadow: '0 0 12px rgba(239,68,68,0.4)',
  },
  errorMsg: {
    margin: 0,
    fontSize: 13,
    color: '#ef4444',
    fontWeight: 600,
    height: 18,
    transition: 'opacity 0.3s ease',
  },
  keypad: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 12,
    width: 260,
  },
  key: {
    width: 76,
    height: 56,
    borderRadius: 16,
    border: '1px solid rgba(255,255,255,0.1)',
    background: 'rgba(255,255,255,0.06)',
    color: '#fff',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease',
    backdropFilter: 'blur(8px)',
  },
  keyDigit: {
    fontSize: 22,
    fontWeight: 600,
    letterSpacing: 0,
  },
  emptyKey: {
    width: 76,
    height: 56,
  },
};
