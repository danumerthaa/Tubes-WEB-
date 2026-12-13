import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../utils/auth';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ nama: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const nama = form.nama.trim();
    const email = form.email.trim();
    const password = form.password;

    if (!nama) {
      setError('Nama lengkap wajib diisi.');
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (password.length < 6) {
      setError('Password minimal 6 karakter.');
      return;
    }

    setLoading(true);
    try {
      await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ nama, email, password }),
      });
      navigate('/login', {
        state: { message: 'Registrasi berhasil! Silakan masuk dengan akunmu.' },
      });
    } catch (err) {
      setError(err.message || 'Registrasi gagal. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container flex-grow-1 py-4 py-lg-5">
      <div className="row justify-content-center">
        <div className="col-md-7 col-lg-5">
          <div className="bg-white border rounded-3 p-4 p-lg-5 shadow-sm">
            <h1 className="h2 text-primary mb-2">Daftar Akun</h1>
            <p className="text-secondary mb-4">
              Buat akun WisataNusa untuk mengelola profil dan rencana perjalananmu.
            </p>

            {error && (
              <p className="alert alert-danger" role="alert">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label htmlFor="register-nama" className="form-label fw-semibold">
                  Nama Lengkap
                </label>
                <input
                  id="register-nama"
                  type="text"
                  className="form-control"
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="Budi Santoso"
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="register-email" className="form-label fw-semibold">
                  Email
                </label>
                <input
                  id="register-email"
                  type="email"
                  className="form-control"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="budi@example.com"
                  required
                />
              </div>

              <div className="mb-4">
                <label htmlFor="register-password" className="form-label fw-semibold">
                  Password
                </label>
                <input
                  id="register-password"
                  type="password"
                  className="form-control"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimal 6 karakter"
                  minLength={6}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary rounded-pill w-100 py-2"
                disabled={loading}
              >
                {loading ? 'Mendaftar...' : 'Daftar'}
              </button>
            </form>

            <p className="text-center text-secondary small mt-4 mb-0">
              Sudah punya akun? <Link to="/login">Masuk di sini</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
