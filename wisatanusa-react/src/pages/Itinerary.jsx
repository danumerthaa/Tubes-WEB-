import { useEffect, useMemo, useState } from 'react';

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const BASE = import.meta.env.BASE_URL;

const formatRupiah = (angka) =>
    `Rp${Number(angka || 0).toLocaleString('id-ID')}`;

const urlGambar = (path) => {
    if (!path) return `${BASE}img/pantai-biru.jpg`;

    return /^(https?:)?\/\//.test(path)
        ? path
        : BASE + path.replace(/^\//, '');
};

const pesanApi = (json) => {
    if (Array.isArray(json?.message)) {
        return json.message.join(', ');
    }

    return json?.message || 'Terjadi kesalahan pada server.';
};

// Membaca respons API dengan aman.
const bacaJson = async (res) => {
    const teks = await res.text();

    if (!teks) return {};

    try {
        return JSON.parse(teks);
    } catch {
        return {};
    }
};

export default function Itinerary() {
    const [destinasi, setDestinasi] = useState([]);
    const [judul, setJudul] = useState('');
    const [userId, setUserId] = useState('');
    const [pilihan, setPilihan] = useState([]);

    const [loading, setLoading] = useState(true);
    const [modePratinjau, setModePratinjau] = useState(false);
    const [simpanLoading, setSimpanLoading] = useState(false);
    const [aiLoading, setAiLoading] = useState(false);

    const [error, setError] = useState('');
    const [sukses, setSukses] = useState('');
    const [itinerary, setItinerary] = useState(null);
    const [ringkasan, setRingkasan] = useState(null);
    const [jadwal, setJadwal] = useState(null);
    const [statusAI, setStatusAI] = useState('');

    // Mengambil destinasi dari backend.
    // Jika backend belum tersedia, gunakan data lokal.
    useEffect(() => {
        let batal = false;

        const muatDestinasi = async () => {
            try {
                const res = await fetch(
                    `${API}/api/destinasi?limit=50`
                );

                const json = await bacaJson(res);

                if (!res.ok) {
                    throw new Error(
                        json.message
                            ? pesanApi(json)
                            : `Backend memberikan respons HTTP ${res.status}.`
                    );
                }

                if (!Array.isArray(json.data)) {
                    throw new Error(
                        'Format data destinasi dari backend tidak sesuai.'
                    );
                }

                if (!batal) {
                    setDestinasi(json.data);
                    setModePratinjau(false);
                    setError('');
                }
            } catch (err) {
                try {
                    const fallbackRes = await fetch(
                        `${BASE}data/destinasi.json`
                    );

                    if (!fallbackRes.ok) {
                        throw new Error(
                            'Data destinasi lokal tidak ditemukan.'
                        );
                    }

                    const dataLokal = await fallbackRes.json();

                    if (!Array.isArray(dataLokal)) {
                        throw new Error(
                            'Format data destinasi lokal tidak sesuai.'
                        );
                    }

                    if (!batal) {
                        setDestinasi(
                            dataLokal.map((item) => ({
                                ...item,
                                lokasi:
                                    item.lokasi ||
                                    'Lokasi belum tersedia',
                            }))
                        );

                        setModePratinjau(true);
                        setError('');
                    }
                } catch (fallbackErr) {
                    if (!batal) {
                        setError(
                            `Gagal memuat destinasi. API: ${err.message}. Data lokal: ${fallbackErr.message}`
                        );
                    }
                }
            } finally {
                if (!batal) {
                    setLoading(false);
                }
            }
        };

        muatDestinasi();

        return () => {
            batal = true;
        };
    }, []);

    // Menghitung destinasi yang dipilih.
    const destinasiTerpilih = useMemo(
        () =>
            destinasi.filter((d) =>
                pilihan.includes(d.id)
            ),
        [destinasi, pilihan]
    );

    // Menghitung total tiket.
    const totalTiket = destinasiTerpilih.reduce(
        (total, d) => total + Number(d.tiket || 0),
        0
    );

    // Menghitung total durasi.
    const totalDurasi = destinasiTerpilih.reduce(
        (total, d) => total + Number(d.durasi || 1),
        0
    );

    // Memilih atau membatalkan pilihan destinasi.
    const toggleDestinasi = (id) => {
        setPilihan((sebelumnya) =>
            sebelumnya.includes(id)
                ? sebelumnya.filter((item) => item !== id)
                : [...sebelumnya, id]
        );

        setItinerary(null);
        setRingkasan(null);
        setJadwal(null);
        setSukses('');
        setError('');
    };

    // Membuat dan menyimpan rencana perjalanan.
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError('');
        setSukses('');
        setRingkasan(null);
        setJadwal(null);

        if (modePratinjau) {
            setError(
                'Penyimpanan rencana belum tersedia karena backend dan database belum terhubung.'
            );
            return;
        }

        if (judul.trim().length < 3) {
            setError('Judul perjalanan minimal 3 karakter.');
            return;
        }

        if (pilihan.length === 0) {
            setError('Pilih minimal satu destinasi wisata.');
            return;
        }

        if (!userId.trim()) {
            setError(
                'ID pengguna wajib diisi untuk sementara.'
            );
            return;
        }

        setSimpanLoading(true);

        try {
            const res = await fetch(`${API}/api/itinerary`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    judul: judul.trim(),
                    destinasiIds: pilihan,
                    userId: userId.trim(),
                }),
            });

            const json = await bacaJson(res);

            if (!res.ok) {
                throw new Error(pesanApi(json));
            }

            if (!json.data?.id) {
                throw new Error(
                    'Respons penyimpanan dari backend tidak valid.'
                );
            }

            setItinerary(json.data);
            setSukses(
                'Rencana perjalanan berhasil dibuat.'
            );

            // Mengambil ringkasan perjalanan.
            const id = json.data.id;

            const ringkasanRes = await fetch(
                `${API}/api/itinerary/${encodeURIComponent(id)}/ringkasan`
            );

            const ringkasanJson = await bacaJson(
                ringkasanRes
            );

            if (ringkasanRes.ok) {
                setRingkasan(
                    ringkasanJson.data ?? null
                );
            }
        } catch (err) {
            setError(
                err.message ||
                'Gagal membuat rencana perjalanan.'
            );
        } finally {
            setSimpanLoading(false);
        }
    };

    // Meminta AI membuat jadwal perjalanan.
    const handleGenerate = async () => {
        if (modePratinjau || !itinerary?.id) {
            setError(
                'Generate jadwal AI baru tersedia setelah backend dan database terhubung.'
            );
            return;
        }

        setAiLoading(true);
        setError('');
        setStatusAI('');

        try {
            const res = await fetch(
                `${API}/api/itinerary/generate`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        itineraryId: itinerary.id,
                    }),
                }
            );

            const json = await bacaJson(res);

            if (!res.ok) {
                throw new Error(pesanApi(json));
            }

            const hasilJadwal =
                json.data?.jadwalJson;

            setJadwal(hasilJadwal ?? null);

            setStatusAI(
                json.fallback
                    ? 'Jadwal dibuat menggunakan mode cadangan.'
                    : `Jadwal berhasil dibuat menggunakan ${json.provider}.`
            );
        } catch (err) {
            setError(
                err.message ||
                'Gagal membuat jadwal perjalanan.'
            );
        } finally {
            setAiLoading(false);
        }
    };

    const daftarJadwal = Array.isArray(jadwal?.jadwal)
        ? jadwal.jadwal
        : [];

    return (
        <main className="container flex-grow-1 py-4 py-lg-5">

            {/* Header halaman */}
            <header className="mb-4">
                <span className="badge text-bg-warning text-dark mb-2">
                    WisataNusa AI
                </span>

                <h1 className="text-primary mb-2">
                    Rencana Perjalanan
                </h1>

                <p className="text-secondary mb-0">
                    Susun perjalanan wisata dan dapatkan jadwal
                    kunjungan otomatis berdasarkan destinasi pilihanmu.
                </p>
            </header>

            {/* Pesan error */}
            {error && (
                <div
                    className="alert alert-danger"
                    role="alert"
                >
                    {error}
                </div>
            )}

            {/* Pemberitahuan mode pratinjau */}
            {modePratinjau && (
                <div
                    className="alert alert-warning"
                    role="status"
                >
                    Backend belum terhubung. Halaman sedang
                    menggunakan data destinasi contoh dari file lokal.
                    Kamu tetap bisa memilih destinasi dan melihat
                    estimasi perjalanan, tetapi penyimpanan rencana
                    serta generate jadwal AI belum tersedia.
                </div>
            )}

            {/* Pesan sukses */}
            {sukses && (
                <div
                    className="alert alert-success"
                    role="status"
                >
                    {sukses}
                </div>
            )}

            <div className="row g-4">

                {/* Form rencana perjalanan */}
                <div className="col-lg-7">
                    <section className="bg-white border rounded-3 p-3 p-lg-4">

                        <h2 className="h4 text-primary mb-3">
                            1. Informasi Perjalanan
                        </h2>

                        <form onSubmit={handleSubmit}>

                            {/* Nama perjalanan */}
                            <div className="mb-3">
                                <label
                                    htmlFor="judul-itinerary"
                                    className="form-label fw-semibold"
                                >
                                    Nama perjalanan
                                </label>

                                <input
                                    id="judul-itinerary"
                                    type="text"
                                    className="form-control"
                                    placeholder="Contoh: Liburan Akhir Pekan"
                                    minLength={3}
                                    maxLength={100}
                                    value={judul}
                                    onChange={(e) =>
                                        setJudul(e.target.value)
                                    }
                                    required
                                />
                            </div>

                            {/* ID pengguna */}
                            <div className="mb-4">
                                <label
                                    htmlFor="user-itinerary"
                                    className="form-label fw-semibold"
                                >
                                    ID pengguna
                                </label>

                                <input
                                    id="user-itinerary"
                                    type="text"
                                    className="form-control"
                                    placeholder="Masukkan ID pengguna dari database"
                                    value={userId}
                                    onChange={(e) =>
                                        setUserId(e.target.value)
                                    }
                                    required
                                />

                                <div className="form-text">
                                    Untuk pengujian sementara.
                                    Nantinya diganti dengan identitas
                                    pengguna dari autentikasi JWT kelompok.
                                </div>
                            </div>

                            {/* Pilihan destinasi */}
                            <h2 className="h4 text-primary mb-3">
                                2. Pilih Destinasi Wisata
                            </h2>

                            {loading ? (
                                <p
                                    className="text-secondary"
                                    role="status"
                                >
                                    Memuat daftar destinasi...
                                </p>
                            ) : destinasi.length === 0 ? (
                                <p className="alert alert-warning">
                                    Belum ada destinasi yang tersedia.
                                </p>
                            ) : (
                                <div className="d-grid gap-3">

                                    {destinasi.map((d) => {
                                        const terpilih =
                                            pilihan.includes(d.id);

                                        return (
                                            <label
                                                key={d.id}
                                                className={`border rounded-3 p-2 d-flex gap-3 align-items-start ${terpilih
                                                    ? 'border-primary bg-light'
                                                    : 'border-secondary-subtle'
                                                    }`}
                                                style={{
                                                    cursor: 'pointer',
                                                }}
                                            >
                                                <input
                                                    type="checkbox"
                                                    className="form-check-input mt-1 flex-shrink-0"
                                                    checked={terpilih}
                                                    onChange={() =>
                                                        toggleDestinasi(d.id)
                                                    }
                                                    aria-label={`Pilih ${d.nama}`}
                                                />

                                                <img
                                                    src={urlGambar(d.gambar)}
                                                    alt={d.alt || d.nama}
                                                    className="rounded-2 object-fit-cover flex-shrink-0"
                                                    style={{
                                                        width: '104px',
                                                        height: '92px',
                                                    }}
                                                />

                                                <div className="flex-grow-1">

                                                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                                                        <strong>{d.nama}</strong>

                                                        <span className="badge rounded-pill text-bg-light border text-capitalize">
                                                            {d.kategori || 'Wisata'}
                                                        </span>
                                                    </div>

                                                    <p className="small text-secondary mb-2">
                                                        {d.deskripsi || 'Belum ada deskripsi destinasi.'}
                                                    </p>

                                                    <div className="d-flex flex-wrap gap-3 small">
                                                        <span>
                                                            Tiket: <strong>{formatRupiah(d.tiket)}</strong>
                                                        </span>

                                                        <span className="text-secondary">
                                                            Durasi: {d.durasi || 1} hari
                                                        </span>
                                                    </div>

                                                    {d.jamBuka && (
                                                        <div className="small text-secondary mt-1">
                                                            Jam buka: {d.jamBuka}
                                                        </div>
                                                    )}

                                                </div>
                                            </label>
                                        );
                                    })}

                                </div>
                            )}

                            {/* Tombol aksi */}
                            <div className="d-flex flex-wrap gap-2 mt-4">

                                <button
                                    type="submit"
                                    className="btn btn-primary rounded-pill px-4"
                                    disabled={
                                        loading ||
                                        simpanLoading ||
                                        modePratinjau ||
                                        destinasi.length === 0
                                    }
                                >
                                    {simpanLoading
                                        ? 'Menyimpan...'
                                        : modePratinjau
                                            ? 'Simpan (backend belum terhubung)'
                                            : 'Buat Rencana Perjalanan'}
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-outline-secondary rounded-pill px-4"
                                    onClick={() => {
                                        setJudul('');
                                        setUserId('');
                                        setPilihan([]);
                                        setItinerary(null);
                                        setRingkasan(null);
                                        setJadwal(null);
                                        setError('');
                                        setSukses('');
                                        setStatusAI('');
                                    }}
                                >
                                    Reset
                                </button>

                            </div>
                        </form>
                    </section>
                </div>

                {/* Ringkasan perjalanan */}
                <div className="col-lg-5">
                    <section
                        className="tw-bg-soft tw-rounded-lg p-3 p-lg-4"
                        aria-live="polite"
                    >

                        <h2 className="h4 text-primary mb-3">
                            Ringkasan Perjalanan
                        </h2>

                        <div className="bg-white border rounded-3 p-3 mb-3">

                            <div className="d-flex justify-content-between mb-2">
                                <span className="text-secondary">
                                    Destinasi dipilih
                                </span>

                                <strong>
                                    {pilihan.length} tempat
                                </strong>
                            </div>

                            <div className="d-flex justify-content-between mb-2">
                                <span className="text-secondary">
                                    Total durasi
                                </span>

                                <strong>
                                    {totalDurasi} hari
                                </strong>
                            </div>

                            <div className="d-flex justify-content-between">
                                <span className="text-secondary">
                                    Estimasi tiket/orang
                                </span>

                                <strong className="text-primary">
                                    {formatRupiah(totalTiket)}
                                </strong>
                            </div>

                        </div>

                        <p className="small text-secondary">
                            Estimasi tiket dihitung dari penjumlahan
                            harga tiket destinasi yang dipilih.
                            Belum termasuk transportasi, penginapan,
                            dan konsumsi.
                        </p>

                        {/* Rencana yang berhasil disimpan */}
                        {itinerary && (
                            <div className="bg-white border rounded-3 p-3 mt-3">

                                <h3 className="h6 text-primary">
                                    Rencana tersimpan
                                </h3>

                                <p className="mb-1 fw-semibold">
                                    {itinerary.judul}
                                </p>

                                <p className="small text-secondary mb-3">
                                    ID: {itinerary.id}
                                </p>

                                <button
                                    type="button"
                                    className="btn btn-primary rounded-pill w-100"
                                    onClick={handleGenerate}
                                    disabled={aiLoading}
                                >
                                    {aiLoading
                                        ? 'AI sedang menyusun jadwal...'
                                        : 'Generate Jadwal dengan AI'}
                                </button>

                            </div>
                        )}

                        {/* Detail ringkasan dari backend */}
                        {ringkasan && (
                            <div className="bg-white border rounded-3 p-3 mt-3">

                                <h3 className="h6 text-primary">
                                    Detail ringkasan
                                </h3>

                                <p className="small mb-1">
                                    Total destinasi: {ringkasan.totalDestinasi}
                                </p>

                                <p className="small mb-1">
                                    Durasi: {ringkasan.durasiHari} hari
                                </p>

                                <p className="small mb-0">
                                    Total tiket: {formatRupiah(ringkasan.totalAnggaran)}
                                </p>

                            </div>
                        )}

                    </section>
                </div>

            </div>

            {/* Hasil jadwal AI */}
            {jadwal && (
                <section className="mt-4" aria-live="polite">

                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">

                        <h2 className="h3 text-primary mb-0">
                            Jadwal Wisata
                        </h2>

                        <span className="badge text-bg-secondary">
                            {statusAI}
                        </span>

                    </div>

                    {daftarJadwal.length > 0 ? (
                        <div className="row g-3">

                            {daftarJadwal.map((hari) => (
                                <div
                                    className="col-12 col-md-6"
                                    key={hari.hari}
                                >
                                    <article className="card h-100 shadow-sm">

                                        <div className="card-header bg-white fw-semibold text-primary">
                                            Hari ke-{hari.hari}
                                        </div>

                                        <div className="card-body">

                                            {hari.agenda?.map((agenda, index) => (
                                                <div
                                                    key={`${hari.hari}-${index}`}
                                                    className="border-bottom pb-3 mb-3"
                                                >
                                                    <span className="badge text-bg-light border mb-2">
                                                        {agenda.waktu}
                                                    </span>

                                                    <h3 className="h5">
                                                        {agenda.destinasi}
                                                    </h3>

                                                    <p className="text-secondary small">
                                                        {agenda.aktivitas}
                                                    </p>

                                                    <p className="small mb-0">
                                                        Estimasi biaya: {formatRupiah(agenda.estimasiBiaya)}
                                                    </p>
                                                </div>
                                            ))}

                                        </div>
                                    </article>
                                </div>
                            ))}

                        </div>
                    ) : (
                        <div className="alert alert-warning">
                            Jadwal belum tersedia dalam format
                            yang dapat ditampilkan.
                        </div>
                    )}

                    {jadwal.catatan && (
                        <p className="alert alert-info mt-3 mb-0">
                            {jadwal.catatan}
                        </p>
                    )}

                </section>
            )}

        </main>
    );
}