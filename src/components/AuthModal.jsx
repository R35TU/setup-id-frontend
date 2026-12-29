import { useEffect, useState } from 'react';
import { API_ROOT } from '../config/api';

const API_AUTH = `${API_ROOT}/auth`;

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setInfoMsg('');
      setPassword('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const extractMessage = (data, fallback) => {
    if (!data || !data.message) return fallback;
    return Array.isArray(data.message) ? data.message.join(', ') : data.message;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await fetch(`${API_AUTH}/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(extractMessage(data, 'Registrasi gagal.'));
          setLoading(false);
          return;
        }

        setInfoMsg('Registrasi berhasil. Silakan masuk dengan akun Anda.');
        setMode('login');
        setPassword('');
      } else {
        const res = await fetch(`${API_AUTH}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(extractMessage(data, 'Login gagal.'));
          setLoading(false);
          return;
        }

        onAuthSuccess(data.accessToken, data.user);
      }
    } catch {
      setErrorMsg('Tidak dapat terhubung ke server backend.');
    }

    setLoading(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '460px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '26px' }}>
            {mode === 'login' ? 'Masuk Akun' : 'Daftar Akun'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#FF5FA2',
              color: '#0E0B16',
              border: '2px solid #F4F1FF',
              borderRadius: '8px',
              fontWeight: 800,
              padding: '6px 12px',
              cursor: 'pointer',
            }}
          >
            Tutup
          </button>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginBottom: '18px' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            style={{
              flex: 1,
              background: mode === 'login' ? '#C6FF3D' : '#3A3354',
              color: mode === 'login' ? '#0E0B16' : '#F4F1FF',
            }}
          >
            Masuk
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
              setInfoMsg('');
            }}
            style={{
              flex: 1,
              background: mode === 'register' ? '#3DE0FF' : '#3A3354',
              color: mode === 'register' ? '#0E0B16' : '#F4F1FF',
            }}
          >
            Daftar
          </button>
        </div>

        {infoMsg && (
          <div
            style={{
              background: 'rgba(198, 255, 61, 0.15)',
              border: '1px solid #C6FF3D',
              color: '#C6FF3D',
              padding: '10px 12px',
              borderRadius: '8px',
              fontSize: '13px',
              marginBottom: '14px',
            }}
          >
            {infoMsg}
          </div>
        )}

        {errorMsg && (
          <div
            style={{
              background: 'rgba(255, 95, 162, 0.15)',
              border: '1px solid #FF5FA2',
              color: '#FF5FA2',
              padding: '10px 12px',
              borderRadius: '8px',
              fontSize: '13px',
              marginBottom: '14px',
            }}
          >
            {errorMsg}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          {mode === 'register' && (
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 700,
                  marginBottom: '6px',
                }}
              >
                Nama Lengkap
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="Restu Aditya"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 700,
                marginBottom: '6px',
              }}
            >
              Email
            </label>
            <input
              type="email"
              className="form-input"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 700,
                marginBottom: '6px',
              }}
            >
              Password
            </label>
            <input
              type="password"
              className="form-input"
              placeholder="Minimal 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn"
            disabled={loading}
            style={{
              marginTop: '6px',
              background: mode === 'login' ? '#C6FF3D' : '#3DE0FF',
            }}
          >
            {loading
              ? 'Memproses...'
              : mode === 'login'
                ? 'Masuk Sekarang'
                : 'Daftar Akun'}
          </button>
        </form>
      </div>
    </div>
  );
}
