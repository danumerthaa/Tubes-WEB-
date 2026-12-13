import { Link } from 'react-router-dom';

const BASE = import.meta.env.BASE_URL;

const urlGambar = (path) => {
  if (!path) return `${BASE}img/pantai-biru.jpg`;
  return /^(https?:)?\/\//.test(path) ? path : BASE + path.replace(/^\//, '');
};

export default function KartuDestinasi({ d, onEdit, onDelete }) {
  const teksFasilitas = Array.isArray(d.fasilitas)
    ? d.fasilitas.join(', ')
    : d.fasilitas || '-';

  return (
    <li className="col">
      <article className="card h-100 shadow-sm tw-scroll-mt-24" id={d.id}>
        <img
          src={urlGambar(d.gambar)}
          className="card-img-top tw-aspect-[4/3] tw-object-cover tw-bg-soft"
          alt={d.alt || d.nama}
        />
        <div className="card-body d-flex flex-column">
          <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
            <h3 className="h4 mb-0">{d.nama}</h3>
            {d.unggulan && (
              <span className="badge text-bg-warning text-dark">Unggulan</span>
            )}
          </div>
          <p className="flex-grow-1">{d.deskripsi}</p>
          <dl className="tw-grid tw-grid-cols-[auto_1fr] tw-gap-x-4 tw-gap-y-1 tw-text-sm tw-border-t tw-pt-3 tw-mb-0">
            <dt className="text-secondary">Kategori</dt>
            <dd className="mb-0 text-capitalize">{d.kategori}</dd>
            <dt className="text-secondary">Jam buka</dt>
            <dd className="mb-0">{d.jamBuka}</dd>
            <dt className="text-secondary">Tiket</dt>
            <dd className="mb-0">
              {typeof d.tiket === 'number'
                ? `Rp${d.tiket.toLocaleString('id-ID')}`
                : d.tiket}
            </dd>
            <dt className="text-secondary">Fasilitas</dt>
            <dd className="mb-0">{teksFasilitas}</dd>
          </dl>
          <div className="d-flex flex-wrap gap-2 mt-3">
            <Link
              to={`/detail?id=${encodeURIComponent(d.id)}`}
              className="btn btn-outline-primary btn-sm"
            >
              Lihat detail
            </Link>
            {onEdit && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => onEdit(d)}
              >
                Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={() => onDelete(d)}
              >
                Hapus
              </button>
            )}
          </div>
        </div>
      </article>
    </li>
  );
}
