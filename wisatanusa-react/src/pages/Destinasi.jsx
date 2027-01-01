import { useState, useEffect } from 'react';
import KartuDestinasi from '../components/KartuDestinasi';

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const LIMIT = 6;

const FORM_AWAL = {
  id: '',
  nama: '',
  kategori: 'pantai',
  suasana: 'tenang',
  lokasi: 'Kabupaten XYZ',
  deskripsi: '',
  jamBuka: '08.00 - 17.00',
  tiket: '10000',
  fasilitas: 'Parkir, Toilet umum',
  durasi: '1',
  gambar: 'img/pantai-biru.jpg',
  alt: '',
  unggulan: false,
};

export default function Destinasi() {
  const [destinasi, setDestinasi] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: LIMIT, totalPages: 1 });
  const [status, setStatus] = useState('Memuat data...');
  const [kataKunci, setKataKunci] = useState('');
  const [kategori, setKategori] = useState('');
  const [halaman, setHalaman] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [modeAdmin, setModeAdmin] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(FORM_AWAL);
  const [validated, setValidated] = useState(false);
  const [simpanLoading, setSimpanLoading] = useState(false);
  const [pesanSukses, setPesanSukses] = useState('');
  const [pesanError, setPesanError] = useState('');

  useEffect(() => {
    let batal = false;

    const muatData = async () => {
      try {
        const params = new URLSearchParams({
          page: String(halaman),
          limit: String(LIMIT),
        });
        if (kategori) params.set('kategori', kategori);
        if (kataKunci.trim()) params.set('q', kataKunci.trim());

        const res = await fetch(`${API}/api/destinasi?${params.toString()}`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(
            Array.isArray(json.message) ? json.message.join(', ') : json.message,
          );
        }

        if (!batal) {
          setDestinasi(json.data ?? []);
          setMeta(
            json.meta ?? {
              total: (json.data ?? []).length,
              page: halaman,
              limit: LIMIT,
              totalPages: 1,
            },
          );
          setStatus('');
        }
      } catch {
        if (!batal) {
          setStatus('Data destinasi gagal dimuat. Pastikan server backend aktif.');
        }
      }
    };

    const timer = setTimeout(muatData, 150);
    return () => {
      batal = true;
      clearTimeout(timer);
    };
  }, [kataKunci, kategori, halaman, reloadKey]);

  const handleUbahCari = (e) => {
    setKataKunci(e.target.value);
    setHalaman(1);
  };

  const handleUbahKategori = (e) => {
    setKategori(e.target.value);
    setHalaman(1);
  };

  const resetForm = () => {
    setEditId(null);
    setForm(FORM_AWAL);
    setValidated(false);
  };

  const mulaiEdit = (item) => {
    setModeAdmin(true);
    setEditId(item.id);
    setPesanSukses('');
    setPesanError('');
    setValidated(false);
    setForm({
      id: item.id,
      nama: item.nama ?? '',
      kategori: item.kategori ?? 'pantai',
      suasana: item.suasana ?? 'tenang',
      lokasi: item.lokasi ?? 'Kabupaten XYZ',
      deskripsi: item.deskripsi ?? '',
      jamBuka: item.jamBuka ?? '',
      tiket: String(item.tiket ?? 0),
      fasilitas: Array.isArray(item.fasilitas)
        ? item.fasilitas.join(', ')
        : item.fasilitas ?? '',
      durasi: String(item.durasi ?? 1),
      gambar: item.gambar ?? 'img/pantai-biru.jpg',
      alt: item.alt ?? '',
      unggulan: Boolean(item.unggulan),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSimpan = async (e) => {
    e.preventDefault();
    setPesanSukses('');
    setPesanError('');

    if (!e.currentTarget.checkValidity()) {
      setValidated(true);
      return;
    }

    const fasilitasList = form.fasilitas
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = {
      nama: form.nama.trim(),
      kategori: form.kategori,
      suasana: form.suasana,
      lokasi: form.lokasi.trim() || 'Kabupaten XYZ',
      deskripsi: form.deskripsi.trim(),
      jamBuka: form.jamBuka.trim(),
      tiket: Number(form.tiket),
      fasilitas: fasilitasList,
      durasi: Number(form.durasi) || 1,
      gambar: form.gambar.trim(),
      alt: form.alt.trim() || form.nama.trim(),
      unggulan: form.unggulan,
    };

    if (!editId && form.id.trim()) {
      payload.id = form.id.trim();
    }

    setSimpanLoading(true);
    try {
      const url = editId
        ? `${API}/api/destinasi/${encodeURIComponent(editId)}`
        : `${API}/api/destinasi`;
      const method = editId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          Array.isArray(json.message) ? json.message.join(', ') : json.message,
        );
      }

      setPesanSukses(
        editId
          ? `Destinasi "${json.data.nama}" berhasil diperbarui.`
          : `Destinasi "${json.data.nama}" berhasil ditambahkan.`,
      );
      resetForm();
      setReloadKey((k) => k + 1);
    } catch (err) {
      setPesanError(err.message || 'Gagal menyimpan data destinasi.');
    } finally {
      setSimpanLoading(false);
    }
  };

  const handleHapus = async (item) => {
    if (!window.confirm(`Hapus destinasi "${item.nama}"?`)) return;

    setPesanSukses('');
    setPesanError('');
    try {
      const res = await fetch(
        `${API}/api/destinasi/${encodeURIComponent(item.id)}`,
        { method: 'DELETE' },
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          Array.isArray(json.message) ? json.message.join(', ') : json.message,
        );
      }

      if (editId === item.id) resetForm();
      setPesanSukses(`Destinasi "${item.nama}" berhasil dihapus.`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setPesanError(err.message || 'Gagal menghapus destinasi.');
    }
  };

  return (
    <main className="container flex-grow-1 py-4 py-lg-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <h1 className="text-primary mb-0">Daftar destinasi</h1>
        <button
          type="button"
          className={`btn rounded-pill px-4 ${modeAdmin ? 'btn-primary' : 'btn-outline-primary'}`}
          onClick={() => setModeAdmin((prev) => !prev)}
        >
          {modeAdmin ? 'Tutup Form Admin' : 'Kelola Destinasi (Admin)'}
        </button>
      </div>

      {modeAdmin && (
        <section className="bg-white border rounded p-3 p-lg-4 mb-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h4 text-primary mb-0">
              {editId ? `Edit Destinasi: ${editId}` : 'Tambah Destinasi Baru'}
            </h2>
            {editId && (
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={resetForm}
              >
                Batal Edit
              </button>
            )}
          </div>

          {pesanSukses && (
            <p className="alert alert-success" role="status">
              {pesanSukses}
            </p>
          )}
          {pesanError && (
            <p className="alert alert-danger" role="alert">
              {pesanError}
            </p>
          )}

          <form
            onSubmit={handleSimpan}
            className={`needs-validation ${validated ? 'was-validated' : ''}`}
            noValidate
          >
            <div className="row g-3">
              <div className="col-md-6">
                <label htmlFor="admin-nama" className="form-label fw-semibold">
                  Nama Destinasi
                </label>
                <input
                  id="admin-nama"
                  className="form-control"
                  required
                  minLength={3}
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="Contoh: Pantai Pasir Putih"
                />
                <div className="invalid-feedback">
                  Nama destinasi wajib diisi minimal 3 karakter.
                </div>
              </div>

              {!editId && (
                <div className="col-md-6">
                  <label htmlFor="admin-id" className="form-label fw-semibold">
                    ID / Slug (opsional)
                  </label>
                  <input
                    id="admin-id"
                    className="form-control"
                    pattern="^[a-z0-9-]*$"
                    value={form.id}
                    onChange={(e) => setForm({ ...form, id: e.target.value })}
                    placeholder="Otomatis dari nama, mis. pantai-pasir-putih"
                  />
                  <div className="invalid-feedback">
                    Hanya boleh huruf kecil, angka, dan tanda hubung (-).
                  </div>
                </div>
              )}

              <div className="col-md-3">
                <label htmlFor="admin-kategori" className="form-label fw-semibold">
                  Kategori
                </label>
                <select
                  id="admin-kategori"
                  className="form-select"
                  value={form.kategori}
                  onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                >
                  <option value="pantai">Pantai</option>
                  <option value="alam">Alam</option>
                  <option value="budaya">Budaya</option>
                  <option value="kuliner">Kuliner</option>
                </select>
              </div>

              <div className="col-md-3">
                <label htmlFor="admin-suasana" className="form-label fw-semibold">
                  Suasana
                </label>
                <select
                  id="admin-suasana"
                  className="form-select"
                  value={form.suasana}
                  onChange={(e) => setForm({ ...form, suasana: e.target.value })}
                >
                  <option value="tenang">Tenang</option>
                  <option value="ramai">Ramai</option>
                </select>
              </div>

              <div className="col-md-6">
                <label htmlFor="admin-lokasi" className="form-label fw-semibold">
                  Lokasi
                </label>
                <input
                  id="admin-lokasi"
                  className="form-control"
                  required
                  minLength={3}
                  value={form.lokasi}
                  onChange={(e) => setForm({ ...form, lokasi: e.target.value })}
                  placeholder="Kecamatan ..., Kabupaten XYZ"
                />
                <div className="invalid-feedback">Lokasi minimal 3 karakter.</div>
              </div>

              <div className="col-md-4">
                <label htmlFor="admin-jam" className="form-label fw-semibold">
                  Jam Buka
                </label>
                <input
                  id="admin-jam"
                  className="form-control"
                  required
                  value={form.jamBuka}
                  onChange={(e) => setForm({ ...form, jamBuka: e.target.value })}
                  placeholder="07.00 - 17.00"
                />
                <div className="invalid-feedback">Jam buka wajib diisi.</div>
              </div>

              <div className="col-md-4">
                <label htmlFor="admin-tiket" className="form-label fw-semibold">
                  Harga Tiket (Rp)
                </label>
                <input
                  id="admin-tiket"
                  type="number"
                  min={0}
                  className="form-control"
                  required
                  value={form.tiket}
                  onChange={(e) => setForm({ ...form, tiket: e.target.value })}
                />
                <div className="invalid-feedback">Tiket tidak boleh negatif.</div>
              </div>

              <div className="col-md-4">
                <label htmlFor="admin-durasi" className="form-label fw-semibold">
                  Durasi Kunjungan (Hari)
                </label>
                <input
                  id="admin-durasi"
                  type="number"
                  min={1}
                  className="form-control"
                  required
                  value={form.durasi}
                  onChange={(e) => setForm({ ...form, durasi: e.target.value })}
                />
                <div className="invalid-feedback">Durasi minimal 1 hari.</div>
              </div>

              <div className="col-md-6">
                <label htmlFor="admin-fasilitas" className="form-label fw-semibold">
                  Fasilitas (pisahkan dengan koma)
                </label>
                <input
                  id="admin-fasilitas"
                  className="form-control"
                  required
                  value={form.fasilitas}
                  onChange={(e) => setForm({ ...form, fasilitas: e.target.value })}
                  placeholder="Parkir, Toilet umum, Warung makan"
                />
                <div className="invalid-feedback">Fasilitas wajib diisi.</div>
              </div>

              <div className="col-md-6">
                <label htmlFor="admin-gambar" className="form-label fw-semibold">
                  Path / URL Gambar
                </label>
                <input
                  id="admin-gambar"
                  className="form-control"
                  required
                  value={form.gambar}
                  onChange={(e) => setForm({ ...form, gambar: e.target.value })}
                  placeholder="img/pantai-biru.jpg"
                />
                <div className="invalid-feedback">Path atau URL gambar wajib diisi.</div>
              </div>

              <div className="col-12">
                <label htmlFor="admin-deskripsi" className="form-label fw-semibold">
                  Deskripsi
                </label>
                <textarea
                  id="admin-deskripsi"
                  className="form-control"
                  rows="3"
                  required
                  minLength={10}
                  value={form.deskripsi}
                  onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
                  placeholder="Ceritakan daya tarik utama destinasi ini..."
                />
                <div className="invalid-feedback">
                  Deskripsi wajib diisi minimal 10 karakter.
                </div>
              </div>

              <div className="col-md-8">
                <label htmlFor="admin-alt" className="form-label fw-semibold">
                  Teks Alternatif Gambar (opsional)
                </label>
                <input
                  id="admin-alt"
                  className="form-control"
                  value={form.alt}
                  onChange={(e) => setForm({ ...form, alt: e.target.value })}
                  placeholder="Keterangan singkat gambar untuk aksesibilitas"
                />
              </div>

              <div className="col-md-4 d-flex align-items-end">
                <div className="form-check mb-2">
                  <input
                    id="admin-unggulan"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.unggulan}
                    onChange={(e) => setForm({ ...form, unggulan: e.target.checked })}
                  />
                  <label htmlFor="admin-unggulan" className="form-check-label fw-semibold">
                    Tandai sebagai destinasi unggulan
                  </label>
                </div>
              </div>
            </div>

            <div className="mt-4 d-flex gap-2">
              <button
                type="submit"
                className="btn btn-primary rounded-pill px-4"
                disabled={simpanLoading}
              >
                {simpanLoading
                  ? 'Menyimpan...'
                  : editId
                    ? 'Simpan Perubahan'
                    : 'Tambah Destinasi'}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary rounded-pill px-4"
                onClick={resetForm}
              >
                Reset
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="row g-3 align-items-end bg-white border rounded p-3 mb-4">
        <div className="col-12 col-md-5">
          <label htmlFor="cari" className="form-label fw-semibold">
            Cari destinasi
          </label>
          <input
            type="search"
            className="form-control"
            id="cari"
            value={kataKunci}
            onChange={handleUbahCari}
            placeholder="Contoh: pantai"
          />
        </div>
        <div className="col-12 col-md-4">
          <label htmlFor="kategori" className="form-label fw-semibold">
            Kategori
          </label>
          <select
            className="form-select"
            id="kategori"
            value={kategori}
            onChange={handleUbahKategori}
          >
            <option value="">Semua</option>
            <option value="pantai">Pantai</option>
            <option value="alam">Alam</option>
            <option value="budaya">Budaya</option>
            <option value="kuliner">Kuliner</option>
          </select>
        </div>
      </div>

      {status ? (
        <p
          className={
            status.includes('gagal') ? 'alert alert-danger' : 'text-center py-4'
          }
          role="status"
        >
          {status}
        </p>
      ) : (
        <>
          <p className="fw-semibold" aria-live="polite">
            Menampilkan {destinasi.length} dari {meta.total} destinasi
          </p>

          {destinasi.length === 0 && (
            <p className="alert alert-warning" role="status">
              Tidak ada destinasi yang cocok dengan pencarianmu.
            </p>
          )}

          <ul className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4 list-unstyled mb-0">
            {destinasi.map((d) => (
              <KartuDestinasi
                key={d.id}
                d={d}
                onEdit={modeAdmin ? mulaiEdit : undefined}
                onDelete={modeAdmin ? handleHapus : undefined}
              />
            ))}
          </ul>

          {meta.totalPages > 1 && (
            <nav
              aria-label="Navigasi halaman destinasi"
              className="d-flex justify-content-center align-items-center gap-3 mt-4"
            >
              <button
                type="button"
                className="btn btn-outline-primary btn-sm rounded-pill px-3"
                disabled={halaman <= 1}
                onClick={() => setHalaman((p) => Math.max(1, p - 1))}
              >
                Sebelumnya
              </button>
              <span className="small fw-semibold">
                Halaman {meta.page} dari {meta.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm rounded-pill px-3"
                disabled={halaman >= meta.totalPages}
                onClick={() => setHalaman((p) => Math.min(meta.totalPages, p + 1))}
              >
                Berikutnya
              </button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}
