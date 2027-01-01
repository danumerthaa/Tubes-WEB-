import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, getToken, removeToken } from '../utils/auth';

export default function Profil() {
  const navigate = useNavigate();
  const [profil, setProfil] = useState(null);
  const [form, setForm] = useState({ nama: '', email: '', password: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [sukses, setSukses] = useState('');

  useEffect(() => {
    if (!getToken()) {
      navigate('/login', { replace: true });
      return;
    }

    let batal = false;
    const muatProfil = async () => {
      try {
        const data = await apiRequest('/api/users/me');
        if (!batal) {
          setProfil(data);
          setForm({
            nama: data.nama ?? '',
            email: data.email ?? '',
            password: '',
          });
        }
      } catch (err) {
        if (!batal) {
          if (err.status === 401 || err.status === 404) {
            removeToken();
            navigate('/login', { replace: true });
            return;
          }
          setError(err.message || 'Gagal memuat profil.');
        }
      } finally {
        if (!batal) setLoading(false);
      }
    };

    muatProfil();
    return () => {
      batal = true;
    };
  }, [navigate]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');
    setSukses('');

    const nama = form.nama.trim();
    const email = form.email.trim();
    const password = form.password;

    if (!nama) {
      setError('Nama tidak boleh kosong.');
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (password && password.length < 6) {
      setError('Password baru minimal 6 karakter.');
      return;
    }

    const payload = { nama, email };
    if (password) {
      payload.password = password;
    }

    setSaving(true);
    try {
      const updated = await apiRequest('/api/users/me', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setProfil(updated);
      setForm({
        nama: updated.nama ?? '',
        email: updated.email ?? '',
        password: '',
      });
      setSukses('Profil berhasil diperbarui.');
    } catch (err) {
      setError(err.message || 'Gagal memperbarui profil.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setError('');
    setDeleting(true);
    try {
      await apiRequest('/api/users/me', { method: 'DELETE' });
      removeToken();
      navigate('/login', {
        replace: true,
        state: { message: 'Akun berhasil dihapus.' },
      });
    } catch (err) {
      setError(err.message || 'Gagal menghapus akun.');
      setDeleting(false);
    }
  };

  const handleLogout = () => {
    removeToken();
    navigate('/login');
  };

  if (loading) {
    return (
      <main className="container flex-grow-1 py-4 py-lg-5">
        <p className="text-secondary" role="status">
          Memuat profil...
        </p>
      </main>
    );
  }

  return (
    <main className="container flex-grow-1 py-4 py-lg-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
            <div>
              <h1 className="text-primary mb-1">Profil Pengguna</h1>
              {profil && (
                <p className="text-secondary mb-0">
                  Masuk sebagai <strong>{profil.nama}</strong> ({profil.role})
                </p>
              )}
            </div>
            <button
              type="button"
              className="btn btn-outline-primary rounded-pill px-4"
              onClick={handleLogout}
            >
              Keluar
            </button>
          </div>

          {sukses && (
            <p className="alert alert-success" role="status">
              {sukses}
            </p>
          )}
          {error && (
            <p className="alert alert-danger" role="alert">
              {error}
            </p>
          )}

          <section className="bg-white border rounded-3 p-4 mb-4 shadow-sm">
            <h2 className="h4 mb-3">Ubah Profil</h2>
            <form onSubmit={handleUpdate} noValidate>
              <div className="mb-3">
                <label htmlFor="profil-nama" className="form-label fw-semibold">
                  Nama Lengkap
                </label>
                <input
                  id="profil-nama"
                  type="text"
                  className="form-control"
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="profil-email" className="form-label fw-semibold">
                  Email
                </label>
                <input
                  id="profil-email"
                  type="email"
                  className="form-control"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div className="mb-4">
                <label htmlFor="profil-password" className="form-label fw-semibold">
                  Password Baru (opsional)
                </label>
                <input
                  id="profil-password"
                  type="password"
                  className="form-control"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Kosongkan jika tidak ingin mengubah password"
                  minLength={6}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary rounded-pill px-4"
                disabled={saving}
              >
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </form>
          </section>

          <section className="bg-white border border-danger-subtle rounded-3 p-4 shadow-sm">
            <h2 className="h5 text-danger mb-2">Hapus Akun</h2>
            <p className="text-secondary small mb-3">
              Tindakan ini akan menghapus akunmu secara permanen dan tidak dapat dibatalkan.
            </p>

            {!confirmDelete ? (
              <button
                type="button"
                className="btn btn-outline-danger rounded-pill px-4"
                onClick={() => setConfirmDelete(true)}
              >
                Hapus Akun
              </button>
            ) : (
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-danger rounded-pill px-4"
                  disabled={deleting}
                  onClick={handleDelete}
                >
                  {deleting ? 'Menghapus...' : 'Ya, Hapus Akun Saya'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary rounded-pill px-4"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                >
                  Batal
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
