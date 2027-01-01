import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import UlasanDestinasiSection from '../components/UlasanDestinasiSection';

const BASE = import.meta.env.BASE_URL;
const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

const PERTANYAAN_CEPAT = [
  'Kapan waktu terbaik berkunjung ke sini?',
  'Apa saja fasilitas dan persiapan yang disarankan?',
  'Apakah cocok untuk kunjungan bersama keluarga?',
];

const urlGambar = (path) => {
  if (!path) return `${BASE}img/pantai-biru.jpg`;
  return /^(https?:)?\/\//.test(path) ? path : BASE + path.replace(/^\//, '');
};

export default function DetailDestinasi() {
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id');

  const [hasil, setHasil] = useState(null);
  const [pertanyaan, setPertanyaan] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiHasil, setAiHasil] = useState(null);
  const [ulasanStats, setUlasanStats] = useState(null);

  const handleUlasanStatsChange = useCallback((stats) => {
    setUlasanStats(stats);
  }, []);

  useEffect(() => {
    if (!id) return;
    let batal = false;

    const muatDetail = async () => {
      try {
        const res = await fetch(`${API}/api/destinasi/${encodeURIComponent(id)}`);
        if (res.status === 404) {
          if (!batal) setHasil({ id, destinasi: null });
          return;
        }
        if (!res.ok) throw new Error('Gagal memuat detail destinasi');
        const json = await res.json();
        if (!batal) {
          setHasil({ id, destinasi: json.data ?? null });
          setAiHasil(null);
          setAiError('');
        }
      } catch {
        if (!batal) setHasil({ id, galat: true });
      }
    };

    muatDetail();
    return () => {
      batal = true;
    };
  }, [id]);

  const kirimTanyaAi = async (teksPertanyaan = '') => {
    if (!id) return;
    setAiLoading(true);
    setAiError('');
    try {
      const payload = teksPertanyaan.trim()
        ? { pertanyaan: teksPertanyaan.trim() }
        : {};
      const res = await fetch(
        `${API}/api/destinasi/${encodeURIComponent(id)}/tanya-ai`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          Array.isArray(json.message) ? json.message.join(', ') : json.message,
        );
      }
      setAiHasil(json.data);
    } catch (err) {
      setAiError(err.message || 'Gagal menghubungi asisten AI.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmitAi = (e) => {
    e.preventDefault();
    kirimTanyaAi(pertanyaan);
  };

  const siap = hasil !== null && hasil.id === id;

  let isi;
  if (!id) {
    isi = (
      <p className="alert alert-danger" role="alert">
        Destinasi tidak ditemukan
      </p>
    );
  } else if (!siap) {
    isi = <p role="status">Memuat detail destinasi...</p>;
  } else if (hasil.galat) {
    isi = (
      <p className="alert alert-danger" role="alert">
        Data gagal dimuat. Pastikan server backend aktif dan coba lagi.
      </p>
    );
  } else if (!hasil.destinasi) {
    isi = (
      <p className="alert alert-danger" role="alert">
        Destinasi tidak ditemukan
      </p>
    );
  } else {
    const d = hasil.destinasi;
    const statsAktif = ulasanStats?.destinasiId === d.id ? ulasanStats : null;
    const fasilitasList = Array.isArray(d.fasilitas)
      ? d.fasilitas
      : d.fasilitas
        ? [d.fasilitas]
        : [];

    isi = (
      <>
        <article className="row g-4 g-lg-5">
          <div className="col-lg-6">
            <img
              src={urlGambar(d.gambar)}
              alt={d.alt ?? d.nama}
              className="img-fluid rounded-3 shadow-sm tw-w-full tw-aspect-[4/3] tw-object-cover tw-bg-soft"
            />
          </div>
          <div className="col-lg-6">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
              <h1 className="text-primary mb-0">{d.nama}</h1>
              {d.unggulan && (
                <span className="badge text-bg-warning text-dark">Unggulan</span>
              )}
              {statsAktif && (
                <span className="badge text-bg-light border text-dark">
                  {statsAktif.totalUlasan > 0
                    ? `★ ${statsAktif.rataRataRating.toFixed(1)} (${statsAktif.totalUlasan} ulasan)`
                    : 'Belum ada ulasan'}
                </span>
              )}
            </div>
            <p className="text-secondary text-capitalize">
              {d.kategori} &middot; Suasana {d.suasana}
            </p>
            <p>{d.deskripsi}</p>

            <dl className="tw-grid tw-grid-cols-[auto_1fr] tw-gap-x-4 tw-gap-y-2 border-top pt-3 mb-4">
              <dt className="text-secondary">Lokasi</dt>
              <dd className="mb-0">{d.lokasi || 'Kabupaten XYZ'}</dd>
              <dt className="text-secondary">Jam buka</dt>
              <dd className="mb-0">{d.jamBuka}</dd>
              <dt className="text-secondary">Tiket</dt>
              <dd className="mb-0">
                {typeof d.tiket === 'number'
                  ? `Rp${d.tiket.toLocaleString('id-ID')}`
                  : d.tiket}
              </dd>
              <dt className="text-secondary">Estimasi durasi</dt>
              <dd className="mb-0">{d.durasi ?? 1} hari</dd>
              <dt className="text-secondary">Fasilitas</dt>
              <dd className="mb-0">
                <ul className="list-unstyled mb-0">
                  {fasilitasList.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </dd>
            </dl>

            <Link to="/destinasi" className="btn btn-primary rounded-pill px-4">
              Kembali ke daftar destinasi
            </Link>
          </div>
        </article>

        <section
          aria-labelledby="tanya-ai-heading"
          className="mt-5 bg-white border rounded-3 p-3 p-lg-4 shadow-sm"
        >
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h2 id="tanya-ai-heading" className="h4 text-primary mb-1">
                Tanya AI &amp; Highlight Wisata
              </h2>
              <p className="text-secondary small mb-0">
                Tanyakan apa saja tentang {d.nama} atau buat ringkasan highlight kunjungan.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline-primary btn-sm rounded-pill px-3"
              disabled={aiLoading}
              onClick={() => {
                setPertanyaan('');
                kirimTanyaAi('');
              }}
            >
              {aiLoading ? 'Memproses...' : 'Buat Highlight Wisata'}
            </button>
          </div>

          <div className="d-flex flex-wrap gap-2 mb-3">
            {PERTANYAAN_CEPAT.map((q) => (
              <button
                key={q}
                type="button"
                className="btn btn-light border btn-sm rounded-pill"
                disabled={aiLoading}
                onClick={() => {
                  setPertanyaan(q);
                  kirimTanyaAi(q);
                }}
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmitAi} className="d-flex flex-column flex-sm-row gap-2">
            <label htmlFor="pertanyaan-ai" className="visually-hidden">
              Pertanyaan untuk asisten AI
            </label>
            <input
              id="pertanyaan-ai"
              type="text"
              className="form-control"
              maxLength={500}
              value={pertanyaan}
              onChange={(e) => setPertanyaan(e.target.value)}
              placeholder={`Tanyakan sesuatu tentang ${d.nama}...`}
            />
            <button
              type="submit"
              className="btn btn-primary rounded-pill px-4 flex-shrink-0"
              disabled={aiLoading}
            >
              {aiLoading ? 'Menjawab...' : 'Tanya AI'}
            </button>
          </form>

          {aiError && (
            <p className="alert alert-danger mt-3 mb-0" role="alert">
              {aiError}
            </p>
          )}

          {aiHasil && (
            <div className="tw-bg-soft rounded-3 p-3 p-lg-4 mt-3" aria-live="polite">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <strong className="text-primary">{aiHasil.pertanyaan}</strong>
                <span className="badge text-bg-secondary">
                  {aiHasil.fallback ? 'Mode lokal' : `AI (${aiHasil.provider})`}
                </span>
              </div>
              <p className="mb-3" style={{ whiteSpace: 'pre-line' }}>
                {aiHasil.jawaban}
              </p>
              {Array.isArray(aiHasil.highlight) && aiHasil.highlight.length > 0 && (
                <div>
                  <p className="fw-semibold small text-secondary mb-1">
                    Highlight singkat:
                  </p>
                  <ul className="small mb-0 ps-3">
                    {aiHasil.highlight.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        <UlasanDestinasiSection
          key={d.id}
          destinasiId={d.id}
          namaDestinasi={d.nama}
          onStatsChange={handleUlasanStatsChange}
        />
      </>
    );
  }

  return <main className="container flex-grow-1 py-4 py-lg-5">{isi}</main>;
}
