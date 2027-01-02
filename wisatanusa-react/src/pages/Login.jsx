import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiRequest, setToken } from '../utils/auth';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const infoMessage = location.state?.message ?? '';

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const email = form.email.trim();
    const password = form.password;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (!password) {
      setError('Password wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(data.access_token);
      navigate('/profil');
    } catch (err) {
      setError(err.message || 'Login gagal. Periksa email dan password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container flex-grow-1 py-4 py-lg-5">
      <div className="row justify-content-center">
        <div className="col-md-7 col-lg-5">
          <div className="bg-white border rounded-3 p-4 p-lg-5 shadow-sm">
            <h1 className="h2 text-primary mb-2">Masuk</h1>
            <p className="text-secondary mb-4">
              Masuk ke akun WisataNusa untuk mengakses profilmu.
            </p>

            {infoMessage && (
              <p className="alert alert-success" role="status">
                {infoMessage}
              </p>
            )}

            {error && (
              <p className="alert alert-danger" role="alert">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label htmlFor="login-email" className="form-label fw-semibold">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  className="form-control"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="budi@example.com"
                  required
                />
              </div>

              <div className="mb-4">
                <label htmlFor="login-password" className="form-label fw-semibold">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  className="form-control"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Masukkan password"
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary rounded-pill w-100 py-2"
                disabled={loading}
              >
                {loading ? 'Memproses...' : 'Masuk'}
              </button>
            </form>

            <p className="text-center text-secondary small mt-4 mb-0">
              Belum punya akun? <Link to="/register">Daftar di sini</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
