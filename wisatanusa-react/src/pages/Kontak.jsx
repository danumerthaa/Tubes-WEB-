import { useEffect, useState } from 'react';

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export default function Kontak() {
  const [form, setForm] = useState({ nama: '', email: '', pesan: '' });
  const [validated, setValidated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sukses, setSukses] = useState(false);
  const [error, setError] = useState('');
  const [daftar, setDaftar] = useState([]);

  const muatPesan = async () => {
    try {
      const res = await fetch(`${API}/api/kontak`);
      const json = await res.json();
      if (res.ok) setDaftar(json.data ?? []);
    } catch {
      // Abaikan jika backend belum aktif saat buka halaman
    }
  };

  useEffect(() => { muatPesan(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSukses(false);
    if (!e.currentTarget.checkValidity()) return setValidated(true);

    setLoading(true);
    try {
      const res = await fetch(`${API}/api/kontak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(Array.isArray(json.message) ? json.message.join(', ') : json.message);

      setSukses(true);
      setForm({ nama: '', email: '', pesan: '' });
      setValidated(false);
      muatPesan();
    } catch (err) {
      setError(err.message || 'Gagal mengirim pesan.');
    } finally {
      setLoading(false);
    }
  };

  const ubahStatus = async (id, status) => {
    await fetch(`${API}/api/kontak/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    muatPesan();
  };

  const hapusPesan = async (id) => {
    await fetch(`${API}/api/kontak/${id}`, { method: 'DELETE' });
    muatPesan();
  };

  return (
    <main className="container flex-grow-1 py-4 py-lg-5">
      <h1 className="text-primary mb-4">Hubungi kami</h1>
      <div className="row g-4">
        <div className="col-lg-4">
          <address className="tw-bg-soft tw-rounded-lg tw-p-4">
            Diskominfo Kabupaten XYZ<br />
            Email: <a href="mailto:info@example.com">info@example.com</a>
          </address>
        </div>
        <div className="col-lg-8">
          {sukses && <p className="alert alert-success">Terima kasih! Pesanmu sudah tersimpan.</p>}
          {error && <p className="alert alert-danger">{error}</p>}
          <form onSubmit={handleSubmit} className={`bg-white border rounded p-3 p-lg-4 needs-validation ${validated ? 'was-validated' : ''}`} noValidate>
            <div className="mb-3">
              <label htmlFor="nama" className="form-label fw-semibold">Nama</label>
              <input id="nama" className="form-control" required minLength={3} value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} />
              <div className="invalid-feedback">Nama wajib diisi, minimal 3 huruf.</div>
            </div>
            <div className="mb-3">
              <label htmlFor="email" className="form-label fw-semibold">Email</label>
              <input id="email" type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <div className="invalid-feedback">Isi alamat email yang valid.</div>
            </div>
            <div className="mb-3">
              <label htmlFor="pesan" className="form-label fw-semibold">Pesan</label>
              <textarea id="pesan" className="form-control" rows="4" required minLength={10} value={form.pesan} onChange={(e) => setForm({ ...form, pesan: e.target.value })} />
              <div className="invalid-feedback">Pesan wajib diisi, minimal 10 karakter.</div>
            </div>
            <button type="submit" className="btn btn-primary rounded-pill px-4" disabled={loading}>
              {loading ? 'Mengirim...' : 'Kirim pesan'}
            </button>
          </form>
        </div>
      </div>

      {daftar.length > 0 && (
        <section className="mt-5">
          <h2 className="h4 text-primary mb-3">Pesan Masuk ({daftar.length})</h2>
          <ul className="list-unstyled d-grid gap-3">
            {daftar.map((d) => (
              <li key={d.id} className="bg-white border rounded p-3">
                <div className="d-flex justify-content-between mb-1">
                  <strong>{d.nama} ({d.email})</strong>
                  <span className="badge text-bg-primary">{d.status}</span>
                </div>
                <p className="mb-2">{d.pesan}</p>
                {d.aiDraftBalasan && <p className="small text-secondary mb-2">Draft AI: {d.aiDraftBalasan}</p>}
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => ubahStatus(d.id, 'DIBACA')}>Tandai Dibaca</button>
                  <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => hapusPesan(d.id)}>Hapus</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}