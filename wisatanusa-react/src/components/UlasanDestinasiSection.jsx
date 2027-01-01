import { useCallback, useEffect, useState } from 'react';

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

const LABEL_RATING = {
  1: 'Buruk',
  2: 'Kurang',
  3: 'Cukup',
  4: 'Bagus',
  5: 'Sangat Bagus',
};

const getAuthHeaders = (withJson = false) => {
  const headers = {};
  if (withJson) headers['Content-Type'] = 'application/json';
  const token =
    localStorage.getItem('token') ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('access_token');
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
};

const parseJsonSafely = async (res) => {
  try {
    return await res.json();
  } catch {
    return {};
  }
};

const formatTanggal = (isoString) => {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
};

function BintangRating({ nilai, ukuranClass = '' }) {
  const bulat = Math.round(Number(nilai) || 0);
  return (
    <span
      className={`d-inline-flex align-items-center ${ukuranClass}`}
      aria-label={`Rating ${nilai} dari 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          aria-hidden="true"
          style={{ color: n <= bulat ? '#f5b301' : '#cfcfe2' }}
        >
          ★
        </span>
      ))}
    </span>
  );
}

export default function UlasanDestinasiSection({
  destinasiId,
  namaDestinasi,
  onStatsChange,
}) {
  const [ulasan, setUlasan] = useState([]);
  const [meta, setMeta] = useState(null);
  const [ulasanLoading, setUlasanLoading] = useState(true);
  const [ulasanError, setUlasanError] = useState('');
  const [filterRating, setFilterRating] = useState('');

  const [editId, setEditId] = useState(null);
  const [rating, setRating] = useState(5);
  const [komentar, setKomentar] = useState('');
  const [validated, setValidated] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [formError, setFormError] = useState('');

  const muatUlasan = useCallback(
    async (ratingDipilih = filterRating) => {
      setUlasanLoading(true);
      setUlasanError('');
      try {
        const params = new URLSearchParams();
        if (ratingDipilih) params.set('rating', String(ratingDipilih));
        const qs = params.toString();
        const url = `${API}/api/destinasi/${encodeURIComponent(destinasiId)}/ulasan${qs ? `?${qs}` : ''}`;

        const res = await fetch(url, { headers: getAuthHeaders() });
        const json = await parseJsonSafely(res);
        if (!res.ok) {
          throw new Error(
            (Array.isArray(json.message)
              ? json.message.join(', ')
              : json.message) || 'Gagal memuat ulasan pengunjung.',
          );
        }

        setUlasan(json.data ?? []);
        setMeta(json.meta ?? null);
        if (onStatsChange && json.meta) {
          onStatsChange({
            destinasiId,
            totalUlasan: json.meta.totalUlasan ?? 0,
            rataRataRating: json.meta.rataRataRating ?? 0,
          });
        }
      } catch (err) {
        setUlasanError(err.message || 'Gagal memuat ulasan pengunjung.');
      } finally {
        setUlasanLoading(false);
      }
    },
    [destinasiId, filterRating, onStatsChange],
  );

  useEffect(() => {
    if (!destinasiId) return;
    let batal = false;

    const inisialisasi = async () => {
      try {
        const resUlasan = await fetch(
          `${API}/api/destinasi/${encodeURIComponent(destinasiId)}/ulasan`,
          { headers: getAuthHeaders() },
        );
        const jsonUlasan = await parseJsonSafely(resUlasan);

        if (batal) return;

        if (resUlasan.ok) {
          setUlasan(jsonUlasan.data ?? []);
          setMeta(jsonUlasan.meta ?? null);
          setUlasanError('');
          if (onStatsChange && jsonUlasan.meta) {
            onStatsChange({
              destinasiId,
              totalUlasan: jsonUlasan.meta.totalUlasan ?? 0,
              rataRataRating: jsonUlasan.meta.rataRataRating ?? 0,
            });
          }
        } else {
          setUlasanError(
            Array.isArray(jsonUlasan.message)
              ? jsonUlasan.message.join(', ')
              : jsonUlasan.message || 'Gagal memuat ulasan pengunjung.',
          );
        }
      } catch {
        if (!batal) {
          setUlasanError('Gagal terhubung ke server untuk memuat ulasan.');
        }
      } finally {
        if (!batal) {
          setUlasanLoading(false);
        }
      }
    };

    inisialisasi();
    return () => {
      batal = true;
    };
  }, [destinasiId, onStatsChange]);

  const resetForm = () => {
    setEditId(null);
    setRating(5);
    setKomentar('');
    setValidated(false);
  };

  const mulaiEdit = (item) => {
    setEditId(item.id);
    setRating(item.rating);
    setKomentar(item.komentar);
    setValidated(false);
    setFormSuccess('');
    setFormError('');
    const formEl = document.getElementById('form-ulasan-destinasi');
    if (formEl) formEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormSuccess('');
    setFormError('');

    const teksRapi = komentar.trim();
    if (teksRapi.length < 5 || !e.currentTarget.checkValidity()) {
      setValidated(true);
      if (teksRapi.length < 5) {
        setFormError('Komentar ulasan wajib diisi minimal 5 karakter.');
      }
      return;
    }

    setSubmitLoading(true);
    try {
      const url = editId
        ? `${API}/api/ulasan/${encodeURIComponent(editId)}`
        : `${API}/api/ulasan`;
      const method = editId ? 'PATCH' : 'POST';
      const payload = editId
        ? { rating: Number(rating), komentar: teksRapi }
        : { destinasiId, rating: Number(rating), komentar: teksRapi };

      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      const json = await parseJsonSafely(res);
      if (!res.ok) {
        throw new Error(
          (Array.isArray(json.message)
            ? json.message.join(', ')
            : json.message) || 'Gagal menyimpan ulasan.',
        );
      }

      setFormSuccess(
        editId
          ? 'Ulasan berhasil diperbarui.'
          : 'Terima kasih! Ulasan kamu berhasil ditambahkan.',
      );
      resetForm();
      await muatUlasan(filterRating);
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan ulasan.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleHapus = async (item) => {
    if (!window.confirm('Yakin ingin menghapus ulasan ini?')) return;

    setFormSuccess('');
    setFormError('');
    setDeletingId(item.id);
    try {
      const res = await fetch(
        `${API}/api/ulasan/${encodeURIComponent(item.id)}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
        },
      );
      const json = await parseJsonSafely(res);
      if (!res.ok) {
        throw new Error(
          (Array.isArray(json.message)
            ? json.message.join(', ')
            : json.message) || 'Gagal menghapus ulasan.',
        );
      }

      if (editId === item.id) resetForm();
      setFormSuccess('Ulasan berhasil dihapus.');
      await muatUlasan(filterRating);
    } catch (err) {
      setFormError(err.message || 'Gagal menghapus ulasan.');
    } finally {
      setDeletingId('');
    }
  };

  const handleUbahFilter = (nilaiRating) => {
    setFilterRating(nilaiRating);
    muatUlasan(nilaiRating);
  };

  const totalUlasan = meta?.totalUlasan ?? 0;
  const rataRataRating = meta?.rataRataRating ?? 0;
  const distribusi = meta?.distribusiRating ?? { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  return (
    <section
      aria-labelledby="ulasan-heading"
      className="mt-5 bg-white border rounded-3 p-3 p-lg-4 shadow-sm"
    >
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 id="ulasan-heading" className="h4 text-primary mb-1">
            Rating &amp; Ulasan Pengunjung
          </h2>
          <p className="text-secondary small mb-0">
            Bagikan pengalamanmu mengunjungi {namaDestinasi} untuk membantu wisatawan lain.
          </p>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-5">
          <div className="tw-bg-soft rounded-3 p-3 p-lg-4 h-100">
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="display-5 fw-bold text-primary mb-0">
                {totalUlasan > 0 ? rataRataRating.toFixed(1) : '0.0'}
              </div>
              <div>
                <BintangRating nilai={rataRataRating} ukuranClass="fs-5" />
                <p className="small text-secondary mb-0">
                  Berdasarkan {totalUlasan} ulasan
                </p>
              </div>
            </div>

            <div className="d-grid gap-2">
              {[5, 4, 3, 2, 1].map((bintang) => {
                const jumlah = distribusi[bintang] ?? 0;
                const persen =
                  totalUlasan > 0
                    ? Math.round((jumlah / totalUlasan) * 100)
                    : 0;
                return (
                  <div
                    key={bintang}
                    className="d-flex align-items-center gap-2 small"
                  >
                    <span className="text-nowrap fw-semibold" style={{ width: '2.5rem' }}>
                      {bintang} ★
                    </span>
                    <meter
                      min="0"
                      max="100"
                      value={persen}
                      className="flex-grow-1"
                      style={{ width: 'auto' }}
                      aria-label={`Rating ${bintang} bintang: ${jumlah} ulasan`}
                    >
                      {persen}%
                    </meter>
                    <span
                      className="text-secondary text-end"
                      style={{ width: '2rem' }}
                    >
                      {jumlah}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <form
            id="form-ulasan-destinasi"
            onSubmit={handleSubmit}
            className={`border rounded-3 p-3 p-lg-4 h-100 needs-validation ${validated ? 'was-validated' : ''}`}
            noValidate
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h3 className="h5 text-primary mb-0">
                {editId ? 'Edit Ulasan' : 'Tulis Ulasan'}
              </h3>
              {editId && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                  onClick={resetForm}
                >
                  Batal Edit
                </button>
              )}
            </div>

            {formSuccess && (
              <p className="alert alert-success py-2 small" role="status">
                {formSuccess}
              </p>
            )}
            {formError && (
              <p className="alert alert-danger py-2 small" role="alert">
                {formError}
              </p>
            )}

            <div className="mb-3">
              <span className="form-label fw-semibold d-block mb-1">
                Rating kamu
              </span>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <div className="btn-group" role="group" aria-label="Pilih rating bintang">
                  {[1, 2, 3, 4, 5].map((nilai) => (
                    <button
                      key={nilai}
                      type="button"
                      className={`btn btn-sm ${nilai <= rating ? 'btn-warning text-dark' : 'btn-outline-secondary'}`}
                      aria-label={`Beri rating ${nilai} dari 5`}
                      aria-pressed={rating === nilai}
                      onClick={() => setRating(nilai)}
                    >
                      ★ {nilai}
                    </button>
                  ))}
                </div>
                <span className="small text-secondary fw-semibold">
                  {rating}/5 &middot; {LABEL_RATING[rating]}
                </span>
              </div>
            </div>

            <div className="mb-3">
              <div className="d-flex justify-content-between align-items-center">
                <label htmlFor="komentar-ulasan" className="form-label fw-semibold">
                  Komentar ulasan
                </label>
                <span className="small text-secondary">
                  {komentar.trim().length}/1000
                </span>
              </div>
              <textarea
                id="komentar-ulasan"
                className="form-control"
                rows="3"
                required
                minLength={5}
                maxLength={1000}
                value={komentar}
                onChange={(e) => setKomentar(e.target.value)}
                placeholder={`Ceritakan pengalamanmu saat berkunjung ke ${namaDestinasi}...`}
              />
              <div className="invalid-feedback">
                Komentar ulasan wajib diisi minimal 5 karakter.
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button
                type="submit"
                className="btn btn-primary rounded-pill px-4"
                disabled={submitLoading}
              >
                {submitLoading
                  ? 'Menyimpan...'
                  : editId
                    ? 'Simpan Perubahan'
                    : 'Kirim Ulasan'}
              </button>
              {!editId && komentar && (
                <button
                  type="button"
                  className="btn btn-outline-secondary rounded-pill px-3"
                  onClick={resetForm}
                >
                  Bersihkan
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="border-top pt-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h3 className="h5 mb-0">
            Daftar Ulasan ({meta?.totalFiltered ?? ulasan.length})
          </h3>
          <div className="d-flex flex-wrap gap-1">
            <button
              type="button"
              className={`btn btn-sm rounded-pill ${filterRating === '' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => handleUbahFilter('')}
            >
              Semua ({totalUlasan})
            </button>
            {[5, 4, 3, 2, 1].map((bintang) => (
              <button
                key={bintang}
                type="button"
                className={`btn btn-sm rounded-pill ${filterRating === String(bintang) ? 'btn-primary' : 'btn-outline-secondary'}`}
                onClick={() => handleUbahFilter(String(bintang))}
              >
                {bintang} ★ ({distribusi[bintang] ?? 0})
              </button>
            ))}
          </div>
        </div>

        {ulasanLoading ? (
          <p className="text-secondary mb-0" role="status">
            Memuat ulasan pengunjung...
          </p>
        ) : ulasanError ? (
          <p className="alert alert-danger mb-0" role="alert">
            {ulasanError}
          </p>
        ) : ulasan.length === 0 ? (
          <p className="alert alert-light border text-secondary mb-0" role="status">
            {filterRating
              ? `Belum ada ulasan dengan rating ${filterRating} bintang.`
              : `Belum ada ulasan untuk ${namaDestinasi}. Jadilah yang pertama menulis ulasan!`}
          </p>
        ) : (
          <ul className="list-unstyled d-grid gap-3 mb-0">
            {ulasan.map((item) => {
              const sudahDiedit =
                item.updatedAt &&
                item.createdAt &&
                item.updatedAt !== item.createdAt;
              return (
                <li
                  key={item.id}
                  className="border rounded-3 p-3 bg-light bg-opacity-50"
                >
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <strong className="d-block">
                        {item.user?.nama || 'Pengunjung Demo'}
                      </strong>
                      <span className="small text-secondary">
                        {formatTanggal(item.createdAt)}
                        {sudahDiedit ? ' (diedit)' : ''}
                      </span>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <BintangRating nilai={item.rating} />
                      <span className="badge text-bg-warning text-dark">
                        {item.rating}/5
                      </span>
                    </div>
                  </div>

                  <p className="mb-3" style={{ whiteSpace: 'pre-line' }}>
                    {item.komentar}
                  </p>

                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                      onClick={() => mulaiEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger rounded-pill px-3"
                      disabled={deletingId === item.id}
                      onClick={() => handleHapus(item)}
                    >
                      {deletingId === item.id ? 'Menghapus...' : 'Hapus'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
