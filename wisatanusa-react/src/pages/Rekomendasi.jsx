import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

async function fetchRiwayatRekomendasi() {
  const res = await fetch(`${API}/api/rekomendasi/riwayat`);
  const json = await res.json();
  if (!res.ok) {
    throw new Error(
      Array.isArray(json.message) ? json.message.join(', ') : json.message,
    );
  }
  return json.data ?? [];
}

const JENIS = [
  { nilai: 'pantai', label: 'Pantai' },
  { nilai: 'alam', label: 'Alam' },
  { nilai: 'budaya', label: 'Budaya' },
  { nilai: 'kuliner', label: 'Kuliner' },
];

export default function Rekomendasi() {
  // --- isian form ---
  const [jenis, setJenis] = useState([]);
  const [suasana, setSuasana] = useState('tenang');
  const [anggaran, setAnggaran] = useState('100000');
  const [durasi, setDurasi] = useState('1');
  const [catatan, setCatatan] = useState('');

  // --- validasi, loading, & hasil AI ---
  const [errors, setErrors] = useState({});
  const [sedangMemuat, setSedangMemuat] = useState(false);
  const [errorApi, setErrorApi] = useState('');
  const [hasil, setHasil] = useState(null);

  // --- riwayat rekomendasi ---
  const [riwayat, setRiwayat] = useState([]);
  const [loadingRiwayat, setLoadingRiwayat] = useState(true);
  const [errorRiwayat, setErrorRiwayat] = useState('');
  const [hapusId, setHapusId] = useState(null);

  const muatRiwayat = async () => {
    setLoadingRiwayat(true);
    setErrorRiwayat('');
    try {
      const data = await fetchRiwayatRekomendasi();
      setRiwayat(data);
    } catch {
      setErrorRiwayat('Riwayat rekomendasi gagal dimuat.');
    } finally {
      setLoadingRiwayat(false);
    }
  };

  useEffect(() => {
    let batal = false;

    fetchRiwayatRekomendasi()
      .then((data) => {
        if (!batal) {
          setRiwayat(data);
          setErrorRiwayat('');
        }
      })
      .catch(() => {
        if (!batal) {
          setErrorRiwayat('Riwayat rekomendasi gagal dimuat.');
        }
      })
      .finally(() => {
        if (!batal) {
          setLoadingRiwayat(false);
        }
      });

    return () => {
      batal = true;
    };
  }, []);

  const toggleJenis = (nilai) => {
    setJenis((lama) =>
      lama.includes(nilai) ? lama.filter((j) => j !== nilai) : [...lama, nilai],
    );
  };

  const validasi = () => {
    const err = {};
    if (jenis.length === 0) err.jenis = 'Pilih minimal satu jenis wisata.';
    if (anggaran === '') err.anggaran = 'Anggaran wajib diisi.';
    else if (Number(anggaran) < 0) err.anggaran = 'Anggaran tidak boleh negatif.';
    return err;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorApi('');

    const err = validasi();
    setErrors(err);
    if (Object.keys(err).length > 0) {
      setHasil(null);
      return;
    }

    setSedangMemuat(true);
    try {
      const payload = {
        jenis,
        suasana,
        anggaran: Number(anggaran),
        durasi: Number(durasi),
        ...(catatan.trim() ? { catatan: catatan.trim() } : {}),
      };

      const res = await fetch(`${API}/api/rekomendasi`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(
          Array.isArray(json.message)
            ? json.message.join(', ')
            : json.message || 'Gagal memproses rekomendasi AI.',
        );
      }

      setHasil({
        aiRingkasan: json.data?.aiRingkasan ?? '',
        rekomendasi: json.data?.rekomendasi ?? [],
        fallback: Boolean(json.data?.fallback),
        provider: json.data?.provider ?? 'ai',
      });

      await muatRiwayat();
    } catch (errFetch) {
      setErrorApi(
        errFetch.message ||
          'Gagal menghubungi server rekomendasi AI. Pastikan backend aktif.',
      );
    } finally {
      setSedangMemuat(false);
    }
  };

  const handleReset = () => {
    setJenis([]);
    setSuasana('tenang');
    setAnggaran('100000');
    setDurasi('1');
    setCatatan('');
    setErrors({});
    setErrorApi('');
    setHasil(null);
  };

  const handleHapusRiwayat = async (id) => {
    setHapusId(id);
    setErrorRiwayat('');
    try {
      const res = await fetch(
        `${API}/api/rekomendasi/${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          Array.isArray(json.message)
            ? json.message.join(', ')
            : json.message || 'Gagal menghapus riwayat.',
        );
      }
      setRiwayat((lama) => lama.filter((item) => item.id !== id));
    } catch (errDel) {
      setErrorRiwayat(errDel.message || 'Gagal menghapus riwayat rekomendasi.');
    } finally {
      setHapusId(null);
    }
  };

  const handleLihatLog = (item) => {
    const daftar = Array.isArray(item.hasilJson) ? item.hasilJson : [];
    setHasil({
      aiRingkasan: item.aiRingkasan ?? '',
      rekomendasi: daftar,
      fallback: false,
      provider: 'riwayat',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="container flex-grow-1 py-4 py-lg-5">
      <h1 className="text-primary">Rekomendasi wisata AI</h1>
      <p className="text-secondary mb-4">
        Isi preferensimu, lalu AI menghitung skor kecocokan dan menyusun alasan personal untukmu.
      </p>

      {errorApi && (
        <p className="alert alert-danger" role="alert">
          {errorApi}
        </p>
      )}

      <div className="row g-4">
        {/* ===== Kolom kiri: form ===== */}
        <div className="col-lg-7">
          <form
            onSubmit={handleSubmit}
            className="bg-white border rounded p-3 p-lg-4"
            noValidate
          >
            <fieldset className="mb-3">
              <legend className="fs-6 fw-semibold">
                Jenis wisata yang kamu suka
              </legend>
              {JENIS.map((j) => (
                <div className="form-check form-check-inline" key={j.nilai}>
                  <input
                    className={`form-check-input ${errors.jenis ? 'is-invalid' : ''}`}
                    type="checkbox"
                    id={`jenis-${j.nilai}`}
                    checked={jenis.includes(j.nilai)}
                    onChange={() => toggleJenis(j.nilai)}
                  />
                  <label
                    className="form-check-label"
                    htmlFor={`jenis-${j.nilai}`}
                  >
                    {j.label}
                  </label>
                </div>
              ))}
              {errors.jenis && (
                <div className="text-danger small mt-1" role="alert">
                  {errors.jenis}
                </div>
              )}
            </fieldset>

            <fieldset className="mb-3">
              <legend className="fs-6 fw-semibold">Suasana</legend>
              {['tenang', 'ramai'].map((s) => (
                <div className="form-check form-check-inline" key={s}>
                  <input
                    className="form-check-input"
                    type="radio"
                    name="suasana"
                    id={`suasana-${s}`}
                    checked={suasana === s}
                    onChange={() => setSuasana(s)}
                  />
                  <label
                    className="form-check-label text-capitalize"
                    htmlFor={`suasana-${s}`}
                  >
                    {s}
                  </label>
                </div>
              ))}
            </fieldset>

            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label htmlFor="anggaran" className="form-label fw-semibold">
                  Anggaran per orang (Rp)
                </label>
                <input
                  type="number"
                  id="anggaran"
                  className={`form-control ${errors.anggaran ? 'is-invalid' : ''}`}
                  min="0"
                  step="10000"
                  value={anggaran}
                  onChange={(e) => setAnggaran(e.target.value)}
                />
                <div className="invalid-feedback">{errors.anggaran}</div>
              </div>
              <div className="col-md-6">
                <label htmlFor="durasi" className="form-label fw-semibold">
                  Durasi kunjungan
                </label>
                <select
                  id="durasi"
                  className="form-select"
                  value={durasi}
                  onChange={(e) => setDurasi(e.target.value)}
                >
                  <option value="1">1 hari</option>
                  <option value="2">2 hari</option>
                  <option value="3">3 hari atau lebih</option>
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="catatan" className="form-label fw-semibold">
                Catatan tambahan
              </label>
              <textarea
                id="catatan"
                className="form-control"
                rows="3"
                placeholder="Contoh: Ingin tempat ramah keluarga dan spot foto matahari terbenam"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary rounded-pill px-4"
              disabled={sedangMemuat}
            >
              {sedangMemuat ? 'Memproses AI...' : 'Lihat rekomendasi'}
            </button>
            <button
              type="button"
              className="btn btn-outline-primary rounded-pill px-4 ms-2"
              onClick={handleReset}
              disabled={sedangMemuat}
            >
              Kosongkan isian
            </button>
          </form>
        </div>

        {/* ===== Kolom kanan: hasil ===== */}
        <div className="col-lg-5">
          <section
            aria-labelledby="hasil"
            aria-live="polite"
            className="tw-bg-soft tw-rounded-lg tw-p-4 sticky-lg-top"
            style={{ top: '5rem' }}
          >
            <h2 id="hasil" className="h3 mb-3">
              Hasil rekomendasi
            </h2>

            {hasil === null ? (
              <p className="mb-0 text-secondary">
                Isi preferensimu lalu klik &quot;Lihat rekomendasi&quot; untuk melihat destinasi yang paling cocok.
              </p>
            ) : (
              <>
                {hasil.aiRingkasan && (
                  <div className="alert alert-info small mb-3" role="status">
                    <div className="fw-semibold mb-1">
                      Ringkasan AI {hasil.fallback ? '(Mode Fallback)' : ''}
                    </div>
                    <p className="mb-0">{hasil.aiRingkasan}</p>
                  </div>
                )}

                {hasil.rekomendasi.length === 0 ? (
                  <p className="text-secondary mb-0">
                    Belum ada destinasi wisata yang tersedia.
                  </p>
                ) : (
                  <ol className="list-unstyled d-grid gap-3 mb-0">
                    {hasil.rekomendasi.map((d, i) => (
                      <li key={d.id}>
                        <article className="bg-white border rounded p-3">
                          <h3 className="h5 d-flex align-items-center">
                            <span className="tw-inline-grid tw-place-items-center tw-w-7 tw-h-7 tw-rounded-full tw-bg-saffron tw-text-sm tw-mr-2">
                              {i + 1}
                            </span>
                            {d.nama}
                          </h3>
                          <p className="mb-2">
                            Kecocokan:{' '}
                            <meter min="0" max="100" value={d.skor}>
                              {d.skor}%
                            </meter>{' '}
                            {d.skor}%
                          </p>
                          {d.alasanPersonal && (
                            <p className="small text-secondary mb-2">
                              {d.alasanPersonal}
                            </p>
                          )}
                          <Link to={`/detail?id=${encodeURIComponent(d.id)}`}>
                            Lihat detail {d.nama}
                          </Link>
                        </article>
                      </li>
                    ))}
                  </ol>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {/* ===== Bagian bawah: riwayat rekomendasi ===== */}
      <section aria-labelledby="judul-riwayat" className="mt-5">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 id="judul-riwayat" className="h4 text-primary mb-0">
            Riwayat rekomendasi AI
          </h2>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary rounded-pill px-3"
            onClick={muatRiwayat}
            disabled={loadingRiwayat}
          >
            Muat ulang
          </button>
        </div>

        {errorRiwayat && (
          <p className="alert alert-danger" role="alert">
            {errorRiwayat}
          </p>
        )}

        {loadingRiwayat ? (
          <p className="text-secondary" role="status">
            Memuat riwayat rekomendasi...
          </p>
        ) : riwayat.length === 0 ? (
          <p className="text-secondary bg-white border rounded p-3 mb-0">
            Belum ada riwayat rekomendasi tersimpan.
          </p>
        ) : (
          <div className="row row-cols-1 row-cols-md-2 g-3">
            {riwayat.map((item) => (
              <div className="col" key={item.id}>
                <article className="bg-white border rounded p-3 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <span className="badge text-bg-light border text-capitalize">
                        {Array.isArray(item.jenis) ? item.jenis.join(', ') : '-'} • {item.suasana}
                      </span>
                      <span className="small text-secondary">
                        Rp{Number(item.anggaran ?? 0).toLocaleString('id-ID')} • {item.durasi} hari
                      </span>
                    </div>
                    {item.catatan && (
                      <p className="small fst-italic text-secondary mb-2">
                        Catatan: &quot;{item.catatan}&quot;
                      </p>
                    )}
                    {item.aiRingkasan && (
                      <p className="small mb-3">{item.aiRingkasan}</p>
                    )}
                  </div>

                  <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary rounded-pill px-3"
                      onClick={() => handleLihatLog(item)}
                    >
                      Tampilkan hasil
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger rounded-pill px-3"
                      disabled={hapusId === item.id}
                      onClick={() => handleHapusRiwayat(item.id)}
                    >
                      {hapusId === item.id ? 'Menghapus...' : 'Hapus'}
                    </button>
                  </div>
                </article>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}